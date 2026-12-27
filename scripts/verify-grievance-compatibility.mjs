import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [toolsDirectory, projectDirectory] = process.argv.slice(2);
const requireTools = createRequire(resolve(toolsDirectory, 'package.json'));
const requireProject = createRequire(resolve(projectDirectory, 'package.json'));
const lighthouse = requireTools.resolve('lighthouse');
const requireLighthouse = createRequire(lighthouse);
const { launch } = await import(pathToFileURL(requireLighthouse.resolve('chrome-launcher')));
const { connect } = await import(pathToFileURL(requireLighthouse.resolve('puppeteer-core')));
const { build, preview } = await import(pathToFileURL(requireProject.resolve('vite')));

const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const user = { id: id(1), email: 'seller@example.invalid', aud: 'authenticated' };
const category = { id: 1, slug: 'handmade', name: 'Handmade', sort_order: 1 };
const threadId = id(4);
const date = '2026-12-07T00:00:00Z';
const products = [{ id: id(3), name: 'Fixture Candle', price_paise: 25000, is_active: true,
  created_at: date, product_images: [{ id: id(8), url: '/favicon.svg', sort_order: 0 }] }];
const shop = {
  id: id(2), owner_id: user.id, slug: 'fixture-atelier', name: 'Fixture Atelier',
  status: 'draft', category_id: 1, categories: category, description: 'Handmade candles.',
  lat: 19.06, lng: 72.83, locality: 'Bandra West', logo_url: '/favicon.svg',
  instagram_handle: 'fixtureatelier', business_contacts: { phone: '9000000000', whatsapp: '9000000000' },
  products, business_videos: [], business_images: [], rating_count: 0,
};
const messages = [{ id: id(6), enquiry_id: threadId, sender_id: id(7), body: 'Fixture message', created_at: date }];
const legacyWrites = [];
const unexpected = [];
const quoteRequests = [];
let role = 'seller';

// The real production adapter talks HTTP to this loopback-only Supabase fixture.
// No grievance tables or RPCs exist here. Unexpected calls fail the test.
async function backendResponse(req) {
  const url = new URL(req.url, 'http://127.0.0.1');
  const path = url.pathname.replace(/^\/rest\/v1\//, '');
  let raw = '';
  for await (const chunk of req) raw += chunk;
  const body = raw ? JSON.parse(raw) : null;
  const { method } = req;
  if (/enquiry_quote|business_preparation|search_ready_products|preparation_meets_deadline|lead_days|closed_dates|cutoff_ist|p_ready_by/i.test(
    decodeURIComponent(req.url) + ' ' + raw
  )) {
    quoteRequests.push(method + ' ' + path);
    return undefined;
  }
  if (path === '/auth/v1/user' && method === 'GET') return user;
  if (path === 'profiles') return [{ id: user.id, role, full_name: 'Fixture Account' }];
  if (path === 'categories') return [category];
  if (path === 'businesses' && method === 'GET') return [{ ...shop, products: [...products] }];
  if (path === 'products') {
    if (method === 'POST') {
      assert.equal('consentVersion' in body, false);
      const product = { ...body, id: id(5), product_images: [], created_at: date };
      products.push(product);
      legacyWrites.push('insert product');
      return { id: product.id };
    }
    const product = products.find((row) => `eq.${row.id}` === url.searchParams.get('id'));
    assert.ok(product);
    if (method === 'PATCH') {
      assert.equal('consentVersion' in body, false);
      Object.assign(product, body);
      legacyWrites.push('update product');
      return null;
    }
    return [{ ...product, businesses: shop }];
  }
  if (path === 'rpc/submit_business_for_review') {
    assert.deepEqual(body, {});
    shop.status = 'pending';
    legacyWrites.push('submit seller application');
    return 'pending';
  }
  if (path === 'rpc/send_enquiry') {
    messages.push({ id: id(10), enquiry_id: threadId, sender_id: user.id, body: body.p_body, created_at: date });
    legacyWrites.push('send buyer reply');
    return threadId;
  }
  if (path === 'enquiries') return [{ id: threadId, status: 'open', businesses: shop, products: products[0] }];
  if (path === 'enquiry_messages') {
    if (method === 'POST') {
      const message = { ...body, id: id(9), created_at: date };
      messages.push(message);
      legacyWrites.push('send seller reply');
      return message;
    }
    return messages;
  }
  if (path === 'rpc/my_enquiries') return [{ enquiry_id: threadId, customer_name: 'Fixture Buyer', unread: 0, last_message_at: date }];
  if (path === 'notifications' && method === 'HEAD' && role === 'admin') {
    assert.deepEqual(Object.fromEntries(url.searchParams), {
      select: 'id', type: 'eq.system', link: 'like./admin/applications/%', read_at: 'is.null',
    });
    assert.equal(req.headers.prefer, 'count=exact');
    return null;
  }
  if (path === 'rpc/unread_counts') return [{ notifications: 0, enquiries: 0 }];
  if (path === 'rpc/search_products') return products.slice(0, 1).map((item) => ({
    id: item.id, name: item.name, price_paise: item.price_paise, image_url: '/favicon.svg',
    available_today: true, business_id: shop.id, business_slug: shop.slug, business_name: shop.name,
    business_logo_url: shop.logo_url, locality: shop.locality, category_slug: category.slug, created_at: date,
  }));
  if (path === 'rpc/admin_list_businesses' || path === 'rpc/my_business_stats'
      || path === 'rpc/search_businesses' || path === 'reviews' || path === 'saved_products'
      || path === 'saved_businesses' || path === 'recent_views') return [];
  if (path === 'rpc/record_recent_view' || path === 'rpc/mark_enquiry_read' || path === 'rpc/track_view') return null;
  unexpected.push(method + ' ' + path);
  return undefined;
}

const backend = createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, POST, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] || '*');
  if (req.method === 'OPTIONS') return res.writeHead(204).end();
  try {
    const result = await backendResponse(req);
    if (result === undefined) return res.writeHead(404, { 'Content-Type': 'application/json' }).end('{"code":"PGRST202"}');
    if (req.method === 'HEAD') {
      res.setHeader('Access-Control-Expose-Headers', 'Content-Range');
      res.setHeader('Content-Range', '0-1/2');
    }
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(result));
  } catch (error) {
    unexpected.push(String(error));
    res.writeHead(500).end();
  }
});

async function button(page, label) {
  const handle = await page.waitForFunction((text) => [...document.querySelectorAll('button')].find(
    (element) => element.textContent.trim() === text && !element.disabled && element.getClientRects().length,
  ), { timeout: 8000 }, label);
  return handle.asElement();
}

async function waitForText(page, text) {
  await page.waitForFunction((value) => document.body.innerText.includes(value), { timeout: 8000 }, text);
}

const directory = await mkdtemp(join(tmpdir(), 'tibu-compat-'));
let chrome;
let server;
try {
  await new Promise((done) => backend.listen(0, '127.0.0.1', done));
  const backendUrl = `http://127.0.0.1:${backend.address().port}`;
  Object.assign(process.env, { VITE_DATA_SOURCE: 'supabase', VITE_SUPABASE_URL: backendUrl,
    VITE_SUPABASE_ANON_KEY: 'compatibility-fixture-key', VITE_SENTRY_DSN: '',
    VITE_FEATURES_GRIEVANCE: 'false', VITE_FEATURES_ACCOUNT_DELETION: 'false', VITE_FEATURES_MARKETPLACE_QUOTES: 'false' });
  const config = { root: resolve(projectDirectory), envDir: false, logLevel: 'error', build: { outDir: directory } };
  await build(config);
  server = await preview({ ...config, preview: { host: '127.0.0.1', port: 0 } });
  const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
  chrome = await launch({ chromeFlags: ['--headless=new', '--no-sandbox', '--disable-dev-shm-usage',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] });
  const browser = await connect({ browserURL: `http://127.0.0.1:${chrome.port}` });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844 });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
    await page.evaluateOnNewDocument((fixtureUser) => {
      localStorage.setItem('sb-127-auth-token', JSON.stringify({
        access_token: 'fixture-token', refresh_token: 'fixture-refresh-token',
        expires_at: Math.floor(Date.now() / 1000) + 3600, user: fixtureUser,
      }));
    }, user);

    await page.goto(origin + '/seller/onboarding?step=7');
    assert.equal(await page.$('main input[type=checkbox][required]'), null);
    await (await button(page, 'Submit for review')).click();
    await waitForText(page, 'Under review');
    assert.ok(legacyWrites.includes('submit seller application'));

    shop.status = 'approved';
    await page.goto(origin + '/seller?quotes=true&readyBy=2030-01-01');
    await waitForText(page, 'Fixture Atelier');
    await waitForText(page, 'Available today');
    assert.equal(await page.$('#preparation-days, #preparation-cutoff, #closure-date'), null);

    await page.goto(origin + '/?quotes=true');
    await waitForText(page, 'Shop by category');
    await waitForText(page, 'Fixture Candle');
    await page.goto(origin + '/search?q=candle&readyBy=2030-01-01&quotes=true');
    await waitForText(page, 'Fixture Candle');
    assert.equal(await page.$('button[aria-haspopup=dialog] svg.lucide-calendar-days, #ready-by-shortcut-date'), null);
    await page.click('button[aria-label^="Open filters"]');
    await page.waitForSelector('dialog[open]');
    assert.equal(await page.$('#ready-by-filter'), null);
    await page.goto(origin + '/seller/products/new');
    await page.waitForSelector('input[name=name]');
    await page.type('input[name=name]', 'Compatibility Candle');
    await page.type('input[name=price]', '290');
    assert.equal(await page.$('main input[type=checkbox][required]'), null);
    await (await button(page, 'Save product')).click();
    await waitForText(page, 'Saved.');
    await page.goto(origin + '/seller/products/' + id(5));
    await page.waitForSelector('input[name=name]');
    await page.type('input[name=name]', ' Edited');
    assert.equal(await page.$('main input[type=checkbox][required]'), null);
    await (await button(page, 'Save changes')).click();
    await waitForText(page, 'Saved.');
    assert.equal(products.at(-1).name, 'Compatibility Candle Edited');

    for (const [path, title] of [
      ['/p/' + id(3), 'Fixture Candle'],
      ['/b/' + shop.slug, 'Fixture Atelier'],
      ['/seller/enquiries/' + threadId, 'Fixture message'],
    ]) {
      await page.goto(origin + path);
      await waitForText(page, title);
      assert.equal(await page.evaluate(() => [...document.querySelectorAll('button')]
        .some((element) => ['Report', 'Request a quote'].includes(element.textContent.trim()))), false);
    }
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('button')]
      .some((element) => /^Quotes(?: \(|$)/.test(element.textContent.trim()))), false);
    await page.type('textarea[aria-label="Message text"]', 'Fixture reply');
    await page.click('button[aria-label="Send message"]');
    await waitForText(page, 'Fixture reply');
    assert.ok(messages.some((message) => message.body === 'Fixture reply'));

    await page.goto(origin + '/b/' + shop.slug + '?tab=reviews');
    await page.waitForFunction(() => [...document.querySelectorAll('[role=tabpanel]')]
      .some((panel) => !panel.hidden && [...panel.querySelectorAll('.marketplace-empty .section-heading')]
        .some((heading) => heading.textContent.trim() === 'No reviews yet')), { timeout: 10000 });

    role = 'customer';
    await page.goto(origin + '/enquiries/' + threadId);
    await waitForText(page, 'Fixture message');
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('button')]
      .some((element) => element.textContent.trim() === 'Report')), false);
    await page.type('textarea[aria-label="Message text"]', 'Fixture buyer follow-up');
    await page.click('button[aria-label="Send message"]');
    await waitForText(page, 'Fixture buyer follow-up');
    assert.ok(messages.some((message) => message.body === 'Fixture buyer follow-up'));

    role = 'admin';
    await page.goto(origin + '/admin/complaints');
    await page.waitForFunction(() => location.pathname === '/admin');
    assert.equal(await page.$('a[href="/admin/complaints"]'), null);
    await waitForText(page, '2 unread application alerts');
    await waitForText(page, '0 pending review');
    assert.deepEqual(legacyWrites, ['submit seller application', 'insert product', 'update product', 'send seller reply', 'send buyer reply']);
    assert.deepEqual(quoteRequests, []);
    assert.deepEqual(unexpected, []);
    assert.deepEqual(errors, []);
    console.log('Production build against the legacy API: Home, Search, Product, Business (including empty reviews), buyer and seller threads, seller dashboard, onboarding and admin passed. Zero quote, Ready by, and other unexpected requests. Zero browser errors.');
  } finally {
    browser.disconnect();
  }
} finally {
  await chrome?.kill();
  server?.httpServer.close();
  backend.close();
  await rm(directory, { recursive: true, force: true });
}
