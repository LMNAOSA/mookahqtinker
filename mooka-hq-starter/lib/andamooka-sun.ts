// The sun over Andamooka, computed in the browser with the NOAA solar position
// equations (good to about a minute). Everything keys off Andamooka's own clock
// (Australia/Adelaide), not the visitor's time zone.

export const ANDAMOOKA = {lat: -30.45, lon: 137.17, timeZone: 'Australia/Adelaide'};

/** The sun this far below the horizon or more counts as night (end of civil twilight). */
export const NIGHT_ALTITUDE = -6;
/** Below this and above NIGHT_ALTITUDE it is dusk (or dawn): the sun is down, the sky still lit, the lights on. */
export const DUSK_ALTITUDE = -0.833;
/** The roosters go off at sunrise; a visitor who arrives up to this long after still hears them, once. */
export const CHORUS_WINDOW_MS = 30 * 60 * 1000;

const RAD = Math.PI / 180;

const dayFormat = new Intl.DateTimeFormat('en-CA', {timeZone: ANDAMOOKA.timeZone, year: 'numeric', month: '2-digit', day: '2-digit'});
const timeFormat = new Intl.DateTimeFormat('en-AU', {timeZone: ANDAMOOKA.timeZone, hour: 'numeric', minute: '2-digit', hour12: true});

/** Andamooka calendar day, YYYY-MM-DD. */
export function andamookaDay(at: Date) {
  return dayFormat.format(at);
}

/** "6:04 am" in Andamooka time. */
export function andamookaClock(at: Date) {
  return timeFormat.format(at).toUpperCase().replace(/\s+/g, ' ');
}

function solar(ms: number) {
  const jc = (ms / 86400000 + 2440587.5 - 2451545) / 36525;
  const l0 = (280.46646 + jc * (36000.76983 + jc * 0.0003032)) % 360;
  const m = 357.52911 + jc * (35999.05029 - 0.0001537 * jc);
  const e = 0.016708634 - jc * (0.000042037 + 0.0000001267 * jc);
  const c = Math.sin(m * RAD) * (1.914602 - jc * (0.004817 + 0.000014 * jc))
    + Math.sin(2 * m * RAD) * (0.019993 - 0.000101 * jc) + Math.sin(3 * m * RAD) * 0.000289;
  const omega = 125.04 - 1934.136 * jc;
  const lambda = l0 + c - 0.00569 - 0.00478 * Math.sin(omega * RAD);
  const eps0 = 23 + (26 + (21.448 - jc * (46.815 + jc * (0.00059 - jc * 0.001813))) / 60) / 60;
  const eps = eps0 + 0.00256 * Math.cos(omega * RAD);
  const decl = Math.asin(Math.sin(eps * RAD) * Math.sin(lambda * RAD));
  const y = Math.tan((eps / 2) * RAD) ** 2;
  // Equation of time, minutes.
  const eqTime = 4 / RAD * (y * Math.sin(2 * l0 * RAD) - 2 * e * Math.sin(m * RAD)
    + 4 * e * y * Math.sin(m * RAD) * Math.cos(2 * l0 * RAD)
    - 0.5 * y * y * Math.sin(4 * l0 * RAD) - 1.25 * e * e * Math.sin(2 * m * RAD));
  return {decl, eqTime};
}

/** Sun altitude above the horizon at Andamooka, degrees. */
export function sunAltitude(at: Date) {
  const ms = at.getTime();
  const {decl, eqTime} = solar(ms);
  const utcMinutes = (ms / 60000) % 1440;
  const trueSolar = (((utcMinutes + eqTime + 4 * ANDAMOOKA.lon) % 1440) + 1440) % 1440;
  const hourAngle = (trueSolar / 4 - 180) * RAD;
  const lat = ANDAMOOKA.lat * RAD;
  const cosZenith = Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(hourAngle);
  return 90 - Math.acos(Math.max(-1, Math.min(1, cosZenith))) / RAD;
}

/** Sunrise at Andamooka on the Andamooka calendar day that contains `at`. */
export function sunriseOn(at: Date) {
  const [y, m, d] = andamookaDay(at).split('-').map(Number);
  const midnightUtc = Date.UTC(y, m - 1, d);
  // Two passes: estimate at solar noon, then refine at the sunrise estimate.
  let rise = midnightUtc + (720 - 4 * ANDAMOOKA.lon) * 60000;
  for (let i = 0; i < 2; i++) {
    const {decl, eqTime} = solar(rise);
    const lat = ANDAMOOKA.lat * RAD;
    const cosH = Math.cos(90.833 * RAD) / (Math.cos(lat) * Math.cos(decl)) - Math.tan(lat) * Math.tan(decl);
    const halfDay = Math.acos(Math.max(-1, Math.min(1, cosH))) / RAD; // degrees
    rise = midnightUtc + (720 - 4 * (ANDAMOOKA.lon + halfDay) - eqTime) * 60000;
  }
  return new Date(rise);
}

/** The next sunrise from `at` (today's if it is still to come, otherwise tomorrow's). */
export function nextSunrise(at: Date) {
  const today = sunriseOn(at);
  if (today.getTime() > at.getTime()) return today;
  return sunriseOn(new Date(at.getTime() + 24 * 3600 * 1000));
}

export type SkyLight = 'day' | 'dusk' | 'night';

/** Testing and preview overrides from the address bar: ?scene=night|dusk|day, ?sunrise=now. */
export function skyOverrides() {
  if (typeof window === 'undefined') return {scene: null as SkyLight | null, sunriseNow: false};
  const q = new URLSearchParams(window.location.search);
  const scene = q.get('scene');
  return {scene: scene === 'night' || scene === 'dusk' || scene === 'day' ? (scene as SkyLight) : null, sunriseNow: q.get('sunrise') === 'now'};
}

/** Day, dusk (civil twilight, evening or morning) or night over Andamooka at `at`. */
export function andamookaLight(at: Date): SkyLight {
  const {scene} = skyOverrides();
  if (scene) return scene;
  const alt = sunAltitude(at);
  return alt < NIGHT_ALTITUDE ? 'night' : alt < DUSK_ALTITUDE ? 'dusk' : 'day';
}

export function isAndamookaNight(at: Date) {
  return andamookaLight(at) === 'night';
}
