'use client';

import {Component, useCallback, useEffect, useRef, useState} from 'react';
import type {ReactNode} from 'react';
import dynamic from 'next/dynamic';
import {useRouter} from 'next/navigation';
import {AndamookaWeather} from '../AndamookaWeather';
import {SHOP_HREF, affiliates, fridgeScene, hqScene, pins, shedScene, workshopScene} from '../../lib/compound-content';
import type {RoomId} from '../../lib/compound-content';
import {FALLBACK_SRC, layout, panFor, project} from './compound-view';
import type {SceneInput} from './compound-view';
import {ShedLedger, SignUpDialog} from './CompoundRooms';
import {CloseupRoom} from './CompoundCloseup';
import {andamookaLight} from '../../lib/andamooka-sun';
import {useFestive} from '../../lib/festive';
import type {SkyLight} from '../../lib/andamooka-sun';
import '../brand-tokens.css';
import './compound-engine.css';
import './fire-line.css';
import {useFireLine} from './useFireLine';

const CompoundCanvas = dynamic(() => import('./CompoundCanvas'), {ssr: false});
// The descent to the showroom loads only when someone heads down the stairs.
const loadShaft = () => import('./StrataShaft');
const StrataShaft = dynamic(loadShaft, {ssr: false});
// The yard's living layer (flies, emus, galahs) arrives once the scene has settled.
const YardGround = dynamic(() => import('./CompoundLife').then(m => m.YardGround), {ssr: false});
const YardGlass = dynamic(() => import('./CompoundLife').then(m => m.YardGlass), {ssr: false});
// Christmas (1 Dec to 6 Jan, Andamooka time): the tree, lights and tinsel load only in the season.
const YardFestive = dynamic(() => import('./Festive').then(m => m.YardFestive), {ssr: false});

const DRAG_THRESHOLD = 8; // px before a touch counts as a horizontal pan
const TILT_RANGE = 25; // degrees of tilt for full parallax deflection
/** The camera push down the dugout stairs runs this long before the shaft takes over. */
const SHAFT_AFTER_MS = 450;

type OrientationPermission = {requestPermission?: () => Promise<'granted' | 'denied'>};

function webgl2Available() {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    return false;
  }
}

const clampUnit = (v: number) => Math.max(-1, Math.min(1, v));

/** Falls back to the static photograph if WebGL fails after mounting. */
class SceneBoundary extends Component<{onError: () => void; children: ReactNode}, {failed: boolean}> {
  state = {failed: false};
  static getDerivedStateFromError() { return {failed: true}; }
  componentDidCatch(error: unknown) { console.warn('Compound WebGL scene unavailable', error); this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

/** Shader night level at dusk: half way down, with the yard's lights on. */
const DUSK_LEVEL = 0.55;

export function CompoundEngine() {
  const router = useRouter();
  useFireLine();
  const stage = useRef<HTMLDivElement>(null);
  const pinRefs = useRef<Partial<Record<RoomId, HTMLButtonElement | null>>>({});
  const input = useRef<SceneInput>({
    target: {x: 0, y: 0}, pan: 0, still: false, focus: 0, push: 0, focusAt: {x: 0.5, y: 0.5}, night: 0,
    view: layout(1440, 900),
  });
  const [webgl, setWebgl] = useState(false);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(true);
  const [room, setRoom] = useState<RoomId | null>(null);
  const [pushing, setPushing] = useState(false);
  const [descending, setDescending] = useState(false);
  const [buried, setBuried] = useState(false);
  const heading = useRef(false);
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [fridgeOpen, setFridgeOpen] = useState(false);
  /** The pioneer plate last looked at in the Shed: the full ledger opens on it. */
  const [lastPlate, setLastPlate] = useState<string | undefined>(undefined);
  const [lively, setLively] = useState(false);
  const festive = useFestive();

  useEffect(() => {
    setWebgl(webgl2Available());
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const applyReduced = () => { input.current.still = reduced.matches; };
    applyReduced();
    reduced.addEventListener('change', applyReduced);
    return () => reduced.removeEventListener('change', applyReduced);
  }, []);

  // Light follows Andamooka's own clock: dusk once the sun is down (lights on, afterglow sky), night below
  // civil twilight (?scene=night|dusk|day to review a state).
  const [clock, setClock] = useState<SkyLight>('day');
  useEffect(() => {
    const check = () => setClock(andamookaLight(new Date()));
    check();
    const timer = window.setInterval(check, 60000);
    return () => window.clearInterval(timer);
  }, []);
  const light: SkyLight = clock;
  const night = light === 'night';
  const dusk = light === 'dusk';
  useEffect(() => {
    input.current.night = night ? 1 : dusk ? DUSK_LEVEL : 0;
  }, [night, dusk]);

  // The living layer waits until first paint and the entrance have finished.
  useEffect(() => {
    const idle = (window as unknown as {requestIdleCallback?: (cb: () => void, o?: {timeout: number}) => number}).requestIdleCallback;
    const timer = window.setTimeout(() => (idle ? idle(() => setLively(true), {timeout: 2000}) : setLively(true)), 2600);
    return () => window.clearTimeout(timer);
  }, []);

  // Render only while the stage is on screen.
  useEffect(() => {
    const el = stage.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), {threshold: 0});
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Without the WebGL stage, keep the view in step with the CSS cover fit.
  useEffect(() => {
    if (ready) return;
    const fit = () => {
      const el = stage.current;
      if (el) input.current.view = layout(el.clientWidth, el.clientHeight);
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [ready]);

  // Pins follow the depth under them every frame: pan, parallax, push and any aspect ratio.
  useEffect(() => {
    let frame = 0;
    const place = () => {
      const el = stage.current;
      if (el) {
        const w = el.clientWidth, h = el.clientHeight, view = input.current.view;
        for (const pin of pins) {
          const node = pinRefs.current[pin.id];
          if (!node) continue;
          const p = project(pin.x, pin.y, view, pin.depth);
          const visible = p.x > 0.02 && p.x < 0.98 && p.y > 0.04 && p.y < 0.96;
          node.style.transform = `translate3d(${(p.x * w).toFixed(1)}px, ${(p.y * h).toFixed(1)}px, 0)`;
          node.dataset.offscreen = visible ? 'false' : 'true';
          node.dataset.flip = p.x > 0.72 ? 'true' : 'false';
        }
      }
      frame = requestAnimationFrame(place);
    };
    frame = requestAnimationFrame(place);
    return () => cancelAnimationFrame(frame);
  }, []);

  // Cursor parallax (mouse and pen only; touch is handled as pan below).
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      input.current.target.x = clampUnit((e.clientX / window.innerWidth) * 2 - 1);
      input.current.target.y = clampUnit((e.clientY / window.innerHeight) * 2 - 1);
    };
    const onLeave = () => { input.current.target.x = 0; input.current.target.y = 0; };
    window.addEventListener('pointermove', onMove, {passive: true});
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  // Gyroscope parallax. The first reading becomes the rest pose.
  const baseline = useRef<{beta: number; gamma: number} | null>(null);
  const listening = useRef(false);
  const startOrientation = useCallback(() => {
    if (listening.current) return;
    listening.current = true;
    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.beta == null || e.gamma == null) return;
      baseline.current ??= {beta: e.beta, gamma: e.gamma};
      input.current.target.x = clampUnit((e.gamma - baseline.current.gamma) / TILT_RANGE);
      input.current.target.y = clampUnit((e.beta - baseline.current.beta) / TILT_RANGE);
    };
    window.addEventListener('deviceorientation', onOrient, {passive: true});
  }, []);

  useEffect(() => {
    const Orientation = (window as unknown as {DeviceOrientationEvent?: OrientationPermission}).DeviceOrientationEvent;
    if (Orientation && typeof Orientation.requestPermission !== 'function') startOrientation();
  }, [startOrientation]);

  // iOS asks for motion access, and only inside a user gesture.
  const requestTilt = useCallback(() => {
    const Orientation = (window as unknown as {DeviceOrientationEvent?: OrientationPermission}).DeviceOrientationEvent;
    if (listening.current || typeof Orientation?.requestPermission !== 'function') return;
    Orientation.requestPermission().then(state => { if (state === 'granted') startOrientation(); }).catch(() => {});
  }, [startOrientation]);

  // Horizontal touch pan. `touch-action: pan-y` leaves vertical scrolling to the browser.
  const drag = useRef<{id: number; x: number; y: number; pan: number; panning: boolean} | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== 'touch' || room) return;
    drag.current = {id: e.pointerId, x: e.clientX, y: e.clientY, pan: input.current.pan, panning: false};
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || !stage.current) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.panning) {
      if (Math.abs(dx) < DRAG_THRESHOLD || Math.abs(dx) < Math.abs(dy)) return;
      d.panning = true;
    }
    // Convert finger travel to pan units so the photo tracks the finger.
    const {scaleX, panSlack} = input.current.view;
    const perPixel = panSlack > 0 ? scaleX / stage.current.clientWidth / panSlack : 0;
    input.current.pan = clampUnit(d.pan - dx * perPixel);
  };
  const endDrag = (e: React.PointerEvent) => {
    if (drag.current?.id === e.pointerId) drag.current = null;
  };

  const panTo = useCallback((id: RoomId) => {
    const pin = pins.find(p => p.id === id);
    if (pin) input.current.pan = panFor(pin.x, input.current.view);
  }, []);

  // Down to the Opal Showroom: push down the lit dugout stairs, then the shaft
  // carries the viewer through the ground and hands over to /stones on black.
  const descend = useCallback(() => {
    if (heading.current) return;
    heading.current = true;
    setRoom(null);
    setLedgerOpen(false);
    input.current.focus = 0;
    input.current.push = 1;
    setPushing(true);
    router.prefetch(SHOP_HREF);
    void loadShaft();
    window.setTimeout(() => setDescending(true), SHAFT_AFTER_MS);
    // Once the shaft is opaque the yard is out of sight: stop drawing it, so phones spend the frames on the descent.
    window.setTimeout(() => setBuried(true), SHAFT_AFTER_MS + 400);
  }, [router]);

  const arrive = useCallback(() => router.push(SHOP_HREF), [router]);

  // Every plain click on a showroom link in the yard (SHOP OPAL, room cards) goes down the stairs.
  const onClickCapture = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = (e.target as HTMLElement).closest?.('a[href]');
    if (!link || link.getAttribute('href') !== SHOP_HREF) return;
    e.preventDefault();
    descend();
  }, [descend]);

  const openRoom = useCallback((id: RoomId) => {
    const pin = pins.find(p => p.id === id);
    if (!pin) return;
    if (id === 'opal-showroom') {
      descend();
      return;
    }
    input.current.focusAt = {x: pin.x, y: pin.y};
    input.current.focus = pin.focus;
    setRoom(id);
  }, [descend]);

  const closeRoom = useCallback(() => {
    const id = room;
    input.current.focus = 0;
    setRoom(null);
    setLedgerOpen(false);
    if (id) requestAnimationFrame(() => pinRefs.current[id]?.focus());
  }, [room]);

  // From the Workshop's breakers card straight across the yard to the Shed.
  const goRoom = useCallback((id: 'shed') => {
    const pin = pins.find(p => p.id === id);
    if (!pin) return;
    input.current.focusAt = {x: pin.x, y: pin.y};
    setRoom(id);
  }, []);

  // Coming back to this page from the showroom (back/forward cache): reset the push and the shaft.
  useEffect(() => {
    const reset = () => { input.current.push = 0; setPushing(false); setDescending(false); setBuried(false); heading.current = false; };
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, []);

  const onSceneReady = useCallback(() => setReady(true), []);
  const onSceneError = useCallback(() => { setWebgl(false); setReady(false); }, []);

  const stageClass = ['compound-engine__stage',
    ready && 'compound-engine__stage--live',
    room && 'compound-engine__stage--focus',
    pushing && 'compound-engine__stage--push'].filter(Boolean).join(' ');

  return (
    <section className="compound-engine" aria-label="Mooka Boys compound, Andamooka" onClickCapture={onClickCapture} data-light={night ? 'night' : dusk ? 'dusk' : 'day'}>
      <div
        ref={stage}
        className={stageClass}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={e => { endDrag(e); requestTilt(); }}
        onPointerCancel={endDrag}
        data-compound-ready={ready ? 'true' : 'false'}
        data-night={night ? 'true' : 'false'}
      >
        <picture className="compound-engine__fallback">
          <img src={FALLBACK_SRC} alt="The Mooka Boys compound at Andamooka in late-afternoon light" fetchPriority="high" draggable={false} />
        </picture>
        {webgl && (
          <SceneBoundary onError={onSceneError}>
            <CompoundCanvas input={input} active={active && !buried} onReady={onSceneReady} />
          </SceneBoundary>
        )}
        <div className="compound-engine__fade" aria-hidden="true" />
        {/* Emus and galahs are day visitors only: gone once the sun is down (Lee, 2026-11-30). */}
        {lively && <YardGround input={input} stage={stage} night={light !== 'day'} room={room} />}
        {lively && festive && <YardFestive input={input} stage={stage} room={room} />}

        <nav className="compound-pins" aria-label="Compound rooms" data-dimmed={room ? 'true' : 'false'}>
          {pins.map((pin, i) => (
            <button
              key={pin.id}
              style={{'--i': i} as React.CSSProperties}
              ref={node => { pinRefs.current[pin.id] = node; }}
              type="button"
              className="compound-pin"
              data-room={pin.id}
              aria-label={pin.label}
              aria-haspopup={pin.id === 'opal-showroom' ? undefined : 'dialog'}
              onClick={() => openRoom(pin.id)}
            >
              <span className="compound-pin__ring" aria-hidden="true" />
              <span className="compound-pin__tag" aria-hidden="true">
                <span className="compound-pin__title">{pin.tag}</span>
                {pin.soon && <span className="compound-pin__soon">Coming soon</span>}
              </span>
            </button>
          ))}
        </nav>

        <div className="compound-scrim" aria-hidden="true" />
        <div className="compound-hud">
          <a className="compound-mark" href="/">MOOKA BOYS HQ</a>
          <AndamookaWeather />
          <a className="compound-shop" href={SHOP_HREF}>SHOP OPAL</a>
        </div>

        {/* Lee, 2026-11-30: credit the tools, with the affiliate link, and say it is one. */}
        <p className="compound-credit">
          Made with <a href={affiliates.elevenlabs.href} target="_blank" rel="sponsored noopener">ElevenLabs</a> and Runway
          <span className="compound-credit__aff">· Affiliate link</span>
        </p>

        {lively && <YardGlass night={night} room={room} />}

        <nav className="compound-roombar" aria-label="Pan to a room">
          {pins.map((pin, i) => (
            <span key={pin.id} className="compound-roombar__item">
              {i > 0 && <span className="compound-roombar__dot" aria-hidden="true">·</span>}
              <button type="button" onClick={() => panTo(pin.id)}>{pin.short}</button>
            </span>
          ))}
        </nav>

      </div>

      <SignUpDialog open={room === 'signup'} onClose={closeRoom} />
      <CloseupRoom scene={workshopScene} open={room === 'workshop'} onClose={closeRoom} onGoRoom={goRoom} />
      <CloseupRoom scene={hqScene} open={room === 'hq'} onClose={closeRoom} onOpenFridge={() => setFridgeOpen(true)} />
      {/* The HQ fridge opens full screen over HQ (Lee, 2026-12-02); its chip goes back to HQ. */}
      <CloseupRoom scene={fridgeScene} open={room === 'hq' && fridgeOpen} onClose={() => setFridgeOpen(false)} />
      <CloseupRoom
        scene={shedScene}
        open={room === 'shed'}
        onClose={closeRoom}
        onSpot={setLastPlate}
        onOpenLedger={() => setLedgerOpen(true)}
        extra={
          <button type="button" className="room-close caps closeup__ledger" onClick={() => setLedgerOpen(true)} aria-haspopup="dialog">
            The full ledger
          </button>
        }
      />
      {descending && <StrataShaft direction="down" onDone={arrive} />}
      <ShedLedger open={room === 'shed' && ledgerOpen} onClose={() => setLedgerOpen(false)} startAt={lastPlate} />
    </section>
  );
}
