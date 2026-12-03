import assert from 'node:assert/strict';

function paneClearance(selector) {
  const top = document.querySelector(selector).getBoundingClientRect().top;
  return top >= document.querySelector('.shell-header').getBoundingClientRect().bottom - 1;
}

async function verifyCaveat(page, origin) {
  const tagline = 'Discover Homegrown Businesses around you.';
  const client = await page.createCDPSession();
  try {
    await client.send('DOM.enable');
    await client.send('CSS.enable');
    for (const width of [360, 390, 1280]) {
      await page.setViewport({ width, height: 844, isMobile: width < 768, hasTouch: width < 768 });
      await page.goto(origin);
      await page.waitForSelector('.hero-note', { visible: true });
      if (width === 1280) {
        // The shell only shows the brand tagline on mobile. Check its glyphs at desktop size too.
        await page.evaluate((text) => {
          const specimen = document.createElement('span');
          specimen.className = 'tagline';
          specimen.textContent = text;
          document.querySelector('main').prepend(specimen);
        }, tagline);
      }
      await page.waitForSelector('.tagline', { visible: true });
      await page.evaluate(() => document.fonts.ready);
      const { root } = await client.send('DOM.getDocument');
      for (const [selector, phrase] of [['.tagline', tagline], ['.hero-note', 'Support local']]) {
        assert.equal(await page.$eval(selector, (element) => element.textContent.trim()), phrase);
        const { nodeId } = await client.send('DOM.querySelector', { nodeId: root.nodeId, selector });
        const { fonts } = await client.send('CSS.getPlatformFontsForNode', { nodeId });
        const used = fonts.filter((font) => font.glyphCount > 0);
        assert.ok(used.length && used.every((font) =>
          font.isCustomFont && font.postScriptName === 'Caveat-SemiBold'),
        `${phrase} at ${width}px uses a fallback font: ${JSON.stringify(used)}`);
      }
    }
  } finally {
    await client.detach();
  }
  console.log('Both fixed Caveat phrases rendered in Caveat Semibold at 360/390/1280px.');
}

export default async function verifyShell(page, origin) {
  for (const width of [1023, 1024, 1280, 1440]) {
    await page.setViewport({ width, height: 844 });
    await page.goto(origin);
    await page.waitForSelector('main');
    const desktop = width >= 1024;
    assert.equal(await page.title(), 'Tibu');
    const shell = await page.evaluate(() => ({
      header: getComputedStyle(document.querySelector('.shell-header')).position,
      bottomNav: Boolean(document.querySelector('.bottom-nav')),
      viewportWidth: document.documentElement.clientWidth,
      toolbarWidth: document.querySelector('.shell-toolbar').offsetWidth,
    }));
    assert.equal(shell.header, desktop ? 'sticky' : 'static', `header at ${width}px`);
    assert.equal(shell.bottomNav, !desktop, `bottom nav at ${width}px`);
    assert.equal(shell.toolbarWidth, Math.min(shell.viewportWidth, desktop ? 1280 : 480));
    const skipWeight = () => page.$eval('.skip-link', (link) => getComputedStyle(link).fontWeight);
    assert.equal(await skipWeight(), '400');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Skip to content');
    assert.equal(await skipWeight(), '600');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.activeElement.id === 'main-content');
    if (desktop) {
      await page.waitForFunction(paneClearance, {}, '#main-content');
      for (const selector of ['form[role=search] input', 'a[href="/saved"]',
        'a[href="/notifications"]', 'a[href="/profile"]', 'button']) {
        await page.waitForSelector(`.shell-header ${selector}`, { visible: true });
      }
    }
  }

  await page.goto(`${origin}/p/aura-candles-vanilla-soy-candle`);
  await page.waitForFunction(() => document.title === 'Vanilla Soy Candle · Tibu');
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForFunction(() => {
    const header = document.querySelector('.shell-header').getBoundingClientRect();
    const route = document.querySelector('.route-sticky').getBoundingClientRect();
    return Math.abs(header.bottom - route.top) < 1;
  });
  // Put a test target inside the scrollable content, underneath both sticky rows.
  await page.evaluate(() => {
    const target = document.createElement('button');
    target.id = 'sticky-clearance';
    target.textContent = 'Sticky clearance target';
    const details = document.querySelector('.product-info');
    const spacer = document.createElement('div');
    spacer.style.height = '100vh';
    details.append(spacer, target, spacer.cloneNode());

    window.scrollTo(0, window.scrollY + target.getBoundingClientRect().top - 20);
    target.focus({ preventScroll: true });
  });
  await page.waitForFunction(() => {
    const target = document.querySelector('#sticky-clearance').getBoundingClientRect();
    return target.top >= document.querySelector('.route-sticky').getBoundingClientRect().bottom - 1;
  });
  await page.evaluate(() => {
    const target = document.getElementById('sticky-clearance');
    target.blur();
    window.scrollTo(0, window.scrollY + target.getBoundingClientRect().top - 20);
    location.hash = target.id;
  });
  await page.waitForFunction(() => {
    const target = document.querySelector('#sticky-clearance').getBoundingClientRect();
    return target.top >= document.querySelector('.route-sticky').getBoundingClientRect().bottom - 1;
  });

  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
  await page.type('.shell-header input', 'candle');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => location.search === '?q=candle' && document.title === 'Search · Tibu');
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.shell-content > :not(.route-loading)')).animationName === 'page-entry');
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  assert.equal(await page.$eval('.shell-content > :not(.route-loading)', (node) => getComputedStyle(node).animationName), 'none');

  const client = await page.createCDPSession();
  try {
    for (const width of [360, 390, 430]) {
      await page.setViewport({ width, height: 844, isMobile: true, hasTouch: true });
      await client.send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom: 0 } });
      await page.goto(origin);
      await page.waitForSelector('.bottom-nav');
      const padding = () => page.$eval('.bottom-nav', (nav) => parseFloat(getComputedStyle(nav).paddingBottom));
      const base = await padding();
      await client.send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom: 34 } });
      assert.equal(await padding() - base, 34, `safe-area padding at ${width}px`);
      await page.waitForSelector('section[aria-label="New products"] article');
      await page.evaluate(async () => {
        document.documentElement.style.fontSize = '150%';
        await document.fonts.ready;
        window.scrollTo(0, document.documentElement.scrollHeight);
      });
      await page.waitForFunction(() => {
        const nav = document.querySelector('.bottom-nav').getBoundingClientRect();
        const content = document.querySelector('.shell-content').getBoundingClientRect();
        return content.bottom <= nav.top + 1 && Math.abs(innerHeight - nav.bottom) <= 1;
      });
      await page.goto(`${origin}/p/aura-candles-vanilla-soy-candle`);
      await page.waitForFunction(() => document.title === 'Vanilla Soy Candle · Tibu');
      assert.equal(await page.$('.bottom-nav'), null);
    }
  } finally {
    await client.send('Emulation.setSafeAreaInsetsOverride', { insets: {} });
    await client.detach();
  }
  await verifyCaveat(page, origin);
  console.log('G2a shell passed desktop breakpoint, keyboard/anchor clearance, route-title, motion and phone safe-area checks.');
}
