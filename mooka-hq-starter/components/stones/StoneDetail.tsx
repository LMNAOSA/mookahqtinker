'use client';

import {useLayoutEffect, useState} from 'react';
import type {StoneDetail as Detail} from '../../lib/stones';
import {AcquireButton} from './AcquireButton';
import {GradingPanel} from './GradingPanel';
import {BRIGHTNESS_REFERENCE, hasGrading} from '../../lib/grading';
import {PeelBack} from './PeelBack';
import {YardLink} from './YardLink';
import '../brand-tokens.css';
import './stones.css';
import './pdp.css';

// The stone page reads in one direction, like standing at the counter:
//   1. the stone itself (photographs, Studio and Outdoor Daylight video, in hand)
//   2. what it is and what it costs
//   3. the two facts that matter before buying (size, treatment), the guarantee
//      and then the buy action
//   4. the bench notes, then the remaining facts, each shown once
// Below the fold: the opt-in peel-back (CLAUDE.md keeps it directly below the
// fold), then the grading reference. Anything not yet recorded is either left
// out (weight, variety, grading) or, where CLAUDE.md requires it above the fold
// (size, treatment, video, hand-scale), named plainly as still to come.

/** Set by the showroom as a stone opens (see StoneCatalog). */
const SHEET_KEY = 'mooka:sheet';
const BASIN = 'Diagnostic Eromanga Basin Attribution';
const ENQUIRY = 'opalparcels@mookaboys.com.au';
const sized = (url: string, w: number) => url + (url.includes('?') ? '&' : '?') + 'width=' + w;

type Media =
  | {key: string; kind: 'video'; light: 'Studio' | 'Outdoor Daylight'; src: string | null}
  | {key: string; kind: 'hand'; img: {url: string; alt: string} | null}
  | {key: string; kind: 'photo'; img: {url: string; alt: string}; n: number};

const ready = (m: Media) => (m.kind === 'video' ? Boolean(m.src) : m.kind === 'hand' ? Boolean(m.img) : true);

function caption(m: Media, photos: number) {
  if (m.kind === 'video') return m.src ? `${m.light} light · unedited video` : `${m.light} video · to come`;
  if (m.kind === 'hand') return m.img ? 'In hand · for scale' : 'Hand-scale photograph · to come';
  return photos > 1 ? `Photograph ${m.n} of ${photos}` : 'Photograph';
}

/** "$4,600.00" -> "$4,600". Cents are kept when they are not zero. */
const tidyPrice = (p: string) => p.replace(/\.00(?=\D*$)/, '');

function Gallery({stone}: {stone: Detail}) {
  const photos: Media[] = stone.images.map((img, i) => ({key: 'p' + i, kind: 'photo', img, n: i + 1}));
  const all: Media[] = [
    {key: 'studio', kind: 'video', light: 'Studio', src: stone.studioVideo},
    {key: 'daylight', kind: 'video', light: 'Outdoor Daylight', src: stone.daylightVideo},
    {key: 'hand', kind: 'hand', img: stone.handScale},
    ...photos,
  ];
  // What exists comes first; what is still to come sits at the end of the strip,
  // named honestly, instead of being printed over the stone.
  const items = [...all.filter(ready), ...all.filter(m => !ready(m))];
  const [current, setCurrent] = useState(items[0]?.key);
  const shown = items.find(m => m.key === current) ?? items[0];
  const poster = stone.image ? sized(stone.image.url, 1200) : undefined;

  return (
    <figure className="stage" aria-label={`${stone.title}, photographs and video`}>
      <div className="stage__frame">
        {shown?.kind === 'video' && shown.src ? (
          <video key={shown.src} src={shown.src} autoPlay muted loop playsInline preload="metadata" poster={poster} aria-label={`${shown.light} light video of ${stone.title}, unedited`} />
        ) : shown?.kind === 'photo' ? (
          <img key={shown.img.url} src={sized(shown.img.url, 1200)} alt={shown.img.alt} fetchPriority={shown.n === 1 ? 'high' : undefined} />
        ) : shown?.kind === 'hand' && shown.img ? (
          <img key={shown.img.url} src={sized(shown.img.url, 1200)} alt={shown.img.alt} />
        ) : (
          <p className="stage__empty caps">{shown ? caption(shown, photos.length) : 'Photographs to come'}</p>
        )}
      </div>
      <figcaption className="stage__caption caps" aria-live="polite">{shown ? caption(shown, photos.length) : ''}</figcaption>
      <ul className="stage__strip" aria-label="Views of this stone">
        {items.map(m => {
          const on = m.key === shown?.key;
          const label = caption(m, photos.length);
          const thumb = m.kind === 'photo' ? m.img.url : m.kind === 'hand' ? m.img?.url : m.src ? stone.image?.url : undefined;
          return (
            <li key={m.key}>
              <button type="button" className="stage__thumb" aria-pressed={on} aria-label={label} data-ready={ready(m)} onClick={() => setCurrent(m.key)}>
                {thumb && <img src={sized(thumb, 160)} alt="" loading="lazy" />}
                {m.kind !== 'photo' && (
                  <span className="stage__tag caps">{m.kind === 'video' ? (m.light === 'Studio' ? 'Studio' : 'Daylight') : 'In hand'}{!ready(m) && <><br />to come</>}</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </figure>
  );
}

export function StoneDetail({stone, source}: {stone: Detail; source: 'shopify' | 'demo'}) {
  const notes = stone.description.split(/\n{2,}/).map(p => p.trim()).filter(Boolean);
  const g = stone.grading;
  const graded = hasGrading(g);
  const kicker = [stone.variety ? `${stone.variety} opal` : null, stone.carats ? `${stone.carats} ct` : null].filter(Boolean).join(' · ');
  const price = tidyPrice(stone.price);
  const enquire = `mailto:${ENQUIRY}?subject=${encodeURIComponent(`Stone enquiry: ${stone.title} (${stone.handle})`)}`;
  // Arriving from the showroom, the ledger sheet that swept up there now sweeps
  // away to reveal the stone. A direct visit opens straight onto the stone.
  const [sheet, setSheet] = useState(false);
  useLayoutEffect(() => {
    try {
      if (!sessionStorage.getItem(SHEET_KEY)) return;
      sessionStorage.removeItem(SHEET_KEY);
    } catch { return; }
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) setSheet(true);
  }, []);

  return (
    <main className="register pdp" data-arrived={sheet || undefined}>
      {sheet && <div className="pdp__sheet" aria-hidden="true" onAnimationEnd={() => setSheet(false)} />}
      <nav className="register__rail pdp__rail caps" aria-label="Back">
        <a href="/stones#register">← <span className="pdp__long">Back to the </span>Showroom</a>
        <YardLink>↑ <span className="pdp__long">Up to the </span>Yard</YardLink>
        <span className="pdp__coords">30°27′S 137°10′E</span>
      </nav>

      <section className="pdp__fold">
        <Gallery stone={stone} />

        <div className="pdp__ledger">
          {kicker && <p className="pdp__kicker caps">{kicker}</p>}
          <h1 className="pdp__title display">{stone.title}</h1>
          <p className="pdp__price display">
            {price}{price.startsWith('$') && <span className="pdp__currency caps">AUD</span>}
          </p>

          <dl className="pdp__essentials">
            <div>
              <dt className="caps">Size · L × W × D</dt>
              <dd className={stone.dimensions ? 'pdp__dims caps' : 'pdp__missing'}>{stone.dimensions ? `${stone.dimensions} mm` : 'Measurement to come'}</dd>
            </div>
            <div>
              <dt className="caps">Treatment</dt>
              <dd className={stone.treatment ? 'pdp__plain' : 'pdp__missing'}>{stone.treatment ?? 'Not yet recorded'}</dd>
            </div>
          </dl>

          <p className="pdp__guarantee"><strong>30-day inspection guarantee.</strong><span className="pdp__long"> Look at it in hand, in your own light.</span></p>

          <div className="pdp__buy">
            {stone.available && stone.variantId
              ? <AcquireButton variantId={stone.variantId} className="pdp__acquire" />
              : <p className="pdp__unavailable caps">{source === 'demo' ? 'Demonstration entry · purchases disabled' : 'Not currently available'}</p>}
            <a className="pdp__enquire caps" href={enquire}>Ask about this stone</a>
          </div>

          {notes.length > 0 && (
            <div className="pdp__paper">
              <p className="caps">Bench notes</p>
              {notes.map((n, i) => <p key={i}>{n}</p>)}
            </div>
          )}

          <dl className="entry__specs pdp__specs">
            {stone.carats && <div><dt className="caps">Weight</dt><dd className="caps">{stone.carats} ct</dd></div>}
            {stone.variety && <div><dt className="caps">Variety</dt><dd className="caps">{stone.variety}</dd></div>}
            {graded && (
              <div>
                <dt className="caps">Grading</dt>
                <dd>
                  <a className="pdp__grade-link" href="#grading">
                    {g.bodyTone && <span className="caps" data-testid="grade-body-tone">{g.bodyTone}</span>}
                    {g.bodyTone && g.brightness && <span className="caps" aria-hidden="true"> · </span>}
                    {g.brightness && <span className="caps" data-testid="grade-brightness">{g.brightness}</span>}
                    {g.brightness && <span className="pdp__grade-term"> {BRIGHTNESS_REFERENCE[g.brightness].term}</span>}
                    {!g.bodyTone && !g.brightness && <span className="caps">Colour recorded</span>}
                    <span className="caps" aria-hidden="true"> ↓</span>
                  </a>
                </dd>
              </div>
            )}
            <div><dt className="caps">Origin</dt><dd className="entry__plain">{stone.origin ?? BASIN}</dd></div>
          </dl>
        </div>
      </section>

      <PeelBack origin={stone.origin} />

      <GradingPanel grading={g} testValues={source === 'demo'} summary={false} />
    </main>
  );
}
