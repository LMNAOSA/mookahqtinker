'use client';

// The shaft between the yard and the Opal Showroom. Going down, the ground the
// miners sank through rises past the viewer one layer at a time, like a windlass
// stopping at each band, while the daylight gives way to lamp-glow. Going up, the
// same layers run the other way. Names and depth labels come from the brief
// (lib/compound-content `strata`); there are no invented depths in metres.
// Loaded on demand: nothing here is in the initial bundle of /compound or /stones.

import {useCallback, useEffect, useRef, useState} from 'react';
import {strata} from '../../lib/compound-content';
import './strata-shaft.css';

/** Kopi and the concrete band are light enough that their type is set in ink. */
const INKED = new Set([1, 2]);
/** Column travel, ms. Overlay fade-in and the black hand-over sit either side. */
const TRAVEL = 1800;
const FADE_IN = 300;
const HAND_OVER = 320;

type Props = {direction: 'down' | 'up'; onDone: () => void};

export default function StrataShaft({direction, onDone}: Props) {
  const layers = strata.layers;
  const down = direction === 'down';
  const [stop, setStop] = useState(down ? 0 : layers.length - 1);
  const [phase, setPhase] = useState<'travel' | 'dark'>('travel');
  const done = useRef(false);
  const skip = useRef<HTMLButtonElement>(null);

  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    setPhase('dark');
    onDone();
  }, [onDone]);

  useEffect(() => {
    skip.current?.focus({preventScroll: true});
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timers: number[] = [];
    if (still) {
      // A short fade to black, no travel.
      timers.push(window.setTimeout(finish, 280));
    } else {
      // The column stops at each band (see strata-shaft.css): moves end at 25%, 50%,
      // 75% and 100% of the travel, each after a short hold. The readout changes
      // midway through a move, so it reads like a counter.
      const n = layers.length;
      for (let i = 1; i < n; i++) {
        const at = FADE_IN + TRAVEL * (down ? 0.25 * i - 0.095 : 0.25 * i + 0.095);
        timers.push(window.setTimeout(() => setStop(down ? i : n - 1 - i), at));
      }
      timers.push(window.setTimeout(() => setPhase('dark'), FADE_IN + TRAVEL));
      timers.push(window.setTimeout(finish, FADE_IN + TRAVEL + HAND_OVER));
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') finish(); };
    window.addEventListener('keydown', onKey);
    return () => { timers.forEach(t => window.clearTimeout(t)); window.removeEventListener('keydown', onKey); };
  }, [down, finish, layers.length]);

  const current = layers[stop];
  return (
    <div
      className="shaft compound-fonts"
      data-direction={direction}
      data-phase={phase}
      style={{'--travel': `${TRAVEL}ms`, '--fade-in': `${FADE_IN}ms`, '--n': layers.length} as React.CSSProperties}
      onPointerDown={finish}
    >
      <div className="shaft__column" aria-hidden="true">
        {layers.map((layer, i) => (
          <section key={layer.name} className="shaft__band" data-inked={INKED.has(i) ? 'true' : 'false'}>
            <p className="shaft__name caps-xl">{layer.name}</p>
            <p className="shaft__line">{layer.text}</p>
          </section>
        ))}
        <section className="shaft__band shaft__band--end" />
        <div className="shaft__ruler" />
      </div>
      <div className="shaft__light" aria-hidden="true" />
      <div className="shaft__grain" aria-hidden="true" />

      <p className="shaft__depth" aria-live="polite">
        <span className="caps">{down ? 'Down to the Opal Showroom' : 'Back up to the yard'}</span>
        <span className="shaft__reading caps-xl" key={current.depth}>{current.depth}</span>
      </p>
      <button ref={skip} type="button" className="shaft__skip caps" onClick={finish}>Skip</button>
    </div>
  );
}
