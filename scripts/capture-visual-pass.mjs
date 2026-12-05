import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { discoveryFixture } from './verify-discovery-states.mjs';

const productPath = '/p/aura-candles-vanilla-soy-candle';
const signedIn = {
  role: 'customer',
  session: { userId: 'discovery-viewer', email: 'fixture@example.invalid' },
};
const screens = [
  ['product', productPath, '.product-detail footer.detail-contact'],
  ['business', '/b/aura-candles', '.business-detail .product-title'],
  ['search', '/search?q=candle', '.product-title'],
  ['search-empty', '/search?q=zz-no-matching-item', '.state-layout'],
  ['category', '/category/handmade', '.product-title'],
  ['saved', '/saved', '.product-title', { ...signedIn, savedProducts: [
    'aura-candles-vanilla-soy-candle', 'roast-glow-coffee-scent-candle',
  ] }],
  ['saved-empty', '/saved', '.state-layout', signedIn],
  ['login', '/login', 'main form'],
  ['signup', '/signup', 'main form'],
  ['login-validation', '/login', 'main form', undefined, true],
];

const galleryFixture = {
  name: 'visual-gallery-fixture',
  enforce: 'pre',
  transform(source, id) {
    if (!id.replaceAll('\\', '/').split('?')[0].endsWith('/src/services/mock/index.js')) return;
    return source.replace('images: p.images.map((img) => ({ ...img })),',
      'images: window.visualGallery ?? p.images.map((img) => ({ ...img })),');
  },
};

async function makeFixture(root) {
  const getModule = createRequire(resolve(root, 'package.json'));
  const { createServer } = await import(pathToFileURL(getModule.resolve('vite')));
  const app = await createServer({
    root: resolve(root),
    envDir: false,
    define: { 'import.meta.env.VITE_DATA_SOURCE': '"mock"', 'import.meta.env.VITE_SENTRY_DSN': '""' },
    server: { host: '127.0.0.1', port: 0, hmr: false },
    logLevel: 'error',
    plugins: [discoveryFixture, galleryFixture],
  });
  await app.listen();
  return app;
}

export default async function captureVisualPass(browser, before, after, output) {
  await mkdir(output, { recursive: true });
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = 'development';
  try {
    for (const [label, root] of [['before', before], ['after', after]]) {
      const app = await makeFixture(root);
      const context = await browser.createBrowserContext();
      const origin = `http://127.0.0.1:${app.httpServer.address().port}`;
      try {
        for (const width of [390, 1280]) {
          for (const [name, path, ready, account, validation] of screens) {
            const page = await context.newPage();
            await page.setViewport({ width, height: 844, isMobile: width === 390, hasTouch: width === 390 });
            await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
            await page.evaluateOnNewDocument((fixture) => {
              window.discoveryFixture = { methods: [], calls: 0, ...fixture };
            }, account);
            await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
            await page.waitForSelector(ready, { visible: true });
            if (validation) {
              await page.click('main button[type="submit"]');
              await page.waitForSelector('main input[aria-invalid="true"]');
            }
            await page.evaluate(async () => {
              await document.fonts.ready;
              window.scrollTo(0, 0);
            });
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, `${name} at ${width}px overflows`);
            await page.screenshot({ path: join(output, `${name}-${width}-${label}.png`), fullPage: true });
            await page.close();
          }
        }
        if (label === 'after') await verifyDetailControls(context, origin);
      } finally {
        await context.close();
        await app.close();
      }
    }
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  }
  console.log(`Captured ${screens.length * 4} before and after screenshots at 390 and 1280px.`);
}

async function verifyDetailControls(context, origin) {
  const page = await context.newPage();
  try {
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await page.evaluateOnNewDocument(() => {
      window.visualGallery = [
        { id: 'first', url: '/favicon.svg?photo=1', alt: 'First fixture image' },
        { id: 'second', url: '/invalid-visual-fixture-image.webp', alt: 'Second fixture image' },
      ];
    });
    await page.goto(origin + productPath);
    await page.waitForSelector('.gallery-track img[alt="Second fixture image"]');
    await page.waitForFunction(() => document.querySelector('.gallery-track img')?.naturalWidth > 0);
    const thumbnail = '.gallery-thumbnails button[aria-label="Show image 2 of 2"]';
    await page.click(thumbnail);
    await page.waitForSelector(thumbnail + '[aria-current="true"]');
    await page.waitForSelector('.gallery-track img[alt="Second fixture image"][hidden]');
    assert.deepEqual(await page.$$eval('.gallery-track .category-image-art', (items) =>
      items.map(item => getComputedStyle(item).visibility)), ['hidden', 'visible']);
    assert.ok(await page.$eval(thumbnail, button => button.offsetWidth >= 44 && button.offsetHeight >= 44));

    await page.goto(origin + '/b/aura-candles');
    const reviews = '.business-tabs [role="tab"]:nth-child(3)';
    await page.waitForSelector(reviews, { visible: true });
    await page.click(reviews);
    await page.waitForSelector(reviews + '[aria-selected="true"]');
    const indicator = await page.$eval('.business-tabs [role="tablist"]', list => {
      const style = getComputedStyle(list, '::after');
      return { slide: style.transform, motion: style.transitionDuration };
    });
    assert.notEqual(indicator.slide, 'none');
    assert.equal(indicator.motion, '0s');
  } finally {
    await page.close();
  }
}
