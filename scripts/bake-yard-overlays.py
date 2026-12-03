#!/usr/bin/env python3
"""Bake the /compound yard overlays from the yard master. Run after the master changes:

    python3 scripts/bake-yard-overlays.py

Writes to media-originals/compound/ (scripts/prepare-compound-scene.mjs publishes them):
  compound-mill.png  288x144 RGBA. Left half: the sky behind the windmill wheel (alpha = where the wheel
                     may turn; the tail vane, boom, tower and pump rod stand in front, traced tight from the
                     photograph). Right half: a clean wheel, straight alpha, rebuilt from the 17 photographed
                     vanes (per-pixel median over every vane that is not hidden), so it reads the same at every
                     angle and has no patched sectors. Hub, radius and half size must match MILL in
                     components/compound/compound-view.ts.
  compound-glow.png  Full-size night layer, one mask per channel: R the sign letters lit from within (traced
                     from the cream lettering on each board), G the backlight behind the HQ gable's M (the real
                     Mooka Boys mark, media-originals/brand/mooka-m-mask.png, placed where the master shows it),
                     B the sky mask, cut from the master itself (GrabCut seeded by the depth map) so it follows
                     the skyline, mounds and windmill of the current picture.
  compound-depth.jpg Updated in place along the skyline only: sky pixels go to 0, and ground that the old map
                     still called sky takes the depth of the ground just below it. Everything under the
                     skyline (and so every pin's depth) is untouched.
Needs: pip install opencv-python-headless numpy
"""
import os
import cv2, numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'media-originals')
MASTER = os.path.join(ROOT, 'compound', 'compound-master.jpg')
DEPTH = os.path.join(ROOT, 'compound', 'compound-depth.jpg')
M_MASK = os.path.join(ROOT, 'brand', 'mooka-m-mask.png')
# Wheel hub on the master, continuous pixel coordinates (MILL in compound-view.ts), measured 2026-11-25 as the
# centre about which the photographed vanes repeat best every 1/17 turn.
MILL_CX, MILL_CY = 1939.75, 396.75
MILL_R, MILL_N, MILL_HALF = 62.0, 17, 72
# The M on the HQ gable: centre x, top y and height on the master (scripts/patch-yard-master-2026-11-25.py).
M_CX, M_TOP, M_H = 1406.0, 482.5, 80.0
SKY_DEPTH = 0.08
# Boxes (x0, y0, x1, y1) on the master where a board's own trim is bright enough to pass for lettering.
EXCLUDE = {'ws': [(604, 488, 628, 512), (338, 500, 362, 516), (346, 524, 358, 534), (364, 544, 382, 556)]}


def bake_sky(img, depth):
    """Sky alpha 0..1 from the master, seeded by the depth map's idea of the sky."""
    H, W = img.shape[:2]
    old = depth < SKY_DEPTH
    m = np.full((H, W), cv2.GC_PR_FGD, np.uint8)
    m[old] = cv2.GC_PR_BGD
    m[cv2.erode(old.astype(np.uint8), np.ones((61, 61), np.uint8)) > 0] = cv2.GC_BGD
    m[cv2.erode((~old).astype(np.uint8), np.ones((81, 81), np.uint8)) > 0] = cv2.GC_FGD
    m[:60] = cv2.GC_BGD
    m[900:] = cv2.GC_FGD
    bg, fg = np.zeros((1, 65)), np.zeros((1, 65))
    cv2.grabCut(img, m, None, bg, fg, 6, cv2.GC_INIT_WITH_MASK)
    sky = ((m == cv2.GC_BGD) | (m == cv2.GC_PR_BGD)).astype(np.uint8)
    n, lb = cv2.connectedComponents(sky)
    sky = np.isin(lb, list(set(np.unique(lb[0])) - {0})).astype(np.float32)
    # Sky seen through the windmill tower's lattice (below the wheel, above the hills): by colour against
    # the sky just beside the tower.
    x0, x1, y0, y1 = int(MILL_CX - 55), int(MILL_CX + 45), int(MILL_CY + MILL_R - 4), int(MILL_CY + 125)
    box = img[y0:y1, x0:x1]
    lab = cv2.cvtColor(box, cv2.COLOR_BGR2LAB).astype(np.float32)
    ref = cv2.cvtColor(img[y0:y1, x1 + 5:x1 + 25], cv2.COLOR_BGR2LAB).astype(np.float32)
    refs = ref.reshape(-1, 3)[sky[y0:y1, x1 + 5:x1 + 25].reshape(-1) > 0.5]
    if len(refs) > 20:
        rows = np.array([np.median(ref[r][sky[y0 + r, x1 + 5:x1 + 25] > 0.5], axis=0) if (sky[y0 + r, x1 + 5:x1 + 25] > 0.5).any() else refs.mean(0) for r in range(y1 - y0)])
        d = np.linalg.norm(lab - rows[:, None, :], axis=-1)
        lattice = np.clip((14 - d) / 8, 0, 1)
        # only where the GrabCut cut called it ground but sky surrounds it horizontally (above the hill line)
        hill = sky[y0:y1, x0 - 30:x0 - 10].mean(1) > 0.5
        lattice *= hill[:, None]
        sky[y0:y1, x0:x1] = np.maximum(sky[y0:y1, x0:x1], lattice)
    # Soft edge: a guided filter against the master keeps hair-thin structures (poles, the antenna).
    guide = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
    r, eps = 2, 1e-3
    box_ = lambda a: cv2.blur(a, (2 * r + 1, 2 * r + 1))
    mI, mp = box_(guide), box_(sky)
    a = (box_(guide * sky) - mI * mp) / (box_(guide * guide) - mI * mI + eps)
    b = mp - a * mI
    return np.clip(box_(a) * guide + box_(b), 0, 1)


def fix_depth(depth, sky):
    """Sky to 0; ground the old map called sky gets the depth of the ground right below it."""
    d = depth.copy()
    hard = sky > 0.5
    need = (~hard) & (d < SKY_DEPTH)
    H = d.shape[0]
    carry = np.zeros(d.shape[1], np.float32)
    for y in range(H - 1, -1, -1):
        row = d[y]
        ok = (~need[y]) & (~hard[y])
        carry = np.where(ok, row, carry)
        d[y] = np.where(need[y], np.maximum(carry, SKY_DEPTH + 0.01), row)
    d[hard] = np.minimum(d[hard], 0.0)
    return d


def bake_mill(img, out):
    CX, CY, R, N, H = MILL_CX, MILL_CY, MILL_R, MILL_N, MILL_HALF
    img = img.astype(np.float32)
    M = np.float32([[1, 0, CX - H], [0, 1, CY - H]])  # sprite continuous coord H == master continuous CX
    crop = cv2.warpAffine(img, M, (2 * H, 2 * H), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REFLECT)
    yy, xx = np.mgrid[0:2 * H, 0:2 * H].astype(np.float32)
    px, py = xx + 0.5 - H, yy + 0.5 - H
    r, th = np.hypot(px, py), np.arctan2(py, px)

    def poly(pts):
        m = np.zeros((2 * H, 2 * H), np.uint8)
        cv2.fillPoly(m, [np.int32(np.round((np.float32(pts) + H) * 4))], 255, lineType=cv2.LINE_AA, shift=2)
        return m.astype(np.float32) / 255
    # Generous outlines of what stands in front of the wheel, relative to the hub.
    cand = np.maximum.reduce([
        poly([(-100, -22), (-50, -22), (-50, 40), (-100, 40)]),   # tail fin
        poly([(-60, -12), (-60, 20), (0, 14), (0, -6)]),          # tail boom
        poly([(-18, 0), (14, 0), (24, 80), (-34, 80)]),           # tower and pump rod
    ]) > 0.3
    # Sky plate: the disc inpainted from the sky around it.
    hole = ((r < R + 3) | cand).astype(np.uint8) * 255
    c8 = np.clip(crop, 0, 255).astype(np.uint8)
    plate = cv2.GaussianBlur(cv2.inpaint(c8, hole, 9, cv2.INPAINT_TELEA).astype(np.float32), (0, 0), 3)
    plate = np.where(hole[..., None] > 0, plate, crop)
    lab_c = cv2.cvtColor(c8, cv2.COLOR_BGR2LAB).astype(np.float32)
    lab_p = cv2.cvtColor(np.clip(plate, 0, 255).astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32)
    a = np.clip((np.linalg.norm(lab_c - lab_p, axis=-1) - 5) / 12, 0, 1)
    # Polar unwrap, then a per-pixel median over the visible vanes: one clean vane, repeated 17 times,
    # in the photographed phase.
    NT, NR, K = N * 64, int((R + 3) * 4), 64
    T, RR = np.meshgrid(np.linspace(0, 2 * np.pi, NT, endpoint=False), np.linspace(0, R + 3, NR))
    mx = (H + RR * np.cos(T) - 0.5).astype(np.float32)
    my = (H + RR * np.sin(T) - 0.5).astype(np.float32)
    Sc = cv2.remap(crop, mx, my, cv2.INTER_LINEAR).reshape(NR, N, K, 3)
    Sa = cv2.remap(a, mx, my, cv2.INTER_LINEAR).reshape(NR, N, K)
    Sv = (cv2.remap((~cand).astype(np.float32), mx, my, cv2.INTER_LINEAR) > 0.99).reshape(NR, N, K)
    Wc = np.zeros((NR, K, 3), np.float32)
    Wa = np.zeros((NR, K), np.float32)
    for i in range(NR):
        for j in range(K):
            v = Sv[i, :, j]
            if v.sum() < 3:
                v = np.ones(N, bool)
            Wa[i, j] = np.median(Sa[i, v, j])
            w = v & (Sa[i, :, j] > 0.5)
            Wc[i, j] = np.median(Sc[i, w if w.sum() >= 2 else v, j], axis=0)
    # The median is the typical vane but soft (the photographed vanes are not quite identical). Use it only
    # to choose the one photographed vane that is fully visible and closest to typical, cut at the sky gaps
    # between vanes, and repeat that crisp vane all the way round.
    gap = int(np.argmin(Wa[int(NR * 0.45):].mean(0)))
    Sc, Sa, Sv = (np.roll(A.reshape(NR, N * K, *A.shape[3:]), -gap, axis=1).reshape(A.shape) for A in (Sc, Sa, Sv))
    Wc, Wa = np.roll(Wc, -gap, axis=1), np.roll(Wa, -gap, axis=1)
    r0 = int(14 * 4)  # inside the hub cap the median is kept (it is round anyway)
    vis = Sv[r0:].reshape(NR - r0, N, K).mean(axis=(0, 2))
    full = [n for n in range(N) if vis[n] > 0.999] or [int(np.argmax(vis))]
    best = min(full, key=lambda n: float(np.abs(Sa[r0:, n] - Wa[r0:]).mean() + np.abs(Sc[r0:, n] - Wc[r0:]).mean() / 255))
    print('mill: vane', best, 'of', len(full), 'fully visible')
    Wc[r0:], Wa[r0:] = Sc[r0:, best], Sa[r0:, best]
    Wc, Wa = np.roll(Wc, gap, axis=1), np.roll(Wa, gap, axis=1)
    tt = ((th % (2 * np.pi)) / (2 * np.pi / N) * K % K).astype(np.float32)
    ri = (r * 4).astype(np.float32)
    wc = cv2.remap(np.concatenate([Wc, Wc[:, :1]], 1), tt, ri, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    wa = cv2.remap(np.concatenate([Wa, Wa[:, :1]], 1), tt, ri, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    wa *= np.clip((R + 2 - r) / 2.0, 0, 1)
    # Tight foreground: inside the outlines, wherever the photograph departs from the clean wheel over sky.
    comp = plate * (1 - wa[..., None]) + wc * wa[..., None]
    lab_w = cv2.cvtColor(np.clip(comp, 0, 255).astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32)
    fg = ((np.linalg.norm(lab_c - lab_w, axis=-1) > 14) & cand).astype(np.uint8)
    fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
    n, lb, st, _ = cv2.connectedComponentsWithStats(fg)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] < 12:
            fg[lb == i] = 0
    fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    fg = np.clip(cv2.GaussianBlur(cv2.dilate(fg.astype(np.float32), np.ones((2, 2))), (0, 0), 0.8) * 1.3, 0, 1)
    disc = (r < R + 3).astype(np.float32)
    left = np.dstack([plate, (1 - fg) * disc * 255])
    right = np.dstack([wc, wa * disc * 255])
    cv2.imwrite(out, np.clip(np.hstack([left, right]), 0, 255).astype(np.uint8))


def m_mask(H, W):
    """The real M, full-frame, anti-aliased, where the master shows it."""
    mk = cv2.imread(M_MASK, cv2.IMREAD_GRAYSCALE).astype(np.float32) / 255
    S = 4
    mw = M_H * mk.shape[1] / mk.shape[0]
    big = cv2.resize(mk, (int(round(mw * S)), int(round(M_H * S))), interpolation=cv2.INTER_AREA)
    LX, LY = int(M_CX - 100), int(M_TOP - 60)
    canvas = np.zeros((200 * S, 200 * S), np.float32)
    ox, oy = int(round((M_CX - mw / 2 - LX) * S)), int(round((M_TOP - LY) * S))
    canvas[oy:oy + big.shape[0], ox:ox + big.shape[1]] = big
    out = np.zeros((H, W), np.float32)
    out[LY:LY + 200, LX:LX + 200] = cv2.resize(canvas, (200, 200), interpolation=cv2.INTER_AREA)
    return out


def bake_glow(img, sky, out):
    H, W = img.shape[:2]
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(np.float32)
    L = lab[..., 0] * 100 / 255
    boards = {
      'ws':   [(335, 460), (618, 495), (615, 582), (334, 551)],
      'shed': [(2226, 551), (2384, 532), (2386, 616), (2228, 629)],
      'opal': [(134, 1021), (361, 994), (361, 1059), (130, 1100)],
    }
    letters = np.zeros((H, W), np.float32); boardm = np.zeros((H, W), np.float32)
    for k, pts in boards.items():
        m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.int32(pts)], 255)
        m = cv2.erode(m, np.ones((7, 7), np.uint8)) > 0
        med = np.median(L[m])
        t = np.clip((L - (med + 10)) / 10, 0, 1) * m
        # Bright trim on a board's top-right edge reads as lettering (WORKSHOP: a sliver above the P, 2026-11-30).
        for x0, y0, x1, y1 in EXCLUDE.get(k, []):
            t[y0:y1, x0:x1] = 0
        t = cv2.morphologyEx(t, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
        n_, lb, st_, _ = cv2.connectedComponentsWithStats((t > 0.3).astype(np.uint8))
        t[np.isin(lb, [i for i in range(1, n_) if st_[i, cv2.CC_STAT_AREA] < 25])] = 0
        letters = np.maximum(letters, t)
        full = np.zeros((H, W), np.uint8); cv2.fillPoly(full, [np.int32(pts)], 255)
        boardm = np.maximum(boardm, full / 255.0)
        print(k, 'board L', round(med, 1), 'letter px', int((t > 0.5).sum()))
    core = cv2.GaussianBlur(letters, (0, 0), 0.6)
    bloom = cv2.GaussianBlur(letters, (0, 0), 3.0)
    halo = cv2.GaussianBlur(letters, (0, 0), 12.0) * boardm
    spill = cv2.GaussianBlur(letters, (0, 0), 30.0)
    signs = np.clip(core * 1.0 + bloom * 0.55 + halo * 1.2 + spill * 0.8, 0, 1)
    # The M stands off the cladding and is lit from behind: a tight rim and a wide wash on the boards,
    # nothing on the letter's own face.
    M = m_mask(H, W)
    rim = cv2.GaussianBlur(cv2.dilate(M, np.ones((5, 5), np.uint8)), (0, 0), 3.0)
    wide = cv2.GaussianBlur(M, (0, 0), 14.0)
    back = np.clip(np.clip(rim * 1.4 + wide * 0.9, 0, 1.5) * (1 - cv2.GaussianBlur(M, (0, 0), 0.8)), 0, 1)
    # No alpha channel (browsers premultiply it away): R = sign letters, G = M backlight, B = sky.
    cv2.imwrite(out, np.dstack([sky * 255, back * 255, signs * 255]).astype(np.uint8))


if __name__ == '__main__':
    img = cv2.imread(MASTER)
    depth = cv2.imread(DEPTH, cv2.IMREAD_GRAYSCALE).astype(np.float32) / 255
    depth = cv2.resize(depth, (img.shape[1], img.shape[0]), interpolation=cv2.INTER_AREA)
    sky = bake_sky(img, depth)
    cv2.imwrite(DEPTH, np.clip(fix_depth(depth, sky) * 255, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 95])
    bake_mill(img, os.path.join(ROOT, 'compound', 'compound-mill.png'))
    bake_glow(img, sky, os.path.join(ROOT, 'compound', 'compound-glow.png'))
