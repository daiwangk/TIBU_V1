import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import verifyDiscovery from './verify-discovery.mjs';
import verifyShell from './verify-shell.mjs';
import verifyOverlays from './verify-overlays.mjs';

const [toolsDirectory, baseDirectory, headDirectory, beforeDirectory = baseDirectory] = process.argv.slice(2);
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
  ['Storefront', '/b/aura-candles'],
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
  '.jpg': 'image/jpeg',
};

function photoFixtures(heavy = false) {
  return {
    name: 'discovery-screenshot-fixtures',
    enforce: 'pre',
    transform(source, id) {
      if (!id.replaceAll('\\', '/').endsWith('/src/services/mock/fixtures.js')) return;
      return source + `
        const existingPhotos = [candlesPhoto, crochetPhoto, cakesPhoto, jewelleryPhoto];
        const names = [
          'Hand-poured amber and vanilla candle in a reusable glass jar',
          'Handmade crochet flower bouquet with individually wrapped stems',
          'Chocolate and strawberry cupcakes with whipped ganache',
          'Freshwater pearl earrings with gold-toned hoops',
        ];
        products.forEach((product, index) => {
          const photo = index % existingPhotos.length;
          product.imageUrl = index % 5 === 4 ? null : existingPhotos[photo];
          if (${heavy}) product.images = existingPhotos.map((url, position) => ({ id: product.id + position, url, position }));
          if (index % 3 === 0) product.name = names[photo];
          product.price = [349, 1250, 2400, 580][photo];
        });
        businesses.forEach((business, index) => {
          if (${heavy}) business.bannerUrl = existingPhotos[(index + 1) % existingPhotos.length];
          if (index % 5 !== 4) business.logoUrl = existingPhotos[index % existingPhotos.length];
        });
        if (new URLSearchParams(location.search).has('empty-home')) {
          products.length = 0;
          businesses.length = 0;
        }`;
    },
  };
}

function eagerCategoryIcons() {
  return {
    name: 'category-icon-loading-experiment',
    enforce: 'pre',
    transform(source, id) {
      if (!id.replaceAll('\\', '/').endsWith('/src/components/CategoryArt.jsx')) return;
      const variant = source.replace('<img src={src} loading="lazy"', '<img src={src} loading="eager"');
      if (variant === source) throw new Error('Could not apply the category icon loading experiment.');
      return variant;
    },
  };
}

async function buildFixture(root, outDir, fixturePlugin) {
  process.env.VITE_FEATURES_GRIEVANCE = 'true';
  const requireFromCheckout = createRequire(resolve(root, 'package.json'));
  const { build } = await import(pathToFileURL(requireFromCheckout.resolve('vite')));
  await build({
    root: resolve(root),
    envDir: false,
    ...(fixturePlugin ? { plugins: [fixturePlugin] } : {}),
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

async function navigate(server, chrome, route, throttlingMethod = 'simulate', capture) {
  const url = `http://127.0.0.1:${server.address().port}${route}`;
  const { lhr, artifacts } = await lighthouse(url, {
    port: chrome.port,
    onlyCategories: ['performance'],
    throttlingMethod,
    blockedUrlPatterns: ['https://*'],
    logLevel: 'error',
  });
  if (lhr.runtimeError) throw new Error(`${route}: ${lhr.runtimeError.message}`);
  if (capture) await capture(artifacts, lhr);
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
  const shifts = lhr.audits['layout-shift-culprits-insight']?.details?.items;
  const lcpNode = lhr.audits['lcp-breakdown-insight']?.details?.items?.find((item) => item.type === 'node');
  return { data, requests, observedLcp, fcp, shifts,
    profile: { method: lhr.configSettings.throttlingMethod, throttling: lhr.configSettings.throttling, screen: lhr.configSettings.screenEmulation },
    lcpPhases: lhr.audits['lcp-breakdown-insight']?.details?.items,
    lcpNode: lcpNode?.nodeLabel, version: lhr.lighthouseVersion, browser: lhr.environment.hostUserAgent };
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

async function captureComparisons(browser, directory, beforeServer, afterServer) {
  await mkdir(directory, { recursive: true });
  const context = await browser.createBrowserContext();
  try {
    const page = await context.newPage();
    for (const [label, server] of [['before', beforeServer], ['after', afterServer]]) {
      for (const width of [390, 1280]) {
        await page.setViewport({ width, height: 844, isMobile: width === 390, hasTouch: width === 390 });
        for (const [name, path, ready] of [
          ['home', '/', '.category-tile'],
          ['search', '/search?q=candle', '.product-link'],
          ['category', '/category/handmade', '.discovery-products article'],
          ['product', '/p/aura-candles-vanilla-soy-candle', '.product-info h1'],
          ['home-empty', '/?empty-home=1', 'section[aria-label="New products"] .home-empty'],
        ]) {
          await page.goto(`http://127.0.0.1:${server.address().port}${path}`, { waitUntil: 'networkidle0' });
          await page.waitForSelector(ready, { visible: true });
          if (name === 'home') await page.waitForFunction(() => document.querySelectorAll('.home-row article').length >= 12);
          if (name === 'home-empty' && label === 'after') {
            const heights = await page.evaluate(() => [...document.querySelectorAll('.home-empty')].map(card => card.offsetHeight));
            if (heights.length !== 2 || heights.some(height => height < 88 || height > 100)) {
              throw new Error('Expected two compact Home empty cards: ' + heights.join(', '));
            }
          }
          await page.evaluate(async () => {
            await document.fonts.ready;
            await Promise.all([...document.images].filter(img => img.loading !== 'lazy').map(img => img.decode().catch(() => {})));
          });
          await page.screenshot({ path: join(directory, `${name}-${width}-${label}.png`), fullPage: true });
        }
      }
    }
    await page.setViewport({ width: 1280, height: 844, deviceScaleFactor: 3 });
    await page.goto(`http://127.0.0.1:${afterServer.address().port}/`, { waitUntil: 'networkidle0' });
    await page.waitForSelector('.category-tile img', { visible: true });
    await page.addStyleTag({ content: '.category-disc img { width: 80px; height: 80px; }' });
    const sizes = await page.$$eval('.category-tile img', async images => {
      await Promise.all(images.map(img => img.decode()));
      return images.map(img => [img.naturalWidth, img.naturalHeight]);
    });
    if (sizes.length !== 6 || sizes.some(([width, height]) => width !== 192 || height !== 192)) {
      throw new Error('Expected six category assets at 192 × 192 pixels');
    }
    const tiles = await page.$('.category-shortcuts');
    await tiles.screenshot({ path: join(directory, 'category-icons-80px-3x.png') });
  } finally {
    await context.close();
  }
}

async function checkCategoryLayout(page, origin, widths) {
  for (const [route, selector] of [['/', '.category-tile'], ['/category/crochet', '.category-banner h1'], ['/search?q=candle', '.product-link']]) {
    await page.goto(origin + route);
    await page.waitForSelector(selector, { visible: true });
    if (route === '/') await page.waitForSelector('.category-heading a', { visible: true });
    for (const width of widths) {
      await page.setViewport({ width, height: 844 });
      for (const size of [100, 150]) {
        const layoutIssue = await page.evaluate(async (scale) => {
          document.documentElement.style.fontSize = scale + '%';
          await document.fonts.ready;
          if (document.documentElement.scrollWidth > innerWidth) return 'page overflow';
          const banner = document.querySelector('.category-banner');
          if (banner && (banner.scrollHeight > banner.clientHeight || (innerWidth < 768 && banner.offsetHeight > 140))) return 'banner overflow';
          if (location.pathname !== '/') return;
          const tiles = [...document.querySelectorAll('.category-tile')];
          if (tiles.map(a => a.pathname.split('/').pop()).join() !== 'desserts,handmade,crochet,jewellery,fashion,gifts') return 'tile order';
          if (tiles.some(a => a.offsetHeight < 44 || a.offsetWidth < 44 || a.scrollWidth > a.clientWidth + 1)) return 'tile sizing';
          if (tiles.some(tile => tile.hasAttribute('data-selected') || tile.hasAttribute('aria-current'))) return 'Home tile selection';
          const link = document.querySelector('.category-heading a');
          if (!link || link.href !== document.querySelector('.hero-action')?.href || link.textContent.trim() !== 'See all') return 'category link';
          const hero = document.querySelector('.home-hero').getBoundingClientRect();
          const art = document.querySelector('.hero-market').getBoundingClientRect();
          if (art.left < hero.left || art.right > hero.right || art.bottom > hero.bottom) return 'hero art clipped';
          if (scale === 100 && innerWidth < 768 && (hero.height > 200 || Math.round(art.width) < 120 || Math.round(art.width) > 140)) {
            return `mobile hero sizing: ${hero.height}px high, illustration ${art.width}px wide`;
          }
          const tagline = document.querySelector('.header-tagline');
          if (tagline && (tagline.scrollWidth > tagline.clientWidth || tagline.getBoundingClientRect().bottom > document.querySelector('.header-search').getBoundingClientRect().top)) return 'brand tagline overflow';
        }, size);
        if (layoutIssue) throw new Error(`${route} ${width}px ${size}% text: ${layoutIssue}`);
      }
    }
    await page.evaluate(() => document.documentElement.style.removeProperty('font-size'));
  }
  console.log('Home, Search and Crochet passed reduced-motion checks at all widths with default and large text.');
}

// Exercise the built HTML on HTTP, which the single-file buyer preview bypasses.
async function verifyFirstPaint(browser, origin) {
  const context = await browser.createBrowserContext();
  try {
    const page = await context.newPage();
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.setRequestInterception(true);
    const held = [];
    let hold = true;
    page.on('request', request => {
      if (hold && request.resourceType() === 'script') held.push(request);
      else void request.continue();
    });
    const navigation = page.goto(origin);
    await page.waitForSelector('.intro-frame', { visible: true, timeout: 8000 });
    await page.evaluate(() => {
      window.homeExposed = false;
      function inspect() {
        if (document.querySelector('.welcome-dialog[open]')) return;
        const shell = document.querySelector('.app-shell');
        const cover = document.querySelector('.intro-frame');
        const bounds = cover.getBoundingClientRect();
        const covered = bounds.width >= innerWidth && bounds.height >= innerHeight &&
          getComputedStyle(cover).backgroundColor === 'rgb(255, 252, 250)' &&
          [[1, 1], [innerWidth / 2, innerHeight / 2], [innerWidth - 1, innerHeight - 1]]
            .every(([x, y]) => cover.contains(document.elementFromPoint(x, y)));
        if (shell) {
          const style = getComputedStyle(shell);
          const blocked = style.visibility === 'hidden' || style.interactivity === 'inert';
          if (!blocked || !covered) window.homeExposed = true;
        }
        requestAnimationFrame(inspect);
      }
      inspect();
      document.querySelector('.hero-action').focus();
      if (document.activeElement !== document.body) throw Error('Covered Home accepted focus');
    });
    hold = false;
    await Promise.all(held.map(request => request.continue()));
    await navigation;
    await page.waitForSelector('.welcome-dialog[open]', { visible: true, timeout: 8000 });
    if (await page.evaluate(() => window.homeExposed || !!document.querySelector('#root.intro'))) {
      throw Error('Home exposed before welcome or startup cover still mounted');
    }
    await page.tap('.welcome-skip');
    await page.waitForSelector('.hero-action', { visible: true });
    await page.reload({ waitUntil: 'networkidle0' });
    if (await page.$('#root.intro, .welcome-dialog[open]')) throw Error('Welcome repeated after Skip');
    console.log('First paint, dialog handoff, Skip and returning Home passed at 390x844.');
  } finally {
    await context.close();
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
        const overflow = await page.evaluate(() => {
          if (document.documentElement.scrollWidth <= innerWidth) return null;
          return [...document.querySelectorAll('main *')].filter(element => {
            const rect = element.getBoundingClientRect();
            return rect.width && rect.right > innerWidth && !element.closest('.discovery-scroll');
          }).slice(0, 8).map(element => element.getAttribute('class') ?? element.tagName);
        });
        if (overflow) failures.push(`${route} at ${width}px: document overflows horizontally (${overflow.join(', ')})`);
      }
    }
    await checkCategoryLayout(page, `http://127.0.0.1:${server.address().port}`, widths);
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
  return metricIds.map((_, index) => samples.map((sample) => sample[index]).sort((a, b) => a - b)[Math.floor(samples.length / 2)]);
}

function format([lcp, cls, tbt]) {
  return `${Math.round(lcp)} ms | ${cls.toFixed(3)} | ${Math.round(tbt)} ms`;
}

export { routes, buildFixture, photoFixtures, staticServer, listen, launch, connect, navigate };

if (import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await runChecks();

async function runChecks() {
const scratch = await mkdtemp(join(tmpdir(), 'tibu-lighthouse-'));
const base = join(scratch, 'base');
const head = join(scratch, 'head');
const eagerIcons = join(scratch, 'eager-icons');
const baseServer = staticServer(base);
const headServer = staticServer(head);
const eagerIconServer = staticServer(eagerIcons);
let chrome;
try {
  const heavy = process.env.TIBU_PHOTO_PAIRS === '1';
  await buildFixture(baseDirectory, base, heavy ? photoFixtures(true) : undefined);
  await buildFixture(headDirectory, head, heavy ? photoFixtures(true) : undefined);
  await buildFixture(headDirectory, eagerIcons, eagerCategoryIcons());
  await listen(baseServer);
  await listen(headServer);
  await listen(eagerIconServer);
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
  if (!heavy) {
    await smokeTest(headServer, chrome);
    const browser = await connect({ browserURL: `http://127.0.0.1:${chrome.port}` });
    try {
      await verifyFirstPaint(browser, `http://127.0.0.1:${headServer.address().port}/`);
      if (process.env.TIBU_DISCOVERY_SCREENSHOTS) {
        const photoBefore = join(scratch, 'photo-before');
        const photoAfter = join(scratch, 'photo-after');
        await buildFixture(beforeDirectory, photoBefore, photoFixtures());
        await buildFixture(headDirectory, photoAfter, photoFixtures());
        const beforeServer = staticServer(photoBefore);
        const afterServer = staticServer(photoAfter);
        try {
          await listen(beforeServer);
          await listen(afterServer);
          await captureComparisons(browser, process.env.TIBU_DISCOVERY_SCREENSHOTS, beforeServer, afterServer);
        } finally {
          beforeServer.close();
          afterServer.close();
        }
      }
      await verifyOverlays(headDirectory, browser);
    } finally {
      browser.disconnect();
    }
  }
  console.log('## Lighthouse mobile · five cold runs per route');
  console.log('');
  const summaries = [];
  let environment;
  for (const [name, route] of routes) {
    const before = [];
    const after = [];
    for (let run = 0; run < 5; run += 1) {
      const order = run % 2 ? [['PR', headServer], ['main', baseServer]] : [['main', baseServer], ['PR', headServer]];
      const samples = {};
      for (const [label, server] of order) {
        samples[label] = await navigate(server, chrome, route);
        const { data, requests, observedLcp, fcp, lcpNode } = samples[label];
        console.log(JSON.stringify({
          transfer: requests.reduce((totals, {file, bytes}) => {
            const type = file.endsWith('.js') ? 'js' : file.endsWith('.css') ? 'css'
              : /\.(webp|svg|png|jpe?g|avif)$/i.test(file) ? 'images' : file === route.split('?')[0] ? 'html' : 'other';
            totals[type] += bytes;
            return totals;
          }, {js:0,css:0,html:0,images:0,other:0}),
          route: name, label, run: run + 1, data, observedLcp, fcp, lcpNode,
          ...(run === 0 ? { requests } : {}),
        }));
      }
      const { main: previous, PR: current } = samples;
      before.push(previous.data);
      after.push(current.data);
      environment = current;
    }
    for (let run = 1; !heavy && ['Home', 'Category'].includes(name) && run <= 3; run++) {
      const samples = {};
      const order = [['main', baseServer], ['PR', headServer]];
      if (name === 'Home') order.push(['eagerIcons', eagerIconServer]);
      if (run % 2 === 0) order.reverse();
      for (const [label, server] of order) samples[label] = await navigate(server, chrome, route, 'devtools');
      const { main: networkBefore, PR: networkAfter } = samples;
      console.log(JSON.stringify({ route: name, mode: 'devtools', run,
        profile: networkAfter.profile,
        main: networkBefore.data, PR: networkAfter.data,
        mainLcpNode: networkBefore.lcpNode, prLcpNode: networkAfter.lcpNode,
        mainPhases: networkBefore.lcpPhases, prPhases: networkAfter.lcpPhases,
        ...(run === 1 ? { mainRequests: networkBefore.requests, prRequests: networkAfter.requests } : {}) }));
      if (run === 1) console.log(JSON.stringify({ shiftsFor: name, shifts: networkAfter.shifts }));
      if (name !== 'Home') continue;
      const iconRequests = ({ requests }) => requests.filter(({ file }) =>
        /\/(?:desserts|handmade|crochet|jewellery|fashion|gifts)-[^/]+\.webp$/.test(file));
      console.log(JSON.stringify({ route: name, mode: 'category-icon-experiment', run,
        eager: samples.eagerIcons.data, lazy: networkAfter.data,
        eagerRequests: iconRequests(samples.eagerIcons), lazyRequests: iconRequests(networkAfter),
        lazyLcpNode: networkAfter.lcpNode }));
    }
    summaries.push(`| ${name} | ${format(median(before))} | ${format(median(after))} |`);
  }
  console.log('');
  console.log('| Route | Before LCP | Before CLS | Before TBT | After LCP | After CLS | After TBT |');
  console.log('|---|---:|---:|---:|---:|---:|---:|');
  for (const summary of summaries) console.log(summary);
  console.log('');
  console.log(`Lighthouse ${environment.version}, simulated mobile throttling, optimized loopback fixtures. ${environment.browser}`);

} finally {
  await chrome?.kill();
  baseServer.close();
  headServer.close();
  eagerIconServer.close();
  await rm(scratch, { recursive: true, force: true });
}
}
