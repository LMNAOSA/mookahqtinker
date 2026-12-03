'use client';

import {useState} from 'react';

const BASIN = 'Diagnostic Eromanga Basin Attribution';

// The 4-stage geological peel-back. Opt-in, directly below the fold, and
// driven only by buttons: it never takes over the page scroll.
const STRATA = [
  {n: '01', name: 'Gibber Surface', colour: '#7a4a32', text: 'A plain of wind-polished gibber stones. Nothing at the surface says what lies below.'},
  {n: '02', name: 'Kopi', colour: '#d9d0bd', text: 'The pale, soft, gypsum-rich layer. For a miner sinking a shaft, it marks the ground above the opal level.'},
  {n: '03', name: 'The "Concrete" Band', colour: '#8b8780', text: 'A hard quartzite boulder band the early miners called "concrete". Breaking through it by hand was the slowest part of the shaft.'},
  {n: '04', name: 'Bulldog Shale Contact', colour: '#3b3a37', text: 'The opal level. Andamooka opal is worked at the contact with the Bulldog Shale, within the Eromanga Basin.'},
] as const;

export function PeelBack({origin}: {origin: string | null}) {
  const [open, setOpen] = useState(false);
  const [depth, setDepth] = useState(0);
  const stage = STRATA[depth];
  return (
    <section className="peel" aria-label="Geological peel-back">
      {!open ? (
        <button type="button" className="peel__open" onClick={() => setOpen(true)}>
          <span className="caps">Optional · 4 stages</span>
          <span className="peel__invite display">Peel back the ground this stone came from</span>
          <span className="caps peel__arrow" aria-hidden="true">↓</span>
        </button>
      ) : (
        <div className="peel__body">
          <ol className="peel__column" aria-label="Strata, surface to opal level">
            {STRATA.map((s, i) => (
              <li key={s.n}>
                <button
                  type="button"
                  className="peel__layer"
                  aria-current={i === depth ? 'step' : undefined}
                  data-peeled={i < depth}
                  style={{background: s.colour}}
                  onClick={() => setDepth(i)}
                >
                  <span className="caps">{s.n}</span>
                  <span className="sr-only">{s.name}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="peel__text" aria-live="polite">
            <p className="caps">Stage {stage.n} of 04</p>
            <h2 className="display">{stage.name}</h2>
            <p>{stage.text}</p>
            {depth === STRATA.length - 1 && (
              <dl className="peel__origin">
                <div><dt className="caps">This stone</dt><dd>{origin ? origin : BASIN}</dd></div>
                <div><dt className="caps">Attribution</dt><dd className="caps">{origin ? 'Tier 1 · field and horizon recorded' : 'Tier 2 · basin level'}</dd></div>
              </dl>
            )}
            <div className="peel__nav">
              <button type="button" className="caps" disabled={depth === 0} onClick={() => setDepth(d => d - 1)}>↑ Up a layer</button>
              {depth < STRATA.length - 1
                ? <button type="button" className="caps" onClick={() => setDepth(d => d + 1)}>Peel the next layer ↓</button>
                : <button type="button" className="caps" onClick={() => { setOpen(false); setDepth(0); }}>Close</button>}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
