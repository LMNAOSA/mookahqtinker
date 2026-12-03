'use client';

import {useCallback, useState, type MouseEvent, type ReactNode} from 'react';
import dynamic from 'next/dynamic';
import {useRouter} from 'next/navigation';

// Back up out of the showroom: the same shaft as the way down, run in reverse,
// then the yard develops out of black. Modified clicks still open a plain link.
const loadShaft = () => import('../compound/StrataShaft');
const StrataShaft = dynamic(loadShaft, {ssr: false});
const YARD = '/compound';

export function YardLink({children, className}: {children: ReactNode; className?: string}) {
  const router = useRouter();
  const [climbing, setClimbing] = useState(false);
  const arrive = useCallback(() => router.push(YARD), [router]);

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (climbing) return;
    router.prefetch(YARD);
    setClimbing(true);
  };

  return (
    <>
      <a href={YARD} className={className} onClick={onClick} onPointerEnter={() => void loadShaft()}>{children}</a>
      {climbing && <StrataShaft direction="up" onDone={arrive} />}
    </>
  );
}
