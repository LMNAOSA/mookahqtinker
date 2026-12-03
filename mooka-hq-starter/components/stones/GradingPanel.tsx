'use client';

import {useId, useState, type ReactNode} from 'react';
import {
  BODY_TONES, BRIGHTNESS, BRIGHTNESS_REFERENCE, COLOUR_CHIP, TONE_GREY, hasGrading,
  type OpalGrading,
} from '../../lib/grading';
import './grading.css';

// Opal grading panel for the stone page. It shows this stone's assigned body tone
// and brightness, the full standard reference scales with those grades marked, and
// only the colours recorded for the stone. N1–N9 and B1–B5 are established trade
// references, not Mooka Boys scales; nothing here combines them into a score.
//
// Sections are separate so later work (colour coverage, distribution maps, pattern,
// directional behaviour, rotating specimen video) can be added as new sections
// without changing these.

const NOT_ASSESSED = 'Not assessed';

/** A section header with an "i" button that opens that scale's explainer on request. */
function InfoSection({n, title, range, label, info, children}: {
  n: string; title: string; range: string; label: string; info: ReactNode; children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <section className="grading__section" aria-labelledby={`${id}-h`}>
      <header className="grading__head">
        <h3 id={`${id}-h`} className="caps"><span className="grading__n">{n}</span>{title}</h3>
        <span className="grading__head-end">
          <span className="caps grading__range">{range}</span>
          <button
            type="button"
            className="grading__info"
            aria-expanded={open}
            aria-controls={`${id}-info`}
            aria-label={`${open ? 'Hide' : 'About'} the ${label} scale`}
            onClick={() => setOpen(o => !o)}
          >
            i
          </button>
        </span>
      </header>
      {children}
      <div id={`${id}-info`} className="grading__explainer" hidden={!open}>{info}</div>
    </section>
  );
}

function Summary({grading}: {grading: OpalGrading}) {
  return (
    <dl className="grading__summary">
      <div>
        <dt className="caps">Body tone</dt>
        <dd className={grading.bodyTone ? 'grading__grade display' : 'grading__none caps'} data-testid="grade-body-tone">
          {grading.bodyTone ?? NOT_ASSESSED}
        </dd>
      </div>
      <div>
        <dt className="caps">Brightness</dt>
        {grading.brightness ? (
          <dd className="grading__grade-wrap">
            <span className="grading__grade display" data-testid="grade-brightness">{grading.brightness}</span>
            <span className="caps grading__term">{BRIGHTNESS_REFERENCE[grading.brightness].term}</span>
          </dd>
        ) : (
          <dd className="grading__none caps" data-testid="grade-brightness">{NOT_ASSESSED}</dd>
        )}
      </div>
    </dl>
  );
}

function BodyToneScale({value}: {value: OpalGrading['bodyTone']}) {
  return (
    <InfoSection
      n="01" title="Body tone" range="N1 black · N9 white" label="body tone"
      info={(
        <>
          <p>Body tone is how dark or light the opal's background is, read with the play-of-colour ignored. It is graded on the standard N1 (black) to N9 (white) scale.</p>
          <dl className="grading__bands">
            <div><dt className="caps">N1 – N4</dt><dd>Black opal</dd></div>
            <div><dt className="caps">N5 – N6</dt><dd>Dark opal</dd></div>
            <div><dt className="caps">N7 – N9</dt><dd>Light opal</dd></div>
          </dl>
        </>
      )}
    >
      <ol className="grading__scale grading__scale--tone" aria-label="Body tone reference, N1 black to N9 white">
        {BODY_TONES.map(t => {
          const on = value === t;
          return (
            <li key={t} className="grading__step" aria-current={on || undefined}>
              <span className="grading__swatch" style={{background: TONE_GREY[t]}} aria-hidden="true" />
              <span className="caps grading__label">{t}</span>
              {on && <span className="sr-only">, assigned to this stone</span>}
            </li>
          );
        })}
      </ol>
      {!value && <p className="caps grading__unset">Body tone not yet assessed for this stone</p>}
    </InfoSection>
  );
}

// Circular gauge: a 270° dial in five equal segments, B1 (Subdued) at the lower
// left to B5 (Vivid) at the lower right. Segments up to the stone's grade are
// filled in copper; the grade's segment glows ember orange and the grade is
// written in the centre.
const CX = 110, CY = 108, R = 80, START = -135, SWEEP = 270, GAP = 3;
const SEG = SWEEP / BRIGHTNESS.length;
const at = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return [CX + r * Math.sin(a), CY - r * Math.cos(a)].map(n => Math.round(n * 100) / 100);
};
const arc = (i: number) => {
  const [x1, y1] = at(START + i * SEG + GAP / 2, R);
  const [x2, y2] = at(START + (i + 1) * SEG - GAP / 2, R);
  return `M ${x1} ${y1} A ${R} ${R} 0 0 1 ${x2} ${y2}`;
};

function BrightnessGauge({value}: {value: OpalGrading['brightness']}) {
  const level = value ? BRIGHTNESS.indexOf(value) : -1;
  const label = value
    ? `Brightness ${value}, ${BRIGHTNESS_REFERENCE[value].term}, on the B1 to B5 scale`
    : 'Brightness not yet assessed, B1 to B5 scale';
  return (
    <svg className="gauge" viewBox="0 0 220 196" role="img" aria-label={label}>
      <defs>
        <filter id="gauge-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>
      {level >= 0 && <path className="gauge__glow" d={arc(level)} filter="url(#gauge-glow)" aria-hidden="true" />}
      {BRIGHTNESS.map((b, i) => {
        const [lx, ly] = at(START + (i + 0.5) * SEG, R + 22);
        const state = i === level ? 'on' : i < level ? 'filled' : 'off';
        return (
          <g key={b} data-state={state}>
            <path className="gauge__seg" d={arc(i)} />
            <text className="gauge__tick" x={lx} y={ly} textAnchor="middle" dominantBaseline="middle">{b}</text>
          </g>
        );
      })}
      <text className="gauge__value" x={CX} y={CY + 4} textAnchor="middle" dominantBaseline="middle">{value ?? '—'}</text>
      <text className="gauge__term" x={CX} y={CY + 40} textAnchor="middle">{value ? BRIGHTNESS_REFERENCE[value].term : NOT_ASSESSED}</text>
    </svg>
  );
}

function BrightnessScale({value}: {value: OpalGrading['brightness']}) {
  return (
    <InfoSection
      n="02" title="Brightness" range="B1 subdued · B5 vivid" label="brightness"
      info={(
        <ol className="grading__defs" aria-label="Brightness reference, B1 to B5">
          {[...BRIGHTNESS].reverse().map(b => {
            const on = value === b;
            return (
              <li key={b} className="grading__def" aria-current={on || undefined}>
                <span className="caps grading__def-grade">{b}</span>
                <span>
                  <span className="grading__def-term">{BRIGHTNESS_REFERENCE[b].term}</span>
                  <span className="grading__def-text">{BRIGHTNESS_REFERENCE[b].definition}</span>
                </span>
                {on && <span className="sr-only">, assigned to this stone</span>}
              </li>
            );
          })}
        </ol>
      )}
    >
      <div className="grading__bright">
        <BrightnessGauge value={value} />
      </div>
    </InfoSection>
  );
}

function Colours({colours, description}: {colours: OpalGrading['colours']; description: string | null}) {
  return (
    <section className="grading__section" aria-labelledby="grading-colour">
      <header className="grading__head">
        <h3 id="grading-colour" className="caps"><span className="grading__n">03</span>Play-of-colour</h3>
        <span className="caps grading__range">Observed in this stone</span>
      </header>
      {colours.length > 0 ? (
        <ul className="grading__colours" aria-label="Colours observed in this stone">
          {colours.map(c => (
            <li key={c}>
              <span className="grading__chip" style={{background: COLOUR_CHIP[c]}} aria-hidden="true" />
              <span className="grading__colour-name">{c}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="caps grading__unset">Colours not yet recorded for this stone</p>
      )}
      {description && <p className="grading__description">{description}</p>}
    </section>
  );
}

// summary={false}: the stone page already shows the grades once, beside the price.
export function GradingPanel({grading, testValues = false, summary = true}: {grading: OpalGrading | null; testValues?: boolean; summary?: boolean}) {
  if (!hasGrading(grading)) return null;
  return (
    <section className="grading" id="grading" aria-labelledby="grading-title">
      <div className="grading__intro">
        <p className="caps grading__kicker">Grading · standard references</p>
        <h2 id="grading-title" className="grading__title display">Body tone, brightness &amp; colour</h2>
        {testValues && <p className="caps grading__test">Test values · preview only · not an assessment of this stone</p>}
        {summary && <Summary grading={grading} />}
        <p className="grading__note">
          N1–N9 and B1–B5 are established opal grading references, not Mooka Boys scales. Each grade stands on its own; they are never combined into a score.
        </p>
      </div>
      <div className="grading__scales">
        <BodyToneScale value={grading.bodyTone} />
        <BrightnessScale value={grading.brightness} />
        <Colours colours={grading.colours} description={grading.colourDescription} />
      </div>
    </section>
  );
}
