import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const [toolsDirectory, baseDirectory, headDirectory] = process.argv.slice(2);
if (!toolsDirectory || !baseDirectory || !headDirectory) {
  throw new Error('Provide the audit-tool, base checkout and head checkout directories.');
}

async function buildFixture(root, outDir, production = false) {
  const requireFromCheckout = createRequire(resolve(root, 'package.json'));
  const { build } = await import(pathToFileURL(requireFromCheckout.resolve('vite')));
  return build({
    root: resolve(root),
    envDir: false,
    logLevel: 'error',
    define: {
      ...(!production && {
        'import.meta.env.PROD': 'false',
        'import.meta.env.VITE_DATA_SOURCE': '"mock"',
        'import.meta.env.VITE_SENTRY_DSN': '""',
      }),
    },
    build: { outDir, write: !production },
  });
}

const requireFromHead = createRequire(resolve(headDirectory, 'package.json'));
const postcss = requireFromHead('postcss');
async function reportDesktopCss(outDir) {
  Object.assign(process.env, {
    VITE_DATA_SOURCE: 'supabase',
    VITE_SUPABASE_URL: 'https://supabase.example.invalid',
    VITE_SUPABASE_ANON_KEY: 'size-measurement-placeholder',
    VITE_SITE_URL: 'https://tibu.example.invalid',
    VITE_SENTRY_DSN: 'size-measurement-placeholder',
  });
  const { output } = await buildFixture(headDirectory, outDir, true);
  const original = output.filter((item) => item.fileName.endsWith('.css'));
  let common = 0;
  let desktop = '';
  let found = 0;
  for (const asset of original) {
    const css = postcss.parse(asset.source.toString());
    css.walkAtRules('media', (rule) => {
      if (!rule.params.includes('64rem')) return;
      const node = rule.nodes.find((child) =>
        child.type === 'rule' && child.selector === ':root' &&
        child.nodes.some((decl) => decl.prop === '--shell-top' && decl.value.includes('--spacing-desktop-header')));
      if (!node) return;
      const specific = rule.clone({ nodes: [] });
      const selectors = new Set([':root','.app-shell','.shell-body','.shell-header','.shell-toolbar','.header-search']);
      for (const child of [...rule.nodes]) {
        const selected = child.type === 'rule' && selectors.has(child.selector);
        if (!selected) continue;
        specific.append(child.clone());
        child.remove();
        found += 1;
      }
      desktop += specific.toString();
      if (rule.nodes.length === 0) rule.remove();
    });
    common += gzipSync(css.toString()).length;
  }
  if (found !== 6) throw Error('Expected six desktop shell rules, found '+found);
  const emitted = original.reduce((sum, asset) => sum + gzipSync(asset.source).length, 0);
  console.log('Desktop CSS gzip '+JSON.stringify({emitted, common, desktop:gzipSync(desktop).length, removed:emitted-common, raw:Buffer.byteLength(desktop)}));
}

const scratch = await mkdtemp(join(tmpdir(), 'tibu-css-size-'));
try {
  await reportDesktopCss(scratch);
} finally {
  await rm(scratch, { recursive: true, force: true });
}
