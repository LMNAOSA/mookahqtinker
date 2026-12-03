// Opal grading references used on the stone page and in the showroom sorter.
// Client-safe: no server-only imports.
//
// N1–N9 (body tone) and B1–B5 (brightness) are established opal-trade grading
// references. They are not Mooka Boys scales: never rename, rebrand or extend them,
// and never combine them into a single score.
//
// Each stone's grades come from Shopify product metafields (namespace `custom`):
//   custom.body_tone          single choice  N1 … N9
//   custom.brightness         single choice  B1 … B5
//   custom.colours_present    list of choices Red | Orange | Yellow | Green | Blue | Violet
//   custom.colour_description optional multi-line text
// Anything missing or outside the scale is treated as "not assessed", never guessed.

export const BODY_TONES = ['N1', 'N2', 'N3', 'N4', 'N5', 'N6', 'N7', 'N8', 'N9'] as const;
export type BodyTone = typeof BODY_TONES[number];

/** Neutral value steps from N1 (black) to N9 (white): the same swatches the showroom sorter uses. */
export const TONE_GREY: Record<BodyTone, string> = {
  N1: '#0d0d0c', N2: '#1f1f1d', N3: '#33322f', N4: '#4a4945', N5: '#66645f',
  N6: '#85837d', N7: '#a6a39c', N8: '#c7c4bc', N9: '#e6e3dc',
};

export const BRIGHTNESS = ['B1', 'B2', 'B3', 'B4', 'B5'] as const;
export type Brightness = typeof BRIGHTNESS[number];

/**
 * The brightness reference Mooka Boys adopts (supplied by Lee and Mat, 2026-11-27).
 * B1 is the most subdued, B5 the most vivid. Edit wording here only.
 */
export const BRIGHTNESS_REFERENCE: Record<Brightness, {term: string; definition: string}> = {
  B1: {term: 'Subdued', definition: 'Faint or subtle play-of-colour.'},
  B2: {term: 'Moderate', definition: 'Soft to moderately lively colour that needs specific lighting or movement to stand out.'},
  B3: {term: 'Bright', definition: 'Clear, eye-catching colour, though flashes may be more directional or moderate.'},
  B4: {term: 'Very bright', definition: 'Strong, lively colour across most of the stone.'},
  B5: {term: 'Vivid', definition: 'Intense, electric colour visible from almost any angle with minimal dead spots.'},
};

export const PLAY_COLOURS = ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Violet'] as const;
export type PlayColour = typeof PLAY_COLOURS[number];

/** Indicator chips for observed colours. Plain spectral hues, not a colour score. */
export const COLOUR_CHIP: Record<PlayColour, string> = {
  Red: '#d0312d', Orange: '#e47b25', Yellow: '#e6c33a', Green: '#2f9a54', Blue: '#2b6fd0', Violet: '#7b4fd1',
};

export type OpalGrading = {
  bodyTone: BodyTone | null;
  brightness: Brightness | null;
  /** Only the colours recorded for this stone, in spectral order. */
  colours: PlayColour[];
  colourDescription: string | null;
  // Room to grow without changing the panel's contract, e.g. colour coverage,
  // distribution maps, pattern, directional behaviour. Not implemented yet.
};

export const hasGrading = (g: OpalGrading | null | undefined): g is OpalGrading =>
  Boolean(g && (g.bodyTone || g.brightness || g.colours.length || g.colourDescription));

export function parseBodyTone(raw: string | null | undefined): BodyTone | null {
  const v = raw?.trim().toUpperCase();
  return v && (BODY_TONES as readonly string[]).includes(v) ? (v as BodyTone) : null;
}

export function parseBrightness(raw: string | null | undefined): Brightness | null {
  const v = raw?.trim().toUpperCase();
  return v && (BRIGHTNESS as readonly string[]).includes(v) ? (v as Brightness) : null;
}

/**
 * Accepts a Shopify list metafield value (a JSON array string) or, defensively, a
 * comma-separated string. Unknown colours are dropped; order follows the spectrum.
 */
export function parseColours(raw: string | null | undefined): PlayColour[] {
  if (!raw?.trim()) return [];
  let items: unknown = null;
  try { items = JSON.parse(raw); } catch { items = raw.split(','); }
  if (!Array.isArray(items)) items = [items];
  const seen = new Set(
    (items as unknown[])
      .filter((x): x is string => typeof x === 'string')
      .map(x => x.trim().toLowerCase()),
  );
  return PLAY_COLOURS.filter(c => seen.has(c.toLowerCase()));
}

export function parseGrading(meta: {body_tone?: string; brightness?: string; colours_present?: string; colour_description?: string}): OpalGrading {
  return {
    bodyTone: parseBodyTone(meta.body_tone),
    brightness: parseBrightness(meta.brightness),
    colours: parseColours(meta.colours_present),
    colourDescription: meta.colour_description?.trim() || null,
  };
}
