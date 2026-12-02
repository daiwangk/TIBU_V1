import { gzipSync } from 'node:zlib';
import { build } from 'vite';

// Ratchet this down when a PR reduces the initial JS. G3+G4 saved 14 bytes on main.
const maxInitialBytes = 235_018;

// Exercise the production adapter with deterministic placeholders. This build
// is measured in memory and is never served or deployed.
Object.assign(process.env, {
  VITE_DATA_SOURCE: 'supabase',
  VITE_SUPABASE_URL: 'https://supabase.example.invalid',
  VITE_SUPABASE_ANON_KEY: 'size-measurement-placeholder',
  VITE_SITE_URL: 'https://tibu.example.invalid',
  VITE_SENTRY_DSN: 'size-measurement-placeholder',
});

const { output } = await build({
  envDir: false,
  build: { manifest: true, write: false },
});
const assets = new Map(output.map((item) => [item.fileName, item]));
const manifest = JSON.parse(assets.get('.vite/manifest.json').source);
const initial = new Set();

function visit(key) {
  if (initial.has(key)) return;
  initial.add(key);
  for (const dependency of manifest[key].imports ?? []) visit(dependency);
}

for (const [key, chunk] of Object.entries(manifest)) {
  if (chunk.isEntry) visit(key);
}

if (initial.size === 0) throw new Error('Bundle size check did not find an app entry.');

const initialFiles = new Set([...initial].map((key) => manifest[key].file));
let initialBytes = 0;
let lazyBytes = 0;
let cssBytes = 0;

for (const asset of output) {
  if (asset.type === 'chunk') {
    const size = gzipSync(asset.code).length;
    if (initialFiles.has(asset.fileName)) initialBytes += size;
    else lazyBytes += size;
  } else if (asset.fileName.endsWith('.css')) {
    cssBytes += gzipSync(asset.source).length;
  }
}

const delta = initialBytes - maxInitialBytes;
console.log(`Initial JS: ${initialBytes} gzip bytes across ${initialFiles.size} chunks (ceiling: ${maxInitialBytes}).`);
console.log(`Other JS: ${lazyBytes} gzip bytes. Emitted CSS: ${cssBytes} gzip bytes.`);
if (delta > 0) {
  console.error(`Initial JS exceeds the ceiling by ${delta} gzip bytes.`);
  process.exitCode = 1;
} else if (delta < 0) {
  console.log(`Lower the ceiling to ${initialBytes} gzip bytes in this PR.`);
}
