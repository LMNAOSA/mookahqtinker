'use client';

import {useEffect, useRef, useState} from 'react';
import type {KeyboardEvent} from 'react';
import {hqHome, socials} from '../../lib/compound-content';
import type {HqLink, HqTile, HqTileId, PartnerCode} from '../../lib/compound-content';
import {andamookaClock} from '../../lib/andamooka-sun';
import {HqIcon} from './HqIcons';
import {SocialMark} from './SocialMarks';
import {SCENE_SRC} from './compound-view';
import './hq-screen.css';

// The big screen on the HQ veranda. In the room it powers on and shows the home
// screen in miniature (HqTv); touched, the view goes into it and the full home
// panel opens (HqHome): a row of tiles with the chosen tile's detail above, like
// a TV home screen. Arrow keys move along the row, as on a remote.
// Like Apple TV, the panel sits on a full-bleed picture that changes with the
// chosen tile and drifts slowly. Only plates already on the site are used, and a
// plain room plate is swapped for its dusk or night version to match the hour.

type Light = 'day' | 'dusk' | 'night';
const LIGHT_WORD: Record<Light, string> = {day: 'Day', dusk: 'Dusk', night: 'Night'};
const pad = (n: number) => String(n).padStart(2, '0');
/** The six tiles the screen shows in miniature from across the room. */
const MINI: readonly HqTileId[] = ['tv', 'live', 'boys', 'news', 'partners', 'contact'];

/** A room plate in the light of the hour: hq-1600 becomes hq-dusk-1600 at dusk. */
function inLight(src: string, light: Light) {
  if (light === 'day') return src;
  const m = src.match(/^(\/compound\/rooms\/[a-z]+)-1600\.webp$/);
  return m ? `${m[1]}-${light}-1600.webp` : src;
}

/** Andamooka time, refreshed every half minute while mounted. */
function useClock() {
  const [now, setNow] = useState<string | null>(null);
  useEffect(() => {
    const tick = () => setNow(andamookaClock(new Date()));
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

type Rect = {x: number; y: number; w: number; h: number};

/** The screen in the plate: powers on with the room, cycles a few lines, opens the home panel. */
export function HqTv({rect, onOpen, hidden}: {rect: Rect; onOpen: () => void; hidden?: boolean}) {
  const now = useClock();
  const lines = now ? [...hqHome.ticker, `ANDAMOOKA · ${now}`] : hqHome.ticker;
  return (
    <button
      type="button"
      className="hq-tv"
      data-hidden={hidden ? 'true' : undefined}
      style={{left: `${rect.x * 100}%`, top: `${rect.y * 100}%`, width: `${rect.w * 100}%`, height: `${rect.h * 100}%`}}
      onClick={onOpen}
      aria-label="Turn to the big screen: the Mooka Boys HQ home panel"
      aria-haspopup="dialog"
    >
      <span className="hq-tv__glass" aria-hidden="true">
        {/* The yard, already loaded by the time anyone reaches HQ, as the screen's wallpaper. */}
        <img className="hq-tv__wall" src={SCENE_SRC} alt="" decoding="async" draggable={false} />
        <span className="hq-tv__brand">
          <img src="/compound/hq/m-120.webp" alt="" width={60} height={66} draggable={false} />
          <span className="hq-tv__name">{hqHome.title}</span>
        </span>
        <span className="hq-tv__ticker" style={{'--n': lines.length} as React.CSSProperties}>
          {lines.map((l, k) => <span key={l} style={{'--k': k} as React.CSSProperties}>{l}</span>)}
        </span>
        <span className="hq-tv__row">
          {MINI.map(id => hqHome.tiles.find(t => t.id === id)).filter((t): t is HqTile => Boolean(t)).map(t => (
            <span key={t.id} className="hq-tv__tile"><HqIcon id={t.id} className="hq-tv__icon" />{t.title}</span>
          ))}
        </span>
      </span>
    </button>
  );
}

export function LinkOrPending({link, ink}: {link: HqLink; ink?: boolean}) {
  const cls = `hairline-link${ink ? ' hairline-link--ink' : ''}`;
  if (!link.href) return <span className={`${cls} hairline-link--pending`} aria-disabled="true">{link.pending ?? 'To come'}</span>;
  const external = /^https?:/.test(link.href);
  const rel = link.sponsored ? 'sponsored noopener' : 'noreferrer';
  return (
    <a className={cls} href={link.href} {...(external ? {target: '_blank', rel} : {})}>
      {link.label}{link.href.startsWith('mailto:') ? '' : ' →'}
    </a>
  );
}

/** A discount code with a copy button, and a link to where it is used. Following the
 *  link copies the code first, so it is ready to paste at checkout. The code stays
 *  visible if copying is not allowed. */
export function CodeChip({code, ink}: {code: PartnerCode; ink?: boolean}) {
  const [said, setSaid] = useState<string | null>(null);
  const copy = async (message: string) => {
    try {
      await navigator.clipboard.writeText(code.value);
      setSaid(message);
      window.setTimeout(() => setSaid(null), 3500);
    } catch { /* clipboard blocked: the code is on screen to type */ }
  };
  return (
    <span className="code-wrap">
      <span className={`code-chip${ink ? ' code-chip--ink' : ''}`}>
        <span className="code-chip__offer">{code.offer} with code</span>
        <span className="code-chip__value">{code.value}</span>
        <button type="button" className="code-chip__copy" onClick={() => copy('Copied')} aria-label={`Copy the code ${code.value}`}>
          {said === 'Copied' ? 'Copied' : 'Copy'}
        </button>
      </span>
      {code.href && (
        <a
          className={`hairline-link${ink ? ' hairline-link--ink' : ''}`}
          href={code.href}
          target="_blank"
          rel="noopener"
          onClick={() => { void copy('Code copied, paste at checkout'); }}
        >
          Go to {code.site ?? 'site'} →
        </a>
      )}
      <span className="code-wrap__said" role="status">{said && said !== 'Copied' ? said : ''}</span>
    </span>
  );
}

function Detail({tile}: {tile: HqTile}) {
  return (
    <>
      <p className="caps hq-home__kicker">{tile.kicker}</p>
      <h3 className="hq-home__title">{tile.title}</h3>
      <p className="hq-home__text">{tile.text}</p>
      {tile.rows && (
        <dl className="hq-home__rows">
          {tile.rows.map(r => (
            <div key={r.name}>
              <dt>{r.logo ? <img className="hq-home__logo" src={r.logo} alt={r.name} draggable={false} /> : r.name}</dt>
              <dd>
                {r.role && <span className="caps">{r.role}</span>}
                {r.link && <LinkOrPending link={r.link} />}
                {r.code && <CodeChip code={r.code} />}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {tile.socials && <SocialRow />}
      {tile.links && tile.links.length > 0 && (
        <div className="hq-home__links">
          {tile.links.map(l => <LinkOrPending key={l.label} link={l} />)}
        </div>
      )}
      {tile.note && <p className="hq-home__note">{tile.note}</p>}
    </>
  );
}

/** TikTok, Facebook, YouTube, Cameo and Instagram: the official mark, the name and a button.
 *  A channel without its URL yet shows a "Coming soon" button that goes nowhere. */
export function SocialRow({ink}: {ink?: boolean}) {
  return (
    <ul className={`social-row${ink ? ' social-row--ink' : ''}`} aria-label="Mooka Boys socials">
      {socials.map(s => (
        <li key={s.id} className="social-row__item" data-social={s.id}>
          <SocialMark id={s.id} name={s.name} className="social-row__mark" />
          <span className="social-row__name">{s.name}</span>
          {s.href
            ? <a className="social-row__btn" href={s.href} target="_blank" rel="noopener noreferrer">Follow<span className="sr-only"> Mooka Boys on {s.name}</span></a>
            : <span className="social-row__btn social-row__btn--soon" aria-disabled="true">Coming soon</span>}
        </li>
      ))}
    </ul>
  );
}

/** The full-bleed picture behind the panel. The new picture fades in over the last one. */
function Backdrop({src, light}: {src: string; light: Light}) {
  const [layers, setLayers] = useState<string[]>([src]);
  useEffect(() => {
    setLayers(l => (l[l.length - 1] === src ? l : [...l.slice(-1), src]));
  }, [src]);
  return (
    <div className="hq-home__backdrop" data-light={light} aria-hidden="true">
      {layers.map(s => <img key={s} className="hq-home__wall" src={s} alt="" decoding="async" draggable={false} />)}
    </div>
  );
}

/** The full home panel, opened from the wall screen. */
export function HqHome({onClose, light}: {onClose: () => void; light: Light}) {
  const tiles = hqHome.tiles;
  const [active, setActive] = useState<HqTileId>(tiles[0].id);
  const tileRefs = useRef<Partial<Record<HqTileId, HTMLButtonElement | null>>>({});
  const shelf = useRef<HTMLDivElement>(null);
  const now = useClock();
  const tile = tiles.find(t => t.id === active) ?? tiles[0];

  // Focus the first tile when the screen opens, as a remote would land.
  useEffect(() => { tileRefs.current[tiles[0].id]?.focus({preventScroll: true}); }, [tiles]);

  const move = (to: number) => {
    const t = tiles[(to + tiles.length) % tiles.length];
    setActive(t.id);
    const el = tileRefs.current[t.id];
    el?.focus({preventScroll: true});
    el?.scrollIntoView({block: 'nearest', inline: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = tiles.findIndex(t => t.id === active);
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); move(i + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); move(i - 1); }
    else if (e.key === 'Home') { e.preventDefault(); move(0); }
    else if (e.key === 'End') { e.preventDefault(); move(tiles.length - 1); }
  };
  const choose = (id: HqTileId) => {
    setActive(id);
    // On a phone the detail sits above the tiles: bring it into view.
    if (window.matchMedia('(max-width: 767px)').matches) shelf.current?.scrollIntoView({block: 'start', behavior: 'smooth'});
  };

  return (
    <section className="hq-home" aria-label="Mooka Boys HQ home" data-light={light}>
      <Backdrop src={inLight(tile.art, light)} light={light} />
      <header className="hq-home__bar">
        <span className="hq-home__brand">
          <img src="/compound/hq/m-120.webp" alt="" width={24} height={26} draggable={false} />
          <span className="hq-home__name">{hqHome.title}</span>
        </span>
        <span className="caps hq-home__clock">{now ? `Andamooka · ${now} · ${LIGHT_WORD[light]}` : 'Andamooka'}</span>
        <button type="button" className="room-close caps hq-home__back" onClick={onClose}>
          <span aria-hidden="true">←</span> Back to HQ
        </button>
      </header>

      <div ref={shelf} className="hq-home__shelf" id="hq-home-detail" role="tabpanel" aria-labelledby={`hq-tile-${tile.id}`}>
        <div className="hq-home__detail" key={tile.id}>
          <Detail tile={tile} />
        </div>
      </div>

      <div className="hq-home__row" role="tablist" aria-label="HQ home" aria-orientation="horizontal" onKeyDown={onKey}>
        {tiles.map((t, i) => {
          const on = t.id === active;
          return (
            <button
              key={t.id}
              ref={el => { tileRefs.current[t.id] = el; }}
              id={`hq-tile-${t.id}`}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls="hq-home-detail"
              tabIndex={on ? 0 : -1}
              className="hq-home__tile"
              data-tile={t.id}
              onClick={() => choose(t.id)}
              onFocus={() => setActive(t.id)}
            >
              <span className="hq-home__top" aria-hidden="true">
                <HqIcon id={t.id} className="hq-home__icon" />
                <span className="hq-home__num">{pad(i + 1)}</span>
              </span>
              <span className="hq-home__tilename">{t.title}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
