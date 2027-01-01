"""insan.py'nin diktiği giysi, saç, örtü ve yüz ayrıntıları. Ölçüler bedenin kendi noktalarına göre verilir, metre."""
import numpy as np, trimesh
from yontu import Clay
from figurler import strand
def dress(s, kind):
    from insan import SKIN, TOP, LOW, HAIR, SHOE, WHITE, BROWN, LIP, STUB, BROW, IRIS, SOLE, S_, noise, WOMEN
    b = s.b; W = kind in WOMEN; scarf = kind in ('ortulu', 'salli'); E = b.eye; top = b.top; hip, hipz, knee, _, sho, shz, elb, _ = b.piv; waist = hip + .115; wr = b.wrist[0]; hd = b.v[b.bid][b.head[b.bid] > .8]; back = hd[:, 2].max(); ear = b.v[b.ears].mean(0); earz = b.v[b.ears][:, 2].mean(); eary = b.v[b.ears][:, 1].mean(); nh = b.v[b.bid][(~b.ears[b.bid]) & (b.head[b.bid] > .8)]; wide = np.abs(nh[:, 0]).max(); neck = b.chin[1] - .032
    arm = lambda A: A[:, 5] > .5; X, Y, Z = (lambda P: P[:, 0]), (lambda P: P[:, 1]), (lambda P: P[:, 2])
    long = kind not in ('genc',); sl = wr + .012 if long else elb + .055
    # ---- ten: baş ve boyun, eller (kısa kolluda kol)
    beard = 0 if W else dict(adam=.55, gomlekli=.35, kasketli=.5, genc=.12, sakalli=.9)[kind]
    def paint(P, A):
        A[:, 1] = SKIN; y, z, x = P[:, 1] - E[1], P[:, 2], np.abs(P[:, 0])
        if beard: m = S_(-.045, -.062, y) * S_(earz + .005, earz - .02, z) * S_(-.17, -.15, y); A[m > .5, 1] = STUB
        _, i = b.tree.query(P); lip = b.lips[b.bid[i]]; A[lip > .42, 1] = LIP; A[:, 2] *= 1 - .1 * S_(-.02, .0, y) * S_(.02, .008, np.abs(y + .012)) * S_(.05, .02, x) * S_(E[2] + .02, E[2], z)
    s.cloth(SKIN, 4200, lambda P: -.008 * S_(neck - .035 if not W else neck - .075, neck - .1, P[:, 1]), [lambda P, A: P[:, 1] - neck + .17], src='body', split=1, calm=24 if W else 14, soft=0, hem=0, pre=lambda v: b.head + (v[:, 1] > neck - .2) * (b.W[:, 2] < .75) > .3, tint=paint)
    s.cloth(SKIN, 1500 if long else 1900, 0, [lambda P, A: np.where(arm(A), sl + .03 - P[:, 1], -1)], src='body', split=0, soft=0, hem=0, pre=lambda v: b.W[:, 2] > .5)
    skin = trimesh.Trimesh(*s.parts[0][:2], process=False)
    # ---- göz: ak, iris, bebek; kirpik; kaş
    for q in (-1, 1):
        g = b.F['helper-r-eye' if q > 0 else 'helper-l-eye']; g = g if np.sign(b.v[g[0, 0], 0]) == q else b.F['helper-l-eye' if q > 0 else 'helper-r-eye']; ev = b.v[np.unique(g)]; c = (ev.min(0) + ev.max(0)) / 2; r = (ev.max(0) - ev.min(0))[:2].mean() / 2 + .0002; V, T, A = [], [], []; n = 14
        rows = [(0, IRIS, .12), (.0021, IRIS, .12), (.0021, IRIS, 1.0), (.0044, IRIS, 1.5), (.0056, IRIS, .7), (.0056, WHITE, .86), (.0085, WHITE, .9), (r * .93, WHITE, .72), (r, WHITE, .6)]
        for j, (a, slot, sh) in enumerate(rows):
            for k in range(n): t = k / n * 2 * np.pi; V.append([c[0] + a * np.cos(t), c[1] + a * np.sin(t), c[2] - np.sqrt(max(0, r * r - a * a))]); A.append([0, slot, sh, 0, 0, 0, 0])
            if j and rows[j][0] != rows[j - 1][0]: T += [x for k in range(n) for x in ([(j - 1) * n + k, (j - 1) * n + (k + 1) % n, j * n + k], [(j - 1) * n + (k + 1) % n, j * n + (k + 1) % n, j * n + k])]
        V, T, A = np.array(V), np.array(T), np.array(A, float); s.add(V, T, A, 400)
        for name in ('helper-l-eyelashes-2', 'helper-r-eyelashes-2'):
            f = b.F[name]; 
            if np.sign(b.v[f[0, 0], 0]) == q: u, i = np.unique(f, return_inverse=True); v = b.v[u]; s.add(v, i.reshape(-1, 3), s.label(v, SHOE, .6), 60)
        # kaş: yüzün üstüne yatan ince şerit
        P, T = [], []; m = 9; h = .0036 if W else .0052
        for k in range(m):
            t = k / (m - 1); x = c[0] + q * (-.0165 + .043 * t); y = c[1] + (.0195 if W else .0172) + (.0048 if W else .0034) * np.sin(np.pi * min(1, t * .8 + .02)) - (.004 if W else .0025) * t * t; w = h * (.55 + .75 * np.sin(np.pi * (.22 + .7 * t))) * (1 - .55 * t)
            for j in (-1, 0, 1): P.append([x, y + j * w * .8, -.3])
        P = np.array(P); d = np.tile([0, 0, 1.], (len(P), 1)); loc, ri, _ = skin.ray.intersects_location(P, d, multiple_hits=False); Q = P.copy(); Q[ri] = loc; Q[:, 2] -= np.tile([.0004, .0019, .0004], m)
        for k in range(m - 1):
            for j in (0, 1): a, c1, e, f = k * 3 + j, (k + 1) * 3 + j, (k + 1) * 3 + j + 1, k * 3 + j + 1; T += [[a, f, c1], [f, e, c1]] if q > 0 else [[a, c1, f], [f, c1, e]]
        T = np.array(T); N = np.cross(Q[T[:, 1]] - Q[T[:, 0]], Q[T[:, 2]] - Q[T[:, 0]]).sum(0); T = T if N[2] < 0 else T[:, ::-1]; s.add(Q, T, s.label(Q, BROW, 1.0), 60)
    # ---- pantolon ya da etek
    g = lambda y, c, w: np.exp(-((y - c) / w) ** 2)
    def crease(a, f=34, sd=1): return lambda P: a * noise(P * [.75, 1.5, .75], f, sd)
    loose = dict(adam=.011, gomlekli=.012, kasketli=.014, genc=.006, sakalli=.008, kadin=.004, kisa=.01, ortulu=.001, salli=.004, etekli=0)[kind]
    if kind != 'etekli':
        th = lambda P: .004 + loose * S_(hip + .02, hip - .14, P[:, 1]) + loose * .9 * S_(knee + .1, .12, P[:, 1])
        fo = lambda P: crease(.0042, 34, 2)(P) * (.35 + g(P[:, 1], knee, .09) + 1.1 * g(P[:, 1], .11, .07) + .8 * g(P[:, 1], hip - .02, .07))
        s.cloth(LOW, 1700, th, [lambda P, A: np.where(arm(A), -1, 1.), lambda P, A: (waist if kind == 'gomlekli' else hip + .05 if kind != 'genc' else hip + .03) - P[:, 1], lambda P, A: P[:, 1] - .05 - .6 * np.clip(b.J['foot.L'][0][2] - .035 - P[:, 2], 0, .3)], folds=fo, soft=8, pre=lambda v: b.W[:, 2] < .5)
    else:
        s.cloth(SKIN, 700, .0006, [lambda P, A: np.where(arm(A), -1, 1.), lambda P, A: knee + .1 - P[:, 1], lambda P, A: P[:, 1] - .05], split=1, soft=1, hem=0, shade=.8, pre=lambda v: b.W[:, 2] < .5)
    def sway(P, A): A[:, 3] = S_(hip + .06, hip - .16, P[:, 1]); A[:, 4] = S_(knee + .1, knee - .08, P[:, 1]); A[:, 5] = -1; A[:, 6] = 0
    def flare(lo, hi, k, pleat=0, n=13):
        def f(P): t = S_(hi, lo, P[:, 1])[:, None]; a = np.arctan2(P[:, 0], P[:, 2]); r = 1 + k * t[:, 0] + pleat * t[:, 0] * np.sin(a * n + 1.4 * np.sin(P[:, 1] * 5)); Q = P.copy(); Q[:, 0] *= r; Q[:, 2] = hipz + (Q[:, 2] - hipz) * r; return Q
        return f
    if kind == 'etekli': s.cloth(LOW, 1500, .009, [lambda P, A: waist + .03 - P[:, 1], lambda P, A: P[:, 1] - knee + .06], src='helper-skirt', split=2, tint=sway, soft=10, shape=flare(knee, hip + .05, .16, .055), folds=lambda P: .003 * np.sin(np.arctan2(P[:, 0], P[:, 2]) * 13 + 1.4 * np.sin(P[:, 1] * 5)) * S_(hip, knee, P[:, 1]))
    # ---- üst
    s.hide = neck - .075; ub = lambda v: ((v[:, 1] > .5) | (b.W[:, 2] > .5)) & (b.head < .4)
    body = lambda hem: (lambda P, A: np.where(arm(A), P[:, 1] - sl, P[:, 1] - hem)); nz = b.J['neck01'][0][2] - .012; nek = lambda up, k=.55, r=.064: (lambda P, A: np.minimum(np.maximum(neck + up + k * (P[:, 2] - .03) - P[:, 1], np.hypot(P[:, 0], (P[:, 2] - nz) * .92) - r), neck + .055 - P[:, 1]))
    puff = lambda t, over=0: (lambda P: .0045 * W + t * (.5 + .5 * S_(sho + .06, sho - .06, P[:, 1])) + over * S_(waist + .04, hip, P[:, 1]) * (np.abs(P[:, 0]) < b.sx + .01))
    fo = lambda a, sd=5: (lambda P: crease(a, 33, sd)(P) * (.35 + .9 * g(P[:, 1], elb, .09) * (np.abs(P[:, 0]) > b.sx - .02) + .8 * g(P[:, 1], waist + .05, .09) + .5 * g(P[:, 1], sho - .07, .06)))
    def collar(slot, lo, hi, t, op, n=200, shade=1.06): s.cloth(slot, n, lambda P: t + .004 * S_(neck + hi, neck + lo, P[:, 1]), [lambda P, A: neck + hi + .45 * (P[:, 2] - .03) - P[:, 1], lambda P, A: P[:, 1] - neck - lo - .45 * (P[:, 2] - .03), lambda P, A: np.maximum(np.abs(P[:, 0]) - op(P), P[:, 2] - .0), lambda P, A: .074 - np.hypot(P[:, 0], P[:, 2] - b.J['neck01'][0][2] + .012)], src='body', split=1, calm=24 if W else 14, soft=3, hem=.004, shade=shade, pre=lambda v: (v[:, 1] > neck - .12) & (b.W[:, 2] < .5) & (b.head < .9))
    V = lambda y0, k, m: (lambda P, A: np.maximum(np.abs(P[:, 0]) - np.clip((P[:, 1] - y0) * k, 0, m), P[:, 2] + .01))
    belt = lambda: s.cloth(SHOE, 160, .0165 if not W else .012, [lambda P, A: np.where(arm(A), -1, 1.), lambda P, A: waist + .004 - P[:, 1], lambda P, A: P[:, 1] - waist + .03], split=1, soft=2, hem=.003, shade=1.7, pre=lambda v: b.W[:, 2] < .5)
    if kind in ('adam', 'kasketli', 'kisa'):
        in_ = WHITE if kind != 'kasketli' else TOP; s.cloth(in_, 420, .003, [lambda P, A: np.where(arm(A), -1, 1.), lambda P, A: P[:, 1] - waist + .02, nek(-.004), lambda P, A: -.0 - P[:, 2]], src='body', split=1, calm=24 if W else 14, soft=2, hem=0, folds=crease(.0015), shade=.95 if kind != 'kasketli' else .72, pre=lambda v: (b.W[:, 2] < .5) & (b.head < .4))
        if not W: collar(in_, -.012, .026, .007, lambda P: .004 + .55 * np.clip(P[:, 1] - neck + .03, 0, .1), 220, 1.0 if in_ == WHITE else .8)
        y0 = waist + (.09 if not W else .05); hem = hip - .075 if kind != 'kasketli' else hip - .03
        s.cloth(TOP, 2500, puff(.018, .012), [body(hem), nek(.012), V(y0, .3, .075)], folds=fo(.0055), src='body', split=1, calm=24 if W else 14, soft=8, pre=ub, hem=.008)
        s.cloth(TOP, 320, puff(.023), [lambda P, A: np.where(arm(A), -1, 1.), nek(.02, .5), V(y0 + .02, .3, .08), lambda P, A: np.clip((P[:, 1] - y0) * .55, 0, .082) + .012 - np.abs(P[:, 0]), lambda P, A: P[:, 1] - y0, lambda P, A: .035 - P[:, 2]], src='body', split=1, calm=24 if W else 14, soft=8, hem=.005, pre=lambda v: (b.W[:, 2] < .5) & (b.head < .4), shade=1.1)
        for k in (0, 1): s.clay(Clay().ell((.012, y0 - .03 - k * .1, 0), (.0075, .0075, .003)), SHOE, 24, .0025, fit=lambda v: front(s, v), W=(0, 0, 0, 0), shade=1.8)
    elif kind == 'gomlekli':
        s.cloth(TOP, 2300, lambda P: puff(.012)(P) * (1 - .55 * S_(waist + .05, waist, P[:, 1]) * (np.abs(P[:, 0]) < b.sx - .01)), [body(waist - .03), nek(.0), V(neck - .05, .5, .02)], folds=fo(.0048), src='body', split=1, calm=24 if W else 14, soft=8, pre=ub, hem=.005); collar(TOP, -.012, .027, .008, lambda P: .004 + .6 * np.clip(P[:, 1] - neck + .03, 0, .1), 240, 1.1); belt(); [s.clay(Clay().ell((0, neck - .075 - k * .085, 0), (.0055, .0055, .003)), WHITE, 20, .002, fit=lambda v: front(s, v), W=(0, 0, 0, 0)) for k in range(4)]
    elif kind == 'genc': s.cloth(TOP, 1900, puff(.012, .012), [body(hip - .03), nek(-.02, .7, .068)], folds=fo(.0045), src='body', split=1, calm=24 if W else 14, soft=8, pre=ub, hem=.006)
    elif kind == 'sakalli':
        s.cloth(TOP, 2400, puff(.019, .01), [body(hip - .02), nek(.006)], folds=fo(.0065), src='body', split=1, calm=24 if W else 14, soft=9, pre=ub, hem=.008); s.clay(Clay().ell((0, neck + .015, .075), (.105, .045, .06), .02).cone((-.085, neck + .02, .03), (-.03, neck - .035, -.07), .018, .014, .02).cone((.085, neck + .02, .03), (.03, neck - .035, -.07), .018, .014, .02), TOP, 320, .005, shade=.95, W=(0, 0, 0, 0), bump=lambda P: .003 * np.sin(P[:, 0] * 90))
        for q in (-1, 1): s.clay(Clay().cone((q * .03, neck - .04, 0), (q * .034, neck - .19, 0), .003), WHITE, 40, .0025, W=(0, 0, 0, 0), fit=lambda v: front(s, v, .006))
    elif kind == 'kadin': s.cloth(TOP, 2100, puff(.009, .017), [body(hip - .01), nek(-.03, .85, .085)], folds=fo(.0048), src='body', split=1, calm=24 if W else 14, soft=7, pre=ub, hem=.005)
    elif kind == 'etekli': s.cloth(TOP, 2000, lambda P: puff(.009)(P) * (1 - .6 * S_(waist + .07, waist + .01, P[:, 1]) * (np.abs(P[:, 0]) < b.sx - .01)), [body(hip + .02), nek(-.03, .8, .08)], folds=fo(.004), src='body', split=1, calm=24 if W else 14, soft=6, pre=ub, hem=.004)
    elif kind in ('ortulu', 'salli'):
        lo = .24 if kind == 'ortulu' else hip - .27; s.cloth(TOP, 2200, puff(.016, .005), [body(hip - .0), nek(.01)], folds=fo(.0055), src='body', split=1, calm=24 if W else 14, soft=10, pre=ub, hem=.006)
        s.cloth(TOP, 1300, lambda P: .021 - .013 * S_(hip - .05, hip + .02, P[:, 1]), [lambda P, A: hip + .06 - P[:, 1], lambda P, A: P[:, 1] - lo], src='helper-skirt', split=2, tint=sway, soft=30, shape=flare(lo, hip + .06, .2 if kind == 'ortulu' else .12, .03, 9), folds=lambda P: .0035 * np.sin(np.arctan2(P[:, 0], P[:, 2]) * 9 + 1.4 * np.sin(P[:, 1] * 5)) * S_(hip, lo, P[:, 1]))
        if kind == 'ortulu': [s.clay(Clay().ell((-.004, waist + .2 - k * .11, 0), (.0085, .0085, .004)), SHOE, 24, .0028, fit=lambda v: front(s, v), W=(0, 0, 0, 0), shade=1.8) for k in range(4)]
    # ---- ayakkabı: ayağın kendi ölçüsüne oturur
    sport = kind in ('genc', 'sakalli', 'salli')
    for q in (-1, 1):
        f = b.v[b.bid]; f = f[(b.W[b.bid, 1] > .9) & (np.sign(f[:, 0]) == q) & (f[:, 1] < .07)]; lo, hi = f.min(0) - .005, f.max(0) + .005
        c = Clay().ell((0, .05, .034), (.032, .04, .036)).ell((0, .05, -.04), (.038, .036, .08), .03).ell((q * -.003, .034, -.105), (.041, .026, .068), .03); c.box((0, -.03, 0), (1, .044, 1), 0, 0, -1)
        z0, z1, x0 = -.173, .075, .043; fit = lambda v: np.stack([(lo[0] + hi[0]) / 2 + v[:, 0] / x0 * (hi[0] - lo[0]) / 2, v[:, 1], lo[2] + (v[:, 2] - z0) / (z1 - z0) * (hi[2] - lo[2])], 1); w = (1, 1, 0, 0)
        s.clay(c, SHOE, 420, .004, shade=(3.0 if kind != 'salli' else 5) if sport else 1.0, W=w, fit=fit); d = Clay().ell((0, .0, .032), (.0345, .06, .044)).ell((0, .0, -.04), (.036, .06, .085), .03).ell((q * -.003, .0, -.105), (.0415, .06, .0685), .03); d.box((0, -.5, 0), (1, .5, 1), 0, 0, -1); d.box((0, .52, 0), (1, .5, 1), 0, 0, -1); s.clay(d, SOLE if sport else SHOE, 160, .004, W=w, fit=fit, shade=1 if sport else .7)
    # ---- saç
    ky, kx, kz = (top - E[1]) / .1195, wide / .0745, (back - E[2]) / .1845; old = lambda v: np.stack([v[:, 0] * kx, E[1] + (v[:, 1] - 1.6375) * ky, E[2] + (v[:, 2] + .0785) * kz], 1)
    rec = dict(gomlekli=.022, kasketli=.03, adam=.008).get(kind, .003)
    def lobe(P): return np.where(np.abs(P[:, 0]) > .045, (np.hypot((P[:, 1] - eary - .002) / .036, (P[:, 2] - earz - .004) / .025) - 1) * .025, 1)
    def line(P, A=None):
        x, y, z = np.abs(P[:, 0]), P[:, 1] - E[1], P[:, 2] - earz; jag = .0008 * np.sin(P[:, 0] * 310) + .0012 * np.sin(P[:, 0] * 97 + 1); a = y - .058 - rec * np.exp(-((x - .038) / .016) ** 2) - rec * .3 + jag; c = np.minimum(z + .026 + .024 * S_(.004, .045, y) + .3 * jag, y + .016 + .5 * z); d = np.minimum(z - .006, y + .072); e = np.minimum(z + .034 + .25 * (y - .03), y - .026); return np.minimum(np.maximum.reduce([a, c, d, e]), lobe(P))
    def sheen(P, A): a = np.arctan2(P[:, 0], P[:, 2] - .02); A[:, 2] = .92 + .16 * np.sin(a * 61 + 4 * np.sin(P[:, 1] * 40)) * np.sin(a * 23 + 1)
    def cap(t, side, n=1500): s.cloth(HAIR, n, lambda P: (.0012 + (side + (t - side) * S_(.02, .085, P[:, 1] - E[1])) * S_(-.001, .01, line(P))) * (1 + .22 * noise(P, 150, 9)), [line], src='body', split=2, soft=1, hem=.003, pre=lambda v: (b.head > .3) & (v[:, 1] > E[1] - .11) & (np.linalg.norm((v - [0, E[1] + .02, (E[2] + back) / 2]) / [1, 1, 1.2], axis=1) > .058), tint=sheen)
    if scarf:
        c = Clay().ell((0, 1.662, .009), (.094, .118, .121)).ell((0, 1.6, .045), (.08, .09, .085), .03).cone((0, 1.56, .012), (0, 1.46, .02), .07, .092, .03).ell((0, 1.43, -.012), (.125 if kind == 'ortulu' else .112, .05, .1), .04).ell((.015, 1.375, -.075), (.07, .07, .03), .03); c.ell((0, 1.612, -.118), (.055, .08, .074), .008, -1); sw = lambda P: .0036 * np.sin(P[:, 1] * 80 + 45 * np.abs(P[:, 0]) + 2 * np.sin(P[:, 2] * 25)) * np.clip((1.62 - P[:, 1]) * 9, .12, 1); s.clay(c, HAIR, 1700, .0035, sw, fit=old, near=True, sm=2)
    elif kind in ('kadin', 'etekli', 'kisa'):
        cap(.012, .007, 700); S = lambda c, r=1.0: c.ell((0, 1.671, .012), np.array([.084, .102, .108]) * r); c = S(Clay(), {'kadin': 1.03, 'etekli': 1.0, 'kisa': 1.03}[kind])
        if kind == 'kadin': c.ell((0, 1.5, .06), (.09, .17, .045), .03).ell((0, 1.62, .02), (.0905, .07, .06), .03); [c.chain([(q * .055, 1.725, -.045), (q * .079, 1.63, -.032), (q * .081, 1.47, .01)], [.018, .018, .012], .02) for q in (-1, 1)]; c.ell((0, 1.605, -.115), (.0565, .108, .075), .01, -1)
        elif kind == 'etekli': c.ell((0, 1.72, .118), (.034, .034, .034), .012); c.chain([(0, 1.71, .14), (0, 1.62, .155), (0, 1.5, .125)], [.026, .029, .012], .01); c.ell((0, 1.588, -.105), (.072, .112, .115), .012, -1)
        else: c.ell((0, 1.62, .035), (.09, .085, .085), .03); c.ell((0, 1.592, -.115), (.0585, .11, .076), .012, -1); c.box((0, 1.5, 0), (.2, .05, .2), .004, .01, -1)
        s.clay(c, HAIR, 1700, .0035, strand(.0014, 52), fit=old, W=(0, 0, 0, 0))
        A = s.parts[-1][2]; P = s.parts[-1][0]; sheen(P, A)
    else: cap(.018 if kind == 'genc' else .011, .007 if kind == 'genc' else .0045)
    if not W and kind != 'genc' and kind != 'adam':
        m = E[1] - b.chin[1]; ym = b.v[b.lips > .5][:, 1]; yl = np.median(ym)
        def must(P, A): return np.minimum.reduce([P[:, 1] - yl - .0045 + .25 * np.maximum(np.abs(P[:, 0]) - .012, 0), yl + .0185 - .35 * np.abs(P[:, 0]) - P[:, 1], .029 - np.abs(P[:, 0]), E[2] + .02 - P[:, 2]])
        near = lambda v: (b.head > .3) & (v[:, 1] < E[1] - .02) & (v[:, 1] > b.chin[1] - .05) & (v[:, 2] < earz + .03)
        out = lambda v: near(v) & (np.linalg.norm(v - [0, yl, E[2] + .03], axis=1) > .02)
        s.cloth(HAIR, 200, lambda P: .001 + .005 * S_(0, .004, must(P, None)) * (1 + .3 * noise(P, 300, 4)), [must], src='body', split=2, soft=0, hem=0, pre=out, tint=sheen)
        if kind == 'sakalli':
            def brd(P, A): x = np.abs(P[:, 0]); y = P[:, 1] - E[1]; hi = -.052 - .012 * S_(.03, .055, x) + .055 * S_(.052, .07, x); m_ = np.maximum(np.abs(P[:, 1] - yl) - .011, np.abs(P[:, 0]) - .027); return np.minimum.reduce([hi - y, m_, lobe(P), earz + .004 - P[:, 2], P[:, 1] - b.chin[1] + .022 + .1 * (P[:, 2] - b.chin[2])])
            s.cloth(HAIR, 700, lambda P: .001 + (.008 + .006 * S_(yl, b.chin[1], P[:, 1])) * S_(0, .012, brd(P, None)) * (1 + .3 * noise(P, 280, 6)), [brd], src='body', split=2, soft=0, hem=.002, pre=near, tint=sheen)
    if kind == 'kasketli': s.clay(Clay().ell((0, 1.733, .0), (.099, .04, .12)).rings([(1.695, .088, .11, .008), (1.735, .094, .116, .006)], .012).ell((0, 1.7, -.115), (.066, .008, .046), .008), LOW, 520, .0035, fit=old, W=(0, 0, 0, 0), shade=.85)
    # ---- taşınanlar
    if kind == 'genc': c = Clay().box((0, sho - .19, shz + .15), (.13, .19, .06), .045).box((0, sho - .27, shz + .21), (.09, .08, .03), .025, .015); [c.chain([(q * .088, sho + .075, shz + .05), (q * .098, sho + .06, shz - .085), (q * .106, sho - .1, shz - .16), (q * .15, sho - .3, shz - .06), (q * .14, sho - .32, shz + .09)], [.0145] * 5, .006) for q in (-1, 1)]; s.clay(c, SHOE, 800, .006, W=(0, 0, 0, 0), shade=2.4)
    if kind in ('kadin', 'salli'): x = -(b.sx + .08); c = Clay().box((x, waist - .02, .01), (.04, .09, .125), .022); c.chain([(x, waist + .06, -.08), (-b.sx + .01, sho + .01, -.09), (-b.sx + .07, sho + .085, .01), (-b.sx + .01, sho + .01, .09), (x, waist + .06, .1)], [.0085] * 5, .003); s.clay(c, SHOE, 800, .005, W=(0, 0, 0, 0), shade=2.2 if kind == 'kadin' else 3.0)
    return s
def front(s, v, up=.001):
    """Küçük parçayı göğsün önündeki kumaşa yapıştırır."""
    if s.b.rays is None or s.b.rays[1] != len(s.parts): P = [p for p in s.parts if len(p[0]) > 2000]; o = np.cumsum([0] + [len(p[0]) for p in P]); s.b.rays = (trimesh.Trimesh(np.concatenate([p[0] for p in P]), np.concatenate([p[1] + o[i] for i, p in enumerate(P)]), process=False), len(s.parts))
    c = [v[:, 0].mean(), 0, -.5]; Q = np.stack([v[:, 0], v[:, 1], np.full(len(v), -.5)], 1); loc, r, _ = s.b.rays[0].ray.intersects_location(Q, np.tile([0, 0, 1.], (len(v), 1)), multiple_hits=False); z = np.full(len(v), loc[:, 2].mean() if len(loc) else -.1); z[r] = loc[:, 2]; return np.stack([v[:, 0], v[:, 1], z + v[:, 2] - up], 1)
