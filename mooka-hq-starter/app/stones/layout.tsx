import type {ReactNode} from 'react';
import {brandFontClass} from '../../lib/fonts';

export default function StonesLayout({children}: {children: ReactNode}) {
  return (
    <div className={brandFontClass}>
      {/* The Opal purchasing experience is serif only (Lee, 2026-11-30): .opal-serif
          remaps the body and label faces to Cormorant Garamond (brand-tokens.css). */}
      <div className="opal-serif">{children}</div>
    </div>
  );
}
