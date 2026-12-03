// What lives in the yard at /compound: the floor pieces for the UV torch, the barking
// geckos that show up under it, and the timing for the emus and galahs. Copy follows
// the brand brief: no invented stone names or provenance, and nothing claimed about a
// reaction that opal does not reliably show.

export type Reaction = {
  /** Fluorescence colour under longwave UV, or null for no reaction. */
  glow: string | null;
  /** 0..1: how strongly it fluoresces. */
  strength: number;
  /** Seconds the afterglow (phosphorescence) takes to fade once the beam moves on; 0 for none. */
  afterglow: number;
};

export type Specimen = {
  id: string;
  /** Position on the compound photograph, 0..1 from the top-left. */
  x: number;
  y: number;
  /** Depth-map value under it (sampled from compound-depth-1280.webp), so it rides the parallax with the ground. */
  depth: number;
  /** Relative size, 1 = a thumb-sized chip. */
  size: number;
  reaction: Reaction;
  /** Shown while the beam is on it. */
  label: string;
};

const AFTER = 'Afterglow · phosphorescence, the glow that lingers';
export const AFTER_LABEL = AFTER;

// Clearly generic pieces lying on the yard floor, spread so a phone sees two or three
// at any pan position. Reactions vary on purpose: roughly half do nothing at all,
// including an opal chip, because not every opal fluoresces.
export const specimens: readonly Specimen[] = [
  {id: 'a', x: 0.1, y: 0.625, depth: 0.58, size: 1, reaction: {glow: '#d6e6ff', strength: 0.95, afterglow: 3.2},
    label: 'Opal chip · bluish-white fluorescence'},
  {id: 'b', x: 0.27, y: 0.665, depth: 0.718, size: 1.1, reaction: {glow: null, strength: 0, afterglow: 0},
    label: 'Potch · no reaction'},
  {id: 'c', x: 0.39, y: 0.7, depth: 0.769, size: 0.9, reaction: {glow: '#f2f0e8', strength: 0.8, afterglow: 0},
    label: 'Opal chip · white fluorescence, no afterglow'},
  {id: 'd', x: 0.5, y: 0.93, depth: 0.886, size: 1.4, reaction: {glow: '#e8eedc', strength: 0.35, afterglow: 0},
    label: 'Matrix fragment · faint, patchy glow'},
  {id: 'e', x: 0.66, y: 0.655, depth: 0.678, size: 1, reaction: {glow: null, strength: 0, afterglow: 0},
    label: 'Potch · no reaction'},
  {id: 'f', x: 0.8, y: 0.865, depth: 0.87, size: 1, reaction: {glow: '#cfe0ff', strength: 1, afterglow: 4.5},
    label: 'Opal chip · strong bluish-white'},
  {id: 'g', x: 0.9, y: 0.76, depth: 0.824, size: 1.1, reaction: {glow: '#d9f2c4', strength: 0.55, afterglow: 0},
    label: 'Common opal · greenish fluorescence'},
  {id: 'h', x: 0.62, y: 0.95, depth: 0.886, size: 0.8, reaction: {glow: '#f4f1ea', strength: 0.7, afterglow: 2.4},
    label: 'Opal chip · white, brief afterglow'},
  {id: 'i', x: 0.45, y: 0.84, depth: 0.851, size: 0.9, reaction: {glow: null, strength: 0, afterglow: 0},
    label: 'Opal chip · no reaction. Not every opal fluoresces'},
  {id: 'j', x: 0.3, y: 0.72, depth: 0.788, size: 1.5, reaction: {glow: null, strength: 0, afterglow: 0},
    label: 'Ironstone pebble · no reaction'},
  {id: 'k', x: 0.53, y: 0.655, depth: 0.678, size: 1.3, reaction: {glow: null, strength: 0, afterglow: 0},
    label: 'Quartzite pebble · no reaction'},
  {id: 'l', x: 0.96, y: 0.9, depth: 0.882, size: 0.9, reaction: {glow: '#dfe9ff', strength: 0.6, afterglow: 0},
    label: 'Opal chip · pale blue fluorescence'},
];

/** Size of a thumb-sized chip on the photograph, as a fraction of its width. */
export const SPECIMEN_SIZE = 0.01;

export const torchNote = {
  title: 'UV torch · 365 nm longwave',
  text: 'Sweep the beam across the yard floor. Some opal fluoresces under longwave UV, usually white or pale blue, sometimes greenish. Not every opal does, and plenty of pieces show nothing at all. A few keep glowing for a moment after the beam moves on: that lingering glow is phosphorescence. It is a curiosity, not a test of value or origin. The yard\u2019s night life is out too: barking geckos, scorpions, centipedes and wolf spiders, and they only show under the beam.',
  day: 'UV only shows in the dark, so the yard goes to night while the torch is on.',
};

// ---- Wildlife ------------------------------------------------------------------

/**
 * The emus' walking lane: open floor in front of the Workshop and HQ, behind the fire pit
 * and above the OPAL sign, with nothing standing in front of it. East of x 0.8 the lane
 * would run into the stone slabs and the boxing bag, so the birds come in from the west
 * edge, forage somewhere along the lane, turn round and walk back out the way they came.
 */
export const EMU_LANE = {y: 0.638, depth: 0.65, enter: -0.08, turnMin: 0.42, turnMax: 0.74};
/** An adult emu stands about 1.6 to 1.9 m; on that lane that is about this much of the photo's height. */
export const EMU_HEIGHT = 0.097;

/** Flies only come out once it is properly warm. */
export const FLY_MIN_TEMP = 25;

/**
 * Typical Andamooka daily range by month (degrees C, Jan..Dec), rounded from the
 * Roxby Downs / Woomera records. Used only when the live reading is unavailable.
 */
const CLIMATE = {
  max: [36, 35, 31, 26, 21, 18, 18, 20, 25, 28, 32, 34],
  min: [21, 21, 17, 13, 9, 6, 5, 6, 9, 12, 16, 19],
};

/** A rough temperature for this hour and month: coolest about 6 am, warmest about 3 pm. */
export function estimateTemperature(month: number, hour: number) {
  const max = CLIMATE.max[month], min = CLIMATE.min[month];
  const warming = hour >= 6 && hour <= 15;
  const k = warming ? (hour - 6) / 9 : ((hour < 6 ? hour + 24 : hour) - 15) / 15;
  const shape = warming ? 0.5 - 0.5 * Math.cos(Math.PI * k) : 0.5 + 0.5 * Math.cos(Math.PI * k);
  return min + (max - min) * shape;
}

// ---- Night life under the UV torch -------------------------------------------------

/** Open runs of floor the night critters cross (image space), clear of the dugout, chairs and the fire pit. */
export const CRITTER_LANES = [
  {y: 0.885, x0: 0.42, x1: 1.03, depth: 0.88},
  {y: 0.645, x0: -0.03, x1: 0.42, depth: 0.6},
  {y: 0.85, x0: 0.82, x1: 1.03, depth: 0.87},
] as const;

export type CritterKind = 'gecko' | 'scorpion' | 'centipede' | 'spider';

export type Critter = {
  name: string;
  label: string;
  /** Body length on the nearest floor, as a fraction of the photo's height. Each is drawn about three
   *  times life size so it reads on a phone (a 12 cm gecko would be about 0.017). */
  length: number;
  /** Fluorescence colour under the beam. */
  glow: string;
  /** Image widths per second while moving, seconds moving, seconds still. */
  speed: [number, number];
  run: [number, number];
  rest: [number, number];
  /** Freezes when the beam lands on it before moving off. */
  freezes: boolean;
};

// Nothing at night shows without the torch. Copy is deliberately plain for now:
// the colours and wording are placeholders until Lee's own blacklight notes come in.
export const CRITTERS: Record<CritterKind, Critter> = {
  gecko: {name: 'Barking gecko', label: 'Barking gecko · fluoresces under 365 nm UV', length: 0.05, glow: '#c8f7b4',
    speed: [0.06, 0.1], run: [0.25, 0.8], rest: [0.35, 1.6], freezes: true},
  scorpion: {name: 'Scorpion', label: 'Scorpion · fluoresces under 365 nm UV', length: 0.04, glow: '#8ff5e2',
    speed: [0.018, 0.03], run: [0.8, 2.2], rest: [1, 3.5], freezes: true},
  centipede: {name: 'Centipede', label: 'Centipede · fluoresces under 365 nm UV', length: 0.06, glow: '#e4f4a6',
    speed: [0.04, 0.06], run: [1.5, 4], rest: [0.2, 0.8], freezes: false},
  spider: {name: 'Wolf spider', label: 'Wolf spider · fluoresces under 365 nm UV', length: 0.03, glow: '#bfd8ff',
    speed: [0.09, 0.14], run: [0.15, 0.45], rest: [0.8, 3], freezes: true},
};
