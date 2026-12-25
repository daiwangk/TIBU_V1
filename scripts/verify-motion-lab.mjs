import { inspect } from '../src/pages/dev/motion/upgrade/review/inspect.mjs';
import { current } from '../src/pages/dev/motion/upgrade/review/current.mjs';
/** Exercise the actual downloadable review with the browser from the isolated LH tools. */
import { strict as assert } from 'node:assert';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [, , tools, folder] = process.argv;
const audit = createRequire(createRequire(resolve(tools, 'package.json')).resolve('lighthouse'));
const { launch } = await import(pathToFileURL(audit.resolve('chrome-launcher')));
const { connect } = await import(pathToFileURL(audit.resolve('puppeteer-core')));
const chrome = await launch({ chromeFlags: ['--headless=new', '--no-sandbox', '--disable-background-networking', '--disable-dev-shm-usage'] });
try {
  const browser = await connect({ browserURL: 'http://127.0.0.1:' + chrome.port });
  await current(browser, folder);
  await inspect(browser, folder);
  const page = await browser.newPage();
  const failures = [];
  const verify = (value, label) => { if (!value) failures.push(label); };
  page.on('pageerror', error => failures.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error') failures.push(msg.text().slice(0, 160)); });
  page.on('request', req => {
    if (!/^(data:|file:|blob:)/.test(req.url())) failures.push('External request ' + req.url().slice(0, 80));
  });
  await mkdir(folder, { recursive: true });
  await page.goto(pathToFileURL(resolve(folder, 'Tibu-Motion-Lab.html')).href + '#lab');
  page.setDefaultTimeout(3500);
  await page.waitForSelector('.lab-hero');
  const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
  const button = async (label, scope = 'body') => {
    await page.evaluate((label, scope) => {
      const node = [...document.querySelectorAll(scope + ' button')].find(el => el.getClientRects().length && !el.disabled &&
        (el.getAttribute('aria-label') === label || el.textContent.trim() === label));
      if (!node) throw Error('No enabled ' + label + ' under ' + scope);
      node.click();
    }, label, scope);
    await settle();
  };
  const seen = text => page.evaluate(t => document.body.innerText.includes(t), text);
  const snap = async name => {
    await page.evaluate(async () => {
      document.activeElement?.blur();
      await document.fonts.ready;
      await Promise.all([...document.images].map(img => img.decode()));
      await Promise.all(document.getAnimations().filter(a => a.effect.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
      window.scrollTo(0, 0);
    });
    const contrast = await page.evaluate(() => {
      const root = document.querySelector('.f0');
      const read = name => getComputedStyle(root).getPropertyValue('--' + name).trim();
      const luminance = color => {
        const hex = color === 'white' ? 'ffffff' : color.slice(1);
        const rgb = hex.length === 3 ? [...hex].map(d => d + d).join('') : hex;
        return [0.2126, 0.7152, 0.0722].reduce((total, coef, i) => {
          const v = parseInt(rgb.slice(2*i, 2*i+2), 16) / 255;
          return total + coef * (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
        }, 0);
      };
      return [['plum','on'],['text','page'],['dim','paper'],['dim','page'],['plum','pink'],['plum','paper']].map(pair => {
        const [a,b] = pair.map(name => luminance(read(name)));
        return (Math.max(a,b) + .05) / (Math.min(a,b) + .05);
      });
    });
    verify(contrast.every(value => value >= 4.5), 'text contrast ' + name + ' ' + contrast.join(','));
    await page.screenshot({ path: join(folder, name + '.png'), fullPage: true });

  };
  const widths = [360,390,430,767,768,1023,1024,1280,1440];
  const check = async label => {
    const issues = await page.evaluate(() => {
      const errors = [];
      if (document.documentElement.scrollWidth > innerWidth + 1) errors.push('overflow');
      for (const el of document.querySelectorAll('button,select,input,textarea')) {
        if (!el.getClientRects().length) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 43.9 || r.height < 43.9) errors.push('size ' + el.outerHTML.slice(0,80));
        if (!el.getAttribute('aria-label') && !el.textContent.trim() && !el.labels?.length) errors.push('label ' + el.outerHTML.slice(0,80));
      }
      return errors;
    });
    for (const issue of issues) verify(false, label + ' ' + issue);
  };
  await page.keyboard.press('Tab');
  verify(await page.evaluate(() => document.activeElement.matches('button:focus-visible') &&
    getComputedStyle(document.activeElement).outlineStyle !== 'none'), 'initial keyboard focus');
  await button('Reduce motion');
  for (const width of widths) {
    await page.setViewport({ width, height: width < 768 ? 844 : 960 });
    for (const screen of ['Home','Search','Product detail']) {
      await button(screen, '.lab-bar');
      for (const state of ['Loading','Empty','Error','Populated']) {
        await page.select('.lab-bar select', state);
        await settle();
        const selector = { Loading: '.lab-placeholder', Empty: '.state-layout', Error: '.state-layout', Populated:
          screen === 'Home' ? '.lab-hero' : screen === 'Search' ? '.lab-search' : '.lab-detail' }[state];
        verify(await page.$(selector), [width, screen, state].join(' '));
        await check(width + ' ' + screen + ' ' + state);
      }
      if (width === 390 || width === 1440) {
        const name = screen.split(' ')[0] + '-' + width;
        await snap(name);
        await button('Dark mode');
        await snap(name + '-night');
        await button('Dark mode');
      }
    }
    await button('Interactions');
    for (let id = 1; id <= 26; id++) {
      await page.select('[aria-label="Interaction"]', String(id));
      await settle();
      await check(width + ' study ' + id);
      verify(await page.$('.lab-stage > :nth-child(2)'), 'missing study ' + id);
    }
    await button('Journeys');
    for (const name of ['Browse & save','Search nearby','Seller availability','Product photos','Send an enquiry']) {
      await button(name);
      await check(width + ' ' + name);
    }
    await button('Concepts');
    console.log('Checked concepts, 4 states, 26 studies and 5 journeys at ' + width);
  }
  await page.setViewport({ width: 390, height: 844 });
  await button('Journeys');
  await button('Save Strawberry cloud cake');
  await button('Undo');
  await button('Search nearby');
  await page.type('.lab-input input', 'cake');
  await button('Available today');
  await page.evaluate(() => window.scrollTo(0, 100));
  await settle();
  const savedY = await page.evaluate(() => scrollY);
  await page.$eval('.lab-tile', node => node.click());
  await settle();
  await button('Back to Search');
  verify(await page.evaluate(y => Math.abs(scrollY - y) < 2, savedY), 'scroll restoration');
  verify(await page.$eval('.lab-input input', el => el.value === 'cake'), 'query restoration');
  verify(await page.$('.lab-search .lab-outline[aria-pressed=true]'), 'filter restoration');
  await button('Seller availability');
  await page.click('[role=switch]');
  await button('Fail');
  await button('Retry');
  await button('Success');
  verify(await seen('Updated'), 'availability retry');
  await button('Product photos');
  await button('Move Cakes down');
  await button('Next photo');
  await button('Remove Cakes');
  await button('Undo removal');
  await button('Send an enquiry');
  await page.type('textarea','Saturday pickup?');
  await button('Send enquiry');
  verify(await page.$('button[type=submit]:disabled'), 'double submit guard');
  await button('Connection lost');
  verify(await page.$eval('textarea', el => el.value === 'Saturday pickup?'), 'draft');
  await button('Try again');
  await button('Delivered');
  verify(await seen('Message sent'), 'send retry');
  await button('Interactions');
  await button('Reduce motion');
  await button('Compare');
  await button('Play both');
  verify((await page.$$('.lab-heart[aria-pressed=true]')).length === 2, 'paired hearts');
  await snap('Heart-390');
  await page.setViewport({ width:1440, height:960 });
  await snap('Heart-1440');
  await button('Compare');
  const choose = async id => {
    await page.select('select[aria-label="Interaction"]', String(id));
    await settle();
  };
  await choose(2);
  await button('Confirm another way');
  await page.keyboard.press('Escape');
  verify(!(await page.$('dialog[open]')), 'dialog closed');
  await choose(4);
  await page.focus('[role=tab]');
  await page.keyboard.press('ArrowRight');
  verify(await seen('Crumb & Co.'), 'tab arrow navigation');
  await choose(7);
  await button('Listing options');
  await page.focus('.lab-pop button');
  await page.keyboard.press('Escape');
  verify(await page.evaluate(() => document.activeElement.matches('.lab-pop > button[aria-expanded=false]')), 'menu focus return');
  await choose(8);
  await button('Find a maker');
  verify(await page.evaluate(() => document.activeElement.type === 'search'), 'search focus');
  await choose(1);
  await page.click('[role=switch]');
  verify(await page.$('[role=switch][aria-checked=true]'), 'switch');
  await choose(2);
  const hold = await page.$('.lab-stage .lab-primary');
  await hold.hover();
  await page.mouse.down();
  await page.mouse.up();
  verify(!(await seen('Draft removed')), 'short hold cancelled');
  await page.mouse.down();
  await page.waitForFunction(() => document.body.innerText.includes('Draft removed'));
  await page.mouse.up();
  await choose(3);
  await page.hover('.lab-stage button');
  await button('Explore nearby');
  verify(await seen('Explore more'), 'desktop action');
  await choose(5);
  await button('Show content');
  verify(await page.$('.lab-photo img'), 'skeleton replaced');
  await choose(6);
  await button('Check photos');
  await page.waitForFunction(() => document.body.innerText.includes('4 of 4'));
  await choose(9);
  await page.hover('.lab-photo');
  await button('Next listing');
  verify(await page.$('.lab-photo[alt="Crochet rose pouch"]'), 'tilt listing');
  await choose(11);
  await button('Save changes');
  verify(await seen('Changes saved'), 'confirmed');
  await choose(12);
  await button('Why is pickup approximate?');
  verify(await seen('exact address'), 'explanation');
  await choose(13);
  await button('Grid view');
  verify(await seen('List view'), 'crossfade');
  await choose(14);
  await button('Reveal next photo');
  verify(await page.$('.lab-reveal[alt="Crochet rose pouch"]'), 'crop');
  await choose(15);
  await button('Filter by price');
  verify(await page.evaluate(() => document.activeElement.type === 'number'), 'sheet focus');
  await page.keyboard.press('Escape');
  await choose(16);
  await button('Daylight');
  verify(await seen('Dusk'), 'theme fallback');
  await choose(17);
  await button('Add a save');
  verify(await page.$eval('.lab-number', n => n.textContent.includes('50')), 'odometer');
  await choose(18);
  await button('Decode Bandra');
  await page.waitForFunction(() => document.querySelector('.lab-code').textContent === 'BANDRA');
  await choose(19);
  const [first, second] = await page.$$('.lab-grip');
  await first.hover();
  await page.mouse.down();
  const dest = await second.boundingBox();
  await page.mouse.move(dest.x + 12, dest.y + 10, { steps: 6 });
  await page.mouse.up();
  await settle();
  verify(await seen('Cakes moved to position 2'), 'pointer reorder');
  await choose(20);
  await button('Meet the makers');
  verify(await seen('Loop & Purl'), 'avatars');
  await choose(21);
  for (let n = 0; n < 4; n++) await button('Save a find');
  verify((await page.$$('.lab-toasts > div')).length === 3, 'toast limit');
  await button('Dismiss item 4');
  await choose(22);
  const touch = await page.createCDPSession();
  await touch.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  const box = await page.$eval('.lab-swipe', node => {
    node.scrollIntoView({ block: 'center' });
    const r = node.getBoundingClientRect();
    return { x: r.x + 125, y: r.y + 30 };
  });
  const dispatch = (type, offset) => touch.send('Input.dispatchTouchEvent', {
    type, touchPoints: type === 'touchEnd' ? [] : [{ x: box.x + offset, y: box.y }],
  });
  await dispatch('touchStart', 0);
  await dispatch('touchMove', -80);
  await dispatch('touchEnd', -80);
  await settle();
  verify(await page.$('.lab-swipe[data-open=true]'), 'touch reveal');
  await touch.send('Emulation.setTouchEmulationEnabled', { enabled: false });
  await touch.detach();
  await button('Close');
  await button('Actions');
  await button('Remove');
  await button('Removed · Undo');
  await choose(23);
  await button('Send message');
  verify(await page.$('.lab-check'), 'checkmark');
  await choose(24);
  await button('Next photo');
  verify(await seen('2/4'), 'carousel');
  await choose(25);
  await button('Remove Cakes');
  await button('Undo removal');
  await choose(26);
  await button('Play brand study');
  await button('Skip');
  verify(await seen('Play brand study'), 'brand skip');
  await choose(10);
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.waitForSelector('[data-quiet=true]');
  await page.click('.lab-heart');
  verify(await page.evaluate(() => document.getAnimations().length === 0), 'reduced motion');
  const session = await page.createCDPSession();
  await session.send('Accessibility.enable');
  const { nodes } = await session.send('Accessibility.getFullAXTree');
  verify(nodes.some(n => n.role?.value === 'button' && n.name?.value === 'Save Strawberry cloud cake'), 'heart accessible name');
  console.log('Motion Lab issues', JSON.stringify([...new Set(failures)].slice(0, 35)));
  assert.equal(failures.length, 0);
  console.log('Motion Lab browser review passed, including keyboard, accessible name, reduced motion and offline checks.');
  await page.close();
  browser.disconnect();
} finally {
  await chrome.kill();
}
