'use client';

import {useCallback, useEffect, useRef, useState} from 'react';
import type {ReactNode} from 'react';
import {firePit, ledger, shed, signup} from '../../lib/compound-content';
import type {LedgerEntry} from '../../lib/compound-content';

// ---- Modal room shell ---------------------------------------------------------

function RoomDialog({open, onClose, className, label, children}: {open: boolean; onClose: () => void; className: string; label: string; children: ReactNode}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={'room-dialog ' + className}
      aria-label={label}
      onCancel={e => { e.preventDefault(); onClose(); }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      {open && !className.includes('--shed') && <div className="room-sheet" aria-hidden="true" />}
      {open && children}
    </dialog>
  );
}

function CloseMark({onClose, label, text = 'Back to the yard'}: {onClose: () => void; label: string; text?: string}) {
  return (
    <button type="button" className="room-close caps" onClick={onClose} aria-label={label}>
      <span aria-hidden="true">←</span> {text}
    </button>
  );
}

// ---- Sign up free ------------------------------------------------------------------

/** The sign-up card. No account system yet (Lee, 2026-11-30), so it says so and takes nothing. */
export function SignUpCard({copy = signup}: {copy?: {stamp: string; title: string; text: string}}) {
  return (
    <article className="artifact-card artifact-card--dark signup-card" style={{transform: 'rotate(0.7deg)'}}>
      <p className="caps">{copy.stamp}</p>
      <h2 className="display">{copy.title}</h2>
      <p>{copy.text}</p>
      <span className="hairline-link hairline-link--pending" aria-disabled="true">{signup.pending}</span>
    </article>
  );
}

/** The yard's sign-up node (in the fire pit's place for now) opens the card on its own. */
export function SignUpDialog({open, onClose}: {open: boolean; onClose: () => void}) {
  return (
    <RoomDialog open={open} onClose={onClose} className="room-dialog--signup" label={signup.title}>
      <div className="room-stack">
        <SignUpCard />
        <CloseMark onClose={onClose} label="Close sign up" />
      </div>
    </RoomDialog>
  );
}

// ---- 03 The Shed --------------------------------------------------------------

export function Portrait({entry}: {entry: LedgerEntry}) {
  const video = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const play = () => { void video.current?.play().catch(() => {}); };
  const pause = () => video.current?.pause();
  return (
    <figure className="portrait" style={{transform: 'rotate(1.4deg)'}} onMouseEnter={play} onMouseLeave={pause} onTouchStart={play}>
      <span className="portrait__tape portrait__tape--a" aria-hidden="true" />
      <span className="portrait__tape portrait__tape--b" aria-hidden="true" />
      {!failed ? (
        <video
          ref={video}
          src={entry.video}
          poster={entry.still}
          muted
          loop
          playsInline
          preload="metadata"
          onError={() => setFailed(true)}
          aria-label={entry.caption}
        />
      ) : entry.still ? (
        <img src={entry.still} alt={entry.caption} loading="lazy" />
      ) : (
        <div className="portrait__empty"><span className="margin-note">portrait to come</span></div>
      )}
      <figcaption className="caps">{entry.caption}</figcaption>
    </figure>
  );
}

export function ShedLedger({open, onClose, startAt}: {open: boolean; onClose: () => void; startAt?: string}) {
  const [selected, setSelected] = useState(ledger[0].id);
  // Open on the plate last looked at in the Shed.
  useEffect(() => { if (open && startAt) setSelected(startAt); }, [open, startAt]);
  const entry = ledger.find(e => e.id === selected) ?? ledger[0];
  return (
    <RoomDialog open={open} onClose={onClose} className="room-dialog--shed" label={shed.headline}>
      <div className="ledger">
        <header className="ledger__head">
          <p className="caps">{shed.stamp}</p>
          <h2 className="display">{shed.headline}</h2>
          <p>{shed.intro}</p>
        </header>
        <div className="ledger__spread">
          <ol className="ledger__index" aria-label="Pioneer ledger entries">
            {ledger.map(e => (
              <li key={e.id}>
                <button type="button" aria-current={e.id === selected ? 'true' : undefined} onClick={() => setSelected(e.id)}>
                  <span className="caps">{e.stamp.split(' · ')[0]}</span>
                  <span>{e.title}</span>
                </button>
              </li>
            ))}
          </ol>
          <article className="ledger__entry" key={entry.id}>
            <Portrait entry={entry} />
            <div className="ledger__text">
              <p className="caps">{entry.stamp}</p>
              <h3 className="display">{entry.title}</h3>
              <p>{entry.text}</p>
              <p className="margin-note">{entry.margin}</p>
              <a className="hairline-link hairline-link--ink" href={shed.link.href}>{shed.link.label}</a>
            </div>
          </article>
        </div>
        <CloseMark onClose={onClose} label="Close the pioneer ledger" text="Back to the shed" />
      </div>
    </RoomDialog>
  );
}

// ---- 04 The Fire Pit --------------------------------------------------------------

const fmt = (s: number) => {
  if (!Number.isFinite(s)) return '00:00';
  const m = Math.floor(s / 60), r = Math.floor(s % 60);
  return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
};

/** Synthesised campfire crackle, used while a yarn recording is still to come. */
function useCrackle() {
  const ctx = useRef<AudioContext | null>(null);
  const timer = useRef<number | null>(null);
  const stop = useCallback(() => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    ctx.current?.close().catch(() => {});
    ctx.current = null;
  }, []);
  const start = useCallback(() => {
    const Ctx = window.AudioContext ?? (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (!Ctx || ctx.current) return;
    const ac = new Ctx();
    ctx.current = ac;
    const noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const data = noise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; data[i] = last * 3.5; }
    // Low, steady bed of the burning logs.
    const bed = ac.createBufferSource();
    bed.buffer = noise; bed.loop = true;
    const low = ac.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 420;
    const bedGain = ac.createGain(); bedGain.gain.value = 0.22;
    bed.connect(low).connect(bedGain).connect(ac.destination);
    bed.start();
    // Random sharp pops.
    const pop = () => {
      if (ctx.current !== ac) return;
      const src = ac.createBufferSource();
      src.buffer = noise;
      const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1400 + Math.random() * 2600;
      const g = ac.createGain();
      const t = ac.currentTime, len = 0.008 + Math.random() * 0.04;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.25 + Math.random() * 0.5, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      src.connect(hp).connect(g).connect(ac.destination);
      src.start(t, Math.random() * 1.5, len + 0.02);
      timer.current = window.setTimeout(pop, 40 + Math.random() * (Math.random() < 0.2 ? 900 : 220));
    };
    pop();
  }, []);
  useEffect(() => stop, [stop]);
  return {start, stop};
}

export function FirePitDock({onClose}: {onClose: () => void}) {
  const audio = useRef<HTMLAudioElement>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [missing, setMissing] = useState<Record<number, boolean>>({});
  const track = firePit.tracks[index];
  const unavailable = missing[index];
  const crackle = useCrackle();

  useEffect(() => { setTime(0); setDuration(0); setPlaying(false); crackle.stop(); }, [index, crackle]);
  // The dock is not a modal, so Escape is wired by hand to match the rooms.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const toggle = () => {
    const a = audio.current;
    if (!a) return;
    if (playing) {
      a.pause(); crackle.stop(); setPlaying(false);
      return;
    }
    if (unavailable) { crackle.start(); setPlaying(true); return; }
    a.play().then(() => setPlaying(true)).catch(() => {
      // Recording not uploaded yet: fall back to the campfire crackle.
      setMissing(m => ({...m, [index]: true}));
      crackle.start();
      setPlaying(true);
    });
  };

  return (
    <section className="firepit-dock" aria-label={firePit.headline}>
      <audio
        ref={audio}
        src={track.src}
        preload="none"
        onTimeUpdate={e => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={e => setDuration(e.currentTarget.duration)}
        onEnded={() => setPlaying(false)}
        onError={() => setMissing(m => ({...m, [index]: true}))}
      />
      <div className="firepit-dock__row">
        <button type="button" className="firepit-dock__play caps" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
          {playing ? 'II' : '▶'}
        </button>
        <div className="firepit-dock__meta">
          <p className="caps">{firePit.headline}</p>
          <label className="firepit-dock__select">
            <span className="sr-only">Choose a yarn</span>
            <select value={index} onChange={e => setIndex(Number(e.target.value))}>
              {firePit.tracks.map((t, i) => <option key={t.src} value={i}>{t.title} ({t.kind} — {t.duration})</option>)}
            </select>
          </label>
        </div>
        <button type="button" className="firepit-dock__close caps" onClick={onClose} aria-label="Close the fire pit">×</button>
      </div>
      <div className="firepit-dock__scrub">
        <span className="caps">{fmt(time)}</span>
        <input
          type="range"
          min={0}
          max={duration || 1}
          step={0.1}
          value={time}
          disabled={unavailable || !duration}
          aria-label="Scrub through the recording"
          onChange={e => { const a = audio.current; if (a) a.currentTime = Number(e.target.value); setTime(Number(e.target.value)); }}
        />
        <span className="caps">{unavailable ? (playing ? 'CAMPFIRE · RECORDING TO COME' : 'RECORDING TO COME') : duration ? fmt(duration) : track.duration}</span>
      </div>
    </section>
  );
}
