"""Sculpt the avatar, then write it to one compact file (avatar.bin, gzip inside).

    venv3d/Scripts/python avatar/sculpt.py [part ...]      parts: head hair brows body hands (default: all; --fast skips the soft shadows)

The style is a rounded cartoon figure: few, simple, smooth shapes. The features are Ridha's: dark hair, short at the sides and
combed over on top, thick straight eyebrows, brown eyes, a straight nose, ears that stand out a little and a black sweatshirt.
"""
import gzip
import json
import pathlib
import pickle
import sys
import time

import numpy as np

from clay import *  # noqa: F401,F403  (the whole kit is meant to be used here)

HERE = pathlib.Path(__file__).parent
CACHE = HERE / 'cache'
CACHE.mkdir(exist_ok=True)

FAST = '--fast' in sys.argv      # no soft shadows: for a quick look while modelling

SKIN, BLUSH, EAR = srgb('#fbd3ba'), srgb('#f2937f'), srgb('#f0a08c')
HAIR, HAIR_LIT = srgb('#211e23'), srgb('#494450')

# The eyes are at y = 0 and the face is 1.48 wide. person.js uses the same numbers.
EYE = np.array([0.345, 0.0, 0.372], F)     # centre of the eyeball on the viewer's right; the other one is mirrored
EYE_R = 0.275
EYE_W, EYE_TOP, EYE_LOW = 0.196, 0.142, 0.132   # half width and heights of the eye opening
MOUTH_Y = -0.545


def eye_edge(u):
    """Upper and lower edge of the eye opening for u in -1..1 (nose side to ear side)."""
    t = np.clip(1 - u ** 2, 0, None)
    return EYE_TOP * t ** 0.56 + 0.016 * u, -EYE_LOW * t ** 0.60 + 0.016 * u


def opening(x, y, side):
    """Signed distance (roughly) to the eye opening, in the plane of the face."""
    u = (x - side * EYE[0]) * side / EYE_W
    top, low = eye_edge(u)
    d = np.maximum(y - EYE[1] - top, low - y + EYE[1]) * 0.8
    return np.maximum(d, (np.abs(u) - 1) * EYE_W)


def smooth(pts, n):
    """More points on a round line through the given ones."""
    from scipy.interpolate import CubicSpline
    p = np.array(pts, float)
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    return CubicSpline(d, p)(np.linspace(0, d[-1], n)).astype(F)


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


# -- head ------------------------------------------------------------------------------------------
def ear(c, s):
    """One round ear: a soft plate with a thick rim and one hollow."""
    o = unit(np.array([0.80, 0.06, -0.60], F))
    up = np.array([0.10, 1.0, -0.12], F); up = unit(up - o * (up @ o))
    n = np.cross(up, o); n *= np.sign(n[2])            # faces forward
    m = np.array([s, 1, 1], F)
    at = np.array([0.700, -0.150, -0.070], F)
    P = lambda a, b, q=0.0: (at + o * a + up * b + n * q) * m
    R = np.stack([o * m, up * m, n * m], 1)
    c.ellipsoid(P(0.085, 0.020), (0.165, 0.225, 0.052), 0.070, rot=R)
    c.ellipsoid(P(0.050, -0.165), (0.085, 0.095, 0.050), 0.060, rot=R)
    rim = smooth([(-0.01, 0.13), (0.045, 0.215), (0.135, 0.225), (0.215, 0.140), (0.232, 0.02), (0.190, -0.10), (0.120, -0.195), (0.050, -0.225)], 36)
    c.chain([P(a, b, 0.018) for a, b in rim], 0.036 + 0.006 * np.sin(np.linspace(0, 3.1, 36)), 0.030)
    c.ellipsoid(P(0.105, 0.025, 0.060), (0.070, 0.115, 0.046), 0.040, cut=True, rot=R)


def head_clay(h=0.0105, eyes=True):
    c = Clay((-1.12, -1.95, -1.15), (1.12, 1.32, 1.05), h)
    x, y, z = c.x, c.y, c.z
    c.d = ellipsoid(x, y, z, (0, 0.33, -0.15), (0.765, 0.84, 0.83))                   # skull
    c.add(ellipsoid(x, y, z, (0, -0.24, 0.050), (0.715, 0.68, 0.610)), 0.30)          # face
    c.add(ellipsoid(x, y, z, (0, -0.60, 0.150), (0.480, 0.365, 0.440)), 0.32)         # jaw
    for s in (-1, 1):
        c.ellipsoid((s * 0.410, -0.355, 0.290), (0.250, 0.240, 0.250), 0.22)          # round cheeks
        c.ellipsoid((s * 0.350, -0.215, 0.420), (0.200, 0.110, 0.140), 0.20)          # no bag under the eye
    c.ellipsoid((0, -0.845, 0.400), (0.150, 0.095, 0.120), 0.20)                      # chin
    # neck
    c.capsule((0, -0.75, -0.14), (0, -1.95, -0.28), 0.300, 0.490, 0.10)
    # a soft hollow for each eye, a lid around the ball, then the opening
    for s in (-1, 1):
        c.ellipsoid((s * 0.340, 0.030, 0.900), (0.280, 0.170, 0.235), 0.18, cut=True)
    if eyes:
        for s in (-1, 1):
            c.ellipsoid(EYE * (s, 1, 1), (EYE_R + 0.024,) * 3, 0.090)
            w, X, Y, Z = c.window((s * EYE[0] - 0.33, -0.32, 0.30), (s * EYE[0] + 0.33, 0.34, 1.0))
            q = np.sqrt((X - s * EYE[0]) ** 2 + (Y - EYE[1]) ** 2)
            floor = EYE[2] + np.sqrt(np.clip(EYE_R ** 2 - q ** 2, 0, None)) - 0.026
            c.cut(np.maximum(opening(X, Y, s), floor - Z), 0.022, w)
    # nose: a soft straight bridge and a round tip
    c.chain([(0, 0.100, 0.560), (0, -0.060, 0.610), (0, -0.200, 0.685), (0, -0.268, 0.724)], [0.038, 0.040, 0.049, 0.062], 0.150)
    c.ellipsoid((0, -0.276, 0.742), (0.088, 0.072, 0.076), 0.070)
    for s in (-1, 1):
        c.ellipsoid((s * 0.076, -0.294, 0.666), (0.053, 0.047, 0.072), 0.060)
    for s in (-1, 1):
        ear(c, s)
    return c


# -- hair -------------------------------------------------------------------------------------------
def hair_region(p):
    """Positive where hair grows on the scalp; about 0 at the hairline."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    ax = np.abs(x)
    top = y - (0.690 - 0.14 * ax ** 2)
    edge = 0.215 + 0.23 * smoothstep(0.10, 0.62, y) - 0.05 * smoothstep(0.05, -0.20, y)
    side = np.minimum(edge - z, (y + 0.130) * 0.8)
    back = np.minimum(-0.27 - z, (y + 0.66) * 0.8)
    r = np.maximum(np.maximum(top, side), back)
    ring = np.sqrt(((y + 0.15) / 0.300) ** 2 + ((z + 0.15) / 0.190) ** 2) - 1      # clear of the ears
    return np.minimum(r, np.where(ax > 0.5, ring * 0.22, 9.0))


def on_top(p):
    """1 where the hair is long, 0 at the short sides and the neck."""
    return smoothstep(0.46, 0.72, p[:, 1] + 0.10 * smoothstep(0.0, -0.6, p[:, 2]))


def cap_clay(skull, h=0.0135):
    """The short hair of the sides and the mass under the locks, with a round edge."""
    c = Clay((-1.32, -0.95, -1.36), (1.32, 1.72, 1.24), h)
    g = np.stack(np.broadcast_arrays(c.x, c.y, c.z), -1).reshape(-1, 3)
    r, L = hair_region(g), on_top(g)
    thick = 0.036 - 0.016 * smoothstep(0.30, 0.45, g[:, 2]) + 0.095 * L * smoothstep(0.03, 0.24, r)
    c.d = smax(skull.sample(g) - thick, -r, 0.055).reshape(c.d.shape).astype(F)
    return c


def over(skull, side, back, high, up=0.0):
    """Points above the scalp. side: degrees to the viewer's right; back: degrees from the face over the top to the neck."""
    a, b = np.radians(side), np.radians(back)
    d = np.stack([np.sin(a), np.cos(a) * np.sin(b), np.cos(a) * np.cos(b)], -1).astype(F)
    p = np.array([0, 0.25, -0.12], F) + d * 1.6
    for _ in range(110):
        p -= d * np.clip(skull.sample(p), -0.03, 0.03)[:, None]
    n = unit(skull.normals(p) + np.array([0, 1, 0], F) * np.asarray(up, F).reshape(-1, 1))
    return (p + n * np.asarray(high, F)[:, None]).astype(F)


# The shape on top, from the viewer's left to the right: it starts at the forehead, rises, and is combed over to the right and back.
#        start  end    lift   thick  length
LOCKS = [(-54, -46, 0.060, 0.088, 0.88), (-43, -30, 0.100, 0.102, 0.94), (-32, -12, 0.155, 0.114, 1.00), (-20, 6, 0.215, 0.124, 1.00), (-7, 24, 0.265, 0.130, 1.00),
         (7, 40, 0.290, 0.130, 0.96), (21, 52, 0.265, 0.122, 0.96), (34, 60, 0.190, 0.106, 0.90), (46, 62, 0.095, 0.084, 0.84)]
# The lines of the comb, cut into that shape: where they start and end (degrees), from and to (0 forehead .. 1 neck), and how deep.
LINES = [(-46, -36, 0.00, 0.72, 0.022), (-35, -18, 0.00, 0.94, 0.032), (-28, -8, 0.14, 0.62, 0.016), (-21, 3, 0.00, 0.88, 0.036), (-12, 14, 0.05, 0.98, 0.022),
         (-4, 26, 0.00, 0.80, 0.038), (4, 34, 0.17, 0.72, 0.017), (12, 44, 0.00, 0.94, 0.032), (20, 50, 0.07, 0.68, 0.020), (29, 57, 0.00, 0.88, 0.032), (41, 61, 0.00, 0.78, 0.022)]


def comb(a, b, t):
    """One hair line from the forehead to the neck: degrees to the side and to the back at each t."""
    line = 34.5 + 6 * abs((a - 14) / 50) ** 2 - 2.5 * np.exp(-((np.asarray(a, float) - 18) / 13) ** 2)      # the hairline: higher where the comb starts, lowest on the other side
    return a + (b - a) * smoothstep(0.0, 0.60, t), line + (150 - line) * t ** 1.08


def hair_clay(h=0.0095):
    skull = head_clay(0.022, eyes=False)
    c = cap_clay(skull, h)
    t = np.linspace(0, 1, 34)
    for a, b, lift, thick, length in LOCKS:
        side, back = comb(a, b, t * length)
        high = lift * np.interp(t, [0, 0.07, 0.17, 0.32, 0.55, 0.80, 1], [0.05, 0.42, 0.90, 1.0, 0.68, 0.36, 0.10])
        q = over(skull, side, back, high, up=1.7 * smoothstep(0.42, 0.06, t))
        c.chain(q, thick * np.interp(t, [0, 0.10, 0.30, 0.65, 0.90, 1], [0.62, 0.90, 1.0, 0.92, 0.55, 0.20]), 0.115)
    c.d = gaussian_filter(c.d, 1.3)
    whole = c.copy()
    for a, b, t0, t1, deep in LINES:
        t = np.linspace(t0, t1, 40)
        side, back = comb(a, b, t)
        lift = 0.9 * smoothstep(0.42, 0.06, t)
        q = over(skull, side, back, 0.52 * np.ones(40), up=lift)
        inward = -unit(skull.normals(q) + np.array([0, 1, 0], F) * lift[:, None].astype(F))
        for _ in range(70):
            q = q + inward * np.clip(whole.sample(q), -0.02, 0.02)[:, None]
        go = (t - t0) / (t1 - t0)
        w = np.clip(np.sin(np.pi * go) if t0 > 0.03 else np.cos(0.5 * np.pi * go), 0, 1) ** 0.6      # each line fades out at its ends
        size = np.maximum(deep * 1.12 * w, 0.001)
        if t0 == 0:      # follow the line down the front, to the skin
            root = over(skull, np.array([a]), np.array([comb(a, b, 0.0)[1] - 2.5]), np.zeros(1))[0]
            d = unit(np.array([0.75 * np.sin(np.radians(a)), -0.15, 1.0]))
            low = root + (q[0] - root) * np.linspace(0, 0.94, 12)[:, None] + d * 0.40
            for _ in range(70):
                low = low - d * np.clip(whole.sample(low), -0.02, 0.02)[:, None]
            q, size = np.r_[low, q], np.r_[np.full(12, size[0]), size]
        c.chain(q.astype(F), size, 0.030, cut=True)
    return c


def hair():
    t = time.time()
    c = hair_clay()
    v, f, n = c.mesh(target=44000)
    v, f = keep_largest(v, f)
    n = c.normals(v)
    ao = np.ones(len(v), F) if FAST else occlusion(v, n, [c], reach=0.45)
    out = np.linalg.norm((v - np.array([0, 0.25, -0.12])) * (1, 1, 1), axis=1)
    col = blend(np.tile(HAIR, (len(v), 1)), HAIR_LIT, 0.55 * smoothstep(0.90, 1.22, out))
    print(f'hair: {len(v)} points, {len(f)} triangles, {time.time() - t:.0f} s')
    return dict(v=v, f=f, n=n, col=col, ao=ao)


def brows():
    """Two thick, smooth eyebrows, each around its own centre so it can move."""
    face = head_clay(0.0125)
    out = {}
    u = np.linspace(0, 1, 26)
    bx = 0.115 + 0.475 * u
    by = 0.276 + 0.046 * u - 0.070 * np.clip(u - 0.45, 0, 1) ** 1.5 / 0.55 ** 1.5
    half = 0.043 * np.interp(u, [0, 0.10, 0.55, 0.85, 1], [0.80, 1.0, 1.0, 0.66, 0.34])
    for name, s in (('browR', 1), ('browL', -1)):
        mid = face.onto([(s * 0.35, 0.29, 1.0)])[0]
        p = face.onto(np.stack([s * bx, by, np.full_like(bx, 1.0)], 1))
        c = Clay(p.min(0) - 0.12, p.max(0) + 0.12, 0.0085)
        for k in (-1, 0, 1):
            q = p + np.stack([np.zeros_like(half), k * half * 0.42, 0.010 - 0.006 * abs(k) * np.ones_like(half)], 1)
            c.chain(q.astype(F), half * 0.66, 0.030)
        v, f, n = c.mesh(target=1500)
        out[name] = dict(v=v - mid, f=f, n=n, col=np.tile(srgb('#1c1a1d'), (len(v), 1)), ao=np.ones(len(v), F), at=mid.tolist())
    return out


def head():
    t = time.time()
    c = head_clay()
    v, f, n = c.mesh(target=26000)
    v, f = keep_largest(v, f)
    n = c.normals(v)
    x, y, z = v.T
    ax = np.abs(x)
    col = np.tile(SKIN, (len(v), 1))
    # warm where blood is close: cheeks, nose, ears
    cheek = np.exp(-(((ax - 0.455) / 0.180) ** 2 + ((y + 0.335) / 0.130) ** 2)) * (z > 0.05)
    col = blend(col, BLUSH, 0.50 * cheek)
    nose = np.exp(-((x / 0.125) ** 2 + ((y + 0.276) / 0.085) ** 2)) * smoothstep(0.62, 0.80, z)
    col = blend(col, BLUSH, 0.60 * nose)
    ear_ = smoothstep(0.72, 0.84, ax) * (np.abs(y + 0.15) < 0.36) * (z < 0.15)
    col = blend(col, EAR, 0.70 * ear_)
    for s in (-1, 1):
        d = opening(x, y, s)
        front = z > 0.38
        col = blend(col, srgb('#e2a58c'), 0.42 * smoothstep(0.050, 0.0, d) * front)
        col = blend(col, srgb('#c07a66'), 0.70 * smoothstep(0.000, -0.012, d) * front)
    # the scalp under the hair is dark, so no skin shines through
    col = blend(col, HAIR, smoothstep(0.03, 0.06, hair_region(v)))
    ao = np.ones(len(v), F) if FAST else occlusion(v, n, [c, hair_clay(0.022)], reach=0.75)
    ao = blend(ao[:, None], np.ones((len(v), 1), F), 0.45 * smoothstep(0.30, 0.55, z) * smoothstep(0.55, 0.30, y))[:, 0] if ao.ndim == 1 else ao      # the face stays bright
    print(f'head: {len(v)} points, {len(f)} triangles, {time.time() - t:.0f} s')
    return dict(v=v, f=f, n=n, col=np.clip(col, 0, 1), ao=ao)


def mouth():
    """How far the face reaches around the mouth, on a small grid: the page draws the mouth on it."""
    c = head_clay()
    xs, ys = np.linspace(-0.48, 0.48, 33), np.linspace(-0.98, -0.34, 23)
    g = np.stack(np.meshgrid(xs, ys), -1).reshape(-1, 2)
    z = c.onto(np.c_[g, np.full(len(g), 1.0)])[:, 2]
    return dict(grid=[33, 23], x=[-0.48, 0.48], y=[-0.98, -0.34], z=np.round(z, 4).tolist())


# -- body -------------------------------------------------------------------------------------------
# joints of the arms in the typing pose, viewer's right side; the other side is mirrored
LIFT = 0.36
SHOULDER, ELBOW, WRIST = np.array([0.93, -2.02 + LIFT, -0.24], F), np.array([1.32, -2.92 + LIFT, 0.06], F), np.array([0.80, -3.02 + LIFT, 1.12], F)
NECK_BASE = np.array([0, -1.62, -0.24], F)


def body_clay(h=0.022):
    c = Clay((-1.95, -4.0, -1.1), (1.95, -1.22 + LIFT, 1.45), h)
    x, y, z = c.x, c.y - F(LIFT), c.z
    up = np.array([0, LIFT, 0], F)
    c.d = ellipsoid(x, y, z, (0, -2.80, -0.26), (0.99, 1.15, 0.62))
    c.add(ellipsoid(x, y, z, (0, -3.55, -0.22), (0.86, 0.9, 0.56)), 0.3)
    for s in (-1, 1):
        c.capsule(up + (0, -1.90, -0.28), up + (s * 0.84, -2.05, -0.28), 0.27, 0.30, 0.16)
        c.capsule(up + (s * 0.20, -1.80, -0.30), up + (s * 0.86, -2.02, -0.27), 0.20, 0.27, 0.22)
    d = (WRIST - ELBOW) / np.linalg.norm(WRIST - ELBOW)
    for s in (-1, 1):
        m = np.array([s, 1, 1], F)
        c.chain([SHOULDER * m, (SHOULDER * 0.45 + ELBOW * 0.55) * m + (s * 0.03, 0, -0.03), ELBOW * m], [0.315, 0.265, 0.245], 0.10)
        c.chain([ELBOW * m, (ELBOW + WRIST) / 2 * m + (0, 0.03, 0), (WRIST - d * 0.14) * m], [0.245, 0.225, 0.172], 0.07)
    # folds: at the elbow, under the arm and across the belly
    p = np.stack(np.broadcast_arrays(x, y, z), -1).reshape(-1, 3)
    big = noise3(p * (1.0, 1.5, 1.0), 2.1, 31).reshape(c.d.shape)
    c.d += (big * 0.012).astype(F)
    for s in (-1, 1):
        e = np.sqrt((x - s * 1.24) ** 2 + (y + 2.86) ** 2 + (z - 0.12) ** 2)
        c.d += (0.020 * np.sin((y * 0.55 + z + s * x * 0.35) * 26) * np.exp(-(e / 0.30) ** 2)).astype(F)
        a = np.sqrt((x - s * 0.78) ** 2 + (y + 2.45) ** 2 + (z - 0.10) ** 2)
        c.d += (0.016 * np.sin((s * x * 0.8 + y * 0.9) * 22) * np.exp(-(a / 0.30) ** 2)).astype(F)
    # opening for the neck, then the flat ribbed band of a crew neck
    c.capsule(up + (0, -1.35, -0.12), up + (0, -2.0, -0.32), 0.455, 0.41, 0.03, cut=True)
    ring_c, tilt = np.array([0, -1.735, -0.130], F), np.radians(24)
    qy, qz = y - ring_c[1], z - ring_c[2]
    v, w = qy * np.cos(tilt) + qz * np.sin(tilt), -qy * np.sin(tilt) + qz * np.cos(tilt)
    ang = np.arctan2(w, x)
    far = np.sqrt((x / 1.08) ** 2 + w ** 2)
    along, off = (far - 0.472) * 0.60 - v * 0.80, (far - 0.472) * 0.80 + v * 0.60      # the band lies on the shoulders
    band = np.sqrt(np.maximum(np.abs(along) - 0.058, 0) ** 2 + np.maximum(np.abs(off) - 0.006, 0) ** 2) - 0.022 - 0.0016 * np.cos(ang * 96)
    c.add(band.astype(F), 0.010)
    # a round cuff at the end of each sleeve; the hand comes out of it
    for s in (-1, 1):
        m = np.array([s, 1, 1], F)
        c.capsule((WRIST - d * 0.19) * m, (WRIST - d * 0.10) * m, 0.188, 0.180, 0.012)
    return c


HAND = 1.24     # size of the hands


def hand_joints():
    """Open, relaxed hand of the viewer's right side: palm down, fingers forward. Returns (palm, fingers)."""
    d = np.array([-0.30, 0.0, 0.95], F)
    d /= np.linalg.norm(d)
    side = np.array([d[2], 0, -d[0]], F)      # toward the little finger (viewer's right)
    up = np.array([0, 1, 0], F)
    o = WRIST + d * 0.02
    P = lambda a, b, q=0.0: o + (d * (a if a < 0.35 else 0.35 + (a - 0.35) * 1.16) + side * b * 1.06 + up * q) * HAND
    fingers = [
        [P(0.10, -0.085, -0.01), P(0.205, -0.180, -0.02), P(0.300, -0.225, -0.02), P(0.375, -0.240, -0.015)],   # thumb
        [P(0.330, -0.105, 0.0), P(0.450, -0.125, 0.005), P(0.540, -0.135, 0.0), P(0.615, -0.140, -0.005)],
        [P(0.345, -0.030, 0.008), P(0.480, -0.036, 0.014), P(0.580, -0.038, 0.010), P(0.665, -0.038, 0.004)],
        [P(0.335, 0.046, 0.0), P(0.460, 0.054, 0.006), P(0.552, 0.060, 0.0), P(0.630, 0.064, -0.004)],
        [P(0.305, 0.112, -0.012), P(0.400, 0.132, -0.010), P(0.470, 0.144, -0.014), P(0.530, 0.152, -0.018)],
    ]
    return o, d, side, up, np.array(fingers, F)


def hand_clay(h=0.0095):
    o, d, side, up, fg = hand_joints()
    pts = np.concatenate([fg.reshape(-1, 3), [o - d * 0.25]])
    c = Clay(pts.min(0) - 0.16, pts.max(0) + 0.16, h)
    H = HAND
    c.capsule(o - d * 0.26, o + d * 0.06, 0.104, 0.108, 0.0)
    for b0, b1, r in ((-0.050, -0.085, 0.066), (0.0, -0.022, 0.068), (0.045, 0.045, 0.066), (0.065, 0.100, 0.058)):
        c.capsule(o + (d * 0.06 + side * b0) * H, o + (d * 0.315 + side * b1) * H, 0.070 * H, r * H, 0.060)
    c.capsule(o + (d * 0.05 - side * 0.06) * H, fg[0][1], 0.060 * H, 0.056 * H, 0.060)
    radii = [(0.060, 0.054, 0.050, 0.044), (0.055, 0.050, 0.047, 0.043), (0.056, 0.051, 0.048, 0.044), (0.054, 0.049, 0.046, 0.042), (0.048, 0.044, 0.041, 0.037)]
    radii = [tuple(q * HAND * 1.03 for q in r) for r in radii]
    each = []
    for j, r in zip(fg, radii):
        fin = c.copy()
        fin.d = np.full_like(c.d, 9.0)
        fin.chain(j, r, 0.012, pad=0.30)
        each.append(fin.d)
        c.add(fin.d, 0.016)
    # a clean gap between neighbours, from a little above the knuckles to the tips
    along = (c.x - F(o[0])) * F(d[0]) + (c.y - F(o[1])) * F(d[1]) + (c.z - F(o[2])) * F(d[2])
    for i in (1, 2, 3):
        base = 0.5 * float((fg[i][0] + fg[i + 1][0] - 2 * o) @ d) + 0.085 * H
        c.cut(np.maximum(np.abs(each[i] - each[i + 1]) * 0.7 - 0.012, base - along), 0.014)
    return c, fg, radii, (o, d, side, up)


def weights(v, bones, soft=0.10):
    """Skin weights from the distance to each bone (a list of (index, a, b, radius))."""
    names = sorted({b[0] for b in bones})
    dist = np.full((len(v), len(names)), 9.0, F)
    for i, a, b, r in bones:
        d = capsule(v[:, 0], v[:, 1], v[:, 2], np.array(a, F), np.array(b, F), r, r)
        k = names.index(i)
        dist[:, k] = np.minimum(dist[:, k], d)
    w = np.exp(-(dist - dist.min(1, keepdims=True)) / soft * 3)
    top = np.argsort(-w, axis=1)[:, :4]
    val = np.take_along_axis(w, top, 1)
    val[val < 0.02] = 0
    val /= val.sum(1, keepdims=True)
    return np.array(names, np.uint8)[top], val


# bone numbers used by the web page: 0 chest, 1 head, 2/3 upper arms (R/L), 4/5 forearms (R/L), 6/7 hands (R/L)
def body():
    t = time.time()
    c = body_clay()
    v, f, n = c.mesh(target=21000)
    v, f = keep_largest(v, f)
    keep = v[:, 1] > -3.75 + LIFT
    f = f[keep[f].all(1)]
    v, f = drop_unused(v, f)
    n = c.normals(v)
    bones = [(0, (0, -1.9 + LIFT, -0.26), (0, -3.6 + LIFT, -0.26), 0.62), (0, (-0.55, -2.0 + LIFT, -0.28), (0.55, -2.0 + LIFT, -0.28), 0.36)]
    for s, up, low in ((1, 2, 4), (-1, 3, 5)):
        m = np.array([s, 1, 1], F)
        bones += [(up, (SHOULDER * 0.8 + ELBOW * 0.2) * m, ELBOW * m, 0.24), (low, (ELBOW * 0.92 + WRIST * 0.08) * m, WRIST * m, 0.22)]
    si, sw = weights(v, bones, 0.16)
    ao = np.ones(len(v), F) if FAST else occlusion(v, n, [c, head_clay(0.03)], reach=1.1)
    col = np.tile(srgb('#303140'), (len(v), 1))
    col = blend(col, srgb('#262733'), smoothstep(-1.86, -1.76, v[:, 1] - LIFT) * 0.5)
    print(f'body: {len(v)} points, {len(f)} triangles, {time.time() - t:.0f} s')
    return dict(v=v, f=f, n=n, col=col, ao=ao, si=si, sw=sw)


def hands():
    t = time.time()
    c, fg, radii, (o, d, side, up) = hand_clay()
    v, f, n = c.mesh(target=5200)
    n = c.normals(v)
    # bones of one hand: 0 palm, then three per finger
    bones = [(0, o - d * 0.24, o + d * 0.10, 0.10), (0, o + d * 0.06 - side * 0.05, fg[1][0] - d * 0.05, 0.075), (0, o + d * 0.06, fg[2][0] - d * 0.05, 0.075),
             (0, o + d * 0.06 + side * 0.05, fg[3][0] - d * 0.05, 0.072), (0, o + d * 0.06 + side * 0.06, fg[4][0] - d * 0.04, 0.066)]
    for k, j in enumerate(fg):
        for q in range(3):
            bones.append((1 + k * 3 + q, j[q] + (j[q + 1] - j[q]) * 0.12, j[q + 1], radii[k][q]))
    si, sw = weights(v, bones, 0.045)
    ao = occlusion(v, n, [c], reach=0.35)
    col = np.tile(SKIN, (len(v), 1))
    for k, j in enumerate(fg):
        tip = np.exp(-(np.linalg.norm(v - j[3], axis=1) / 0.09) ** 2)
        col = blend(col, BLUSH, 0.24 * tip)
        knuckle = np.exp(-(np.linalg.norm(v - j[1] - up * 0.04, axis=1) / 0.05) ** 2)
        col = blend(col, BLUSH, 0.22 * knuckle)
    print(f'hand: {len(v)} points, {len(f)} triangles, {time.time() - t:.0f} s')
    return dict(v=v, f=f, n=n, col=col, ao=ao, si=si, sw=sw, joints=fg.reshape(-1, 3).tolist(), wrist=o.tolist(), forward=d.tolist(), side=side.tolist())


# -- file -------------------------------------------------------------------------------------------
def strip_order(f, n, size=24):
    """Triangles in an order where neighbours follow each other (tipsify). Draws faster and packs smaller."""
    order = np.argsort(f.ravel(), kind='stable')
    start = np.searchsorted(f.ravel()[order], np.arange(n + 1))
    tri_of = order // 3
    live = np.diff(start).astype(np.int64)
    stamp, done, dead, out = np.zeros(n, np.int64), np.zeros(len(f), bool), [], []
    time_, cursor, fan = size + 1, 0, 0
    while fan >= 0:
        near = []
        for t in tri_of[start[fan]:start[fan + 1]]:
            if done[t]:
                continue
            done[t] = True
            out.append(t)
            for v in f[t]:
                dead.append(v); near.append(v)
                live[v] -= 1
                if time_ - stamp[v] > size:
                    stamp[v] = time_
                    time_ += 1
        best, fan = -1, -1
        for v in near:
            if live[v] > 0:
                q = time_ - stamp[v] if time_ - stamp[v] + 2 * live[v] <= size else 0
                if q > best:
                    best, fan = q, v
        while fan < 0 and dead:
            v = dead.pop()
            if live[v] > 0:
                fan = v
        while fan < 0 and cursor < n:
            if live[cursor] > 0:
                fan = cursor
            cursor += 1
    return f[np.array(out)]


def octa(n):
    """Direction as two bytes: the sphere folded onto a square."""
    q = n / np.abs(n).sum(1, keepdims=True)
    xy = q[:, :2].copy()
    low = q[:, 2] < 0
    xy[low] = (1 - np.abs(q[low][:, 1::-1])) * np.where(q[low][:, :2] >= 0, 1, -1)
    return np.round((xy * 0.5 + 0.5) * 127).astype(np.int64)


def planes(a, bits):
    """Differences between neighbouring points, split into byte planes. Easy to compress, easy to undo."""
    d = np.diff(a, axis=0, prepend=np.zeros((1, a.shape[1]), np.int64)).astype(np.int64)
    z = np.where(d >= 0, d * 2, -d * 2 - 1).astype(np.uint32)
    return np.concatenate([((z >> (8 * k)) & 255).astype(np.uint8).T.ravel() for k in range(bits // 8)])


def pack(parts, path):
    """Header (JSON) + arrays as differences, compressed. src/scripts/kit3d.js reads it back."""
    blob, meta = bytearray(), {}

    def put(a):
        at = len(blob)
        blob.extend(np.ascontiguousarray(a).tobytes())
        return at

    for name, p in parts.items():
        if 'grid' in p:                       # numbers only
            meta[name] = p
            continue
        f = strip_order(p['f'], len(p['v']))
        flat = f.ravel()
        _, first = np.unique(flat, return_index=True)
        seq = flat[np.sort(first)]
        rank = np.empty(len(p['v']), np.int64)
        rank[seq] = np.arange(len(seq))
        idx = rank[flat]
        # each index as its distance below "the next new point": 0 means a new point
        top = np.maximum.accumulate(np.concatenate([[0], idx[:-1] + 1]))
        back = top - idx
        assert back.min() >= 0 and back.max() < 65536
        v = p['v'][seq]
        lo, hi = v.min(0), v.max(0)
        span = float((hi - lo).max())
        m = {
            'lo': np.round(lo, 5).tolist(), 'span': round(span, 5), 'n': len(v), 'i': len(idx),
            'pos': put(planes(np.round((v - lo) / span * 4095).astype(np.int64), 16)),
            'nor': put(planes(octa(p['n'][seq]), 8)),
            'col': put(planes(np.round(np.clip(np.c_[p['col'], p['ao']][seq], 0, 1) * 63).astype(np.int64), 8)),
            'idx': put(np.concatenate([(back & 255).astype(np.uint8), (back >> 8).astype(np.uint8)])),
        }
        if 'si' in p:
            m['si'] = put(planes(p['si'][seq].astype(np.int64), 8))
            m['sw'] = put(planes(np.round(p['sw'][seq] * 63).astype(np.int64), 8))
        for k in ('at', 'joints', 'wrist', 'forward', 'side'):
            if k in p:
                m[k] = np.round(p[k], 4).tolist()
        meta[name] = m
    head_ = json.dumps(meta, separators=(',', ':')).encode()
    raw = len(head_).to_bytes(4, 'little') + head_ + bytes(blob)
    data = gzip.compress(raw, 9, mtime=0)
    path.write_bytes(data)
    pts, tri = sum(len(p.get('v', ())) for p in parts.values()), sum(len(p.get('f', ())) for p in parts.values())
    print(f'{path.name}: {pts} points, {tri} triangles, {len(raw) / 1024:.0f} KB raw, {len(data) / 1024:.0f} KB compressed')


def main():
    want = [a for a in sys.argv[1:] if not a.startswith('--')] or ['head', 'hair', 'brows', 'body', 'hands']
    store = CACHE / 'parts.pkl'
    parts = pickle.loads(store.read_bytes()) if store.exists() else {}
    parts = {k: p for k, p in parts.items() if k in ('head', 'mouth', 'hair', 'browR', 'browL', 'body', 'hand')}
    if 'head' in want:
        parts['head'] = head()
        parts['mouth'] = mouth()
    if 'brows' in want:
        parts.update(brows())
    if 'hair' in want:
        parts['hair'] = hair()
    if 'body' in want:
        parts['body'] = body()
    if 'hands' in want:
        parts['hand'] = hands()
    store.write_bytes(pickle.dumps(parts))
    pack(parts, HERE / 'avatar.bin')


if __name__ == '__main__':
    main()
