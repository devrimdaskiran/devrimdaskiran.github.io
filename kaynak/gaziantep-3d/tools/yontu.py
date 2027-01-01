"""Yontu takımı: insan, hayvan ve heykelleri yumuşak birleşen kapsül ve elipsoitlerden yontar, üçgene çevirir, sadeleştirir.
Bütün biçimler bu dosyalardaki sayılardan doğar; dışarıdan model ya da tarama kullanılmaz. Burun -z yönünde, y yukarı, metre."""
import base64, numpy as np
from skimage import measure
import fast_simplification as fs

def rot(ax=0, ay=0, az=0):
    cx, sx, cy, sy, cz, sz = np.cos(ax), np.sin(ax), np.cos(ay), np.sin(ay), np.cos(az), np.sin(az)
    return np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
class Clay:
    def __init__(s): s.p = []
    def _add(s, f, lo, hi, k, op): s.p.append((f, np.array(lo, float), np.array(hi, float), k, op)); return s
    def cone(s, a, b, ra, rb=None, k=.02, op=1, flat=None):
        """İki ucu yuvarlak koni. flat=(eksen, oran): kesiti bir yönde basık."""
        a, b = np.array(a, float), np.array(b, float); rb = ra if rb is None else rb; ba = b - a; l2 = ba @ ba; rr = ra - rb; a2 = l2 - rr * rr; il2 = 1 / l2
        def f(P):
            pa = P - a; y = pa @ ba; z = y - l2; q = pa * l2 - y[..., None] * ba; x2 = (q * q).sum(-1); y2 = y * y * l2; z2 = z * z * l2; kk = np.sign(rr) * rr * rr * x2; r = (np.sqrt(np.maximum(x2 * a2 * il2, 0)) + y * rr) * il2 - ra
            r = np.where(np.sign(z) * a2 * z2 > kk, np.sqrt(x2 + z2) * il2 - rb, r); return np.where(np.sign(y) * a2 * y2 < kk, np.sqrt(x2 + y2) * il2 - ra, r)
        m = max(ra, rb); return s._add(f, np.minimum(a, b) - m, np.maximum(a, b) + m, k, op)
    def chain(s, pts, rs, k=.02, op=1):
        for i in range(len(pts) - 1): s.cone(pts[i], pts[i + 1], rs[i], rs[i + 1], k, op)
        return s
    def ell(s, c, r, k=.02, op=1, R=None):
        c, r = np.array(c, float), np.array(r, float); R = np.eye(3) if R is None else R
        def f(P): q = (P - c) @ R; k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1); return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
        e = np.abs(R) @ r; return s._add(f, c - e, c + e, k, op)
    def box(s, c, h, r=.01, k=.01, op=1, R=None):
        c, h = np.array(c, float), np.array(h, float); R = np.eye(3) if R is None else R
        def f(P): q = np.abs((P - c) @ R) - h + r; return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
        e = np.abs(R) @ h; return s._add(f, c - e, c + e, k, op)
    def rings(s, rows, k=.0, op=1, power=2.0):
        """Üst üste kesitler: (y, x yarıçapı, z yarıçapı, z merkezi). Elbise ve gövde için."""
        A = np.array(sorted(rows), float)
        def f(P):
            y = P[..., 1]; rx, rz, cz = (np.interp(y, A[:, 0], A[:, i]) for i in (1, 2, 3)); x, z = P[..., 0] / rx, (P[..., 2] - cz) / rz; q = (np.abs(x) ** power + np.abs(z) ** power) ** (1 / power); side = (q - 1) * np.minimum(rx, rz); return np.maximum(side, np.maximum(A[0, 0] - y, y - A[-1, 0]))
        m, cz = A[:, 1:3].max(0), A[:, 3]; return s._add(f, [-m[0], A[0, 0], cz.min() - m[1]], [m[0], A[-1, 0], cz.max() + m[1]], k, op)
    def field(s, fn, lo, hi, k=.0, op=1): return s._add(fn, lo, hi, k, op)
    def mesh(s, h, tris, bump=None, pad=None, keep=None):
        pad = pad or 3 * h; lo = np.min([p[1] for p in s.p if p[4] == 1], 0) - pad; hi = np.max([p[2] for p in s.p if p[4] == 1], 0) + pad; n = np.ceil((hi - lo) / h).astype(int) + 1; ax = [lo[i] + np.arange(n[i]) * h for i in range(3)]; D = np.full(n, .5, 'float32')
        for f, a, b, k, op in s.p:
            m = 2.2 * k + 2.5 * h; i0 = np.maximum(0, np.floor((a - m - lo) / h).astype(int)); i1 = np.minimum(n, np.ceil((b + m - lo) / h).astype(int) + 1)
            if (i1 <= i0).any(): continue
            sl = tuple(slice(x, y) for x, y in zip(i0, i1)); P = np.stack(np.meshgrid(*[ax[i][sl[i]] for i in range(3)], indexing='ij'), -1); d = f(P); o = D[sl]
            if op == 2: D[sl] = np.minimum(o, np.maximum(o - k, d)); continue   # kabuk: yüzeyin üstünde k kalınlığında örtü
            if op < 0:
                d = -d; t = np.clip(.5 - .5 * (d - o) / max(k, 1e-6), 0, 1) if k else None; D[sl] = o * t + d * (1 - t) + k * t * (1 - t) if k else np.maximum(o, d)
            elif k: t = np.clip(.5 + .5 * (o - d) / k, 0, 1); D[sl] = o + (d - o) * t - k * t * (1 - t)
            else: D[sl] = np.minimum(o, d)
        if bump: P = np.stack(np.meshgrid(*ax, indexing='ij'), -1); near = np.abs(D) < 4 * h; D[near] += bump(P[near]).astype('float32')
        v, t, _, _ = measure.marching_cubes(D, 0, spacing=(h, h, h)); v = v + lo
        if tris and len(t) > tris: v, t = fs.simplify(v.astype('float32'), t.astype('int32'), target_count=int(tris), agg=5)
        return v, t[:, ::-1]
def normals(v, t):
    f = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); n = np.zeros_like(v); [np.add.at(n, t[:, i], f) for i in range(3)]; return n / np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
def outward(v, t):
    """Yüzler dışa baksın: imzalı hacim eksi ise çevrilir."""
    vol = np.einsum('ij,ij->i', v[t[:, 0]], np.cross(v[t[:, 1]], v[t[:, 2]])).sum(); return t if vol > 0 else t[:, ::-1]
