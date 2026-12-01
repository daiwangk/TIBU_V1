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
    build: { outDir, write: !production, manifest: true },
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
  const observed = lhr.audits.metrics?.details?.items?.[0]?.observedLargestContentfulPaint;
  const hits = (lhr.audits['network-requests']?.details?.items ?? []).filter((r) =>
    /\/assets\/(?:index|SearchPage|Tabs|Switch|Select|Skeleton|arrow-left|nunito-sans-latin-600-normal)-.*\.(css|js|woff2)$/.test(r.url));
  const chain = hits.map(({ url, networkRequestTime, networkEndTime, transferSize }) =>
    [url.split('/').at(-1), networkRequestTime, networkEndTime, transferSize]);
  return { data, observed, chain, version: lhr.lighthouseVersion, browser: lhr.environment.hostUserAgent };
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


function moveSkipLinkWeight(source) {
  const css = postcss.parse(source.toString());
  const weights = [];
  let focus;
  css.walkRules((rule) => {
    if (rule.selector === '.skip-link:focus') focus = rule;
    if (rule.selector !== '.skip-link') return;
    for (const node of [...rule.nodes]) {
      if (node.type === 'decl' && ['--tw-font-weight','font-weight'].includes(node.prop)) {
        weights.push(node);
        node.remove();
      }
    }
  });
  if (!focus || weights.length === 0) throw Error('Skip link weight rules missing');
  focus.append(...weights);
  return Buffer.from(css.toString());
}

async function reportManifest(side, directory) {
  const data = JSON.parse(await readFile(join(directory, '.vite', 'manifest.json'), 'utf8'));
  function imports(root, seen = new Set()) {
    if (seen.has(root)) return seen;
    seen.add(root);
    for (const child of data[root].imports ?? []) imports(child, seen);
    return seen;
  }
  const entry = Object.keys(data).find((key) => data[key].isEntry);
  const search = Object.keys(data).find((key) => key.endsWith('/SearchPage.jsx'));
  const initial = imports(entry);
  for (const [scope, members] of [
    ['initial', [...initial]], ['search-only', [...imports(search)].filter((key) => !initial.has(key))],
  ]) {
    const sizes = await Promise.all(members.map(async (key) => {
      const file = data[key].file;
      return { file, gzip: gzipSync(await readFile(join(directory, file))).length };
    }));
    console.log('Search graph '+side+' '+scope+' '+JSON.stringify(sizes));
  }
}

const scratch = await mkdtemp(join(tmpdir(), 'tibu-lighthouse-'));
const base = join(scratch, 'base');
const head = join(scratch, 'head');
const baseServer = staticServer(base);
const variants = {
  'unchanged': staticServer(head),
  'weight-on-focus': staticServer(head, moveSkipLinkWeight),
};
let chrome;
try {
  await buildFixture(baseDirectory, base);
  await buildFixture(headDirectory, head);
  await reportManifest('base', base);
  await reportManifest('head', head);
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

  const control = ['base','unchanged','weight-on-focus'];
  const servers = { base: baseServer, ...variants };
  const groups = Object.fromEntries(control.map((name) => [name, []]));
  let environment;
  // Each condition occupies each slot once across the five rounds.
  for (let pair = 0; pair < 5; pair += 1) {
    const order = control.slice(pair).concat(control.slice(0, pair));
    for (const name of order) {
      const result = await navigate(servers[name], chrome, route);
      groups[name].push(result.data);
      environment = result;
      console.log('Search sample '+JSON.stringify({ round:pair+1, name, lcp:result.data[0],
        cls:result.data[1], tbt:result.data[2], observed:result.observed, chain:result.chain }));
    }
  }
  for (const name of control) {
    console.log('| Direct median | '+name+' | '+format(median(groups[name]))+' |');
  }
  console.log('CSS substitutions '+JSON.stringify(counters));
  console.log('Lighthouse '+environment.version+' '+environment.browser);
} finally {
  await chrome?.kill();
  baseServer.close();
  for (const server of Object.values(variants)) server.close();
  await rm(scratch, { recursive: true, force: true });
}
