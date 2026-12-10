import assert from 'node:assert/strict';

export default async function verifyDiscovery(page, origin, widths) {
  const cases = [
    ['/search?q=candle', '.discovery-products', [2, 3, 4, 4]],
    ['/search?tab=businesses&sort=newest', '.discovery-businesses', [1, 2, 2, 3]],
    ['/category/handmade', '.discovery-products', [2, 3, 4, 4]],
    ['/category/handmade?tab=businesses', '.discovery-businesses', [1, 2, 2, 3]],
    ['/', '.home-row[data-kind="products"]', [0, 0, 4, 4]],
    ['/', '.home-row[data-kind="businesses"]', [0, 0, 2, 3]],
  ];
  for (const [route, selector, columns] of cases) {
    await page.goto(origin + route);
    await page.waitForSelector(selector + ' article', { timeout: 8000 });
    for (const width of widths) {
      await page.setViewport({ width, height: 844 });
      const count = await page.$eval(selector, (element) => {
        const style = getComputedStyle(element);
        return style.display === 'flex' ? 0 : style.gridTemplateColumns.split(' ').length;
      });
      const band = width < 768 ? 0 : width < 1024 ? 1 : width < 1280 ? 2 : 3;
      assert.equal(count, columns[band], route + ' ' + selector + ' at ' + width + 'px');
    }
  }

  await page.goto(origin);
  for (const [title, tab, sort, today] of [
    ['New businesses', 'businesses', 'newest', null],
    ['New products', 'products', 'newest', null],
    ['Available today', 'products', 'newest', '1'],
  ]) {
    const link = 'section[aria-label="' + title + '"] a.section-link';
    await page.waitForSelector(link);
    const href = await page.$eval(link, (element) => element.href);
    const { searchParams } = new URL(href);
    assert.equal(searchParams.has('scope'), false);
    assert.equal(searchParams.get('tab'), tab);
    assert.equal(searchParams.get('sort'), sort);
    assert.equal(searchParams.get('today'), today);
  }

  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.goto(origin + '/search?q=candle');
  await page.waitForSelector('button[aria-label="Go back"]', { visible: true });
  await page.click('button[aria-label="Go back"]');
  await page.waitForFunction(() => location.pathname === '/');

  await page.waitForSelector('form[role="search"] input', { visible: true });
  await page.click('form[role="search"] input');
  await page.waitForFunction(() => location.pathname === '/search');
  await page.waitForSelector('button[aria-label="Go back"]', { visible: true });
  await page.click('button[aria-label="Go back"]');
  await page.waitForFunction(() => location.pathname === '/');

  await page.setViewport({ width: 1280, height: 844 });
  await page.goto(origin + '/p/aura-candles-vanilla-soy-candle');
  await page.waitForSelector('.shell-header form[role="search"] input', { visible: true });
  await page.type('.shell-header form[role="search"] input', 'candle');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => location.pathname === '/search' && history.state.idx > 0);
  await page.waitForSelector('main button[aria-label="Go back"]', { visible: true });
  await page.click('main button[aria-label="Go back"]');
  await page.waitForFunction(() => location.pathname === '/p/aura-candles-vanilla-soy-candle');

  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.goto(origin + '/search?price=999-100');
  await page.waitForSelector('[role="tab"][aria-selected="true"]');
  await page.focus('[role="tab"][aria-selected="true"]');
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => {
    const params = new URLSearchParams(location.search);
    const tab = document.activeElement;
    return params.get('tab') === 'businesses' && !params.has('price') &&
      tab?.getAttribute('aria-selected') === 'true' &&
      document.getElementById(tab.getAttribute('aria-controls'))?.hidden === false;
  });

  await page.goto(origin + '/search?q=candle&scope=city&price=999-100');
  await page.waitForSelector('button[aria-label^="Open filters"]', { visible: true });
  await page.click('button[aria-label^="Open filters"]');
  await page.waitForSelector('dialog[open] #price', { visible: true });
  assert.equal(await page.$eval('dialog[open] #price', (select) => select.value), '100-999');
  assert.equal(await page.$eval('dialog[open] #price [value="0-500"]', (option) => option.textContent), 'Up to ₹500');

  await page.evaluate(() => {
    [...document.querySelectorAll('dialog[open] button')].find((button) => button.textContent === 'Reset').click();
  });
  await page.waitForFunction(() => location.search === '?q=candle' && !document.querySelector('dialog[open]'));

  await page.goto(origin + '/search?q=candle&scope=city');
  await page.waitForSelector('main button[aria-label^="Change location"]', { visible: true });
  await page.click('main button[aria-label^="Change location"]');
  await page.waitForSelector('dialog[open] #area-search', { visible: true });
  await page.type('#area-search', 'Bandra West');
  await page.waitForFunction(() => {
    const area = [...document.querySelectorAll('dialog[open] button')].find((button) => button.textContent.trim() === 'Bandra West');
    if (!area) return false;
    area.click();
    return true;
  });
  await page.waitForFunction(() => !new URLSearchParams(location.search).has('scope')
    && document.querySelector('main button[aria-label="Change location: Bandra West"]')
    && !document.querySelector('button[aria-label="Remove All areas filter"]'));
  await page.evaluate(() => localStorage.removeItem('tibu.location'));

  await page.goto(origin + '/category/handmade?price=999-100');
  await page.waitForSelector('#category-price');
  assert.equal(await page.$eval('#category-price', (select) => select.value), '100-999');
  await page.focus('[role="tab"][aria-selected="true"]');
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => {
    const tab = document.activeElement;
    const panel = document.getElementById(tab.getAttribute('aria-controls'));
    return tab.textContent.trim() === 'Businesses' && tab.getAttribute('aria-selected') === 'true' &&
      panel?.getAttribute('aria-labelledby') === tab.id && !panel.hidden;
  });
  assert.equal(await page.$eval('[role="tab"][aria-selected="false"]', (tab) => tab.tabIndex), -1);

  for (const [route, media, copy] of [
    ['/p/aura-candles-vanilla-soy-candle', '.detail-media', '.product-info'],
    ['/b/aura-candles', '.business-banner', '.business-info'],
  ]) {
    await page.goto(origin + route);
    await page.waitForSelector('footer.detail-contact', { visible: true });
    for (const width of [1024, 1280, 1440]) {
      await page.setViewport({ width, height: 844 });
      await page.waitForSelector('footer.detail-contact', { visible: true });
      assert.ok(await page.evaluate((art, info) => {
        const a = document.querySelector(art).getBoundingClientRect();
        const b = document.querySelector(info).getBoundingClientRect();
        const c = document.querySelector('.detail-contact').getBoundingClientRect();
        return a.right < b.left && Math.abs(a.top - b.top) <= 1 && Math.abs(b.left - c.left) <= 1 &&
          document.querySelectorAll('.detail-contact').length === 1;
      }, media, copy), route + ' details are two-column at ' + width + 'px');
    }
  }
  await page.goto(origin + '/search?q=zz-no-matching-item');
  await page.waitForFunction(() => document.querySelector('main')?.textContent.includes('No results for'));
  assert.ok(await page.$('.state-layout svg[aria-hidden="true"]'));
  await page.goto(origin + '/missing-g3-g4-verification');
  await page.waitForSelector('main:not(.route-loading) h1');
  assert.equal(await page.$eval('main:not(.route-loading) h1', (heading) => heading.textContent), 'Page not found');
}
