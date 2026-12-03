import {NextResponse} from 'next/server';
import {getPublishedBoard} from '../../../lib/published-board';

// Mat's published HQ whiteboard message. Not shown in the compound at the moment: the card it
// fed was removed (Lee, 2026-11-30). Kept for the yard noticeboard that is still to come.
// Returns {board: null} when CONSOL is unreachable or nothing is published.
export const dynamic = 'force-dynamic';

export async function GET() {
  const board = await getPublishedBoard();
  return NextResponse.json({board}, {headers: {'Cache-Control': 'private, max-age=30'}});
}
