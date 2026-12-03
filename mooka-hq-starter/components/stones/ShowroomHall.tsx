'use client';

import type {CSSProperties, MouseEvent} from 'react';
import type {CatalogResult} from '../../lib/stones';
import {YardLink} from './YardLink';
import {CaseChooser, VARIETIES} from './CaseChooser';
import type {Pick} from './pick';
import './hall.css';

// The Opal Showroom: the underground gallery from the early site, cut into the
// Andamooka rock, with the stones' glass case in the middle under the lit M.
// The shaft from the yard hands over on black and the room's lights come up.
// Each of the five trays is an opal type: touching one opens the case at that
// type, and the case (CaseChooser) narrows it down by body tone, brightness and
// colour, with the matching stones listed in place. The room steps back to make
// space for the case. Nothing here holds the page: it scrolls normally throughout.

/**
 * Where each tray sits, in % of the plate. x/y/w/h are the tray itself, the hit
 * box tiles the case so the trays are easy to tap, sx/sy is the track light above it.
 * Measured on public/stones/hall/hall-2560.webp (landscape) and hall-portrait-1440.webp.
 */
const TRAYS = [
  {land: {x: 34.0, y: 61.2, w: 5.8, h: 3.7, hit: 7.0, sx: 35.2}, port: {x: 31.4, y: 56.1, w: 6.9, h: 2.2, hit: 7.9, sx: 32.9}},
  {land: {x: 41.0, y: 61.2, w: 6.8, h: 3.7, hit: 8.0, sx: 44.6}, port: {x: 39.4, y: 56.1, w: 7.9, h: 2.2, hit: 9.3, sx: 43.7}},
  {land: {x: 50.0, y: 60.2, w: 9.4, h: 5.8, hit: 9.0, sx: 50.0}, port: {x: 50.0, y: 55.8, w: 11.0, h: 2.8, hit: 10.6, sx: 50.0}},
  {land: {x: 59.0, y: 61.2, w: 6.8, h: 3.7, hit: 8.0, sx: 55.7}, port: {x: 60.6, y: 56.1, w: 7.9, h: 2.2, hit: 9.3, sx: 56.4}},
  {land: {x: 65.9, y: 61.2, w: 5.8, h: 3.7, hit: 7.0, sx: 65.3}, port: {x: 68.7, y: 56.1, w: 6.9, h: 2.2, hit: 8.0, sx: 67.9}},
] as const;

const PORTRAIT = '(max-aspect-ratio: 4/5)';

function trayStyle(i: number): CSSProperties {
  const {land: l, port: p} = TRAYS[i];
  return {
    '--i': i,
    '--lx': `${l.x}%`, '--ly': `${l.y}%`, '--lw': `${l.w}%`, '--lh': `${l.h}%`, '--lhit': `${l.hit}%`, '--lsx': `${l.sx}%`,
    '--px': `${p.x}%`, '--py': `${p.y}%`, '--pw': `${p.w}%`, '--ph': `${p.h}%`, '--phit': `${p.hit}%`, '--psx': `${p.sx}%`,
  } as CSSProperties;
}

type Props = CatalogResult & {
  pick: Pick;
  onPick: (next: Pick) => void;
  open: boolean;
  onOpen: (open: boolean) => void;
};

export function ShowroomHall({stones, source, pick, onPick, open, onOpen}: Props) {
  // A plain anchor to #register works without JavaScript; with it, the move is
  // smooth unless the visitor has asked for reduced motion.
  function goRegister(e: MouseEvent<HTMLAnchorElement>) {
    const target = document.getElementById('register');
    if (!target || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({behavior: still ? 'auto' : 'smooth', block: 'start'});
    target.focus({preventScroll: true});
  }
  // Without JavaScript the tray still goes to the register; with it, the case opens at that type.
  function chooseTray(e: MouseEvent<HTMLAnchorElement>, variety: string) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onPick({...pick, variety: pick.variety === variety && open ? null : variety});
    onOpen(true);
  }

  return (
    <section className="hall" aria-labelledby="hall-title" data-open={open ? 'true' : undefined}>
      <div className="hall__plate">
        <picture>
          <source media={PORTRAIT} srcSet="/stones/hall/hall-portrait-900.webp 900w, /stones/hall/hall-portrait-1440.webp 1440w" sizes="100vw" />
          <img
            className="hall__img"
            src="/stones/hall/hall-1600.webp"
            srcSet="/stones/hall/hall-1600.webp 1600w, /stones/hall/hall-2560.webp 2560w"
            sizes="max(100vw, 179svh)"
            alt="The Opal Showroom below the dugout: walls of bare Andamooka rock, a lit M on a charred timber panel, dark timber shelves of old mining gear, and a glass case of five empty stone trays on a dark stone counter"
            fetchPriority="high"
            decoding="async"
            draggable={false}
          />
        </picture>
        <div className="hall__dark" aria-hidden="true" />
        <div className="hall__dim" aria-hidden="true" />
        <nav className="hall__trays" aria-label="The glass case">
          {/* Each slot covers the plate; the light and the label follow the tray's hit box as siblings. */}
          {VARIETIES.slice(0, TRAYS.length).map((variety, i) => (
            <div key={variety} className="hall__slot" style={trayStyle(i)} data-on={pick.variety === variety ? 'true' : undefined}>
              <a
                className="hall__tray"
                href="#register"
                onClick={e => chooseTray(e, variety)}
                aria-label={`${variety}: look into this tray`}
              />
              <span className="hall__beam" aria-hidden="true" />
              <span className="hall__pool" aria-hidden="true" />
              <span className="hall__label caps" aria-hidden="true">{variety}</span>
            </div>
          ))}
        </nav>
      </div>
      <div className="hall__vignette" aria-hidden="true" />

      <header className="hall__hud">
        <h1 id="hall-title" className="hall__title">OPAL SHOWROOM</h1>
        <YardLink className="hall__chip caps"><span aria-hidden="true">↑</span> Up to the yard</YardLink>
      </header>

      {!open && (
        <button type="button" className="hall__chip hall__enter caps" onClick={() => onOpen(true)}>
          Look into the case
        </button>
      )}

      {open && <CaseChooser stones={stones} source={source} pick={pick} onPick={onPick} onClose={() => onOpen(false)} onSeeTable={goRegister} />}
    </section>
  );
}
