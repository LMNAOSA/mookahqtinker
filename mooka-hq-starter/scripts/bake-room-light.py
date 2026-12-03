#!/usr/bin/env python3
"""Dusk and night versions of the Workshop, HQ and Shed close-up plates, so a room opened after sundown
matches the yard outside it. Run after scripts/prepare-room-scenes.mjs:

    python3 scripts/bake-room-light.py

Reads public/compound/rooms/<room>-2560.webp (the graded day plate) and writes <room>-dusk-{1600,2560}.webp
and <room>-night-{1600,2560}.webp beside it. Same framing, so every hotspot stays on its object.

How: the sun is taken out and the room's own lamps put in. Each room lists its lamps (tube fittings as
segments, bulbs and lanterns as points, image fractions measured on the day plate). The lamps make a light
field (a near pool, a room fill and a soft bounce); the day plate, linearised, is multiplied by that field in
the lamp colour, on top of a little cool ambient (moonlight at night, the last of the afterglow at dusk).
The lamps themselves are drawn back in, lit, with a small bloom.
Needs: pip install opencv-python-headless numpy
"""
import os
import cv2, numpy as np

DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'compound', 'rooms')

# tube: (x0, x1, y), white-ish fluorescent; point: (x, y, size), warm tungsten
ROOMS = {
    'shed': {
        'tubes': [(.1125, .2775, .096), (.416, .579, .096), (.7225, .89, .096), (.21, .3725, .211), (.631, .7825, .211)],
        'points': [(.169, .233, 1.0), (.44, .24, 1.0), (.558, .24, 1.0), (.815, .236, 1.0)],
        'detect': None,
        'outside': [[(0, .965), (1, .965), (1, 1), (0, 1)]],
    },
    'workshop': {
        'tubes': [(.069, .166, .053), (.363, .452, .097), (.5, .598, .067), (.6, .67, .139), (.695, .773, .108),
                  (.764, .828, .169), (.842, .91, .139)],
        # the three gooseneck lamps over the arbors
        'points': [(.121, .368, 1.3), (.277, .375, 1.3), (.328, .375, 1.3)],
        'detect': None,
        # the yard ground beyond the open front, and the roof edge top right
        'outside': [[(.24, 1), (.96, .79), (1, .79), (1, 1)], [(.9, 0), (1, 0), (1, .12)]],
    },
    'hq': {
        'tubes': [],
        'points': [(.455, .615, 1.4)],  # the table lamp
        # festoon bulbs along the verandah beam: the bright specks in the top band
        'detect': (0.0, 0.27),
        # the top of the roof sheet, and the ground in front of the steps
        'outside': [[(0, 0), (1, 0), (1, .05), (0, .05)], [(0, .935), (1, .935), (1, 1), (0, 1)]],
    },
}
TUBE = np.array([0.93, 0.98, 1.0])    # linear RGB
BULB = np.array([1.0, 0.72, 0.42])
MOON = np.array([0.42, 0.55, 0.9])
DUSK = np.array([0.95, 0.62, 0.55])

STATES = {
    #        ambient   ambient tint  lamp gain
    'dusk':  (0.2,     DUSK,         0.85),
    'night': (0.04,    MOON,         0.9),
}


def lin(a): return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
def srgb(a): return np.where(a <= 0.0031308, a * 12.92, 1.055 * np.power(np.clip(a, 0, None), 1 / 2.4) - 0.055)


def emitters(name, img):
    H, W = img.shape[:2]
    cfg = ROOMS[name]
    tube = np.zeros((H, W), np.float32)
    bulb = np.zeros((H, W), np.float32)
    for x0, x1, y in cfg['tubes']:
        cv2.line(tube, (int(x0 * W), int(y * H)), (int(x1 * W), int(y * H)), 1.0, max(3, int(H * 0.006)), cv2.LINE_AA)
    for x, y, s in cfg['points']:
        cv2.circle(bulb, (int(x * W), int(y * H)), max(3, int(H * 0.007 * s)), 1.0, -1, cv2.LINE_AA)
    if cfg['detect']:
        y0, y1 = int(cfg['detect'][0] * H), int(cfg['detect'][1] * H)
        l = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        spec = np.zeros((H, W), np.float32)
        spec[y0:y1] = np.clip((l[y0:y1].astype(np.float32) - 215) / 30, 0, 1)
        bulb = np.maximum(bulb, cv2.dilate(spec, np.ones((3, 3), np.uint8)))
    return tube, bulb


def field(e, W):
    """Near pool, room fill and bounce from an emitter mask, normalised by the emitter area."""
    area = max(float(e.sum()), 1.0)
    H = e.shape[0]
    k = 8  # blur at an eighth of the size: the field is smooth anyway
    s = cv2.resize(e, (W // k, H // k), interpolation=cv2.INTER_AREA)
    w = W / k
    f = (cv2.GaussianBlur(s, (0, 0), w * 0.035) * 0.8 + cv2.GaussianBlur(s, (0, 0), w * 0.12) * 1.0
         + cv2.GaussianBlur(s, (0, 0), w * 0.3, borderType=cv2.BORDER_REFLECT) * 0.35)
    f = cv2.resize(f, (W, H), interpolation=cv2.INTER_CUBIC)
    return f


def relight(name):
    src = cv2.imread(os.path.join(DIR, f'{name}-2560.webp'))
    H, W = src.shape[:2]
    day = lin(src[..., ::-1].astype(np.float32) / 255)
    tube, bulb = emitters(name, src)
    ft, fb = field(tube, W), field(bulb, W)
    # One scale for both kinds of lamp: the brightest pools come out at about the day plate's own level.
    top = float(np.percentile(ft * 0.9 + fb * 1.1, 99.5))
    ft, fb = ft / top * 1.15, fb / top * 1.15
    lum = (day * [0.2126, 0.7152, 0.0722]).sum(-1, keepdims=True)
    # outside the building the lamps barely reach
    out_m = np.zeros((H, W), np.float32)
    for poly in ROOMS[name].get('outside', []):
        cv2.fillPoly(out_m, [np.int32([(x * W, y * H) for x, y in poly])], 1.0, cv2.LINE_AA)
    reach = (1 - 0.85 * cv2.GaussianBlur(out_m, (0, 0), W * 0.01))[..., None]
    for state, (amb, tint, gain) in STATES.items():
        # cool, desaturated ambient + the day plate lit by its own lamps
        ambient = (lum * 0.7 + day * 0.3) * tint * amb
        lamps = day * (ft[..., None] * TUBE * 0.9 + fb[..., None] * BULB * 1.1) * gain * reach
        out = ambient + lamps
        # the fittings themselves, lit, and a small bloom
        glow = (cv2.GaussianBlur(tube, (0, 0), 1.2)[..., None] * TUBE * 1.6 + cv2.GaussianBlur(bulb, (0, 0), 1.2)[..., None] * BULB * 0.55
                + cv2.GaussianBlur(tube, (0, 0), W * 0.006)[..., None] * TUBE * 0.6 + cv2.GaussianBlur(bulb, (0, 0), W * 0.008)[..., None] * BULB * 0.9)
        out = out + glow * gain
        # soft highlight roll-off instead of clipping
        out = out / (1 + out * 0.12)
        res = np.clip(srgb(out) * 255, 0, 255).astype(np.uint8)[..., ::-1]
        for w in (2560, 1600):
            im = res if w == 2560 else cv2.resize(res, (1600, round(H * 1600 / W)), interpolation=cv2.INTER_AREA)
            q = 80 if w == 2560 else 78
            cv2.imwrite(os.path.join(DIR, f'{name}-{state}-{w}.webp'), im, [cv2.IMWRITE_WEBP_QUALITY, q])
        print(name, state, 'mean', round(float(res.mean()), 1))


if __name__ == '__main__':
    for room in ROOMS:
        relight(room)
