'use client';

// The Christmas layer (see lib/festive.ts): a potted tree, fairy lights and gold tinsel, drawn over the
// yard photograph and kept locked to it through pan, parallax and the room dolly (same projection as the
// pins and the emus). Loaded only while it is the season, so the rest of the year it costs nothing.

import {useEffect, useRef} from 'react';
import {MASTER, TREE_SRC, helixBands, strands, tinsels, treeBulbs, treeStar, yardTree} from '../../lib/festive';
import type {Strand, Tinsel} from '../../lib/festive';
import {project} from './compound-view';
import type {SceneInput} from './compound-view';
import './festive.css';

type Stage = React.RefObject<HTMLDivElement | null>;
type Input = React.RefObject<SceneInput>;

type Pt = {x: number; y: number};

/** Points spaced `every` px along a run of corners, drooping by `sag` between them. */
function along(s: Strand): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < s.pts.length - 1; i++) {
    const [x0, y0] = s.pts[i], [x1, y1] = s.pts[i + 1];
    const len = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.max(1, Math.round(len / s.every));
    for (let k = i === 0 ? 0 : 1; k <= n; k++) {
      const t = k / n;
      out.push({x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t + (s.sag ?? 0) * Math.sin(Math.PI * t)});
    }
  }
  return out;
}

type Bulb = {x: number; y: number; depth: number; phase: number; rate: number; tone: number};
/** One short stroke of tinsel, in master px. `bucket` 0..7 picks its brightness (all strokes of a bucket draw in one path). */
type Piece = {ax: number; ay: number; bx: number; by: number; depth: number; bucket: number};
/** The garland's spine, drawn under the fringe as a darker gold rope (and once more as its shadow on the post). */
type Spine = {pts: Pt[]; depth: number};
const BUCKETS = 8;

function rnd(seed: number) {
  // A small deterministic generator, so the same bulbs twinkle in the same places every visit.
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function buildBulbs(): Bulb[] {
  const r = rnd(7);
  const out: Bulb[] = [];
  strands.forEach(s => along(s).forEach(p => out.push({x: p.x, y: p.y, depth: s.depth, phase: r() * 6.28, rate: 0.7 + r() * 1.1, tone: r()})));
  return out;
}

/**
 * Tinsel as a fuzzy garland: a darker spine with short fringe strands bristling off it in every direction,
 * brighter where the garland faces the viewer. Posts get a helix wound round them (see helixBands); the
 * noticeboard and the bag stand get a drooping swag.
 */
function buildTinsel(t: Tinsel): {pieces: Piece[]; spines: Spine[]} {
  const r = rnd(t.from[0] * 3 + t.from[1]);
  const [x0, y0] = t.from, [x1, y1] = t.to;
  let bands: {x: number; y: number; shade: number}[][];
  if (t.kind === 'wrap') {
    bands = helixBands(x0, y0, y1, t.amount * 1.12, t.pitch ?? 34, 0.32, 0.07, t.amount * 1.02);
  } else {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.round(len / 0.8);
    bands = [Array.from({length: n + 1}, (_, i) => {
      const u = i / n;
      return {x: x0 + (x1 - x0) * u, y: y0 + (y1 - y0) * u + Math.sin(Math.PI * u) * t.amount, shade: 0.75};
    })];
  }
  const fringe = t.kind === 'wrap' ? t.amount * 0.42 : 3.4; // strand length in master px
  const pieces: Piece[] = [];
  bands.forEach(band => band.forEach(p => {
    for (let k = 0; k < 3; k++) {
      const ang = r() * Math.PI * 2;
      const l0 = fringe * 0.15 * r(), l1 = fringe * (0.55 + 0.45 * r());
      const lit = (0.3 + 0.7 * p.shade) * (0.55 + 0.45 * r());
      pieces.push({
        ax: p.x + Math.cos(ang) * l0, ay: p.y + Math.sin(ang) * l0,
        bx: p.x + Math.cos(ang) * l1, by: p.y + Math.sin(ang) * l1,
        depth: t.depth, bucket: Math.min(BUCKETS - 1, Math.floor(lit * BUCKETS)),
      });
    }
  }));
  return {pieces, spines: bands.map(b => ({pts: b.map(p => ({x: p.x, y: p.y})), depth: t.depth}))};
}

export function YardFestive({input, stage, room}: {input: Input; stage: Stage; room: string | null}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const tree = useRef<HTMLImageElement>(null);
  const glCanvas = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = canvas.current, st = stage.current;
    if (!cv || !st) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const bulbs = buildBulbs();
    const garlands = tinsels.map(buildTinsel);
    const pieces = garlands.flatMap(g => g.pieces);
    const spines = garlands.flatMap(g => g.spines);
    const glints = pieces.filter((_, i) => i % 23 === 0).map((p, i) => ({p, phase: (i * 2.399) % 6.28}));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // One soft warm dot, drawn many times (additively) instead of a gradient per bulb.
    const dot = document.createElement('canvas');
    dot.width = dot.height = 64;
    const dc = dot.getContext('2d')!;
    const g = dc.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,247,226,1)');
    g.addColorStop(0.16, 'rgba(255,222,160,0.85)');
    g.addColorStop(0.45, 'rgba(255,190,110,0.22)');
    g.addColorStop(1, 'rgba(255,170,90,0)');
    dc.fillStyle = g;
    dc.fillRect(0, 0, 64, 64);

    let w = 0, h = 0, dpr = 1;
    const size = () => {
      const r = st.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = r.width; h = r.height;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      cv.style.width = `${w}px`; cv.style.height = `${h}px`;
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(st);

    let frame = 0;
    let visible = true;
    const onVis = () => { visible = document.visibilityState === 'visible'; };
    document.addEventListener('visibilitychange', onVis);
    let last = 0;

    const step = (now: number) => {
      frame = requestAnimationFrame(step);
      if (!visible || now - last < 32) return;
      last = now;
      const inp = input.current;
      const view = inp.view;
      const t = reduced ? 0 : now / 1000;
      // 0 by day, about 0.55 at dusk, 1 at night: bulbs are dull glass in daylight and glow as it darkens.
      const dark = Math.max(0, Math.min(1, inp.night));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // The photograph is drawn by the WebGL canvas, which fills its own box from the stage's top-left corner.
      // Convert the projection with that box's size, so a canvas that is a touch larger than the stage
      // (r3f can measure it mid-way through the settle animation) still carries the lights to the right spots.
      const gl = glCanvas.current ?? (glCanvas.current = st.querySelector<HTMLCanvasElement>('.compound-engine__canvas canvas'));
      const cw = gl && gl.offsetWidth > 0 ? gl.offsetWidth : w;
      const ch = gl && gl.offsetHeight > 0 ? gl.offsetHeight : h;
      const at = (x: number, y: number, depth: number) => {
        const p = project(x / MASTER.w, y / MASTER.h, view, depth);
        return {x: p.x * cw, y: p.y * ch};
      };

      // Screen px per master px here. Every size below follows it, so the lights and the tinsel stay the same
      // size against the buildings on a phone as on a desktop (sizing by the screen width shrank them to
      // specks on an iPhone). 0.57 is the scale at 1440 x 900, the size they were tuned at.
      const o = at(1000, 800, 0.4), o2 = at(1100, 800, 0.4);
      const sc = Math.max(0.2, (o2.x - o.x) / 100);
      const unit = sc / 0.57;

      // ---- Tree ----
      const img = tree.current;
      const base = at(yardTree.x, yardTree.y, yardTree.depth);
      const top = at(yardTree.x, yardTree.y - yardTree.h, yardTree.depth);
      const th = base.y - top.y;
      if (img && img.naturalWidth) {
        const tw = th * (img.naturalWidth / img.naturalHeight);
        img.style.transform = `translate3d(${(base.x - tw / 2).toFixed(1)}px, ${top.y.toFixed(1)}px, 0)`;
        img.style.width = `${tw.toFixed(1)}px`;
        img.style.height = `${th.toFixed(1)}px`;
        // The sprite is photographed in golden-hour light; follow the yard's grade as it darkens.
        const k = 1 - 0.7 * dark;
        img.style.filter = `brightness(${k.toFixed(3)}) saturate(${(1 - 0.25 * dark).toFixed(3)})`;
        img.style.opacity = '1';
        // Bulbs and the star on the tree.
        const treeW = tw;
        const lit = 0.3 + 0.7 * dark;
        ctx.globalCompositeOperation = 'lighter';
        treeBulbs.forEach((b, i) => {
          const tw2 = reduced ? 1 : 0.72 + 0.28 * Math.sin(t * (0.9 + (i % 5) * 0.25) + i * 1.7);
          const r = (2.6 + dark * 4.2) * unit * (th / 270);
          ctx.globalAlpha = Math.min(1, lit * tw2);
          ctx.drawImage(dot, base.x - treeW / 2 + b.x * treeW - r, top.y + b.y * th - r, r * 2, r * 2);
        });
        const sr = (4 + dark * 11) * unit * (th / 270);
        ctx.globalAlpha = Math.min(1, 0.35 + 0.65 * dark) * (reduced ? 1 : 0.85 + 0.15 * Math.sin(t * 1.3));
        ctx.drawImage(dot, base.x - treeW / 2 + treeStar.x * treeW - sr, top.y + treeStar.y * th - sr, sr * 2, sr * 2);
        ctx.globalCompositeOperation = 'source-over';
      }

      // ---- Tinsel ----
      // Dimmer after dark, but not as dim as the timber: the fairy lights are catching it.
      const dim = 1 - 0.48 * dark;
      ctx.globalAlpha = 1;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const spinePath = (dy: number) => {
        ctx.beginPath();
        spines.forEach(sp => sp.pts.forEach((q, i) => {
          const s2 = at(q.x, q.y + dy, sp.depth);
          if (i) ctx.lineTo(s2.x, s2.y); else ctx.moveTo(s2.x, s2.y);
        }));
      };
      // Its shadow on the timber, then the rope itself.
      spinePath(2.2);
      ctx.strokeStyle = `rgba(38,24,10,${(0.32 * (1 - 0.5 * dark)).toFixed(3)})`;
      ctx.lineWidth = 5.2 * sc;
      ctx.stroke();
      spinePath(0);
      const sp0 = 92 * dim;
      ctx.strokeStyle = `rgb(${(sp0 * 1.3).toFixed(0)},${(sp0 * 0.86).toFixed(0)},${(sp0 * 0.34).toFixed(0)})`;
      ctx.lineWidth = 4.6 * sc;
      ctx.stroke();
      // The fringe, one path per brightness, each shimmering on its own beat.
      ctx.lineWidth = Math.max(0.8, 1.05 * sc);
      for (let k = 0; k < BUCKETS; k++) {
        const shimmer = reduced ? 1 : 0.86 + 0.14 * Math.sin(t * 2.1 + k * 1.37);
        const L = (70 + (k / (BUCKETS - 1)) * 160) * dim * shimmer;
        // Gold leans orange, never lemon: against the warm timber a yellow-green reads as foliage.
        ctx.strokeStyle = `rgb(${Math.min(255, L * 1.22).toFixed(0)},${Math.min(255, L * 0.86).toFixed(0)},${(L * 0.36).toFixed(0)})`;
        ctx.beginPath();
        for (const p of pieces) {
          if (p.bucket !== k) continue;
          const a = at(p.ax, p.ay, p.depth), b = at(p.bx, p.by, p.depth);
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
        }
        ctx.stroke();
      }
      // A few glints, a touch brighter after dark when the lights catch them.
      ctx.globalCompositeOperation = 'lighter';
      for (const g of glints) {
        const s2 = reduced ? 0.4 : Math.max(0, Math.sin(t * 1.7 + g.phase * 3.1));
        if (s2 < 0.6) continue;
        const a = at(g.p.bx, g.p.by, g.p.depth);
        const rr = (2.4 + dark * 2) * unit;
        ctx.globalAlpha = (s2 - 0.6) * (1 + dark * 0.5) * (g.p.bucket / (BUCKETS - 1));
        ctx.drawImage(dot, a.x - rr, a.y - rr, rr * 2, rr * 2);
      }

      // ---- Fairy lights ----
      const glow = 0.28 + 0.72 * dark;
      bulbs.forEach(b => {
        const p = at(b.x, b.y, b.depth);
        if (p.x < -20 || p.x > w + 20 || p.y < -20 || p.y > h + 20) return;
        const tw3 = reduced ? 1 : 0.7 + 0.3 * Math.sin(t * b.rate + b.phase);
        const r = (3 + dark * 5.2) * unit;
        ctx.globalAlpha = Math.min(1, glow * tw3);
        ctx.drawImage(dot, p.x - r, p.y - r, r * 2, r * 2);
      });
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    };
    frame = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(frame); ro.disconnect(); document.removeEventListener('visibilitychange', onVis); };
  }, [input, stage]);

  return (
    <div className="yard-festive" aria-hidden="true" data-room={room ? 'open' : 'closed'}>
      <img ref={tree} className="yard-festive__tree" src={TREE_SRC} alt="" draggable={false} decoding="async" />
      <canvas ref={canvas} className="yard-festive__lights" />
    </div>
  );
}
