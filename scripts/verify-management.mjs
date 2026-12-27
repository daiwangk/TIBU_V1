import assert from 'node:assert/strict';

const widths = [360, 390, 430, 767, 768, 1023, 1024, 1280, 1440];
const product = {
  id: 'fixture-product', name: 'Fixture product', price: 250, description: '', categorySlug: 'handmade',
  isActive: true, availableToday: false, details: [], images: [{ id: 'old-photo', url: '/favicon.svg' }],
};
export const shop = {
  id: 'fixture-shop', slug: 'fixture-shop', name: 'Atelier', categorySlug: 'handmade',
  description: 'Fixture shop', status: 'approved', locality: 'Bandra West', city: 'Mumbai',
  lat: 19.06, lng: 72.83, contacts: { phone: '+919000000000', whatsapp: '+919000000000' },
  instagramHandle: 'test-shop', logoUrl: '/favicon.svg', images: [], videos: [], products: [product],
  reviewCount: 0, rating: 0,
};
const adminDetail = '/admin/applications/' + shop.id;
const editor = '/seller/products/';
const branding = '/seller/onboarding?step=4&edit=1';

async function withFixture(context, origin, path, fixture, verify, width = 360) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  try {
    await page.setViewport({ width, height: 844, isMobile: width < 768, hasTouch: width < 768 });
    await page.evaluateOnNewDocument((settings) => {
      window.discoveryFixture = { calls: 0, byMethod: {}, ...settings };
      if (settings.role) window.discoveryFixture.session = { userId: 'discovery-viewer' };

      window.privateViewSeen = false;
      new MutationObserver(() => {
        const heading = document.querySelector('h1')?.textContent;
        if (['Products', 'Application'].includes(heading)) window.privateViewSeen = true;
      }).observe(document, { subtree: true, childList: true });
    }, { methods: [], ...fixture });
    await page.goto(origin + path);
    await verify(page);
    assert.deepEqual(errors, [], path + ' should render without page errors');
  } catch (error) {
    throw new Error(path + ' at ' + width + 'px: ' + error.message, { cause: error });
  } finally {
    await page.close();
  }
}

async function waitText(page, text, scope = 'body') {
  await page.waitForFunction((content, selector) => document.querySelector(selector)?.innerText.includes(content), {}, text, scope);
}

async function button(page, label, scope = 'body') {
  const handle = await page.waitForFunction((text, selector) => (
    [...(document.querySelector(selector)?.querySelectorAll('button') ?? [])]
      .find((item) => item.textContent.trim() === text && item.getClientRects().length)
  ), {}, label, scope);
  return handle.asElement();
}

function calls(page, method) {
  return page.evaluate((name) => window.discoveryFixture.byMethod[name] ?? 0, method);
}

function recover(page) {
  return page.evaluate(() => { window.discoveryFixture.recover = true; });
}

async function verifyProfileRecovery(context, origin, input, message, ending) {
  await withFixture(context, origin, editor + 'new', {
    role: 'seller', shop, methods: ['getMe', 'signOut'], ...input,
  }, async (page) => {
    await waitText(page, message, 'main');
    assert.ok(await button(page, 'Sign out'));
    await recover(page);
    if (input.emptyProfile) {
      await page.evaluate(() => { window.discoveryFixture.emptyProfile = false; });
    }
    const retry = await button(page, 'Retry');
    await retry.click();
    await waitText(page, 'Product name', 'main');
    await ending?.(page);
  });
}

async function verifyRoleGuards(context, origin) {
  await verifyProfileRecovery(context, origin, { emptyProfile: true }, 'Your account profile is unavailable.');
  await verifyProfileRecovery(context, origin, { failure: true }, "We couldn't load your profile.");
  await verifyProfileRecovery(context, origin, { holdFor: 'getMe' }, 'Your profile is taking longer than expected to load.', async (page) => {
    // The second request must succeed before the held first request is released.
    assert.equal(await calls(page, 'getMe'), 1);
    await page.evaluate(() => window.discoveryFixture.release());
  });

  for (const role of [null, 'customer', 'seller']) {
    const paths = role === 'seller' ? [adminDetail] : ['/seller/products', adminDetail, '/seller/unknown', '/admin/unknown'];
    for (const path of paths) {
      await withFixture(context, origin, path, { role, shop, methods: ['getMyBusiness', 'getApplication'] }, async (page) => {
        await page.waitForFunction((expected) => location.pathname === expected, {}, role ? '/' : '/login');
        if (!role) assert.equal(new URL(page.url()).searchParams.get('next'), path);
        assert.equal(await page.evaluate(() => window.privateViewSeen), false, path + ' flashed protected content');
        assert.equal(await calls(page, 'getMyBusiness'), 0);
        assert.equal(await calls(page, 'getApplication'), 0);
      });
    }
  }
  console.log('Role recovery passed null, failed and held profile requests. Private deep links passed nine denial cases.');
}

async function verifyModeration(context, origin) {
  for (const action of ['Approve', 'Reject']) {
    await withFixture(context, origin, adminDetail, {
      role: 'admin', shop: { ...shop, status: 'pending' }, methods: ['decideApplication'],
      failure: true, holdFor: 'decideApplication',
    }, async (page) => {
      const opener = await button(page, action);
      await opener.click();
      const dialog = 'dialog[open]';
      await page.waitForSelector(dialog);
      assert.equal(await calls(page, 'decideApplication'), 0, 'Opening confirm must not mutate');
      await page.keyboard.press('Escape');
      await page.waitForSelector(dialog, { hidden: true });
      assert.ok(await opener.evaluate((element) => element === document.activeElement));
      await opener.click();

      const submit = await button(page, action, dialog);
      const reason = 'Please add another photo.';
      if (action === 'Reject') {
        await submit.click();
        await waitText(page, 'Add a reason of at least', dialog);
        assert.ok(await page.$eval(dialog + ' textarea', (field) => field.required && document.activeElement === field));
        assert.equal(await calls(page, 'decideApplication'), 0, 'Blank rejection must not mutate');
        await page.type(dialog + ' textarea', reason);
      }
      // Programmatic submissions can arrive before React paints disabled controls.
      await page.$eval(dialog + ' form', (form) => { form.requestSubmit(); form.requestSubmit(); });
      await page.waitForFunction(() => window.discoveryFixture.held);
      await page.waitForSelector(dialog + ' button[type=submit]:disabled');
      assert.ok(await page.$eval(dialog + ' button[aria-label="Close dialog"]', (item) => item.disabled));
      if (action === 'Reject') assert.ok(await page.$eval(dialog + ' textarea', (field) => field.disabled));
      await page.$eval(dialog + ' form', (form) => { form.requestSubmit(); form.requestSubmit(); });
      await page.keyboard.press('Escape');
      assert.ok(await page.$(dialog), 'Pending dialog should stay open');

      await page.evaluate(() => window.discoveryFixture.release());
      await waitText(page, 'Something went wrong', dialog);
      await page.waitForFunction(() => document.activeElement?.textContent.startsWith('Retry '));
      assert.equal(await calls(page, 'decideApplication'), 1);
      if (action === 'Reject') assert.equal(await page.$eval(dialog + ' textarea', (field) => field.value), reason);
      await recover(page);
      await (await button(page, 'Retry ' + action.toLowerCase(), dialog)).click();
      await page.waitForSelector(dialog, { hidden: true });
      assert.equal(await calls(page, 'decideApplication'), 2);
      assert.deepEqual(await page.evaluate(() => window.discoveryFixture.decision), {
        businessId: shop.id, action: action.toLowerCase(), reason: action === 'Reject' ? reason : null,
      });
    }, 1280);
  }
  console.log('Native approve and reject passed confirmation, focus return, required reason, pending lock, failure and retry.');
}

async function pickPhoto(page, selector, filename) {
  await page.waitForFunction((query) => {
    const input = document.querySelector(query);
    return input && !input.disabled;
  }, {}, selector);
  await page.$eval(selector, (input, name) => {
    const files = new DataTransfer();
    const png = atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jV9cAAAAASUVORK5CYII=');
    const file = new File([Uint8Array.from(png, (byte) => byte.charCodeAt(0))], name, { type: 'image/png' });
    files.items.add(file);
    input.files = files.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, filename);
}

async function retryUpload(page, submitLabel) {
  await waitText(page, 'Something went wrong', 'main');
  await page.evaluate(() => {
    window.discoveryFixture.recover = true;
    window.discoveryFixture.holdFor = window.discoveryFixture.methods[0];
    window.discoveryFixture.held = false;
  });
  await (await button(page, 'Retry')).click();
  await page.waitForFunction(() => window.discoveryFixture.held);
  await page.waitForFunction((label) => [...document.querySelectorAll('main button[type=submit]')]
    .some((item) => item.textContent.trim() === label && item.disabled), {}, submitLabel);
  await page.$eval('main form', (form) => form.requestSubmit());
}

async function verifyProducts(context, origin) {
  for (const id of ['new', product.id]) {
    await withFixture(context, origin, editor + id, {
      role: 'seller', shop, methods: ['uploadProductImage', 'saveProduct', 'removeProductImage'],
    }, async (page) => {
      const input = 'input[name=name]';
      const draft = ' Edited draft';
      await page.waitForSelector(input);
      if (id === 'new') {
        await page.type(input, 'New product');
        await page.type('input[name=price]', '420');
        await page.waitForSelector('main input[type=checkbox][required]');
        assert.ok(await (await button(page, 'Save product')).evaluate((save) => save.disabled));
        await page.click('main input[type=checkbox][required]');
        await (await button(page, 'Save product')).click();
        await waitText(page, 'Saved.', 'main');
      } else {
        await page.click('main input[type=checkbox][required]');
        await (await button(page, 'Save changes')).click();
        await waitText(page, 'Saved.', 'main');
      }

      await page.type(input, draft);
      await page.click('main input[type=checkbox][required]');
      const name = await page.$eval(input, (field) => field.value);
      const file = 'input[type=file][multiple]';
      const before = await calls(page, 'saveProduct');
      await page.evaluate(() => { window.discoveryFixture.failure = true; });
      await pickPhoto(page, file, 'first-photo.png');
      await retryUpload(page, 'Save changes');
      assert.equal(await calls(page, 'saveProduct'), before);
      assert.equal(await page.$eval(input, (field) => field.value), name);
      await page.evaluate(() => window.discoveryFixture.release());

      const remove = 'button[aria-label="Remove photo ' + (id === 'new' ? '1' : '2') + '"]';
      await page.waitForSelector(remove + ':not(:disabled)');
      const dialog = 'dialog[open]';
      const removed = await calls(page, 'removeProductImage');
      await page.click(remove);
      await waitText(page, 'Remove this photo?', dialog);
      await (await button(page, 'Keep it', dialog)).click();
      await page.waitForSelector(dialog, { hidden: true });
      assert.equal(await calls(page, 'removeProductImage'), removed);
      assert.ok(await page.$(remove));
      await page.click(remove);
      await page.waitForSelector(dialog);
      await (await button(page, 'Remove', dialog)).click();
      await page.waitForSelector(remove, { hidden: true });
      assert.equal(await calls(page, 'removeProductImage'), removed + 1);
      await pickPhoto(page, file, 'replacement-photo.png');
      await page.waitForSelector(remove + ':not(:disabled)');
      assert.equal(await page.$eval(input, (field) => field.value), name);
      await (await button(page, 'Save changes')).click();
      await page.waitForFunction((expectedName) => window.discoveryFixture.shop.products.some((item) => item.name === expectedName), {}, name.trim());
    });
  }
  console.log('Seller add and edit product passed draft retention, upload retry, pending submit block, removal and replacement.');
}

async function verifyBranding(context, origin) {
  await withFixture(context, origin, branding, {
    role: 'seller', shop, methods: ['uploadBusinessImage'], failure: true,
  }, async (page) => {
    await waitText(page, 'Step 4 of 7', 'main');
    const logo = 'main form input[type=file]:first-of-type';
    await pickPhoto(page, logo, 'logo.png');
    await waitText(page, 'Something went wrong', 'main');
    await (await button(page, 'Remove')).click();
    await page.waitForSelector('main [role=alert]', { hidden: true });
    await pickPhoto(page, logo, 'logo.png');
    await waitText(page, 'Something went wrong', 'main');
    // Re-select the same failed filename without dismissing its row first.
    await pickPhoto(page, logo, 'logo.png');
    await page.waitForFunction(() => window.discoveryFixture.byMethod.uploadBusinessImage === 3 && document.querySelector('main [role=alert]'));
    await retryUpload(page, 'Next');
    assert.equal(new URL(page.url()).searchParams.get('step'), '4');
    await page.evaluate(() => window.discoveryFixture.release());
    const next = 'main button[type=submit]:not(:disabled)';
    await page.waitForSelector(next);
    await page.click(next);
    await waitText(page, 'Step 5 of 7', 'main');
    assert.equal(await calls(page, 'uploadBusinessImage'), 4);
  });

  await withFixture(context, origin, branding, { role: 'seller', shop }, async (page) => {
    for (let step = 1; step <= 7; step += 1) {
      await page.goto(origin + '/seller/onboarding?edit=1&step=' + step);
      await waitText(page, 'Step ' + step + ' of 7', 'main');
    }
  });
  console.log('Onboarding passed all seven steps and branding upload recovery, pending submit block and same-file replacement.');
}

async function verifyStatesAndWidths(context, origin) {
  const paths = [
    ['/seller/products', 'seller', { shop: { ...shop, products: [] } }, 'Add your first product'],
    [editor + 'missing', 'seller', { shop }, "We couldn't find that product"],
    ['/seller/reviews', 'seller', { shop, methods: ['listReviews'] }, 'No reviews yet'],
    ['/seller/videos', 'seller', { shop }, 'No videos added yet.'],
    ['/admin', 'admin', {}, 'No applications waiting'],
    [adminDetail, 'admin', {}, "We couldn't find that application"],
  ];
  for (const [path, role, data, heading] of paths) {
    await withFixture(context, origin, path, { role, ...data }, async (page) => {
      await waitText(page, heading, 'main');
      assert.ok(await page.$('main .state-layout svg[aria-hidden=true][focusable=false]'), path + ' should show decorative state art');
    });
  }
  for (const [path, role, method, heading] of [
    ['/seller/products', 'seller', 'getMyBusiness', product.name],
    ['/admin', 'admin', 'listApplications', shop.name],
    [adminDetail, 'admin', 'getApplication', shop.name],
  ]) {
    await withFixture(context, origin, path, {
      role, shop, applications: [{ businessId: shop.id, name: shop.name, status: 'pending' }],
      methods: [method], failure: true, holdFor: method,
    }, async (page) => {
      await page.waitForFunction(() => window.discoveryFixture.held && document.querySelector('[role=status][aria-label=Loading]'));
      await page.evaluate(() => window.discoveryFixture.release());
      await waitText(page, 'Something went wrong', '.state-layout');
      await recover(page);
      await (await button(page, 'Try again', '.state-layout')).click();
      await waitText(page, heading, 'main');
    });
  }
  for (const width of widths) {
    for (const [path, role, heading] of [
      ['/admin', 'admin', shop.name],
      [adminDetail, 'admin', shop.name],
      [editor + product.id, 'seller', 'Product name'],
      [branding, 'seller', 'Step 4 of 7'],
    ]) {
      await withFixture(context, origin, path, {
        role, shop, applications: [{ businessId: shop.id, name: shop.name, status: 'pending' }],
      }, async (page) => {
        await waitText(page, heading, 'main');
        await page.evaluate(() => document.fonts.ready);
        const bounds = await page.$eval('main', (main) => ({
          size: main.getBoundingClientRect().width, viewport: window.innerWidth,
          page: document.documentElement.scrollWidth,
        }));
        assert.ok(bounds.page <= bounds.viewport + 1, path + ' overflowed at ' + width);
        if (width >= 1024) assert.ok(bounds.size < bounds.viewport, path + ' desktop content should be constrained');

        if (path === '/admin' && width === 360) {
          const tabs = '[role=tablist]';
          assert.ok(await page.$eval(tabs, (list) => list.scrollWidth > list.clientWidth
              && getComputedStyle(list).backgroundImage.includes('radial-gradient')));
          await page.focus(tabs + ' [aria-selected=true]');
          await page.keyboard.press('End');
          await page.waitForFunction(() => document.activeElement?.getAttribute('aria-selected') === 'true'
              && document.activeElement?.innerText.startsWith('Unpublished'));
          // Check visibility even when the only overflow is trailing padding.
          await page.waitForFunction((selector) => {
            const list = document.querySelector(selector);
            const tab = list.querySelector('[aria-selected=true]');
            const bounds = list.getBoundingClientRect();
            const focused = tab.getBoundingClientRect();
            return focused.left >= bounds.left - 1 && focused.right <= bounds.right + 1;
          }, {}, tabs);
        }
      }, width);
    }
  }
  console.log('Management loading, empty, error/retry and populated states passed, with 36 route/width checks and keyboard status-tab overflow.');
}

export default async function verifyManagement(context, origin) {
  await verifyRoleGuards(context, origin);
  await verifyModeration(context, origin);
  await verifyProducts(context, origin);
  await verifyBranding(context, origin);
  await verifyStatesAndWidths(context, origin);
}
