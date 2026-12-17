// node scripts/export-category-art.mjs <sheet.webp | directory of slug.png files>
// Uses an installed Chrome or Edge. Set CHROME_PATH if it is not on PATH.
// The artwork is processed locally. Only the six WebP files belong in git.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { categoryFiles } from '../src/assets/categories/index.js';

const input = process.argv[2];
if (!input) throw new Error('Supply the 1536×1024 icon sheet or a folder of individual PNGs.');
const sheet = !(await stat(input)).isDirectory();
// Horizontal bounds of each illustration, excluding its neighbours. Labels start below y=409.
const bounds = {
  desserts: [16, 283], handmade: [285, 525], crochet: [527, 783],
  jewellery: [784, 1010], fashion: [1011, 1273], gifts: [1275, 1528],
};
const browser = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/chromium',
].find(path => existsSync(path)) || 'google-chrome';

const scratch = await mkdtemp(join(tmpdir(), 'tibu-icons-'));
try {
  const outputs = [];
  for (const [slug, file] of Object.entries(categoryFiles)) {
    const path = sheet ? input : join(input, slug + '.png');
    if (!sheet && !existsSync(path)) continue;
    const bytes = await readFile(path);
    const [left, right] = bounds[slug];
    const html = join(scratch, 'export.html');
    await writeFile(html, `<!doctype html><body>
      <img src="data:image/${sheet ? 'webp' : 'png'};base64,${bytes.toString('base64')}">
      <script>
        window.onload = () => {
          const img = document.images[0];
          const sheet = ${sheet};
          if (!img.naturalWidth || (sheet && (img.naturalWidth !== 1536 || img.naturalHeight !== 1024))) return;
          const [x,y,w,h] = sheet ? [${left},126,${right - left},281] : [0,0,img.naturalWidth,img.naturalHeight];
          const canvas = document.createElement('canvas');
          canvas.width = canvas.height = 192;
          const ctx = canvas.getContext('2d');
          ctx.imageSmoothingQuality = 'high';
          const scale = 192 / Math.max(w,h);
          ctx.drawImage(img,x,y,w,h,(192-w*scale)/2,(192-h*scale)/2,w*scale,h*scale);
          for (let quality = 94; quality >= 50; quality -= 2) {
            const url = canvas.toDataURL('image/webp',quality/100);
            if (atob(url.split(',')[1]).length <= 15000) {
              document.body.textContent = url;
              break;
            }
          }
        };
      </script>`);
    const dom = execFileSync(browser, [
      '--headless', '--disable-background-networking', '--user-data-dir=' + join(scratch, 'profile'),
      '--dump-dom', pathToFileURL(html).href,
    ], { encoding: 'utf8', windowsHide: true, timeout: 30000, maxBuffer: 8 * 1024 * 1024 });
    const data = dom.match(/<body>data:image\/webp;base64,([A-Za-z0-9+/=]+)<\/body>/)?.[1];
    if (!data) throw new Error('Check source dimensions and WebP size for ' + file);
    outputs.push([file, Buffer.from(data, 'base64')]);
  }
  if (!outputs.length) throw new Error('No category PNGs found. Name each PNG with its category slug.');
  for (const [file, bytes] of outputs) {
    await writeFile(new URL('../src/assets/categories/' + file, import.meta.url), bytes);
    console.log(file, bytes.length, 'bytes');
  }
} finally {
  await rm(scratch, { recursive: true, force: true });
}
