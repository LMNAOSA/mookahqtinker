import type {HqTileId} from '../../lib/compound-content';

// Thin line icons for the HQ home tiles, drawn on a 24 grid with a 1.4 stroke so
// they sit with the hairlines. No badge behind them: the tile is the frame.

const PATHS: Record<HqTileId, React.ReactNode> = {
  // A screen with a play mark.
  tv: (<><rect x="2.5" y="4.5" width="19" height="13" /><path d="M10 8.5v5l4.5-2.5z" /><path d="M8 20.5h8" /></>),
  // A video camera.
  live: (<><rect x="2.5" y="7" width="13" height="10" /><path d="M15.5 10.5l6-3.5v10l-6-3.5" /><circle cx="6" cy="10" r="0.9" /></>),
  // Two of the crew, head and shoulders.
  boys: (<><circle cx="8.5" cy="8" r="3" /><path d="M3 19.5c0-3.3 2.5-5.5 5.5-5.5s5.5 2.2 5.5 5.5" /><circle cx="16.5" cy="9" r="2.5" /><path d="M15 14.2c.5-.1 1-.2 1.5-.2 2.6 0 4.5 1.9 4.5 4.8" /></>),
  // A folded news sheet.
  news: (<><path d="M4.5 3.5h12v17h-12z" /><path d="M16.5 7.5h3v11a2 2 0 0 1-2 2h-1" /><path d="M7.5 7.5h6M7.5 10.5h6M7.5 13.5h6M7.5 16.5h4" /></>),
  // A studio microphone.
  media: (<><rect x="9" y="2.5" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0" /><path d="M12 17.5v4M8.5 21.5h7" /></>),
  // Two linked rings.
  partners: (<><circle cx="9" cy="12" r="5" /><circle cx="15" cy="12" r="5" /></>),
  // A spark: made with.
  made: (<><path d="M12 3.5l1.9 6.6 6.6 1.9-6.6 1.9L12 20.5l-1.9-6.6L3.5 12l6.6-1.9z" /><path d="M18.5 3.5v3M17 5h3" /></>),
  // An envelope.
  contact: (<><rect x="2.5" y="5.5" width="19" height="13" /><path d="M2.5 6l9.5 7.5L21.5 6" /></>),
  // Three linked points.
  socials: (<><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="5.5" r="2.5" /><circle cx="18" cy="18.5" r="2.5" /><path d="M8.2 10.8l7.6-4.1M8.2 13.2l7.6 4.1" /></>),
  // A cut stone.
  showroom: (<><path d="M6.5 4h11l4 5.5L12 20.5 2.5 9.5z" /><path d="M2.5 9.5h19M9 4l3 16.5L15 4M9 4l-2.5 5.5M15 4l2.5 5.5" /></>),
};

export function HqIcon({id, className}: {id: HqTileId; className?: string}) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[id]}
    </svg>
  );
}
