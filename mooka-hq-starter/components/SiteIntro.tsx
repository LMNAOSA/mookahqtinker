'use client';

import { useEffect, useState } from 'react';

export function SiteIntro() {
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const started = performance.now();
    let frame = 0;
    let release = 0;
    let pending = true;
    const finish = () => {
      if (!pending) return;
      pending = false;
      cancelAnimationFrame(frame);
      setFinished(true);
    };

    function waitForScene() {
      const scene = document.querySelector<HTMLImageElement>(
        'main img[data-intro-scene], main img[fetchpriority="high"]'
      );
      const hasPage = Boolean(document.querySelector('main'));
      if (hasPage && (!scene || scene.complete)) {
        const remaining = reducedMotion ? 0 : Math.max(0, 420 - (performance.now() - started));
        release = window.setTimeout(finish, remaining);
      } else {
        frame = requestAnimationFrame(waitForScene);
      }
    }

    frame = requestAnimationFrame(waitForScene);
    const deadline = window.setTimeout(finish, 2200);
    return () => {
      pending = false;
      cancelAnimationFrame(frame);
      window.clearTimeout(release);
      window.clearTimeout(deadline);
    };
  }, []);

  return (
    <div className="mooka-site-intro" data-finished={finished} aria-hidden="true">
      <img src="/assets/approved-m.png" alt="" width={48} height={53} draggable={false} />
    </div>
  );
}
