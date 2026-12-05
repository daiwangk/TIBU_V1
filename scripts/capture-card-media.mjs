import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { discoveryFixture } from './verify-discovery-states.mjs';

const fixtureAccount = {
  role: 'customer',
  session: { userId: 'discovery-viewer', email: 'fixture@example.invalid' },
  savedProducts: ['aura-candles-vanilla-soy-candle', 'crochet-by-sarah-crochet-flowers'],
  savedBusinessIds: ['lavish-glow', 'crochet-by-sarah'],
};
const views = [
  ['home', '/', '.home-row[data-kind="businesses"] .business-link'],
  ['search-products', '/search?q=crochet', '.product-link'],
  ['search-businesses', '/search?q=candle&tab=businesses', '.business-link'],
  ['saved-products', '/saved', '.product-link', fixtureAccount],
  ['saved-businesses', '/saved?tab=businesses', '.business-link', fixtureAccount],
  ['cakes', '/category/desserts', '.product-link'],
  ['jewellery', '/category/jewellery', '.product-link'],
];

async function openFixture(root) {
  const require = createRequire(resolve(root, 'package.json'));
  const { createServer } = await import(pathToFileURL(require.resolve('vite')));
  const app = await createServer({
    root: resolve(root),
    envDir: false,
    define: { 'import.meta.env.VITE_DATA_SOURCE': '"mock"', 'import.meta.env.VITE_SENTRY_DSN': '""' },
    server: { host: '127.0.0.1', port: 0, hmr: false },
    logLevel: 'error',
    plugins: [discoveryFixture],
  });
  await app.listen();
  return app;
}

async function verifyFirstCard(browser, origin) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  const businesses = '.home-row[data-kind="businesses"] .business-link';
  const card = businesses + '[href="/b/lavish-glow"]';
  let pending;
  try {
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.setRequestInterception(true);
    page.on('request', request => {
      if (request.url().endsWith('/demo-media/candles.jpg') && !pending) {
        pending = request;
      } else {
        void request.continue();
      }
    });
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector(businesses + ' .category-image-art svg');
    assert.equal(await page.$eval(businesses, first => {
      const art = first.querySelector('.category-image-art');
      return art && getComputedStyle(art).visibility === 'visible' && !!art.querySelector('svg');
    }), true, 'First New businesses card should show its category icon');
    await page.waitForSelector(card + ' img');
    const placeholder = await page.$eval(card, element => ({
      pending: !element.querySelector('img').complete,
      art: getComputedStyle(element.querySelector('.category-image-art')).visibility,
      icon: element.querySelector('.category-image-art svg').getBoundingClientRect().width,
    }));
    assert.ok(pending && placeholder.pending && placeholder.art === 'visible' && placeholder.icon > 0, 'First business fallback should be visible while its photo waits');
    await pending.abort();
    await page.waitForSelector(card + ' img[hidden]');
    assert.equal(await page.$eval(card + ' .category-image-art', node => getComputedStyle(node).visibility), 'visible');
    console.log('First New businesses card shows its category icon. A photo card keeps its icon visible during a pending request and after failure.');
  } finally {
    await context.close();
  }
}

async function verifyMedia(page, width, name) {
  const measurements = await page.evaluate(() => {
    return [...document.querySelectorAll('.product-media, .business-logo')].slice(0, 24).map(media => {
      const img = media.querySelector('img:not([hidden])');
      const bounds = media.getBoundingClientRect();
      const imgBounds = img?.getBoundingClientRect();
      const style = img ? getComputedStyle(img) : null;
      return {
        ratio: bounds.width / bounds.height,
        expected: media.classList.contains('business-logo') ? 16 / 10 : 4 / 3,
        fill: !img || (style.objectFit === 'cover' && style.padding === '0px' &&
          Math.abs(bounds.width - imgBounds.width) < 1 && Math.abs(bounds.height - imgBounds.height) < 1),
      };
    });
  });
  assert.ok(measurements.length && measurements.every(row => Math.abs(row.ratio - row.expected) < .025 && row.fill), name + ' at ' + width + 'px has incorrect media geometry: ' + JSON.stringify(measurements));
  if (name === 'home') {
    const icons = await page.$$eval('.category-disc', nodes => nodes.map(disc => [disc.offsetWidth, disc.querySelector('svg').getBoundingClientRect().width]));
    assert.ok(icons.length && icons.every(([circle, icon]) => circle >= 72 && circle <= 80 && icon >= 32 && icon <= 36));
  }
}

export default async function captureCardMedia(browser, before, after, output) {
  await mkdir(output, { recursive: true });
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = 'development';
  try {
    for (const [label, root] of [['before', before], ['after', after]]) {
      const app = await openFixture(root);
      const context = await browser.createBrowserContext();
      const origin = 'http://127.0.0.1:' + app.httpServer.address().port;
      try {
        for (const width of [390, 1280]) {
          for (const [name, path, ready, account] of views) {
            const page = await context.newPage();
            await page.setViewport({ width, height: 844, isMobile: width === 390, hasTouch: width === 390 });
            await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
            await page.evaluateOnNewDocument(value => {
              window.discoveryFixture = { methods: [], calls: 0, ...value };
            }, account);
            await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
            await page.waitForSelector(ready, { visible: true });
            if (name === 'home') await page.waitForFunction(() => document.querySelector('link[data-home-styles]')?.sheet);
            await page.evaluate(async () => {
              const photos = [...document.querySelectorAll('img')];
              for (const photo of photos) photo.loading = 'eager';
              await Promise.allSettled(photos.map(photo => photo.decode()));
              await document.fonts.ready;
              window.scrollTo(0, 0);
            });
            if (label === 'after') await verifyMedia(page, width, name);
            await page.screenshot({ path: join(output, [name, width, label].join('-') + '.png'), fullPage: true });
            await page.close();
          }
        }
        if (label === 'after') await verifyFirstCard(browser, origin);
      } finally {
        await context.close();
        await app.close();
      }
    }
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  }
  console.log('Captured 28 card media comparison screenshots at 390 and 1280px.');
}
