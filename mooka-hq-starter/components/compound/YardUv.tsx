'use client';

// The UV torch: a handheld 365 nm beam swept across the yard floor after dark.
// The yard drops away outside the beam, the floor inside picks up the torch's faint
// violet leak, and the pieces lying there answer honestly: some fluoresce, most don't,
// a few keep glowing (phosphorescence) after the beam moves on. The yard's night life
// (barking geckos, scorpions, centipedes, wolf spiders) is out on the floor, and shows
// only where the beam lands on it.

import {useEffect, useRef, useState} from 'react';
import {AFTER_LABEL, CRITTERS, CRITTER_LANES, SPECIMEN_SIZE, specimens} from '../../lib/yard-life';
import type {CritterKind} from '../../lib/yard-life';
import {project} from './compound-view';
import type {SceneInput} from './compound-view';

type Stage = React.RefObject<HTMLDivElement | null>;
type Input = React.RefObject<SceneInput>;

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** Where the floor meets eye height on the photograph, and the near-floor row everything is sized against. */
const HORIZON = 0.45;
const NEAR_ROW = 0.915;
/** Ground scale at an image row: 1 on the near floor, smaller toward the buildings. */
const floorScale = (imageY: number) => clamp((imageY - HORIZON) / (NEAR_ROW - HORIZON), 0.3, 1.15);

// ---- Scan tally, shared with the note on the glass ---------------------------------

export type UvTally = {checked: number; total: number; glow: number; after: number; critters: number};
const TALLY_EVENT = 'mooka:uv-tally';
const emptyTally: UvTally = {checked: 0, total: specimens.length, glow: 0, after: 0, critters: 0};
export const CRITTER_KINDS = Object.keys(CRITTERS) as CritterKind[];

export function useUvTally(on: boolean) {
  const [tally, setTally] = useState<UvTally>(emptyTally);
  useEffect(() => {
    if (!on) { setTally(emptyTally); return; }
    const onTally = (e: Event) => setTally((e as CustomEvent<UvTally>).detail);
    window.addEventListener(TALLY_EVENT, onTally);
    return () => window.removeEventListener(TALLY_EVENT, onTally);
  }, [on]);
  return tally;
}

// ---- Night critters ----------------------------------------------------------------

type Mover = {
  kind: CritterKind;
  lane: (typeof CRITTER_LANES)[number];
  x: number;
  y: number;
  dir: 1 | -1;
  phase: 'run' | 'freeze';
  until: number;
  speed: number;
  drift: number;
  caught: boolean;
};

function spawnCritter(kind: CritterKind, now: number): Mover {
  const lane = CRITTER_LANES[Math.floor(Math.random() * CRITTER_LANES.length)];
  const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
  return {
    kind, lane, dir,
    x: dir === 1 ? lane.x0 : lane.x1,
    y: lane.y + rand(-0.012, 0.012),
    phase: 'freeze', until: now + rand(0.2, 0.6), speed: 0, drift: 0, caught: false,
  };
}

type Shape = {skin: string; legsA: string; legsB: string; fixed?: string; marks?: React.ReactNode; legWidth: number};

// Top-down, head to the right, 100 long, centred on the body. Leg sets A and B alternate as it runs.
const SHAPES: Record<CritterKind, Shape> = {
  gecko: {
    // Broad head, slim body, a thick banded carrot of a tail.
    skin: 'M-10 -5.5 C-25 -7 -40 -3.5 -50 0 C-40 3.5 -25 7 -10 5.5 Z M-12 0 a16 6 0 1 0 32 0 a16 6 0 1 0 -32 0 M17 -6 C25 -9.5 37 -8.5 45 -3.5 C48.5 -1.2 48.5 1.2 45 3.5 C37 8.5 25 9.5 17 6 Z',
    legsA: 'M14 -5 L19 -13 L24 -15 M-6 5 L-12 13 L-7 17',
    legsB: 'M14 5 L19 13 L24 15 M-6 -5 L-12 -13 L-7 -17',
    legWidth: 2.6,
    marks: (
      <>
        <rect x="-19" y="-5.6" width="2.6" height="11.2" rx="1.3" />
        <rect x="-28" y="-4.9" width="2.4" height="9.8" rx="1.2" />
        <rect x="-37" y="-3.6" width="2.2" height="7.2" rx="1.1" />
        <rect x="-44.5" y="-2.2" width="1.8" height="4.4" rx="0.9" />
        <circle cx="-4" cy="-2.6" r="1.4" /><circle cx="2" cy="2.8" r="1.4" /><circle cx="8" cy="-2.4" r="1.3" />
        <circle cx="13" cy="2.2" r="1.2" /><circle cx="-8" cy="2.4" r="1.2" />
      </>
    ),
  },
  scorpion: {
    // Body, a segmented tail curled up over the back, pincers forward.
    skin: 'M-6 0 a14 7 0 1 0 28 0 a14 7 0 1 0 -28 0 ' +
      'M-14 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 M-20.6 0.5 a3.6 3.6 0 1 0 7.2 0 a3.6 3.6 0 1 0 -7.2 0 ' +
      'M-26.4 0.6 a3.3 3.3 0 1 0 6.6 0 a3.3 3.3 0 1 0 -6.6 0 M-31.4 -1.5 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0 ' +
      'M-33.6 -6.5 a2.8 2.8 0 1 0 5.6 0 a2.8 2.8 0 1 0 -5.6 0 M-31.4 -11 a2.6 2.6 0 1 0 5.2 0 a2.6 2.6 0 1 0 -5.2 0 ' +
      'M-27 -12.6 L-21 -14.6 L-24.4 -10 Z M35 -10 a5.5 3.2 0 1 0 11 0 a5.5 3.2 0 1 0 -11 0 M35 10 a5.5 3.2 0 1 0 11 0 a5.5 3.2 0 1 0 -11 0',
    fixed: 'M20 -4 L29 -10 L36 -10 M20 4 L29 10 L36 10',
    legsA: 'M15 -6 L19 -12 L23 -16 M10 6 L12 13 L14 17 M5 -6 L3 -13 L1 -17 M0 6 L-4 12 L-8 16',
    legsB: 'M15 6 L19 12 L23 16 M10 -6 L12 -13 L14 -17 M5 6 L3 13 L1 17 M0 -6 L-4 -12 L-8 -16',
    legWidth: 1.8,
  },
  centipede: {
    // Twenty-one flat segments, a rounded head with long antennae, a forked tail.
    skin: Array.from({length: 21}, (_, i) => `M${(-46 + i * 4.2).toFixed(1)} -3.6 h3.6 v7.2 h-3.6 Z`).join(' ') +
      ' M37 0 a5.2 4.2 0 1 0 10.4 0 a5.2 4.2 0 1 0 -10.4 0',
    fixed: 'M45 -2 Q52 -8 59 -9 M45 2 Q52 8 59 9 M-46 -2 L-52 -6.5 M-46 2 L-52 6.5',
    legsA: Array.from({length: 21}, (_, i) => { const x = -44.2 + i * 4.2; const s = i % 2 ? 1 : -1; return `M${x.toFixed(1)} ${(3.4 * s).toFixed(1)} L${(x - 2.4).toFixed(1)} ${(9 * s).toFixed(1)}`; }).join(' '),
    legsB: Array.from({length: 21}, (_, i) => { const x = -44.2 + i * 4.2; const s = i % 2 ? -1 : 1; return `M${x.toFixed(1)} ${(3.4 * s).toFixed(1)} L${(x - 2.4).toFixed(1)} ${(9 * s).toFixed(1)}`; }).join(' '),
    legWidth: 1.3,
  },
  spider: {
    // Wolf spider: a round cephalothorax, a larger abdomen, eight long legs.
    skin: 'M0 0 a8.5 6.8 0 1 0 17 0 a8.5 6.8 0 1 0 -17 0 M-21 0 a11.5 8.8 0 1 0 23 0 a11.5 8.8 0 1 0 -23 0',
    legsA: 'M13 -5 L23 -13 L31 -15 M10 6 L15 15 L21 19 M7 -6 L3 -15 L-3 -19 M5 5 L-6 12 L-14 15',
    legsB: 'M13 5 L23 13 L31 15 M10 -6 L15 -15 L21 -19 M7 6 L3 15 L-3 19 M5 -5 L-6 -12 L-14 -15',
    legWidth: 2.2,
    marks: <path d="M-18 0 L-1 0 M-14 -3.5 L-9 0 L-14 3.5 M-7 -3 L-3 0 L-7 3" fill="none" strokeWidth="1.4" />,
  },
};

function CritterFigure({kind}: {kind: CritterKind}) {
  const shape = SHAPES[kind];
  const legs = (glow: boolean) => (
    <>
      <path className="critter__legs critter__legs--a" d={shape.legsA} fill="none" strokeWidth={glow ? shape.legWidth * 0.8 : shape.legWidth} strokeLinecap="round" strokeLinejoin="round" />
      <path className="critter__legs critter__legs--b" d={shape.legsB} fill="none" strokeWidth={glow ? shape.legWidth * 0.8 : shape.legWidth} strokeLinecap="round" strokeLinejoin="round" />
      {shape.fixed && <path className="critter__legs" d={shape.fixed} fill="none" strokeWidth={glow ? 1.6 : 2} strokeLinecap="round" strokeLinejoin="round" />}
    </>
  );
  return (
    <svg className="critter__svg" viewBox="0 0 100 40">
      <g transform="translate(50 20)">
        <g className="critter__body">
          <g className="critter__dark">
            {legs(false)}
            <path className="critter__skin" d={shape.skin} />
          </g>
          <g className="critter__glow">
            {legs(true)}
            <path className="critter__wash" d={shape.skin} />
            {shape.marks && <g className="critter__marks">{shape.marks}</g>}
          </g>
        </g>
      </g>
    </svg>
  );
}

/** At most this many critters out at once. */
const CRITTER_SLOTS = 2;

// ---- The torch ---------------------------------------------------------------------

export function UvTorch({input, stage, reduced, busy, critters = true}: {input: Input; stage: Stage; reduced: boolean; busy: boolean; critters?: boolean}) {
  // Read inside the frame loop, so switching night life off in the preview dock needs no restart.
  const crittersOn = useRef(critters);
  crittersOn.current = critters;
  const dark = useRef<HTMLDivElement>(null);
  const pool = useRef<HTMLDivElement>(null);
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const critterNodes = useRef<(HTMLDivElement | null)[]>([]);
  const critterSprites = useRef<(HTMLDivElement | null)[]>([]);
  const [slots, setSlots] = useState<(CritterKind | null)[]>(() => Array(CRITTER_SLOTS).fill(null));
  const pointer = useRef<{x: number; y: number} | null>(null);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      pointer.current = {x: e.clientX - r.left, y: e.clientY - r.top};
    };
    el.addEventListener('pointermove', onMove, {passive: true});
    el.addEventListener('pointerdown', onMove, {passive: true});
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerdown', onMove);
    };
  }, [stage]);

  useEffect(() => {
    const charge = specimens.map(() => 0);
    const checked = new Set<number>();
    const seen = new Set<CritterKind>();
    let lastKey = '';
    let beam: {x: number; y: number} | null = null;
    let lastR = -1;
    const movers: (Mover | null)[] = Array(CRITTER_SLOTS).fill(null);
    /** Whether the beam had a critter last frame: it takes the label over from the pieces. */
    let critterLit = false;
    let nextCritter = performance.now() / 1000 + (busy ? 1 : rand(2.5, 5));
    // Each kind in turn, from a shuffled start, so a short sweep meets more than one.
    let order = [...CRITTER_KINDS].sort(() => Math.random() - 0.5);
    let pick = 0;
    let frame = 0;
    let last = performance.now();

    const publish = () => {
      const list = Array.from(checked);
      const detail: UvTally = {
        checked: list.length,
        total: specimens.length,
        glow: list.filter(i => specimens[i].reaction.glow).length,
        after: list.filter(i => specimens[i].reaction.afterglow > 0).length,
        critters: seen.size,
      };
      const key = JSON.stringify(detail);
      if (key === lastKey) return;
      lastKey = key;
      window.dispatchEvent(new CustomEvent(TALLY_EVENT, {detail}));
    };
    publish();

    const step = (nowMs: number) => {
      const dt = Math.min(0.1, (nowMs - last) / 1000);
      last = nowMs;
      const t = nowMs / 1000;
      const el = stage.current;
      const view = input.current?.view;
      if (!el || !view) { frame = requestAnimationFrame(step); return; }
      const w = el.clientWidth, h = el.clientHeight;

      // Until the visitor takes the torch, it sweeps the floor on its own so the idea reads.
      const target = pointer.current ?? (reduced
        ? {x: w * 0.5, y: h * 0.74}
        : {x: w * (0.5 + 0.3 * Math.sin(t * 0.42)), y: h * (0.74 + 0.05 * Math.sin(t * 0.97 + 1))});
      if (!beam) beam = {...target};
      const ease = reduced ? 1 : 1 - Math.exp(-dt * 9);
      beam.x += (target.x - beam.x) * ease;
      beam.y += (target.y - beam.y) * ease;
      // A hand-held torch is never quite still.
      const bx = beam.x + (reduced ? 0 : Math.sin(t * 7.3) * 0.9 + Math.sin(t * 3.1) * 0.7);
      const by = beam.y + (reduced ? 0 : Math.cos(t * 6.1) * 0.7);

      // The spot lies on the floor, so it flattens with distance; on a wall it stays round.
      const sy = by / h;
      const squash = sy >= 0.56 ? 0.4 + 0.32 * clamp((sy - 0.56) / 0.44) : 0.4 + 0.5 * clamp((0.56 - sy) / 0.12);
      const base = clamp(Math.max(w, h) * 0.105, 74, 150);
      const radius = base * (0.72 + 0.5 * clamp((sy - 0.5) / 0.5));
      const r = Math.round(radius);
      if (r !== lastR) {
        lastR = r;
        dark.current?.style.setProperty('--r', `${r}px`);
        pool.current?.style.setProperty('--r', `${r}px`);
      }
      const place = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0) scale(1, ${squash.toFixed(3)})`;
      if (dark.current) dark.current.style.transform = place;
      if (pool.current) pool.current.style.transform = place;

      /** 1 at the centre of the spot, 0 at its edge. */
      const litAt = (x: number, y: number) => {
        const d = Math.hypot((x - bx) / radius, (y - by) / (radius * squash));
        return clamp((1 - d) / 0.45);
      };

      const unit = (SPECIMEN_SIZE / view.span.x) * w;
      let best = -1, bestLit = 0.55;
      const lits = specimens.map((s, i) => {
        const node = refs.current[i];
        const p = project(s.x, s.y, view, s.depth);
        const x = p.x * w, y = p.y * h;
        const lit = litAt(x, y);
        if (lit > bestLit) { bestLit = lit; best = i; }
        if (lit > 0.7 && !checked.has(i)) checked.add(i);
        // Fluorescence stops the instant the UV does; phosphorescence decays after it.
        const {strength, afterglow} = s.reaction;
        if (afterglow > 0) charge[i] = lit > 0.5 ? Math.max(charge[i], lit) : charge[i] * Math.exp(-dt / (afterglow / 3));
        const after = afterglow > 0 && lit < 0.5 ? charge[i] * 0.6 : 0;
        const glow = Math.max(lit * strength, after);
        if (node) {
          node.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
          node.style.setProperty('--size', `${(unit * s.size * floorScale(s.y)).toFixed(1)}px`);
          node.style.setProperty('--lit', lit.toFixed(3));
          node.style.setProperty('--glow', glow.toFixed(3));
          node.dataset.flip = p.x > 0.72 ? 'true' : 'false';
        }
        return {lit, after};
      });
      // One label under the beam (a critter in it wins), and one afterglow label: the strongest still fading.
      if (critterLit) best = -1;
      let afterIdx = -1, afterMax = 0.14;
      lits.forEach(({lit, after}, i) => { if (lit < 0.05 && after > afterMax) { afterMax = after; afterIdx = i; } });
      lits.forEach((_, i) => {
        const node = refs.current[i];
        if (node) node.dataset.tag = i === best ? 'lit' : i === afterIdx ? 'after' : 'none';
      });

      // Night critters: dart and pause along open floor. Most freeze when the beam lands on them, then bolt.
      if (t > nextCritter && !reduced && crittersOn.current) {
        const free = movers.findIndex(m => !m);
        if (free >= 0) {
          const kind = order[pick++ % order.length];
          if (pick % order.length === 0) order = [...CRITTER_KINDS].sort(() => Math.random() - 0.5);
          movers[free] = spawnCritter(kind, t);
          setSlots(list => list.map((k, i) => (i === free ? kind : k)));
        }
        nextCritter = t + (busy ? rand(1.5, 3) : rand(4, 10));
      }
      critterLit = false;
      movers.forEach((m, i) => {
        const node = critterNodes.current[i], sprite = critterSprites.current[i];
        if (!m || !node || node.dataset.kind !== m.kind) return;
        node.style.visibility = crittersOn.current ? '' : 'hidden';
        const spec = CRITTERS[m.kind];
        if (t > m.until) {
          if (m.phase === 'freeze') {
            m.phase = 'run';
            m.until = t + rand(spec.run[0], spec.run[1]) * (m.caught ? 1.6 : 1);
            m.speed = rand(spec.speed[0], spec.speed[1]) * (m.caught ? 1.6 : 1);
            m.drift = rand(-0.02, 0.02);
          } else {
            m.phase = 'freeze';
            m.until = t + rand(spec.rest[0], spec.rest[1]);
          }
        }
        if (m.phase === 'run') {
          m.x += m.dir * m.speed * dt;
          m.y = clamp(m.y + m.drift * dt, m.lane.y - 0.02, m.lane.y + 0.02);
        }
        // Sized by the floor, but never so small it stops reading.
        const scale = Math.max(0.72, floorScale(m.y));
        const p = project(m.x, m.y, view, m.lane.depth);
        const cx = p.x * w, cy = p.y * h;
        const lit = litAt(cx, cy);
        if (spec.freezes && lit > 0.5 && !m.caught) {
          m.caught = true;
          m.phase = 'freeze';
          m.until = t + rand(0.9, 1.5);
        }
        if (lit > 0.6) seen.add(m.kind);
        const len = (spec.length / view.span.y) * h * scale;
        const k = len / 100;
        const heading = m.phase === 'run' ? Math.atan2(m.drift, m.speed || 1) : 0;
        node.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
        node.style.setProperty('--len', `${len.toFixed(1)}px`);
        // Floor foreshortening flattens it a little; the sign of x faces it the way it runs.
        if (sprite) sprite.style.transform = `scale(${(k * m.dir).toFixed(4)}, ${(k * 0.9).toFixed(4)}) rotate(${(heading * m.dir).toFixed(3)}rad)`;
        node.style.setProperty('--lit', lit.toFixed(3));
        node.dataset.state = m.phase;
        const tagged = lit > 0.55 && !critterLit;
        if (tagged) critterLit = true;
        node.dataset.tag = tagged ? 'lit' : 'none';
        node.dataset.flip = p.x > 0.72 ? 'true' : 'false';
        if (m.dir === 1 ? m.x > m.lane.x1 : m.x < m.lane.x0) {
          movers[i] = null;
          node.dataset.tag = 'none';
          setSlots(list => list.map((kk, j) => (j === i ? null : kk)));
        }
      });

      publish();
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [input, stage, reduced, busy]);

  return (
    <div className="uv-torch">
      <div ref={dark} className="uv-torch__dark" />
      <div ref={pool} className="uv-torch__pool" />
      {specimens.map((s, i) => (
        <div key={s.id} ref={n => { refs.current[i] = n; }} className="uv-specimen" data-glow={s.reaction.glow ? 'true' : 'false'}
          style={{'--tint': s.reaction.glow ?? 'transparent'} as React.CSSProperties}>
          <span className="uv-specimen__halo" />
          <svg className="uv-specimen__stone" viewBox="0 0 10 8">
            <path d={i % 3 === 0 ? 'M1 4 L2.6 1.2 L6.4 0.6 L9.2 3 L8.4 6.4 L4.6 7.6 L1.6 6.6 Z' : i % 3 === 1 ? 'M0.8 3.4 L3.4 0.8 L7.6 1.6 L9.4 4.6 L6.8 7.4 L2.6 7 Z' : 'M0.6 5 L2 2 L5.2 1.2 L8.8 2.4 L9.4 5.6 L6 7.4 L2.4 7.2 Z'} />
          </svg>
          <span className="uv-tag uv-tag--lit">{s.label}</span>
          {s.reaction.afterglow > 0 && <span className="uv-tag uv-tag--after">{AFTER_LABEL}</span>}
        </div>
      ))}
      {slots.map((kind, i) => kind && (
        <div key={`${i}-${kind}`} ref={n => { critterNodes.current[i] = n; }} className="critter" data-kind={kind} data-state="freeze"
          style={{'--tint': CRITTERS[kind].glow} as React.CSSProperties}>
          <div ref={n => { critterSprites.current[i] = n; }} className="critter__sprite"><CritterFigure kind={kind} /></div>
          <span className="uv-tag uv-tag--lit">{CRITTERS[kind].label}</span>
        </div>
      ))}
    </div>
  );
}
