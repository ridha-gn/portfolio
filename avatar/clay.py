"""A tiny "digital clay" kit: shapes are signed distance fields on a grid, blended softly, then meshed.

Axes: x to the viewer's right, y up, z toward the viewer.
"""
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
from skimage.measure import marching_cubes
import fast_simplification

F = np.float32


class Clay:
    """A box of clay. `d` holds the distance to the surface: negative inside, positive outside."""

    def __init__(self, lo, hi, h):
        self.lo = np.array(lo, F)
        self.h = float(h)
        self.n = np.ceil((np.array(hi) - np.array(lo)) / h).astype(int) + 1
        ax = [self.lo[i] + np.arange(self.n[i], dtype=F) * F(h) for i in range(3)]
        self.x = ax[0][:, None, None]
        self.y = ax[1][None, :, None]
        self.z = ax[2][None, None, :]
        self.d = np.full(tuple(self.n), 9.0, F)

    def copy(self):
        c = object.__new__(Clay)
        c.__dict__.update(self.__dict__)
        c.d = self.d.copy()
        return c

    # -- helpers --------------------------------------------------------------------------------
    def window(self, lo, hi):
        """Slices and axis values of the part of the grid between lo and hi."""
        a = np.clip(np.floor((np.array(lo) - self.lo) / self.h).astype(int), 0, self.n - 1)
        b = np.clip(np.ceil((np.array(hi) - self.lo) / self.h).astype(int) + 1, 1, self.n)
        s = tuple(slice(int(p), int(max(q, p + 1))) for p, q in zip(a, b))
        return s, self.x[s[0]], self.y[:, s[1]], self.z[:, :, s[2]]

    def sample(self, p, d=None):
        """Distance at any points (N,3), by interpolation."""
        p = np.asarray(p, F)
        inside = np.clip(p, self.lo, self.lo + (self.n - 1) * F(self.h))
        q = ((inside - self.lo) / self.h).T
        return (map_coordinates(self.d if d is None else d, q, order=1, mode='nearest') + np.linalg.norm(p - inside, axis=1)).astype(F)

    # -- add or remove material -----------------------------------------------------------------
    def add(self, d, k=0.0, s=None):
        t = self.d if s is None else self.d[s]
        t[...] = smin(t, d, k)

    def cut(self, d, k=0.0, s=None):
        t = self.d if s is None else self.d[s]
        t[...] = -smin(-t, d, k)

    def capsule(self, a, b, ra, rb=None, k=0.0, cut=False, pad=0.08):
        rb = ra if rb is None else rb
        a, b = np.array(a, F), np.array(b, F)
        m = max(ra, rb) + k + pad
        s, x, y, z = self.window(np.minimum(a, b) - m, np.maximum(a, b) + m)
        d = capsule(x, y, z, a, b, ra, rb)
        (self.cut if cut else self.add)(d, k, s)

    def chain(self, pts, radii, k=0.0, cut=False, pad=0.08):
        for i in range(len(pts) - 1):
            self.capsule(pts[i], pts[i + 1], radii[i], radii[i + 1], k, cut, pad)

    def ellipsoid(self, c, r, k=0.0, cut=False, rot=None, pad=0.1):
        m = max(r) + k + pad
        s, x, y, z = self.window(np.array(c) - m, np.array(c) + m)
        (self.cut if cut else self.add)(ellipsoid(x, y, z, c, r, rot), k, s)

    # -- mesh -----------------------------------------------------------------------------------
    def mesh(self, target=None, level=0.0, soften=0.0):
        d = gaussian_filter(self.d, soften) if soften else self.d
        v, f, _, _ = marching_cubes(d, level=level, spacing=(self.h,) * 3)
        v = v.astype(F) + self.lo
        f = f[:, ::-1] if signed_volume(v, f) < 0 else f
        if target and len(f) > target:
            v, f = fast_simplification.simplify(v.astype(F), f.astype(np.int32), target_count=int(target), agg=3)
        v, f = np.asarray(v, F), np.asarray(f, np.int32)
        v, f = drop_unused(v, f)
        return v, f, self.normals(v, d)

    def normals(self, p, d=None):
        e = self.h * 0.9
        g = np.stack([self.sample(p + o, d) - self.sample(p - o, d) for o in np.eye(3, dtype=F) * F(e)], 1)
        return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)

    def onto(self, p, direction=(0, 0, -1), steps=60):
        """Walk from each point along a direction until the surface is reached."""
        p = np.array(p, F).reshape(-1, 3).copy()
        w = np.array(direction, F)
        for _ in range(steps):
            p += w * np.clip(self.sample(p), -0.05, 0.05)[:, None]
        return p


# -- shapes ---------------------------------------------------------------------------------------
def smin(a, b, k):
    if k <= 0:
        return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / F(k)
    return np.minimum(a, b) - h * h * F(k * 0.25)


def smax(a, b, k):
    return -smin(-a, -b, k)


def capsule(x, y, z, a, b, ra, rb):
    ab = b - a
    l2 = max(float(ab @ ab), 1e-9)
    t = np.clip(((x - a[0]) * ab[0] + (y - a[1]) * ab[1] + (z - a[2]) * ab[2]) / F(l2), 0, 1)
    dx, dy, dz = x - a[0] - t * ab[0], y - a[1] - t * ab[1], z - a[2] - t * ab[2]
    return np.sqrt(dx * dx + dy * dy + dz * dz) - (F(ra) + t * F(rb - ra))


def ellipsoid(x, y, z, c, r, rot=None):
    px, py, pz = x - F(c[0]), y - F(c[1]), z - F(c[2])
    if rot is not None:
        R = np.asarray(rot, F)
        px, py, pz = (R[0, i] * px + R[1, i] * py + R[2, i] * pz for i in range(3))
    k0 = np.sqrt((px / F(r[0])) ** 2 + (py / F(r[1])) ** 2 + (pz / F(r[2])) ** 2)
    k1 = np.sqrt((px / F(r[0] ** 2)) ** 2 + (py / F(r[1] ** 2)) ** 2 + (pz / F(r[2] ** 2)) ** 2)
    return k0 * (k0 - 1) / np.maximum(k1, F(1e-6))


def box(x, y, z, c, half, r=0.0):
    qx, qy, qz = np.abs(x - F(c[0])) - F(half[0] - r), np.abs(y - F(c[1])) - F(half[1] - r), np.abs(z - F(c[2])) - F(half[2] - r)
    out = np.sqrt(np.maximum(qx, 0) ** 2 + np.maximum(qy, 0) ** 2 + np.maximum(qz, 0) ** 2)
    return out + np.minimum(np.maximum(np.maximum(qx, qy), qz), 0) - F(r)


def rot(x=0, y=0, z=0):
    """Rotation matrix from degrees, applied in the order x, y, z."""
    cx, sx, cy, sy, cz, sz = (f(np.radians(v)) for v in (x, y, z) for f in (np.cos, np.sin))
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return (Rz @ Ry @ Rx).astype(F)


# -- mesh tools -----------------------------------------------------------------------------------
def signed_volume(v, f):
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]
    return float(np.einsum('ij,ij->i', a, np.cross(b, c)).sum())


def drop_unused(v, f):
    used = np.zeros(len(v), bool)
    used[f.ravel()] = True
    remap = np.cumsum(used) - 1
    return v[used], remap[f].astype(np.int32)


def keep_largest(v, f):
    """Remove crumbs: keep only the biggest connected piece."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    i = np.concatenate([f[:, 0], f[:, 1]])
    j = np.concatenate([f[:, 1], f[:, 2]])
    _, label = connected_components(coo_matrix((np.ones(len(i)), (i, j)), shape=(len(v),) * 2), directed=False)
    big = np.bincount(label).argmax()
    return drop_unused(v, f[label[f[:, 0]] == big])


def occlusion(v, n, fields, rays=48, reach=0.9, steps=9, seed=3):
    """How open the sky is above each vertex: 1 = fully open, 0 = buried."""
    rng = np.random.default_rng(seed)
    i = np.arange(rays) + 0.5
    phi, cos = np.pi * (1 + 5 ** 0.5) * i, np.sqrt(1 - i / rays)
    sin = np.sqrt(1 - cos ** 2)
    local = np.stack([np.cos(phi) * sin, np.sin(phi) * sin, cos], 1)
    up = np.where(np.abs(n[:, 2:3]) < 0.9, np.array([[0, 0, 1]], F), np.array([[1, 0, 0]], F))
    t = np.cross(up, n)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    b = np.cross(n, t)
    total = np.zeros(len(v), F)
    dist = reach * (np.arange(1, steps + 1) / steps) ** 1.7
    for l in local:
        w = (t * F(l[0]) + b * F(l[1]) + n * F(l[2])).astype(F)
        light = np.ones(len(v), F)
        for s in dist * rng.uniform(0.9, 1.1):
            p = v + n * F(0.015) + w * F(s)
            d = np.min([c.sample(p) for c in fields], axis=0)
            light = np.minimum(light, np.clip(0.5 + d / F(0.12 * s + 0.02), 0, 1))
        total += light
    return total / rays


def noise3(p, scale, seed=0):
    """Smooth random values in [-1, 1] at points (N,3)."""
    rng = np.random.default_rng(seed)
    g = rng.uniform(-1, 1, (24, 24, 24)).astype(F)
    q = (np.asarray(p, F) * scale) % 24
    return map_coordinates(g, q.T, order=1, mode='grid-wrap')


def srgb(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], F)


def blend(base, color, w):
    w = np.clip(w, 0, 1)[:, None].astype(F)
    return base * (1 - w) + np.asarray(color, F) * w


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)
