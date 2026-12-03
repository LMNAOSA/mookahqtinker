import type {ReactNode} from 'react';
import {brandFontClass} from '../../lib/fonts';

export default function CompoundLayout({children}: {children: ReactNode}) {
  return <div className={brandFontClass}>{children}</div>;
}
