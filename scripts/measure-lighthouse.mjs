import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import verifyDiscovery from './verify-discovery.mjs';
import verifyShell from './verify-shell.mjs';
import verifyOverlays from './verify-overlays.mjs';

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

async function buildFixture(root, outDir, production = false, plugins = []) {
  const requireFromCheckout = createRequire(resolve(root, 'package.json'));
  const { build } = await import(pathToFileURL(requireFromCheckout.resolve('vite')));
  const { output } = await build({
    root: resolve(root),
    plugins,
    envDir: false,
    logLevel: 'error',
    define: production ? {} : {
      'import.meta.env.PROD': 'false',
      'import.meta.env.VITE_DATA_SOURCE': '"mock"',
      'import.meta.env.VITE_SENTRY_DSN': '""',
    },
    build: { outDir, manifest: true, write: !production },
  });
  if (!production) return;
  const assets = new Map(output.map((asset) => [asset.fileName, asset]));
  const manifest = JSON.parse(assets.get('.vite/manifest.json').source);
  const initial = new Set();
  function visit(key) {
    if (initial.has(key)) return;
    initial.add(key);
    for (const dependency of manifest[key].imports ?? []) visit(dependency);
  }
  for (const [key, chunk] of Object.entries(manifest)) {
    if (chunk.isEntry) visit(key);
  }
  console.log(`Initial production JS (${outDir}, ${initial.size} chunks)`);
  for (const key of initial) {
    const { file } = manifest[key];
    const { name, code, modules } = assets.get(file);
    const importers = [...initial].filter((entry) => manifest[entry].imports?.includes(key));
    const sources = Object.entries(modules)
      .filter(([, module]) => module.renderedLength)
      .sort(([, a], [, b]) => b.renderedLength - a.renderedLength)
      .slice(0, 8)
      .map(([id]) => id.split(/[/\\\\](?:src|node_modules)[/\\\\]/).at(-1));
    console.log(JSON.stringify({ key, name, file, gzip: gzipSync(code).length, importers, sources }));
  }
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
  const requests = (lhr.audits['network-requests']?.details?.items ?? [])
    .filter((item) => item.url.startsWith(new URL(url).origin) && /\.(js|css|woff2?)$/.test(item.url))
    .map((item) => ({
      file: new URL(item.url).pathname,
      bytes: item.transferSize,
      start: Math.round(item.networkRequestTime),
      end: Math.round(item.networkEndTime),
    }));
  const observedLcp = lhr.audits.metrics?.details?.items[0].observedLargestContentfulPaint;
  const lcpNode = lhr.audits['lcp-breakdown-insight']?.details?.items?.find((item) => item.type === 'node');
  const fcp = lhr.audits['first-contentful-paint'].numericValue;
  const lcpPhases = lhr.audits['lcp-breakdown-insight']?.details?.items?.find((item) => item.type === 'table')?.items;
  return { data, requests, observedLcp, fcp, lcpPhases, lcpNode, version: lhr.lighthouseVersion, browser: lhr.environment.hostUserAgent };
}

async function checkContactBarClearance(page, origin, failures) {
  const cases = [
    ['/p/aura-candles-vanilla-soy-candle', '.product-info section:last-child p'],
    ['/b/aura-candles?tab=reviews', 'main [role="tabpanel"] ul li:last-child > p'],
  ];

  for (const [route, finalText] of cases) {
    for (const width of [360, 390, 430]) {
      await page.setViewport({ width, height: 660, isMobile: true, hasTouch: true });
      await page.goto(origin + route);
      await page.waitForSelector(finalText, { visible: true, timeout: 8000 });
      for (const fontSize of [100, 150]) {
        const result = await page.evaluate(async (selector, size) => {
          document.documentElement.style.fontSize = `${size}%`;
          await document.fonts.ready;
          const root = document.scrollingElement;
          const footer = document.querySelector('footer');
          window.scrollTo(0, 0);
          const pinnedAtStart = Math.abs(footer.getBoundingClientRect().bottom - innerHeight) < 1;

          window.scrollTo(0, root.scrollHeight);
          await new Promise((done) => requestAnimationFrame(done));
          const atBottom = root.scrollTop > 0 && Math.abs(root.scrollHeight - root.clientHeight - root.scrollTop) < 1;
          const end = document.querySelector('.detail-end');
          const contentBottom = end.getBoundingClientRect().bottom - parseFloat(getComputedStyle(end).paddingBottom);
          const bar = footer.getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(document.querySelector(selector));
          const lastLine = Array.from(range.getClientRects()).at(-1);
          return {
            atBottom,
            pinnedAtStart,
            pinnedAtEnd: Math.abs(bar.bottom - innerHeight) < 1,
            visible: Boolean(lastLine && lastLine.top >= 0 && lastLine.bottom <= bar.top),
            gap: bar.top - contentBottom,
          };
        }, finalText, fontSize);
        if (!result.atBottom || !result.pinnedAtStart || !result.pinnedAtEnd || !result.visible || result.gap < 15.5) {
          failures.push(`${route} at ${width}px and ${fontSize}% text: ${JSON.stringify(result)}`);
        }
      }
    }
  }
}

async function smokeTest(server, chrome) {
  const browser = await connect({ browserURL: `http://127.0.0.1:${chrome.port}` });
  const context = await browser.createBrowserContext();
  const widths = [360, 390, 430, 767, 768, 1023, 1024, 1280, 1440];
  const cases = [
    ['/', 'Shop by category'],
    ['/search?q=candle', 'Vanilla Soy Candle'],
    ['/p/aura-candles-vanilla-soy-candle', 'Vanilla Soy Candle'],
    ['/category/handmade', 'Handmade'],
    ['/b/aura-candles', 'Aura Candles'],
    ['/profile', 'Your Tibu account'],
  ];
  try {
    const page = await context.newPage();
    const failures = [];
    page.on('pageerror', (error) => failures.push(error.message));
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    for (const [route, expected] of cases) {
      await page.goto(`http://127.0.0.1:${server.address().port}${route}`);
      await page.waitForFunction((text) => document.querySelector('#root').innerText.includes(text),
        { timeout: 8000 }, expected);
      for (const width of widths) {
        await page.setViewport({ width, height: 844 });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
        if (overflow) failures.push(`${route} at ${width}px: document overflows horizontally`);
      }
    }
    await verifyDiscovery(page, `http://127.0.0.1:${server.address().port}`, widths);
    console.log('Discovery grids, Search Back, inclusive prices, Category tabs and desktop details passed.');
    await verifyShell(page, `http://127.0.0.1:${server.address().port}`);
    if (failures.length) throw new Error(failures.join('\n'));
    console.log(`Desktop Chromium smoke passed ${cases.length * widths.length} route/width checks at ${widths.join('/')}px.`);
    await checkContactBarClearance(page, `http://127.0.0.1:${server.address().port}`, failures);
    if (failures.length) throw new Error(failures.join('\n'));
    console.log('Contact bars passed 12 scroll checks at 360/390/430px with default and 150% text.');
  } finally {
    await context.close();
    browser.disconnect();
  }
}

function median(samples) {
  return metricIds.map((_, index) => samples.map((sample) => sample[index]).sort((a, b) => a - b)[1]);
}

function format([lcp, cls, tbt]) {
  return `${Math.round(lcp)} ms | ${cls.toFixed(3)} | ${Math.round(tbt)} ms`;
}

const scratch = await mkdtemp(join(tmpdir(), 'tibu-lighthouse-'));
const base = join(scratch, 'base');
const head = join(scratch, 'head');
const baseServer = staticServer(base);
const headServer = staticServer(head);
const homeFiles = [
  'pages/home/LocationPrompt.jsx',
  'pages/home/AvailableTodaySection.jsx',
  'pages/home/NearYouSection.jsx',
  'pages/home/NewBusinessesSection.jsx',
  'pages/home/NewProductsSection.jsx',
  'pages/home/BusinessRowSkeleton.jsx',
  'pages/home/ProductRowSkeleton.jsx',
  'components/CategoryShortcuts.jsx',
  'components/HorizontalScroller.jsx',
  'components/SectionHeader.jsx',
  'components/BusinessCard.jsx',
  'components/ProductCard.jsx',
];
const baselineHome = new Map(await Promise.all(homeFiles.map(async (file) => [
  file, await readFile(resolve(baseDirectory, 'src', file), 'utf8'),
])));
const probes = [
  ['home-layout', (path) => baselineHome.get(path)],
  ['location-banner', (path) => path === homeFiles[0] ? baselineHome.get(path) : undefined],
  ['no-mock-wait', (path, source) => path === 'services/mock/index.js' ? source.replace('const DELAY_MS = 150;', 'const DELAY_MS = 0;') : undefined],
  ['skip-discovery-css', (path, source) => path === 'index.css' ? source.replace('@import "./styles/discovery.css";', '') : undefined],
].map(([name, transform]) => {
  const outDir = join(scratch, name);
  return { name, transform, outDir, server: staticServer(outDir) };
});
let chrome;
try {
  const productionEnv = {
    VITE_DATA_SOURCE: 'supabase',
    VITE_SUPABASE_URL: 'https://supabase.example.invalid',
    VITE_SUPABASE_ANON_KEY: 'size-measurement-placeholder',
    VITE_SITE_URL: 'https://tibu.example.invalid',
    VITE_SENTRY_DSN: 'size-measurement-placeholder',
  };
  const priorEnv = new Map(Object.keys(productionEnv).map((key) => [key, process.env[key]]));
  try {
    Object.assign(process.env, productionEnv);
    await buildFixture(baseDirectory, base, true);
    await buildFixture(headDirectory, head, true);
  } finally {
    for (const [key, value] of priorEnv) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
  await buildFixture(baseDirectory, base);
  await buildFixture(headDirectory, head);
  await listen(baseServer);
  await listen(headServer);
  chrome = await launch({
    chromeFlags: [
      '--headless=new',
      '--disable-background-networking',
      '--disable-dev-shm-usage',
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1',
      '--no-sandbox',
    ],
  });

  console.log('');
  console.log('## Lighthouse mobile · three cold runs per route');
  console.log('');
  console.log('| Route | Before LCP | Before CLS | Before TBT | After LCP | After CLS | After TBT |');
  console.log('|---|---:|---:|---:|---:|---:|---:|');
  let environment;
  for (const [name, route] of routes) {
    const before = [];
    const after = [];
    for (let run = 0; run < 3; run += 1) {
      const order = run === 1 ? [['PR', headServer], ['main', baseServer]] : [['main', baseServer], ['PR', headServer]];
      const samples = {};
      for (const [label, server] of order) {
        samples[label] = await navigate(server, chrome, route);
        const { data, requests, observedLcp, fcp, lcpPhases, lcpNode } = samples[label];
        console.log(JSON.stringify({ route: name, label, run: run + 1, data, observedLcp, fcp, lcpPhases, lcpNode,
          ...(run === 0 ? { requests } : {}) }));
      }
      const { main: previous, PR: current } = samples;
      before.push(previous.data);
      after.push(current.data);
      environment = current;
    }
    console.log(`| ${name} | ${format(median(before))} | ${format(median(after))} |`);
  }
  console.log('');
  console.log(`Lighthouse ${environment.version}, simulated mobile throttling, optimized loopback fixtures. ${environment.browser}`);
  for (const { name, transform, outDir, server } of probes) {
    await buildFixture(headDirectory, outDir, false, [{
      name: 'home-lcp-' + name,
      enforce: 'pre',
      transform(source, id) {
        const path = id.replaceAll('\\\\', '/').split('/src/').at(-1);
        return transform(path, source);
      },
    }]);
    await listen(server);
    const values = [];
    for (let index = 0; index < 2; index += 1) {
      const { data, fcp, observedLcp, lcpNode, lcpPhases } = await navigate(server, chrome, '/');
      values.push({ data, fcp, observedLcp, lcpNode, lcpPhases });
    }
    console.log(JSON.stringify({ homeProbe: name, values }));
  }
  const browser = await connect({ browserURL: `http://127.0.0.1:${chrome.port}` });
  try {
    await verifyOverlays(headDirectory, browser);
  } finally {
    browser.disconnect();
  }
  await smokeTest(headServer, chrome);
} finally {
  for (const { server } of probes) server.close();
  await chrome?.kill();
  baseServer.close();
  headServer.close();
  await rm(scratch, { recursive: true, force: true });
}
