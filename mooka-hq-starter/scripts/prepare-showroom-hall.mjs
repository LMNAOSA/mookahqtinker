// Builds the Opal Showroom hall plates for the top of /stones.
//
// Sources (media-originals/showroom/), all from the early Heritage Obsidian
// showroom Lee approved on 2026-11-20:
//   hall-landscape-3840.webp  the approved 3840 rendition of the 5504 x 3072 master
//                             (SHA256 f723789f...dc42, as checked by prepare-showroom-assets.mjs)
//   hall-portrait.jpg         the approved 3072 x 5504 portrait (lit M already in it)
//   m-sign-panel.jpg          inside of the glowing frame on the approved lit-M sign study
//
// The landscape master has a blank timber panel behind the glass case, so the lit
// M from the sign study is set into it here, feathered so the panel's own frame
// and grain carry on around it. Run: node scripts/prepare-showroom-hall.mjs
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import sharp from 'sharp';

const src = join(process.cwd(), 'media-originals', 'showroom');
const out = join(process.cwd(), 'public', 'stones', 'hall');
await mkdir(out, {recursive: true});

// Inside of the timber panel's glowing frame on the 3840 master, measured from the frame lines.
const PANEL = {left: 1553, top: 680, width: 734, height: 430};
// Only the middle of the panel (around the M) is replaced; the edges stay the master's own.
const REGION = {x: 0.2, y: 0.03, w: 0.6, h: 0.94};

const panel = await sharp(join(src, 'm-sign-panel.jpg')).resize(PANEL.width, PANEL.height, {fit: 'fill', kernel: 'lanczos3'}).toBuffer();
const rx = Math.round(PANEL.width * REGION.x), ry = Math.round(PANEL.height * REGION.y);
const rw = Math.round(PANEL.width * REGION.w), rh = Math.round(PANEL.height * REGION.h);
const raw = await sharp(panel).extract({left: rx, top: ry, width: rw, height: rh}).ensureAlpha().raw().toBuffer();
for (let y = 0; y < rh; y++) {
  for (let x = 0; x < rw; x++) {
    const q = Math.min(x / (rw * 0.12), (rw - 1 - x) / (rw * 0.12), y / (rh * 0.06), (rh - 1 - y) / (rh * 0.06), 1);
    const a = Math.max(0, Math.min(1, q));
    raw[(y * rw + x) * 4 + 3] = Math.round(255 * a * a * (3 - 2 * a));
  }
}
const patch = await sharp(raw, {raw: {width: rw, height: rh, channels: 4}}).png().toBuffer();
const landscape = await sharp(join(src, 'hall-landscape-3840.webp'))
  .composite([{input: patch, left: PANEL.left + rx, top: PANEL.top + ry}])
  .toBuffer();

const plates = [
  {name: 'hall-1600.webp', input: landscape, width: 1600, quality: 80},
  {name: 'hall-2560.webp', input: landscape, width: 2560, quality: 78},
  {name: 'hall-portrait-900.webp', input: join(src, 'hall-portrait.jpg'), width: 900, quality: 80},
  {name: 'hall-portrait-1440.webp', input: join(src, 'hall-portrait.jpg'), width: 1440, quality: 78},
];
for (const p of plates) {
  const info = await sharp(p.input).resize({width: p.width, kernel: 'lanczos3'}).webp({quality: p.quality, effort: 6}).toFile(join(out, p.name));
  console.log(`${p.name} ${info.width}x${info.height} ${(info.size / 1024).toFixed(0)} KB`);
}
