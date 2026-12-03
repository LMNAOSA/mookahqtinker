'use client';

import {useEffect, useRef, useState} from 'react';
import {turntable} from '../../lib/turntable';
import type {Spin} from '../../lib/turntable';

// HQ · On the turntable. Each crew member's record is a sleeve with the disc slid
// half out. Pressing Play loads Spotify's official embed player, or Apple Music's
// as the alternative or fallback (nothing from
// Spotify loads before that tap), the disc slides fully out and spins while the
// player reports it is playing. We never host the audio ourselves.

type SpotifyController = {
  addListener: (event: string, cb: (e: {data: {isPaused: boolean; isBuffering?: boolean}}) => void) => void;
  play: () => void;
  destroy: () => void;
};
type SpotifyIFrameApi = {
  createController: (el: HTMLElement, opts: {uri: string; width?: string | number; height?: number}, cb: (c: SpotifyController) => void) => void;
};
declare global {
  interface Window { onSpotifyIframeApiReady?: (api: SpotifyIFrameApi) => void }
}

const API_SRC = 'https://open.spotify.com/embed/iframe-api/v1';
let apiPromise: Promise<SpotifyIFrameApi> | null = null;

/** Loads Spotify's iFrame API once, on first Play. */
function loadSpotifyApi(): Promise<SpotifyIFrameApi> {
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    window.onSpotifyIframeApiReady = api => resolve(api);
    const s = document.createElement('script');
    s.src = API_SRC;
    s.async = true;
    s.onerror = () => { apiPromise = null; reject(new Error('Spotify player failed to load')); };
    document.body.appendChild(s);
  });
  return apiPromise;
}

/** open.spotify.com/album/ID (or track, playlist) -> spotify:album:ID */
function toSpotifyUri(link: string): string | null {
  if (link.startsWith('spotify:')) return link;
  const m = link.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(album|track|playlist)\/([A-Za-z0-9]+)/);
  return m ? `spotify:${m[1]}:${m[2]}` : null;
}

type Deck = 'idle' | 'loading' | 'open' | 'failed';
type Source = 'spotify' | 'apple';

export function SpinRow({spin}: {spin: Spin}) {
  const c = turntable;
  const has = Boolean(spin.artist && spin.album);
  const uri = spin.spotify ? toSpotifyUri(spin.spotify) : null;
  const apple = spin.apple || null;
  const canPlay = has && Boolean(uri || apple);
  const [source, setSource] = useState<Source>(uri ? 'spotify' : 'apple');
  const [deck, setDeck] = useState<Deck>('idle');
  const [spinning, setSpinning] = useState(false);
  const [artFailed, setArtFailed] = useState(false);
  const mount = useRef<HTMLDivElement>(null);
  const controller = useRef<SpotifyController | null>(null);

  const dropSpotify = () => {
    controller.current?.destroy();
    controller.current = null;
    mount.current?.replaceChildren();
  };
  useEffect(() => () => { controller.current?.destroy(); controller.current = null; }, []);

  const play = (next: Source) => {
    dropSpotify();
    setSource(next);
    // Apple Music's embed doesn't report play / pause, so the disc turns while its player is open.
    if (next === 'apple') { setDeck('open'); setSpinning(true); }
    else { setDeck('loading'); setSpinning(false); }
  };
  const lift = () => {
    dropSpotify();
    setSpinning(false);
    setDeck('idle');
  };

  useEffect(() => {
    if (deck !== 'loading' || source !== 'spotify' || !uri) return;
    let cancelled = false;
    loadSpotifyApi().then(api => {
      if (cancelled || !mount.current) return;
      // The API replaces the element it is given, so hand it a fresh child.
      const target = document.createElement('div');
      mount.current.replaceChildren(target);
      api.createController(target, {uri, width: '100%', height: 152}, ctl => {
        if (cancelled) { ctl.destroy(); return; }
        controller.current = ctl;
        ctl.addListener('ready', () => {
          setDeck('open');
          // The tap that opened the deck usually still counts as the gesture, so try to start;
          // if the browser refuses, the visitor presses play in Spotify's player.
          try { ctl.play(); } catch { /* visitor presses play */ }
        });
        ctl.addListener('playback_update', e => setSpinning(!e.data.isPaused));
      });
    }).catch(() => {
      if (cancelled) return;
      // Spotify wouldn't load: fall back to Apple Music where there is one.
      if (apple) { setSource('apple'); setDeck('open'); setSpinning(true); }
      else setDeck('failed');
    });
    return () => { cancelled = true; };
  }, [deck, source, uri, apple]);

  const open = deck !== 'idle';
  const toggle = () => (open && deck !== 'failed' ? lift() : play(uri ? 'spotify' : 'apple'));

  const sleeve = (
    <span className={`spin-sleeve${has ? '' : ' spin-sleeve--empty'}${open ? ' is-out' : ''}${spinning ? ' is-spinning' : ''}`} aria-hidden="true">
      {has && <span className="spin-disc"><span className="spin-disc__grooves" /><span className="spin-disc__label" /></span>}
      <span className="spin-sleeve__face">
        {has ? (
          <>
            {/* The lettered sleeve sits under the cover, so a cover that fails to load still reads. */}
            <span className="spin-sleeve__artist">{spin.artist}</span>
            <span className="spin-sleeve__album caps">{spin.album}</span>
            {spin.art && !artFailed && (
              <img src={spin.art} alt="" loading="lazy" decoding="async" width={480} height={480} referrerPolicy="no-referrer" onError={() => setArtFailed(true)} />
            )}
          </>
        ) : (
          <span className="spin-sleeve__album caps">{c.soon}</span>
        )}
      </span>
    </span>
  );

  return (
    <li className={`spin${has ? ' spin--filled' : ''}${open ? ' spin--playing' : ''}`}>
      {canPlay ? (
        <button type="button" className="spin-sleeve-link" onClick={toggle}
          aria-label={open && deck !== 'failed' ? c.stop : `${c.play}: ${spin.artist}, ${spin.album}`}>{sleeve}</button>
      ) : sleeve}
      <div className="spin__text">
        <p className="caps">{spin.who} is listening to</p>
        {has ? (
          <>
            <p className="spin__title"><strong>{spin.artist}</strong> <span>{spin.album}</span></p>
            {spin.line && <p className="spin__line">{spin.line}</p>}
            <div className="spin__actions">
              {canPlay && (open && deck !== 'failed'
                ? <button type="button" className="hairline-link hairline-link--ink" onClick={lift}>■ {c.stop}</button>
                : <button type="button" className="hairline-link hairline-link--ink" onClick={toggle}>▶ {c.play}</button>)}
              {spin.link
                ? <a className="hairline-link hairline-link--ink" href={spin.link} target="_blank" rel="noopener noreferrer">{c.listen} →</a>
                : <span className="hairline-link hairline-link--ink hairline-link--pending" aria-disabled="true">{c.linkPending}</span>}
            </div>
          </>
        ) : (
          <p className="spin__title spin__title--soon">{c.soon}</p>
        )}
      </div>
      {canPlay && open && (
        <div className="spin-deck">
          <div className="spin-deck__player" ref={mount} hidden={source !== 'spotify' || deck === 'failed'} />
          {source === 'apple' && apple && (
            <iframe
              className="spin-deck__apple"
              title={`${spin.artist}, ${spin.album} on Apple Music`}
              src={apple}
              height={175}
              allow="autoplay *; encrypted-media *;"
              sandbox="allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation"
            />
          )}
          {deck === 'loading' && <p className="caps spin-deck__status">Dropping the needle…</p>}
          {deck === 'failed' && <p className="caps spin-deck__status">The player wouldn't load. Use the link above.</p>}
          {spin.playing && <p className="spin-deck__note"><span className="caps">On the platter</span> {spin.playing}</p>}
          <p className="spin-deck__note">
            {c.previewNote}
            {uri && apple && deck !== 'failed' && (
              <> <button type="button" className="spin-deck__switch" onClick={() => play(source === 'spotify' ? 'apple' : 'spotify')}>
                {source === 'spotify' ? c.useApple : c.useSpotify}
              </button></>
            )}
          </p>
        </div>
      )}
    </li>
  );
}
