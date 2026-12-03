// Christmas on the compound (Lee, 2026-11-30): a tree on the HQ porch, warm-white lights on the rooflines,
// the dugout rail and the OPAL sign, and gold tinsel in three places. A seasonal layer: it is not baked into
// the plates, it switches on by itself from 1 December to 6 January on Andamooka's clock, and there is no
// control for it on screen. #C83E2B stays the Acquire This Stone colour, so nothing here is red: warm white,
// gold and the tree's own green.
//
// Review only (not shown to visitors): ?xmas=on forces it on, ?xmas=off forces it off.

import {useEffect, useState} from 'react';

/** Everything below is in master pixels (2752 x 1536, media-originals/compound/compound-master.jpg). */
export const MASTER = {w: 2752, h: 1536};

export const TREE_SRC = '/compound/xmas/tree.webp';

/** The season, on Andamooka's calendar: 1 December to 6 January. */
export function inFestiveSeason(now: Date) {
  const parts = new Intl.DateTimeFormat('en-AU', {timeZone: 'Australia/Adelaide', month: 'numeric', day: 'numeric'}).formatToParts(now);
  const month = Number(parts.find(p => p.type === 'month')?.value ?? 0);
  const day = Number(parts.find(p => p.type === 'day')?.value ?? 0);
  return month === 12 || (month === 1 && day <= 6);
}

export function festiveNow(): boolean {
  const forced = new URLSearchParams(window.location.search).get('xmas');
  if (forced === 'on') return true;
  if (forced === 'off') return false;
  return inFestiveSeason(new Date());
}

/** True while the festive layer should show. Starts false so the server render and the first paint match. */
export function useFestive() {
  const [on, setOn] = useState(false);
  useEffect(() => { setOn(festiveNow()); }, []);
  return on;
}

/** The tree stands on the HQ porch deck, front right, beside the speakers. x, y = base of the pot; h = its height. */
export const yardTree = {x: 1778, y: 904, h: 196, depth: 0.3};

export type Strand = {
  /** Corner points of the run (the bulbs follow it, with `sag` px of droop between corners). */
  pts: readonly (readonly [number, number])[];
  depth: number;
  /** Bulb spacing along the run. */
  every: number;
  sag?: number;
};

/** Warm-white fairy lights, hung along the edge they follow. */
export const strands: readonly Strand[] = [
  // Workshop: the long right-hand fascia and the lower left roof
  {pts: [[452, 426], [878, 614]], depth: 0.54, every: 30},
  {pts: [[112, 466], [436, 420]], depth: 0.66, every: 30},
  // HQ: the corrugated eave, post to post
  {pts: [[920, 610], [1700, 613], [1888, 616]], depth: 0.43, every: 30, sag: 5},
  // Shed: the two slopes of the front gable
  {pts: [[1968, 660], [2308, 494]], depth: 0.16, every: 30},
  {pts: [[2316, 490], [2698, 566]], depth: 0.16, every: 30},
  // The dugout: down the timber rail to the stairs, and along the top of the OPAL sign
  {pts: [[210, 1186], [525, 1154], [1000, 1420]], depth: 0.88, every: 34, sag: 4},
  {pts: [[124, 1032], [360, 1002]], depth: 0.87, every: 30},
];

export type Tinsel = {
  kind: 'wrap' | 'swag';
  /** wrap: a post, top to bottom, at the post's centre line. swag: from (x0, y0) to (x1, y1), drooping. */
  from: readonly [number, number];
  to: readonly [number, number];
  depth: number;
  /** wrap: half the post's width in px (the tinsel winds just proud of it). swag: droop in px. */
  amount: number;
  /** wrap: px of post per full turn. */
  pitch?: number;
};

/** Gold tinsel: wound round the two porch posts, and swagged on the noticeboard frame and the boxing-bag stand. */
export const tinsels: readonly Tinsel[] = [
  {kind: 'wrap', from: [939, 618], to: [939, 852], depth: 0.41, amount: 9.5, pitch: 28},
  {kind: 'wrap', from: [1702, 620], to: [1702, 904], depth: 0.33, amount: 10, pitch: 28},
  {kind: 'swag', from: [1836, 691], to: [1978, 688], depth: 0.58, amount: 15},
  {kind: 'swag', from: [2548, 713], to: [2628, 724], depth: 0.31, amount: 11},
];

/**
 * A garland wound round a post, seen from the front: a helix of radius r round the centre line cx, falling
 * `pitch` px per turn. Only the front of each turn is in view (the post hides the back), so it comes out as
 * a run of separate bands that cross the face of the post and tuck round its edges. Each band dips in the
 * middle by `tilt` x r, which is what makes it read as going round rather than lying flat.
 * `clip` cuts each band where it reaches the post's edge, so it ends as if turning behind instead of in a
 * rounded tip. Returns the bands as point lists with a 0..1 shade per point (1 where the band faces the viewer).
 */
export function helixBands(cx: number, y0: number, y1: number, r: number, pitch: number, tilt: number | ((y: number) => number), step = 0.08, clip = r) {
  const bands: {x: number; y: number; shade: number}[][] = [];
  const turns = (y1 - y0) / pitch;
  let cur: {x: number; y: number; shade: number}[] | null = null;
  for (let th = -Math.PI / 2; th <= turns * Math.PI * 2 + Math.PI / 2; th += step) {
    const c = Math.cos(th);
    const yc = y0 + (th / (Math.PI * 2)) * pitch;
    if (yc > y1) break;
    // Behind the post, or past its edge where the garland turns out of sight: a band ends there.
    if (c < 0 || Math.abs(r * Math.sin(th)) > clip) { cur = null; continue; }
    if (!cur) { cur = []; bands.push(cur); }
    const k = typeof tilt === 'function' ? tilt(yc) : tilt;
    cur.push({x: cx + r * Math.sin(th), y: yc + k * r * c, shade: Math.max(0, c)});
  }
  return bands.filter(b => b.length > 2);
}

/** Bulbs on the tree, in the tree sprite's own space (0..1 across, 0..1 down). Deterministic, so every visit matches. */
export const treeBulbs: readonly {x: number; y: number}[] = (() => {
  const out: {x: number; y: number}[] = [];
  const N = 34;
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const y = 0.17 + t * 0.62;
    // The cone is about 0.06 wide at the top of the needles and 0.46 either side at the bottom.
    const half = 0.05 + 0.4 * ((y - 0.15) / 0.66);
    const turn = Math.sin(i * 2.399) * 0.78;
    out.push({x: 0.5 + turn * half, y});
  }
  return out;
})();
/** The wire star on top of the tree. */
export const treeStar = {x: 0.5, y: 0.035};
