// Brand fonts, self-hosted with next/font/local so builds never fetch from Google.
// Files live in ./fonts with their SIL OFL 1.1 licences.
import localFont from 'next/font/local';

const display = localFont({
  src: [
    {path: './fonts/cormorant-garamond-latin-400-normal.woff2', weight: '400', style: 'normal'},
    // 500: running text in the Opal purchasing experience, which is serif only.
    {path: './fonts/cormorant-garamond-latin-500-normal.woff2', weight: '500', style: 'normal'},
    {path: './fonts/cormorant-garamond-latin-600-normal.woff2', weight: '600', style: 'normal'},
  ],
  variable: '--font-display',
  display: 'swap',
  fallback: ['Georgia', 'serif'],
});

const body = localFont({
  src: [
    {path: './fonts/plus-jakarta-sans-latin-400-normal.woff2', weight: '400', style: 'normal'},
    {path: './fonts/plus-jakarta-sans-latin-500-normal.woff2', weight: '500', style: 'normal'},
  ],
  variable: '--font-body',
  display: 'swap',
  fallback: ['system-ui', 'sans-serif'],
});

// The label face: wide-tracked uppercase for room names, stamps, telemetry and the HUD.
// Jost stands in for Circe Rounded (ParaType, commercial). To switch to licensed Circe
// Rounded files, drop the woff2 files into ./fonts and change these three paths only:
// 200 = ExtraLight (22px and up, on dark or scrimmed ground), 300 = Light, 400 = Regular (small text).
const label = localFont({
  src: [
    {path: './fonts/jost-latin-200-normal.woff2', weight: '200', style: 'normal'},
    {path: './fonts/jost-latin-300-normal.woff2', weight: '300', style: 'normal'},
    {path: './fonts/jost-latin-400-normal.woff2', weight: '400', style: 'normal'},
  ],
  variable: '--font-label',
  display: 'swap',
  fallback: ['Futura', 'Century Gothic', 'system-ui', 'sans-serif'],
});

const hand = localFont({
  src: [{path: './fonts/caveat-latin-400-normal.woff2', weight: '400', style: 'normal'}],
  variable: '--font-hand',
  display: 'swap',
  fallback: ['cursive'],
});

export const brandFontClass = [display.variable, body.variable, label.variable, hand.variable, 'compound-fonts'].join(' ');
