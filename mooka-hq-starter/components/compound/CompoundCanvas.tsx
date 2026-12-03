'use client';

import {Suspense, useEffect, useMemo, useRef} from 'react';
import {Canvas, useFrame, useLoader, useThree} from '@react-three/fiber';
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh,
  NoColorSpace, OrthographicCamera, PlaneGeometry, Points, Scene, ShaderMaterial, TextureLoader, Vector2, WebGLRenderTarget,
} from 'three';
import type {Texture} from 'three';
import {DEPTH_SRC, DISPLACEMENT, FIRE, GLOW_SRC, MILL, MILL_SRC, OVERSCAN, SCENE_SRC, SKY_DEPTH, applyMotion, depthWeight, layout, project} from './compound-view';
import type {SceneInput, View} from './compound-view';

// One photograph, one depth map. The master is drawn on a 128 × 72 mesh whose
// vertices shift by the smoothed depth under them, so the sky stays locked while the buildings, fire and dugout move
// as one continuous surface: no plates, no seams, no ghosting. Then one
// full-screen post pass (depth-of-field blur, vignette, grain, firelight).

const LERP = 0.06;          // damping per 60 fps frame
const FOCUS_SECONDS = 0.6;  // uFocusBlur and the dolly, 0 → 1
const PUSH_SECONDS = 0.7;   // Opal Showroom push
const EMBERS = 28;
const EMBER_PX = 1.5;       // CSS pixels
const FIRE_DEPTH = 0.74;    // depth-map value at the coal bed
const NIGHT_SECONDS = 2.5;  // day ↔ night grade

const depthFn = /* glsl */ `
  float weight(float d) {
    float t = clamp((d - ${SKY_DEPTH.toFixed(3)}) / ${(1 - SKY_DEPTH).toFixed(3)}, 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
  }
`;

const sceneVertex = /* glsl */ `
  uniform sampler2D uDepth;
  uniform vec2 uCenter;
  uniform vec2 uSpan;
  uniform vec2 uShift;
  uniform float uPush;
  varying vec2 vUv;
  varying float vW;
  ${depthFn}
  void main() {
    // Screen position of this vertex at rest, top-down, overscanned past every edge.
    vec2 s = 0.5 + (vec2(uv.x, 1.0 - uv.y) - 0.5) * ${OVERSCAN.toFixed(3)};
    vec2 im = uCenter + (s - 0.5) * uSpan;
    float w = weight(texture2D(uDepth, im).r);
    vUv = im;
    vW = w;
    // Depth displacement: parallax shift, and near ground swells forward during the push.
    s += uShift * w;
    s = 0.5 + (s - 0.5) * (1.0 + ${DISPLACEMENT.toFixed(2)} * w * uPush * 0.5);
    gl_Position = vec4(s.x * 2.0 - 1.0, 1.0 - s.y * 2.0, 0.0, 1.0);
  }
`;
const sceneFragment = /* glsl */ `
  precision highp float;
  uniform sampler2D uMap;
  uniform sampler2D uDepth;
  uniform vec2 uSpan;
  uniform vec2 uShift;
  uniform vec2 uFire;
  uniform float uTime;
  uniform float uMotion;
  uniform float uNight;
  uniform float uMill;
  uniform sampler2D uMillTex;
  uniform sampler2D uGlow;
  varying vec2 vUv;
  varying float vW;
  ${depthFn}
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p) { return 0.5 * noise(p) + 0.3 * noise(p * 2.03 + 7.1) + 0.2 * noise(p * 4.01 + 3.7); }
  float segment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
  }
  // A distant bird: a shallow gull-wing V, flapping, in image units.
  float bird(vec2 uv, vec2 c, float size, float phase) {
    vec2 p = (uv - c) * vec2(${(2752 / 1536).toFixed(4)}, 1.0) / size;
    float flap = sin(uTime * 7.0 + phase) * 0.45;
    float d = min(segment(p, vec2(0.0), vec2(-1.0, -0.35 - flap)), segment(p, vec2(0.0), vec2(1.0, -0.35 - flap)));
    return 1.0 - smoothstep(0.07, 0.16, d);
  }
  // The windmill wheel, from its own baked layer (MILL_SRC): the sky behind it stays put, the wheel turns
  // about the measured hub, and the tail vane, tower and hub, which stand in front, are left as photographed.
  // Returns the composited colour, and in .a how much of the pixel is sky (-1: leave the sky mask as is).
  const vec2 MILL_C = vec2(${MILL.x.toFixed(1)}, ${MILL.y.toFixed(1)});
  vec4 millWheel(vec3 col, vec2 uv) {
    vec2 p = uv * vec2(2752.0, 1536.0) - MILL_C;
    const float S = ${(2 * MILL.half).toFixed(1)};
    vec4 plate = texture2D(uMillTex, vec2((p.x + S * 0.5) / (2.0 * S), (p.y + S * 0.5) / S));
    if (plate.a < 0.01) return vec4(col, -1.0);
    float c = cos(uMill), s = sin(uMill);
    vec2 q = vec2(c * p.x + s * p.y, -s * p.x + c * p.y);
    vec4 wheel = texture2D(uMillTex, vec2(0.5 + (q.x + S * 0.5) / (2.0 * S), (q.y + S * 0.5) / S));
    return vec4(mix(col, mix(plate.rgb, wheel.rgb, wheel.a), plate.a), 1.0 - wheel.a);
  }
  float box(vec2 p, vec4 r, float f) {
    return smoothstep(r.x - f, r.x + f, p.x) * smoothstep(r.z + f, r.z - f, p.x)
      * smoothstep(r.y - f, r.y + f, p.y) * smoothstep(r.w + f, r.w - f, p.y);
  }
  // Day for night: moonlight two to three stops down, cool and mostly desaturated.
  vec3 moonGrade(vec3 day) {
    float lum = dot(day, vec3(0.299, 0.587, 0.114));
    return mix(vec3(lum), day, 0.18) * vec3(0.5, 0.6, 0.9) * (0.09 + 0.3 * lum);
  }
  // The sky after sundown: an afterglow at dusk (indigo overhead, rose and amber on the horizon, the
  // clouds kept), deepening into a clear desert night with stars.
  vec3 skyGrade(vec3 day, vec2 uv, float night) {
    float lum = dot(day, vec3(0.299, 0.587, 0.114));
    float hz = smoothstep(0.05, 0.36, uv.y);
    vec3 dusk = mix(vec3(0.07, 0.08, 0.2), mix(vec3(0.36, 0.2, 0.28), vec3(0.78, 0.42, 0.26), smoothstep(0.24, 0.36, uv.y)), hz) * (0.55 + 0.6 * lum);
    vec3 sky = mix(vec3(0.014, 0.022, 0.048), vec3(0.05, 0.068, 0.115), smoothstep(0.0, 0.4, uv.y)) + vec3(0.025, 0.03, 0.045) * lum;
    vec2 g = uv * vec2(1100.0, 614.0);
    float h = hash(floor(g));
    float twinkle = 0.65 + 0.35 * sin(uTime * (0.8 + 2.0 * fract(h * 13.0)) + h * 60.0);
    float star = step(0.9972, h) * (1.0 - smoothstep(0.08, 0.42, length(fract(g) - 0.5)));
    sky += vec3(0.85, 0.9, 1.0) * star * twinkle * (0.45 + 0.55 * fract(h * 71.0)) * smoothstep(0.36, 0.1, uv.y);
    return mix(dusk, sky, smoothstep(0.6, 0.95, night));
  }
  // The yard's own lights, on from dusk: Workshop and Shed tubes, the verandah string lights, the dugout
  // stair lamps, the fire, light spilling out of the open fronts, and the GLOW_SRC layer (the sign
  // letters lit from within, the HQ M backlit against the cladding).
  vec3 yardLights(vec3 day, vec2 uv, float flicker, vec3 glow) {
    // Tube light is brightest up under the roof and falls away toward the floor and the yard.
    float workshop = box(uv, vec4(0.07, 0.385, 0.3, 0.6), 0.018) * mix(1.0, 0.45, smoothstep(0.4, 0.6, uv.y));
    float shed = box(uv, vec4(0.74, 0.425, 0.958, 0.625), 0.018) * mix(1.0, 0.45, smoothstep(0.44, 0.62, uv.y));
    float tubes = max(workshop, shed);
    float porch = box(uv, vec4(0.345, 0.395, 0.66, 0.585), 0.01);
    vec2 sd = (uv - vec2(0.245, 0.885)) / vec2(0.11, 0.1);
    float stairs = exp(-dot(sd, sd) * 1.4);
    vec2 fd = (uv - uFire) / vec2(0.13, 0.085);
    float fire = exp(-dot(fd, fd) * 1.6) * (0.78 + 0.22 * flicker);
    vec3 col = day * (vec3(0.6, 0.63, 0.66) * tubes + vec3(1.0, 0.85, 0.65) * 0.62 * porch + vec3(1.0, 0.8, 0.55) * 0.5 * stairs + vec3(1.0, 0.62, 0.35) * 1.35 * fire);
    vec2 pw = (uv - vec2(0.19, 0.67)) / vec2(0.16, 0.06);
    vec2 pp = (uv - vec2(0.5, 0.63)) / vec2(0.22, 0.055);
    vec2 ps = (uv - vec2(0.865, 0.66)) / vec2(0.11, 0.055);
    col += day * (vec3(0.7, 0.78, 0.9) * 0.9 * exp(-dot(pw, pw) * 1.2) + vec3(1.0, 0.72, 0.42) * 0.85 * exp(-dot(pp, pp) * 1.2) + vec3(0.75, 0.8, 0.9) * 0.8 * exp(-dot(ps, ps) * 1.2));
    // GLOW_SRC channels: r = sign letters (warm white), g = the M's backlight (amber, kept off the CTA red).
    return col + (glow.r * vec3(1.0, 0.9, 0.74) + glow.g * vec3(1.0, 0.52, 0.18)) * (0.94 + 0.06 * flicker);
  }
  void main() {
    // No per-pixel depth lookup here: sampling a sharp depth edge per pixel
    // smears thin structures (the windmill, tank, rooflines). Parallax comes
    // only from the mesh, over a heavily smoothed depth map, so every
    // structure moves as one rigid piece.
    vec2 uv = vUv;

    // Heat haze: a tight refraction column rising off the coal bed.
    vec2 hd = (uv - vec2(uFire.x, uFire.y - 0.04)) / vec2(0.02, 0.045);
    float haze = exp(-dot(hd, hd)) * smoothstep(uFire.y + 0.004, uFire.y - 0.018, uv.y) * uMotion;
    float y = uv.y * 1536.0, x = uv.x * 2752.0;
    vec2 wobble = vec2(
      sin(y * 0.55 - uTime * 7.0 + sin(x * 0.11) * 1.5) + 0.6 * sin(y * 0.93 - uTime * 11.0 + x * 0.07),
      0.5 * cos(y * 0.41 - uTime * 6.0 + x * 0.09)
    );
    uv += wobble * haze * vec2(0.00055, 0.00035);

    vec3 col = texture2D(uMap, uv).rgb;
    // The windmill wheel turns over the sky it hides; inside its disc the sky mask follows the wheel.
    vec4 lit = texture2D(uGlow, vUv);
    vec2 mp = vUv * vec2(2752.0, 1536.0) - MILL_C;
    if (dot(mp, mp) < ${((MILL.radius + 3) ** 2).toFixed(1)}) {
      vec4 wheel = millWheel(col, vUv);
      col = wheel.rgb;
      if (wheel.a >= 0.0) lit.b = wheel.a;
    }

    // Coal flicker, masked to the hot pixels inside the fire ring.
    vec2 cd = (uv - uFire) / vec2(0.034, 0.017);
    float ring = exp(-dot(cd, cd) * 1.3);
    float hot = smoothstep(0.5, 0.82, col.r - col.b) * smoothstep(0.75, 0.45, col.g / max(col.r, 0.001));
    float f = 0.55 + 0.45 * sin(uTime * 13.0 + uv.x * 900.0) * sin(uTime * 7.3 + uv.y * 1300.0 + 1.7);
    float glow = ring * hot * (0.08 + 0.32 * f) * uMotion;
    col += col * vec3(1.0, 0.5, 0.18) * glow;

    // Campfire smoke: a thin plume curling up and leaning off on the breeze.
    float h = (uFire.y - 0.01 - uv.y) / 0.2;
    if (h > 0.0 && h < 1.0) {
      float cx = uFire.x + h * h * 0.06 + sin(h * 5.0 - uTime * 0.5) * 0.004 * h;
      float wdt = 0.006 + h * 0.028;
      float body = exp(-pow((uv.x - cx) / wdt, 2.0)) * smoothstep(0.0, 0.12, h) * (1.0 - smoothstep(0.45, 1.0, h));
      float wisp = fbm(vec2((uv.x - cx) * 90.0, uv.y * 40.0 + uTime * 0.35));
      float smoke = body * smoothstep(0.3, 0.75, wisp) * 0.4;
      col = mix(col, vec3(0.84, 0.82, 0.8), smoke);
    }

    // Cloud shadow drifting slowly across the yard and roofs (sky untouched).
    float cloud = smoothstep(0.45, 0.75, fbm(uv * vec2(2.2, 3.4) + vec2(uTime * 0.012, uTime * 0.004)));
    col *= 1.0 - 0.07 * cloud * smoothstep(0.05, 0.25, vW);

    // Two birds working the thermals over the ridge, now and then.
    if (uv.y < 0.3 && uMotion > 0.5 && uNight < 0.5) {
      float t1 = fract(uTime / 46.0), t2 = fract(uTime / 46.0 + 0.37);
      vec2 b1 = vec2(-0.1 + t1 * 1.3, 0.16 + sin(t1 * 9.0) * 0.015);
      vec2 b2 = vec2(1.1 - t2 * 1.25, 0.11 + sin(t2 * 7.0 + 1.0) * 0.012);
      float birds = max(bird(uv, b1, 0.005, 0.0), bird(uv, b2, 0.0042, 2.1));
      col = mix(col, vec3(0.16, 0.13, 0.11), birds * 0.8);
    }

    // Dusk (uNight about 0.55) and night (1): the ground under moonlight, the sky from the sky mask
    // (lit.b, baked from the depth map), and the yard's lights on from dusk.
    if (uNight > 0.001) {
      vec3 day = col;
      col = mix(day, moonGrade(day), uNight);
      col = mix(col, skyGrade(day, uv, uNight), lit.b * smoothstep(0.0, 0.45, uNight));
      col += smoothstep(0.2, 0.5, uNight) * yardLights(day, uv, f, lit.rgb);
    }

    // The campfire: live flames licking up off the logs. A small fire by day, taller at sundown, and a
    // full campfire once it is properly dark (Lee, 2026-11-25 and 2026-11-30). Worked in master pixels
    // (y up from the log bed), so it keeps its shape on every screen.
    {
      float k = smoothstep(0.0, 1.0, uNight);
      float H = mix(36.0, 132.0, k);
      float W = mix(26.0, 70.0, k);
      vec2 p = vec2(uv.x * 2752.0 - (uFire.x * 2752.0 + 6.0), (uFire.y * 1536.0 - 14.0) - uv.y * 1536.0);
      if (p.y > -20.0 && p.y < H * 1.5 && abs(p.x) < W * 1.8) {
        float t = uTime;
        float h = p.y / H;
        float hp = max(h, 0.0);
        // Turbulence rising through the fire: it bends the tongues and eats holes in them near the tips.
        float n1 = fbm(vec2(p.x / W * 1.6, h * 1.8 - t * 2.1));
        float n2 = fbm(vec2(p.x / W * 3.8 + 3.1, h * 3.6 - t * 3.3));
        float xw = p.x / W + (n1 - 0.5) * 0.8 * hp + sin(t * 1.5 + h * 2.6) * 0.06 * hp;
        // Four tongues of different heights, each leaping on its own beat: a fire, not a candle.
        float body = 0.0;
        for (int i = 0; i < 4; i++) {
          float fi = float(i);
          float ox = -0.48 + fi * 0.32 + sin(t * (0.9 + fi * 0.37) + fi * 2.0) * 0.05;
          float hs = (fi == 1.0 ? 1.0 : fi == 2.0 ? 0.82 : fi == 0.0 ? 0.6 : 0.5) * (0.86 + 0.14 * sin(t * (4.1 + fi * 1.3) + fi * 1.7) * sin(t * (2.3 + fi) + fi));
          float th = clamp(h / hs, 0.0, 1.0);
          float wdt = 0.42 * pow(1.0 - th, 0.85) * min(1.0, th * 2.6 + 0.45);
          float tongue = (1.0 - smoothstep(0.35, 1.0, abs(xw - ox) / max(wdt, 0.001)));
          body = max(body, tongue);
        }
        body *= smoothstep(-0.18, 0.04, h);
        float heat = body - n2 * 0.85 * smoothstep(0.08, 0.85, h);
        float flame = smoothstep(0.06, 0.38, heat) * (1.0 - 0.45 * smoothstep(0.3, 1.0, h));
        float core = smoothstep(0.42, 0.85, heat) * (1.0 - smoothstep(0.1, 0.5, h));
        vec3 fc = mix(vec3(0.86, 0.24, 0.04), vec3(1.0, 0.58, 0.14), smoothstep(0.05, 0.55, heat));
        fc = mix(fc, vec3(1.0, 0.88, 0.58), core);
        col = mix(col, fc, flame * mix(0.8, 0.95, k));
        col += fc * flame * 0.32 * k;
        // A warm bloom hanging over the fire after dark.
        vec2 bq = vec2(p.x / (W * 1.9), (p.y - H * 0.35) / (H * 1.1));
        col += vec3(1.0, 0.5, 0.16) * exp(-dot(bq, bq) * 1.6) * 0.22 * k * (0.9 + 0.1 * sin(t * 9.0));
      }
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

const emberVertex = /* glsl */ `
  attribute vec4 aSeed;
  uniform vec2 uCenter;
  uniform vec2 uSpan;
  uniform vec2 uShift;
  uniform vec2 uFire;
  uniform float uTime;
  uniform float uW;
  uniform float uPx;
  uniform float uNight;
  varying float vLife;
  void main() {
    float t = uTime * (0.32 + 0.3 * aSeed.y) + aSeed.x;
    float life = fract(t);
    vec2 im = uFire + vec2((aSeed.z - 0.5) * 0.045, -0.006);
    // Sparks fly higher off the full night fire.
    im.y -= life * 0.03 * (0.6 + 0.7 * aSeed.w) * (1.0 + 1.8 * uNight);
    im.x += sin(t * 9.0 + aSeed.w * 6.2831) * 0.0025 * life;
    vec2 s = (im - uCenter) / uSpan + 0.5 + uShift * uW;
    vLife = life;
    gl_Position = vec4(s.x * 2.0 - 1.0, 1.0 - s.y * 2.0, 0.0, 1.0);
    gl_PointSize = uPx;
  }
`;
const emberFragment = /* glsl */ `
  precision highp float;
  uniform float uMotion;
  varying float vLife;
  void main() {
    // Sharp pinpricks: quick ignite, gone by mid-life.
    float a = smoothstep(0.0, 0.05, vLife) * (1.0 - smoothstep(0.18, 0.5, vLife)) * uMotion;
    vec3 c = mix(vec3(1.0, 0.86, 0.6), vec3(1.0, 0.42, 0.12), smoothstep(0.0, 0.45, vLife));
    gl_FragColor = vec4(c * a, 1.0);
  }
`;

const postVertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
const postFragment = /* glsl */ `
  precision highp float;
  uniform sampler2D uScene;
  uniform float uFocusBlur;
  uniform float uTime;
  uniform float uMotion;
  uniform float uPush;
  uniform float uAspect;
  uniform vec2 uFire;
  uniform vec2 uVel;
  uniform float uZoom;
  uniform vec2 uZoomAt;
  varying vec2 vUv;
  const vec3 OBSIDIAN = vec3(0.0431, 0.0431, 0.0392);
  void main() {
    vec2 c = (vUv - 0.5) * vec2(uAspect, 1.0);
    float radialDist = clamp(length(c) / length(vec2(uAspect, 1.0) * 0.5), 0.0, 1.0);

    // 16 taps shared by golden-angle depth-of-field and camera-motion streaks:
    // sideways smear while panning, radial zoom streaks while dollying in or out.
    vec2 streak = uVel + (vUv - uZoomAt) * uZoom;
    float sl = length(streak);
    if (sl > 0.045) streak *= 0.045 / sl;
    vec3 col;
    if (uFocusBlur > 0.001 || sl > 0.0006) {
      float radius = uFocusBlur * (0.25 + 0.75 * radialDist) * 0.012;
      vec3 acc = vec3(0.0);
      for (int i = 0; i < 16; i++) {
        float fi = float(i);
        float r = sqrt((fi + 0.5) / 16.0) * radius;
        float a = fi * 2.39996323;
        vec2 o = vec2(cos(a) / uAspect, sin(a)) * r + streak * (fi / 15.0 - 0.5);
        acc += texture2D(uScene, vUv + o).rgb;
      }
      col = acc / 16.0;
    } else {
      col = texture2D(uScene, vUv).rgb;
    }

    // Firelight: a faint warm pulse on the ground right around the ring.
    float pulse = sin(uTime * 3.7) * cos(uTime * 6.1) * uMotion;
    vec2 fd = (vUv - uFire) * vec2(uAspect, 1.6);
    float fireMask = exp(-dot(fd, fd) / 0.006);
    col *= 1.0 + pulse * 0.04 * fireMask * vec3(1.0, 0.9, 0.76);

    // A faint lens fall-off at rest, deepening to a heavy vignette while a room is open.
    col *= mix(1.0, 0.36, uFocusBlur * radialDist) * (1.0 - 0.1 * smoothstep(0.55, 1.0, radialDist));

    // 35mm grain, monochrome.
    // Cells of about 1.5 device pixels read as film grain rather than digital noise,
    // and it sits mostly in the midtones, as it does on negative stock.
    vec2 cell = floor(gl_FragCoord.xy / 1.5);
    float n = fract(sin(dot(cell + floor(uTime * 24.0) * vec2(17.0, 31.0), vec2(12.9898, 78.233))) * 43758.5453);
    float mid = 1.0 - abs(dot(col, vec3(0.299, 0.587, 0.114)) * 2.0 - 1.0);
    col += (n - 0.5) * 0.04 * (0.45 + 0.55 * mid);

    // Showroom push: radial fade to obsidian.
    float fade = smoothstep(0.3, 1.0, uPush * 1.35 - (1.0 - radialDist) * 0.45);
    gl_FragColor = vec4(mix(col, OBSIDIAN, fade), 1.0);
  }
`;

function emberGeometry() {
  const geo = new BufferGeometry();
  const seed = new Float32Array(EMBERS * 4);
  for (let i = 0; i < EMBERS; i++) seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
  geo.setAttribute('position', new BufferAttribute(new Float32Array(EMBERS * 3), 3));
  geo.setAttribute('aSeed', new BufferAttribute(seed, 4));
  return geo;
}

function Stage({input, onReady}: {input: React.RefObject<SceneInput>; onReady: () => void}) {
  const [map, depth, mill, glow] = useLoader(TextureLoader, [SCENE_SRC, DEPTH_SRC, MILL_SRC, GLOW_SRC]) as Texture[];
  const {gl, size} = useThree();
  const state = useRef({x: 0, y: 0, pan: 0, focus: 0, push: 0, time: 0, cx: 0.5, cy: 0.5, sx: 1, night: -1, mill: 0});
  const rest = useRef<View>(layout(size.width, size.height));

  const built = useMemo(() => {
    const view = {uCenter: {value: new Vector2(0.5, 0.5)}, uSpan: {value: new Vector2(1, 1)}, uShift: {value: new Vector2()}};
    const fire = {uFire: {value: new Vector2(FIRE.x, FIRE.y)}};
    const time = {uTime: {value: 0}, uMotion: {value: 1}, uNight: {value: 0}};

    const sceneMaterial = new ShaderMaterial({
      vertexShader: sceneVertex, fragmentShader: sceneFragment, depthTest: false, depthWrite: false,
      uniforms: {uMap: {value: map}, uDepth: {value: depth}, uMillTex: {value: mill}, uGlow: {value: glow}, uPush: {value: 0}, uMill: {value: 0}, ...view, ...fire, ...time},
    });
    const photo = new Mesh(new PlaneGeometry(1, 1, 128, 72), sceneMaterial);
    photo.frustumCulled = false;

    const emberMaterial = new ShaderMaterial({
      vertexShader: emberVertex, fragmentShader: emberFragment,
      transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending,
      uniforms: {uW: {value: depthWeight(FIRE_DEPTH)}, uPx: {value: EMBER_PX}, ...view, ...fire, ...time},
    });
    const embers = new Points(emberGeometry(), emberMaterial);
    embers.frustumCulled = false;
    embers.renderOrder = 1;

    const sceneGraph = new Scene();
    sceneGraph.add(photo, embers);

    const target = new WebGLRenderTarget(1, 1, {minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false});
    target.texture.colorSpace = NoColorSpace;
    const post = new ShaderMaterial({
      vertexShader: postVertex, fragmentShader: postFragment, depthTest: false, depthWrite: false,
      uniforms: {
        uScene: {value: target.texture}, uFocusBlur: {value: 0}, uTime: {value: 0}, uMotion: {value: 1},
        uPush: {value: 0}, uAspect: {value: 1}, uFire: {value: new Vector2(0.5, 0.5)},
        uVel: {value: new Vector2()}, uZoom: {value: 0}, uZoomAt: {value: new Vector2(0.5, 0.5)},
      },
    });
    const postScene = new Scene();
    const quad = new Mesh(new PlaneGeometry(2, 2), post);
    quad.frustumCulled = false;
    postScene.add(quad);
    return {photo, sceneMaterial, embers, emberMaterial, sceneGraph, target, post, postScene, camera: new OrthographicCamera(-1, 1, 1, -1, 0, 1)};
  }, [map, depth, mill, glow]);

  useEffect(() => {
    [map, depth, mill, glow].forEach(t => {
      t.colorSpace = NoColorSpace;
      t.flipY = false; // image space is top-down throughout
      t.generateMipmaps = true;
      t.minFilter = LinearMipmapLinearFilter;
      t.magFilter = LinearFilter;
      t.needsUpdate = true;
    });
    onReady();
    return () => {
      built.photo.geometry.dispose();
      built.sceneMaterial.dispose();
      built.embers.geometry.dispose();
      built.emberMaterial.dispose();
      built.target.dispose();
      built.post.dispose();
    };
  }, [built, map, depth, onReady]);

  // Rest layout for this viewport.
  useEffect(() => {
    const inp = input.current;
    rest.current = layout(size.width, size.height);
    if (inp) inp.view = layout(size.width, size.height);
    const dpr = gl.getPixelRatio();
    built.target.setSize(Math.round(size.width * dpr), Math.round(size.height * dpr));
    built.post.uniforms.uAspect.value = size.width / Math.max(1, size.height);
    built.emberMaterial.uniforms.uPx.value = Math.max(1, EMBER_PX * dpr);
  }, [size.width, size.height, gl, built, input]);

  useFrame((_, rawDelta) => {
    const inp = input.current;
    if (!inp) return;
    const delta = Math.min(rawDelta, 0.1);
    const s = state.current;
    const k = 1 - Math.pow(1 - LERP, delta * 60);
    s.x += ((inp.still ? 0 : inp.target.x) - s.x) * k;
    s.y += ((inp.still ? 0 : inp.target.y) - s.y) * k;
    s.pan += (inp.pan - s.pan) * k;
    const step = delta / FOCUS_SECONDS;
    s.focus += Math.max(-step, Math.min(step, inp.focus - s.focus));
    const pushStep = delta / PUSH_SECONDS;
    s.push += Math.max(-pushStep, Math.min(pushStep, inp.push - s.push));
    if (!inp.still) s.time = (s.time + delta) % 1000;
    // Night arrives over a couple of seconds; on first paint it is simply there.
    if (s.night < 0) s.night = inp.night;
    const nightStep = delta / NIGHT_SECONDS;
    s.night += Math.max(-nightStep, Math.min(nightStep, inp.night - s.night));
    // The windmill idles in a light breeze and spins up through the gusts. The wind drops off after
    // sundown, so the wheel runs down to a stop through dusk and stays still at night (Lee, 2026-11-30).
    if (!inp.still) {
      const t = s.time;
      const gust = Math.max(0, Math.sin(t * 0.21) * Math.sin(t * 0.077 + 1.3));
      const n = Math.max(0, s.night);
      const calm = 1 - Math.min(1, Math.max(0, (n - 0.12) / 0.38));
      const breeze = calm * calm * (3 - 2 * calm);
      s.mill = (s.mill + (0.35 + 2.6 * gust * gust) * breeze * delta) % (Math.PI * 2);
    }
    const focus = s.focus * s.focus * (3 - 2 * s.focus);
    const push = s.push * s.push * (3 - 2 * s.push);

    const v = inp.view;
    applyMotion(rest.current, v, {pan: s.pan, px: s.x, py: s.y, push, dolly: focus, at: inp.focusAt});

    // Camera motion this frame, per 60 fps frame, for the streak blur.
    const f = Math.max(delta * 60, 0.25);
    const streakFrames = inp.still ? 0 : 5;
    const vx = (s.cx - v.center.x) / v.span.x / f * streakFrames;
    const vy = (v.center.y - s.cy) / v.span.y / f * streakFrames;
    const zr = (s.sx / v.span.x - 1) / f * streakFrames * 1.6;
    s.cx = v.center.x; s.cy = v.center.y; s.sx = v.span.x;
    const at = project(inp.focusAt.x, inp.focusAt.y, v, 0.5);
    const pushing = s.push > 0.001;
    built.post.uniforms.uVel.value.set(vx, vy);
    built.post.uniforms.uZoom.value = zr;
    built.post.uniforms.uZoomAt.value.set(pushing ? 0.5 : at.x, pushing ? 0.5 : 1 - at.y);

    const u = built.sceneMaterial.uniforms;
    u.uCenter.value.set(v.center.x, v.center.y);
    u.uSpan.value.set(v.span.x, v.span.y);
    u.uShift.value.set(v.shift.x, v.shift.y);
    u.uPush.value = push;
    u.uTime.value = s.time;
    u.uMotion.value = inp.still ? 0 : 1;
    u.uNight.value = s.night;
    built.emberMaterial.uniforms.uNight.value = Math.max(0, s.night);
    u.uMill.value = s.mill;

    const fire = project(FIRE.x, FIRE.y, v, FIRE_DEPTH);
    built.post.uniforms.uFire.value.set(fire.x, 1 - fire.y);
    built.post.uniforms.uFocusBlur.value = focus;
    built.post.uniforms.uPush.value = push;
    built.post.uniforms.uTime.value = s.time;
    built.post.uniforms.uMotion.value = inp.still ? 0 : 1;

    gl.setRenderTarget(built.target);
    gl.clear();
    gl.render(built.sceneGraph, built.camera);
    gl.setRenderTarget(null);
    gl.render(built.postScene, built.camera);
  }, 1);

  return null;
}

export default function CompoundCanvas({input, active, onReady}: {
  input: React.RefObject<SceneInput>;
  active: boolean;
  onReady: () => void;
}) {
  return (
    <Canvas
      className="compound-engine__canvas"
      flat
      linear
      dpr={[1, 2]}
      // Measure the layout box, not the on-screen rectangle: the stage arrives through a scale animation
      // (compound-settle, 1.05 to 1), and a mid-animation measurement left the canvas about 5% larger than
      // the stage, so the photograph sat off the pins and the emus.
      resize={{offsetSize: true}}
      frameloop={active ? 'always' : 'never'}
      gl={{antialias: false, alpha: false, powerPreference: 'high-performance'}}
      aria-hidden="true"
    >
      <Suspense fallback={null}>
        <Stage input={input} onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
