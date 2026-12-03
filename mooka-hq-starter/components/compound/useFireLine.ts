'use client';

import {useEffect} from 'react';

// The Fire line on SHOP OPAL and the back chips gathers towards the cursor (fire-line.css).
// One passive pointermove listener for the whole yard, at most one update per frame.
// Phones and reduced motion skip it: there the edge sweeps by itself, or not at all.
const SELECTOR = '.compound-shop, .room-close';
const REACH = 260; // px from the button's centre at which the edge starts following

export function useFireLine() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    const update = () => {
      frame = 0;
      document.querySelectorAll<HTMLElement>(SELECTOR).forEach(el => {
        const r = el.getBoundingClientRect();
        if (!r.width) return;
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        if (Math.hypot(x - cx, y - cy) < REACH) {
          // conic-gradient angles start at 12 o'clock; +30deg centres the green-blue band on the cursor.
          el.style.setProperty('--fl-a', `${(Math.atan2(y - cy, x - cx) * 180) / Math.PI + 30}deg`);
          el.dataset.flTrack = '';
        } else if ('flTrack' in el.dataset) {
          delete el.dataset.flTrack;
          el.style.removeProperty('--fl-a');
        }
      });
    };
    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener('pointermove', onMove, {passive: true});
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(frame);
    };
  }, []);
}
