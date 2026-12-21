import { mkdir, mkdtemp, readFile, rm, readdir, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const [toolsDirectory, baseDirectory, headDirectory] = process.argv.slice(2);
if (!toolsDirectory || !baseDirectory || !headDirectory) {
  throw new Error('Provide the audit-tool, base checkout and head checkout directories.');
}

const resolveTools = createRequire(resolve(toolsDirectory, 'package.json'));
const lighthouseEntry = resolveTools.resolve('lighthouse');
const { default: lighthouse } = await import(pathToFileURL(lighthouseEntry));
const { launch } = await import(pathToFileURL(createRequire(lighthouseEntry).resolve('chrome-launcher')));
const { connect } = await import(pathToFileURL(createRequire(lighthouseEntry).resolve('puppeteer-core')));
const routes = [
  ['Home', '/'],
  ['Search', '/search?q=candle'],
  ['Category', '/category/handmade'],
  ['Product', '/p/aura-candles-vanilla-soy-candle'],
];
const metricIds = ['largest-contentful-paint', 'cumulative-layout-shift', 'total-blocking-time'];
const contentTypes = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.webp': 'image/webp',
  '.png': 'image/png',
};

async function buildFixture(root, outDir) {
  process.env.VITE_FEATURES_GRIEVANCE = 'true';
  const requireFromCheckout = createRequire(resolve(root, 'package.json'));
  const { build } = await import(pathToFileURL(requireFromCheckout.resolve('vite')));
  await build({
    root: resolve(root),
    envDir: false,
    logLevel: 'error',
    define: {
      'import.meta.env.PROD': 'false',
      'import.meta.env.VITE_DATA_SOURCE': '"mock"',
      'import.meta.env.VITE_FEATURES_GRIEVANCE': '"true"',
      'import.meta.env.VITE_SENTRY_DSN': '""',
    },
    build: { outDir },
  });
}

function staticServer(directory) {
  const cache = new Map();
  return createServer(async (req, res) => {
    const filename = new URL(req.url, 'http://127.0.0.1').pathname;
    const file = resolve(directory, '.' + (extname(filename) ? filename : '/index.html'));
    if (!file.startsWith(directory + sep)) {
      res.writeHead(404).end();
      return;
    }
    try {
      if (!cache.has(file)) {
        const raw = await readFile(file);
        const zipped = ['.html', '.js', '.css', '.svg'].includes(extname(file)) ? gzipSync(raw) : null;
        cache.set(file, { raw, zipped });
      }
      const { raw, zipped } = cache.get(file);
      res.setHeader('content-type', contentTypes[extname(file)] ?? 'application/octet-stream');
      if (zipped && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '')) {
        res.setHeader('content-encoding', 'gzip');
        res.end(zipped);
      } else {
        res.end(raw);
      }
    } catch {
      res.writeHead(404).end();
    }
  });
}

function listen(server) {
  return new Promise((resolveListen, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolveListen);
  });
}

async function navigate(server, chrome, route, throttlingMethod) {
  const url = `http://127.0.0.1:${server.address().port}${route}`;
  const { lhr } = await lighthouse(url, {
    port: chrome.port,
    onlyCategories: ['performance'],
    throttlingMethod,
    blockedUrlPatterns: ['https://*'],
    logLevel: 'error',
  });
  if (lhr.runtimeError) throw new Error(`${route}: ${lhr.runtimeError.message}`);
  const data = metricIds.map((id) => lhr.audits[id]?.numericValue);
  if (data.some((value) => !Number.isFinite(value))) throw new Error(`Missing Lighthouse metrics for ${route}.`);
  const requests = (lhr.audits['network-requests']?.details?.items ?? [])
    .filter((item) => item.url.startsWith(new URL(url).origin))
    .map((item) => ({
      file: new URL(item.url).pathname,
      bytes: item.transferSize,
      start: Math.round(item.networkRequestTime),
      end: Math.round(item.networkEndTime),
    }));
  const observedLcp = lhr.audits.metrics?.details?.items?.[0]?.observedLargestContentfulPaint;
  const fcp = lhr.audits['first-contentful-paint'].numericValue;
  const lcpNode = lhr.audits['lcp-breakdown-insight']?.details?.items?.find((item) => item.type === 'node');
  return { data, requests, observedLcp, fcp, lcpNode: lcpNode?.nodeLabel, blocking: lhr.audits['render-blocking-insight']?.details?.items, chains: lhr.audits['network-dependency-tree-insight']?.details?.items };
}


const scratch = await mkdtemp(join(tmpdir(), 'tibu-lcp-diagnostics-'));
const variants = {
  main: {},
  draft: {},
  'one-css': {
    'src/components/MarketplaceStyles.jsx': source => source.replace("import '../styles/detail-layout.css';\n", ''),
    'src/styles/marketplace.css': source => '@import "./detail-layout.css";\n' + source,
  },
  'no-banner-image': {
    'src/pages/category/CategoryPage.jsx': source => source.replace(/^import CategoryArt .*\n/m, '').replace(/<CategoryArt slug=\{slug\} \/>/, ''),
  },
  'no-detail-fallback': {
    'src/pages/product/ProductPage.jsx': source => source.replace(/^import CategoryImageArt .*\n/m, '').replace(/ imageFallback=\{<CategoryImageArt categorySlug=\{product.categorySlug\} \/>\}/, ''),
  },
};
variants.combined = Object.assign({}, variants['one-css'], variants['no-banner-image'], variants['no-detail-fallback']);
const servers = {};
let chrome;
try {
  for (const [variant, patches] of Object.entries(variants)) {
    const root = resolve(variant === 'main' ? baseDirectory : headDirectory);
    const dir = join(scratch, variant);
    const originals = new Map();
    try {
      for (const [path, edit] of Object.entries(patches)) {
        const file = join(root, path);
        const original = await readFile(file, 'utf8');
        const changed = edit(original);
        if (original === changed) throw Error('Test variant did not change ' + path);
        originals.set(file, original);
        await writeFile(file, changed);
      }
      await buildFixture(root, dir);
    } finally {
      for (const [file, source] of originals) await writeFile(file, source);
    }
    const assets = await readdir(join(dir, 'assets'));
    console.log(JSON.stringify({ variant, styles: await Promise.all(assets.filter(name => name.endsWith('.css')).map(async file => [file, gzipSync(await readFile(join(dir, 'assets', file))).length])) }));
    servers[variant] = staticServer(dir);
    await listen(servers[variant]);
  }
  chrome = await launch({ chromeFlags: ['--headless=new', '--disable-background-networking', '--disable-dev-shm-usage', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1', '--no-sandbox'] });
  for (const [name, route] of routes.filter(([name]) => ['Category', 'Product'].includes(name))) {
    const applicable = Object.keys(variants).filter(key => key !== (name === 'Category' ? 'no-detail-fallback' : 'no-banner-image'));
    for (const method of ['simulate', 'devtools']) {
      for (let run = 1; run <= (method === 'simulate' ? 3 : 1); run++) {
        for (const variant of run % 2 ? applicable : [...applicable].reverse()) {
          const result = await navigate(servers[variant], chrome, route, method);
          const requests = run === 1 ? result.requests.filter(r => /\.css$|\.webp$|\.jpg$|\.svg$|ProductPage|CategoryPage|CategoryArt|CategoryFallback|index-.*\.js|jsx-runtime|createLucideIcon|woff2/.test(r.file)) : undefined;
          console.log(JSON.stringify({ route: name, variant, method, run, lcp: Math.round(result.data[0]), cls: result.data[1], observed: result.observedLcp, node: result.lcpNode, requests }));
        }
      }
    }
  }
} finally {
  await chrome?.kill();
  for (const server of Object.values(servers)) server.close();
  await rm(scratch, { recursive: true, force: true });
}
