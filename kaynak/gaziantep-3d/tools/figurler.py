"""Heykeli, insanları ve hayvanları yontup oyuna yazar: python3 tools/figurler.py [heykel|insan|hayvan] [ad...]"""
import sys, json, base64, zlib, multiprocessing as mp
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from yontu import Clay, rot, normals, outward
OUT = Path(__file__).resolve().parent.parent / 'client/public/figur'; OUT.mkdir(parents=True, exist_ok=True)
SKIN, TOP, LOW, HAIR, SHOE, WHITE = range(6)

def pack(raw): c = zlib.compressobj(9, zlib.DEFLATED, -15, 9); return base64.b64encode(c.compress(raw) + c.flush()).decode()
def bake(clay, h, tris, smooth=0, bump=None, agg=8):
    """İnce ızgarada yontar, sadeleştirir; normaller ince yüzeyden alınır ki az üçgende bile yuvarlak görünsün."""
    v, t = clay.mesh(h, None, bump); t = outward(v, t); n = normals(v, t)
    if smooth:
        for _ in range(smooth): a = np.zeros_like(n); [np.add.at(a, t[:, i], n[t].sum(1)) for i in range(3)]; n = a / np.maximum(np.linalg.norm(a, axis=1), 1e-9)[:, None]
    tree = cKDTree(v); res = []
    import fast_simplification as fs
    for k in tris:
        if len(t) > k: a, b = fs.simplify((v + np.random.RandomState(1).normal(0, h * .02, v.shape)).astype('float32'), t.astype('int32'), target_count=int(k), agg=agg)
        else: a, b = v, t
        b = outward(a, b); res.append((a, b, n[tree.query(a)[1]]))
    return res
def write(name, parts):
    """parts: (köşe, üçgen, normal, etiket[n,3]) listesi -> tek ağ. Konum 0,1 mm'ye yuvarlanır, normaller bayt."""
    v = np.concatenate([p[0] for p in parts]); n = np.concatenate([p[2] for p in parts]); lab = np.concatenate([p[3] for p in parts]); o = np.cumsum([0] + [len(p[0]) for p in parts]); t = np.concatenate([p[1] + o[i] for i, p in enumerate(parts)])
    lo, hi = v.min(0), v.max(0); s = float((hi - lo).max()) / 65535; q = np.round((v - lo) / s).astype('uint16'); raw = q.T.astype('uint16').tobytes() + np.round(n.T * 127).astype('int8').tobytes() + np.round(lab.T).clip(0, 255).astype('uint8').tobytes() + t.astype('uint16').T.tobytes()
    assert len(v) < 65536; return name, dict(n=len(v), t=len(t), lo=[round(float(x), 5) for x in lo], s=s, d=pack(raw))

# ---------------------------------------------------------------- baş
def head(c, o, s=1.0, f=False, k=1.0):
    """Yüz: kafatası, elmacık, kaş kemeri, burun, dudak, çene. o: başın ortası."""
    o = np.array(o, float); P = lambda x, y, z: o + np.array([x, y, z]) * s; e = lambda x, y, z, a, b, d, k_, op=1, R=None: c.ell(P(x, y, z), np.array([a, b, d]) * s, k_ * s, op, R); w = .94 if f else 1
    e(0, .035, .012, .074 * w, .09, .094, .0); e(0, -.028, -.02, .061 * w, .083, .072, .03); [e(q * .03, -.045, -.05, .026, .034, .03, .03) for q in (-1, 1)]; e(0, -.05, -.068, .024, .026, .02, .025); e(0, .05, -.03, .06 * w, .055, .06, .03)
    for q in (-1, 1):
        c.cone(P(q * .05 * w, -.045, .0), P(q * .016, -.098, -.062), (.021 if f else .026) * s, .016 * s, .03 * s); e(q * .042 * w, -.018, -.056, .021, .017, .022, .02); e(q * .078 * w, -.004, .012, .008, .03, .017, .006, 1, rot(0, q * -.35, 0))
    e(0, -.103, -.069, .02 if f else .025, .016, .017, .018); c.cone(P(-.034, .027, -.082), P(.034, .027, -.082), (.0085 if f else .011) * s, None, .014 * s)
    for q in (-1, 1): e(q * .0305, .006, -.099 if f else -.097, .019, .0105, .0145, .014 if f else .012, -1); e(q * .0305, .0055, -.0765, .0135, .0125, .013, .003); c.cone(P(q * .019, .0135, -.0865), P(q * .043, .0125, -.080), .0032 * s, None, .004 * s); c.cone(P(q * .019, -.0025, -.086), P(q * .042, -.002, -.080), .0025 * s, None, .004 * s)
    c.cone(P(0, .02, -.088), P(0, -.025, -.1045 if f else -.111), (.006 if f else .0075) * s, (.0085 if f else .012) * s, .012 * s); [e(q * .0115, -.029, -.099, .0078, .007, .0095, .006) for q in (-1, 1)]; [e(q * .006, -.0375, -.105, .0035, .003, .005, .002, -1) for q in (-1, 1)]
    e(0, -.0575, -.0875, .0215, .0058 if f else .0045, .0095, .005); e(0, -.0685, -.086, .0175, .007 if f else .0055, .0095, .005); c.cone(P(-.021, -.0628, -.094), P(.021, -.0628, -.094), .0016 * s, None, .002 * s, -1); return c

# ---------------------------------------------------------------- at
def horse(c, raised=True, mane=True, tail=True):
    e = c.ell; e((0, 1.25, .02), (.3, .335, .74), 0); e((0, 1.21, -.5), (.275, .35, .34), .1); e((0, 1.36, .55), (.285, .28, .37), .12); e((0, 1.07, -.74), (.19, .2, .13), .1)
    c.cone((0, 1.52, -.42), (0, 1.44, .15), .11, .13, .12); [e((q * .12, 1.36, .62), (.17, .23, .28), .08) for q in (-1, 1)]; [e((q * .1, 1.05, -.8), (.1, .15, .075), .05) for q in (-1, 1)]
    c.chain([(0, 1.56, -.45), (0, 1.86, -.72), (0, 2.06, -.93), (0, 2.12, -1.03)], [.15, .105, .085, .08], .1); c.chain([(0, 1.22, -.72), (0, 1.56, -.97), (0, 1.84, -1.07)], [.2, .135, .1], .12); c.cone((0, 1.42, -.62), (0, 1.86, -.92), .2, .115, .1)
    c.chain([(0, 2.07, -1.05), (0, 2.02, -1.19), (0, 1.78, -1.36), (0, 1.63, -1.45)], [.1, .1, .07, .064], .05); [e((q * .05, 1.9, -1.14), (.045, .12, .105), .04) for q in (-1, 1)]; e((0, 1.6, -1.45), (.055, .06, .062), .03)
    for q in (-1, 1):
        c.cone((q * .055, 2.13, -1.05), (q * .068, 2.29, -1.075), .03, .006, .02); e((q * .057, 2.2, -1.1), (.013, .05, .018), .01, -1); e((q * .092, 1.985, -1.235), (.016, .022, .026), .008); e((q * .1, 2.015, -1.23), (.012, .012, .035), .012); e((q * .045, 1.655, -1.505), (.013, .02, .016), .01, -1); c.cone((q * .055, 1.6, -1.42), (q * .05, 1.575, -1.5), .006, None, .008, -1)
        # arka bacak
        x = q * .165; hz = (.05 if q > 0 else -.1); c.chain([(x, 1.27, .6), (q * .19, .98, .42 + hz * .5), (x, .6, .8 + hz), (x, .235, .76 + hz), (x, .1, .68 + hz)], [.19, .135, .062, .047, .05], .05); e((x, .62, .835 + hz), (.045, .075, .05), .03); e((x, .23, .775 + hz), (.05, .05, .055), .02); c.cone((x, .07, .67 + hz), (x, .012, .655 + hz), .058, .068, .012); e((q * .2, 1.12, .55), (.13, .24, .19), .06)
        # ön bacak
        x = q * .16; e((q * .19, 1.24, -.5), (.12, .3, .19), .08)
        if raised and q > 0: c.chain([(x, 1.08, -.5), (x, .9, -.93), (x, .56, -.84), (x, .47, -.74)], [.125, .066, .046, .046], .04); e((x, .9, -.95), (.056, .07, .055), .03); e((x, .55, -.83), (.048, .05, .05), .02); c.cone((x, .45, -.72), (x, .405, -.665), .055, .066, .01)
        else: c.chain([(x, 1.05, -.44), (x, .6, -.52), (x, .22, -.53), (x, .1, -.6)], [.125, .062, .044, .047], .04); e((x, .61, -.535), (.055, .075, .055), .03); e((x, .215, -.525), (.047, .05, .053), .02); c.cone((x, .07, -.615), (x, .012, -.63), .056, .067, .012)
    c.box((0, -.1, 0), (2, .105, 2), .0, .0, -1)
    if mane:
        R = np.random.RandomState(4)
        for i in range(30): t = i / 29; y, z = 1.7 + .52 * t, -.4 - .62 * t; L = .36 - .12 * abs(t - .5); a = (.0, y, z); m = (.15 - .05 * t, y - L * .42, z - .02 + R.uniform(-.02, .02)); b = (.19 - .07 * t, y - L * R.uniform(.85, 1.15), z + .0 + R.uniform(-.03, .03)); c.chain([a, m, b], [.036, .034, .009], .008)
        for i in range(5): c.chain([(0, 2.15, -1.05), (-.03 + i * .015, 2.1, -1.17), (-.035 + i * .018, 1.98 - (i % 2) * .03, -1.24)], [.022, .02, .007], .008)
    if tail:
        R = np.random.RandomState(9); c.cone((0, 1.47, .84), (0, 1.43, 1.0), .06, .065, .05)
        for i in range(16): a = i / 16 * 6.283; r = .045; w = R.uniform(-.05, .05); c.chain([(np.cos(a) * r, 1.42, 1.0 + np.sin(a) * r), (np.cos(a) * r * 1.8, 1.14, 1.2 + np.sin(a) * r * 1.6), (np.cos(a) * r * 2 + w, .8, 1.25 + np.sin(a) * r * 1.8), (np.cos(a) * r * .9 + w * 1.5, .5 + R.uniform(0, .1), 1.19 + np.sin(a) * r)], [.04, .044, .036, .007], .012)
    return c
def statue():
    """Atlı Atatürk anıtı. Atlı olduğu biliniyor; atın adımı, giysi ayrıntıları ve kaide tahmindir."""
    c = horse(Clay())
    # eyer örtüsü ve eyer: gövdenin üstünde ince kabuk
    c.box((0, 1.42, .1), (.5, .3, .36), .03, .016, 2); c.box((0, 1.05, -.12), (.5, .9, .045), .01, .013, 2); c.box((0, 1.4, -.55), (.5, .06, .4), .02, .01, 2); c.ell((0, 1.6, .06), (.21, .06, .28), .03); c.ell((0, 1.67, .32), (.18, .075, .06), .04); c.ell((0, 1.66, -.2), (.09, .08, .06), .03)
    for q in (-1, 1):   # dizgin ve başlık
        c.chain([(q * .092, 2.06, -1.09), (q * .105, 1.93, -1.16), (q * .066, 1.64, -1.44)], [.011] * 3, .003); c.cone((q * .1, 1.92, -1.19), (0, 1.86, -1.37), .01, None, .003); c.ell((q * .07, 1.62, -1.44), (.01, .026, .026), .003); c.chain([(q * .07, 1.62, -1.43), (q * .15, 1.68, -.98), (q * .13, 1.77, -.6), (q * .06 - .06, 1.86, -.33)], [.0085] * 4, .003)
    e = c.ell
    # gövde
    e((0, 1.72, .07), (.175, .13, .165), .05); c.chain([(0, 1.76, .06), (0, 1.98, .045), (0, 2.12, .03)], [.135, .14, .15], .05); e((0, 2.08, .02), (.195, .17, .13), .05); e((0, 2.2, .035), (.2, .06, .09), .05); e((0, 1.66, .16), (.21, .13, .15), .04)
    c.rings([(1.6, .235, .215, .08), (1.7, .2, .185, .07), (1.8, .165, .145, .055)], .02)   # ceketin eteği
    c.box((0, 1.815, .05), (.4, .022, .4), .005, .012, 2); c.box((0, 1.815, -.105), (.03, .024, .012), .004, .003)   # kemer, toka
    c.box((.02, 2.0, .0), (.02, .3, .4), .004, .008, 2, rot(0, 0, .62)); [c.ell((0, 1.88 + i * .075, -.118 + i * .006), (.0095, .0095, .007), .002) for i in range(4)]
    for q in (-1, 1): c.box((q * .095, 2.07, -.11), (.038, .04, .01), .006, .004, 1, rot(.1, q * .25, 0)); c.box((q * .095, 2.115, -.115), (.041, .011, .01), .004, .003, 1, rot(.1, q * .25, 0)); c.box((q * .165, 2.245, .035), (.05, .01, .03), .006, .008, 1, rot(0, 0, q * -.3)); c.cone((q * .052, 2.27, -.05), (q * .015, 2.215, -.095), .018, .012, .006)
    c.cone((0, 2.22, .04), (0, 2.34, .02), .062, .056, .03); c.rings([(2.255, .068, .068, .025), (2.31, .06, .06, .018)], .008)
    # kollar
    c.chain([(-.215, 2.19, .035), (-.3, 1.95, .1), (-.09, 1.85, -.2)], [.072, .058, .042], .03); c.chain([(.215, 2.19, .035), (.325, 1.94, .1), (.29, 1.7, -.1)], [.072, .058, .042], .03)
    for x, y, z, d in ((-.065, 1.85, -.235, -1), (.285, 1.665, -.14, 1)): e((x, y, z), (.032, .04, .045), .01); [c.cone((x - .024 + i * .016, y + .01, z - .035), (x - .024 + i * .016, y - .028, z - .045), .0105, .009, .004) for i in range(4)]
    c.rings([(1.62, .001, .001, 0), (1.63, .001, .001, 0)])
    # bacaklar: binici pantolonu, çizme, üzengi
    for q in (-1, 1):
        c.chain([(q * .12, 1.7, .05), (q * .335, 1.47, -.25)], [.115, .078], .05); e((q * .27, 1.55, -.08), (.09, .1, .17), .05, 1, rot(0, q * -.5, 0)); c.chain([(q * .335, 1.46, -.26), (q * .375, 1.2, -.13), (q * .385, .99, -.13)], [.075, .066, .05], .02); c.rings([(1.395, .001, .001, 0), (1.4, .001, .001, 0)])
        c.cone((q * .345, 1.405, -.245), (q * .348, 1.385, -.235), .078, None, .006); c.chain([(q * .385, .96, -.12), (q * .4, .915, -.2), (q * .41, .91, -.32)], [.045, .042, .034], .02); c.box((q * .386, .915, -.1), (.035, .03, .032), .01, .01)
        for a, b in (((-.055, .875, -.27), (.055, .875, -.27)), ((-.055, .875, -.27), (-.045, .98, -.25)), ((.055, .875, -.27), (.045, .98, -.25)), ((-.045, .98, -.25), (0, 1.03, -.24)), ((.045, .98, -.25), (0, 1.03, -.24))): c.cone(np.array(a) + (q * .405, 0, 0), np.array(b) + (q * .405, 0, 0), .009, None, .002)
        c.chain([(q * .405, 1.03, -.24), (q * .3, 1.35, -.1)], [.009, .009], .002)
    # baş ve kalpak ayrı ve daha ince yontulur
    b = Clay(); b.cone((0, 2.24, .035), (0, 2.36, .02), .06, .056, .03); head(b, (0, 2.455, .0), 1.08); b.rings([(2.515, .092, .112, .012), (2.545, .096, .116, .013), (2.615, .088, .108, .014), (2.64, .076, .094, .014)], .006); b.ell((0, 2.63, .014), (.078, .02, .096), .012); return c, b

# ---------------------------------------------------------------- insan
def bones(v, base, joint=None): b = np.zeros((len(v), 3)); b[:, 0] = base; return b
def fold(a, *f):
    return lambda P: a * np.sin(P[:, 1] * f[0] + 2.2 * np.sin(P[:, 0] * f[1] + P[:, 2] * 9)) * np.sin(P[:, 0] * f[2] + P[:, 2] * f[2] * .8 + P[:, 1] * 11)
def strand(a=.0016, n=46, cy=1.66): return lambda P: a * np.sin(np.arctan2(P[:, 0], P[:, 2]) * n + 3 * np.sin(P[:, 1] * 18))
def person(kind):
    W = kind in ('kadin', 'etekli', 'kisa', 'ortulu', 'salli'); scarf = kind in ('ortulu', 'salli'); L = []; H0 = (0, 1.632, 0); add = lambda c, slot, bone, near, far, h=.006, bump=None, shade=1.0, sm=0: L.append((c, slot, bone, near, far, h, bump, shade, sm))
    # baş, boyun, el
    c = head(Clay(), H0, 1.0, W); c.cone((0, 1.545, .012), (0, 1.43, .02), .047 if W else .056, .056 if W else .068, .03); add(c, SKIN, 0, 1300, 150, .003, sm=1)
    for q in (-1, 1): e = Clay().ell((q * .0305, 1.6375, -.0785), (.0128, .0105, .0125)); add(e, WHITE, 0, 26, 0, .002, shade=.95); e = Clay().ell((q * .0302, 1.6372, -.0868), (.0056, .0062, .0052)); add(e, SHOE, 0, 18, 0, .0014, shade=.7); e = Clay().cone((q * .016, 1.6595, -.0935), (q * .032, 1.6645, -.091), .0032, .0036, .003).cone((q * .032, 1.6645, -.091), (q * .046, 1.658, -.08), .0036, .002, .003); add(e, HAIR if not scarf else SHOE, 0, 34, 0, .0016, shade=.8)
    if W: e = Clay().ell((0, 1.5742, -.0905), (.0205, .0048, .0085)).ell((0, 1.5638, -.089), (.0165, .0062, .0095), .002); add(e, SKIN, 0, 80, 0, .0013, shade=.66)
    sh = .158 if W else .182
    for i, q in enumerate((-1, 1)):
        x = q * (sh + .012); c = Clay().ell((x, .82, -.018), (.0155, .045, .032)); [c.chain([(x + q * -.002, .79, -.042 + j * .0165), (x - q * .003, .745 + (j in (0, 3)) * .012, -.044 + j * .016), (x - q * .012, .71 + (j in (0, 3)) * .014, -.042 + j * .0155)], [.0088, .008, .0062], .004) for j in range(4)]; c.chain([(x - q * .004, .835, -.045), (x - q * .014, .795, -.066)], [.0115, .008], .008); c.cone((x, .85, -.014), (x, .93, -.008), .024, .029, .015); add(c, SKIN, 6 + i * 2, 190, 24, .0036, sm=1)
        # ayakkabı
        x = q * .092; c = Clay().ell((x, .062, .02), (.04, .05, .055)).ell((x + q * .004, .045, -.085), (.043, .036, .095), .03).box((x + q * .003, .012, -.04), (.043, .012, .135), .01, .01); c.box((0, -.05, 0), (1, .05, 1), 0, 0, -1); add(c, SHOE, 2 + i * 2, 130, 26, .005, shade=2.6 if kind in ('genc', 'sakalli', 'salli') else 1.0)
    # bacaklar
    skirt = kind in ('etekli',); coat = kind == 'ortulu'
    for i, q in enumerate((-1, 1)):
        x = q * .09; wide = .012 if kind in ('adam', 'kasketli') else .004 if kind in ('genc', 'sakalli', 'salli') else 0
        if skirt: c = Clay().chain([(x, .84, 0), (x, .47, 0), (x, .1, .012)], [.075, .05, .034], .02); c.ell((x, .33, .022), (.047, .12, .052), .03); add(c, SKIN, 1 + i * 2, 200, 40, .006, shade=.93); continue
        c = Clay().chain([(q * .082, .86, .004), (x, .47, -.006), (x, .1, .012)], [.093, .061 + wide * .6, .046 + wide], .03); c.ell((x, .34, .016), (.054 + wide, .15, .057 + wide), .05); c.ell((q * .085, .72, -.002), (.082, .19, .086), .06); add(c, LOW, 1 + i * 2, 330, 56, .006, fold(.0026, 62, 23, 17))
    if not coat and not skirt:
        c = Clay().rings([(.76, .158, .1, 0), (.86, .17 if W else .162, .118, .004), (.945, .15 if W else .155, .108, .002), (.965, .146 if W else .153, .106, .002)], power=2.2); [c.ell((q * .075, .86, .055), (.078, .085, .07), .04) for q in (-1, 1)]; add(c, LOW, 0, 210, 40, .006, fold(.002, 50, 23, 17)); c = Clay().rings([(.935, .154 if W else .16, .113, .002), (.965, .152 if W else .158, .112, .002)], power=2.2); add(c, SHOE, 0, 60, 0, .005, shade=1.4)
    # gövde
    def trunk(c, y0, puff=0.0):
        if W: c.rings([(y0, .172 + puff, .122 + puff, .004), (.95, .166 + puff, .12 + puff, .004), (1.09, .128 + puff, .094 + puff, 0), (1.2, .143 + puff, .104 + puff, 0), (1.31, .15 + puff, .1 + puff, .004), (1.4, .115 + puff, .078, .01), (1.455, .058, .056, .015)], power=2.15); [c.ell((q * .062, 1.245, -.072 - puff * .5), (.06, .058, .052), .05) for q in (-1, 1)]
        else: c.rings([(y0, .16 + puff, .11 + puff, .002), (.95, .16 + puff, .112 + puff, .002), (1.08, .153 + puff, .106 + puff, 0), (1.22, .172 + puff, .118 + puff, 0), (1.33, .176 + puff, .11 + puff, .004), (1.41, .13 + puff, .084, .01), (1.465, .066, .063, .015)], power=2.25); [c.ell((q * .075, 1.28, -.068), (.075, .065, .05), .05) for q in (-1, 1)]; c.ell((0, 1.3, .06), (.13, .12, .055), .05)
        [c.ell((q * (sh - .02), 1.372, .004), (.056 + puff, .058 + puff, .058 + puff), .06) for q in (-1, 1)]; [c.cone((q * .045, 1.475, .02), (q * (sh - .035), 1.408, .008), .036 + puff * .5, .04 + puff * .5, .04) for q in (-1, 1)]; return c
    f1 = fold(.0036, 47, 19, 21)
    if coat:
        c = Clay().rings([(.27, .235, .19, .02), (.5, .215, .165, .012), (.8, .19, .142, .006), (.98, .172, .13, .004), (1.12, .152, .115, 0), (1.25, .16, .12, 0), (1.34, .162, .112, .004), (1.42, .115, .08, .012), (1.46, .06, .06, .015)], power=2.1); [c.ell((q * .06, 1.24, -.085), (.062, .06, .05), .05) for q in (-1, 1)]; [c.ell((q * .142, 1.375, .004), (.062, .062, .064), .06) for q in (-1, 1)]; c.box((.012, .8, -.16), (.004, .62, .2), .002, .006, -1)
        pl = lambda P: np.clip((.95 - P[:, 1]) / .6, 0, 1) * .011 * np.sin(np.arctan2(P[:, 0], P[:, 2]) * 11 + P[:, 1] * 3) + f1(P) * .6; add(c, TOP, 0, 700, 110, .007, pl); [add(Clay().ell((-.01, 1.2 - i * .13, -.135 - max(0, i - 1) * .006), (.009, .009, .008)), SHOE, 0, 14, 0, .003, shade=2) for i in range(4)]
    elif skirt:
        c = Clay().rings([(.5, .245, .2, .01), (.7, .212, .165, .006), (.88, .18, .133, .004), (1.0, .145, .107, .002), (1.07, .13, .097, 0)], power=2.05); pl = lambda P: np.clip((1.0 - P[:, 1]) / .5, 0, 1) * .015 * np.sin(np.arctan2(P[:, 0], P[:, 2]) * 13 + 1.5 * np.sin(P[:, 1] * 4)); add(c, LOW, 0, 520, 80, .007, pl); add(trunk(Clay(), 1.0), TOP, 0, 460, 70, .006, f1); add(Clay().rings([(1.045, .14, .106, .001), (1.08, .138, .104, 0)], power=2.1), SHOE, 0, 60, 0, .005, shade=1.6)
    elif kind == 'salli': c = trunk(Clay(), .95, .008); c.rings([(.6, .205, .155, .008), (.8, .19, .14, .005), (.96, .172, .127, .004)], .02, power=2.1); pl = lambda P: np.clip((.95 - P[:, 1]) / .4, 0, 1) * .009 * np.sin(np.arctan2(P[:, 0], P[:, 2]) * 9) + f1(P); add(c, TOP, 0, 640, 100, .007, pl)
    else:
        y0 = .83 if kind in ('adam', 'kisa') else .88 if kind in ('kadin', 'genc', 'sakalli') else .93; puff = {'adam': .012, 'sakalli': .013, 'kisa': .013, 'kasketli': .01, 'genc': .006}.get(kind, .002); c = trunk(Clay(), y0, puff)
        if kind in ('adam', 'kisa', 'kasketli'):   # önü açık ceket, içte gömlek
            c.field(lambda P: np.maximum(np.abs(P[..., 0]) - np.clip((P[..., 1] - 1.1) * .2, .003, .062), P[..., 2] + .035), (-.075, .8, -.3), (.075, 1.52, -.02), .006, -1)
            c.field(lambda P: np.maximum.reduce([np.abs(np.abs(P[..., 0]) - np.clip((P[..., 1] - 1.1) * .2 + .021, .0, .085)) - .0185, 1.17 - P[..., 1], P[..., 2] + .02]), (-.12, 1.15, -.3), (.12, 1.5, -.02), .0065, 2)
            add(trunk(Clay(), 1.0, -.013).box((0, 1.2, .3), (.4, .5, .27), 0, 0, -1), WHITE if kind != 'kasketli' else LOW, 0, 200, 0, .006, shade=.93 if kind != 'kasketli' else 1.5)
        if kind == 'sakalli': c.ell((0, 1.44, .07), (.1, .055, .055), .03); c.box((0, .98, -.12), (.09, .06, .012), .01, .012); [add(Clay().cone((q * .028, 1.44, -.075), (q * .032, 1.29, -.128), .0038), WHITE, 0, 30, 0, .003) for q in (-1, 1)]
        add(c, TOP, 0, 640, 90, .006, f1)
        if kind in ('gomlekli',): add(Clay().cone((-.05, 1.455, -.03), (0, 1.425, -.075), .014, .01, .004).cone((.05, 1.455, -.03), (0, 1.425, -.075), .014, .01, .004), TOP, 0, 60, 0, .003, shade=1.12); [add(Clay().ell((0, 1.36 - i * .085, -.117 + i * .002), (.0055, .0055, .004)), WHITE, 0, 10, 0, .002) for i in range(5)]
    # kollar
    long = kind not in ('genc', 'etekli')
    for i, q in enumerate((-1, 1)):
        x = q * (sh - .004); t = {'adam': .008, 'sakalli': .009, 'kisa': .007, 'ortulu': .01, 'salli': .008}.get(kind, .003); r = (.045 if W else .053) + t
        c = Clay().chain([(x, 1.378, .004), (q * (sh + .012), 1.12, .012), (q * (sh + .012), .9, -.01)], [r, r * .83, r * .66 + (.004 if long else -.004)], .02)
        if not long: skin = Clay().chain([(x, 1.33, .004), (q * (sh + .012), 1.12, .012), (q * (sh + .012), .9, -.01)], [r - .009, r * .83 - .006, .028], .02); add(skin, SKIN, 5 + i * 2, 170, 34, .005); c = Clay().chain([(x, 1.378, .004), (q * (sh + .009), 1.2, .008)], [r, r * .95], .02); add(c, TOP, 5 + i * 2, 130, 20, .005, fold(.002, 60, 30, 20))
        else: add(c, TOP, 5 + i * 2, 280, 50, .005, fold(.0035, 70, 27, 24))
    # saç, örtü, şapka
    S = lambda c, r=1.0: c.ell((0, 1.671, .012), np.array([.084, .102, .108]) * r)
    if scarf:
        c = Clay().ell((0, 1.655, .008), (.092, .117, .116)).ell((0, 1.6, .045), (.082, .09, .09), .03).cone((0, 1.545, .012), (0, 1.45, .02), .072, .1, .03).ell((0, 1.415, -.02), (.135 if kind == 'ortulu' else .12, .062, .112), .04).ell((.02, 1.35, -.09), (.075, .075, .026), .03); c.ell((0, 1.618, -.118), (.0535, .078, .07), .012, -1); sw = lambda P: .0032 * np.sin(P[:, 1] * 95 + 5 * np.abs(P[:, 0]) * 9 + 2 * np.sin(P[:, 2] * 25)) * np.clip((1.62 - P[:, 1]) * 9, .12, 1); add(c, HAIR, 0, 560, 90, .005, sw)
    elif kind == 'kadin': c = S(Clay(), 1.045); c.ell((0, 1.53, .062), (.088, .15, .046), .03); [c.chain([(q * .06, 1.72, -.045), (q * .08, 1.62, -.03), (q * .083, 1.47, .012)], [.022, .021, .013], .02) for q in (-1, 1)]; c.ell((0, 1.6, -.118), (.056, .092, .075), .012, -1); add(c, HAIR, 0, 520, 80, .0045, strand())
    elif kind == 'etekli': c = S(Clay(), 1.02); c.ell((0, 1.74, .105), (.042, .04, .04), .012); c.ell((0, 1.592, -.105), (.072, .098, .098), .012, -1); add(c, HAIR, 0, 420, 70, .0045, strand(.0013, 38))
    elif kind == 'kisa': c = S(Clay(), 1.03); c.ell((0, 1.62, .035), (.093, .085, .085), .03); c.ell((0, 1.592, -.115), (.06, .096, .076), .012, -1); c.box((0, 1.5, 0), (.2, .05, .2), .004, .01, -1); add(c, HAIR, 0, 420, 70, .0045, strand(.0015, 42))
    else:
        c = S(Clay(), .985 if kind != 'genc' else 1.03); c.ell((0, 1.588, -.082), (.095, .108, .112), .012, -1); c.box((0, 1.49, 0), (.2, .075, .2), .004, .02, -1); add(c, HAIR, 0, 380, 60, .0042, strand(.0013, 60))
        if kind in ('kasketli', 'gomlekli'): add(Clay().cone((-.026, 1.5785, -.099), (0, 1.5865, -.107), .0045, .0065, .004).cone((.026, 1.5785, -.099), (0, 1.5865, -.107), .0045, .0065, .004), HAIR, 0, 70, 0, .0018, shade=1.1)
        if kind == 'sakalli': c = Clay().ell((0, 1.557, -.052), (.063, .052, .058)); c.ell((0, 1.612, -.02), (.0645, .045, .1), .012, -1); c.ell((0, 1.569, -.103), (.021, .0125, .02), .005, -1); add(c, HAIR, 0, 200, 34, .0032, lambda P: .0011 * np.sin(P[:, 0] * 420) * np.sin(P[:, 1] * 260))
        if kind == 'kasketli': c = Clay().ell((0, 1.728, -.002), (.102, .042, .124)).rings([(1.682, .086, .108, .008), (1.73, .094, .116, .006)], .012).ell((0, 1.692, -.118), (.066, .009, .046), .008); add(c, LOW, 0, 200, 40, .004, shade=.85)
    # taşınanlar
    if kind == 'genc': c = Clay().box((0, 1.2, .165), (.125, .18, .06), .045).box((0, 1.12, .225), (.09, .08, .03), .025, .015); [c.chain([(q * .095, 1.42, .075), (q * .105, 1.4, -.06), (q * .11, 1.22, -.115), (q * .13, 1.05, .05)], [.0135] * 4, .006) for q in (-1, 1)]; add(c, SHOE, 0, 420, 70, .006, shade=2.4)
    if kind in ('kadin', 'salli'): c = Clay().box((-.225, .97, .01), (.04, .085, .12), .022); c.chain([(-.222, 1.05, -.08), (-.17, 1.3, -.05), (-.1, 1.435, .01), (-.17, 1.3, .07), (-.222, 1.05, .1)], [.0075] * 5, .003); add(c, SHOE, 0, 190, 34, .005, shade=1.9 if kind == 'kadin' else 3.0)
    near, far = [], []
    for c, slot, bone, a, b, h, bump, shade, sm in L:
        r = bake(c, h, [a] + ([b] if b else []), sm, bump, 6 if a > 1000 else 8)
        for m, o in zip(r, (near, far)): lab = np.zeros((len(m[0]), 3)); lab[:, 0] = bone; lab[:, 1] = slot; lab[:, 2] = round(shade * 80); o.append((*m, lab))
    return near, far
# ---------------------------------------------------------------- hayvan
def quad(c, H, L, R, leg, neck, r0, r1, skull, snout, rs, paw=1.3, hock=.12, bow=.0, deep=1.12):
    """Dört ayaklı: H omuz yüksekliği, L gövde boyu, R gövde yarıçapı, neck başın omuza göre yeri (y, z)."""
    e = c.ell; y = H - R * .95; e((0, y, 0), (R * .88, R, L * .5), 0); e((0, y - R * .05, -L * .3), (R * .9, R * deep, L * .24), .1 * H); e((0, y + R * .08, L * .32), (R * .86, R * .95, L * .22), .1 * H); n = (0, H + neck[0], -L * .45 + neck[1]); c.cone((0, y + R * .3, -L * .38), n, r0, r1, .12 * H); e(n, (skull * .86, skull * .9, skull * 1.05), .05 * H); s = (0, n[1] - snout * .32, n[2] - snout); c.cone((0, n[1] - skull * .15, n[2] - skull * .4), s, skull * .62, rs, .04 * H)
    for q in (-1, 1):
        x = q * R * .58; b = L * .36; c.chain([(x, y, b), (x * 1.08, H * .48, b - hock * .35 * H), (x, H * .24, b + hock * H), (x, leg * 1.0, b + hock * .55 * H)], [R * .58, leg * 1.75, leg * 1.02, leg * .92], .06 * H); f = -L * .33; c.chain([(x, y, f), (x, H * .45, f + .02 * H), (x, H * .22, f - bow * H), (x, leg * 1.0, f)], [R * .5, leg * 1.45, leg * 1.02, leg * .92], .06 * H)
        for z in (b + hock * .55 * H, f): e((x, leg * .55, z - leg * .55), (leg * paw, leg * .62, leg * 1.75 * paw / 1.3), .02 * H)
    c.box((0, -.5, 0), (3, .5, 5), 0, 0, -1); return n, s, y
def eyes(n, s, skull, r, up=.25): z = n[2] - skull * .72; return [Clay().ell((q * skull * .55, n[1] + skull * up, z), (r, r, r)) for q in (-1, 1)]
def animal(k):
    P = []; add = lambda c, slot, near, far, h, bump=None: P.append((c, slot, near, far, h, bump)); fur = lambda a, f: (lambda q: a * np.sin(q[:, 0] * f + 3 * np.sin(q[:, 1] * f * .4)) * np.sin(q[:, 2] * f * .7 + q[:, 1] * f)); c = Clay()
    if k in ('zebra', 'at'): horse(c, False, False, False); add(c, 0, 2600, 420, .016); m = Clay().chain([(0, 1.62, -.4), (0, 1.92, -.7), (0, 2.13, -.94), (0, 2.2, -1.06)], [.03, .045, .05, .03], .03) if k == 'zebra' else Clay().chain([(.05, 1.62, -.4), (.1, 1.84, -.72), (.07, 2.05, -.95), (.02, 2.14, -1.12)], [.05, .085, .07, .04], .05); add(m.cone((0, 1.44, .9), (0, .75, 1.12), .045, .07, .03), 1, 300, 50, .012, fur(.005, 90)); [add(Clay().cone((x, .06, z), (x, .02, z - .01), .06, .068), 1, 40, 10, .012) for x, z in ((-.165, .58), (.165, .73), (-.16, -.62), (.16, -.62))]; add(Clay().ell((0, 1.6, -1.47), (.06, .055, .055)), 1, 60, 16, .008); piv = (1.05, .5)
    elif k in ('aslan', 'kaplan', 'kurt', 'kopek', 'kedi', 'ayi', 'disiaslan'):
        G = dict(aslan=(1.08, 1.5, .3, .075, (.16, -.42), .2, .15, .17, .2, .085), disiaslan=(1.0, 1.4, .26, .066, (.1, -.42), .16, .12, .145, .18, .07), kaplan=(1.0, 1.55, .28, .07, (.12, -.42), .17, .13, .155, .17, .08), kurt=(.78, .95, .17, .036, (.2, -.26), .12, .085, .1, .19, .036), kopek=(.58, .74, .135, .03, (.2, -.18), .09, .068, .08, .14, .032), kedi=(.27, .34, .062, .0135, (.055, -.07), .04, .032, .043, .033, .017), ayi=(1.12, 1.5, .4, .105, (.06, -.42), .27, .18, .19, .26, .075))[k]; H = G[0]; n, s, y = quad(c, *G, deep=1.05); sk = G[7]
        for q in (-1, 1): c.cone((q * sk * .55, n[1] + sk * .62, n[2] + sk * .15), (q * sk * .66, n[1] + sk * (1.55 if k in ('kurt', 'kopek', 'kedi') else 1.0), n[2] + sk * .1), sk * .3, sk * (.06 if k in ('kurt', 'kopek', 'kedi') else .24), .012 * H)
        L = G[1]; tail = dict(ayi=[(0, y + .2, L * .5), (0, y + .12, L * .56)], kurt=[(0, y + .08, L * .47), (0, y - .1, L * .62), (0, y - .34, L * .66)], kopek=[(0, y + .07, L * .47), (.03, y + .2, L * .62), (.07, y + .3, L * .58)], kedi=[(0, y + .03, L * .47), (0, y + .06, L * .75), (.02, y + .2, L * .9), (.03, y + .27, L * .82)]).get(k, [(0, y + .1, L * .5), (0, y - .15, L * .64), (.03, y - .45, L * .68), (.06, y - .52, L * .8)]); r = dict(ayi=.07, kurt=.055, kopek=.035, kedi=.0125).get(k, .032); c.chain(tail, [r] * len(tail), .02 * H); add(c, 0, 2300 if k != 'kedi' else 1100, 380 if k != 'kedi' else 160, H / 70, fur(.004 * H, 60 / H) if k in ('ayi', 'kurt', 'kopek') else None)
        add(Clay().ell((0, s[1] + G[9] * .45, s[2] - G[9] * .72), (G[9] * .5, G[9] * .36, G[9] * .36)), 1, 50, 10, H / 160); [add(o, 1, 40, 8, H / 200) for o in eyes(n, s, sk, sk * .11)]
        if k == 'aslan': m = Clay().ell((0, n[1] - .02, n[2] + .13), (.29, .33, .2)).ell((0, n[1] - .24, n[2] + .22), (.27, .3, .27), .08); m.ell((0, n[1], n[2] - .2), (.15, .17, .22), .03, -1); add(m, 1, 800, 130, .014, lambda q: .02 * np.sin(np.arctan2(q[:, 0], q[:, 1] - n[1]) * 19 + 3 * np.sin(q[:, 2] * 22)) + .008 * np.sin(q[:, 1] * 70)); add(Clay().ell(tail[-1], (.05, .05, .075)), 1, 60, 14, .01)
        piv = (H * .62, H * .3)
    elif k == 'fil':
        e = c.ell; e((0, 1.75, .1), (.78, .85, 1.25)); e((0, 1.85, -.75), (.62, .75, .6), .2); e((0, 1.7, .9), (.68, .75, .55), .2); e((0, 2.25, -1.45), (.42, .5, .45), .25); e((0, 2.5, -1.45), (.33, .28, .33), .12); c.chain([(0, 2.1, -1.75), (0, 1.6, -2.05), (0, 1.0, -2.08), (0, .45, -1.95), (0, .3, -2.1)], [.23, .17, .125, .085, .065], .1); [c.chain([(q * .42, 1.5, z), (q * .42, .75, z + .03), (q * .42, .12, z)], [.34, .21, .215], .12) for q in (-1, 1) for z in (-.8, .95)]; [c.ell((q * .55, 2.12, -1.12), (.05, .62, .46), .05, 1, rot(0, q * .5, q * .12)) for q in (-1, 1)]; c.chain([(0, 2.1, 1.38), (0, 1.5, 1.52), (0, 1.0, 1.5)], [.06, .035, .03], .06); c.box((0, -.5, 0), (3, .5, 5), 0, 0, -1); add(c, 0, 3200, 520, .036, lambda q: .006 * np.sin(q[:, 1] * 55 + 3 * np.sin(q[:, 2] * 9))); [add(Clay().chain([(q * .2, 1.85, -1.8), (q * .27, 1.55, -2.1), (q * .24, 1.5, -2.42)], [.055, .045, .015], .03), 2, 90, 20, .014) for q in (-1, 1)]; [add(Clay().ell((q * .37, 2.35, -1.72), (.04, .035, .035)), 1, 30, 6, .008) for q in (-1, 1)]; piv = (1.5, .75)
    elif k == 'zurafa':
        e = c.ell; e((0, 2.45, .1), (.42, .5, .85)); e((0, 2.65, -.5), (.4, .58, .42), .15); e((0, 2.3, .65), (.38, .42, .4), .15); c.chain([(0, 2.8, -.55), (0, 3.9, -1.05), (0, 4.75, -1.35)], [.33, .17, .13], .15); e((0, 4.85, -1.4), (.13, .14, .17), .08); c.cone((0, 4.83, -1.45), (0, 4.65, -1.88), .11, .07, .05); [c.cone((q * .06, 4.95, -1.36), (q * .075, 5.13, -1.33), .028, .034, .02) for q in (-1, 1)]; [c.ell((q * .19, 4.88, -1.3), (.1, .045, .025), .02, 1, rot(0, 0, q * .3)) for q in (-1, 1)]
        for q in (-1, 1): c.chain([(q * .22, 2.3, -.55), (q * .22, 1.25, -.55), (q * .22, .12, -.55)], [.22, .095, .065], .12); c.chain([(q * .22, 2.1, .72), (q * .23, 1.3, .7), (q * .22, 1.1, .86), (q * .22, .12, .78)], [.24, .11, .08, .063], .12); [c.cone((q * .22, .1, z), (q * .22, .03, z - .02), .075, .09, .03) for z in (-.55, .77)]
        c.box((0, -.5, 0), (3, .5, 5), 0, 0, -1); add(c, 0, 2800, 460, .03); add(Clay().chain([(0, 2.6, .98), (0, 1.9, 1.12), (0, 1.6, 1.1)], [.03, .025, .05], .02), 1, 60, 14, .014); add(Clay().chain([(0, 3.1, -.42), (0, 4.0, -.88), (0, 4.85, -1.2)], [.05, .05, .05], .02), 1, 120, 24, .02); [add(Clay().ell((q * .125, 4.86, -1.5), (.025, .03, .03)), 1, 26, 6, .007) for q in (-1, 1)]; piv = (1.95, 1.2)
    elif k == 'deve':
        e = c.ell; e((0, 1.45, 0), (.4, .45, .85)); e((0, 1.95, .1), (.24, .32, .36), .22); e((0, 1.4, -.55), (.34, .42, .34), .12); c.chain([(0, 1.45, -.75), (0, 1.35, -1.15), (0, 1.75, -1.5), (0, 2.12, -1.55)], [.24, .16, .12, .1], .1); e((0, 2.18, -1.6), (.11, .12, .16), .05); c.cone((0, 2.16, -1.65), (0, 2.05, -1.98), .095, .065, .04); [c.cone((q * .08, 2.26, -1.5), (q * .1, 2.36, -1.47), .03, .015, .02) for q in (-1, 1)]
        for q in (-1, 1): c.chain([(q * .22, 1.35, -.55), (q * .22, .72, -.52), (q * .22, .1, -.55)], [.19, .085, .055], .1); c.chain([(q * .22, 1.35, .62), (q * .23, .85, .5), (q * .22, .6, .68), (q * .22, .1, .6)], [.22, .11, .07, .055], .1); [c.ell((q * .22, .04, z - .04), (.095, .05, .12), .03) for z in (-.55, .6)]
        c.chain([(0, 1.6, .82), (0, 1.1, .95)], [.04, .05], .04); c.box((0, -.5, 0), (3, .5, 5), 0, 0, -1); add(c, 0, 2400, 400, .024, fur(.008, 34)); [add(Clay().ell((q * .095, 2.2, -1.68), (.02, .022, .025)), 1, 26, 6, .006) for q in (-1, 1)]; piv = (1.15, .68)
    elif k == 'ceylan': H = .8; n, s, y = quad(c, H, .95, .165, .022, (.34, -.18), .085, .055, .065, .13, .03, paw=1.05, hock=.11); [c.ell((q * .075, n[1] + .06, n[2] + .03), (.05, .022, .012), .01, 1, rot(0, 0, q * .5)) for q in (-1, 1)]; add(c, 0, 1500, 260, .011); [add(Clay().chain([(q * .025, n[1] + .05, n[2]), (q * .05, n[1] + .17, n[2] + .05), (q * .035, n[1] + .29, n[2] + .03)], [.013, .01, .004], .01), 1, 70, 14, .005) for q in (-1, 1)]; [add(o, 1, 26, 6, .004) for o in eyes(n, s, .065, .012)]; add(Clay().cone((0, y + .06, .46), (0, y - .06, .5), .025, .02), 1, 40, 10, .006); piv = (.5, .24)
    elif k == 'devekusu':
        e = c.ell; e((0, 1.35, .05), (.32, .33, .5)); e((0, 1.42, .45), (.2, .24, .26), .1); add(c, 1, 900, 150, .018, fur(.014, 42)); b = Clay().chain([(0, 1.4, -.38), (0, 1.55, -.6), (0, 2.0, -.62), (0, 2.35, -.66)], [.12, .07, .045, .042], .05); b.ell((0, 2.4, -.7), (.055, .055, .08), .03).cone((0, 2.39, -.76), (0, 2.37, -.87), .035, .016, .015); [b.chain([(q * .13, 1.15, .05), (q * .13, .72, -.08), (q * .13, .5, .06), (q * .13, .06, 0)], [.13, .055, .036, .03], .04) for q in (-1, 1)]; [b.ell((q * .13, .025, -.07), (.045, .03, .12), .02) for q in (-1, 1)]; add(b, 0, 900, 150, .013); [add(Clay().ell((q * .05, 2.415, -.73), (.015, .015, .015)), 1, 26, 0, .004) for q in (-1, 1)]; [add(Clay().ell((q * .3, 1.35, .18), (.05, .2, .3)), 2, 90, 20, .014) for q in (-1, 1)]; piv = (1.05, .5)
    near, far = [], []
    for c, slot, a, b, h, bump in P:
        for m, o in zip(bake(c, h, [a] + ([b] if b else []), 0, bump), (near, far)):
            v = m[0]; lab = np.zeros((len(v), 3)); low = v[:, 1] < piv[0]; two = k == 'devekusu'; lab[:, 0] = np.where(low & ((np.abs(v[:, 0]) > .012) if not two else True), 1 + (v[:, 0] > 0) + (0 if two else 2 * (v[:, 2] > 0)), 0); lab[:, 1] = slot; lab[:, 2] = 80; body = (slot == 1) & (two or np.median(v[:, 1]) > piv[0]) if slot == 1 else False
            if slot == 1 and np.median(v[:, 1]) > piv[0] * .9: lab[:, 0] = 0
            o.append((*m, lab))
    return near, far, piv
ANIMALS = ['aslan', 'disiaslan', 'kaplan', 'ayi', 'kurt', 'fil', 'zurafa', 'zebra', 'at', 'deve', 'ceylan', 'devekusu', 'kopek', 'kedi']
def do_animal(k): n, f, piv = animal(k); a, b = write(k, n)[1], write(k, f)[1]; print(k, a['t'], b['t'], (len(a['d']) + len(b['d'])) // 1024, 'KB', flush=True); return k, dict(near=a, far=b, piv=piv)
PEOPLE = ['adam', 'gomlekli', 'kasketli', 'genc', 'sakalli', 'kadin', 'etekli', 'kisa', 'ortulu', 'salli']
def do_person(k): n, f = person(k); a, b = write(k, n)[1], write(k, f)[1]; print(k, a['t'], b['t'], len(a['d']) // 1024, 'KB', flush=True); return k, dict(near=a, far=b)
def do_statue(_=0):
    c, b = statue(); r = bake(c, .0075, [44000, 5000], 1, agg=5); q = bake(b, .0032, [15000, 700], 1, agg=4); res = {}
    for m, n, k in zip(r, q, ('near', 'far')): res[k] = write(k, [(*x, np.zeros((len(x[0]), 3))) for x in (m, n)])[1]; print('heykel', k, res[k]['t'], len(res[k]['d']) // 1024, 'KB', flush=True)
    return res
if __name__ == '__main__':
    what = sys.argv[1] if len(sys.argv) > 1 else ''; names = sys.argv[2:]
    if what in ('', 'heykel'): (OUT / 'heykel.json').write_text(json.dumps(do_statue()))
    if what in ('', 'hayvan'):
        f = OUT / 'hayvan.json'; old = json.loads(f.read_text()) if f.exists() and names else {}
        with mp.Pool(3) as p: old.update(p.map(do_animal, names or ANIMALS, chunksize=1)); f.write_text(json.dumps(old))
    if what == 'insan-eski':
        f = OUT / 'insan.json'; old = json.loads(f.read_text()) if f.exists() and names else {}
        with mp.Pool(3) as p: old.update(p.map(do_person, names or PEOPLE, chunksize=1)); f.write_text(json.dumps(old))
