'use client';

// The yard's living layer, loaded after the scene has settled so it never touches
// first paint. Two slots share one chunk:
//   YardGround: things on the photograph (emus, galahs).
//   YardGlass:  things on the glass (flies).
// No on-screen controls: the live site has no UV, sound or preview toggles (Lee, 2026-11-30).
// The UV torch and its night life are kept in YardUv.tsx, unwired, for a later in-scene trigger.

import {useCallback, useEffect, useRef, useState} from 'react';
import type {RoomId} from '../../lib/compound-content';
import {EMU_HEIGHT, EMU_LANE, FLY_MIN_TEMP, estimateTemperature} from '../../lib/yard-life';
import {IMAGE_ASPECT, project} from './compound-view';
import type {SceneInput} from './compound-view';
import './compound-life.css';

type Stage = React.RefObject<HTMLDivElement | null>;
type Input = React.RefObject<SceneInput>;

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** ?yard=busy brings the flies and wildlife round every few seconds, for reviewing; ?yard=emus or ?yard=galahs picks one. */
function yardReview() {
  return typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('yard');
}
function busyYard() {
  const v = yardReview();
  return v === 'busy' || v === 'emus' || v === 'galahs';
}

function phone() {
  return typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    const q = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => setReduced(q.matches);
    apply();
    q.addEventListener('change', apply);
    return () => q.removeEventListener('change', apply);
  }, []);
  return reduced;
}

function usePageVisible() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const apply = () => setVisible(document.visibilityState === 'visible');
    apply();
    document.addEventListener('visibilitychange', apply);
    return () => document.removeEventListener('visibilitychange', apply);
  }, []);
  return visible;
}

/** Calls `spawn` at random intervals while `on`. */
function useRandomTimer(on: boolean, first: [number, number], every: [number, number], spawn: () => void) {
  const spawnRef = useRef(spawn);
  spawnRef.current = spawn;
  useEffect(() => {
    if (!on) return;
    let timer = 0;
    const schedule = (range: [number, number]) => {
      timer = window.setTimeout(() => { spawnRef.current(); schedule(every); }, rand(range[0], range[1]) * 1000);
    };
    schedule(first);
    return () => window.clearTimeout(timer);
  }, [on, first[0], first[1], every[0], every[1]]); // eslint-disable-line react-hooks/exhaustive-deps
}

// ================================================================================
// Ground: emus and galahs
// ================================================================================

type GroundProps = {input: Input; stage: Stage; night: boolean; room: RoomId | null};

export function YardGround({input, stage, night, room}: GroundProps) {
  const reduced = useReducedMotion();
  const visible = usePageVisible();
  const busy = busyYard();
  const [emus, setEmus] = useState<{id: number; count: number}[]>([]);
  const [flocks, setFlocks] = useState<{id: number; dir: 1 | -1; top: number; size: number}[]>([]);
  const seq = useRef(0);
  const daytime = !night && !reduced && visible && !room;

  const sendEmus = useCallback(() => {
    const id = ++seq.current;
    setEmus(list => list.length ? list : [{id, count: Math.random() < 0.35 ? 2 : 1}]);
  }, []);
  const sendGalahs = useCallback(() => {
    const id = ++seq.current;
    setFlocks(list => list.length ? list : [{id, dir: Math.random() < 0.5 ? 1 : -1, top: rand(0.11, 0.22), size: Math.round(rand(7, 13))}]);
  }, []);

  // Wildlife is rare: the first visitor after 20 to 50 s, then every two to five minutes.
  // Emus lead; galahs are the cheaper, more frequent fly-past.
  useRandomTimer(daytime, busy ? [2, 4] : [20, 50], busy ? [8, 12] : [120, 300], () => {
    const pick = yardReview();
    const emusNext = pick === 'emus' || (pick !== 'galahs' && Math.random() < 0.6);
    if (emusNext) sendEmus();
    else sendGalahs();
  });

  // Night, a room opening or reduced motion clears the yard.
  useEffect(() => {
    if (!night && !reduced) return;
    setEmus([]);
    setFlocks([]);
  }, [night, reduced]);

  return (
    <div className="yard-ground" aria-hidden="true">
      {emus.map(e => (
        <EmuWalk key={e.id} input={input} stage={stage} count={e.count} onDone={() => setEmus(l => l.filter(x => x.id !== e.id))} />
      ))}
      {flocks.map(f => (
        <GalahFlock key={f.id} dir={f.dir} top={f.top} size={f.size} onDone={() => setFlocks(l => l.filter(x => x.id !== f.id))} />
      ))}
    </div>
  );
}

// ---- Emus ------------------------------------------------------------------------

// Photographic sprite sheets cut from two OpenArt clips (one bird, side on, keyed off a
// green screen): a seamless walk cycle at 24 fps and a stop-to-forage at 12 fps.
// They load only when an emu actually turns up.
const EMU = {
  frame: {w: 181, h: 160},
  /** Feet, on the frame. */
  anchor: {x: 79.5, y: 159},
  /** The bird's own height on the frame, head to toe. */
  body: 156.5,
  walk: {src: '/compound/life/emu-walk.webp', cols: 9, rows: 3, frames: 27, fps: 24},
  forage: {src: '/compound/life/emu-forage.webp', cols: 8, rows: 6, frames: 48, fps: 12},
  /** Walk frames that best match the forage clip's first and last frames, for the hand-offs. */
  enterAt: 17,
  exitTo: 22,
  /** Ground speed the walk cycle was filmed at, in bird-heights per second: the feet stay planted at this pace. */
  pace: 0.32,
};

type EmuBird = {
  x: number;
  dir: 1 | -1;
  rate: number;
  /** Where along the lane it stops to forage, then turns back. */
  turnAt: number;
  mode: 'walk' | 'enter' | 'forage' | 'leaving';
  /** Frame clock, in frames of the current sheet. */
  f: number;
};

function useEmuSheets() {
  // Warm the cache so the first frames are there when the bird steps in.
  useEffect(() => {
    [EMU.walk.src, EMU.forage.src].forEach(src => { const img = new Image(); img.src = src; });
  }, []);
}

function setFrame(nodes: HTMLElement[], sheet: typeof EMU.walk | typeof EMU.forage, index: number) {
  const i = Math.max(0, Math.min(sheet.frames - 1, index));
  const col = i % sheet.cols, row = Math.floor(i / sheet.cols);
  const pos = `${-col * EMU.frame.w}px ${-row * EMU.frame.h}px`;
  const size = `${sheet.cols * EMU.frame.w}px ${sheet.rows * EMU.frame.h}px`;
  // The sprite paints the bird; the light layer uses the same frame as its mask.
  nodes.forEach((node, k) => {
    if (node.dataset.sheet !== sheet.src) {
      node.dataset.sheet = sheet.src;
      if (k === 0) {
        node.style.backgroundImage = `url(${sheet.src})`;
        node.style.backgroundSize = size;
      } else {
        node.style.setProperty('mask-image', `url(${sheet.src})`);
        node.style.setProperty('-webkit-mask-image', `url(${sheet.src})`);
        node.style.setProperty('mask-size', size);
        node.style.setProperty('-webkit-mask-size', size);
      }
    }
    if (k === 0) node.style.backgroundPosition = pos;
    else { node.style.setProperty('mask-position', pos); node.style.setProperty('-webkit-mask-position', pos); }
  });
}

function EmuWalk({input, stage, count, onDone}: {input: Input; stage: Stage; count: number; onDone: () => void}) {
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const sprites = useRef<(HTMLDivElement | null)[]>([]);
  const lights = useRef<(HTMLDivElement | null)[]>([]);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEmuSheets();

  useEffect(() => {
    // They come in off the west edge along the clear lane, stop to forage, turn and walk back out.
    const birds: EmuBird[] = Array.from({length: count}, (_, i) => ({
      x: EMU_LANE.enter - i * rand(0.05, 0.08),
      dir: 1,
      rate: rand(0.92, 1.08),
      turnAt: rand(EMU_LANE.turnMin, EMU_LANE.turnMax) - i * rand(0.04, 0.07),
      mode: 'walk',
      f: Math.floor(rand(0, EMU.walk.frames)),
    }));
    let frame = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const el = stage.current;
      const view = input.current?.view;
      if (el && view) {
        const w = el.clientWidth, h = el.clientHeight;
        const birdPx = (EMU_HEIGHT / view.span.y) * h;
        // Image-width per second that keeps the planted foot still on the ground.
        const walkSpeed = (EMU.pace * EMU_HEIGHT) / IMAGE_ASPECT;
        let gone = true;
        birds.forEach((b, i) => {
          const node = refs.current[i], sprite = sprites.current[i], light = lights.current[i];
          if (!node || !sprite || !light) return;
          if (b.mode === 'walk' && b.dir === 1 && b.x > b.turnAt) b.mode = 'enter';
          if (b.mode === 'forage') {
            b.f += dt * EMU.forage.fps;
            // Done foraging: turn round and head back the way it came.
            if (b.f >= EMU.forage.frames) { b.mode = 'leaving'; b.dir = -1; b.f = EMU.exitTo; }
          } else {
            const before = Math.floor(b.f) % EMU.walk.frames;
            b.f = (b.f + dt * EMU.walk.fps * b.rate) % EMU.walk.frames;
            b.x += b.dir * walkSpeed * b.rate * dt;
            // Keep walking until the stride lines up with the forage clip's opening pose.
            if (b.mode === 'enter' && before !== Math.floor(b.f) && Math.floor(b.f) === EMU.enterAt) { b.mode = 'forage'; b.f = 0; }
          }
          setFrame([sprite, light], b.mode === 'forage' ? EMU.forage : EMU.walk, Math.floor(b.f));
          node.dataset.dir = String(b.dir);
          const p = project(b.x, EMU_LANE.y + i * 0.005, view, EMU_LANE.depth);
          const scale = birdPx / EMU.body;
          node.style.transform = `translate3d(${(p.x * w).toFixed(1)}px, ${(p.y * h).toFixed(1)}px, 0) scale(${(scale * b.dir).toFixed(4)}, ${scale.toFixed(4)})`;
          if (b.mode !== 'leaving' || b.x > EMU_LANE.enter - 0.06) gone = false;
        });
        if (gone) { doneRef.current(); return; }
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [input, stage, count]);

  return (
    <>
      {Array.from({length: count}, (_, i) => (
        <div key={i} ref={n => { refs.current[i] = n; }} className="emu" data-dir="1">
          <span className="emu__shadow" />
          <div ref={n => { sprites.current[i] = n; }} className="emu__sprite" />
          <div ref={n => { lights.current[i] = n; }} className="emu__light" />
        </div>
      ))}
    </>
  );
}

// ---- Galahs ------------------------------------------------------------------------

function GalahFlock({dir, top, size, onDone}: {dir: 1 | -1; top: number; size: number; onDone: () => void}) {
  // A loose flock crossing the sky: grey backs, rose-pink undersides flashing as they turn.
  const [birds] = useState(() => Array.from({length: size}, () => ({
    dx: rand(-90, 90), dy: rand(-34, 34), flap: rand(0.17, 0.24), delay: rand(0, 2.4), bank: rand(1.8, 3.4), s: rand(0.75, 1.2),
  })));
  return (
    <div className="galahs" data-dir={dir} style={{top: `${(top * 100).toFixed(1)}%`, '--face': dir} as React.CSSProperties} onAnimationEnd={e => { if (e.target === e.currentTarget) onDone(); }}>
      {birds.map((b, i) => (
        <span key={i} className="galah" style={{
          left: `${b.dx}px`, top: `${b.dy}px`, scale: `${b.s}`,
          '--flap': `${b.flap}s`, '--bank': `${b.bank}s`, animationDelay: `${-b.delay}s`,
        } as React.CSSProperties}>
          <svg className="galah__svg" viewBox="-12 -8 24 16">
            {/* Grey wings, grey tail and back, and the rose-pink head and breast a galah flashes as it turns. */}
            <path className="galah__tail" d="M-3 0.2 L-7.6 -0.9 L-7.8 1.6 Z" />
            <g className="galah__wings">
              <path d="M-0.6 -0.4 Q-3 -6.5 -7.5 -7.4 Q-4.6 -3 -2.4 0.6 Z" />
              <path d="M0.6 -0.4 Q2 -6.2 5.6 -7.6 Q4 -3.2 2.6 0.4 Z" />
            </g>
            <ellipse className="galah__back" cx="0.2" cy="0.4" rx="3.9" ry="1.8" />
            <path className="galah__breast" d="M-1.8 1 Q0.8 2.6 3.2 1.2 Q4 0 3.4 -0.4 Q1 0.6 -1.8 1 Z" />
            <circle className="galah__head" cx="4.1" cy="-0.3" r="1.55" />
            <circle cx="4.7" cy="-0.6" r="0.32" fill="#1a1714" />
          </svg>
        </span>
      ))}
    </div>
  );
}

// ================================================================================
// Glass: flies
// ================================================================================

type GlassProps = {night: boolean; room: RoomId | null};

export function YardGlass({night, room}: GlassProps) {
  const reduced = useReducedMotion();
  const visible = usePageVisible();
  const hot = useYardTemperature() > FLY_MIN_TEMP;
  const flyHours = useFlyHours();
  return <Flies on={!night && !reduced && visible && !room && hot && flyHours} />;
}

/** Flies knock off at 8pm Andamooka time and are back from 6am, whatever the light (Lee, 2026-11-30). */
function useFlyHours() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const check = () => {
      const hour = Number(new Intl.DateTimeFormat('en-AU', {timeZone: 'Australia/Adelaide', hour: 'numeric', hourCycle: 'h23'}).format(new Date()));
      setOn(hour >= 6 && hour < 20);
    };
    check();
    const timer = window.setInterval(check, 60000);
    return () => window.clearInterval(timer);
  }, []);
  return on;
}

// ---- Yard temperature ------------------------------------------------------------

/**
 * Andamooka's air temperature now: the same live reading the HUD shows (cached at the
 * edge), or a seasonal estimate for this month and hour when it is unavailable.
 * ?temp=31 overrides it for reviewing.
 */
function useYardTemperature() {
  const forcedByUrl = useState(() => {
    const forced = Number(new URLSearchParams(window.location.search).get('temp'));
    return Number.isFinite(forced) && forced !== 0 ? forced : null;
  })[0];
  const [temp, setTemp] = useState(() => forcedByUrl ?? estimateNow());
  useEffect(() => {
    if (forcedByUrl !== null) return;
    let live = false;
    const controller = new AbortController();
    const load = () => fetch('/api/andamooka-weather', {signal: controller.signal})
      .then(r => (r.ok ? r.json() : null))
      .then((d: {temperature?: unknown} | null) => {
        if (d && typeof d.temperature === 'number' && Number.isFinite(d.temperature)) { live = true; setTemp(d.temperature); }
      })
      .catch(() => { /* keep the estimate */ });
    void load();
    // Re-read every 15 minutes; the estimate moves with the clock in between if there is no live reading.
    const timer = window.setInterval(() => { if (!live) setTemp(estimateNow()); void load(); }, 15 * 60 * 1000);
    return () => { controller.abort(); window.clearInterval(timer); };
  }, [forcedByUrl]);
  return temp;
}

function estimateNow() {
  const parts = new Intl.DateTimeFormat('en-AU', {timeZone: 'Australia/Adelaide', month: 'numeric', hour: 'numeric', hourCycle: 'h23'}).formatToParts(new Date());
  const month = Number(parts.find(p => p.type === 'month')?.value ?? 1) - 1;
  const hour = Number(parts.find(p => p.type === 'hour')?.value ?? 12);
  return estimateTemperature(month, hour);
}

// ---- Flies -------------------------------------------------------------------------------

type FlyPhase = 'in' | 'pause' | 'crawl' | 'out';
type Fly = {
  id: number;
  phase: FlyPhase;
  t: number;
  dur: number;
  from: {x: number; y: number};
  to: {x: number; y: number};
  ctrl: {x: number; y: number};
  x: number;
  y: number;
  angle: number;
  bursts: number;
};

const FLY_MAX = 1;

function Flies({on}: {on: boolean}) {
  const busy = busyYard();
  const layer = useRef<HTMLDivElement>(null);
  const [ids, setIds] = useState<number[]>([]);
  const flies = useRef(new Map<number, Fly>());
  const nodes = useRef(new Map<number, HTMLDivElement>());
  const seq = useRef(0);

  const land = useCallback(() => {
    const el = layer.current;
    if (!el || flies.current.size >= (busy ? 3 : FLY_MAX)) return;
    const w = el.clientWidth, h = el.clientHeight;
    const edge = Math.floor(Math.random() * 4);
    const from = edge === 0 ? {x: -30, y: rand(0, h)} : edge === 1 ? {x: w + 30, y: rand(0, h)} : edge === 2 ? {x: rand(0, w), y: -30} : {x: rand(0, w), y: h + 30};
    const to = {x: rand(0.14, 0.86) * w, y: rand(0.22, 0.76) * h};
    const id = ++seq.current;
    flies.current.set(id, {
      id, phase: 'in', t: 0, dur: rand(0.9, 1.5), from, to,
      ctrl: {x: (from.x + to.x) / 2 + rand(-160, 160), y: (from.y + to.y) / 2 + rand(-120, 120)},
      x: from.x, y: from.y, angle: Math.atan2(to.y - from.y, to.x - from.x), bursts: Math.floor(rand(2, 6)),
    });
    setIds(list => [...list, id]);
  }, [busy]);

  // One now and then, never more than one on the glass at once.
  useRandomTimer(on, busy ? [1, 2] : [12, 35], busy ? [3, 5] : [35, 90], land);

  // Out they go when the yard goes quiet (night, a room opening, reduced motion).
  useEffect(() => {
    if (on) return;
    flies.current.forEach(f => { if (f.phase !== 'out') takeOff(f, layer.current); });
  }, [on]);

  // Shoo: a cursor passing close, or a tap near one, sends it off.
  useEffect(() => {
    const shoo = (e: PointerEvent) => {
      const el = layer.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const px = e.clientX - r.left, py = e.clientY - r.top;
      const reach = e.type === 'pointerdown' ? 70 : 46;
      flies.current.forEach(f => {
        if ((f.phase === 'pause' || f.phase === 'crawl') && Math.hypot(f.x - px, f.y - py) < reach) takeOff(f, el);
      });
    };
    window.addEventListener('pointermove', shoo, {passive: true});
    window.addEventListener('pointerdown', shoo, {passive: true});
    return () => { window.removeEventListener('pointermove', shoo); window.removeEventListener('pointerdown', shoo); };
  }, []);

  useEffect(() => {
    if (!ids.length) return;
    let frame = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const el = layer.current;
      const gone: number[] = [];
      flies.current.forEach(f => {
        f.t += dt;
        const k = Math.min(1, f.t / f.dur);
        if (f.phase === 'in' || f.phase === 'out') {
          // Quadratic path with the zig-zag buzz of a fly, easing in to land or out to leave.
          const e = f.phase === 'in' ? 1 - (1 - k) ** 2 : k * k;
          const ix = (1 - e) ** 2 * f.from.x + 2 * (1 - e) * e * f.ctrl.x + e * e * f.to.x;
          const iy = (1 - e) ** 2 * f.from.y + 2 * (1 - e) * e * f.ctrl.y + e * e * f.to.y;
          const buzz = (f.phase === 'in' ? 1 - k : 1) * 7;
          const nx = ix + Math.sin(f.t * 47) * buzz, ny = iy + Math.cos(f.t * 39) * buzz;
          if (Math.hypot(nx - f.x, ny - f.y) > 0.5) f.angle = Math.atan2(ny - f.y, nx - f.x);
          f.x = nx; f.y = ny;
          if (k >= 1) {
            if (f.phase === 'out') gone.push(f.id);
            else { f.phase = 'pause'; f.t = 0; f.dur = rand(0.3, 0.9); }
          }
        } else if (f.phase === 'pause' && k >= 1) {
          if (f.bursts-- <= 0 && el) takeOff(f, el);
          else {
            // A short scuttle in a new direction, kept on the glass.
            const heading = f.angle + rand(-1.3, 1.3);
            const dist = rand(8, 28);
            f.phase = 'crawl'; f.t = 0; f.dur = dist / rand(30, 60);
            f.from = {x: f.x, y: f.y};
            f.to = {
              x: Math.max(20, Math.min((el?.clientWidth ?? 800) - 20, f.x + Math.cos(heading) * dist)),
              y: Math.max(20, Math.min((el?.clientHeight ?? 600) - 20, f.y + Math.sin(heading) * dist)),
            };
          }
        } else if (f.phase === 'crawl') {
          const target = Math.atan2(f.to.y - f.from.y, f.to.x - f.from.x);
          let da = target - f.angle;
          da = Math.atan2(Math.sin(da), Math.cos(da));
          f.angle += da * Math.min(1, dt * 14);
          f.x = f.from.x + (f.to.x - f.from.x) * k;
          f.y = f.from.y + (f.to.y - f.from.y) * k;
          if (k >= 1) { f.phase = 'pause'; f.t = 0; f.dur = rand(0.4, 1.6); }
        }
        const node = nodes.current.get(f.id);
        if (node) {
          node.dataset.phase = f.phase;
          node.style.transform = `translate3d(${f.x.toFixed(1)}px, ${f.y.toFixed(1)}px, 0) rotate(${f.angle.toFixed(3)}rad)`;
        }
      });
      if (gone.length) {
        gone.forEach(id => { flies.current.delete(id); nodes.current.delete(id); });
        setIds(list => list.filter(id => !gone.includes(id)));
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [ids.length]);

  return (
    <div ref={layer} className="yard-flies" aria-hidden="true">
      {ids.map(id => (
        <div key={id} className="fly" data-phase="in" ref={n => { if (n) nodes.current.set(id, n); }}>
          <svg className="fly__svg" viewBox="-10 -10 20 20">
            <g className="fly__legs" stroke="#1A1714" strokeWidth="0.55" strokeLinecap="round">
              <path d="M2.4 1.2 L4.6 4.4 M1.2 1.6 L0.8 5 M0 1.4 L-2.4 4.6 M2.4 -1.2 L4.6 -4.4 M1.2 -1.6 L0.8 -5 M0 -1.4 L-2.4 -4.6" />
            </g>
            <g className="fly__wings" fill="rgba(214,218,222,0.42)" stroke="rgba(26,23,20,0.35)" strokeWidth="0.3">
              <ellipse cx="-2.8" cy="-2.6" rx="4.8" ry="1.9" transform="rotate(-18 -2.8 -2.6)" />
              <ellipse cx="-2.8" cy="2.6" rx="4.8" ry="1.9" transform="rotate(18 -2.8 2.6)" />
            </g>
            <ellipse cx="-2.6" cy="0" rx="4" ry="2.5" fill="#26221d" />
            <circle cx="1.6" cy="0" r="2.3" fill="#1A1714" />
            <circle cx="4.3" cy="0" r="1.7" fill="#1A1714" />
            <ellipse cx="4.7" cy="-1.15" rx="0.95" ry="0.85" fill="#6b2416" />
            <ellipse cx="4.7" cy="1.15" rx="0.95" ry="0.85" fill="#6b2416" />
          </svg>
        </div>
      ))}
    </div>
  );
}

function takeOff(f: Fly, el: HTMLElement | null) {
  const w = el?.clientWidth ?? 800, h = el?.clientHeight ?? 600;
  const a = rand(0, Math.PI * 2);
  const reach = Math.hypot(w, h);
  f.phase = 'out';
  f.t = 0;
  f.dur = rand(0.5, 0.85);
  f.from = {x: f.x, y: f.y};
  f.to = {x: f.x + Math.cos(a) * reach, y: f.y + Math.sin(a) * reach};
  f.ctrl = {x: f.x + rand(-80, 80), y: f.y + rand(-80, 80)};
}

