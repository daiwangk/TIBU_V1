import assert from 'node:assert/strict';

// Fault injection runs only in the browser-test Vite server. The app, queries,
// retry actions and route guards are the same ones used in normal browsing.
export const discoveryFixture = {
  name: 'discovery-state-test-mock',
  enforce: 'pre',
  transform(source, id) {
    const path = id.replaceAll('\\', '/').split('?')[0];
    if (path.endsWith('/src/app/authSync.js')) {
      const guestBranch = /(\bif\s*\(\s*dataSource\s*!==\s*['"]supabase['"]\s*\)\s*\{\s*syncSession\(\s*)null(?=\s*\))/;
      if (!guestBranch.test(source)) throw new Error('Could not inject the discovery test session.');
      return source.replace(guestBranch, '$1window.discoveryFixture?.session ?? null, window.discoveryFixture?.link ?? null');
    }
    if (path.endsWith('/src/services/mock/grievance.js')) {
      return source
        .replace('const session = await getSession().catch', `if (window.grievanceEvidenceFail) {
          throw new AppError('network', 'We could not submit the report. Please try again.');
        }
        const session = await getSession().catch`)
        .replace('const complaints = [];', 'const complaints = window.grievanceEvidenceComplaints ?? [];');
    }
    if (!path.endsWith('/src/services/mock/index.js')) return;

    const fallbacks = {
      getSession: 'fixture?.session ?? (fixture?.role ? { userId: "discovery-viewer" } : null)',
      getMe: "fixture?.emptyProfile ? null : fixture?.profile ?? { id: 'discovery-viewer', role: fixture?.role ?? 'customer', email: 'fixture@example.invalid', fullName: 'Test customer', notifyDigest: true }",
      signOut: 'undefined',
      getMyBusiness: 'structuredClone(fixture?.shop ?? null)',
      getSubmitChecklist: '{ missing: [] }',
      listApplications: 'structuredClone(fixture?.applications ?? [])',
      getApplication: 'fixture?.shop ? { business: structuredClone(fixture.shop), row: { submittedAt: null }, history: [] } : null',
      decideApplication: 'recordDecision(fixture, args[0])',
      saveProduct: 'saveFixtureProduct(fixture, args[0])',
      uploadProductImage: 'addFixturePhoto(fixture.shop.products.find((product) => product.id === args[0]), args[1])',
      removeProductImage: 'removeFixturePhoto(fixture.shop.products, args[0])',
      uploadBusinessImage: 'uploadFixtureBranding(fixture.shop, args[0])',
      removeBusinessImage: 'removeFixturePhoto([fixture.shop], args[0])',
      listRecent: 'fixture?.recent ?? []',
      listConnected: 'fixture?.connected ?? []',
      getMyStats: 'fixture?.stats ?? null',
      getSavedIds: '{ businessIds: fixture?.savedBusinessIds ?? [], productIds: fixture?.savedProducts ?? [] }',
      getUnreadCounts: '{ enquiries: 0, notifications: 0 }',
      listSavedProducts: 'products.filter((row) => fixture?.savedProducts?.includes(row.id)).map((row) => copyProductSummary(row))',
      listSavedBusinesses: 'businesses.filter((row) => fixture?.savedBusinessIds?.includes(row.id)).map((row) => copyBusinessSummary(row))',
      listMyThreads: 'fixture?.threads ?? []',
      getThread: 'fixture?.conversation ?? null',
      listNotifications: 'fixture?.notifications ?? []',
      markThreadRead: 'undefined',
      signIn: 'null',
      signUp: '{ needsEmailConfirmation: true }',
      resendConfirmation: 'undefined',
      sendPasswordReset: 'undefined',
      updatePassword: 'undefined',
      updateMe: 'Object.assign(fixture.profile, args[0])',
      setSaved: 'updateFixtureSave(fixture, args[0])',
    };
    for (const [name, fallback] of Object.entries(fallbacks)) {
      source = source.replace(new RegExp(`export const ${name} = (?:unavailable|emptyActivity);`),
        `export async function ${name}(...args) {
          const fixture = window.discoveryFixture;
          if (fixture?.holdFor === '${name}' && (!fixture.holdAs || args[0]?.as === fixture.holdAs)) {
            fixture.holdFor = null;
            fixture.held = true;
            await new Promise((resolve) => { fixture.release = resolve; });
          }
          if (fixture?.waitFor === '${name}') await new Promise((resolve) => setTimeout(resolve, 600));
          return discoveryResult('${name}', () => (${fallback}), true);
        }`);
    }
    return source.replace(
      /export async function (listCategories|getCategory|searchBusinesses|searchProducts|getBusinessBySlug|getProductById|listReviews)\([^\n]*\) \{/g,
      (declaration, name) => {
        const empty = name.startsWith('get') ? 'null' : '[]';
        return `${declaration}
          const fixture = window.discoveryFixture;
          if (fixture?.holdFor === '${name}') {
            fixture.holdFor = null;
            fixture.held = true;
            await new Promise((resolve) => { fixture.release = resolve; });
          }
          const forced = discoveryResult('${name}', ${empty});
          if (window.discoveryFixture?.methods.includes('${name}') && !window.discoveryFixture.recover) return forced;`;
      },
    ).replace(
      'export async function getBusinessBySlug(',
      'async function loadBusiness(',
    ) + `
      export async function getBusinessBySlug(...args) {
        const business = await loadBusiness(...args);
        if (business && window.discoveryFixture?.description) {
          return { ...business, description: window.discoveryFixture.description };
        }
        return business && window.discoveryFixture?.emptyBusiness
          ? { ...business, videos: [], products: [] }
          : business;
      }

      function updateFixtureSave(fixture, { kind, id, saved }) {
        const field = kind === 'business' ? 'savedBusinessIds' : 'savedProducts';
        fixture[field] = (fixture[field] ?? []).filter((savedId) => savedId !== id);
        if (saved) fixture[field].push(id);
      }

      function recordDecision(fixture, input) {
        fixture.decision = input;
        fixture.shop.status = input.action === 'reject' ? 'rejected' : 'approved';
        fixture.shop.rejectionReason = input.reason;
      }

      function saveFixtureProduct(fixture, input) {
        const existing = fixture.shop.products.find((product) => product.id === input.id);
        const product = {
          id: 'new-product', images: [], ...existing, ...input,
          categorySlug: input.categorySlug ?? fixture.shop.categorySlug,
        };
        fixture.shop.products = fixture.shop.products.filter((item) => item.id !== product.id).concat(product);
        return product;
      }

      function addFixturePhoto(owner, file) {
        const image = { id: file.name, url: '/favicon.svg' };
        owner.images.push(image);
        return image;
      }

      function removeFixturePhoto(owners, id) {
        owners.forEach((owner) => { owner.images = owner.images.filter((image) => image.id !== id); });
      }

      function uploadFixtureBranding(shop, { kind, file }) {
        if (kind === 'gallery') return addFixturePhoto(shop, file);
        shop[kind + 'Url'] = '/favicon.svg';
        return { url: '/favicon.svg' };
      }

      function discoveryResult(name, fallback, compute = false) {
        const fixture = window.discoveryFixture;
        if (fixture?.methods.includes(name)) {
          fixture.calls += 1;
          if (fixture.byMethod) fixture.byMethod[name] = (fixture.byMethod[name] ?? 0) + 1;
          if (fixture.failure && !fixture.recover) {
            throw new AppError('unavailable_in_mock', 'Discovery fixture failed ' + name);
          }
        }
        return compute ? fallback() : fallback;
      }
    `;
  },
};

const search = '/search?q=candle';
const businessSearch = '/search?tab=businesses&sort=newest';
const category = '/category/handmade';
const categoryBusinesses = category + '?tab=businesses';
const product = '/p/aura-candles-vanilla-soy-candle';
const business = '/b/aura-candles';
const reviews = business + '?tab=reviews';

const emptyCases = [
  ['/', 'listCategories', 'No categories available'],
  ['/', 'searchBusinesses', 'No new businesses yet'],
  ['/', 'searchBusinesses', 'Nothing near you yet'],
  ['/', 'searchProducts', 'No new products yet'],
  [businessSearch, 'searchBusinesses', 'No results for these filters.', { art: true }],
  [category, 'searchProducts', 'No products found', { art: true }],
  [categoryBusinesses, 'searchBusinesses', 'No businesses found', { art: true }],
  [business, null, 'No products yet', { emptyBusiness: true }],
  [business + '?tab=videos', null, 'No videos yet', { emptyBusiness: true }],
  [reviews, 'listReviews', 'No reviews yet', { art: true }],
  ['/saved', 'listSavedProducts', 'Nothing saved yet!', { role: 'customer', art: true }],
  ['/saved?tab=businesses', 'listSavedBusinesses', 'Nothing saved yet!', { role: 'customer', art: true }],
  ['/enquiries', 'listMyThreads', 'No messages yet', { role: 'customer', art: true }],
  ['/enquiries?tab=shop', 'listMyThreads', 'No customer messages yet', { role: 'seller', art: true }],
  ['/enquiries/test-thread', 'getThread', 'Conversation unavailable', { role: 'customer' }],
  ['/notifications', 'listNotifications', 'No notifications yet', { role: 'customer' }],
  ['/notifications/settings', 'getMe', 'Notification settings unavailable', { role: 'customer', emptyProfile: true }],
  ['/notifications/preferences', 'getMe', 'Notification settings unavailable', { role: 'customer', emptyProfile: true }],
  ['/profile', 'getMe', "We couldn't find your profile", { role: 'customer', emptyProfile: true }],
  ['/profile/edit', 'getMe', "We couldn't find your profile", { role: 'customer', emptyProfile: true }],
  ['/category/missing-discovery-category', null, 'Category not found', { art: true }],
  ['/p/missing-discovery-product', null, "This product isn't available", { art: true }],
  ['/b/missing-discovery-business', null, "This business isn't available", { art: true }],
];

const errorCases = [
  ['/', 'listCategories', "We couldn't load categories."],
  ['/', 'searchBusinesses', "We couldn't load new businesses."],
  ['/', 'searchBusinesses', "We couldn't load businesses near you."],
  ['/', 'searchProducts', "We couldn't load new products."],
  [search, 'searchProducts', "We couldn't load the search results.", { art: true }],
  [businessSearch, 'searchBusinesses', "We couldn't load the search results.", { art: true }],
  [category, 'getCategory', "We couldn't load this category.", { art: true }],
  [category, 'searchProducts', "We couldn't load products.", { art: true }],
  [categoryBusinesses, 'searchBusinesses', "We couldn't load businesses.", { art: true }],
  [product, 'getProductById', 'Something went wrong', { art: true }],
  [business, 'getBusinessBySlug', 'Something went wrong', { art: true }],
  [reviews, 'listReviews', 'Something went wrong'],
  ['/saved', 'listSavedProducts', 'Something went wrong', { role: 'customer' }],
  ['/saved?tab=businesses', 'listSavedBusinesses', 'Something went wrong', { role: 'customer' }],
  ['/enquiries', 'listMyThreads', 'Something went wrong', { role: 'customer' }],
  ['/enquiries?tab=shop', 'listMyThreads', 'Something went wrong', { role: 'seller' }],
  ['/enquiries', 'getMe', 'Something went wrong', { role: 'customer' }],
  ['/enquiries/test-thread', 'getThread', 'Something went wrong', { role: 'customer' }],
  ['/notifications', 'listNotifications', "We couldn't load your notifications.", { role: 'customer' }],
  ['/notifications/settings', 'getMe', "We couldn't load your notification settings.", { role: 'customer' }],
  ['/notifications/preferences', 'getMe', "We couldn't load your notification settings.", { role: 'customer' }],
  ['/profile', 'getMe', 'Something went wrong', { role: 'customer' }],
  ['/profile/edit', 'getMe', 'Something went wrong', { role: 'customer' }],
];

async function verifyCase(page, origin, [route, method, message, options = {}], failure) {
  const { identifier } = await page.evaluateOnNewDocument((method, failure, { role, emptyBusiness, emptyProfile }) => {
    window.discoveryFixture = {
      methods: method ? [method] : [], failure, emptyBusiness, emptyProfile, role, calls: 0,
      session: role ? { userId: 'discovery-viewer', email: 'discovery@example.invalid' } : null,
    };
    if (location.pathname === '/') {
      localStorage.setItem('tibu.location', JSON.stringify({
        state: { lat: 19.1, lng: 72.85, label: 'Test location', source: 'area', asked: true },
        version: 2,
      }));
    }
  }, method, failure, options);
  const stateHasMessage = (text, retry) => [...document.querySelectorAll('.state-layout')].some((state) =>
    state.offsetHeight && state.textContent.includes(text) &&
    (!retry || [...state.querySelectorAll('button')].some((button) => button.textContent.trim() === 'Try again')));
  try {
    await page.goto(origin + route, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(stateHasMessage, { timeout: 8000 }, message, failure);
    if (route === '/' && method === 'searchProducts') {
      assert.equal(await page.$('section[aria-label="Available today"], .category-heading a[href*="today=1"]'), null,
        'Home must hide the row and shortcut when the query is empty or fails');
    }
    if (options.art) {
      assert.ok(await page.evaluate((text) => [...document.querySelectorAll('.state-layout')].some((state) =>
        state.textContent.includes(text) && state.querySelector('svg[viewBox="0 0 88 72"][aria-hidden="true"][focusable="false"]')),
      message), 'Missing decorative illustration for ' + message);
    }
    if (failure) {
      const attempts = await page.evaluate((text) => {
        const attemptsBeforeRetry = window.discoveryFixture.calls;
        window.discoveryFixture.recover = true;
        const state = [...document.querySelectorAll('.state-layout')].find((item) => item.textContent.includes(text));
        [...state.querySelectorAll('button')].find((button) => button.textContent.trim() === 'Try again').click();
        return attemptsBeforeRetry;
      }, message);
      await page.waitForFunction((text, before) => window.discoveryFixture.calls > before && ![...document.querySelectorAll('.state-layout')].some((state) =>
        state.textContent.includes(text)), { timeout: 8000 }, message, attempts);
    }
    console.log(`Discovery state passed: ${route} — ${message}${failure ? ' (including retry)' : ''}`);
  } catch (error) {
    const visible = await page.$eval('#root', (root) => root.innerText.slice(0, 480));
    throw new Error(`Discovery state failed: ${route}, ${method}, ${message}: ${error.message}\n${visible}`, { cause: error });
  } finally {
    await page.removeScriptToEvaluateOnNewDocument(identifier);
  }
}

async function verifyCategoryLoading(page, origin) {
  for (const [route, method, loading, ready] of [
    ['/', 'listCategories', '.category-tile-skeleton', '.category-tile'],
    ['/category/crochet', 'getCategory', 'main[aria-busy] .category-banner', '.category-banner h1'],
  ]) {
    const { identifier } = await page.evaluateOnNewDocument((holdFor) => {
      window.discoveryFixture = { methods: [], holdFor };
    }, method);
    try {
      await page.goto(origin + route, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(selector => window.discoveryFixture.held && document.querySelector(selector), {}, loading);
      const height = await page.$eval(loading, element => element.offsetHeight);
      await page.evaluate(() => window.discoveryFixture.release());
      await page.waitForSelector(ready, { visible: true });
      const loaded = await page.$eval(route === '/' ? ready : '.category-banner', element => element.offsetHeight);
      assert.ok(height > 0 && Math.abs(height - loaded) <= 1, route + ' resized after loading categories');
    } finally {
      await page.removeScriptToEvaluateOnNewDocument(identifier);
    }
  }
}

async function verifyDetailStyleRetention(page, origin) {
  for (const [route, holdFor, ready] of [
    [product, 'getProductById', '.product-intro h1'],
    [business, 'getBusinessBySlug', '.business-info h1'],
  ]) {
    const { identifier } = await page.evaluateOnNewDocument((method) => {
      window.discoveryFixture = { methods: [], holdFor: method };
    }, holdFor);
    try {
      await page.goto(origin + route, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.discoveryFixture?.held &&
        document.querySelector('main[aria-busy="true"] .detail-contact') &&
        [...document.styleSheets].some(sheet =>
          /\/detail-layout(?:-|\.css)/i.test(sheet.href ?? sheet.ownerNode?.dataset.viteDevId ?? '')));
      const loadingHeight = await page.evaluate(async () => {
        await document.fonts.ready;
        window.discoveryFixture.detailSheet = [...document.styleSheets].find(sheet =>
          /\/detail-layout(?:-|\.css)/i.test(sheet.href ?? sheet.ownerNode?.dataset.viteDevId ?? ''));
        const height = document.querySelector('.detail-contact').getBoundingClientRect().height;
        window.discoveryFixture.release();
        return height;
      });
      await page.waitForSelector(ready, { visible: true });
      const { retained, contactHeight } = await page.evaluate(async () => {
        await document.fonts.ready;
        const link = window.discoveryFixture.detailSheet;
        return {
          retained: [...document.styleSheets].includes(link),
          contactHeight: document.querySelector('.detail-contact').getBoundingClientRect().height,
        };
      });
      assert.ok(retained, `${route} removed its stylesheet when data arrived`);
      assert.ok(Math.abs(contactHeight - loadingHeight) < 1, `${route} resized its contact bar on load`);
    } finally {
      await page.removeScriptToEvaluateOnNewDocument(identifier);
    }
  }
}

async function verifyDescriptionReflow(page, origin) {
  const { identifier } = await page.evaluateOnNewDocument(() => {
    window.discoveryFixture = {
      methods: [],
      description: 'Handmade gifts from a local studio, each packed with care for someone special. '.repeat(3),
    };
  });
  try {
    await page.setViewport({ width: 1440, height: 844, isMobile: true, hasTouch: true });
    await page.goto(origin + business);
    await page.waitForSelector('.business-info p[id]');
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.$('.business-info button[aria-expanded]'), null);

    await page.setViewport({ width: 360, height: 844, isMobile: true, hasTouch: true });
    await page.waitForSelector('.business-info button[aria-expanded="false"]', { visible: true });
    await page.click('.business-info button[aria-expanded="false"]');
    await page.waitForSelector('.business-info button[aria-expanded="true"]');
    assert.ok(await page.$eval('.business-info button[aria-expanded="true"]', (button) =>
      document.getElementById(button.getAttribute('aria-controls'))?.classList.contains('line-clamp-4') === false));
  } finally {
    await page.removeScriptToEvaluateOnNewDocument(identifier);
  }
}

async function verifyResultSave(page, origin) {
  const { identifier } = await page.evaluateOnNewDocument(() => {
    window.discoveryFixture = {
      methods: [], role: 'customer', savedProducts: [], savedBusinessIds: [],
      session: { userId: 'discovery-viewer', email: 'discovery@example.invalid' },
    };
  });
  try {
    await page.goto(origin + '/search?q=candle');
    const heart = '.discovery-products article:first-child .save-button';
    await page.waitForSelector(heart, { visible: true });
    await page.focus(heart);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.discoveryFixture.savedProducts.length === 1 &&
      document.querySelector('[data-sonner-toast]'));
    const id = await page.evaluate(() => window.discoveryFixture.savedProducts[0]);
    const swipe = deltaY => page.$eval('.discovery-products article', (article, dy) => {
      for (const [type,x,y] of [['touchstart',164,300],['touchend',65,300+dy]]) {
        const point = new Touch({ identifier:1, target:article, clientX:x, clientY:y });
        article.dispatchEvent(new TouchEvent(type, { bubbles:true, touches:type === 'touchstart' ? [point] : [], changedTouches:[point] }));
      }
    }, deltaY);
    await swipe(110);
    assert.equal(await page.$eval(heart, button => button.getAttribute('aria-pressed')), 'true');
    await swipe(2);
    await page.waitForFunction(() => window.discoveryFixture.savedProducts.length === 0 &&
      [...document.querySelectorAll('[data-sonner-toast] button')].some(b => b.textContent === 'Undo'));
    await page.evaluate(() => [...document.querySelectorAll('[data-sonner-toast] button')].find(b => b.textContent === 'Undo').click());
    await page.waitForFunction(key => window.discoveryFixture.savedProducts.includes(key), {}, id);
    await page.waitForSelector(heart + '[aria-pressed="true"]');
  } finally {
    await page.removeScriptToEvaluateOnNewDocument(identifier);
  }
}

export default async function verifyDiscoveryStates(context, origin) {
  const page = await context.newPage();
  try {
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    for (const test of emptyCases) await verifyCase(page, origin, test, false);
    for (const test of errorCases) await verifyCase(page, origin, test, true);
    console.log(`Discovery empty, unavailable and retry states passed ${emptyCases.length + errorCases.length} cases.`);
    await verifyCategoryLoading(page, origin);
    await verifyDetailStyleRetention(page, origin);
    console.log('Product and Business retained their stylesheet and contact bar height through loading.');
    await verifyResultSave(page, origin);
    process.stdout.write('Keyboard save, diagonal guard, swipe and Undo passed.\n');
    await verifyDescriptionReflow(page, origin);
    console.log('Business description expansion passed desktop-to-mobile resize.');
  } finally {
    await page.close();
  }
}
