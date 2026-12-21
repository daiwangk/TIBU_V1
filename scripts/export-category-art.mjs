// node scripts/export-category-art.mjs <sheet.jpeg | sheet.webp | directory of slug.png files>
// FFmpeg crops the supplied artwork locally. Only the six WebPs belong in git.
import { execFileSync } from 'node:child_process';
import { stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { categoryFiles } from '../src/assets/categories/index.js';

const input = process.argv[2];
if (!input) throw new Error('Supply the 1536x1024 icon sheet or a folder of individual PNGs.');
const sheet = !(await stat(input)).isDirectory();
const bounds = {
  desserts: [16, 283], handmade: [285, 525], crochet: [527, 783],
  jewellery: [784, 1010], fashion: [1011, 1273], gifts: [1275, 1528],
};

function run(program, args) {
  return execFileSync(program, args, { windowsHide: true, timeout: 15000 });
}

if (sheet) {
  const size = run('ffprobe', [
    '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height',
    '-of', 'csv=p=0:s=x', input,
  ]).toString().trim();
  if (size !== '1536x1024') throw new Error('Expected the original 1536x1024 category sheet.');
}

const outputs = [];
for (const slug of Object.keys(categoryFiles)) {
  const file = slug + '.webp';
  const path = sheet ? input : join(input, slug + '.png');
  const [left, right] = bounds[slug];
  // Leave the illustration and its backing shape intact. The labels start below y=407.
  const crop = sheet ? [`crop=${right - left}:281:${left}:126:exact=1`] : [];
  const filter = [
    'format=rgba', ...crop, 'scale=192:192:force_original_aspect_ratio=decrease:flags=lanczos',
    'pad=192:192:(ow-iw)/2:(oh-ih)/2:color=0x00000000',
  ].join(',');
  let bytes;
  for (let quality = 94; quality >= 50; quality -= 2) {
    bytes = run('ffmpeg', [
      '-v', 'error', '-i', path, '-frames:v', '1', '-vf', filter,
      '-c:v', 'libwebp', '-quality', String(quality), '-f', 'image2pipe', 'pipe:1',
    ]);
    if (bytes.length <= 15000) break;
  }
  if (!bytes?.length || bytes.length > 15000) throw new Error('Could not export ' + slug);
  outputs.push([file, bytes]);
}
for (const [file, bytes] of outputs) {
  await writeFile(new URL('../src/assets/categories/' + file, import.meta.url), bytes);
  console.log(file, bytes.length, 'bytes');
}
