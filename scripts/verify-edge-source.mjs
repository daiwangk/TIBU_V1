import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, relative, sep } from 'node:path';

const productionRef = 'srsffetceelvlciscfat';
const developmentRef = 'lxsnktdqjwgiymlakwem';
const [ref, commit] = process.argv.slice(2);
const functions = ['submit-complaint', 'delete-account'];
const functionsPath = 'supabase/functions';

if (![productionRef, developmentRef].includes(ref) || !/^[0-9a-f]{40}$/.test(commit || '')) {
  console.error('Usage: node scripts/verify-edge-source.mjs <project-ref> <full-git-sha>');
  process.exit(2);
}

const cli = process.env.TIBU_SUPABASE_CLI || 'supabase';
const git = (args) => execFileSync('git', args, { maxBuffer: 4 * 1024 * 1024 });
const sourceHash = (bytes) => createHash('sha256').update(bytes.toString('utf8').replace(/\r\n/g, '\n')).digest('hex');
const tempRoot = realpathSync(tmpdir());

function sourceFiles(directory, root = directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path, root);
    if (!entry.isFile()) throw new Error('Unexpected non-regular file in deployed source');
    return [relative(root, path).split(sep).join('/')];
  });
}

let mismatch = false;
for (const name of functions) {
  const scope = mkdtempSync(join(tempRoot, 'tibu-edge-source-'));
  try {
    const dirs = [`${functionsPath}/${name}/`, `${functionsPath}/_shared/`];
    const files = git(['ls-tree', '-r', '--name-only', commit, '--', ...dirs])
      .toString('utf8').trim().split(/\r?\n/).filter((path) => path && !/\.test\.[^.]+$/.test(path));
    if (!files.includes(`${functionsPath}/${name}/index.ts`)) {
      throw new Error(`Missing reviewed source for ${name} at ${commit}`);
    }
    console.log(ref);
    execFileSync(cli, ['functions', 'download', name, `--remote=${ref}`, '--use-api'], {
      cwd: scope, stdio: ['ignore', 'pipe', 'pipe'], timeout: 90_000,
    });
    const root = join(scope, functionsPath);
    const deployed = new Set(sourceFiles(root).map((path) => `${functionsPath}/${path}`));
    for (const path of files) {
      const expected = sourceHash(git(['show', `${commit}:${path}`]));
      const actual = deployed.delete(path) ? sourceHash(readFileSync(join(scope, path))) : 'missing';
      const same = actual === expected;
      console.log(`${same ? 'MATCH' : 'DIFFER'} ${name} ${path} SHA-256 deployed=${actual} main=${expected}`);
      mismatch ||= !same;
    }
    for (const path of deployed) {
      console.log(`DIFFER ${name} unexpected deployed file ${path}`);
      mismatch = true;
    }
  } finally {
    const checked = realpathSync(scope);
    if (relative(tempRoot, checked) === basename(checked) && basename(checked).startsWith('tibu-edge-source-')) {
      rmSync(checked, { recursive: true });
    }
  }
}
if (mismatch) process.exitCode = 1;
