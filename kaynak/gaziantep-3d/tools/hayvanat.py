"""Hayvanat bahçesi yerleşimi: python3 tools/hayvanat.py. Bahçenin sınırı haritadan; bölmelerin yeri ve biçimi tahmin, yalnız yollara ve binalara değmeyecek yerler seçilir."""
import json, math, pickle
from pathlib import Path
import shapely
from shapely.geometry import Point, Polygon
from shapely.ops import unary_union
ROOT = Path(__file__).resolve().parent.parent
B = Polygon([[-8120, 3017], [-8020, 3066], [-7866, 3068], [-7390, 2964], [-7255, 2895], [-7231, 2693], [-7254, 2582], [-7320, 2561], [-7414, 2592], [-7485, 2567], [-7519, 2471], [-7600, 2434], [-7739, 2447], [-7762, 2495], [-7796, 2511], [-7827, 2379], [-7901, 2363], [-8028, 2460], [-8015, 2580], [-8043, 2699], [-8162, 2972]]).buffer(0)
if B.geom_type != 'Polygon': B = max(B.geoms, key=lambda g: g.area)
# tür: [adet, yarıçap]; türler belediyenin ve basının saydıklarından; fil ve su aygırı ntv.com.tr Safari Park haberinden, tavus kuşu "kuşlar" için temsilî
A = [('aslan', 7, 15), ('fil', 4, 18), ('zurafa', 5, 17), ('kaplan', 5, 14), ('zebra', 8, 16), ('ayi', 5, 14), ('gergedan', 4, 16), ('deve', 6, 15), ('kurt', 7, 14), ('suaygiri', 5, 14), ('devekusu', 7, 14), ('timsah', 6, 13), ('ceylan', 11, 16), ('geyik', 9, 15), ('tavus', 8, 11), ('keci', 9, 12), ('at', 7, 15), ('aslan', 6, 14), ('zebra', 7, 15), ('kaplan', 4, 13), ('ceylan', 9, 15), ('deve', 5, 14), ('kurt', 6, 13), ('geyik', 8, 14), ('keci', 8, 11), ('devekusu', 6, 13)]
# elle çizilen iki yapı için yer: kuş kafesi ve akvaryum
E = [('kus', 0, 19), ('akvaryum', 0, 19)]
roads, blds, H = [], [], {}
import numpy as np
for f in (ROOT / 'data/sehir/karo').glob('*/cikti.pkl'):
    i, j = map(int, f.parent.name.split('_')); x0, z0 = -13750 + i * 2500, -13750 + j * 2500
    if x0 > -7200 or x0 + 2500 < -8170 or z0 > 3070 or z0 + 2500 < 2360: continue
    o = pickle.load(open(f, 'rb')); roads += [r for r in o['roads'] if r['g'].intersects(B)]; blds += [b['g'] for b in o['blds'] if b['g'].intersects(B)]
    for a in range(251):
        for b in range(251): H[(x0 + b * 10, z0 + a * 10)] = o['H'][a][b] / 20
bad = unary_union([r['g'].buffer(r['w'] / 2 + 2.5) for r in roads] + [b.buffer(4) for b in blds] + [Point(-7955, 2870).buffer(30)]); free = B.buffer(-6).difference(bad); foot = unary_union([r['g'] for r in roads]); ent = Point(-8130, 2999); pens = []
def slope(x, z, r):
    q = [H.get((round((x + math.cos(t) * r) / 10) * 10, round((z + math.sin(t) * r) / 10) * 10), 0) for t in np.arange(0, 6.3, .7)]; return max(q) - min(q)
out = []
for name, n, r in E + A:
    best = None
    for x in range(-8150, -7240, 5):
        for z in range(2370, 3060, 5):
            c = Point(x, z)
            if not free.contains(c) or not free.contains(c.buffer(r)): continue
            s = (c.distance(ent) if n else abs(c.distance(ent) - 130)) + max(0, c.distance(foot) - r - 4) * 9 + slope(x, z, r) * 22
            if best is None or s < best[0]: best = (s, x, z)
    if not best: print('yer yok', name); continue
    _, x, z = best; p = Point(x, z); q = shapely.ops.nearest_points(foot, p)[0]; (pens if n else out).append([name, x, z, r, n, round(math.atan2(q.y - z, q.x - x), 2)]); free = free.difference(p.buffer(r + 4)); print(name, x, z, 'girişe', round(p.distance(ent)), 'yola', round(p.distance(foot) - r), 'eğim', round(slope(x, z, r), 1))
(ROOT / 'client/src/world/hayvanat.json').write_text(json.dumps(dict(sinir=[round(v) for c in list(B.exterior.coords)[:-1] for v in c], giris=[-8130, 2999], bolme=pens, yapi=out)))
