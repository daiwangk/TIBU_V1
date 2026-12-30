import assert from 'node:assert/strict';

const widths = [360, 390, 430, 767, 768, 1023, 1024, 1280, 1440];
const size = (page, width) => page.setViewport({ width, height: 844, isMobile: true, hasTouch: true });
const settingsPaths = ['/notifications/settings', '/notifications/preferences'];
const digestLabel = 'Grouped updates about new businesses near me';
const testEmail = 'fixture@example.invalid';
const password = 'test-password-123';

async function fixturePage(context, state, verify) {
  const page = await context.newPage();
  try {
    await size(page, 390);
    await page.evaluateOnNewDocument((state) => {
      window.discoveryFixture = { calls: 0, methods: [], ...state };
      if (state.conversation) {
        const viewport = new EventTarget();
        viewport.scale = 1;
        viewport.height = 844;
        viewport.offsetTop = 0;
        Object.defineProperty(window, 'visualViewport', { value: viewport, configurable: true });
      }
    }, state);
    await verify(page);
  } finally {
    await page.close();
  }
}

async function clickText(page, text) {
  await page.waitForFunction((label) => [...document.querySelectorAll('main button')]
    .some((button) => button.textContent.trim() === label && !button.disabled), {}, text);
  await page.evaluate((label) => [...document.querySelectorAll('main button')]
    .find((button) => button.textContent.trim() === label && !button.disabled).click(), text);
}

async function expectText(page, text) {
  await page.waitForFunction((text) => document.querySelector('main')?.innerText.includes(text), {}, text);
}

async function checkWidths(page, origin, pages) {
  for (const [path, selector] of pages) {
    await size(page, 390);
    await page.goto(origin + path);
    await page.waitForSelector(selector, { visible: true });
    for (const width of widths) {
      await size(page, width);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true,
        path + ' overflow at ' + width + 'px');
    }
  }
}

async function verifyAuth(page, origin) {
  await checkWidths(page, origin, [
    ['/login', 'input[autocomplete="current-password"]'],
    ['/signup', 'input[name="fullName"]'],
    ['/forgot-password', 'input[type="email"]'],
    ['/reset-password', 'main a[href="/forgot-password"]'],
    ['/auth/callback', 'main a[href="/login"]'],
  ]);

  await page.goto(origin + '/login');
  await page.waitForSelector('input[autocomplete="username"][type="email"]');
  assert.ok(await page.$('input[autocomplete="current-password"][type="password"]'));
  await clickText(page, 'Log in');
  await page.waitForFunction(() => document.activeElement.name === 'email' && document.activeElement.getAttribute('aria-invalid') === 'true');
  await page.type('input[name="email"]', testEmail);
  await page.type('input[name="password"]', password);
  await page.evaluate(() => Object.assign(window.discoveryFixture, { methods: ['signIn'], failure: true }));
  await clickText(page, 'Log in');
  await page.waitForFunction(() => !!document.querySelector('form div[role="alert"]'));

  await page.goto(origin + '/signup');
  await page.waitForSelector('input[name="fullName"][autocomplete="name"]');
  assert.equal((await page.$$('input[type="password"][autocomplete="new-password"]')).length, 2);
  for (const [name, value] of [['fullName', 'Test customer'], ['email', testEmail], ['password', password], ['confirmPassword', password]]) {
    await page.type('input[name="' + name + '"]', value);
  }
  await clickText(page, 'Create account');
  await expectText(page, 'Check your inbox');
  await page.waitForFunction(() => document.activeElement.tagName === 'H1');
  await clickText(page, 'Resend email');
  await expectText(page, 'Sent again');
  await clickText(page, 'Use a different email');
  await expectText(page, 'Create your account');
  await page.waitForFunction(() => document.activeElement.textContent === 'Create your account');
  for (const [name, value] of [['fullName', 'Test customer'], ['email', testEmail], ['password', password], ['confirmPassword', password]]) {
    await page.type('input[name="' + name + '"]', value);
  }
  await clickText(page, 'Create account');
  await expectText(page, 'Check your inbox');
  await clickText(page, "I've confirmed — log in");
  await page.waitForSelector('input[autocomplete="current-password"]');
  assert.equal(await page.$eval('input[name="email"]', (input) => input.value), testEmail);

  await page.goto(origin + '/forgot-password');
  await page.waitForSelector('input[type="email"][autocomplete="email"]');
  await page.type('input[name="email"]', testEmail);
  await page.evaluate(() => Object.assign(window.discoveryFixture, { methods: ['sendPasswordReset'], failure: true }));
  await clickText(page, 'Send reset link');
  await page.waitForSelector('form div[role="alert"]');
  await page.evaluate(() => { window.discoveryFixture.failure = false; });
  await clickText(page, 'Send reset link');
  await expectText(page, 'If an account exists for');
  await page.waitForFunction(() => document.activeElement.tagName === 'H1');
}

async function verifySwitch(page, selector = '[role="switch"]') {
  await page.waitForSelector(selector, { visible: true });
  assert.ok(await page.$eval(selector, (button) => {
    const { width, height } = button.getBoundingClientRect();
    return width >= 44 && height >= 44 && button.labels.length === 1 &&
      button.labels[0].textContent.trim() === 'Grouped updates about new businesses near me';
  }));
  await page.focus(selector);
  await page.keyboard.press('Space');
  await page.waitForFunction((selector) => document.querySelector(selector)?.getAttribute('aria-checked') === 'false', {}, selector);
}

async function verifyPushUnavailable(context, origin, state) {
  await fixturePage(context, state, async (page) => {
    for (const mode of ['denied', 'unsupported']) {
      const { identifier } = await page.evaluateOnNewDocument((mode) => {
        window.pushPermissionRequests = 0;
        if (mode === 'unsupported') {
          Reflect.deleteProperty(window, 'Notification');
          Reflect.deleteProperty(window, 'PushManager');
        } else {
          Object.defineProperty(Notification, 'permission', { configurable: true, value: 'denied' });
          Notification.requestPermission = async () => {
            window.pushPermissionRequests += 1;
            return 'denied';
          };
        }
      }, mode);
      try {
        for (const path of settingsPaths) {
          await page.goto(origin + path);
          await page.waitForSelector('main [role="switch"]', { visible: true });

          // This build has one in-app digest preference and has no browser push enrollment control.
          assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('main [role="switch"]')].map((button) => ({
            label: [...button.labels].map((label) => label.textContent.trim()).join(' '),
            checked: button.getAttribute('aria-checked'),
          }))), [{ label: digestLabel, checked: 'true' }], mode + ' at ' + path);
          assert.equal(await page.$eval('h1', (heading) => heading.textContent), 'Notification settings');
          assert.ok(await page.evaluate((mode) => mode === 'denied'
            ? Notification.permission === 'denied'
            : !('Notification' in window) && !('PushManager' in window), mode));

          await verifySwitch(page, 'main [role="switch"]');
          assert.equal(await page.evaluate(() => window.pushPermissionRequests), 0);
        }
      } finally {
        await page.removeScriptToEvaluateOnNewDocument(identifier);
      }
    }
    console.log('Notification settings aliases matched with browser push denied and unsupported.');
  });
}

async function verifySaved(page, origin) {
  await size(page, 390);
  await page.goto(origin + '/saved');
  await page.waitForSelector('.discovery-products[aria-busy="true"]', { visible: true });
  await page.waitForSelector('.discovery-products article');
  await size(page, 1280);
  assert.equal(await page.$eval('.discovery-products', (grid) => getComputedStyle(grid).gridTemplateColumns.split(' ').length), 4);

  const heart = '.discovery-products button[aria-pressed="true"]';
  await page.waitForSelector(heart);
  await page.focus(heart);
  await page.keyboard.press('Enter');
  await page.waitForFunction((selector) => {
    const hearts = document.querySelectorAll(selector);
    return hearts.length === 1 && document.activeElement === hearts[0];
  }, {}, heart);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.activeElement.matches('.state-layout a') &&
    document.querySelector('.state-layout')?.innerText.includes('Nothing saved yet'));
}

async function verifyThread(page, origin) {
  await size(page, 390);
  await page.goto(origin + '/enquiries');
  await page.waitForSelector('a[href="/enquiries/test-thread"]');
  await page.click('a[href="/enquiries/test-thread"]');
  const main = 'main[aria-label="Conversation"]';
  await page.waitForSelector(main + ' + div textarea', { visible: true });
  await page.waitForFunction(() => document.activeElement.tagName === 'HEADER');

  const atBottom = () => {
    const node = document.querySelector('main[aria-label="Conversation"]');
    return node.scrollHeight - node.clientHeight - node.scrollTop <= 4;
  };
  await page.waitForFunction(atBottom);
  await page.$eval(main, (node) => { node.scrollTop = 100; });
  const position = await page.$eval(main, (node) => node.scrollTop);
  assert.equal(position, 100);

  async function append(id) {
    await page.evaluate((id) => {
      const next = { id, body: id, threadId: 'test-thread', fromMe: false, createdAt: new Date().toISOString(), readAt: null };
      const current = window.discoveryFixture.conversation;
      window.discoveryFixture.conversation = { ...current, messages: [...current.messages, next] };
    }, id);
    await page.click('button[aria-label="Refresh conversation"]');
    await expectText(page, id);
  }

  await append('New reply while reading');
  assert.ok(Math.abs(await page.$eval(main, (node) => node.scrollTop) - position) <= 2);
  await page.waitForSelector('div[role="status"] button');
  await page.click('div[role="status"] button');
  await page.waitForFunction(atBottom);

  await append('New reply at the bottom');
  await page.waitForFunction(atBottom);
  await page.focus('textarea');
  await page.evaluate(() => {
    window.visualViewport.height = 450;
    window.visualViewport.dispatchEvent(new Event('resize'));
  });
  await page.waitForFunction(() => document.querySelector('textarea').getBoundingClientRect().bottom <= 450);
  await page.waitForFunction(atBottom);
}

export default async function verifyAccount(context, origin) {
  await fixturePage(context, {}, (page) => verifyAuth(page, origin));
  const session = { userId: 'discovery-viewer', email: testEmail };
  const profile = { id: session.userId, email: testEmail, fullName: 'Test customer', role: 'customer', notifyDigest: true };
  const thread = {
    id: 'test-thread', businessId: 'aura-candles', businessName: 'Aura Candles', businessSlug: 'aura-candles',
    businessLogoUrl: null, customerName: profile.fullName, status: 'open', productId: null, productName: null,
    lastMessageAt: '2026-12-02T08:00:00Z', lastMessagePreview: 'Earlier reply', unreadCount: 0,
  };
  const messages = Array.from({ length: 24 }, (_, index) => ({
    id: String(index), threadId: thread.id, body: 'Earlier reply ' + index,
    createdAt: thread.lastMessageAt, fromMe: Boolean(index % 2), readAt: null,
  }));
  await fixturePage(context, {
    session, profile, threads: [thread], conversation: { thread, messages },
    notifications: [{ id: 'account-notice', title: 'Test notification', body: 'You have a reply.', type: 'enquiry_reply', readAt: null, createdAt: thread.lastMessageAt }],
    savedProducts: ['aura-candles-vanilla-soy-candle', 'roast-glow-coffee-scent-candle'],
    waitFor: 'listSavedProducts',
  }, async (page) => {
    await checkWidths(page, origin, [
      ['/profile', 'main:not(.route-loading) h1'],
      ['/profile/edit', 'main form'],
      ['/saved', '.discovery-products article'],
      ['/enquiries', 'a[href="/enquiries/test-thread"]'],
      ['/enquiries/test-thread', 'textarea'],
      ['/notifications', 'main section[aria-labelledby] button'],
      ['/notifications/settings', '[role="switch"]'],
      ['/notifications/preferences', '[role="switch"]'],
      ['/reset-password', 'main a[href="/forgot-password"]'],
    ]);

    for (const path of ['/profile/edit', '/notifications/settings', '/notifications/preferences']) {
      await page.goto(origin + path);
      await verifySwitch(page);
    }
    await page.goto(origin + '/auth/callback');
    await expectText(page, 'Link not valid');
    await page.goto(origin + '/reset-password');
    await expectText(page, 'Link not valid');
    assert.equal(await page.$('input[autocomplete="new-password"]'), null);

    await verifySaved(page, origin);
    await verifyThread(page, origin);
  });
  // A restored login cannot stand in for the provider's link event.
  const linked = (kind) => ({ session, profile, link: { kind, userId: session.userId, until: Date.now() + 300000 } });
  await fixturePage(context, linked('SIGNED_IN'), async (page) => {
    await page.goto(origin + '/auth/callback');
    await expectText(page, 'Email confirmed');
  });
  await fixturePage(context, linked('PASSWORD_RECOVERY'), async (page) => {
    await checkWidths(page, origin, [['/reset-password', 'input[autocomplete="new-password"]']]);
    await page.type('input[name="password"]', password);
    await page.type('input[name="confirmPassword"]', password);
    await clickText(page, 'Save password');
    await expectText(page, 'Password updated');
  });
  await verifyPushUnavailable(context, origin, { session, profile });
  console.log('G5 auth, profile, Saved, messages and notifications passed across nine widths, including keyboard, focus and thread scroll.');
}
