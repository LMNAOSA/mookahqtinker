// Shared view maths for the single-photograph 2.5D compound stage.
// The WebGL scene writes the live view every frame; the DOM pins read it, so
// each pin stays locked to its spot on the photograph during pan, parallax and
// the Opal Showroom push. Everything here is in image space (0..1 from the
// photograph's top-left) or screen space (0..1 from the viewport's top-left).

export const IMAGE_ASPECT = 2752 / 1536;
export const SCENE_SRC = '/compound/scene/compound-master-2560.webp';
export const DEPTH_SRC = '/compound/scene/compound-depth-1280.webp';
export const FALLBACK_SRC = '/compound/compound-master-1920.webp';

/** UV overscan: the image is drawn this much larger than the screen so parallax never reaches an edge. */
export const OVERSCAN = 1.045;
/** Parallax at full pointer deflection for the nearest ground, as a fraction of the screen. */
export const MAX_OFFSET = 0.004;
/** Extra forward swell of near ground during the showroom push. */
export const DISPLACEMENT = 0.28;
/** Depth below this (0..1) is sky and never moves. */
export const SKY_DEPTH = 0.08;

/** Campfire coal bed and the dugout stairs, image space. Measured on the photograph. */
export const FIRE = {x: 0.622, y: 0.778};
export const DUGOUT = {x: 0.17, y: 0.86};
/**
 * Windmill wheel hub on the master, in master pixels (2752 × 1536), and the wheel's outer radius.
 * MILL_SRC is baked from the master by scripts/bake-yard-overlays.py: left half the sky behind the
 * wheel (alpha = where the wheel may turn; the tail, tower and hub stand in front), right half the wheel.
 */
export const MILL = {x: 1939.75, y: 396.75, radius: 62, half: 72};
export const MILL_SRC = '/compound/scene/compound-mill.png';
/** Night emissive layer: lit sign letters and the backlit HQ M, added on top of the night grade. */
export const GLOW_SRC = '/compound/scene/compound-glow-2752.webp';
/** Zoom at the end of the Opal Showroom push. */
export const PUSH_ZOOM = 1.9;
/** Dolly toward a room's pin as it opens: extra zoom, and how far the view travels toward the pin. */
export const DOLLY_ZOOM = 0.16;
export const DOLLY_TRAVEL = 0.4;

export type View = {
  aspect: number;
  /** Image point at the centre of the screen. */
  center: {x: number; y: number};
  /** Image extent across the whole screen (UV per screen unit). */
  span: {x: number; y: number};
  /** Live parallax shift for depth 1, screen fraction. */
  shift: {x: number; y: number};
  /** Fraction of the image width visible on screen at rest. */
  scaleX: number;
  /** Image-width fraction one unit of pan slides the view. */
  panSlack: number;
};

export type SceneInput = {
  /** Pointer or tilt target, each axis -1..1 (y positive = down). */
  target: {x: number; y: number};
  /** Horizontal pan target -1..1. */
  pan: number;
  /** prefers-reduced-motion: parallax, embers, flicker, haze and grain held still. */
  still: boolean;
  /** uFocusBlur target. */
  focus: number;
  /** Opal Showroom push target, 0 or 1. */
  push: number;
  /** Image point the camera dollies toward while a room is open. */
  focusAt: {x: number; y: number};
  /** Night grade target, 0 day or 1 night (Andamooka sun below civil twilight). */
  night: number;
  view: View;
};

/** Depth weight used by the shader and the pins: sky 0, nearest ground 1. */
export function depthWeight(d: number) {
  const t = Math.max(0, Math.min(1, (d - SKY_DEPTH) / (1 - SKY_DEPTH)));
  return t * t * (3 - 2 * t);
}

/** Rest layout: the photograph cover-fits the screen, then is drawn OVERSCAN larger. */
export function layout(viewW: number, viewH: number): View {
  const aspect = viewW / Math.max(1, viewH);
  const fitX = Math.min(1, aspect / IMAGE_ASPECT);
  const fitY = Math.min(1, IMAGE_ASPECT / aspect);
  const span = {x: fitX / OVERSCAN, y: fitY / OVERSCAN};
  return {
    aspect,
    center: {x: 0.5, y: 0.5},
    span,
    shift: {x: 0, y: 0},
    scaleX: span.x,
    // The overscan margin stays reserved for parallax; pan only uses the photograph beyond it.
    panSlack: Math.max(0, (1 - fitX) / 2 - 0.004),
  };
}

/** Image point (0..1 from top-left) at a given depth → screen point (0..1 from top-left). */
export function project(x: number, fromTop: number, v: View, depth: number) {
  const w = depthWeight(depth);
  return {
    x: (x - v.center.x) / v.span.x + 0.5 + v.shift.x * w,
    y: (fromTop - v.center.y) / v.span.y + 0.5 + v.shift.y * w,
  };
}

/** Pan value that centres an image x position. */
export function panFor(x: number, v: View) {
  if (v.panSlack <= 0) return 0;
  return Math.max(-1, Math.min(1, (x - 0.5) / v.panSlack));
}

/** Apply damped pan, parallax and push to a rest layout, in place. */
export function applyMotion(rest: View, v: View, s: {pan: number; px: number; py: number; push: number; dolly: number; at: {x: number; y: number}}) {
  const zoom = (1 + (PUSH_ZOOM - 1) * s.push) * (1 + DOLLY_ZOOM * s.dolly);
  const cx = 0.5 + s.pan * rest.panSlack;
  v.aspect = rest.aspect;
  v.scaleX = rest.scaleX;
  v.panSlack = rest.panSlack;
  v.span.x = rest.span.x / zoom;
  v.span.y = rest.span.y / zoom;
  // The push glides the dugout to the centre while closing in.
  v.center.x = cx + (DUGOUT.x - cx) * s.push;
  v.center.y = 0.5 + (DUGOUT.y - 0.5) * s.push;
  // A room opening dollies in toward its pin.
  v.center.x += (s.at.x - v.center.x) * DOLLY_TRAVEL * s.dolly;
  v.center.y += (s.at.y - v.center.y) * DOLLY_TRAVEL * s.dolly;
  // Keep the zoomed window inside the photograph.
  const hx = v.span.x * OVERSCAN / 2, hy = v.span.y * OVERSCAN / 2;
  v.center.x = Math.max(hx, Math.min(1 - hx, v.center.x));
  v.center.y = Math.max(hy, Math.min(1 - hy, v.center.y));
  v.shift.x = s.px * MAX_OFFSET;
  v.shift.y = s.py * MAX_OFFSET * 0.5;
}
