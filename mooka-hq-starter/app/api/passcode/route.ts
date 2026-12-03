import {NextRequest, NextResponse} from 'next/server';
import {
  GATE_COOKIE,
  GATE_MAX_AGE,
  GATE_PATH,
  createGateToken,
  createProfileToken,
  gateEnabled,
  gatePasscode,
  gateProfile,
  passcodeMatches,
  profileLoginMatches,
  safeNext,
  type GateProfile,
} from '../../../lib/gate';

export const dynamic = 'force-dynamic';

// Failed attempts per connection. Kept in memory, so it is per server instance:
// it slows guessing down but is not a hard global limit. A long passcode does the rest.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 8;
const failures = new Map<string, {count: number; first: number}>();

function clientKey(req: NextRequest): string {
  return req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}

function lockedOut(key: string, now: number): boolean {
  const entry = failures.get(key);
  if (!entry) return false;
  if (now - entry.first > WINDOW_MS) {
    failures.delete(key);
    return false;
  }
  return entry.count >= MAX_FAILURES;
}

function recordFailure(key: string, now: number) {
  const entry = failures.get(key);
  if (!entry || now - entry.first > WINDOW_MS) failures.set(key, {count: 1, first: now});
  else entry.count += 1;
  if (failures.size > 5000) failures.clear();
}

// Relative Location headers, so redirects always stay on the host the visitor used.
function seeOther(path: string) {
  return new NextResponse(null, {status: 303, headers: {Location: path}});
}

function backToGate(error: string, next: string, profile?: GateProfile | null) {
  const params = new URLSearchParams({e: error});
  if (next !== '/') params.set('next', next);
  return seeOther(`${profile ? `${GATE_PATH}/${profile.id}` : GATE_PATH}?${params}`);
}

function isField(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 200;
}

function unlocked(next: string, token: string, req: NextRequest) {
  const res = seeOther(next);
  res.cookies.set(GATE_COOKIE, token, {
    httpOnly: true,
    secure: Boolean(process.env.VERCEL) || req.nextUrl.protocol === 'https:',
    sameSite: 'lax',
    path: '/',
    maxAge: GATE_MAX_AGE,
  });
  return res;
}

export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  const next = safeNext(form?.get('next'));
  // A named login (from /passcode/<id>) posts profile, username and password.
  const profile = gateProfile(form?.get('profile'));

  if (!gateEnabled()) return seeOther(next);

  const passcode = gatePasscode();
  if (!passcode) return backToGate('unset', next, profile);

  const key = clientKey(req);
  const now = Date.now();
  if (lockedOut(key, now)) return backToGate('locked', next, profile);

  let ok = false;
  if (profile) {
    const username = form?.get('username');
    const password = form?.get('password');
    ok = isField(username) && isField(password) && (await profileLoginMatches(profile, username, password));
  } else {
    const attempt = form?.get('passcode');
    ok = isField(attempt) && (await passcodeMatches(attempt, passcode));
  }

  if (!ok) {
    recordFailure(key, now);
    await new Promise(resolve => setTimeout(resolve, 600));
    return backToGate(lockedOut(key, now) ? 'locked' : 'wrong', next, profile);
  }

  failures.delete(key);
  const token = profile ? await createProfileToken(profile, passcode) : await createGateToken(passcode);
  return unlocked(next, token, req);
}

export function GET() {
  return seeOther(GATE_PATH);
}
