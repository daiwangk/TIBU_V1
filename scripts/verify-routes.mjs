import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { shop } from './verify-management.mjs';

export const routeWidths = [360, 390, 430, 767, 768, 1023, 1024, 1280, 1440];
const routes = [
  ["/","/","Public",true],
  ["/search","/search?q=candle","Public",true],
  ["/saved","/saved","Customer",true],
  ["/recent","/recent","Customer",true],
  ["/connected","/connected","Customer",true],
  ["/profile","/profile","Customer",true],
  ["/profile/edit","/profile/edit","Customer",true],
  ["/profile/settings","/profile/settings","Customer",true],
  ["/profile/complaints","/profile/complaints","Customer",true],
  ["/enquiries","/enquiries","Customer",true],
  ["/enquiries/:threadId","/enquiries/audit-thread","Customer",false],
  ["/notifications","/notifications","Customer",true],
  ["/notifications/settings","/notifications/settings","Customer",true],
  ["/notifications/preferences","/notifications/preferences","Customer",true],
  ["/privacy","/privacy","Public",true],
  ["/help","/help","Public",true],
  ["/grievance-redressal","/grievance-redressal","Public",true],
  ["/terms","/terms","Public",true],
  ["/about","/about","Public",true],
  ["/login","/login","Guest",false],
  ["/signup","/signup","Guest",false],
  ["/forgot-password","/forgot-password","Guest",false],
  ["/reset-password","/reset-password","Customer",false],
  ["/auth/callback","/auth/callback","Customer",false],
  ["/p/:productId","/p/aura-candles-vanilla-soy-candle","Public",false],
  ["/b/:slug","/b/aura-candles","Public",false],
  ["/category/:slug","/category/handmade","Public",true],
  ["/sell","/sell","Public",true],
  ["/seller","/seller","Seller",false],
  ["/seller/onboarding","/seller/onboarding?step=4&edit=1","Seller",false],
  ["/seller/products","/seller/products","Seller",false],
  ["/seller/products/new","/seller/products/new","Seller",false],
  ["/seller/products/:id","/seller/products/fixture-product","Seller",false],
  ["/seller/videos","/seller/videos","Seller",false],
  ["/seller/business","/seller/business","Seller",false],
  ["/seller/enquiries","/seller/enquiries","Seller",false],
  ["/seller/enquiries/:threadId","/seller/enquiries/audit-thread","Seller",false],
  ["/seller/reviews","/seller/reviews","Seller",false],
  ["/seller/*","/seller/route-audit-not-found","Seller",false],
  ["/admin","/admin","Admin",false],
  ["/admin/complaints","/admin/complaints","Admin",false],
  ["/admin/applications/:businessId","/admin/applications/fixture-shop","Admin",false],
  ["/admin/*","/admin/route-audit-not-found","Admin",false],
  ["/dev/ui","/dev/ui","Public",false],
  ["*","/route-audit-not-found","Public",true],
];

const session = { userId: 'discovery-viewer', email: 'fixture@example.invalid' };
const application = { businessId: shop.id, name: shop.name, status: 'pending' };
const activityDate = '2026-12-02T08:00:00Z';
const summary = { id: 'aura-candles', name: 'Aura Candles', slug: 'aura-candles', logoUrl: null, locality: 'Bandra West' };
const thread = { id: 'audit-thread', businessId: summary.id, businessName: summary.name, businessSlug: summary.slug,
  businessLogoUrl: null, customerName: 'Test customer', status: 'open', productId: null, productName: null,
  lastMessageAt: activityDate, lastMessagePreview: 'Earlier reply', unreadCount: 0 };
const activity = { recent: [{ kind: 'business', business: summary, viewedAt: activityDate }],
  connected: [{ business: summary, channel: 'whatsapp', contactedAt: activityDate }],
  threads: [thread], conversation: { thread, messages: [{ id: 'reply', threadId: thread.id, body: 'Earlier reply',
    createdAt: activityDate, fromMe: false, readAt: null }] },
  notifications: [{ id: 'audit-notice', title: 'Test notification', body: 'You have a reply.', type: 'enquiry_reply', readAt: null, createdAt: activityDate }],
  savedProducts: ['aura-candles-vanilla-soy-candle'],
};
const stats = { contacts7d: 0, contacts30d: 0, whatsapp30d: 0, calls30d: 0, saves: 0, openEnquiries: 0, reviewCount: 0, rating: 0 };

function fixture(role, overrides = {}) {
  const account = role === 'Public' || role === 'Guest' ? null : role.toLowerCase();
  return {
    calls: 0,
    byMethod: {},
    methods: [],
    session: account ? session : null,
    role: account,
    shop,
    stats,
    applications: [application],
    ...overrides,
  };
}

async function verifyInventory(root) {
  const app = await readFile(resolve(root, 'src/App.jsx'), 'utf8');
  const doc = await readFile(resolve(root, 'docs/G8_ROUTE_INVENTORY.md'), 'utf8');
  let parent = '';
  const routesInApp = [];
  for (const [, path, index] of app.matchAll(/<Route\s+(?:path="([^"]+)"|(index)\b)/g)) {
    if (path?.startsWith('/')) parent = ['/seller', '/admin'].includes(path) ? path : '';
    if (index || path === parent) {
      if (index) routesInApp.push(parent);
    } else {
      routesInApp.push(parent && !path.startsWith('/') ? parent + '/' + path : path);
    }
  }
  assert.deepEqual(routes.map(([path]) => path).sort(), routesInApp.sort(), 'Route inventory must cover App.jsx');
  for (const [path] of routes) assert.ok(doc.includes('| `' + path + '` |'), 'Missing inventory row for ' + path);
}

function inspectRoute() {
  const visible = (el) => !!el.getClientRects().length && getComputedStyle(el).visibility === 'visible'
    && !el.closest('[hidden],[inert],[aria-hidden="true"]');
  const describe = (el) => (el.getAttribute('aria-label') ?? el.textContent.trim() ?? '').replace(/\s+/g, ' ').slice(0, 65)
    || el.outerHTML.slice(0, 100);
  const findings = [];
  const current = document.getElementById('main-content');
  const main = current?.querySelectorAll('main,[role=main]').length;
  const headings = Array.from(current?.querySelectorAll('h1,[role=heading][aria-level="1"]') ?? []).filter(visible);
  if (main !== 1) findings.push('main count ' + main);
  if (headings.length !== 1) findings.push('h1 count ' + headings.length + ' (' + headings.map(describe).join(', ') + ')');
  if (document.documentElement.scrollWidth > innerWidth + 1) findings.push('horizontal overflow');
  for (const el of document.querySelectorAll('[aria-controls]')) {
    if (!visible(el)) continue;
    for (const id of el.getAttribute('aria-controls').trim().split(/\s+/)) {
      if (!document.getElementById(id)) findings.push('missing aria-controls target ' + describe(el));
    }
  }
  const small = [];
  for (const el of document.querySelectorAll('button, a[href], [role=switch], [role=tab], input:not([type=hidden]), select, textarea')) {
    if (!visible(el) || el.matches(':disabled,[aria-disabled=true]')) continue;
    const name = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.labels?.length || el.textContent.trim();
    if (!name && el.querySelector('svg') && !el.querySelector('img[alt]:not([alt=""])')) findings.push('unlabelled icon control ' + describe(el));
    // Contextual links and longer page cards get measured separately from standalone controls.
    if (el.matches('a') && el.closest('p')) continue;
    // The skip link is measured in its visible, focused state below. Native
    // radios, checkboxes and the file field also take taps through their labels.
    if (el.classList.contains('skip-link')) continue;
    if (el.matches('input[type=radio], input[type=checkbox], input[type=file]') && [...el.labels].some((label) => {
      const box = label.getBoundingClientRect();
      return visible(label) && box.width >= 43.5 && box.height >= 43.5;
    })) continue;
    const size = el.getBoundingClientRect();
    if (size.width < 43.5 || size.height < 43.5) small.push(describe(el) + ' ' + Math.round(size.width) + '×' + Math.round(size.height));
  }
  return { findings, small, documentWidth: document.documentElement.scrollWidth, bottom: !!document.querySelector('.bottom-nav'), desktop: !!document.querySelector('.shell-toolbar .header-search') };
}

function inspectContrast() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const get = (value) => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = value;
    ctx.fillRect(0, 0, 1, 1);
    return [...ctx.getImageData(0, 0, 1, 1).data];
  };
  const lum = (value) => value.slice(0, 3).map(x => x / 255)
    .map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)
    .reduce((n, x, i) => n + x * [.2126, .7152, .0722][i], 0);
  const checks = new Set();
  const walker = document.createTreeWalker(document.querySelector('.app-shell'), NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const label = node.textContent.trim();
    const el = node.parentElement;
    if (!label || !el?.getClientRects().length || el.closest('svg,script,style,.sr-only,[aria-hidden=true],[inert],[hidden],:disabled')) continue;
    const style = getComputedStyle(el);
    if (style.visibility !== 'visible') continue;
    const layers = [];
    let unknown = false;
    for (let ancestor = el; ancestor; ancestor = ancestor.parentElement) {
      const ancestorStyle = getComputedStyle(ancestor);
      if (ancestorStyle.backgroundImage !== 'none' || Number(ancestorStyle.opacity) !== 1) {
        unknown = true;
        break;
      }
      layers.push(ancestorStyle.backgroundColor);
      if (get(ancestorStyle.backgroundColor)[3] === 255) break;
    }
    if (unknown) continue;
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, 1, 1);
    for (const color of layers.reverse()) {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
    }
    const background = lum([...ctx.getImageData(0, 0, 1, 1).data]);
    const foreground = lum(get(style.color));
    const ratio = (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05);
    if (ratio < 4.49) checks.add(label.slice(0, 36) + ' ' + style.color + ' / ' + layers.join(', ') + ' ' + ratio.toFixed(2));
  }
  return [...checks];
}

async function loadFixture(page, origin, path, data) {
  const { identifier } = await page.evaluateOnNewDocument((value) => { window.discoveryFixture = value; }, data);
  try {
    await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => {
      const content = document.getElementById('main-content');
      return content?.firstElementChild && !content.querySelector('.route-loading');
    });
  } finally {
    await page.removeScriptToEvaluateOnNewDocument(identifier);
  }
}

async function verifyLayout(context, origin, strict) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const findings = [];
  const targets = new Set();
  const contrast = new Set();
  const size = (width) => page.setViewport({ width, height: 844, isMobile: true, hasTouch: true });
  try {
    for (const [path, url, role, mobileNav] of routes) {
      await size(390);
      await loadFixture(page, origin, url, fixture(role, activity));
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => {
        const content = document.getElementById('main-content');
        return content.querySelector('h1') && !content.querySelector('[aria-busy=true], [role=status][aria-label^="Loading"]');
      }, { timeout: 4000 }).catch(() => {});
      if (path === '/') {
        // The first-visit modal makes the underlying shell inert until dismissed.
        await page.waitForSelector('.welcome-dialog[open] .welcome-skip', { visible: true });
        assert(await page.evaluate(() => document.activeElement.matches('.welcome-next')));
        await page.keyboard.press('Tab');
        assert(await page.evaluate(() => document.activeElement.matches('.welcome-skip')));
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => !document.querySelector('.welcome-dialog[open]'));
        assert(await page.evaluate(() => document.activeElement.matches('.hero-action')));
        assert.equal(await page.evaluate(() => localStorage.getItem('tibu.welcome.v1')), 'done');
      }
      await page.focus('.skip-link');
      if (!await page.$eval('.skip-link', (link) => {
        const { width, height } = link.getBoundingClientRect();
        return width >= 44 && height >= 44;
      })) findings.push(path + ' did not reveal the focused skip link');
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.activeElement?.id === 'main-content', { timeout: 2000 })
        .catch(() => findings.push(path + ' skipped to the wrong target'));
      await page.keyboard.press('Tab');
      if (!await page.evaluate(() => {
        const focused = document.activeElement;
        if (!focused || !focused.matches(':focus-visible')) return false;
        const { outlineStyle, outlineWidth, boxShadow } = getComputedStyle(focused);
        return (outlineStyle !== 'none' && parseFloat(outlineWidth) > 0) || boxShadow !== 'none';
      })) findings.push(path + ' does not show a visible ring on the first focused control');
      for (const width of routeWidths) {
        await size(width);
        const expectedNav = width < 1024 && mobileNav;
        // Viewport resize and matchMedia's change notification happen on
        // different frames. Wait for React to commit the new shell.
        await page.waitForFunction((desktop, bottom) => (
          matchMedia('(min-width: 64rem)').matches === desktop
          && Boolean(document.querySelector('.shell-toolbar .header-search')) === desktop
          && Boolean(document.querySelector('.bottom-nav')) === bottom
        ), { timeout: 2500 }, width >= 1024, expectedNav).catch(() => {});
        const result = await page.evaluate(inspectRoute);
        if (result.documentWidth > width + 1) findings.push(path + ' at ' + width + ': layout exceeds the viewport');
        if (result.bottom !== expectedNav) findings.push(path + ' at ' + width + ': incorrect BottomNav visibility');
        if (result.desktop !== (width >= 1024)) findings.push(path + ' at ' + width + ': incorrect desktop header visibility');
        for (const issue of result.findings) findings.push(path + ' at ' + width + ': ' + issue);
        for (const target of result.small) targets.add(path + ': ' + target);
        if (width === 390 || width === 1280) for (const pair of await page.evaluate(inspectContrast)) contrast.add(path + ': ' + pair);
      }
    }
  } finally {
    await page.close();
  }
  if (findings.length || targets.size || contrast.size || errors.length) console.log('G8 route findings ' + JSON.stringify({ findings, smallTargets: [...targets], contrast: [...contrast], errors }));
  if (strict) assert.deepEqual([...findings, ...errors, ...targets, ...contrast], [], 'Route semantics, focus, target size, contrast and navigation checks');
  console.log('G8 audited ' + (routes.length * routeWidths.length) + ' route / width combinations.');
}

async function verifyActivityStates(context, origin) {
  const cases = [
    ['/recent', 'Customer', 'listRecent', 'Loading recently viewed', 'Nothing viewed yet'],
    ['/connected', 'Customer', 'listConnected', 'Loading previously connected', 'No sellers contacted yet'],
    ['/sell', 'Customer', 'getMe', 'Loading', "We couldn't find your profile.", { emptyProfile: true }],
    ['/seller/reviews', 'Seller', 'listReviews', 'Loading reviews', 'No reviews yet'],
    ['/seller', 'Seller', 'getMyStats', 'Loading figures', 'No figures available yet', { stats: null }],
    ['/seller/enquiries', 'Seller', 'listMyThreads', 'Loading messages', 'No customer messages yet', { holdAs: 'seller' }],
    ['/seller/enquiries/audit-thread', 'Seller', 'getThread', 'Loading messages', 'Conversation unavailable'],
  ];
  const page = await context.newPage();
  try {
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    for (const [path, role, method, loading, empty, overrides] of cases) {
      await loadFixture(page, origin, path, fixture(role, { ...overrides, methods: [method], holdFor: method, failure: true }));
      await page.waitForFunction((label) => window.discoveryFixture.held && document.querySelector('[aria-label="' + label + '"]'), { timeout: 8000 }, loading)
        .catch((error) => { throw new Error(path + ': fixture did not hold ' + method + ' in its loading state', { cause: error }); });
      await page.evaluate(() => window.discoveryFixture.release());
      await page.waitForFunction(() => document.querySelector('main')?.innerText.includes('Something went wrong'));
      await page.evaluate(() => { window.discoveryFixture.recover = true; });
      const retry = await page.waitForFunction(() => [...document.querySelectorAll('main button')].find(b => b.innerText === 'Try again'), { timeout: 5000 });
      await retry.asElement().click();
      await page.waitForFunction((label) => [...document.querySelectorAll('main .state-layout')].some((state) => state.innerText.includes(label)), { timeout: 8000 }, empty)
        .catch((error) => { throw new Error(path + ': fixture did not show ' + empty, { cause: error }); });
    }
  } finally {
    await page.close();
  }
  console.log('G8 activity, seller figures and seller conversation passed held-loading, error, retry and empty cases.');
}

async function verifySellerGateStates(context, origin) {
  const page = await context.newPage();
  try {
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    for (const [, url, role] of routes.filter(([, , role]) => role === 'Seller')) {
      await loadFixture(page, origin, url, fixture(role, {
        shop: null, methods: ['getMyBusiness'], holdFor: 'getMyBusiness', failure: true,
      }));
      await page.waitForFunction(() => window.discoveryFixture.held && document.querySelector('main[aria-busy=true]'));
      await page.evaluate(() => window.discoveryFixture.release());
      await page.waitForFunction(() => document.querySelector('main')?.innerText.includes('Something went wrong'));
      await page.evaluate(() => { window.discoveryFixture.recover = true; });
      const retry = await page.waitForFunction(() => [...document.querySelectorAll('main button')].find(b => b.innerText === 'Try again'));
      await retry.asElement().click();
      await page.waitForFunction(() => location.pathname === '/seller/onboarding' && document.querySelector('main form'));
    }
  } finally {
    await page.close();
  }
  console.log('G8 forced all seller routes through shop loading, error, retry and no-shop onboarding.');
}

export default async function verifyRoutes(context, origin, root, { strict = true, states = true } = {}) {
  if (root) await verifyInventory(root);
  await verifyLayout(context, origin, strict);
  if (states) {
    await verifyActivityStates(context, origin);
    await verifySellerGateStates(context, origin);
  }
}
