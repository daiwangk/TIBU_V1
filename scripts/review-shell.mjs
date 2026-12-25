/** Build a self-contained review of the real shell, using only local mock data. */
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { build } from 'vite';

const [tools, directory, variant] = process.argv.slice(2);
const name = variant === 'base' ? 'Before' : 'F2';
await mkdir(directory, { recursive: true });
const file = resolve(directory, 'Tibu-' + name + '.html');
const fixtures = {
  name: 'shell-offline-review',
  enforce: 'pre',
  transform(code, id) {
    const path = id.replaceAll('\\', '/');
    if (path.endsWith('/src/App.jsx')) return code.replaceAll('BrowserRouter', 'HashRouter');
    if (path.endsWith('/src/pages/home/HomeHero.jsx')) return code.replace('/home-market.svg#market', '#market');
    if (path.endsWith('/src/services/mock/fixtures.js')) return code + `
      const examples = [
        [cakesPhoto, 'Strawberry cream cake', 1250],
        [crochetPhoto, 'Crochet flower bouquet', 850],
        [jewelleryPhoto, 'Pearl drop earrings', 640],
        [candlesPhoto, 'Vanilla soy candle', 350]
      ];
      products.forEach((p, i) => {
        const photo = p.categorySlug === 'candles' ? 3 : p.categorySlug === 'crochet' ? 1
          : p.categorySlug === 'jewellery' ? 2 : p.categorySlug === 'desserts' ? 0 : i % 4;
        const [url, title, price] = examples[photo];
        p.imageUrl = url;
        p.images = [{ id: p.id, url, position: 0 }];
        if (i < 8) {
          const [cover, label, value] = examples[i % 4];
          p.name = label;
          p.price = value;
          p.imageUrl = cover;
          p.images = [{ id: p.id, url: cover, position: 0 }];
        } else if (!p.name) {
          p.name = title;
          p.price = price;
        }
      });
      businesses.forEach((b, i) => { b.logoUrl ??= examples[i % 4][0]; });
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
const sprite = (await readFile('public/home-market.svg', 'utf8')).replace('<svg ', '<svg width="0" height="0" aria-hidden="true" ');
await writeFile(file, `<!doctype html><html lang="en-IN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' data:; img-src data: blob:; font-src data:; connect-src 'none'; form-action 'none'">
<title>Tibu · ${name}</title><style>${css}</style></head><body>${sprite}<div id="root"></div>
<script type="module">${js.replaceAll('</script', '<\\/script')}</script></body></html>`);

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
    for (const width of [390, 1280]) {
      await page.setViewport({ width, height: width === 390 ? 844 : 900, isMobile: width < 768, hasTouch: width < 768 });
      await open('/', '.home-row .product-link');
      await shot('home-' + width);
      await open('/search?tab=products', '.product-link');
      await shot('search-' + width);
      if (name === 'F2') {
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
    }
    assert.deepEqual(errors, []);
  } finally {
    process.stdout.write('Preview diagnostics ' + JSON.stringify(errors.slice(0, 6)) + '\n');
  }
} finally {
  await browser.close();
}
