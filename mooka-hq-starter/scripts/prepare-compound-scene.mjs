// Build-time asset prep for the /compound 2.5D stage.
//   node scripts/prepare-compound-scene.mjs
// Reads the calibrated master and depth map in media-originals/compound/ (kept out
// of public/ so the full-size sources are never served) and writes the
// two textures the single-mesh scene uses, plus the static fallback. Outputs
// are committed to Git, so Vercel builds never need to run this.
import sharp from 'sharp';
import {mkdir, readdir, stat} from 'node:fs/promises';
import {join} from 'node:path';

const src = join(process.cwd(), 'media-originals', 'compound');
const root = join(process.cwd(), 'public', 'compound');
const out = join(root, 'scene');
const BUDGET = 1.8 * 1024 * 1024;

await mkdir(out, {recursive: true});

// The photograph, full width for crisp 35mm grain on 2x screens.
await sharp(join(src, 'compound-master.jpg')).resize(2560).webp({quality: 80, effort: 6})
  .toFile(join(out, 'compound-master-2560.webp'));

// Depth map: heavily smoothed so displacement is low-frequency and thin
// structures (windmill, tank, rooflines) move rigidly instead of warping.
await sharp(join(src, 'compound-depth.jpg')).resize(1280).greyscale().blur(10).webp({quality: 82})
  .toFile(join(out, 'compound-depth-1280.webp'));

// Overlays baked by scripts/bake-yard-overlays.py: the windmill wheel layer (tiny, kept lossless so
// its alpha edges stay clean) and the night glow layer (sign letters, M backlight, sky mask: one per channel).
await sharp(join(src, 'compound-mill.png')).png({compressionLevel: 9}).toFile(join(out, 'compound-mill.png'));
await sharp(join(src, 'compound-glow.png')).webp({lossless: true, effort: 6})
  .toFile(join(out, 'compound-glow-2752.webp'));

// Static fallback (no WebGL2): the master itself.
await sharp(join(src, 'compound-master.jpg')).resize(1920).webp({quality: 74}).toFile(join(root, 'compound-master-1920.webp'));

let total = 0;
for (const f of (await readdir(out)).sort()) {
  const {size} = await stat(join(out, f));
  total += size;
  console.log(`${f.padEnd(30)} ${(size / 1024).toFixed(0).padStart(5)} KB`);
}
console.log(`TOTAL ${(total / 1024 / 1024).toFixed(2)} MB (budget 1.80 MB)`);
if (total > BUDGET) {
  console.error('Scene weight is over budget.');
  process.exit(1);
}
