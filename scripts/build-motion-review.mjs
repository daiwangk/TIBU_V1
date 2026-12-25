/** Package the isolated lab for local file:// review. Never writes to dist or public. */
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { tmpdir } from 'node:os';

const root = fileURLToPath(new URL('../', import.meta.url));
const dir = resolve(process.argv[2] || resolve(tmpdir(), 'tibu-motion-review'));
const source = resolve(root, 'src/pages/dev/motion');
const pictures = {};
for (const id of ['cakes', 'crochet', 'candles', 'jewellery']) {
  const bytes = await readFile(resolve(root, 'src/services/mock/demo-media/' + id + '.jpg'));
  pictures[id] = 'data:image/jpeg;base64,' + bytes.toString('base64');
}
const { output } = await build({
  root, envDir: false, publicDir: false, mode: 'lab-review',
  plugins: [{
    name: 'local-review-images', enforce: 'pre',
    transform(code, id) {
      if (!id.replaceAll('\\', '/').endsWith('/pages/dev/motion/examples.js')) return;
      return code.replace("'/src/services/mock/demo-media/' + id + '.jpg'", '(' + JSON.stringify(pictures) + ')[id]');
    },
  }],
  build: {
    write: false, cssCodeSplit: false, assetsInlineLimit: 1000000,
    rolldownOptions: { input: resolve(source, 'entry.jsx'), output: { codeSplitting: false } },
  },
});
const chunks = output.filter(asset => asset.type === 'chunk');
const css = output.filter(asset => asset.fileName.endsWith('.css')).map(asset => asset.source).join('\n');
if (chunks.length !== 1 || !css || !chunks[0].code.includes('data:image/jpeg')) throw Error('Missing offline assets');
if (chunks[0].moduleIds.some(id => /[/\\]services[/\\](mock|supabase)[/\\]/.test(id))) throw Error('Lab pulled an adapter');
const template = await readFile(resolve(source, 'index.html'), 'utf8');
const art = await readFile(resolve(root, 'public/home-market.svg'), 'utf8');
const sheet = await readFile(resolve(source, 'upgrade/assets/collection.png'), 'base64');
const home = await readFile(resolve(source, 'upgrade/assets/home.png'),'base64');
const fallback = '<script id="tibu-hero" type="application/json">"data:image/png;base64,' + home + '"</script>' + '<script id="tibu-sheet" type="application/json">"data:image/png;base64,' + sheet + '"</script>';
const html = template.replace('<body>', () => '<body>' + fallback + art.replace('<svg ', '<svg width="0" height="0" aria-hidden="true" ')).replace('</head>', () => '<style>' + css + '</style></head>')
  .replace('<script type="module" src="./entry.jsx"></script>', () =>
    '<script type="module">' + chunks[0].code.replaceAll('</script', '<\\/script') + '</script>');
await mkdir(dir, { recursive: true });
await writeFile(resolve(dir, 'Tibu-Motion-Lab.html'), html);
process.stdout.write('Local preview ' + resolve(dir, 'Tibu-Motion-Lab.html') + '\n');
