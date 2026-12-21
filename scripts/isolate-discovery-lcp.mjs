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
const variants = { main: {}, draft: {}, inline: {
  'index.html': source => source.replace('<link rel="stylesheet" href="/home-layout.css" />', "<style data-home-geometry>\n/* Home geometry is available before the first React paint. */\n.home-intro {\n  isolation: isolate;\n  padding-block: calc(var(--spacing) * 2) calc(var(--spacing) * 4);\n  background:\n    radial-gradient(ellipse at 2% 20%, var(--color-editorial-blush), transparent 56%),\n    radial-gradient(ellipse at 95% 75%, var(--color-lavender), transparent 55%),\n    linear-gradient(var(--color-editorial-cream) 55%, var(--color-editorial-blush));\n}\n\n.home-categories { position: relative; z-index: 1; margin-block-start: calc(var(--spacing) * -19); }\n\n.home-categories .category-heading { position: relative; width: fit-content; margin-inline-start: var(--spacing-screen); border-radius: var(--radius-editorial-card); background: var(--color-editorial-plum); color: var(--color-primary-fg); min-height: 45px; flex-wrap: wrap; }\n\n.home-section { display: flex; min-width: 0; flex-direction: column; gap: calc(var(--spacing) * 3); }\n\n.home-section .section-heading { position: relative; font-size: var(--text-editorial-title); }\n\n.home-section .section-heading::after {\n  content: '';\n  display: block;\n  width: var(--spacing-icon-xl);\n  height: 3px;\n  margin-block-start: calc(var(--spacing) * 1);\n  border-radius: var(--radius-editorial-pill);\n  background: var(--color-editorial-coral);\n}\n\n.home-section .section-heading + p { order: -1; font-size: var(--text-editorial-label); font-weight: 700; }\n\n.home-page > .home-section { padding-block: calc(var(--spacing) * 4); background: var(--color-editorial-cream); }\n\n.category-tile, .category-tile-skeleton {\n  display: flex;\n  width: clamp(88px, 5.75rem, 150px);\n  flex: none;\n  scroll-snap-align: start;\n  flex-direction: column;\n  align-items: center;\n  gap: .5rem;\n  border-radius: var(--radius-card);\n  padding-block: .5rem;\n  text-decoration: none;\n}\n\n.category-disc, .category-disc-skeleton {\n  position: relative;\n  display: grid;\n  grid-template: minmax(0, 1fr) / minmax(0, 1fr);\n  width: 100%;\n  aspect-ratio: 1;\n  place-items: center;\n  border-radius: var(--radius-editorial-card);\n  background: var(--tint, var(--color-border));\n  box-shadow: var(--shadow-editorial-md);\n}\n.category-disc img { width: 92%; height: auto; border-radius: var(--radius-editorial-card); transform: translateY(-8%); }\n.category-label, .category-label-skeleton {\n  border-radius: var(--radius-editorial-pill);\n  text-align: center;\n  font-size: var(--text-meta);\n  font-weight: 700;\n  line-height: 1.3;\n  padding: .2rem .35rem;\n  color: var(--color-ink);\n}\n.category-label-skeleton { width: 75%; height: 1.54rem; background: var(--color-border); }\n\n.home-page .home-row { padding-bottom: .75rem; }\n\n.home-row .product-card-copy { padding: .75rem; }\n\n.home-row .business-card-copy, .home-row .business-row-skeleton > div { padding: .75rem; }\n\n@media (width < 64rem) {\n  .app-shell:has(.home-page) .shell-header { padding-block-start: calc(.75rem + env(safe-area-inset-top)); }\n  .app-shell:has(.home-page) .shell-header > .header-search { margin-block: .75rem 1.25rem; }\n}\n\n@media (width >= 64rem) {\n  :root:has(.home-page) { --shell-top: 4.5rem; }\n  .app-shell:has(.home-page) .shell-toolbar { gap: 1rem; height: calc(var(--shell-top) - 1px); }\n  .home-page .location-prompt { flex-direction: row; align-items: center; justify-content: space-between; padding-right: 3.5rem; }\n  .home-page :is(.location-prompt-copy, .location-prompt-actions) { padding-right: 0; }\n\n  .home-page .category-shortcuts {\n    gap: .5rem;\n    grid-template-columns: repeat(6, minmax(0, 1fr));\n  }\n\n  .home-page :is(.category-tile, .category-tile-skeleton) { width: 100%; max-width: 8rem; }\n}\n\n@media (width < 30rem) {\n  .home-categories { margin-block-start: calc(var(--spacing) * -17); }\n}\n\n@media (width < 48rem) {\n  .home-hero .hero-market { transform: translateY(calc(var(--spacing) * 22 + 10%)); }\n}\n.home-section .section-link > svg { display: none; }\n.home-section .section-link {\n  margin: 0;\n  padding-inline: calc(var(--spacing) * 3);\n  border-radius: var(--radius-editorial-pill);\n  background: var(--color-editorial-blush);\n  color: var(--color-primary);\n}\n.home-page .location-prompt-actions { min-block-size: 44px; }\n.location-title { font: 800 var(--text-reading)/1.2 var(--font-heading); }\n.location-dismiss { position: absolute; inset: calc(var(--spacing) * 1) calc(var(--spacing) * 1) auto auto; z-index: 1; color: inherit; }\n</style>"),
} };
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
  for (const [name, route] of routes.filter(([name]) => name === 'Home')) {
    const applicable = Object.keys(variants);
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
