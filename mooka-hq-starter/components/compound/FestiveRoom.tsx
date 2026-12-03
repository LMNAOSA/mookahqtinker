'use client';

// Christmas in the HQ close-up (see lib/festive.ts): the same tree beside the speakers, gold tinsel wound
// round the two porch posts, and warm-white lights along the beam. Drawn in plate space, so it rides the
// room's arrival zoom and dolly with the photograph. How bright the lights are follows the room's light
// (data-room-light on the dialog: day, dusk, night).

import {TREE_SRC, helixBands, treeBulbs, treeStar} from '../../lib/festive';
import './festive.css';

/** The tree box on the HQ plate (fractions of the plate): base centre, height, and width from the sprite's ratio. */
const TREE = {cx: 0.9515, base: 0.828, h: 0.397, ratio: 420 / 861};
const TW = TREE.h * (2016 / 3584) * TREE.ratio;
const TL = TREE.cx - TW / 2;
const TT = TREE.base - TREE.h;

/**
 * The two porch posts on the HQ plate (3584 x 2016 px): centre line, top, bottom, half the post's width.
 * The tinsel winds round each one (helixBands). Above eye height the bands are seen from below and arch
 * up; below it they dip, as a real garland round a post would.
 */
const POSTS = [
  {cx: 650, y0: 205, y1: 1655, hw: 54},
  {cx: 3337, y0: 205, y1: 1655, hw: 53},
];
const EYE = 950;
const tilt = (y: number) => 0.12 + 0.3 * Math.max(-1, Math.min(1, (y - EYE) / 700));
const toPath = (band: {x: number; y: number}[]) => `M${band.map(q => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' L')}`;
const wraps = POSTS.map(p => ({...p, r: p.hw * 1.12, d: helixBands(p.cx, p.y0, p.y1, p.hw * 1.12, 118, tilt, 0.03, p.hw * 1.03).map(toPath).join(' ')}));

/** Bulbs along the beam: x as a fraction of the plate width, with a slight sag between posts. */
const beam = Array.from({length: 28}, (_, i) => {
  const x = 0.015 + (i / 27) * 0.97;
  return {x, y: 0.103 + 0.012 * Math.sin(((x * 3.6) % 1) * Math.PI), d: (i * 0.37) % 2.6};
});

export function RoomFestive() {
  return (
    <div className="room-xmas" aria-hidden="true">
      <img className="room-xmas__tree" src={TREE_SRC} alt="" draggable={false} decoding="async"
        style={{left: `${TL * 100}%`, top: `${TT * 100}%`, width: `${TW * 100}%`, height: `${TREE.h * 100}%`}} />
      <svg className="room-xmas__tinsel" viewBox="0 0 3584 2016" preserveAspectRatio="none">
        <defs>
          {/* Frays the edges of the rope into strands, which is what makes it read as tinsel. */}
          <filter id="xmas-fuzz" x="-30%" y="-5%" width="160%" height="110%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.42" numOctaves="2" seed="4" />
            <feDisplacementMap in="SourceGraphic" scale="13" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          {wraps.map((w, i) => (
            <g key={i}>
              {/* Rounded light across the post: brightest where the garland faces the room, darker as it turns away. */}
              <linearGradient id={`xmas-rope-${i}`} gradientUnits="userSpaceOnUse" x1={w.cx - w.r} x2={w.cx + w.r} y1="0" y2="0">
                <stop offset="0" stopColor="#6e4614" />
                <stop offset="0.5" stopColor="#c58f35" />
                <stop offset="1" stopColor="#6e4614" />
              </linearGradient>
              <linearGradient id={`xmas-fringe-${i}`} gradientUnits="userSpaceOnUse" x1={w.cx - w.r} x2={w.cx + w.r} y1="0" y2="0">
                <stop offset="0" stopColor="#8a5a1c" />
                <stop offset="0.42" stopColor="#ffe2a0" />
                <stop offset="0.6" stopColor="#e8b356" />
                <stop offset="1" stopColor="#8a5a1c" />
              </linearGradient>
            </g>
          ))}
        </defs>
        {wraps.map((w, i) => (
          <g key={i}>
            <path d={w.d} className="room-xmas__shadow" transform="translate(0 12)" />
            <path d={w.d} className="room-xmas__rope" stroke={`url(#xmas-rope-${i})`} filter="url(#xmas-fuzz)" />
            <path d={w.d} className="room-xmas__fringe" stroke={`url(#xmas-fringe-${i})`} filter="url(#xmas-fuzz)" />
            <path d={w.d} className="room-xmas__glint" />
          </g>
        ))}
      </svg>
      <div className="room-xmas__lights">
        {beam.map((b, i) => (
          <span key={`b${i}`} className="room-xmas__bulb" style={{left: `${b.x * 100}%`, top: `${b.y * 100}%`, animationDelay: `${-b.d}s`}} />
        ))}
        <div className="room-xmas__treelights" style={{left: `${TL * 100}%`, top: `${TT * 100}%`, width: `${TW * 100}%`, height: `${TREE.h * 100}%`}}>
          {treeBulbs.map((b, i) => (
            <span key={`t${i}`} className="room-xmas__bulb room-xmas__bulb--tree" style={{left: `${b.x * 100}%`, top: `${b.y * 100}%`, animationDelay: `${-((i * 0.53) % 2.4)}s`}} />
          ))}
          <span className="room-xmas__bulb room-xmas__bulb--star" style={{left: `${treeStar.x * 100}%`, top: `${treeStar.y * 100}%`}} />
        </div>
      </div>
    </div>
  );
}
