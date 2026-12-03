'use client';

import {useEffect, useRef, type KeyboardEvent, type MouseEvent} from 'react';
import type {CatalogResult} from '../../lib/stones';
import {BODY_TONES, BRIGHTNESS, BRIGHTNESS_REFERENCE, COLOUR_CHIP, PLAY_COLOURS, TONE_GREY, type PlayColour} from '../../lib/grading';
import {countWith, isEmptyPick, matches, pad, type Pick} from './pick';

// Looking into the glass case: choose by opal type, body tone, brightness and
// colour, and the stones that match are listed right here, with a live count.
// Every option shows how many stones it would leave, so nobody walks into an
// empty choice blind. N1–N9 and B1–B5 are the standard opal-trade references.

export const VARIETIES = ['Black', 'Crystal', 'Jelly', 'Hard Matrix', 'Rainbow Matrix'] as const;

/** Stones listed in the case itself; the rest are a tap away on the table below. */
const SHOW = 3;

const sized = (url: string, w: number) => url + (url.includes('?') ? '&' : '?') + 'width=' + w;

type Props = CatalogResult & {
  pick: Pick;
  onPick: (next: Pick) => void;
  onClose: () => void;
  onSeeTable: (e: MouseEvent<HTMLAnchorElement>) => void;
};

export function CaseChooser({stones, source, pick, onPick, onClose, onSeeTable}: Props) {
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => { head.current?.focus({preventScroll: true}); }, []);

  const shown = stones.filter(s => matches(s, pick));
  const toggleColour = (c: PlayColour) =>
    onPick({...pick, colours: pick.colours.includes(c) ? pick.colours.filter(x => x !== c) : PLAY_COLOURS.filter(x => x === c || pick.colours.includes(x))});
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };

  let empty: string | null = null;
  if (source === 'offline') empty = 'The register is temporarily unavailable. The case will fill again once it is back.';
  else if (stones.length === 0) empty = 'No stones are in the case yet.';
  else if (shown.length === 0) empty = 'Nothing in the case matches all of these. Take a choice away to see more. A stone with no grade recorded is never listed under that grade.';

  return (
    <aside className="case" aria-labelledby="case-title" onKeyDown={onKey}>
      <header className="case__head">
        <h2 id="case-title" ref={head} tabIndex={-1} className="caps">Look into the case</h2>
        <button type="button" className="case__close" onClick={onClose} aria-label="Close the case">×</button>
      </header>

      <p className="case__count" aria-live="polite">
        <span className="display">{pad(shown.length)}</span>
        <span className="caps">{shown.length === 1 ? 'stone matches' : 'stones match'}{source === 'demo' ? ' · test entries' : ''}</span>
      </p>

      <section className="case__results" aria-label="Stones that match">
        {empty
          ? <p className="case__empty">{empty}</p>
          : <ol>
              {shown.slice(0, SHOW).map(s => (
                <li key={s.id}>
                  <a href={`/stones/${s.handle}`} className="case__stone">
                    <span className="case__thumb">{s.image ? <img src={sized(s.image.url, 160)} alt="" loading="lazy" decoding="async" /> : null}</span>
                    <span className="case__meta">
                      <span className="case__name display">{s.title}</span>
                      <span className="caps">{[s.variety, s.bodyTone, s.brightness].filter(Boolean).join(' · ') || 'Grades to be recorded'}</span>
                    </span>
                    <span className="case__price display">{s.price}</span>
                  </a>
                </li>
              ))}
            </ol>}
        {!empty && shown.length > SHOW && (
          <a className="case__more caps" href="#register" onClick={onSeeTable}>{pad(shown.length - SHOW)} more on the table <span aria-hidden="true">↓</span></a>
        )}
      </section>

      <fieldset className="case__set">
        <legend className="caps">Opal type</legend>
        <div className="case__types">
          {VARIETIES.map(v => {
            const on = pick.variety === v;
            const n = countWith(stones, pick, {variety: v});
            return (
              <button key={v} type="button" className="case__type" aria-pressed={on} data-empty={n === 0 && !on ? 'true' : undefined} onClick={() => onPick({...pick, variety: on ? null : v})}>
                <span className="display">{v}</span>
                <span className="caps">{pad(n)}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="case__set">
        <legend className="caps">Body tone <span>N1 black · N9 white</span></legend>
        <div className="case__tones">
          {BODY_TONES.map(t => {
            const on = pick.tone === t;
            const n = countWith(stones, pick, {tone: t});
            return (
              <button key={t} type="button" className="case__tone" aria-pressed={on} data-empty={n === 0 && !on ? 'true' : undefined} onClick={() => onPick({...pick, tone: on ? null : t})} aria-label={`${t}, ${n} ${n === 1 ? 'stone' : 'stones'}`}>
                <span className="case__swatch" style={{background: TONE_GREY[t]}} aria-hidden="true" />
                <span className="caps" aria-hidden="true">{t}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="case__set">
        <legend className="caps">Brightness <span>B1 subdued · B5 vivid</span></legend>
        <div className="case__bright">
          {BRIGHTNESS.map((b, i) => {
            const on = pick.brightness === b;
            const n = countWith(stones, pick, {brightness: b});
            return (
              <button key={b} type="button" className="case__b" style={{'--step': i} as React.CSSProperties} aria-pressed={on} data-empty={n === 0 && !on ? 'true' : undefined} onClick={() => onPick({...pick, brightness: on ? null : b})} aria-label={`${b} ${BRIGHTNESS_REFERENCE[b].term}, ${n} ${n === 1 ? 'stone' : 'stones'}`}>
                <span className="case__bar" aria-hidden="true" />
                <span className="caps" aria-hidden="true">{b}</span>
              </button>
            );
          })}
        </div>
        <p className="case__term">{pick.brightness ? `${pick.brightness} · ${BRIGHTNESS_REFERENCE[pick.brightness].term}. ${BRIGHTNESS_REFERENCE[pick.brightness].definition}` : 'Choose a grade to see what it means.'}</p>
      </fieldset>

      <fieldset className="case__set">
        <legend className="caps">Colour <span>choose one or more</span></legend>
        <div className="case__colours">
          {PLAY_COLOURS.map(c => {
            const on = pick.colours.includes(c);
            const n = countWith(stones, pick, {colours: on ? pick.colours : [...pick.colours, c]});
            return (
              <button key={c} type="button" className="case__colour" aria-pressed={on} data-empty={n === 0 && !on ? 'true' : undefined} onClick={() => toggleColour(c)} aria-label={`${c}, ${n} ${n === 1 ? 'stone' : 'stones'}`}>
                <span className="case__dot" style={{background: COLOUR_CHIP[c]}} aria-hidden="true" />
                <span aria-hidden="true">{c}</span>
              </button>
            );
          })}
        </div>
      </fieldset>


      <footer className="case__foot">
        <button type="button" className="case__clear caps" disabled={isEmptyPick(pick)} onClick={() => onPick({variety: null, tone: null, brightness: null, colours: []})}>Clear all</button>
        <a className="case__table caps" href="#register" onClick={onSeeTable}>See them on the table <span aria-hidden="true">↓</span></a>
      </footer>
    </aside>
  );
}
