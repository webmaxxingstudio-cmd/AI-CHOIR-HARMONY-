"""Petite boîte à outils de sculpture : formes douces (champs de distance) -> maillages.
Repère : Y vers le haut, +Z vers l'avant, comme dans three.js."""
import numpy as np
from skimage.measure import marching_cubes


def lin(h):
    """'#rrggbb' -> RVB linéaire"""
    c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255.0
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


W = lin('#ffffff')


def _col(c):
    return W if c is None else (lin(c) if isinstance(c, str) else c)


def rot(ax=0, ay=0, az=0):
    ax, ay, az = np.radians([ax, ay, az])
    cx, sx, cy, sy, cz, sz = np.cos(ax), np.sin(ax), np.cos(ay), np.sin(ay), np.cos(az), np.sin(az)
    X = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Z @ Y @ X


def _loc(P, c, R):
    q = P - np.asarray(c, float)
    return q if R is None else q @ R          # R^T appliqué aux lignes


def _solid(d, col):
    return d, np.broadcast_to(col, (len(d), 3))


def ell(c, r, col=None, R=None):
    r = np.broadcast_to(np.asarray(r, float), 3)
    col = _col(col)

    def f(P):
        q = _loc(P, c, R)
        k0 = np.linalg.norm(q / r, axis=1)
        k1 = np.linalg.norm(q / (r * r), axis=1)
        return _solid(k0 * (k0 - 1) / np.maximum(k1, 1e-9), col)
    return f


def cap(a, b, r1, r2=None, col=None):
    a, b = np.asarray(a, float), np.asarray(b, float)
    r2 = r1 if r2 is None else r2
    col = _col(col)

    def f(P):
        ab = b - a
        t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
        return _solid(np.linalg.norm(P - a - t[:, None] * ab, axis=1) - (r1 + (r2 - r1) * t), col)
    return f


def path(pts, rs, col=None, k=.02):
    """tube souple passant par des points"""
    pts = np.asarray(pts, float)
    rs = np.broadcast_to(rs, len(pts))
    return U(*[cap(pts[i], pts[i + 1], rs[i], rs[i + 1], col) for i in range(len(pts) - 1)], k=k)


def box(c, h, r=.02, col=None, R=None):
    h = np.asarray(h, float)
    col = _col(col)

    def f(P):
        q = np.abs(_loc(P, c, R)) - (h - r)
        return _solid(np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r, col)
    return f


def cyl(c, rad, h, r=.02, col=None, R=None, top=None):
    """cylindre arrondi (axe Y), rayon haut optionnel"""
    col = _col(col)
    top = rad if top is None else top

    def f(P):
        q = _loc(P, c, R)
        t = np.clip((q[:, 1] + h) / (2 * h), 0, 1)
        dr = np.hypot(q[:, 0], q[:, 2]) - (rad + (top - rad) * t) + r
        dy = np.abs(q[:, 1]) - h + r
        return _solid(np.hypot(np.maximum(dr, 0), np.maximum(dy, 0)) + np.minimum(np.maximum(dr, dy), 0) - r, col)
    return f


def tor(c, Ra, r, col=None, R=None, flat=1.0):
    col = _col(col)

    def f(P):
        q = _loc(P, c, R)
        return _solid(np.hypot(np.hypot(q[:, 0], q[:, 2]) - Ra, q[:, 1] / flat) - r, col)
    return f


def plane(c, n, col=None):
    """demi-espace situé du côté opposé à n"""
    n = np.asarray(n, float) / np.linalg.norm(n)
    col = _col(col)
    return lambda P: _solid((P - np.asarray(c, float)) @ n, col)


def _mix(ca, cb, da, db, s=.006):
    w = np.clip(.5 + (db - da) / (2 * s), 0, 1)[:, None]
    return ca * w + cb * (1 - w)


def U(*fs, k=.05):
    def f(P):
        d, c = fs[0](P)
        for g in fs[1:]:
            d2, c2 = g(P)
            col = _mix(c, c2, d, d2)
            if k > 0:
                h = np.maximum(k - np.abs(d - d2), 0) / k
                d = np.minimum(d, d2) - h * h * h * k / 6
            else:
                d = np.minimum(d, d2)
            c = col
        return d, c
    return f


def S(a, b, k=.02):
    k = max(k, 1e-6)

    def f(P):
        d, c = a(P)
        e = -b(P)[0]
        h = np.maximum(k - np.abs(d - e), 0) / k
        return np.maximum(d, e) + h * h * h * k / 6, c
    return f


def I(a, b, k=.02):
    k = max(k, 1e-6)

    def f(P):
        d, c = a(P)
        e = b(P)[0]
        h = np.maximum(k - np.abs(d - e), 0) / k
        return np.maximum(d, e) + h * h * h * k / 6, c
    return f


def grow(a, r):
    def f(P):
        d, c = a(P)
        return d - r, c
    return f


def shell(a, t):
    def f(P):
        d, c = a(P)
        return np.abs(d) - t, c
    return f


def mir(a):
    def f(P):
        Q = P.copy()
        Q[:, 0] = np.abs(Q[:, 0])
        return a(Q)
    return f


def paint(a, region, col, soft=.006):
    col = _col(col)

    def f(P):
        d, c = a(P)
        w = np.clip(.5 - region(P)[0] / (2 * soft), 0, 1)[:, None]
        return d, c * (1 - w) + col * w
    return f


def bump(a, fn):
    def f(P):
        d, c = a(P)
        near = np.abs(d) < .12
        d = d.copy()
        d[near] -= fn(P[near])
        return d, c
    return f


def move(a, t=(0, 0, 0), R=None, s=1.0):
    t = np.asarray(t, float)

    def f(P):
        q = P - t
        if R is not None:
            q = q @ R
        d, c = a(q / s)
        return d * s, c
    return f


def mesh(f, lo, hi, step):
    lo, hi = np.asarray(lo, float), np.asarray(hi, float)
    n = np.ceil((hi - lo) / step).astype(int) + 1
    ax = [lo[i] + np.arange(n[i]) * step for i in range(3)]
    vol = np.empty(n, np.float32)
    YZ = np.stack(np.meshgrid(ax[1], ax[2], indexing='ij'), -1).reshape(-1, 2)
    P = np.empty((len(YZ), 3))
    P[:, 1:] = YZ
    for i, x in enumerate(ax[0]):
        P[:, 0] = x
        vol[i] = f(P)[0].reshape(n[1], n[2])
    v, t, _, _ = marching_cubes(vol, 0.0, spacing=(step,) * 3)
    return v + lo, t[:, ::-1]


def normals(f, V, e=2e-3):
    g = np.stack([f(V + np.eye(3)[i] * e)[0] - f(V - np.eye(3)[i] * e)[0] for i in range(3)], 1)
    return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)


def occlusion(f, V, N, reach=.3, power=1.0):
    """occlusion ambiante douce, lue directement dans le champ de distance"""
    o, w, tot = np.zeros(len(V)), 1.0, 0.0
    for h in reach * np.array([.08, .2, .4, .7, 1.0]):
        o += w * np.clip(1 - f(V + N * h)[0] / h, 0, 1)
        tot += w
        w *= .8
    return np.clip(1 - o / tot, 0, 1) ** power
