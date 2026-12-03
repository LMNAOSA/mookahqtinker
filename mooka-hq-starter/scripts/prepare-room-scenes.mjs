// Build-time asset prep for the Workshop, HQ and Shed close-up rooms on /compound.
//   node scripts/prepare-room-scenes.mjs
// Reads the close-up plates in media-originals/rooms/ (3584 px JPEG masters, kept out of public/)
// and writes two widths of each for srcset. Only one width loads, and only when that room is
// opened. Outputs are committed, so Vercel builds never run this.
import sharp from 'sharp';
import {mkdir, stat} from 'node:fs/promises';
import {join} from 'node:path';

const root = process.cwd();
const src = join(root, 'media-originals', 'rooms');
const out = join(root, 'public', 'compound', 'rooms');
const BUDGET = 2 * 1024 * 1024; // per scene, both widths together

// One shared grade so every room reads as the same afternoon as the yard.
// Each room's colour statistics in CIE Lab (mean and spread of a*, b*) are moved STRENGTH of the
// way onto the yard master's, so the magenta/orange casts go and the rooms take the yard's pale,
// hazy peach. Lightness keeps most of the room's own contrast and is lifted half that far toward
// the yard's brighter haze. Originals in media-originals are never touched.
const STRENGTH = 0.5; // 2026-11-25 set: rooms and yard were generated together, so only a light pull is needed

// Ellipses [cx, cy, rx, ry] that keep their own colour (Lee's real Highland Park plate, whose red
// would otherwise go brown). They get only PROTECT_STRENGTH of the grade.
const PROTECT_STRENGTH = 0.3;
const ROOMS = {
  workshop: {
    protect: [
      [0.1823, 0.2307, 0.0614, 0.0719], // Highland Park oval
      [0.1892, 0.4633, 0.0085, 0.011], // Highland Park badge on the CB8V centre plate
      [0.3831, 0.4658, 0.0072, 0.0095], // and on the CB6V
    ],
    despill: [],
  },
  hq: {protect: [], despill: []},
  shed: {protect: [], despill: []},
};

// sRGB <-> CIE Lab (D65)
const toLin = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = c => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const LUT = new Float64Array(256).map((_, i) => toLin(i / 255));
const Xn = 0.95047, Zn = 1.08883;
const f = t => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
const fi = t => (t ** 3 > 216 / 24389 ? t ** 3 : (116 * t - 16) / (24389 / 27));

function rgbToLab(r, g, b, o, i) {
  const R = LUT[r], G = LUT[g], B = LUT[b];
  const x = f((0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / Xn);
  const y = f(0.2126729 * R + 0.7151522 * G + 0.072175 * B);
  const z = f((0.0193339 * R + 0.119192 * G + 0.9503041 * B) / Zn);
  o[i] = 116 * y - 16; o[i + 1] = 500 * (x - y); o[i + 2] = 200 * (y - z);
}
function labToRgb(L, a, b, o, i) {
  const y = (L + 16) / 116, x = y + a / 500, z = y - b / 200;
  const X = fi(x) * Xn, Y = fi(y), Z = fi(z) * Zn;
  const R = 3.2404542 * X - 1.5371385 * Y - 0.4985314 * Z;
  const G = -0.969266 * X + 1.8760108 * Y + 0.041556 * Z;
  const B = 0.0556434 * X - 0.2040259 * Y + 1.0572252 * Z;
  o[i] = Math.round(255 * Math.min(1, Math.max(0, toSrgb(Math.max(0, R)))));
  o[i + 1] = Math.round(255 * Math.min(1, Math.max(0, toSrgb(Math.max(0, G)))));
  o[i + 2] = Math.round(255 * Math.min(1, Math.max(0, toSrgb(Math.max(0, B)))));
}

async function labStats(file) {
  const {data} = await sharp(file).resize(1024).removeAlpha().raw().toBuffer({resolveWithObject: true});
  const n = data.length / 3, lab = new Float64Array(3), sum = [0, 0, 0], sq = [0, 0, 0];
  for (let p = 0; p < data.length; p += 3) {
    rgbToLab(data[p], data[p + 1], data[p + 2], lab, 0);
    for (let c = 0; c < 3; c++) { sum[c] += lab[c]; sq[c] += lab[c] * lab[c]; }
  }
  const mean = sum.map(s => s / n);
  return {mean, std: sq.map((s, c) => Math.sqrt(s / n - mean[c] ** 2))};
}

// 0..1 weight: 1 inside any rect, falling to 0 over `feather` (fraction of width) outside it.
function rectWeight(rects, u, v, feather = 0.012) {
  let w = 0;
  for (const [x0, y0, x1, y1] of rects) {
    const dx = Math.max(x0 - u, 0, u - x1), dy = Math.max(y0 - v, 0, v - y1);
    w = Math.max(w, 1 - Math.min(1, Math.hypot(dx, dy) / feather));
  }
  return w;
}

// 1 inside the ellipse, fading to 0 just outside its rim.
function ellipseWeight(ellipses, u, v) {
  let w = 0;
  for (const [cx, cy, rx, ry] of ellipses) {
    const d = Math.hypot((u - cx) / rx, (v - cy) / ry);
    w = Math.max(w, Math.min(1, Math.max(0, (1.04 - d) / 0.1)));
  }
  return w;
}

async function gradeRoom(name, yard) {
  const file = join(src, `${name}.jpg`);
  const room = await labStats(file);
  const {protect, despill} = ROOMS[name];
  const {data, info} = await sharp(file).removeAlpha().raw().toBuffer({resolveWithObject: true});
  const {width: W, height: H} = info;
  const o = Buffer.alloc(data.length), lab = new Float64Array(3);
  const [mL, ma, mb] = room.mean, [sL, sa, sb] = room.std;
  const [yL, ya, yb] = yard.mean, [ysL, ysa, ysb] = yard.std;
  const lScale = Math.sqrt(ysL / sL), lTarget = mL * (1 - STRENGTH / 2) + yL * (STRENGTH / 2);
  for (let y = 0; y < H; y++) {
    const v = y / H;
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 3, u = x / W;
      rgbToLab(data[i], data[i + 1], data[i + 2], lab, 0);
      const [L, a, b] = lab;
      const pw = protect.length ? ellipseWeight(protect, u, v) : 0;
      const k = STRENGTH * (1 - pw) + PROTECT_STRENGTH * pw;
      // Near-black (the HQ TV, deep shadow) keeps its own neutral chroma so it doesn't pick up a tint.
      const kc = k * Math.min(1, Math.max(0, (L - 6) / 16));
      let A = a * (1 - kc) + ((a - ma) * (ysa / sa) + ya) * kc;
      let B = b * (1 - kc) + ((b - mb) * (ysb / sb) + yb) * kc;
      const Lo = L * (1 - k) + ((L - mL) * lScale + lTarget) * k;
      if (despill.length && a < 0 && b < 0) {
        const dw = rectWeight(despill, u, v, 0.05) * Math.min(1, -Math.min(a, b) / 12);
        A = A * (1 - 0.75 * dw) + ya * 0.75 * dw * 0.4;
        B = B * (1 - 0.75 * dw) + yb * 0.75 * dw * 0.4;
      }
      labToRgb(Lo, A, B, o, i);
    }
  }
  console.log(`${name} Lab mean ${room.mean.map(v => v.toFixed(1)).join(' ')} -> yard ${yard.mean.map(v => v.toFixed(1)).join(' ')}`);
  return sharp(o, {raw: {width: W, height: H, channels: 3}});
}

await mkdir(out, {recursive: true});
const yard = await labStats(join(root, 'media-originals', 'compound', 'compound-master.jpg'));

let over = false;
for (const name of Object.keys(ROOMS)) {
  const graded = await (await gradeRoom(name, yard)).png().toBuffer();
  let total = 0;
  for (const [width, quality] of [[1600, 80], [2560, 80]]) {
    const file = join(out, `${name}-${width}.webp`);
    await sharp(graded).resize(width).webp({quality, effort: 6}).toFile(file);
    const {size} = await stat(file);
    total += size;
    console.log(`${name}-${width}.webp`.padEnd(24), `${(size / 1024).toFixed(0).padStart(5)} KB`);
  }
  console.log(`${name} TOTAL ${(total / 1024 / 1024).toFixed(2)} MB (budget 2.00 MB)`);
  if (total > BUDGET) over = true;
}
if (over) {
  console.error('A room scene is over budget.');
  process.exit(1);
}
