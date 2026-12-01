import { mkdtemp, readFile, rm } from 'node:fs/promises';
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

async function buildFixture(root, outDir, production = false) {
  const requireFromCheckout = createRequire(resolve(root, 'package.json'));
  const { build } = await import(pathToFileURL(requireFromCheckout.resolve('vite')));
  return build({
    root: resolve(root),
    envDir: false,
    logLevel: 'error',
    define: {
      ...(!production && {
        'import.meta.env.PROD': 'false',
        'import.meta.env.VITE_DATA_SOURCE': '"mock"',
        'import.meta.env.VITE_SENTRY_DSN': '""',
      }),
    },
    build: { outDir, write: !production },
  });
}

function staticServer(directory, transform = (raw) => raw) {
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
        const source = await readFile(file);
        const raw = extname(file) === '.css' ? transform(source) : source;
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

async function navigate(server, chrome, route) {
  const url = `http://127.0.0.1:${server.address().port}${route}`;
  const { lhr } = await lighthouse(url, {
    port: chrome.port,
    onlyCategories: ['performance'],
    throttlingMethod: 'simulate',
    blockedUrlPatterns: ['https://*'],
    logLevel: 'error',
  });
  if (lhr.runtimeError) throw new Error(`${route}: ${lhr.runtimeError.message}`);
  const data = metricIds.map((id) => lhr.audits[id]?.numericValue);
  if (data.some((value) => !Number.isFinite(value))) throw new Error(`Missing Lighthouse metrics for ${route}.`);
  return { data, version: lhr.lighthouseVersion, browser: lhr.environment.hostUserAgent };
}

function median(samples) {
  return metricIds.map((_, index) => samples.map((sample) => sample[index]).sort((a, b) => a - b)[Math.floor(samples.length / 2)]);
}

function format([lcp, cls, tbt]) {
  return `${Math.round(lcp)} ms | ${cls.toFixed(3)} | ${Math.round(tbt)} ms`;
}


const requireFromHead = createRequire(resolve(headDirectory, 'package.json'));
const postcss = requireFromHead('postcss');
const headerSelectors = new Set([
  '.shell-header', '.shell-toolbar', '.header-brand', '.header-tagline',
  '.header-action', '.header-badge', '.shell-header>.header-search',
  '.app-shell:not(:has(.shell-header)) .shell-body', '.header-search',
  '.route-sticky', '.route-sticky-tabs',
]);
const normal = (selector) => selector.trim().replace(/\s*>\s*/g, '>');
const counters = {};
function cssVariant({ fade, sticky }, name) {
  return (source) => {
    const css = postcss.parse(source.toString());
    let fadeCount = 0;
    let stickyCount = 0;
    if (fade) {
      css.walkRules((rule) => {
        if (rule.selectors.includes('.shell-content>:not(.route-loading)') ||
          rule.selectors.some((selector) => normal(selector) === '.shell-content>:not(.route-loading)')) {
          rule.remove();
          fadeCount += 1;
        }
      });
      css.walkAtRules('keyframes', (rule) => {
        if (rule.params === 'page-entry') { rule.remove(); fadeCount += 1; }
      });
    }
    if (sticky) {
      css.walkRules((rule) => {
        const keep = rule.selectors.filter((selector) => !headerSelectors.has(normal(selector)));
        if (keep.length !== rule.selectors.length) {
          stickyCount += rule.selectors.length - keep.length;
          if (keep.length) rule.selectors = keep;
          else rule.remove();
        }
      });
      css.walkDecls('scroll-padding-block-start', (decl) => {
        if (decl.value.includes('--shell-top')) { decl.remove(); stickyCount += 1; }
      });
    }
    const prev = counters[name] ?? [0, 0];
    counters[name] = [prev[0] + fadeCount, prev[1] + stickyCount];
    return Buffer.from(css.toString());
  };
}

async function reportDesktopCss(outDir) {
  Object.assign(process.env, {
    VITE_DATA_SOURCE: 'supabase',
    VITE_SUPABASE_URL: 'https://supabase.example.invalid',
    VITE_SUPABASE_ANON_KEY: 'size-measurement-placeholder',
    VITE_SITE_URL: 'https://tibu.example.invalid',
    VITE_SENTRY_DSN: 'size-measurement-placeholder',
  });
  const { output } = await buildFixture(headDirectory, outDir, true);
  const original = output.filter((item) => item.fileName.endsWith('.css'));
  let common = 0;
  let desktop = '';
  let found = 0;
  for (const asset of original) {
    const css = postcss.parse(asset.source.toString());
    css.walkAtRules('media', (rule) => {
      if (!rule.params.includes('64rem')) return;
      const node = rule.nodes.find((child) =>
        child.type === 'rule' && child.selector === ':root' &&
        child.nodes.some((decl) => decl.prop === '--shell-top' && decl.value.includes('--spacing-desktop-header')));
      if (!node) return;
      const specific = rule.clone({ nodes: [] });
      const selectors = new Set([':root','.app-shell','.shell-body','.shell-header','.shell-toolbar','.header-search']);
      for (const child of [...rule.nodes]) {
        const selected = child.type === 'rule' && selectors.has(child.selector);
        if (!selected) continue;
        specific.append(child.clone());
        child.remove();
        found += 1;
      }
      desktop += specific.toString();
      if (rule.nodes.length === 0) rule.remove();
    });
    common += gzipSync(css.toString()).length;
  }
  if (found !== 6) throw Error('Expected six desktop shell rules, found '+found);
  const emitted = original.reduce((sum, asset) => sum + gzipSync(asset.source).length, 0);
  console.log('Desktop CSS gzip '+JSON.stringify({emitted, common, desktop:gzipSync(desktop).length, removed:emitted-common, raw:Buffer.byteLength(desktop)}));
}

const scratch = await mkdtemp(join(tmpdir(), 'tibu-lighthouse-'));
const base = join(scratch, 'base');
const head = join(scratch, 'head');
const baseServer = staticServer(base);
const variants = {
  'unchanged': staticServer(head),
  'fade-off': staticServer(head, cssVariant({ fade: true }, 'fade-off')),
  'sticky-off': staticServer(head, cssVariant({ sticky: true }, 'sticky-off')),
  'both-off': staticServer(head, cssVariant({ fade: true, sticky: true }, 'both-off')),
};
let chrome;
try {
  await reportDesktopCss(join(scratch, 'size'));
  await buildFixture(baseDirectory, base);
  await buildFixture(headDirectory, head);
  await listen(baseServer);
  for (const server of Object.values(variants)) await listen(server);
  chrome = await launch({
    port: 9222,
    chromeFlags: [
      '--headless=new',
      '--disable-background-networking',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1',
      '--no-sandbox',
    ],
  });
  const route = '/search?q=candle';
  await navigate(baseServer, chrome, route);
  for (const [variant, server] of Object.entries(variants)) {
    const results = { base: [], head: [] };
    const servers = { base: baseServer, head: server };
    for (let pair = 1; pair <= 5; pair += 1) {
      for (const side of (pair % 2 ? ['base', 'head'] : ['head', 'base'])) {
        const result = await navigate(servers[side], chrome, route);
        results[side].push(result.data);
        console.log('| Search run '+pair+' | '+variant+' | '+side+' | '+format(result.data)+' |');
      }
      const diff = results.head.at(-1)[0] - results.base.at(-1)[0];
      console.log('Search delta '+variant+' '+pair+' '+Math.round(diff));
    }
    for (const side of ['base', 'head']) {
      console.log('| Search median | '+variant+' | '+side+' | '+format(median(results[side]))+' |');
    }
    if (variant !== 'unchanged') {
      const [fade, sticky] = counters[variant] ?? [];
      if ((variant !== 'sticky-off' && fade !== 2) || (variant !== 'fade-off' && !(sticky >= 10))) {
        throw Error('CSS substitutions missing for '+variant+': '+JSON.stringify(counters));
      }
      console.log('CSS substitutions '+variant+' '+JSON.stringify([fade,sticky]));
    }
  }
} finally {
  await chrome?.kill();
  baseServer.close();
  for (const server of Object.values(variants)) server.close();
  await rm(scratch, { recursive: true, force: true });
}
