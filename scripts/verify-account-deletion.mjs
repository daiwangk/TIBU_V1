import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [toolsDirectory, projectDirectory, mode] = process.argv.slice(2);
const enabled = mode !== '--off';
const requireTools = createRequire(resolve(toolsDirectory, 'package.json'));
const requireProject = createRequire(resolve(projectDirectory, 'package.json'));
const requireLighthouse = createRequire(requireTools.resolve('lighthouse'));
const { Launcher } = await import(pathToFileURL(requireLighthouse.resolve('chrome-launcher')));
const { launch } = await import(pathToFileURL(requireLighthouse.resolve('puppeteer-core')));
const { build, preview } = await import(pathToFileURL(requireProject.resolve('vite')));
const user = { id: '00000000-0000-4000-8000-000000000001', email: 'buyer@example.invalid', aud: 'authenticated' };
const removedThreadId = '00000000-0000-4000-8000-000000000002';
const archivedMessage = 'A genuine message from the removed listing';
const removedText = 'Product no longer available';
const createdAt = '2026-12-11T10:20:00Z';
let calls = 0;
let logout = false;
const unexpected = [];

const backend = createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] || '*');
  if (req.method === 'OPTIONS') return res.writeHead(204).end();
  const path = new URL(req.url, 'http://127.0.0.1').pathname;
  const json = (status, value) => res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(value));
  if (path === '/auth/v1/logout') { logout = true; return res.writeHead(204).end(); }
  if (path === '/auth/v1/user') return json(200, user);
  if (path === '/rest/v1/profiles') return json(200, [{ id: user.id, full_name: 'Fixture Buyer', role: 'customer' }]);
  if (path === '/rest/v1/rpc/unread_counts') return json(200, [{ notifications: 0, enquiries: 0 }]);
  if (enabled && path === '/rest/v1/rpc/my_enquiries') {
    return json(200, [{
      enquiry_id: removedThreadId, business_id: null, business_name: 'Deleted user',
      customer_name: 'Fixture Buyer', product_id: null, product_name: removedText,
      last_message: archivedMessage, last_message_at: createdAt, unread: 0, status: 'open',
    }]);
  }
  if (enabled && path === '/rest/v1/enquiries') {
    if (new URL(req.url, 'http://127.0.0.1').searchParams.get('select')?.includes('latest:')) {
      return json(200, [{ id: removedThreadId, latest: [{ sender_id: null, body: archivedMessage, created_at: createdAt }] }]);
    }
    return json(200, {
      id: removedThreadId, customer_id: user.id, business_id: null, product_id: null,
      status: 'open', businesses: null, products: null,
    });
  }
  if (enabled && path === '/rest/v1/enquiry_messages') {
    return json(200, [{
      id: 'message-removed-product', enquiry_id: removedThreadId, sender_id: null,
      body: archivedMessage, created_at: createdAt, read_at: createdAt,
    }]);
  }
  if (enabled && path === '/rest/v1/rpc/mark_enquiry_read') return json(200, null);
  if (enabled && path === '/rest/v1/notifications') {
    return json(200, [{
      id: 1, type: 'enquiry_reply', title: 'Deleted user replied', body: archivedMessage,
      link: '/enquiries/' + removedThreadId, created_at: createdAt, read_at: createdAt,
      payload: { enquiry_id: removedThreadId, product_unavailable: true },
    }]);
  }
  if (enabled && path === '/realtime/v1/websocket') return res.writeHead(404).end();
  if (enabled && path === '/rest/v1/rpc/account_deletion_available') return json(200, true);
  if (/^\/rest\/v1\/(categories|rpc\/search_products|rpc\/search_businesses|recent_views|saved_products|saved_businesses)$/.test(path)) {
    return json(200, []);
  }
  if (enabled && path === '/functions/v1/delete-account') {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const input = JSON.parse(raw);
    if (req.headers.authorization !== 'Bearer fixture-token'
      || input.password !== 'test-password' || input.confirmation !== 'DELETE'
      || Object.keys(input).length !== 2) {
      unexpected.push('Unexpected account deletion payload or credentials');
      return json(400, { code: 'invalid_confirmation' });
    }
    calls += 1;
    return calls === 1 ? json(503, { code: 'retry' }) : json(200, { code: 'deleted' });
  }
  unexpected.push(req.method + ' ' + path);
  return json(404, { code: 'PGRST202' });
});

function waitForText(page, text) {
  return page.waitForFunction((value) => document.body.innerText.includes(value), { timeout: 10_000 }, text);
}

const directory = await mkdtemp(join(tmpdir(), 'tibu-delete-account-'));
let server;
try {
  await new Promise((done) => backend.listen(0, '127.0.0.1', done));
  const backendUrl = `http://127.0.0.1:${backend.address().port}`;
  Object.assign(process.env, { VITE_DATA_SOURCE: 'supabase', VITE_SUPABASE_URL: backendUrl,
    VITE_SUPABASE_ANON_KEY: 'account-deletion-fixture-key', VITE_SENTRY_DSN: '' });
  if (enabled) process.env.VITE_FEATURES_ACCOUNT_DELETION = 'true';
  else delete process.env.VITE_FEATURES_ACCOUNT_DELETION;
  const config = { root: resolve(projectDirectory), envDir: false, logLevel: 'error', build: { outDir: directory } };
  await build(config);
  server = await preview({ ...config, preview: { host: '127.0.0.1', port: 0 } });
  const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
  const browser = await launch({
    executablePath: Launcher.getFirstInstallation(),
    args: ['--no-sandbox', '--disable-dev-shm-usage',
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'],
  });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844 });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    if (!enabled) page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
    await page.evaluateOnNewDocument((fixtureUser) => {
      if (sessionStorage.getItem('fixture-auth-seeded')) return;
      sessionStorage.setItem('fixture-auth-seeded', 'true');
      localStorage.setItem('sb-127-auth-token', JSON.stringify({
        access_token: 'fixture-token', refresh_token: 'fixture-refresh-token',
        expires_at: Math.floor(Date.now() / 1000) + 3600, user: fixtureUser,
      }));
    }, user);
    if (enabled) {
      await page.goto(origin + '/enquiries');
      await waitForText(page, removedText);
      await waitForText(page, archivedMessage);
      await page.click('a[href="/enquiries/' + removedThreadId + '"]');
      await waitForText(page, removedText);
      await waitForText(page, archivedMessage);
      await waitForText(page, 'This conversation is read-only.');
      assert.equal(await page.$('a[href^="/p/"]'), null);
      await page.goto(origin + '/notifications');
      await waitForText(page, removedText);
      await waitForText(page, archivedMessage);
      await page.click('main button');
      await page.waitForFunction((id) => location.pathname === '/enquiries/' + id, {}, removedThreadId);
      await waitForText(page, removedText);
      assert.deepEqual(errors, []);
      console.log('PASS removed product: buyer inbox, retained thread and notification link');
    }
    await page.goto(origin + '/profile');
    if (!enabled) {
      await waitForText(page, 'Fixture Buyer');
      assert.equal(await page.$('a[href="/profile/settings"]'), null);
      assert.equal(await page.evaluate(() => document.body.innerText.includes('Delete account')), false);
      await page.goto(origin + '/profile/settings');
      await page.waitForFunction(() => location.pathname === '/profile');
      await waitForText(page, 'Fixture Buyer');
      assert.equal(calls, 0);
      assert.deepEqual(unexpected, []);
      assert.deepEqual(errors, []);
      console.log('PASS default-off account deletion: no entry, requests or errors against a backend without the function');
    } else {
      await page.waitForSelector('a[href="/profile/settings"]');
      await page.click('a[href="/profile/settings"]');
      await waitForText(page, 'Permanently remove your account');
      await page.click('main button');
      await page.waitForSelector('input[name=password]');
      assert.equal(await page.$eval('button[type=submit]', (element) => element.disabled), true);
      await page.evaluate(() => localStorage.setItem('tibu.recent', '[]'));
      await page.type('input[name=password]', 'test-password');
      await page.type('input[name=confirmation]', 'DELETE');
      await page.click('button[type=submit]');
      await waitForText(page, 'We could not finish deleting your account');
      await page.type('input[name=password]', 'test-password');
      await page.click('button[type=submit]');
      await page.waitForFunction(() => location.pathname === '/', { timeout: 10_000 });
      await waitForText(page, 'Your Tibu account was deleted');
      assert.equal(await page.evaluate(() => localStorage.getItem('tibu.recent')), null);
      assert.equal(await page.evaluate(() => localStorage.getItem('sb-127-auth-token')), null);
      assert.equal(logout, true);
      assert.equal(calls, 2);
      await page.goto(origin + '/profile');
      await waitForText(page, 'Your Tibu account');
      assert.equal(await page.$('a[href="/profile/settings"]'), null);
      assert.deepEqual(unexpected, []);
      assert.deepEqual(errors, []);
      console.log('PASS account deletion browser retry, Home redirect, session cleanup and guest reload');
    }
  } finally {
    await browser.close();
  }
} finally {
  await new Promise((done) => server ? server.httpServer.close(done) : done());
  await new Promise((done) => backend.close(done));
  await rm(directory, { recursive: true, force: true });
}
