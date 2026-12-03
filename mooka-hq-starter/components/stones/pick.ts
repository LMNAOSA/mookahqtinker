// What the visitor has chosen in the showroom case, and which stones match it.
// One choice per scale (opal type, body tone, brightness); colours stack, and a
// stone must show every chosen colour. A stone whose grade is not recorded never
// matches a choice on that scale: nothing is guessed.
import type {CatalogStone} from '../../lib/stones';
import type {BodyTone, Brightness, PlayColour} from '../../lib/grading';

export type Pick = {
  variety: string | null;
  tone: BodyTone | null;
  brightness: Brightness | null;
  colours: PlayColour[];
};

export const NO_PICK: Pick = {variety: null, tone: null, brightness: null, colours: []};

export const isEmptyPick = (p: Pick) => !p.variety && !p.tone && !p.brightness && p.colours.length === 0;

export function matches(s: CatalogStone, p: Pick): boolean {
  if (p.variety && s.variety !== p.variety) return false;
  if (p.tone && s.bodyTone !== p.tone) return false;
  if (p.brightness && s.brightness !== p.brightness) return false;
  return p.colours.every(c => s.colours.includes(c));
}

/** How many stones would match if this one choice were changed, the rest kept. */
export const countWith = (stones: readonly CatalogStone[], p: Pick, change: Partial<Pick>) =>
  stones.filter(s => matches(s, {...p, ...change})).length;

/** "Crystal · N3 · B4 · Red + Green", for the register line. */
export function describePick(p: Pick): string {
  return [p.variety, p.tone, p.brightness, p.colours.length ? p.colours.join(' + ') : null].filter(Boolean).join(' · ');
}

export const pad = (n: number) => String(n).padStart(2, '0');
