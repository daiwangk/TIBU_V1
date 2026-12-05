import assert from 'node:assert/strict';
import { clientContent } from '../src/lib/clientContent.js';

const widths = [360, 390, 430, 767, 768, 1023, 1024, 1280, 1440];
const pages = [
  ['/help', 'Help & Feedback'],
  ['/privacy', 'Privacy & Security', 'Privacy policy is not configured.'],
  ['/terms', 'Terms & Conditions', 'Terms and conditions are not configured.'],
];

export const clientContentFixture = {
  name: 'static-content-test-fixture',
  transform(source, id) {
    if (!id.replaceAll('\\', '/').endsWith('/src/lib/clientContent.js')) return;
    return source + '\nObject.assign(clientContent, window.staticContentFixture);';
  },
};

function waitForPage(page, title) {
  return page.waitForFunction((heading) => document.querySelector('main h1')?.textContent === heading, {}, title);
}

async function verifySupportAndDrafts(context, origin) {
  const page = await context.newPage();
  try {
    await page.evaluateOnNewDocument(() => {
      window.staticContentFixture = {
        policies: {
          privacy: { draft: true, lastUpdated: '', sections: [] },
          terms: { draft: true, lastUpdated: '', sections: [] },
        },
        additions: { help: null, privacy: null, terms: null },
      };
    });
    for (const width of widths) {
      await page.setViewport({ width, height: 844, isMobile: width < 768, hasTouch: width < 768 });
      for (const [path, title, message] of pages) {
        await page.goto(origin + path);
        await waitForPage(page, title);
        await page.evaluate(() => document.fonts.ready);

        const view = await page.$eval('main', (main) => ({
          text: main.innerText,
          draft: main.querySelector('[role=note]')?.textContent,
          email: main.querySelector('a[href^="mailto:"]')?.getAttribute('href'),
          width: document.documentElement.scrollWidth,
          viewport: window.innerWidth,
        }));
        assert.ok(view.text.includes('Client additions are not configured for this page.'));
        if (path === '/help') {
          assert.ok(view.text.includes(clientContent.supportEmail));
          assert.equal(view.email, `mailto:${clientContent.supportEmail}?subject=Tibu%20support&body=`);
          assert.equal(view.draft, undefined);
        } else {
          assert.ok(view.text.includes(message));
          assert.match(view.draft ?? '', /Draft/);
          assert.equal(view.email, undefined);
        }
        assert.ok(view.width <= view.viewport + 1, path + ' at ' + width + 'px overflowed horizontally');

        await page.keyboard.press('Tab');
        await page.waitForFunction(() => document.activeElement?.classList.contains('skip-link'));
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => document.activeElement?.id === 'main-content');
        await page.keyboard.press('Tab');
        await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Go back');
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => location.pathname === '/profile');
      }
    }
  } finally {
    await page.close();
  }
}

async function verifyConfigured(context, origin) {
  const page = await context.newPage();
  try {
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.evaluateOnNewDocument(() => {
      const policy = (heading) => ({
        draft: location.search === '?draft',
        lastUpdated: '2026-12-05',
        sections: [{ heading, paragraphs: ['Fixture paragraph'], list: ['Fixture list item'] }],
      });
      window.staticContentFixture = {
        supportEmail: 'team+browser@tibu.fixture',
        policies: {
          privacy: policy('Privacy fixture'),
          terms: policy('Terms fixture'),
        },
        additions: {
          help: [{ heading: 'Help addition fixture' }],
          privacy: [{ heading: 'Privacy addition fixture' }],
          terms: [{ heading: 'Terms addition fixture' }],
        },
      };
    });

    for (const [path, title, message] of pages) {
      await page.goto(origin + path);
      await waitForPage(page, title);
      assert.equal(await page.$('main [role=note]'), null);
      const headings = await page.$$eval('main h2', (items) => items.map((item) => item.textContent));
      const pageName = title.split(' ')[0];
      assert.ok(headings.includes(pageName + ' addition fixture'));
      if (path !== '/help') {
        assert.ok(headings.includes(pageName + ' fixture'));
        assert.ok(!await page.$eval('main', (main, text) => main.innerText.includes(text), message));
        assert.equal(await page.$eval('main time', (time) => time.dateTime), '2026-12-05');
        assert.equal(await page.$eval('main section p', (p) => p.textContent), 'Fixture paragraph');
        assert.equal(await page.$eval('main section li', (li) => li.textContent), 'Fixture list item');

        await page.goto(origin + path + '?draft');
        await waitForPage(page, title);
        assert.match(await page.$eval('main [role=note]', (note) => note.textContent), /Draft/);
        continue;
      }

      await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.activeElement?.id === 'main-content');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement?.id), 'help-message');
      await page.keyboard.type('Example message & punctuation?');
      await page.keyboard.press('Tab');
      const href = await page.evaluate(() => document.activeElement?.getAttribute('href'));
      assert.equal(href, 'mailto:team%2Bbrowser@tibu.fixture?subject=Tibu%20support&body=Example%20message%20%26%20punctuation%3F');
    }

    await page.evaluateOnNewDocument(() => {
      window.staticContentFixture.supportEmail = ['support', 'example.com'].join('@');
    });
    await page.goto(origin + '/help');
    await waitForPage(page, 'Help & Feedback');
    await page.waitForFunction(() => document.querySelector('main')?.innerText.includes('Support email is not configured.'));
    assert.equal(await page.$('main a[href^="mailto:"]'), null);
  } finally {
    await page.close();
  }
}

export default async function verifyStaticContent(context, origin) {
  await verifySupportAndDrafts(context, origin);
  await verifyConfigured(context, origin);
  console.log('G7 static routes passed 27 route/width checks, keyboard navigation and configured content fixtures.');
}
