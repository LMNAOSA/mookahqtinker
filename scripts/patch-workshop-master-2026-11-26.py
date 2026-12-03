#!/usr/bin/env python3
"""One-off fixes to the Workshop room master, applied 2026-11-26. Kept for the record: do not rerun on the
patched master.

    python3 scripts/patch-workshop-master-2026-11-26.py <unpatched workshop.jpg> <mask edit.png> <cb8v ref.png> <out.jpg>

1. The treatment-corner mask. The plate had a generic half-face twin-cartridge respirator on the hook. Mat's
   real acid-treatment mask is a full-head paintball/skirmish mask (dusty black shell with a peaked top, clear
   goggle lens, vented mouth guard). The window x 2724-3584, y 562-1046 of the master was edited with GPT
   Image 2.6 Sunburst on OpenArt, using Lee's photo of the mask as reference (only the mask; the face in that
   photo is never used). The edit is colour-matched to the plate and pasted back only where it differs from
   the plate (the old respirator, the new mask and its shadow), so the rest of the window stays the plate.
2. The Highland Park badges. The CB8V and CB6V had blank centre plates. The real red oval badge is cut from
   Lee's CB8V product photo (refs-from-lee/PNG image.PNG), warmed to the plate's light and set on each
   machine's centre plate where the real machines carry it. Badge pixels come from the photo, never generated.
After running it, run scripts/prepare-room-scenes.mjs and scripts/bake-room-light.py.
Needs: pip install opencv-python-headless numpy
"""
import sys
import cv2, numpy as np

src, edit, badge_ref, dst = sys.argv[1:5]
im = cv2.imread(src).astype(np.float32)

# 1. The mask
X0, Y0, X1, Y1 = 2724, 562, 3584, 1046
win = im[Y0:Y1, X0:X1].copy()
gen = cv2.resize(cv2.imread(edit), (X1 - X0, Y1 - Y0), interpolation=cv2.INTER_AREA).astype(np.float32)
# region the edit is allowed to touch (hook to below the mask, wall to the door frame)
allow = np.zeros(win.shape[:2], np.float32); allow[40:400, 520:760] = 1
ring = (cv2.dilate(allow, np.ones((61, 61), np.uint8)) > 0) & (allow == 0)
for c in range(3):  # match the edit's colour to the plate around the region
    gm, gs = gen[..., c][ring].mean(), gen[..., c][ring].std()
    wm, ws = win[..., c][ring].mean(), win[..., c][ring].std()
    gen[..., c] = (gen[..., c] - gm) * (ws / gs) + wm
d = np.abs(gen - win).mean(2) * allow
m = (d > 16).astype(np.uint8)
m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8))
m = cv2.dilate(m, np.ones((15, 15), np.uint8)).astype(np.float32) * allow
m = cv2.GaussianBlur(m, (0, 0), 5)[..., None]
im[Y0:Y1, X0:X1] = win * (1 - m) + gen * m

# 2. The badges
ref = cv2.imread(badge_ref, cv2.IMREAD_UNCHANGED)[..., :3].astype(np.float32)
bx0, by0, bx1, by1 = 562, 483, 642, 544          # badge with its chrome rim, in the 1200x899 photo
badge = ref[by0:by1, bx0:bx1]
plate_ref = np.median(ref[580:600, 540:660].reshape(-1, 3), 0)  # bare aluminium below it
bh, bw = badge.shape[:2]
alpha = np.zeros((bh, bw), np.float32)
cv2.ellipse(alpha, (bw // 2 - 1, bh // 2 - 1), (36, 26), 0, 0, 360, 1, -1)
# (centre x, centre y, width) on the master, measured on each machine's centre plate
for cx, cy, w in [(678, 934, 54), (1373, 939, 46)]:
    h = round(w * bh / bw)
    b = cv2.resize(badge, (w, h), interpolation=cv2.INTER_AREA)
    a = cv2.GaussianBlur(cv2.resize(alpha, (w, h), interpolation=cv2.INTER_AREA), (0, 0), 0.6)[..., None]
    x, y = cx - w // 2, cy - h // 2
    under = im[y:y + h, x:x + w]
    # the plate's light around the badge, over the photo's studio aluminium: warms and dims the badge
    rim = np.concatenate([im[y - 4:y - 1, x:x + w].reshape(-1, 3), im[y + h + 1:y + h + 4, x:x + w].reshape(-1, 3)])
    gain = np.median(rim, 0) / plate_ref
    b = b * gain
    # enamel red sits a step under the wall plate's sunlit red, not at full clip; a touch less saturated
    lum = b.mean(2, keepdims=True)
    b = np.clip((lum + (b - lum) * 0.85) * 0.68, 0, 255)
    b = cv2.GaussianBlur(b, (0, 0), 0.5)
    # a hairline of shadow under the badge's lower rim, sun from the left
    sh = np.zeros((h + 2, w + 2), np.float32); sh[2:, 2:] = a[..., 0]
    sh = cv2.GaussianBlur(sh, (0, 0), 0.8)[:h, :w, None] * 0.25
    under = under * (1 - sh)
    im[y:y + h, x:x + w] = under * (1 - a) + b * a

cv2.imwrite(dst, np.clip(im, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 95])
print('wrote', dst)
