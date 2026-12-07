import verifyRoutes from './verify-routes.mjs';
import verifyStaticContent, { clientContentFixture } from './verify-static-content.mjs';
import verifyManagement from './verify-management.mjs';
import verifyGrievance, { captureGrievanceEvidence } from './verify-grievance.mjs';
import verifyAccount from './verify-account.mjs';
import verifyDiscoveryStates, { discoveryFixture } from './verify-discovery-states.mjs';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const fixture = '/tests/g1b-overlays.html';
const widths = [360, 390, 430, 767, 768, 1023, 1024, 1280, 1440];
const cases = ['#login', '#location', '#filters', '#enquiry', '#new-review', '#review',
  '#seller', '#admin', 'button:has(svg.lucide-log-out)'];

async function expectOpen(page, count) {
  await page.waitForFunction((expected) => (
    document.querySelectorAll('dialog[open]').length === expected &&
    document.documentElement.classList.contains('dialog-scroll-lock') === Boolean(expected)
  ), { timeout: 5000 }, count);
}

async function open(page, selector) {
  await page.click(selector);
  await expectOpen(page, 1);
}

async function platformClose(page) {
  // Android hardware Back enters the native close-request path. This injects
  // the DOM request in desktop Chromium, without claiming OS-level coverage.
  await page.evaluate(() => [...document.querySelectorAll('dialog[open]')].at(-1).requestClose());
}

async function setMode(page, mode) {
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: mode === 'reduced' ? 'reduce' : 'no-preference' }]);
  if (!['no-starting-style', 'no-discrete-transition'].includes(mode)) return;
  const removed = await page.evaluate((feature) => {
    let count = 0;
    function removeMatchingRules(container) {
      for (let i = container.cssRules.length - 1; i >= 0; i -= 1) {
        const rule = container.cssRules[i];
        const match = feature === 'no-starting-style'
          ? rule.cssText.startsWith('@starting-style')
          : rule.cssText.startsWith('@supports') && rule.conditionText?.includes('transition-behavior');
        if (match && rule.cssText.includes('.app-dialog')) {
          container.deleteRule(i);
          count += 1;
        } else if (rule.cssRules) removeMatchingRules(rule);
      }
    }
    for (const sheet of document.styleSheets) removeMatchingRules(sheet);
    return count;
  }, mode);
  assert.ok(removed, `Expected the ${mode} rule to be present and removed`);
}

async function verifyConsumers(browserContext, url) {
  const page = await browserContext.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  try {
    for (const mode of ['animated', 'no-starting-style', 'no-discrete-transition', 'reduced']) {
      for (const width of [390, 767, 768, 1440]) {
        await page.setViewport({ width, height: 844, isMobile: true, hasTouch: true });
        const response = await page.goto(url + fixture);
        assert.ok(response?.ok() || response?.status() === 304, `Overlay fixture returned HTTP ${response?.status()}`);
        await page.waitForSelector('#login').catch((error) => {
          throw new Error(`Overlay fixture did not mount: ${errors.join('; ') || error.message}`);
        });
        await setMode(page, mode);
        const entry = await page.evaluate(() => ({ url: location.href, index: history.state.idx, length: history.length }));
        for (const selector of cases) {
          await open(page, selector);
          const dimensions = await page.$eval('dialog[open] .app-dialog-panel', (panel) => {
            const { top, width, bottom } = panel.getBoundingClientRect();
            return { top, width, bottom, viewportHeight: visualViewport.height, viewportWidth: innerWidth,
              maxWidth: getComputedStyle(panel).maxWidth, scale: visualViewport.scale };
          });
          assert.ok(dimensions.width <= Math.min(width, 480) + 1,
            `Panel fits the viewport (${selector}, ${width}px, ${mode}): ${JSON.stringify(dimensions)}`);
          if (mode === 'reduced' || mode === 'no-discrete-transition') {
            assert.equal(await page.$eval('dialog[open]', (element) => getComputedStyle(element).transitionDuration), '0s');
          }
          await platformClose(page);
          await expectOpen(page, 0);
          assert.ok(await page.$eval(selector, (element) => document.activeElement === element), `Focus returned to ${selector}`);
          assert.deepEqual(await page.evaluate(() => ({ url: location.href, index: history.state.idx, length: history.length })), entry);
        }

        await open(page, '#review');
        await page.click('#review-delete-btn');
        await expectOpen(page, 2);
        await platformClose(page);
        await expectOpen(page, 1);
        assert.equal(await page.evaluate(() => document.activeElement.id), 'review-delete-btn');
        await page.keyboard.press('Escape');
        await expectOpen(page, 0);
        assert.equal(await page.evaluate(() => document.activeElement.id), 'review');
      }
    }

    for (const width of widths) {
      await page.setViewport({ width, height: 844, isMobile: true, hasTouch: true });
      await open(page, '#filters');
      await page.waitForSelector('#filters-form');
      const geometry = await page.$eval('dialog[open] .app-dialog-panel', (panel) => ({
        bottom: panel.getBoundingClientRect().bottom,
        center: panel.getBoundingClientRect().top + panel.offsetHeight / 2,
        height: visualViewport.height,
        overflow: document.documentElement.scrollWidth > innerWidth,
      }));
      assert.equal(geometry.overflow, false);
      assert.ok(width < 768 ? Math.abs(geometry.bottom - geometry.height) < 2
        : Math.abs(geometry.center - geometry.height / 2) < 2, `Responsive placement at ${width}px`);
      await page.mouse.click(2, 2);
      await expectOpen(page, 0);
    }
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

async function verifyStateAndKeyboard(context, url) {
  const page = await context.newPage();
  try {
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.goto(url + fixture);
    await page.waitForSelector('#login');
    await setMode(page, 'reduced');

    await open(page, '#location');
    await page.waitForSelector('#area-search');
    await page.type('#area-search', 'no-such-area');
    await page.waitForFunction(() => document.querySelector('dialog[open]').textContent.includes('No areas match'));
    // Chromium reserves Escape in a populated search field for clearing it.
    await platformClose(page);
    await expectOpen(page, 0);

    await open(page, '#filters');
    await page.waitForSelector('#filters-form');
    await page.select('#sort', 'newest');
    await page.setViewport({ width: 768, height: 844, isMobile: true, hasTouch: true });
    assert.equal(await page.$eval('#sort', (element) => element.value), 'newest');
    await page.click('[form="filters-form"]');
    await expectOpen(page, 0);
    assert.equal(await page.$eval('#chosen-filters', (output) => JSON.parse(output.textContent).sort), 'newest');

    await open(page, '#login');
    await page.waitForSelector('dialog[open] input[type=email]');
    await page.evaluate(() => window.overlayTest.authenticate());
    await expectOpen(page, 0);
    await page.waitForFunction(() => window.overlayTest.replayCount() === 1);

    await open(page, '#enquiry');
    await page.type('#enquiry-message-input', 'Keep this draft');
    await page.click('dialog[open] button[type=submit]');
    await page.waitForSelector('dialog[open] [role=alert]');
    assert.equal(await page.$eval('#enquiry-message-input', (input) => input.value), 'Keep this draft');
    await page.click('dialog[open] button[type=submit]');
    await page.waitForFunction(() => location.pathname === '/enquiries/overlay-thread' && document.activeElement.tagName === 'HEADER');
    await expectOpen(page, 0);
    await page.goBack();
    await page.waitForSelector('#keyboard');

    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await open(page, '#keyboard');
    await page.focus('#keyboard-input');
    const fits = await page.evaluate(() => {
      // Reproduce a keyboard that resizes only the visual viewport.
      Object.defineProperty(visualViewport, 'height', { configurable: true, value: 270 });
      Object.defineProperty(visualViewport, 'offsetTop', { configurable: true, value: 60 });
      visualViewport.dispatchEvent(new Event('resize'));
      const field = document.activeElement.getBoundingClientRect();
      const panel = document.querySelector('dialog[open] .app-dialog-panel').getBoundingClientRect();
      delete visualViewport.height;
      delete visualViewport.offsetTop;
      return document.activeElement.id === 'keyboard-input' && field.top >= panel.top &&
        field.bottom <= panel.bottom && panel.bottom <= 331;
    });
    assert.ok(fits, 'The focused field remains inside the reduced visual viewport');
    await page.keyboard.press('Escape');
    await expectOpen(page, 0);

    await open(page, '#filters');
    await page.evaluate(() => window.overlayTest.navigate('?screen=next'));
    await page.waitForFunction(() => location.search === '?screen=next');
    await expectOpen(page, 0);
    await page.click('#app-back');
    await page.waitForFunction(() => location.search === '');
    assert.equal(await page.evaluate(() => history.state.idx), 0);
    await open(page, '#review');
    const checkedRating = 'dialog[open] input[name="review-rating"]:checked';
    await page.focus(checkedRating);
    const before = await page.$eval(checkedRating, (star) => Number(star.value));
    await page.keyboard.press(before === 5 ? 'ArrowLeft' : 'ArrowRight');
    const expected = before === 5 ? 4 : before + 1;
    assert.equal(await page.$eval(checkedRating, (star) => Number(star.value)), expected);
    assert.equal(await page.evaluate(() => Number(document.activeElement.value)), expected);
    const starTargets = await page.$$eval('dialog[open] label:has(input[name="review-rating"])', (labels) =>
      labels.map((label) => [label.offsetWidth, label.offsetHeight]));
    assert.equal(starTargets.length, 5);
    assert.ok(starTargets.every(([width, height]) => width >= 44 && height >= 44),
      'Expected 44px square star targets, got ' + JSON.stringify(starTargets));
    await page.click('#review-delete-btn');
    await expectOpen(page, 2);
    await page.evaluate(() => window.overlayTest.navigate('?screen=unmount'));
    await page.waitForSelector('#unmounted');
    await expectOpen(page, 0);
    await page.goBack();
    await page.waitForSelector('#app-back');
    await page.click('#app-back');
    await page.waitForFunction(() => location.search === '?screen=fallback');
    assert.equal(await page.evaluate(() => history.state.idx), 0, 'Deep links retain the replace fallback');
  } finally {
    await page.close();
  }
}

export default async function verifyOverlays(root, browser) {
  const require = createRequire(resolve(root, 'package.json'));
  const { createServer } = await import(pathToFileURL(require.resolve('vite')));
  // Prior Vite builds in the same process leave NODE_ENV as production.
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'development';
  let app;
  let context;
  try {
    app = await createServer({
      root: resolve(root),
      envDir: false,
      define: { 'import.meta.env.VITE_DATA_SOURCE': '"mock"', 'import.meta.env.VITE_SENTRY_DSN': '""' },
      server: { host: '127.0.0.1', port: 0, hmr: false },
      logLevel: 'error',
      plugins: [clientContentFixture, discoveryFixture, {
        name: 'overlay-test-mock',
        transform(source, id) {
          if (!id.replaceAll('\\', '/').endsWith('/src/services/mock/index.js')) return;
          return source.replace('export const sendEnquiry = unavailable;', `
            let enquiryAttempts = 0;
            export async function sendEnquiry() {
              await delay();
              if (++enquiryAttempts === 1) return unavailable();
              return 'overlay-thread';
            }
          `);
        },
      }],
    });
    context = await browser.createBrowserContext();
    await app.listen();
    const url = `http://127.0.0.1:${app.httpServer.address().port}`;
    await captureGrievanceEvidence(context, url, process.env.TIBU_GRIEVANCE_SCREENSHOTS);
    await verifyRoutes(context, url, root);
    await verifyStaticContent(context, url);
    await verifyConsumers(context, url);
    await verifyStateAndKeyboard(context, url);
    await verifyDiscoveryStates(context, url);
    await verifyAccount(context, url);
    await verifyManagement(context, url);
    await verifyGrievance(context, url);
    console.log('Native overlay checks passed across modal consumers, motion modes, nine widths, keyboard viewport, nested and route cleanup, and app Back.');
  } finally {
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
    await Promise.all([context?.close(), app?.close()]);
  }
}
