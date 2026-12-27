/** Build a self-contained review of the real shell, using only local mock data. */
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { build } from 'vite';

const [tools, directory, variant] = process.argv.slice(2);
const name = variant === 'base' ? 'Before' : variant === 'marketplace' ? 'F3' : 'F2';
await mkdir(directory, { recursive: true });
const file = resolve(directory, 'Tibu-' + name + '.html');
const fixtures = {
  name: 'shell-offline-review',
  enforce: 'pre',
  transform(code, id) {
    const path = id.replaceAll('\\', '/');
    // Two file-only fixture profiles. The normal artifact stays a guest.
    // No Supabase session, browser credentials, real seller or network writes.
    if (variant === 'marketplace' && path.endsWith('/src/app/authSync.js')) {
      return code.replace('syncSession(null);', "syncSession(document.documentElement.hasAttribute('data-offline-saves') ? { userId:'local-buyer', email:'review@example.invalid' } : null);");
    }
    if (variant === 'marketplace' && path.endsWith('/src/services/mock/index.js')) {
      return code.replace('export const getSavedIds = unavailable;', `
        const ids = { productIds: [], businessIds: [] };
        export async function getSavedIds() { return { ...ids }; }
      `).replace('export const setSaved = unavailable;', `
        export async function setSaved({ kind, id, saved }) {
          const key = kind + 'Ids';
          const remaining = ids[key].filter(item => item !== id);
          ids[key] = saved ? [id, ...remaining] : remaining;
        }
      `).replace('export const getMe = unavailable;', "export const getMe = async () => ({id:'local-buyer', fullName:'Offline reviewer', role:'customer'});")
        .replace('export const getUnreadCounts = unavailable;', 'export const getUnreadCounts = async () => ({notifications:0, enquiries:0});')
        .replace('export const listSavedProducts = unavailable;', 'export const listSavedProducts = async () => products.filter(p => ids.productIds.includes(p.id));')
        .replace('export const listSavedBusinesses = unavailable;', 'export const listSavedBusinesses = async () => businesses.filter(b => ids.businessIds.includes(b.id));');
    }
    if (path.endsWith('/src/App.jsx')) return code.replaceAll('BrowserRouter', 'HashRouter');
    if (path.endsWith('/src/pages/home/HomeHero.jsx')) return code.replace('/home-market.svg#market', '#market');
    if (path.endsWith('/src/services/mock/fixtures.js')) return code + `
      const featured = [
        ['berry-bakes-strawberry-cupcakes', cakesPhoto, 'Strawberry cream cake', 1250],
        ['crochet-by-sarah-crochet-flowers', crochetPhoto, 'Crochet flower bouquet', 850],
        ['pearl-bloom-pearl-earrings', jewelleryPhoto, 'Pearl drop earrings', 640],
        ['aura-candles-vanilla-soy-candle', candlesPhoto, 'Vanilla soy candle', 350],
      ];
      for (const [index,[id,url,name,price]] of featured.entries()) {
        const product = products.find(p => p.id === id);
        if (!product) throw Error('Missing local listing ' + id);
        const shop = businesses.find(b => b.id === product.businessId);
        shop.logoUrl = index === 0 ? null : url;
        shop.bannerUrl = url;
        if (index === 0) product.description = 'Strawberry sponge layered with whipped cream and fresh berries.';
        Object.assign(product, { imageUrl: url, images: [{ id, url, position: 0 }], name, price,
          createdAt: new Date(BASE_DATE + (4 - index) * 60000).toISOString() });
      }
      // Browser-only ratio fixtures for the offline gallery audit.
      if (globalThis.__reviewGallery) {
        const product = products.find(p => p.id === featured[0][0]);
        product.images = globalThis.__reviewGallery.map((url,position) => ({ id:'review-'+position, url, position }));
        product.imageUrl = product.images[0].url;
      }
      products.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    `;
  },
};

const { output } = await build({
  root: process.cwd(), mode: 'mock', envDir: false, publicDir: false, logLevel: 'error',
  define: { 'import.meta.env.VITE_DATA_SOURCE': '"mock"', 'import.meta.env.VITE_SENTRY_DSN': '""' },
  plugins: [fixtures],
  build: {
    write: false, cssCodeSplit: false, assetsInlineLimit: 1000000,
    rolldownOptions: { input: resolve('src/main.jsx'), output: { codeSplitting: false } },
  },
});
const chunks = output.filter(item => item.type === 'chunk');
assert.equal(chunks.length, 1);
assert(chunks[0].moduleIds.some(id => id.endsWith('/mock/fixtures.js')));
let js = chunks[0].code;
const types = { jpg: 'image/jpeg', webp: 'image/webp', css: 'text/css', woff2: 'font/woff2', svg: 'image/svg+xml' };
for (const item of output) {
  if (item.type === 'chunk') continue;
  const type = types[item.fileName.split('.').pop()];
  if (type) js = js.replaceAll('/' + item.fileName, 'data:' + type + ';base64,' + Buffer.from(item.source).toString('base64'));
}
const css = output.filter(item => item.fileName.endsWith('.css') && !item.fileName.includes('home-polish'))
  .map(item => item.source).join('\n');
assert(css.length > 100);
const geometry = (await readFile('index.html','utf8')).match(/<style data-home-geometry>[\s\S]*?<\/style>/)?.[0];
assert(geometry);
const sprite = (await readFile('public/home-market.svg', 'utf8')).replace('<svg ', '<svg width="0" height="0" aria-hidden="true" ');
await writeFile(file, `<!doctype html><html lang="en-IN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' data:; img-src data: blob:; font-src data:; connect-src 'none'; form-action 'none'">
<title>Tibu · ${name}</title>${geometry}<style>${css}</style></head><body>${sprite}<div id="root"></div>
<script type="module">${js.replaceAll('</script', '<\\/script')}</script></body></html>`);

if (variant === 'marketplace') {
  const html = await readFile(file, 'utf8');
  await writeFile(join(directory, 'Tibu-Saves.html'), html.replace('<html lang=', '<html data-offline-saves lang='));
}
const req = createRequire(createRequire(resolve(tools, 'package.json')).resolve('lighthouse'));
const { launch } = await import(pathToFileURL(req.resolve('puppeteer-core')));
const browser = await launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message.slice(0, 140)));
  page.on('request', request => { if (/^https?:/.test(request.url())) errors.push('Unexpected network access'); });
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text().slice(0, 140)); });
  const open = async (route, selector) => {
    await page.goto('about:blank');
    await page.goto(pathToFileURL(file).href + '#' + route);
    await page.waitForSelector(selector, { visible: true });
    if (route === '/') assert.equal(await page.$eval('.category-disc', n => n.offsetWidth), 72);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForNetworkIdle();
  };
  const shot = async label => {
    const path = join(directory, name + '-' + label + '.png');
    await page.screenshot({ path });
    if (process.env.REVIEW_FRAMES) {
      const data = await page.screenshot({ type: 'jpeg', quality: 78, encoding: 'base64' });
      for (let i = 0; i < data.length; i += 5400) process.stdout.write('Frame ' + label + ' ' + data.slice(i, i+5400) + '\n');
    }
  };
  try {
    for (const width of variant === 'marketplace' ? [390, 1280, 1440] : [390, 1280]) {
      await page.setViewport({ width, height: width === 390 ? 844 : width === 1440 ? 960 : 900, isMobile: width < 768, hasTouch: width < 768 });
      await open('/', '.home-row .product-link');
      await shot('home-' + width);
      await open('/search?tab=products', '.product-link');
      await shot('search-' + width);
      if (name !== 'Before') {
        await page.click('button[aria-label^="Open filters"]');
        await page.waitForSelector('dialog[open] #sort', { visible: true });
        await page.waitForNetworkIdle();
        await shot('filters-' + width);
        await page.keyboard.press('Escape');
        await page.waitForSelector('dialog[open]', { hidden: true });
      }
      await page.click('.product-link');
      await page.waitForSelector('footer.detail-contact', { visible: true });
      await page.waitForNetworkIdle();
      await shot('detail-' + width);
      if (variant === 'marketplace') {
        await open('/category/desserts', '.category-banner h1');
        await shot('category-' + width);
        await open('/b/berry-bakes', '.business-info');
        await shot('shop-' + width);
      }
    }
    if (name !== 'Before') {
      await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
      await open('/', '.home-row .product-link');
      const row = '.home-new-products .home-row';
      const left = await page.$eval(row, el => {
        el.scrollTo({ left: 180, behavior: 'instant' });
        return el.scrollLeft;
      });
      assert(left > 0);
      await page.$eval(row, el => el.querySelectorAll('.product-link')[1].click());
      await page.waitForSelector('footer.detail-contact');
      await page.click('button[aria-label="Go back"]');
      await page.waitForFunction((sel, x) => Math.abs(document.querySelector(sel)?.scrollLeft - x) < 2, {}, row, left);
      process.stdout.write('PASS Home horizontal position restored after a detail visit\n');
      await open('/search?tab=products&sort=newest&price=0-5000', '.product-link');
      const results = page.url();
      await page.evaluate(() => scrollTo(0, 300));
      await page.waitForFunction(() => scrollY >= 295);
      await page.evaluate(() => document.querySelectorAll('.product-link')[4].click());
      await page.waitForSelector('footer.detail-contact');
      await page.click('button[aria-label="Go back"]');
      await page.waitForFunction(() => document.querySelector('.product-link') && Math.abs(scrollY - 300) < 2);
      assert.equal(page.url(), results);
      await page.click('.bottom-nav a:first-child');
      await page.waitForSelector('#home-title');
      await page.click('.bottom-nav a:nth-child(2)');
      await page.waitForFunction(() => document.querySelector('.product-link') && Math.abs(scrollY - 300) < 2);
      assert.equal(page.url(), results);
      process.stdout.write('PASS result Back and dock resume at the same URL and offset\n');

      // Reverse the selection during its transition; never wait for lazy route content.
      for (const tab of [1, 2, 1, 2, 1, 2]) {
        const link = '.dock-track a:nth-child(' + tab + ')';
        await page.$eval(link, node => node.click());
        await page.waitForSelector(link + '[aria-current="page"]');
      }
      await page.waitForFunction(() => document.querySelector('.marketplace-search .product-link')
        && Math.abs(scrollY - 300) < 2 && document.querySelectorAll('.dock-track [aria-current]').length === 1);
      assert.equal(page.url(), results);
      await page.evaluate(() => history.back());
      await page.waitForFunction(() => document.querySelector('#home-title') && scrollY === 0);
      await page.evaluate(() => history.forward());
      await page.waitForFunction(() => document.querySelector('.marketplace-search .product-link') && Math.abs(scrollY - 300) < 2);
      assert.equal(page.url(), results);
      const beforeFocus = await page.evaluate(() => scrollY);
      await page.focus('.dock-track a:first-child');
      assert.equal(await page.evaluate(() => scrollY), beforeFocus, 'Dock keyboard focus should not move the list');
      await page.keyboard.press('Enter');
      await page.waitForSelector('#home-title');
      await page.focus('.dock-track a:nth-child(2)');
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.querySelector('.marketplace-search .product-link') && Math.abs(scrollY - 300) < 2);
      assert.equal(page.url(), results);
      process.stdout.write('PASS rapid dock reversals, history Back/Forward and keyboard restore filtered results\n');

      await page.click('.bottom-nav a:first-child');
      await page.waitForSelector('#home-title');
      await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
      assert.equal(await page.$eval('.dock-track', n => getComputedStyle(n, '::before').transitionDuration), '0s');
      await page.click('.header-search input');
      await page.waitForFunction(() => document.activeElement.matches('.marketplace-search input'));
      await page.click('button[aria-label^="Open filters"]');
      await page.waitForSelector('dialog[open] #sort');
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => document.activeElement.getAttribute('aria-label')?.startsWith('Open filters'));
      process.stdout.write('PASS reduced motion, search focus and filter focus return\n');
    }
    if (name !== 'Before') {
      await page.setViewport({ width: 1280, height: 900 });
      await open('/search?q=candle&sort=newest', '.product-link');
      await page.click('.product-link');
      await page.waitForSelector('footer.detail-contact');
      await page.focus('.header-search input');
      await page.keyboard.press('ArrowDown');
      await page.waitForFunction(() => document.activeElement.matches('.search-history'));
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => document.activeElement.matches('.header-search input') && !document.querySelector('.search-history').offsetWidth);
      await page.keyboard.press('ArrowDown');
      await page.waitForFunction(() => document.activeElement.matches('.search-history'));
      await page.keyboard.press('Enter');
      await page.waitForSelector('.marketplace-search .product-link');
      assert(page.url().endsWith('#/search?q=candle&sort=newest'));
      process.stdout.write('PASS keyboard search history, Escape and filtered resume\n');

      const client = await page.createCDPSession();
      for (const width of [320, 360, 375, 390, 393, 412, 430, 767, 768, 1023, 1024, 1280, 1440, 1536, 1920]) {
        await page.setViewport({ width, height: 844, isMobile: width < 768, hasTouch: width < 768 });
        await client.send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom: 34 } });
        for (const [path, ready, bar] of [
          ...(variant === 'marketplace' ? [
            ['/', '.home-row .product-link', '.bottom-nav'],
            ['/category/desserts', '.category-banner h1', '.bottom-nav'],
          ] : []),
          ['/search?q=candle&sort=newest', '.product-link', '.bottom-nav'],
          ['/p/aura-candles-vanilla-soy-candle', 'footer.detail-contact', 'footer.detail-contact'],
          ['/b/aura-candles', 'footer.detail-contact', 'footer.detail-contact'],
        ]) {
          await open(path, ready);
          for (const scale of [100,150,200]) {
            const check = await page.evaluate(async (selector, scale) => {
              document.documentElement.style.fontSize = scale + '%';
              await document.fonts.ready;
              if (document.documentElement.scrollWidth > innerWidth + 1) {
                const outside = [...document.querySelectorAll('main *')].find(node =>
                  node.getBoundingClientRect().right > innerWidth + 1 && !node.closest('.discovery-scroll,.collection-rail,.gallery-track'));
                return 'viewport overflow ' + outside?.className;
              }
              const el = document.querySelector(selector);
              if (!el) return innerWidth >= 1024 ? 'ok' : 'missing';
              const targets = [...el.querySelectorAll('a,button')];
              if (targets.some(t => t.offsetWidth < 44 || t.offsetHeight < 44 || t.scrollWidth > t.clientWidth + 1)) return 'clipped control';
              if (innerWidth >= 1024) return 'ok';
              scrollTo(0,document.documentElement.scrollHeight);
              await new Promise(requestAnimationFrame);
              const rect = el.getBoundingClientRect();
              if (Math.abs(innerHeight - rect.bottom) > 1 || rect.left < -1 || rect.right > innerWidth + 1) return 'bar position';
              if (targets.some(t => t.getBoundingClientRect().bottom > innerHeight - 34 + 1)) return 'inset';
              const end = document.querySelector(selector === '.bottom-nav' ? '.shell-content' : '.detail-end');
              if (end && end.getBoundingClientRect().bottom > rect.top + 1) return 'content hidden';
              return 'ok';
            }, bar, scale);
            assert.equal(check, 'ok', path + ' ' + width + 'px ' + scale + '% ' + check);
          }
        }
        process.stdout.write('PASS safe area, text and controls ' + width + 'px\n');
      }
      await client.detach();
    }
    assert.deepEqual(errors, []);
  } finally {
    process.stdout.write('Preview diagnostics ' + JSON.stringify(errors.slice(0, 6)) + '\n');
  }
} finally {
  await browser.close();
}
