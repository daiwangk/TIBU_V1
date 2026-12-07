import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { shop } from './verify-management.mjs';

const widths = [360, 390, 430, 767, 768, 1023, 1024, 1280, 1440];

async function openReport(page) {
  const report = (await page.waitForFunction(() => [...document.querySelectorAll('button')]
    .find((button) => button.textContent.trim() === 'Report'))).asElement();
  await report.click();
  await page.waitForSelector('dialog[open] input[type=email]');
}

async function fillReport(page) {
  await page.select('dialog[open] select[name=reason]', 'rights');
  await page.type('dialog[open] textarea[name=details]', 'A fixture image needs review.');
  await page.type('dialog[open] input[type=email]', 'fixture@example.invalid');
}

export async function captureGrievanceEvidence(context, origin, directory) {
  if (!directory) return;
  await mkdir(directory, { recursive: true });
  const page = await context.newPage();
  try {
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await page.evaluateOnNewDocument((fixtureShop) => {
      const seller = location.pathname.startsWith('/seller/');
      const admin = location.pathname.startsWith('/admin/');
      if (seller || admin) {
        window.discoveryFixture = {
          session: { userId: 'fixture-reviewer' }, role: seller ? 'seller' : 'admin', methods: [],
          shop: location.pathname.includes('/onboarding') ? { ...fixtureShop, status: 'draft' } : fixtureShop,
        };
      }
      if (admin) window.grievanceEvidenceComplaints = [{
        id: '509bd73e-6a12-4bb2-a43b-6478c433b332', targetType: 'product', targetId: 'fixture-product',
        reason: 'rights', details: 'A fixture image needs review.', reporterId: null,
        guestEmail: 'fixture@example.invalid', status: 'new', adminNote: null, reply: null,
        createdAt: '2026-12-07T10:00:00Z', resolvedAt: null,
      }];
    }, shop);
    for (const width of [390, 1280]) {
      await page.setViewport({ width, height: 844, isMobile: width < 768, hasTouch: width < 768 });
      async function capture(name) {
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: join(directory, `${width}-${name}.png`) });
      }
      await page.goto(origin + '/grievance-redressal');
      await page.waitForFunction(() => document.querySelector('main h1')?.textContent === 'Grievance Redressal');
      await capture('grievance');

      await page.goto(origin + '/p/aura-candles-vanilla-soy-candle');
      await openReport(page);
      await capture('report-open');
      await fillReport(page);
      await page.evaluate(() => { window.grievanceEvidenceFail = true; });
      await page.click('dialog[open] button[type=submit]');
      await page.waitForSelector('dialog[open] [role=alert]');
      await capture('report-error');
      await page.evaluate(() => { window.grievanceEvidenceFail = false; });
      await page.click('dialog[open] button[type=submit]');
      await page.waitForFunction(() => /complaint ID is [a-f0-9-]{36}/.test(document.querySelector('dialog[open]')?.innerText ?? ''));
      await capture('report-success');
      await page.keyboard.press('Escape');
      await page.waitForSelector('dialog[open]', { hidden: true });

      for (const [path, name] of [
        ['/seller/onboarding?step=7', 'onboarding-consent'],
        ['/seller/products/fixture-product', 'product-consent'],
      ]) {
        await page.goto(origin + path);
        const checkbox = await page.waitForSelector('main input[type=checkbox][required]');
        await checkbox.evaluate((element) => element.scrollIntoView({ block: 'center' }));
        await capture(name);
      }
      await page.goto(origin + '/admin/complaints');
      await page.waitForFunction(() => document.querySelector('main')?.innerText.includes('A fixture image needs review.'));
      await capture('admin-complaints');
    }
  } finally {
    await page.close();
  }
}

export default async function verifyGrievance(context, origin) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  try {
    for (const width of widths) {
      await page.setViewport({ width, height: 844, isMobile: width < 768, hasTouch: width < 768 });
      await page.goto(origin + '/grievance-redressal');
      await page.waitForFunction(() => document.querySelector('main h1')?.textContent === 'Grievance Redressal');
      assert.equal(await page.$eval('main a[href^="mailto:"]', (link) => link.getAttribute('href')), 'mailto:hey.tibu@gmail.com');
      assert.match(await page.$eval('main', (element) => element.innerText), /Laiba Merchant[\s\S]*24 hours[\s\S]*15 days|24 hours[\s\S]*15 days[\s\S]*Laiba Merchant/);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));

      await page.goto(origin + '/p/aura-candles-vanilla-soy-candle');
      await openReport(page);
      assert.ok(await page.$eval('dialog[open]', (sheet) => sheet.getBoundingClientRect().width <= innerWidth));
      if (width === 390) {
        await fillReport(page);
        await page.click('dialog[open] button[type=submit]');
        await page.waitForFunction(() => /complaint ID is [a-f0-9-]{36}/.test(document.querySelector('dialog[open]')?.innerText ?? ''));
      }
      await page.keyboard.press('Escape');
      await page.waitForSelector('dialog[open]', { hidden: true });
      assert.ok(await page.evaluate(() => document.activeElement?.textContent.trim() === 'Report'));
    }
    assert.deepEqual(errors, []);
    console.log('Grievance page and report sheet checked at nine widths, including guest submit and focus return.');
  } finally {
    await page.close();
  }
}
