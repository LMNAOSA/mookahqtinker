'use client';

import {useEffect, useRef, useState, type CSSProperties, type MouseEvent} from 'react';
import {useRouter} from 'next/navigation';
import type {CatalogResult, CatalogStone} from '../../lib/stones';
import {AcquireButton} from './AcquireButton';
import {ShowroomHall} from './ShowroomHall';
import {NO_PICK, describePick, isEmptyPick, matches, pad, type Pick} from './pick';
import '../brand-tokens.css';
import './stones.css';

const BASIN = 'Diagnostic Eromanga Basin Attribution';

// Each stone is set down by hand: a fixed tilt and drop per position, so the
// showroom reads as objects laid on obsidian, never as a product grid.
const TILT = [-2.4, 1.8, -1.1, 2.6, -1.8, 0.9, -2.9, 1.4];
const DROP = [0, 64, 22, 88, 10, 48, 30, 72];
/** How long the push-in and paper sweep run before the stone page takes over. */
const OPEN_MS = 760;
/** Tells the stone page to sweep the ledger sheet away as it arrives. */
export const SHEET_KEY = 'mooka:sheet';

const sized = (url: string, w: number) => url + (url.includes('?') ? '&' : '?') + 'width=' + w;

function Artifact({stone, n, slot, opening, onOpen}: {stone: CatalogStone; n: number; slot: number; opening: boolean; onOpen: (e: MouseEvent<HTMLAnchorElement>, href: string) => void}) {
  const video = useRef<HTMLVideoElement>(null);
  const router = useRouter();
  const href = `/stones/${stone.handle}`;
  const style = {'--tilt': `${TILT[slot % TILT.length]}deg`, '--drop': `${DROP[slot % DROP.length]}px`, '--i': slot} as CSSProperties;
  return (
    <li
      className="artifact"
      data-opening={opening || undefined}
      style={style}
      onMouseEnter={() => { router.prefetch(href); void video.current?.play().catch(() => {}); }}
      onMouseLeave={() => { video.current?.pause(); }}
    >
      <a className="artifact__print" href={href} onClick={e => onOpen(e, href)} aria-label={`${stone.title}, inspect the stone`}>
        <span className="artifact__plate">
          {stone.image ? <img src={sized(stone.image.url, 720)} alt="" loading={slot < 3 ? 'eager' : 'lazy'} /> : <span className="artifact__empty caps">Photograph to come</span>}
          {stone.daylightVideo && <video ref={video} src={stone.daylightVideo} muted loop playsInline preload="none" />}
        </span>
        <span className="artifact__caption">
          <span className="caps">№ {pad(n)}</span>
          <span className="caps">{stone.dimensions ? `${stone.dimensions} mm` : 'L × W × D to be recorded'}</span>
        </span>
      </a>
      <div className="artifact__label">
        <h2 className="artifact__title display"><a href={href} onClick={e => onOpen(e, href)}>{stone.title}</a></h2>
        <p className="artifact__line caps">{[stone.variety, stone.bodyTone, stone.carats && `${stone.carats} ct`].filter(Boolean).join(' · ') || 'Variety to be recorded'}</p>
        <p className="artifact__plain">{stone.treatment ?? 'Treatment status pending'}</p>
        <p className="artifact__plain artifact__origin">{stone.origin ?? BASIN}</p>
        <div className="artifact__trade">
          <span className="artifact__price display">{stone.price}</span>
          {stone.available && stone.variantId
            ? <AcquireButton variantId={stone.variantId} />
            : <a className="artifact__view caps" href={href} onClick={e => onOpen(e, href)}>Inspect the stone →</a>}
        </div>
      </div>
    </li>
  );
}

export function StoneCatalog({stones, source}: CatalogResult) {
  const router = useRouter();
  // One set of choices, made in the showroom case and applied to the table below.
  const [pick, setPick] = useState<Pick>(NO_PICK);
  const [caseOpen, setCaseOpen] = useState(false);
  const [opening, setOpening] = useState<string | null>(null);
  const timer = useRef<number>(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const shown = stones.filter(s => matches(s, pick));

  function backToCase() {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({top: 0, behavior: still ? 'auto' : 'smooth'});
    setCaseOpen(true);
  }

  // Same grammar as a room opening in the yard: the print is pushed in to the
  // centre and straightened, everything else defocuses, a ledger sheet sweeps
  // up behind it, then the stone page takes over.
  function open(e: MouseEvent<HTMLAnchorElement>, href: string) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    if (opening) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { router.push(href); return; }
    const item = e.currentTarget.closest('.artifact') as HTMLElement | null;
    const print = item?.querySelector('.artifact__print') as HTMLElement | null;
    if (item && print) {
      const r = print.getBoundingClientRect();
      const target = Math.min(window.innerWidth * 0.62, window.innerHeight * 0.58);
      item.style.setProperty('--dx', `${window.innerWidth / 2 - (r.left + r.width / 2)}px`);
      item.style.setProperty('--dy', `${window.innerHeight * 0.46 - (r.top + r.height / 2)}px`);
      item.style.setProperty('--zoom', String(Math.max(1, target / r.width)));
    }
    router.prefetch(href);
    try { sessionStorage.setItem(SHEET_KEY, '1'); } catch {}
    setOpening(href);
    timer.current = window.setTimeout(() => router.push(href), OPEN_MS);
  }

  return (
    <main className="showroom" data-opening={opening ? true : undefined}>
      <ShowroomHall stones={stones} source={source} pick={pick} onPick={setPick} open={caseOpen} onOpen={setCaseOpen} />
      <div className="showroom__light" aria-hidden="true" />
      <header className="showroom__head" id="register" tabIndex={-1}>
        <p className="showroom__kicker caps">On the table</p>
        <h2 className="showroom__title display">The Stone Register</h2>
        <p className="showroom__terms caps">
          <span>Exact L × W × D mm</span>
          <span>Treatment in plain English</span>
          <span>30-day inspection guarantee</span>
        </p>
      </header>

      <section className="sorter" aria-label="Your choices from the case">
        <p className="sorter__status caps" aria-live="polite">
          <span>{pad(shown.length)} of {pad(stones.length)} on the table</span>
          {!isEmptyPick(pick) && <span className="sorter__pick">{describePick(pick)}</span>}
        </p>
        <p className="sorter__actions">
          <button type="button" className="sorter__clear caps" onClick={backToCase}>{isEmptyPick(pick) ? 'Choose from the case ↑' : 'Change in the case ↑'}</button>
          {!isEmptyPick(pick) && <button type="button" className="sorter__clear caps" onClick={() => setPick(NO_PICK)}>Clear</button>}
        </p>
      </section>

      {source === 'demo' && <p className="showroom__notice caps">Preview · demonstration entries only · purchases disabled</p>}
      {source === 'offline' && <p className="showroom__notice caps">The register is temporarily unavailable</p>}

      <ol className="table" aria-label="Stones">
        {shown.map((s, i) => <Artifact key={s.id} stone={s} n={stones.indexOf(s) + 1 || i + 1} slot={i} opening={opening === `/stones/${s.handle}`} onOpen={open} />)}
      </ol>
      {shown.length === 0 && source !== 'offline' && <p className="showroom__notice caps">{stones.length ? 'Nothing on the table matches these choices' : 'No stones on the table yet'}</p>}

      <div className="showroom__sheet" aria-hidden="true" />
    </main>
  );
}
