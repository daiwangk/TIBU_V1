import assert from 'node:assert/strict';

const widths = [360, 390, 430, 767, 768, 1023, 1024, 1280, 1440];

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
      const report = (await page.waitForFunction(() => [...document.querySelectorAll('button')]
        .find((button) => button.textContent.trim() === 'Report'))).asElement();
      await report.click();
      await page.waitForSelector('dialog[open] input[type=email]');
      assert.ok(await page.$eval('dialog[open]', (sheet) => sheet.getBoundingClientRect().width <= innerWidth));
      if (width === 390) {
        await page.select('dialog[open] select[name=reason]', 'rights');
        await page.type('dialog[open] textarea[name=details]', 'A fixture image needs review.');
        await page.type('dialog[open] input[type=email]', 'fixture@example.invalid');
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
