'use client';

import {useCallback, useEffect, useRef, useState} from 'react';
import type {ReactNode} from 'react';
import dynamic from 'next/dynamic';
import {useFestive} from '../../lib/festive';
import {SHOP_HREF, affiliates, hqCards, ledger, shed, shedCards, workshop, workshopCards} from '../../lib/compound-content';
import type {CloseupScene, CloseupSpot} from '../../lib/compound-content';
import {turntable} from '../../lib/turntable';
import {SpinRow} from './Turntable';
import {Portrait, SignUpCard} from './CompoundRooms';
import {CodeChip, HqHome, HqTv, LinkOrPending} from './HqScreen';

const RoomFestive = dynamic(() => import('./FestiveRoom').then(m => m.RoomFestive), {ssr: false});

// The Workshop and Shed close-ups. The yard pushes in on the pin and defocuses,
// then the interior plate arrives out of a zoom blur. Hotspots are children of
// the plate, so pan, parallax and the dolly can never pull them off their objects.

const OVERSCAN = 1.03; // the plate is drawn this much larger than cover, for parallax headroom
const PARALLAX = 0.004; // screen fraction at full pointer deflection: a drift, not a swing
const DAMPING = 0.06; // per-frame approach to the pointer target
const DRAG_THRESHOLD = 8;
const LEAVE_MS = 420;
const TILT_RANGE = 25;
const SIZES = '(max-aspect-ratio: 16/9) 183vh, 103vw';

const clampUnit = (v: number) => Math.max(-1, Math.min(1, v));

type RoomLight = 'day' | 'dusk' | 'night';
/** The yard's light (data-light on the compound, set from Andamooka's clock), followed while the room is open. */
function useYardLight(el: React.RefObject<HTMLElement | null>, open: boolean): RoomLight {
  const [light, setLight] = useState<RoomLight>('day');
  useEffect(() => {
    const host = el.current?.closest<HTMLElement>('[data-light]');
    if (!host) return;
    const read = () => {
      const v = host.dataset.light;
      setLight(v === 'night' || v === 'dusk' ? v : 'day');
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(host, {attributes: true, attributeFilter: ['data-light']});
    return () => observer.disconnect();
  }, [el, open]);
  return light;
}
/** After sundown the room plates are lamp-lit versions of the day plate (scripts/bake-room-light.py), same framing. */
const litSrc = (src: string, light: RoomLight) => (light === 'day' ? src : src.replace(/-(\d+)\.webp$/, `-${light}-$1.webp`));

type Props = {
  scene: CloseupScene;
  open: boolean;
  onClose: () => void;
  onGoRoom?: (id: 'shed') => void;
  /** Opens the full pioneer ledger (Shed). */
  onOpenLedger?: () => void;
  /** A pioneer plate was looked at (Shed): the full ledger opens on it. */
  onSpot?: (entry: string) => void;
  /** Extra HUD controls beside the back chip. */
  extra?: ReactNode;
  /** HQ: the fridge node opens the fridge full screen instead of a card. */
  onOpenFridge?: () => void;
};

export function CloseupRoom({scene, open, onClose, onGoRoom, onOpenLedger, onSpot, extra, onOpenFridge}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const plate = useRef<HTMLDivElement>(null);
  const [leaving, setLeaving] = useState(false);
  const [spot, setSpot] = useState<CloseupSpot | null>(null);
  const [dolly, setDolly] = useState({dx: 0, dy: 0});
  /** HQ only: the wall screen's home panel is open. */
  const [home, setHome] = useState(false);
  const motion = useRef({tx: 0, ty: 0, x: 0, y: 0, pan: 0, still: false});
  const dragged = useRef(false);

  // Native modal: focus trap, Escape and the top layer.
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      setLeaving(false);
      setSpot(null);
      setHome(false);
      motion.current.pan = 0;
    }
    if (!open && d.open) d.close();
  }, [open]);

  const leave = useCallback(() => {
    if (leaving) return;
    setSpot(null);
    setHome(false);
    setLeaving(true);
    const still = motion.current.still;
    window.setTimeout(onClose, still ? 0 : LEAVE_MS);
  }, [leaving, onClose]);

  // Plate layout, pan and damped parallax, every frame while the room is open.
  useEffect(() => {
    if (!open) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    motion.current.still = reduced.matches;
    let frame = 0;
    const tick = () => {
      const el = stage.current, p = plate.current, m = motion.current;
      if (el && p) {
        const vw = el.clientWidth, vh = el.clientHeight;
        const w = Math.max(vw, vh * scene.aspect) * OVERSCAN;
        const h = w / scene.aspect;
        const slack = Math.max(0, (w - vw) / 2 - vw * PARALLAX * 1.5);
        m.pan = clampUnit(m.pan);
        if (!m.still) {
          m.x += (m.tx - m.x) * DAMPING;
          m.y += (m.ty - m.y) * DAMPING;
        } else {
          m.x = 0; m.y = 0;
        }
        // Parallax moves the plate against the pointer: the room drifts, the viewer stays.
        const ox = (vw - w) / 2 - m.pan * slack - m.x * vw * PARALLAX;
        const oy = (vh - h) / 2 - m.y * vh * PARALLAX * 0.6;
        p.style.width = `${w.toFixed(1)}px`;
        p.style.height = `${h.toFixed(1)}px`;
        p.style.transform = `translate3d(${ox.toFixed(2)}px, ${oy.toFixed(2)}px, 0)`;
        p.dataset.slack = String(slack);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      motion.current.tx = clampUnit((e.clientX / window.innerWidth) * 2 - 1);
      motion.current.ty = clampUnit((e.clientY / window.innerHeight) * 2 - 1);
    };
    let base: {b: number; g: number} | null = null;
    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.beta == null || e.gamma == null) return;
      base ??= {b: e.beta, g: e.gamma};
      motion.current.tx = clampUnit((e.gamma - base.g) / TILT_RANGE);
      motion.current.ty = clampUnit((e.beta - base.b) / TILT_RANGE);
    };
    window.addEventListener('pointermove', onMove, {passive: true});
    window.addEventListener('deviceorientation', onOrient, {passive: true});
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('deviceorientation', onOrient);
    };
  }, [open, scene.aspect]);

  // Horizontal drag pans the plate on narrow screens.
  const drag = useRef<{id: number; x: number; y: number; pan: number; panning: boolean} | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    dragged.current = false;
    if (e.pointerType !== 'touch' || spot) return;
    drag.current = {id: e.pointerId, x: e.clientX, y: e.clientY, pan: motion.current.pan, panning: false};
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.panning) {
      if (Math.abs(dx) < DRAG_THRESHOLD || Math.abs(dx) < Math.abs(dy)) return;
      d.panning = true;
      dragged.current = true;
    }
    const slack = Number(plate.current?.dataset.slack ?? 0);
    if (slack > 0) motion.current.pan = clampUnit(d.pan - dx / slack);
  };
  const endDrag = (e: React.PointerEvent) => { if (drag.current?.id === e.pointerId) drag.current = null; };

  /** Centre a hotspot (mobile bar) by panning to it. */
  const panTo = (s: CloseupSpot) => {
    const el = stage.current;
    const slack = Number(plate.current?.dataset.slack ?? 0);
    if (!el || slack <= 0) return;
    const w = Math.max(el.clientWidth, el.clientHeight * scene.aspect) * OVERSCAN;
    motion.current.pan = clampUnit(((s.x - 0.5) * w) / slack);
  };

  /** Go into the HQ wall screen: the room pushes in on it and the home panel opens. */
  const openHome = () => {
    if (dragged.current) return;
    setSpot(null);
    setHome(true);
  };
  const closeHome = useCallback(() => {
    setHome(false);
    requestAnimationFrame(() => dialog.current?.querySelector<HTMLButtonElement>('.hq-tv')?.focus({preventScroll: true}));
  }, []);

  const openSpot = (s: CloseupSpot, fromBar = false) => {
    if (dragged.current) return;
    if (s.card.kind === 'hq-screen' && scene.tv) { openHome(); return; }
    if (s.card.kind === 'hq-fridge' && onOpenFridge) { setSpot(null); onOpenFridge(); return; }
    if (fromBar) panTo(s);
    // Dolly toward the object: work out how far it sits from the screen centre.
    const el = stage.current, p = plate.current;
    if (el && p) {
      const r = p.getBoundingClientRect(), sr = el.getBoundingClientRect();
      const slack = Number(p.dataset.slack ?? 0);
      const w = r.width;
      const panShift = fromBar ? (sr.width - w) / 2 - motion.current.pan * slack - (r.left - sr.left) : 0;
      const sx = r.left - sr.left + panShift + s.x * w, sy = r.top - sr.top + s.y * r.height;
      setDolly({dx: (sr.width / 2 - sx) * 0.35, dy: (sr.height / 2 - sy) * 0.35});
    }
    if (s.card.kind === 'plate') onSpot?.(s.card.entry);
    setSpot(s);
  };
  const closeSpot = useCallback(() => {
    const id = spot?.id;
    setSpot(null);
    if (id) requestAnimationFrame(() => dialog.current?.querySelector<HTMLButtonElement>(`[data-spot="${id}"]`)?.focus());
  }, [spot]);

  const goRoom = (id: 'shed') => { setSpot(null); onGoRoom?.(id); };
  // Put the card down before the ledger opens, so closing the ledger returns to the room.
  const openLedger = () => { setSpot(null); onOpenLedger?.(); };

  const light = useYardLight(dialog, open);
  const festive = useFestive();
  const plateLight: RoomLight = scene.oneLight ? 'day' : light;
  const src1600 = litSrc(scene.src.w1600, plateLight);
  const srcSet = `${src1600} 1600w, ${litSrc(scene.src.w2560, plateLight)} 2560w`;
  const cls = ['room-dialog', 'closeup', `closeup--${scene.id}`, leaving && 'closeup--leaving', spot && 'closeup--focus', home && 'closeup--home'].filter(Boolean).join(' ');
  const tv = scene.tv;
  const origin = home && tv ? `${(tv.x + tv.w / 2) * 100}% ${(tv.y + tv.h / 2) * 100}%` : spot ? `${spot.x * 100}% ${spot.y * 100}%` : undefined;

  return (
    <dialog
      ref={dialog}
      className={cls}
      data-room-light={plateLight}
      aria-label={scene.title}
      onCancel={e => { e.preventDefault(); e.stopPropagation(); if (home) closeHome(); else if (spot) closeSpot(); else leave(); }}
    >
      {open && (
        <div
          ref={stage}
          className="closeup__stage"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onScroll={e => { e.currentTarget.scrollLeft = 0; e.currentTarget.scrollTop = 0; }}
        >
          <div ref={plate} className="closeup__plate">
            <div
              className="closeup__lens"
              style={{
                transformOrigin: origin,
                '--dx': `${dolly.dx}px`,
                '--dy': `${dolly.dy}px`,
              } as React.CSSProperties}
            >
              <img
                className="closeup__img"
                src={src1600}
                srcSet={srcSet}
                sizes={SIZES}
                alt={scene.alt}
                draggable={false}
                decoding="async"
              />
              {/* Two ghost copies, scaled out and fading, read as a radial zoom blur on arrival. */}
              {(['a', 'b'] as const).map(k => (
                <img key={k} className={`closeup__ghost closeup__ghost--${k}`} src={src1600} srcSet={srcSet} sizes={SIZES} alt="" aria-hidden="true" draggable={false} />
              ))}
              {scene.screens?.map(sc => (
                <div
                  key={sc.id}
                  className="closeup__screen"
                  aria-hidden="true"
                  style={{left: `${sc.x * 100}%`, top: `${sc.y * 100}%`, width: `${sc.w * 100}%`, height: `${sc.h * 100}%`, transform: `rotate(${sc.rot ?? 0}deg)`, '--n': sc.images.length} as React.CSSProperties}
                >
                  {sc.images.map((src, k) => (
                    <img key={src} src={src} alt="" loading="lazy" decoding="async" draggable={false} style={{'--k': k} as React.CSSProperties} />
                  ))}
                </div>
              ))}
              {festive && scene.id === 'hq' && <RoomFestive />}
              {tv && <HqTv rect={tv} onOpen={openHome} hidden={home} />}
              <nav className="closeup__spots" aria-label={`Look closer: ${scene.title}`}>
                {scene.spots.map((s, i) => (
                    <button
                      key={s.id}
                      type="button"
                      className="compound-pin closeup-spot"
                      data-spot={s.id}
                      data-flip={(s.flip ?? s.x > 0.72) ? 'true' : 'false'}
                      style={{left: `${s.x * 100}%`, top: `${s.y * 100}%`, '--i': i} as React.CSSProperties}
                      aria-label={s.label}
                      aria-haspopup="dialog"
                      onClick={() => openSpot(s)}
                    >
                      <span className="compound-pin__ring" aria-hidden="true" />
                      <span className="compound-pin__tag" aria-hidden="true">
                        <span className="compound-pin__title">{s.tag}</span>
                        {s.soon && <span className="compound-pin__soon">Coming soon</span>}
                      </span>
                    </button>
                ))}
              </nav>
            </div>
          </div>

          <div className="closeup__vignette" aria-hidden="true" />
          <div className="closeup__grain" aria-hidden="true" />

          <header className="closeup__head">
            <h2 className="closeup__name">{scene.name}</h2>
          </header>
          <a className="compound-shop closeup__shop" href={SHOP_HREF}>SHOP OPAL</a>

          <div className="closeup__chips">
            <button type="button" className="room-close caps" onClick={leave} aria-label={`Close ${scene.title}`}>
              <span aria-hidden="true">←</span> {scene.leaveLabel ?? 'Back to the yard'}
            </button>
            {extra}
          </div>

          <nav className="closeup__bar" aria-label="Objects in this room">
            {scene.spots.map(s => (
              <button key={s.id} type="button" className="caps" onClick={() => openSpot(s, true)}>{s.tag}</button>
            ))}
          </nav>

          {spot && (
            <div className="closeup__cards" onClick={e => { if (e.target === e.currentTarget) closeSpot(); }}>
              <div className="room-sheet" aria-hidden="true" />
              <SpotCards spot={spot} onBack={closeSpot} backLabel={scene.backToRoom} onGoRoom={onGoRoom ? goRoom : undefined} onOpenLedger={onOpenLedger ? openLedger : undefined} />
            </div>
          )}

          {home && <HqHome onClose={closeHome} light={light} />}
        </div>
      )}
    </dialog>
  );
}

// ---- The artifact cards ---------------------------------------------------------

function BackChip({onBack, label}: {onBack: () => void; label: string}) {
  // Focus without scrolling the card stack, so a tall card opens at its top on phones.
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => { ref.current?.focus({preventScroll: true}); }, []);
  return (
    <button ref={ref} type="button" className="room-close caps" onClick={onBack}>
      <span aria-hidden="true">←</span> {label}
    </button>
  );
}

function SpotCards({spot, onBack, backLabel, onGoRoom, onOpenLedger}: {spot: CloseupSpot; onBack: () => void; backLabel: string; onGoRoom?: (id: 'shed') => void; onOpenLedger?: () => void}) {
  const card = spot.card;
  const back = <BackChip onBack={onBack} label={backLabel} />;

  if (card.kind === 'machine') {
    const m = workshop.machines.find(x => x.model === card.model) ?? workshop.machines[0];
    return (
      <div className="room-stack" key={spot.id}>
        <article className="artifact-card artifact-card--dark" style={{transform: 'rotate(-1.2deg)'}}>
          <p className="caps">HIGHLAND PARK {m.model} · {m.size.toUpperCase()}</p>
          <h2 className="display">{workshop.headline}</h2>
          <p className="artifact-card__sub">{workshop.subhead}</p>
          {workshop.video && (
            <figure className="workshop-visual">
              <video src={workshop.video} poster={workshop.visual.src} muted loop playsInline autoPlay preload="none" />
            </figure>
          )}
          <p>{workshop.intro}</p>
          <dl className="spec-grid spec-grid--single">
            <div>
              <dt className="caps">THIS ARBOR</dt>
              <dd>{m.wheels}</dd>
              <dd>{m.motor}</dd>
            </div>
          </dl>
          <a className="hairline-link" href={workshop.cta.href}>{workshop.cta.label}</a>
        </article>
        {back}
      </div>
    );
  }

  if (card.kind === 'stages') {
    return (
      <div className="room-stack" key={spot.id}>
        <article className="artifact-card artifact-card--paper" style={{transform: 'rotate(0.9deg)'}}>
          <p className="caps">{workshopCards.stages.stamp}</p>
          <h2 className="display">{workshopCards.stages.title}</h2>
          <ol className="stage-list stage-list--ink">
            {workshop.stages.map(s => (
              <li key={s.n}><span className="caps">{s.n} · {s.title.toUpperCase()}</span><span>{s.text}</span></li>
            ))}
          </ol>
          <a className="hairline-link hairline-link--ink" href={workshop.cta.href}>{workshop.cta.label}</a>
        </article>
        {back}
      </div>
    );
  }

  if (card.kind === 'uv') {
    const c = workshopCards.uv;
    return (
      <div className="room-stack" key={spot.id}>
        <article className="artifact-card artifact-card--dark" style={{transform: 'rotate(-0.9deg)'}}>
          <p className="caps">{c.stamp}</p>
          <h2 className="display">{c.title}</h2>
          <p>{c.text}</p>
          <UvCycle images={c.images} />
          <a className="hairline-link" href={workshop.cta.href}>{workshop.cta.label}</a>
        </article>
        {back}
      </div>
    );
  }

  if (card.kind === 'treatment') {
    const c = workshopCards.treatment;
    return (
      <div className="room-stack" key={spot.id}>
        <article className="artifact-card artifact-card--paper" style={{transform: 'rotate(1deg)'}}>
          <p className="caps">{c.stamp}</p>
          <h2 className="display">{c.title}</h2>
          <p>{c.text}</p>
          <p className="caps">{c.label}</p>
          <a className="hairline-link hairline-link--ink" href={workshop.cta.href}>{workshop.cta.label}</a>
        </article>
        {back}
      </div>
    );
  }

  if (card.kind === 'hq-music') {
    const c = turntable;
    return (
      <div className="room-stack" key={spot.id}>
        <article className="artifact-card artifact-card--paper" style={{transform: 'rotate(0.9deg)'}}>
          <h2 className="display">{c.title}</h2>
          <ul className="spin-list">
            {c.spins.map(spin => <SpinRow key={spin.who} spin={spin} />)}
          </ul>
        </article>
        {back}
      </div>
    );
  }

  if (card.kind === 'brewing') {
    return (
      <div className="room-stack" key={spot.id}>
        <SignUpCard copy={hqCards.fridge.brewing} />
        {back}
      </div>
    );
  }

  if (card.kind === 'signup') {
    return (
      <div className="room-stack" key={spot.id}>
        <SignUpCard />
        {back}
      </div>
    );
  }

  if (card.kind === 'hq-partners') {
    const c = hqCards.partners;
    return (
      <div className="room-stack" key={spot.id}>
        <article className="artifact-card artifact-card--dark" style={{transform: 'rotate(0.8deg)'}}>
          <p className="caps">{c.stamp}</p>
          <h2 className="display">{c.title}</h2>
          <dl className="label-list">
            {c.partners.map(x => (
              <div key={x.name}>
                <dt>{x.name}</dt>
                <dd className="caps">{x.role}</dd>
                {(x.link || x.code) && (
                  <dd className="label-list__action">
                    {x.link && <LinkOrPending link={x.link} />}
                    {x.code && <CodeChip code={x.code} />}
                  </dd>
                )}
              </div>
            ))}
          </dl>
          <p className="artifact-card__note">{affiliates.disclosure}</p>
          <p className="caps">{c.contactTitle}</p>
          <span className="hairline-link hairline-link--pending" aria-disabled="true">{c.pending}</span>
        </article>
        {back}
      </div>
    );
  }

  if (card.kind === 'kit') {
    const c = shedCards.kit;
    return (
      <div className="room-stack" key={spot.id}>
        <article className="artifact-card artifact-card--dark" style={{transform: 'rotate(-0.8deg)'}}>
          <p className="caps">{c.stamp}</p>
          <h2 className="display">{c.title}</h2>
          <p>{c.text}</p>
          <p className="caps">{c.noteLabel}</p>
          <p className="margin-note">{c.note}</p>
          {onOpenLedger && <button type="button" className="hairline-link" onClick={onOpenLedger}>{c.ledger} →</button>}
        </article>
        {back}
      </div>
    );
  }

  if (card.kind === 'map') {
    const c = shedCards.map;
    return (
      <div className="room-stack" key={spot.id}>
        <article className="artifact-card artifact-card--paper" style={{transform: 'rotate(1deg)'}}>
          <p className="caps">{c.stamp}</p>
          <h2 className="display">{c.title}</h2>
          <p>{c.text}</p>
          {c.file
            ? <a className="hairline-link hairline-link--ink" href={c.file} download>{c.download} ↓</a>
            : <span className="hairline-link hairline-link--ink hairline-link--pending" aria-disabled="true">{c.pending}</span>}
        </article>
        {back}
      </div>
    );
  }

  if (card.kind === 'huts') {
    const c = shedCards.huts;
    return (
      <div className="room-stack" key={spot.id}>
        <article className="artifact-card artifact-card--paper" style={{transform: 'rotate(-0.7deg)'}}>
          <p className="caps">{c.stamp}</p>
          <h2 className="display">{c.title}</h2>
          <p>{c.text}</p>
          <div className="artifact-card__actions">
            {onOpenLedger && <button type="button" className="hairline-link hairline-link--ink" onClick={onOpenLedger}>{c.ledger} →</button>}
            <a className="hairline-link hairline-link--ink" href={shed.link.href}>{shed.link.label}</a>
          </div>
        </article>
        {back}
      </div>
    );
  }

  // The HQ screen opens the home panel and the fridge opens full screen, instead of a card.
  if (card.kind === 'hq-screen' || card.kind === 'hq-fridge') return null;

  const entry = ledger.find(e => e.id === card.entry) ?? ledger[0];
  return (
    <div className="room-stack room-stack--plate" key={spot.id}>
      <div className="room-stack__pair">
        <Portrait entry={entry} />
        <article className="artifact-card artifact-card--paper" style={{transform: 'rotate(-0.8deg)'}}>
          <p className="caps">{entry.stamp}</p>
          <h2 className="display">{entry.title}</h2>
          <p>{entry.text}</p>
          <p className="margin-note">{entry.margin}</p>
          <a className="hairline-link hairline-link--ink" href={shed.link.href}>{shed.link.label}</a>
        </article>
      </div>
      {back}
    </div>
  );
}

function UvCycle({images}: {images: readonly {src: string; alt: string}[]}) {
  const [i, setI] = useState(0);
  const im = images[i % images.length];
  return (
    <figure className="uv-cycle">
      <button type="button" className="uv-cycle__btn" onClick={() => setI(n => (n + 1) % images.length)} aria-label="Next fluorescence image">
        <img src={im.src} alt={im.alt} loading="lazy" decoding="async" />
      </button>
      <figcaption className="caps">{i % images.length + 1} / {images.length} · TAP FOR THE NEXT SAMPLE</figcaption>
    </figure>
  );
}

