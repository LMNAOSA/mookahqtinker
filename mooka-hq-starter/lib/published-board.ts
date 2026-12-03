import 'server-only';

// Mat's HQ whiteboard, written and published from CONSOL (Supabase project
// npxvcedbesevknnxnuwf, table mb_whiteboard_public). Anyone may read the
// published row; only HQ members can write it. The key is CONSOL's public
// publishable key, set in MOOKA_CONSOL_PUBLISHABLE_KEY.

export type PublishedBoard = {
  message: string;
  ink: string;
  fontSize: number;
  updatedAt: string | null;
};

const CONSOL_URL = 'https://npxvcedbesevknnxnuwf.supabase.co';
const allowedInks = new Set(['#243b59', '#242424', '#a0382b', '#34674e']);

export async function getPublishedBoard(): Promise<PublishedBoard | null> {
  const key = process.env.MOOKA_CONSOL_PUBLISHABLE_KEY;
  if (!key) return null;

  const url = new URL(CONSOL_URL + '/rest/v1/mb_whiteboard_public');
  url.search = new URLSearchParams({
    select: 'message,ink,font_size,updated_at',
    board_id: 'eq.hq-noticeboard',
    limit: '1',
  }).toString();

  try {
    const response = await fetch(url, {
      headers: {apikey: key},
      next: {revalidate: 30},
      signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) return null;

    const [board] = await response.json();
    if (typeof board?.message !== 'string' || !board.message.trim()) return null;

    const updated = typeof board.updated_at === 'string' ? new Date(board.updated_at) : null;
    return {
      message: board.message.trim().slice(0, 240),
      ink: allowedInks.has(board.ink) ? board.ink : '#243b59',
      fontSize: Number.isFinite(board.font_size) ? Math.max(14, Math.min(board.font_size, 40)) : 24,
      updatedAt: updated && !Number.isNaN(updated.getTime()) ? updated.toISOString() : null,
    };
  } catch {
    return null;
  }
}
