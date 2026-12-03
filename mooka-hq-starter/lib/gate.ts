// Passcode gate for the whole site, shared by middleware.ts, the passcode route,
// robots.txt and the sitemap. Runs on both the Edge and Node runtimes (Web Crypto only).
//
// Vercel environment variables:
//   SITE_PASSCODE  The passcode visitors type. Also signs the unlock cookie, so changing
//                  it signs everyone out. If it is missing the gate stays shut (fails closed).
//   SITE_GATE      "off" opens the site to the public (public launch).
//                  "on" forces the gate on outside Vercel too (local testing).
// On Vercel (production and previews) the gate is on unless SITE_GATE is "off".
// Locally and in CI it is off unless SITE_GATE is "on", so QA runs are not blocked.
// Environment variable changes apply to the next deployment, so redeploy after changing them.
//
// Named logins (GATE_PROFILES below) are a second way in: a personal sign-in page at
// /passcode/<id> with a username and password. Only a salted PBKDF2 hash of each password
// is kept here. Their cookies are also signed with SITE_PASSCODE, so changing SITE_PASSCODE
// signs them out too, and changing a profile's password hash signs that profile out.

export const GATE_COOKIE = 'mb_gate';
export const GATE_PATH = '/passcode';
export const GATE_API = '/api/passcode';
export const GATE_MAX_AGE = 60 * 60 * 24 * 90; // 90 days, so invited people are rarely asked again

export function gateEnabled(): boolean {
  const flag = (process.env.SITE_GATE || '').trim().toLowerCase();
  if (flag === 'off' || flag === 'false' || flag === '0') return false;
  if (flag === 'on' || flag === 'true' || flag === '1') return true;
  return Boolean(process.env.VERCEL);
}

export type GateProfile = {
  id: string;           // URL slug: /passcode/<id>
  username: string;     // compared without regard to case or surrounding spaces
  greeting: string;     // the sign-in panel heading
  passwordHash: string; // pbkdf2-sha256$<iterations>$<salt>$<hash>, base64url
};

export const GATE_PROFILES: readonly GateProfile[] = [
  {
    id: 'kogof',
    username: 'kogof',
    greeting: 'Welcome, kogof',
    passwordHash: 'pbkdf2-sha256$600000$XX6C_WxyqH3mtS83-BzVdA$wMKpV1SSxrkd25EghD9ccvxJMcnsKx_S6u7bxEdGz5M',
  },
  {
    id: 'eric',
    username: 'EricOlsen',
    greeting: 'Welcome, Eric',
    passwordHash: 'pbkdf2-sha256$600000$64LYFz6Pg74ixUJ26BSk8Q$1F4SG3skAWxOxJoUeqR7EdsQr98b7mynsVO9bX79R7A',
  },
  {
    id: 'keithf',
    username: 'KeithF',
    greeting: 'Welcome, Keith',
    passwordHash: 'pbkdf2-sha256$600000$UIgMn4mV5MZwFVEUujhHpA$h5-BWB8Iu8y_Es89Ibzla6G7NA6s_Fr719ORyDqkv3w',
  },
];

export function gateProfile(id: unknown): GateProfile | null {
  if (typeof id !== 'string') return null;
  return GATE_PROFILES.find(p => p.id === id.trim().toLowerCase()) || null;
}

// Which Vercel environment this deployment is (production, preview, development), for the
// "passcode not set" message, so it names the environment that is missing SITE_PASSCODE.
export function gateEnvironment(): string {
  return (process.env.VERCEL_ENV || (process.env.VERCEL ? 'production' : 'local')).trim().toLowerCase();
}

// Phone keyboards and copy-paste change characters people cannot see: curly quotes, long
// dashes, non-breaking spaces, accented letters in another Unicode form. Both the typed
// attempt and the stored passcode go through this, so those differences do not matter.
export function normalizePasscode(value: string): string {
  return value
    .normalize('NFC')
    .replace(/[\u2018\u2019\u201A\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u2033]/g, '"')
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/[\u00A0\u2000-\u200B\u202F\u205F\u3000\uFEFF]/g, ' ')
    .trim();
}

export function gatePasscode(): string | null {
  let code = normalizePasscode(process.env.SITE_PASSCODE || '');
  // A value pasted into Vercel with its quotes ("code" or 'code') keeps them; drop one matching pair.
  const wrapped = code.match(/^(["'])(.*)\1$/);
  if (wrapped) code = wrapped[2].trim();
  return code ? code : null;
}

const encoder = new TextEncoder();

function toBase64Url(bytes: ArrayBuffer): string {
  let binary = '';
  for (const b of new Uint8Array(bytes)) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function hmac(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']);
  return toBase64Url(await crypto.subtle.sign('HMAC', key, encoder.encode(message)));
}

// Constant-time comparison of two strings of any length.
function safeEqual(a: string, b: string): boolean {
  const len = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < len; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

// Compares hashes rather than the raw strings so timing says nothing about the passcode.
export async function passcodeMatches(attempt: string, passcode: string): Promise<boolean> {
  const [a, b] = await Promise.all([hmac('mb-gate-compare', normalizePasscode(attempt)), hmac('mb-gate-compare', passcode)]);
  return safeEqual(a, b);
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}

async function pbkdf2(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<string> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  return toBase64Url(await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt, iterations}, key, 256));
}

// Checks a named login. The password hash is always worked out, even for a wrong username,
// so the time taken does not say whether the username was right.
export async function profileLoginMatches(profile: GateProfile, username: string, password: string): Promise<boolean> {
  const [scheme, rounds, salt, expected] = profile.passwordHash.split('$');
  const iterations = Number(rounds);
  if (scheme !== 'pbkdf2-sha256' || !Number.isInteger(iterations) || iterations < 100000 || !salt || !expected) return false;
  const actual = await pbkdf2(normalizePasscode(password), fromBase64Url(salt), iterations);
  const nameOk = safeEqual(normalizePasscode(username).toLowerCase(), profile.username.toLowerCase());
  const passwordOk = safeEqual(actual, expected);
  return nameOk && passwordOk;
}

// Cookie value: v1.<expiry seconds>.<HMAC of the expiry, keyed by the passcode>.
export async function createGateToken(passcode: string, now = Date.now()): Promise<string> {
  const expires = Math.floor(now / 1000) + GATE_MAX_AGE;
  return `v1.${expires}.${await hmac(passcode, `mb-gate.v1.${expires}`)}`;
}

// Named login cookie: p1.<profile id>.<expiry seconds>.<HMAC keyed by the passcode>.
// The signed message includes the profile's password hash, so a new password signs it out.
export async function createProfileToken(profile: GateProfile, passcode: string, now = Date.now()): Promise<string> {
  const expires = Math.floor(now / 1000) + GATE_MAX_AGE;
  return `p1.${profile.id}.${expires}.${await hmac(passcode, `mb-gate.p1.${profile.id}.${expires}.${profile.passwordHash}`)}`;
}

async function profileTokenValid(token: string, passcode: string, now: number): Promise<boolean> {
  const [, id, expires, signature] = token.split('.');
  const profile = gateProfile(id);
  if (!profile || profile.id !== id || !/^\d{1,12}$/.test(expires || '') || !signature) return false;
  if (Number(expires) * 1000 < now) return false;
  return safeEqual(signature, await hmac(passcode, `mb-gate.p1.${profile.id}.${expires}.${profile.passwordHash}`));
}

export async function gateTokenValid(token: string | undefined, passcode: string | null, now = Date.now()): Promise<boolean> {
  if (!token || !passcode) return false;
  if (token.startsWith('p1.')) return profileTokenValid(token, passcode, now);
  const [version, expires, signature] = token.split('.');
  if (version !== 'v1' || !/^\d{1,12}$/.test(expires || '') || !signature) return false;
  if (Number(expires) * 1000 < now) return false;
  return safeEqual(signature, await hmac(passcode, `mb-gate.v1.${expires}`));
}

// Only same-site paths, so the form cannot be used to bounce visitors elsewhere.
export function safeNext(value: unknown): string {
  if (typeof value !== 'string') return '/';
  const next = value.trim();
  if (!next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return '/';
  if (next.startsWith(GATE_PATH) || next.startsWith(GATE_API)) return '/';
  return next.slice(0, 512);
}
