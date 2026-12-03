import {NextRequest, NextResponse} from 'next/server';
import {GATE_API, GATE_COOKIE, GATE_PATH, gateEnabled, gatePasscode, gateTokenValid} from './lib/gate';

// Puts every page and API route behind the shared passcode while SITE_GATE is not "off".
// See lib/gate.ts for the environment variables.

const NOINDEX = 'noindex, nofollow, noarchive';

function withNoindex(res: NextResponse): NextResponse {
  res.headers.set('X-Robots-Tag', NOINDEX);
  return res;
}

export async function middleware(req: NextRequest) {
  if (!gateEnabled()) return NextResponse.next();

  const {pathname, search} = req.nextUrl;

  // The gate itself, the named sign-in pages (/passcode/<id>) and robots.txt
  // (which says "disallow all" while gated).
  if (pathname === GATE_PATH || pathname.startsWith(`${GATE_PATH}/`) || pathname === GATE_API || pathname === '/robots.txt') {
    return withNoindex(NextResponse.next());
  }

  const passcode = gatePasscode();
  if (await gateTokenValid(req.cookies.get(GATE_COOKIE)?.value, passcode)) {
    return withNoindex(NextResponse.next());
  }

  if (pathname.startsWith('/api/')) {
    return withNoindex(NextResponse.json({error: 'Passcode required.'}, {status: 401}));
  }

  const target = req.nextUrl.clone();
  target.pathname = GATE_PATH;
  target.search = '';
  const next = `${pathname}${search}`;
  if (next !== '/') target.searchParams.set('next', next);
  return withNoindex(NextResponse.redirect(target, 307));
}

export const config = {
  // Skip build output and plain static files (images, video, audio, fonts) so the gate
  // page can load its own assets. Pages and API routes are all checked.
  matcher: [
    '/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:png|jpe?g|webp|avif|gif|svg|ico|mp4|webm|mov|mp3|m4a|wav|woff2?|ttf|otf|txt|xml|pdf)$).*)',
  ],
};
