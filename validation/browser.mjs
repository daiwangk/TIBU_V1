import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const devRef = 'lxsnktdqjwgiymlakwem';
const devOrigin = 'https://' + devRef + '.supabase.co';
const [toolsDirectory, artifactDirectory, fixturePath] = process.argv.slice(2);
const timeline = [];
const startedAt = new Date().toISOString();
let stage = 'load-disposable-fixture';
let pageErrors = 0;
let browser;
let chrome;
let server;
let directory;
let traceTab;
let deletionWindow = null;
let success = false;

function check(condition) {
  if (!condition) throw new Error('Hosted browser assertion failed.');
}

function isDevBrowserKey(key) {
  if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) return true;
  const jwt = /^eyJ[A-Za-z0-9_-]+[.]([A-Za-z0-9_-]+)[.][A-Za-z0-9_-]+$/.exec(key);
  if (!jwt) return false;
  try {
    const claims = JSON.parse(Buffer.from(jwt[1], 'base64url').toString('utf8'));
    return claims.role === 'anon' && claims.ref === devRef;
  } catch {
    return false;
  }
}

async function signIn(role, account, publicKey) {
  stage = 'sign-in-disposable-' + role;
  const response = await fetch(devOrigin + '/auth/v1/token?grant_type=password', {
    method: 'POST',
    headers: { apikey: publicKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: account.email, password: account.password }),
    signal: AbortSignal.timeout(20_000),
  });
  check(response.ok);
  const session = await response.json();
  check(typeof session.access_token === 'string' && session.user?.email === account.email);
  return session;
}

function waitForText(page, text) {
  return page.waitForFunction((value) => document.body.innerText.includes(value), { timeout: 20_000 }, text);
}

async function mark(page, name) {
  await page.evaluate((label) => performance.mark('tibu-open-tab:' + label), name);
  timeline.push({ step: name, at: new Date().toISOString() });
}

async function focus(page) {
  await page.bringToFront();
  await page.waitForFunction(() => document.visibilityState === 'visible' && document.hasFocus());
}

async function visit(browser, origin, path, session) {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844 });
  page.on('pageerror', () => { pageErrors += 1; });
  await page.evaluateOnNewDocument((expectedOrigin, key, auth) => {
    if (location.origin === expectedOrigin && !localStorage.getItem(key)) {
      localStorage.setItem(key, JSON.stringify(auth));
    }
  }, origin, 'sb-' + devRef + '-auth-token', session);
  await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
  return page;
}

try {
  check(process.env.GITHUB_ACTIONS === 'true');
  const publicKey = process.env.TIBU_DEV_PUBLISHABLE_KEY?.trim() || '';
  stage = 'read-runner-fixture';
  const fixture = JSON.parse(await readFile(fixturePath, 'utf8'));
  const disposable = (account) => /^[a-z0-9._+-]+@example[.]invalid$/.test(account?.email || '')
    && typeof account.password === 'string' && account.password.length >= 16;
  stage = 'validate-disposable-accounts';
  check(disposable(fixture?.buyer) && disposable(fixture?.seller)
    && fixture.buyer.email !== fixture.seller.email);
  stage = 'validate-fixture-business';
  check(/^pr100-ci-[a-z0-9-]+$/.test(fixture.businessSlug || '')
    && /^PR100 CI [A-Za-z0-9 -]+$/.test(fixture.businessName || ''));
  stage = 'validate-fixture-thread';
  check(/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(fixture.threadId || '')
    && fixture.threadId === process.env.TIBU_TEST_THREAD_ID);
  stage = 'validate-dev-public-key';
  check(isDevBrowserKey(publicKey));

  stage = 'build-dev-bundle';
  const requireTools = createRequire(resolve(toolsDirectory, 'package.json'));
  const requireProject = createRequire(resolve('package.json'));
  const requireLighthouse = createRequire(requireTools.resolve('lighthouse'));
  const { launch } = await import(pathToFileURL(requireLighthouse.resolve('chrome-launcher')));
  const { connect } = await import(pathToFileURL(requireLighthouse.resolve('puppeteer-core')));
  const { build, preview } = await import(pathToFileURL(requireProject.resolve('vite')));
  Object.assign(process.env, {
    VITE_DATA_SOURCE: 'supabase',
    VITE_SUPABASE_URL: devOrigin,
    VITE_SUPABASE_ANON_KEY: publicKey,
    VITE_FEATURES_GRIEVANCE: 'false',
    VITE_FEATURES_ACCOUNT_DELETION: 'true',
    VITE_SENTRY_DSN: '',
  });
  directory = await mkdtemp(join(tmpdir(), 'tibu-hosted-account-deletion-'));
  const config = { envDir: false, logLevel: 'silent', build: { outDir: directory } };
  await build(config);
  server = await preview({ ...config, preview: { host: '127.0.0.1', port: 0 } });
  const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
  chrome = await launch({ chromeFlags: ['--headless=new', '--no-sandbox', '--disable-dev-shm-usage'] });
  browser = await connect({ browserURL: 'http://127.0.0.1:' + chrome.port });

  const buyer = await signIn('buyer', fixture.buyer, publicKey);
  const seller = await signIn('seller', fixture.seller, publicKey);
  check(disposable(fixture.recovery)&&fixture.recovery.email==='pr100-ci-'+fixture.run+'-recovery@example.invalid');
  const recovery=await signIn('recovery',fixture.recovery,publicKey);
  check(recovery.user.id===fixture.recovery.id);
  const report=(s)=>process.stdout.write('CHECK '+s+'\n');
  const api=async(path,opts={})=>fetch(devOrigin+path,{...opts,headers:{apikey:publicKey,Authorization:'Bearer '+seller.access_token,...opts.headers},redirect:'error',signal:AbortSignal.timeout(15000)});
  stage='dev-auth-settings';
  const settings=await api('/auth/v1/settings');
  if(settings.ok){const opt=await settings.json();report('email provider '+opt.external?.email+' autoconfirm '+opt.mailer_autoconfirm+' signup disabled '+opt.disable_signup);}
  stage='upload-storage';
  for(const path of ['avatars/'+fixture.seller.id+'/'+fixture.businessId+'.png','business-media/'+fixture.businessId+'/logo-qa.png']){
    const upload=await api('/storage/v1/object/'+path,{method:'POST',headers:{'Content-Type':'image/png'},body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64')});
    report('upload '+path.split('/')[0]+' '+upload.status);check(upload.ok);
  }
  stage='open-seller-tabs';
  const ctx=await browser.createBrowserContext();
  const stabs=[];
  const skey='sb-'+devRef+'-auth-token';
  for(let i=0;i<4;i++){
    const p=await ctx.newPage();p.on('pageerror',()=>{pageErrors++});
    if(!i){await p.goto(origin+'/');await p.evaluate((key,auth)=>localStorage.setItem(key,JSON.stringify(auth)),skey,seller)}
    await p.goto(origin+'/profile/settings',{waitUntil:'domcontentloaded'});
    await waitForText(p,'Permanently remove your account');
    stabs.push(p);
  }
  report('four authenticated seller tabs ready');
  traceTab = await browser.newPage();
  await traceTab.tracing.start({ categories: ['blink.user_timing'] });

  stage = 'open-and-confirm-all-four-buyer-tabs';
  const businessPath = '/b/' + fixture.businessSlug;
  const businessLink = 'a[href="' + businessPath + '"]';
  const searchQuery = new URLSearchParams({ q: fixture.businessName, tab: 'businesses', scope: 'city' });
  stage = 'confirm-home-listing-before-deletion';
  const home = await visit(browser, origin, '/', buyer);
  await home.waitForSelector(businessLink, { timeout: 20_000 });
  stage = 'confirm-search-listing-before-deletion';
  const search = await visit(browser, origin, '/search?' + searchQuery, buyer);
  await search.waitForSelector(businessLink, { timeout: 20_000 });
  stage = 'confirm-business-page-before-deletion';
  const business = await visit(browser, origin, businessPath, buyer);
  await waitForText(business, fixture.businessName);
  stage = 'confirm-thread-before-deletion';
  const thread = await visit(browser, origin, '/enquiries/' + fixture.threadId, buyer);
  const composer = 'textarea[aria-label="Message text"]';
  await thread.waitForSelector(composer, { timeout: 20_000 });
  await waitForText(thread, 'Earlier fixture reply');
  await focus(thread);
  await thread.type(composer, 'A disposable draft');
  const tabs = [home, search, business, thread];
  const times = await Promise.all(tabs.map((page) => page.evaluate(() => performance.timeOrigin)));
  await mark(thread, 'four-tabs-loaded-and-reply-available');

  const probe=async()=>{
    const r=await fetch(devOrigin+'/functions/v1/delete-account',{method:'GET',redirect:'error',headers:{Origin:origin,apikey:publicKey,Authorization:'Bearer '+buyer.access_token},signal:AbortSignal.timeout(12000)});
    const j=await r.json();
    if(r.status===404&&j.code==='unavailable')return false;
    if(r.status===405&&j.code==='method_not_allowed')return true;
    throw Error('unexpected probe');
  };
  const delay=ms=>new Promise(r=>setTimeout(r,ms));
  const waitGate=async(want,duration)=>{
    const until=Date.now()+duration;
    while(Date.now()<until){if(await probe()===want)return;await delay(3500);}
    throw Error('window timeout');
  };
  stage='verify-original-state';
  check(!await probe());
  const ready=await fetch(devOrigin+'/rest/v1/profiles?id=eq.'+buyer.user.id,{method:'PATCH',headers:{apikey:publicKey,Authorization:'Bearer '+buyer.access_token,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({full_name:'F6 tabs ready'})});
  check(ready.ok);
  report('disabled baseline 404, seller and buyer ready');
  stage='wait-for-enabled-window';
  try { await waitGate(true,300000); } catch(error) {
    if(error.message!=='window timeout')throw error;
    check(!await probe());report('window stayed disabled, safe timeout, no deletion attempted');throw error;
  }
  report('activation seen');
  const recover=fetch(devOrigin+'/functions/v1/delete-account',{method:'POST',headers:{Origin:origin,apikey:publicKey,Authorization:'Bearer '+recovery.access_token,'Content-Type':'application/json'},body:JSON.stringify({confirmation:'DELETE',password:fixture.recovery.password}),signal:AbortSignal.timeout(30000)}).then(async r=>{report('interrupted account resumed '+r.status);return r.status===200&&(await r.json()).code==='deleted'}).catch(()=>false);
  stage = 'delete-seller-via-deployed-function';
  const deletionStartedAt = new Date().toISOString();
  const p=stabs[0];await focus(p);
  await p.evaluate(()=>Array.from(document.querySelectorAll('button')).find(b=>b.textContent.trim()==='Delete account').click());
  const submit=async password=>{
    await p.waitForSelector('input[name=password]:not(:disabled)');
    await p.type('input[name=password]',password);await p.type('input[name=confirmation]','DELETE');
    const pending=p.waitForResponse(r=>r.url()===devOrigin+'/functions/v1/delete-account'&&r.request().method()==='POST');
    await p.click('button[type=submit]');return pending;
  };
  stage='incorrect-password-recovery';
  const first=await submit('wrong-'+fixture.seller.password);
  report('incorrect password response '+first.status());check(first.status()===403&&(await first.json()).code==='incorrect_password');
  await waitForText(p,'That password did not match');
  check((await api('/auth/v1/user')).ok);
  for(const name of ['password','confirmation']){
    const selector='input[name='+name+']';
    await p.waitForSelector(selector+':not(:disabled)');
    const blank=await p.$eval(selector,n=>n.value==='');
    report(name+' cleared on rejection '+blank);
    if(!blank){await p.focus(selector);await p.keyboard.down('Control');await p.keyboard.press('a');await p.keyboard.up('Control');await p.keyboard.press('Backspace')}
    check(await p.$eval(selector,n=>n.value===''));
  }
  stage='retry-with-correct-password';
  const removal=await submit(fixture.seller.password);
  report('authenticated retry '+removal.status());
  check(removal.status()===200);
  const outcome=await removal.json();check(outcome.code==='deleted');
  deletionWindow = { startedAt: deletionStartedAt, finishedAt: new Date().toISOString() };
  process.stdout.write('Authenticated deletion returned 200 between ' + deletionWindow.startedAt
    + ' and ' + deletionWindow.finishedAt + '\n');
  await mark(thread, 'hosted-delete-seller-200');

  stage = 'refetch-open-thread-and-block-reply';
  const refreshSelector = 'button[aria-label="Refresh conversation"]:not(:disabled)';
  await thread.waitForSelector(refreshSelector);
  await thread.click(refreshSelector);
  await waitForText(thread, 'This conversation is read-only.');
  await waitForText(thread, 'Earlier fixture reply');
  check(await thread.$(composer) === null);
  check(await thread.$('button[aria-label="Send message"]') === null);
  await mark(thread, 'thread-kept-history-and-blocked-replies');

  stage = 'refocus-business';
  await focus(business);
  await waitForText(business, "This business isn't available");
  await mark(business, 'business-unavailable-on-refocus');

  stage = 'refocus-search-and-submit-current-query';
  await focus(search);
  await search.click('input[aria-label="Search products and businesses"]');
  await search.keyboard.press('Enter');
  await search.waitForSelector(businessLink, { hidden: true, timeout: 20_000 });
  check(await search.evaluate(() => location.pathname === '/search'));
  await mark(search, 'search-omits-deleted-listing');

  stage = 'refocus-home';
  await focus(home);
  await home.waitForSelector(businessLink, { hidden: true, timeout: 20_000 });
  await waitForText(home, 'New businesses');
  await mark(home, 'home-omits-deleted-listing');

  stage = 'verify-no-document-reload-or-uncaught-error';
  const finalTimes = await Promise.all(tabs.map((page) => page.evaluate(() => performance.timeOrigin)));
  check(times.every((time, index) => time === finalTimes[index]) && pageErrors === 0);
  await mark(home, 'same-four-documents-no-uncaught-errors');report('buyer four-tab retained history, listing removal and no reload passed');
  stage='seller-invalidation';
  for(const p of stabs){
    await focus(p);
    await p.waitForFunction(k=>!localStorage.getItem(k)&&location.pathname!=='/profile/settings'&&!document.querySelector('[data-buyer=account]'),{timeout:15000},skey);
  }
  report('four seller tabs cleared session and exited protected page');
  for(const p of tabs)check(await p.evaluate((k,id)=>JSON.parse(localStorage.getItem(k))?.user?.id===id,skey,buyer.user.id));
  report('four buyer sessions retained');
  stage='retired-session';
  const stale=await api('/auth/v1/user');
  const refresh=await api('/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({refresh_token:seller.refresh_token})});
  report('prior user / refresh '+stale.status+' '+refresh.status);
  check([401,403,404].includes(stale.status)&&[400,401,403].includes(refresh.status));
  const pub=await fetch(devOrigin+'/rest/v1/businesses?select=id&id=eq.'+fixture.businessId,{headers:{apikey:publicKey}});
  check(pub.ok&&(await pub.json()).length===0);report('public listing absent');
  await ctx.close();
  stage='check-restore';
  await waitGate(false,135000);
  report('restored 404 unavailable for authenticated buyer');
  check(await recover);success = true;
} catch {
  process.stderr.write('Hosted test failed at ' + stage + '. See the redacted assertion report.\n');
  process.exitCode = 1;
} finally {
  await mkdir(artifactDirectory, { recursive: true });
  if (traceTab) {
    let traceEvents = [];
    try {
      const trace = JSON.parse(Buffer.from(await traceTab.tracing.stop()).toString('utf8'));
      traceEvents = trace.traceEvents
        .filter(({ name }) => typeof name === 'string' && name.startsWith('tibu-open-tab:'))
        .map(({ cat, name, ph, pid, tid, ts }) => ({ cat, name, ph, pid, tid, ts }));
    } catch {
      process.exitCode = 1;
    }
    if (!traceEvents.length) process.exitCode = 1;
    await writeFile(join(artifactDirectory, 'chromium-trace.json'), JSON.stringify({ traceEvents }));
  }
  await writeFile(join(artifactDirectory, 'assertions.json'), JSON.stringify({
    head: process.env.TIBU_TEST_HEAD_SHA,
    target: devRef,
    startedAt,
    finishedAt: new Date().toISOString(),
    success: success && !process.exitCode,
    lastStage: stage,
    pageErrors,
    deletionWindow,
    timeline,
  }, null, 2) + '\n');
  browser?.disconnect();
  await chrome?.kill();
  await new Promise((done) => server ? server.httpServer.close(done) : done());
  if (directory) await rm(directory, { recursive: true, force: true });
}
if (!process.exitCode) process.stdout.write('PASS hosted account deletion. Four already-open tabs updated without reloading.\n');
