"""İnsan modelleri: python3 tools/insan.py [ad...]. Beden, yüz, el ve iskelet ağırlıkları MakeHuman'dan (varlıkları CC0, data/insan/).
Giysi, saç, örtü ve ayakkabı bu dosyada o bedenin üstüne dikilir. Çıktı: client/public/figur/insan.json. Burun -z, y yukarı, metre."""
import sys, json, warnings, functools, multiprocessing as mp
from pathlib import Path
import numpy as np, trimesh, fast_simplification as fs
from scipy.spatial import cKDTree
from yontu import Clay
from figurler import pack, strand
warnings.filterwarnings('ignore', message='.*no data.*'); ROOT = Path(__file__).resolve().parent.parent; D = ROOT / 'data/insan'; OUT = ROOT / 'client/public/figur/insan.json'
SKIN, TOP, LOW, HAIR, SHOE, WHITE, BROWN, LIP, STUB, BROW, IRIS, SOLE = range(12)
KINDS = ['adam', 'gomlekli', 'kasketli', 'genc', 'sakalli', 'kadin', 'etekli', 'kisa', 'ortulu', 'salli']; WOMEN = KINDS[5:]
S_ = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
@functools.lru_cache(None)
def base():
    v, F, g = [], {}, None
    for l in open(D / '3dobjs/base.obj'):
        p = l.split()
        if not p: continue
        if p[0] == 'v': v.append([float(x) for x in p[1:4]])
        elif p[0] == 'g': g = p[1]
        elif p[0] == 'f': q = [int(x.split('/')[0]) - 1 for x in p[1:]]; F.setdefault(g, []).extend([[q[0], q[i], q[i + 1]] for i in range(1, len(q) - 1)])
    return np.array(v), {k: np.array(f) for k, f in F.items()}
@functools.lru_cache(None)
def target(name):
    a = np.loadtxt(D / f'targets/{name}.target', comments='#', ndmin=2); o = np.zeros((19158, 3))
    if a.size: o[a[:, 0].astype(int)] = a[:, 1:4]
    return o
@functools.lru_cache(None)
def rig():
    s = json.load(open(D / 'rigs/default.mhskel')); w = json.load(open(D / 'rigs/default_weights.mhw'))['weights']; W = {}
    for b in s['bones']:
        a = np.zeros(19158)
        for i, x in w.get(b, []): a[i] = x
        W[b] = a
    # yardımcı yüzeylerin (giysi kabuğu, göz, kirpik) ağırlığı en yakın beden noktalarından
    v, F = base(); bi = np.unique(F['body']); M = np.stack([W[b] for b in s['bones']], 1); he = np.setdiff1d(np.arange(19158), bi); side = lambda a: a * [1, 1, 1] + np.sign(a[:, :1]) * [[4, 0, 0]]; d, i = cKDTree(side(v[bi])).query(side(v[he]), 5); w = 1 / (d + .02); w /= w.sum(1)[:, None]; M[he] = (M[bi[i]] * w[..., None]).sum(1); W = {b: M[:, k] for k, b in enumerate(s['bones'])}
    kids = {b: [b] for b in s['bones']}
    for b in s['bones']:
        p = s['bones'][b]['parent']
        while p: kids[p].append(b); p = s['bones'][p]['parent']
    return s, W, kids
def turn_to(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); c = np.cross(a, b); k = np.array([[0, -c[2], c[1]], [c[2], 0, -c[0]], [-c[1], c[0], 0]]); return np.eye(3) + k + k @ k / (1 + a @ b)
def around(ax, t): ax = ax / np.linalg.norm(ax); k = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + np.sin(t) * k + (1 - np.cos(t)) * k @ k

# yaş, kilo, kas ve yüz: hedef adı -> ağırlık
FACE = dict(
    adam=(.35, .25, .55, {'nose/nose-hump-incr': .55, 'chin/chin-width-incr': .4, 'nose/nose-scale-vert-incr': .2}),
    gomlekli=(.75, .55, .3, {'nose/nose-hump-incr': .4, 'nose/nose-width3-incr': .5, 'nose/nose-volume-incr': .3}),
    kasketli=(1.0, .3, .3, {'nose/nose-hump-incr': .8, 'nose/nose-scale-vert-incr': .5, 'nose/nose-point-down': .4}),
    genc=(.05, .05, .5, {'nose/nose-hump-incr': .25, 'chin/chin-triangle': .3}), sakalli=(.2, .3, .7, {'nose/nose-hump-incr': .6, 'nose/nose-width2-incr': .3}),
    kadin=(.3, .15, .4, {'nose/nose-hump-incr': .3, 'mouth/mouth-lowerlip-volume-incr': .4}), etekli=(.05, .05, .45, {'nose/nose-hump-incr': .15, 'mouth/mouth-upperlip-volume-incr': .4}), kisa=(.5, .3, .4, {'nose/nose-hump-incr': .4, 'nose/nose-point-down': .2}),
    ortulu=(.7, .5, .3, {'nose/nose-hump-incr': .35, 'nose/nose-width3-incr': .3}), salli=(.15, .2, .4, {'nose/nose-hump-incr': .3, 'mouth/mouth-lowerlip-volume-incr': .3}))
class Body:
    def __init__(s, kind):
        v, s.F = base(); v = v.copy(); g = 'female' if kind in WOMEN else 'male'; age, fat, mus, face = FACE[kind]; s.w = g == 'female'
        for a, k in (('young', 1 - age), ('old', age)):
            if k <= 0: continue
            v += target(f'macrodetails/caucasian-{g}-{a}') * k * .85 + target(f'macrodetails/african-{g}-{a}') * k * .07 + target(f'macrodetails/asian-{g}-{a}') * k * .08
            for m, q in (('averagemuscle', 1 - abs(mus - .5)), ('maxmuscle', max(0, mus - .5)), ('minmuscle', max(0, .5 - mus))):
                for f, r in (('averageweight', 1 - fat), ('maxweight', fat)): v += target(f'macrodetails/universal-{g}-{a}-{m}-{f}') * k * q * r if q * r > 0 else 0
        for t, k in face.items(): v += target(t) * k
        sk, W, kids = rig(); J = {}
        for b, q in sk['bones'].items(): J[b] = [v[sk['joints'][q['head']]].mean(0), v[sk['joints'][q['tail']]].mean(0)]
        s.rays = None; s.lips = np.clip(sum(np.linalg.norm(target(f'mouth/mouth-{u}lip-volume-incr'), axis=1) for u in ('upper', 'lower')) / .045, 0, 1); s.ears = np.linalg.norm(target('ears/l-ear-scale-incr') + target('ears/r-ear-scale-incr'), axis=1); s.ears = s.ears > .8 * s.ears.max()
        def rotate(b, R):
            nonlocal v; w = sum(W[k] for k in kids[b])[:, None]; o = J[b][0].copy(); v = v + ((v - o) @ R.T + o - v) * w
            for k in kids[b]: J[k] = [(p - o) @ R.T + o for p in J[k]]
        for q, L in ((1, 'L'), (-1, 'R')):
            hip = J[f'upperleg01.{L}'][0]; ank = J[f'foot.{L}'][0]; rotate(f'upperleg01.{L}', turn_to((ank - hip) * [1, 1, 0], np.array([q * (.98 if s.w else 1.06), ank[1], 0]) - hip * [1, 0, 0] - [0, hip[1], 0])); rotate(f'foot.{L}', around(np.array([0, 0, 1.]), q * -.09))
            el = J[f'lowerarm01.{L}'][0]; rotate(f'clavicle.{L}', around(np.array([0, 0, 1.]), q * -.06)); rotate(f'upperarm01.{L}', turn_to(J[f'lowerarm01.{L}'][0] - J[f'upperarm01.{L}'][0], np.array([q * .13, -1, -.03])))
            rotate(f'lowerarm01.{L}', turn_to(J[f'wrist.{L}'][0] - J[f'lowerarm01.{L}'][0], np.array([q * .03, -1, .1]))); mid = J[f'finger3-1.{L}'][0]; rotate(f'wrist.{L}', turn_to(mid - J[f'wrist.{L}'][0], np.array([q * -.04, -1, .12])))
            # el içi bacağa baksın, parmaklar hafif kıvrık dursun
            a, b_, c = J[f'finger2-1.{L}'][0], J[f'finger5-1.{L}'][0], J[f'wrist.{L}'][0]; side = a - b_; ang = np.arctan2(side[0], side[2]); rotate(f'lowerarm02.{L}', around(np.array([0, 1., 0]), -ang * .5 + q * -.05)); a, b_ = J[f'finger2-1.{L}'][0], J[f'finger5-1.{L}'][0]; side = a - b_; rotate(f'wrist.{L}', around(np.array([0, 1., 0]), -np.arctan2(side[0], side[2]) + q * -.12))
            for f in range(2, 6):
                ax = J[f'finger2-1.{L}'][0] - J[f'finger5-1.{L}'][0]
                for k, t in ((1, .2 + f * .035), (2, .38 + f * .03), (3, .25)): rotate(f'finger{f}-{k}.{L}', around(ax, q * -t))
        v = v * [-.1, .1, -.1]; J = {k: [p * [-.1, .1, -.1] for p in q] for k, q in J.items()}; b = np.unique(s.F['body']); y0 = v[b, 1].min(); k = 1.765 / (v[b, 1].max() - y0); f = lambda p: (p - [0, y0, 0]) * k; s.v = f(v); s.J = {a: [f(p) for p in q] for a, q in J.items()}
        d = lambda n: sum(W[k] for k in kids[n]); s.W = np.stack([d('upperleg01.L') + d('upperleg01.R'), d('lowerleg01.L') + d('lowerleg01.R'), d('upperarm01.L') + d('upperarm01.R'), d('lowerarm01.L') + d('lowerarm01.R')], 1); s.head = d('head') + W['neck03'] * .5
        s.eye = (s.v[s.F['helper-l-eye']].reshape(-1, 3).mean(0) * [-1, 1, 1] + s.v[s.F['helper-r-eye']].reshape(-1, 3).mean(0)) / 2; s.eye[0] = abs(s.eye[0]); h = s.v[b]; s.top = h[:, 1].max(); q = h[np.abs(h[:, 0]) < .01]; c = q[(q[:, 1] < s.eye[1] - .08) & (q[:, 1] > s.eye[1] - .15)]; s.chin = c[c[:, 2].argmin()]
        a = lambda n, i=0: s.J[n][i]; m = lambda n: [float((a(n + '.L')[1] + a(n + '.R')[1]) / 2), float((a(n + '.L')[2] + a(n + '.R')[2]) / 2)]; s.piv = [*m('upperleg01'), *m('lowerleg01'), *m('upperarm01'), *m('lowerarm01')]; s.tree = cKDTree(s.v[b]); s.bid = b
        s.sx, s.elx, s.wrist = abs(a('upperarm01.L')[0]), abs(a('lowerarm01.L')[0]), m('wrist')
def normals(v, t):
    f = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); n = np.stack([sum(np.bincount(t[:, i], f[:, k], len(v)) for i in range(3)) for k in range(3)], 1); return n / np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
def tri_split(v, t, A=None):
    e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); u, i = np.unique(e, axis=0, return_inverse=True); i = i.reshape(3, -1) + len(v); a, b, c = i; n = np.concatenate([np.stack(q, 1) for q in ((t[:, 0], a, c), (t[:, 1], b, a), (t[:, 2], c, b), (a, b, c))]); return np.concatenate([v, v[u].mean(1)]), n, None if A is None else np.concatenate([A, A[u].mean(1)])
def rough(v, t):
    import scipy.sparse as sp; e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); m = sp.csr_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(v),) * 2); m.data[:] = 1; d = np.maximum(np.asarray(m.sum(1)).ravel(), 1); return sp.diags(1 / d) @ m
def relax(v, t, n, k=.5): 
    M = rough(v, t)
    for _ in range(n): v = v + (M @ v - v) * k
    return v
def round_(v, t, n=2):
    """Hacmi küçültmeden yumuşatır."""
    M = rough(v, t)
    for _ in range(n): v = v + (M @ v - v) * .5; v = v - (M @ v - v) * .53
    return v
def clip(v, t, A, f):
    """f>0 kalan taraf; kenar üçgenleri düzgün keser."""
    d = f(v, A); s = d > 0; n = s[t].sum(1); keep = [t[n == 3]]; new, NA, m = [], [], {}
    def cut(i, j):
        k = (min(i, j), max(i, j))
        if k not in m: r = d[i] / (d[i] - d[j]); m[k] = len(v) + len(new); new.append(v[i] + (v[j] - v[i]) * r); NA.append(A[i] + (A[j] - A[i]) * r)
        return m[k]
    o = []
    for q in t[(n == 1) | (n == 2)]:
        a = s[q]; r = np.argmax(a) if a.sum() == 1 else np.argmin(a); i, j, k = q[r], q[(r + 1) % 3], q[(r + 2) % 3]; x, y = cut(i, j), cut(i, k); o += [[i, x, y]] if a.sum() == 1 else [[x, j, k], [x, k, y]]
    t = np.concatenate(keep + ([np.array(o)] if o else [])); 
    if new: v, A = np.concatenate([v, new]), np.concatenate([A, NA])
    u, i = np.unique(t, return_inverse=True); return v[u], i.reshape(-1, 3), A[u]
def rim(v, t, A, d=.006):
    """Açık kenarı içeri kıvırır: kumaş kalın görünür."""
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); k = np.sort(e, 1); _, i, c = np.unique(k, axis=0, return_index=True, return_counts=True); b = e[i[c == 1]]
    if not len(b): return v, t, A
    u, j = np.unique(b, return_inverse=True); j = j.reshape(-1, 2) + len(v); n = normals(v, t)[u]; a2 = A[u].copy(); a2[:, 2] *= .6; return np.concatenate([v, v[u] - n * d]), np.concatenate([t, np.stack([b[:, 1], b[:, 0], j[:, 0]], 1), np.stack([b[:, 1], j[:, 0], j[:, 1]], 1)]), np.concatenate([A, a2])
def noise(P, f, seed=0): r = np.random.RandomState(seed); return sum(np.sin(P @ (r.normal(0, 1, 3) * f * (1 + .35 * i)) + r.uniform(0, 6.28)) for i in range(5)) / 5
# kademeler: yakın, orta, uzak
LEVEL = (1.0, .34, .125)
class Suit:
    """Parçalar tek tek sadeleşir: giysi sınırları her kademede temiz kalır."""
    def __init__(s, b): s.b = b; s.parts = []; s.log = []; s.clay_ = {}
    def add(s, v, t, A, n, sm=0): s.parts.append((v, t, A, n, normals(v, t) if not sm else normals(relax(v, t, sm), t)))
    def label(s, v, slot, shade=1.0, near=True, W=None):
        A = np.zeros((len(v), 7)); A[:, 1] = slot; A[:, 2] = shade
        if W is None and near: _, i = s.b.tree.query(v, 4); W = s.b.W[s.b.bid[i]].mean(1)
        if W is not None: A[:, 3:7] = W
        return A
    def cloth(s, slot, n, thick, cuts, src='helper-tights', split=2, soft=6, folds=None, hem=.006, shape=None, shade=1.0, pre=None, tint=None, calm=0):
        b = s.b; f = b.F[src]; f = f if pre is None else f[pre(b.v)[f].all(1)]; u, i = np.unique(f, return_inverse=True); v, t, W = b.v[u], i.reshape(-1, 3), b.W[u]
        for k in range(split): v, t, W = tri_split(v, t, W); v = round_(v, t)
        if calm: v = relax(v, t, calm)
        n0 = normals(v, t); v = v + n0 * (thick(v) if callable(thick) else thick)[:, None] if callable(thick) else v + n0 * thick; v = relax(v, t, soft) if soft > 2 else round_(v, t, soft)
        if shape: v = shape(v)
        sh = np.full(len(v), shade)
        if folds: d = folds(v); v = v + normals(v, t) * d[:, None]; sh = sh * (1 + np.clip(d * 42, -.3, .12))
        A = s.label(v, slot, 1.0, W=W); A[:, 2] = sh
        if tint: tint(v, A)
        for c in cuts: v, t, A = clip(v, t, A, c)
        if hem: v, t, A = rim(v, t, A, hem)
        s.add(v, t, A, n); return s
    def clay(s, c, slot, n, h=.005, bump=None, shade=1.0, W=None, near=False, sm=0, fit=None):
        v, t = c.mesh(h, None, bump); v = fit(v) if fit else v; t = t if trimesh.Trimesh(v, t, process=False).volume > 0 else t[:, ::-1]; A = s.label(v, slot, shade, near, None if W is None else np.tile(W, (len(v), 1))); s.add(v, t, A, n, sm); s.clay_[id(v)] = 1; return s
    def bake(s):
        out = [[], [], []]; res = []
        for v, t, A, n, N in s.parts:
            tree = cKDTree(np.hstack([v, N * .03])); first = v is s.parts[0][0]
            for k, q in enumerate(LEVEL):
                m = int(n * q)
                if m < 14: 
                    if k: continue
                if k == 2 and A[0, 1] in (IRIS, BROW): continue
                a, b = v, t
                for g in (5, 8, 10):
                    if len(b) > m * 1.15: a, b = fs.simplify((v + np.random.RandomState(1).normal(0, 1.2e-4 if g > 5 or len(A) and s.clay_.get(id(v)) else 0, v.shape)).astype('float32'), t.astype('int32'), target_count=m, agg=g)
                s.log.append((k, int(A[0, 1]), n, len(t), len(b))); i = tree.query(np.hstack([a, normals(a, b) * .03]))[1]
                if first and k: q_ = a[b][:, :, 1].max(1) > s.hide; b = b[q_]
                out[k].append((a, b, N[i], A[i]))
        for k in range(3):
            v = np.concatenate([p[0] for p in out[k]]); o = np.cumsum([0] + [len(p[0]) for p in out[k]]); t = np.concatenate([p[1] + o[i] for i, p in enumerate(out[k])]); N = np.concatenate([p[2] for p in out[k]]); A = np.concatenate([p[3] for p in out[k]]); res.append([v, t, N, A])
        # köşe başına ışık alma payı: koltuk altı, çene altı, kat arası koyulaşır
        v, t, _, _ = res[0]; m = trimesh.Trimesh(v, t, process=False); r = np.random.RandomState(3); dirs = r.normal(0, 1, (48, 3)); dirs /= np.linalg.norm(dirs, axis=1)[:, None]
        for q in res:
            P, N = q[0], q[2]; hit = np.zeros(len(P)); w = np.zeros(len(P))
            for d in dirs: c = N @ d; k = c > .05; h = np.zeros(len(P)); h[k] = m.ray.intersects_any(P[k] + N[k] * .004 + d * .002, np.tile(d, (k.sum(), 1))); hit += h * np.maximum(c, 0); w += np.maximum(c, 0)
            q[3][:, 2] *= .5 + .5 * (1 - hit / np.maximum(w, 1e-6)) ** .8 * 1.06
        return res
def write(m, piv):
    v, t, N, A = m; lo = v.min(0); s = float((v.max(0) - lo).max()) / 65535; W = np.clip(A[:, 3:7], 0, 1); leg = W[:, 0] >= W[:, 2]; bone = np.where(A[:, 5] < 0, 2, np.where(np.maximum(W[:, 0], W[:, 2]) < .02, 0, np.where(leg, 1, 5))); w1 = np.where(leg, W[:, 0], W[:, 2]); w2 = np.where(leg, W[:, 1], W[:, 3])
    L = np.stack([bone, A[:, 1], A[:, 2].clip(0, 3) * 80, w1 * 255, w2 * 255]).round().clip(0, 255).astype('uint8'); assert len(v) < 65536
    raw = np.round((v - lo) / s).astype('uint16').T.tobytes() + np.round(N.T * 127).astype('int8').tobytes() + L.tobytes() + t.astype('uint16').T.tobytes(); return dict(n=len(v), t=len(t), lo=[round(float(x), 5) for x in lo], s=s, d=pack(raw), w=1)
from insan_giysi import dress
def one(k): b = Body(k); r = dress(Suit(b), k).bake(); e = {n: write(m, 0) for n, m in zip(('yakin', 'near', 'far'), r)}; print(k, *[len(m[1]) for m in r], sum(len(x['d']) for x in e.values()) // 1024, 'KB', flush=True); return k, dict(e, piv=[round(float(x), 4) for x in b.piv])
if __name__ == '__main__':
    ks = sys.argv[1:] or KINDS
    with mp.Pool(min(4, len(ks))) as p: r = dict(p.map(one, ks, 1))
    old = json.loads(OUT.read_text()) if OUT.exists() else {}; old = {k: v for k, v in old.items() if v['near'].get('w')}; old.update(r); OUT.write_text(json.dumps({k: old[k] for k in KINDS if k in old}, separators=(',', ':'))); print(OUT.stat().st_size // 1024, 'KB')
