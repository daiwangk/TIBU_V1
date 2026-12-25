import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';

// Ratchet this down when a PR reduces the production initial JS.
const checkout = resolve(process.argv[2] ?? '.');
const measureOnly = process.argv[3] === '--measure-only';
const maxInitialBytes = 220_956;

// Exercise the production adapter with deterministic placeholders. This build
// writes to a temporary directory and is never served or deployed.
Object.assign(process.env, {
  VITE_DATA_SOURCE: 'supabase',
  VITE_SUPABASE_URL: 'https://supabase.example.invalid',
  VITE_SUPABASE_ANON_KEY: 'size-measurement-placeholder',
  VITE_SITE_URL: 'https://tibu.example.invalid',
  VITE_SENTRY_DSN: 'size-measurement-placeholder',
});

const mockModule = /(?:^|[/\\])src[/\\]services[/\\]mock[/\\]/;
const mockArtifact = /(?:^|[/\\])(?:demo-media|mock(?:-fixtures)?|fixtures)(?:[/\\.-]|$)/i;
const serverCredential = /service_role|sb_secret_|SUPABASE_SERVICE_ROLE_KEY/i;

async function buildAndCheckProduction() {
  const outDir = await mkdtemp(join(tmpdir(), 'tibu-production-'));
  try {
    const result = await build({
      root: checkout,
      envDir: false,
      build: { manifest: true, outDir, emptyOutDir: true, reportCompressedSize: false },
    });

    for (const asset of result.output) {
      const sources = asset.type === 'chunk' ? asset.moduleIds : asset.originalFileNames;
      if (sources.some(source => source.replaceAll('\\', '/').includes('/pages/dev/motion/'))) {
        throw new Error('Development Motion Lab source in ' + asset.fileName);
      }
      const mockSource = sources.find((source) => mockModule.test(source));
      if (mockSource) throw new Error('Production bundle contains ' + mockSource + ' in ' + asset.fileName);
    }

    // Vite copies public/ outside its module graph. Check the deployable files too.
    const fingerprints = [];
    let scannedFiles = 0;
    let staticCssBytes = 0;
    const emittedNames = new Set(result.output.map(asset => asset.fileName));
    for (const entry of await readdir(outDir, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const path = join(entry.parentPath, entry.name);
      const file = relative(outDir, path);
      const body = await readFile(path);
      fingerprints.push(file.replaceAll('\\', '/') + ' ' + createHash('sha256').update(body).digest('hex'));
      scannedFiles++;
      if (file.endsWith('.css') && !emittedNames.has(file.replaceAll('\\', '/'))) {
        staticCssBytes += gzipSync(body).length;
      }
      if (mockArtifact.test(file) || body.includes('/demo-media/')) {
        throw new Error('Production build contains mock media or fixture references in ' + file);
      }
      const isTextAsset = /\.(?:js|mjs|css|html|json|svg|txt)$/i.test(file);
      const contents = isTextAsset ? body.toString('utf8') : '';
      if (file.includes('pages/dev/motion/') || /lab-mast|lab-stage|Motion Lab · Tibu/.test(contents)) {
        throw new Error('Motion Lab content in production asset ' + file);
      }
      if (/\.map$/i.test(file) || /sourceMappingURL\s*=/.test(contents)) {
        throw new Error('Production build contains a source map in ' + file);
      }
      if (serverCredential.test(contents || body.toString('latin1'))) {
        throw new Error('Production build contains a server credential marker in ' + file);
      }
    }

    console.log('Production build has no mock modules, fixture files or demo media references.');
    // The measurement-only Vite manifest can vary in key order. Compare actual app files independently.
    const shipped = fingerprints.filter(row => !row.startsWith('.vite/manifest.json ')).sort();
    const digest = rows => createHash('sha256').update(rows.join('\n')).digest('hex');
    console.log('Production payload SHA256:', digest(shipped), shipped.length, 'files');
    console.log('Production CSS SHA256:', digest(shipped.filter(row => row.includes('.css '))));
    if (measureOnly) {
      fingerprints.sort();
      for (let i = 0; i < fingerprints.length; i += 30) {
        console.log('Production inventory:', JSON.stringify(fingerprints.slice(i, i + 30)));
      }
    }
    console.log(`Scanned ${scannedFiles} production files, including lazy chunks. No server credential markers or source maps.`);
    return { output: result.output, staticCssBytes };
  } finally {
    await rm(outDir, { recursive: true, force: true });
  }
}

const { output, staticCssBytes } = await buildAndCheckProduction();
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
const html = Buffer.from(assets.get('index.html').source);
const geometry = html.toString('utf8').match(/<style data-home-geometry>([\s\S]*?)<\/style>/)?.[1];
let cssBytes = staticCssBytes + (geometry ? gzipSync(geometry).length : 0);
console.log(`HTML: ${html.length} raw bytes, ${gzipSync(html).length} gzip bytes.`);
let imageBytes = 0;
let servicesBytes = 0;

for (const asset of output) {
  if (asset.type === 'chunk') {
    const size = gzipSync(asset.code).length;
    if (initialFiles.has(asset.fileName)) initialBytes += size;
    else lazyBytes += size;
    if (asset.moduleIds.some((id) => /[/\\]src[/\\]services[/\\]index\.js$/.test(id))) servicesBytes = size;
  } else if (asset.fileName.endsWith('.css')) {
    cssBytes += gzipSync(asset.source).length;
  } else if (/\.(?:webp|png|jpe?g|svg|avif)$/i.test(asset.fileName)) {
    imageBytes += Buffer.byteLength(asset.source);
  }
}

if (servicesBytes === 0) throw new Error('Bundle size check did not find the services module.');

const delta = initialBytes - maxInitialBytes;
console.log(`Initial JS: ${initialBytes} gzip bytes across ${initialFiles.size} chunks (ceiling: ${maxInitialBytes}).`);
console.log(`Other JS: ${lazyBytes} gzip bytes. Emitted CSS: ${cssBytes} gzip bytes.`);
console.log(`Emitted images: ${imageBytes} bytes, excluding static public assets.`);
console.log(`Services JS: ${servicesBytes} gzip bytes.`);
if (delta > 0 && !measureOnly) {
  console.error(`Initial JS exceeds the ceiling by ${delta} gzip bytes.`);
  process.exitCode = 1;
} else if (delta < 0) {
  console.log(`Lower the ceiling to ${initialBytes} gzip bytes in this PR.`);
}
