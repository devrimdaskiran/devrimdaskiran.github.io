"""Ham veriden oyun dünyasının bir karosunu üretir: python3 tools/uret.py sehir 0,0  (hepsi için tools/sehir.py)
Yerel eksenler: x doğu, z güney, metre. Parça 250 m, arazi ızgarası 10 m. Ayrıntı: docs/VERI.md"""
import sys, re, json, math, time, hashlib, pickle, zlib, base64
from pathlib import Path
from collections import Counter, defaultdict
import numpy as np, shapely, pyarrow.parquet as pq
from shapely import STRtree
from shapely.geometry import Polygon, Point, LineString, box
from shapely.ops import unary_union, substring, linemerge
from scipy import ndimage as nd
from pyproj import Transformer
from PIL import Image, ImageDraw
from rasterio import features, Affine

ROOT = Path(__file__).resolve().parent.parent
R = json.loads((ROOT / f'tools/regions/{sys.argv[1]}.json').read_text())
TI, TJ = map(int, sys.argv[2].split(',')); RAW = ROOT / 'data' / R['id'] / 'karo' / f'{TI}_{TJ}'; T = R['tile']
FWD = Transformer.from_crs(4326, 32637, always_xy=True); INV = Transformer.from_crs(32637, 4326, always_xy=True)
E0, N0 = FWD.transform(*R['origin']); K = R['chunks']; K = dict(minX=K['minX'] + TI * T, minZ=K['minZ'] + TJ * T); K['maxX'], K['maxZ'] = K['minX'] + T, K['minZ'] + T; CH, CELL = 250, 10
X0, Z0, X1, Z1 = K['minX'] * CH, K['minZ'] * CH, K['maxX'] * CH, K['maxZ'] * CH
AREA, WIDE, FAR = box(X0, Z0, X1, Z1), box(X0 - 60, Z0 - 60, X1 + 60, Z1 + 60), box(X0 - 160, Z0 - 160, X1 + 160, Z1 + 160)
T0 = time.time(); log = lambda *a: print(f'[{time.time()-T0:5.1f}]', *a, flush=True)
ASPHALT, PAVING, WALK, URBAN, GRASS, PLAZA, BALLAST, WATER, PAINT, KERB, ROCK, STEEL, SOIL = range(13)
KERB_H = .14

def loc(c): e, n = FWD.transform(c[:, 0], c[:, 1]); return np.column_stack([e - E0, N0 - n])
def geo(b): return shapely.transform(shapely.from_wkb(b), loc)
def table(n): f = RAW / f'{n}.parquet'; return pq.read_table(f).to_pylist() if f.exists() else []
def rnd(*k): return int(hashlib.md5(repr(k).encode()).hexdigest()[:8], 16) / 2**32
def polys(g):
    if g is None or g.is_empty: return []
    return [p for p in shapely.get_parts(g) if p.geom_type == 'Polygon' and p.area > .02] if g.geom_type != 'Polygon' else [g]
def name(r): return (r.get('names') or {}).get('primary')

# --- arazi -----------------------------------------------------------------
class Raster:
    def __init__(s, a, t): s.a, s.i = a, ~Affine(*t)
    def at(s, x, z, crs=None, order=1):
        e, n = np.asarray(x) + E0, N0 - np.asarray(z)
        if crs == 4326: e, n = INV.transform(e, n)
        c, r = s.i * (e, n); return nd.map_coordinates(s.a, [np.asarray(r) - .5, np.asarray(c) - .5], order=order, mode='nearest')
_d = np.load(RAW / 'dem.npz'); dem = _d['a'].astype(float)
ground = nd.gaussian_filter(nd.percentile_filter(dem, 30, size=3), 1.1)   # çatıların payını azaltır, tepeleri korur
DEM = Raster(ground, _d['t'])
nx, nz = (X1 - X0) // CELL + 1, (Z1 - Z0) // CELL + 1
gx, gz = np.meshgrid(X0 + np.arange(nx) * CELL, Z0 + np.arange(nz) * CELL)
H = DEM.at(gx, gz, 4326, 3)
def height(x, z):
    fx = np.clip((np.asarray(x, float) - X0) / CELL, 0, nx - 1.0001); fz = np.clip((np.asarray(z, float) - Z0) / CELL, 0, nz - 1.0001)
    i, j = fx.astype(int), fz.astype(int); u, v = fx - i, fz - j
    a, b, c, d = H[j, i], H[j, i + 1], H[j + 1, i], H[j + 1, i + 1]
    return np.where(u + v <= 1, a + (b - a) * u + (c - a) * v, d + (c - d) * (1 - u) + (b - d) * (1 - v))

# --- binalar ---------------------------------------------------------------
blds = []; castle = None
for r in table('building'):
    g = shapely.make_valid(geo(r['geometry'])); g = max(polys(g), key=lambda p: p.area, default=None)
    if g is None: continue
    if name(r) == R['castle']['ring']: castle = g.convex_hull.simplify(.4); continue
    if r['is_underground'] or not FAR.contains(g.centroid) or g.area < 7: continue
    s = r['sources'][0]; rid = (s.get('record_id') or '').split('@')[0]
    blds.append(dict(g=Polygon(g.exterior).simplify(.25), src=s['dataset'], rid=rid.lstrip('wrn'), osm=s['dataset'] == 'OpenStreetMap', cls=r['class'], sub=r['subtype'], name=name(r), fl=r['num_floors'], id=r['id']))
OZEL = [(Point(x, z), n) for n, x, z in R.get('ozel', [])]   # elle kurulan büyük yapılar
for b in blds:
    for p, n in OZEL:
        if b['g'].contains(p): b['ozel'] = True; b['name'] = n
log('bina', len(blds))
blds.sort(key=lambda b: (not b['osm'], b['name'] is None, -b['g'].area)); tree = STRtree([b['g'] for b in blds]); dead = set(); ov = 0
for i, b in enumerate(blds):
    if i in dead: continue
    for j in tree.query(b['g'], 'intersects'):
        if j <= i or j in dead: continue
        c = blds[j]; a = shapely.intersection(b['g'], c['g']).area
        if a < .05: continue
        ov += 1
        if a > .5 * c['g'].area: dead.add(j); continue
        q = max(polys(c['g'].difference(b['g'].buffer(.02, join_style='mitre'))), key=lambda p: p.area, default=None)
        if q is None or q.area < 7: dead.add(j)
        else: c['g'] = Polygon(q.exterior)
if castle: dead |= {i for i, b in enumerate(blds) if castle.buffer(4).intersects(b['g']) and i not in dead}
blds = [b for i, b in enumerate(blds) if i not in dead]; log('çakışma', ov, 'elenen', len(dead), 'kalan', len(blds))

# --- yollar ----------------------------------------------------------------
W = dict(trunk=(14, 9), primary=(12, 8), secondary=(10, 7.5), tertiary=(8.5, 6.5), residential=(6.5, 5), unclassified=(6, 5), unknown=(4.5, 4.5), living_street=(5, 5), service=(4, 4), track=(3, 3), pedestrian=(6, 6), footway=(2.4, 2.4), steps=(3, 3), path=(2, 2), cycleway=(2, 2))
SW = dict(trunk=2.5, primary=3, secondary=2.6, tertiary=2.2, residential=1.5, unclassified=1.4, unknown=1, living_street=1, service=0)
btree = STRtree([b['g'] for b in blds]); roads, rails, skipped = [], [], Counter()
def cuts(r):
    """Tünel ve köprü aralıkları (0..1)."""
    t, b = [], []
    for f in r['road_flags'] or []:
        for k, o in (('is_tunnel', t), ('is_bridge', b)):
            if k in f['values']: o.append(f['between'] or [0, 1])
    for f in r['rail_flags'] or []:
        if 'is_tunnel' in f['values']: t.append(f['between'] or [0, 1])
    for f in r['level_rules'] or []:
        if f['value'] < 0: t.append(f['between'] or [0, 1])
    return t, b
for r in table('segment'):
    g = geo(r['geometry'])
    if not g.intersects(WIDE) or r['subtype'] not in ('road', 'rail'): continue
    t, br = cuts(r); parts = [g]
    if t:
        ends = sorted({0, 1, *[v for q in t for v in q]}); parts = [substring(g, a, b, normalized=True) for a, b in zip(ends, ends[1:]) if not any(q[0] - 1e-6 <= (a + b) / 2 <= q[1] + 1e-6 for q in t)]; skipped['tünel'] += 1
    if br and r['class'] in ('footway', 'steps'): skipped['yaya üst geçidi'] += 1; continue
    if br: skipped['zeminde çizilen köprü'] += 1
    for pi, p in enumerate(parts):
        if not p.intersects(WIDE): continue
        for q in shapely.get_parts(p):
            if q.geom_type != 'LineString' or q.length < 1: continue
            if r['subtype'] == 'rail': rails.append(dict(g=q, tram=r['class'] == 'tram')); continue
            one = any((a.get('when') or {}).get('heading') == 'backward' and a['access_type'] == 'denied' for a in r['access_restrictions'] or [])
            roads.append(dict(g=q, cls=r['class'] or 'unknown', name=name(r), one=one, id=f"{r['id']}:{pi}", gap=r['gap'], den=r['yogun'], pk=set(), conn=[g.interpolate(c['at'], normalized=True).coords[0] for c in r['connectors'] or []]))
for r in roads:
    w = W.get(r['cls'], (4, 4))[1 if r['one'] else 0]; sw = SW.get(r['cls'], 0) if r['den'] > .035 else 0; g = r['g']
    if r['cls'] in SW:
        gap = r['gap']    # iki yandaki binaların arası, sehir.py ölçer: üst sınır
        if gap < w + 2 * sw:
            w = max(2.6, min(w, gap * .74)); sw = min(sw, (gap - w) / 2 + .3)
            if sw < .55: sw = 0
    if r['name'] in R.get('carsi', []) and r['cls'] == 'pedestrian': w = 15   # taşıt giremeyen çarşı: taş kaplama dükkânlara kadar
    r['w'], r['sw'] = float(w), float(sw)
    r['car'] = r['cls'] in SW or r['cls'] == 'track'
    r['stone'] = not r['car'] or (r['w'] < 4.4 and r['cls'] in ('residential', 'unknown', 'living_street'))
log('yol', len(roads), 'ray', len(rails), dict(skipped), 'taş kaplı', sum(r['stone'] for r in roads))

buf = lambda rs, f: unary_union([r['g'].buffer(f(r), quad_segs=4) for r in rs]) if rs else Polygon()
car = buf([r for r in roads if not r['stone']], lambda r: r['w'] / 2)
stone = buf([r for r in roads if r['stone']], lambda r: r['w'] / 2).difference(car)
car, stone = car.simplify(.06), stone.simplify(.08); stone = stone.difference(car); low0 = unary_union([car, stone])
ball = buf([r for r in rails if not r['tram']], lambda r: 2.3).difference(low0)
walk = buf([r for r in roads if r['sw'] > 0], lambda r: r['w'] / 2 + r['sw'])
# tramvay yatağı taş kaplı, yol ile aynı kotta; peronlar kaldırım gibi yüksek
iz = buf([r for r in rails if r['tram']], lambda r: 1.25); ray = buf(rails, lambda r: 1.3)
peron = unary_union([g for r in table('infrastructure') if r['class'] == 'platform' and (g := shapely.make_valid(geo(r['geometry']))).area > 20 and g.distance(iz) < 9 and g.intersects(WIDE)] or [Polygon()]).difference(ray) if rails else Polygon()
if not iz.is_empty: iz = iz.buffer(.9).buffer(-.35); stone = unary_union([stone, iz.difference(car)]).difference(peron).simplify(.05); car = car.difference(peron); low0 = unary_union([car, stone]); ball = ball.difference(low0); walk = unary_union([walk, peron])
low = unary_union([low0, ball]); walk = walk.simplify(.08).difference(low); log('yol yüzeyi km2', round(low0.area / 1e6, 3))

# yola taşan binalar kırpılır
shapely.prepare(low0); cutn = gone = 0; keep = []
for b in blds:
    if low0.intersects(b['g']):
        a = b['g'].intersection(low0).area
        if a > .3 * b['g'].area and not b['name']: gone += 1; continue   # yarım bina kalmasın
        if a > .3:
            q = max(polys(b['g'].difference(low0)), key=lambda p: p.area, default=None)
            if q is None or q.area < 7: gone += 1; continue
            b['g'] = Polygon(q.simplify(.2).exterior); cutn += 1
    keep.append(b)
blds = keep; log('yola taşan', cutn, 'silinen', gone); btree = STRtree([b['g'] for b in blds]); allb = unary_union([b['g'] for b in blds])

lu = [(r, shapely.make_valid(geo(r['geometry']))) for r in table('land_use')]
pick = lambda *c: unary_union([g for r, g in lu if r['class'] in c and g.geom_type.endswith('Polygon')] or [Polygon()]).intersection(WIDE)
S2 = np.load(RAW / 's2.npz'); b2, b4, b8 = (S2[k].astype(float) for k in ('B02', 'B04', 'B08')); ndvi = (b8 - b4) / (b8 + b4 + 1); red = (b4 - b2) / (b4 + b2 + 1)
NDVI, RED = Raster(ndvi, S2['t']), Raster(red, S2['t'])
gm = np.meshgrid(np.arange(X0 - 50, X1 + 50, 2.5) + 1.25, np.arange(Z0 - 50, Z1 + 50, 2.5) + 1.25); vm = (NDVI.at(*gm) > .36).astype('uint8')
veg = unary_union([shapely.geometry.shape(s) for s, v in features.shapes(vm, vm == 1, transform=Affine(2.5, 0, X0 - 50, 0, 2.5, Z0 - 50)) if v]).buffer(4, quad_segs=2).buffer(-4, quad_segs=2).simplify(2)
wat = unary_union([g for r in table('water') for g in polys(shapely.make_valid(geo(r['geometry']))) if r['class'] != 'swimming_pool']).intersection(WIDE).difference(low.buffer(.5))
plaza = unary_union([pick('plaza', 'pedestrian'), *[b['g'].minimum_rotated_rectangle.buffer(26, join_style='mitre') for b in blds if b.get('ozel')]]).intersection(WIDE).difference(unary_union([low, walk, wat]))
used = unary_union([low, walk, wat, plaza]); green = unary_union([pick('park', 'grass', 'garden', 'cemetery', 'pitch', 'playground', 'zoo', 'golf_course'), veg]).difference(used)
mound = Polygon()
if castle:
    # höyük: düzlük sur çizgisinin içinde, yamaç en yakın yola ya da binaya kadar iner
    rim = castle.buffer(3); shapely.prepare(rim); obs = unary_union([low, allb.buffer(1)]); pts = shapely.points(gx.ravel(), gz.ravel()); d = shapely.distance(pts, rim); near = d < 75; o = np.full(d.shape, 1e3); o[near] = shapely.distance(pts[near], obs)
    base = float(np.median(H.ravel()[(d > 45) & (d < 90)])); top = base + R['castle']['top']; t = np.clip(d / np.minimum(d + o - 4, R['castle']['foot']).clip(1), 0, 1); t = np.where(d > R['castle']['foot'], 1, t)
    s = 1 - t * t * (3 - 2 * t) * .55 - t * .45; h = H.ravel(); outside = np.minimum(h, base + 3 + (h - base).clip(0) * .25)
    H = np.where(near, np.where(d <= 0, top, outside + (top - outside) * s), h).reshape(H.shape); mound = castle.buffer(R['castle']['foot'] - 14).difference(unary_union([low, walk, allb])); mound = max(polys(mound), key=lambda p: p.area); green = green.difference(mound); plaza = plaza.difference(mound); wat = wat.difference(mound)
    log('kale: taban', round(base, 1), 'tepe', round(top, 1), 'sur alanı', round(castle.area), 'çap', round(2 * math.sqrt(castle.area / math.pi)))
for g in polys(wat):   # su yatağı
    m = shapely.contains_xy(g.buffer(4), gx, gz); H[m] -= .8
YB = R['yb']
LAYERS = [(ASPHALT, car, 0), (PAVING, stone, 0), (BALLAST, ball, 0), (WALK, walk, 1), (WATER, wat, 0), (PLAZA, plaza, 1), (GRASS, green, 1), (ROCK, mound, 1)]
rest = AREA.difference(unary_union([g for _, g, _ in LAYERS]))
cts = shapely.centroid([b['g'] for b in blds]) if blds else []; bt0 = STRtree(cts); gc0 = np.meshgrid(np.arange(X0 - 100, X1 + 100, 20) + 10, np.arange(Z0 - 100, Z1 + 100, 20) + 10)   # kır: 90 m çevresinde üçten az bina olan yer
cnt = np.bincount(bt0.query(shapely.points(gc0[0].ravel(), gc0[1].ravel()), 'dwithin', 90)[0], minlength=gc0[0].size).reshape(gc0[0].shape); rural = unary_union([shapely.geometry.shape(q) for q, v in features.shapes((cnt < 3).astype('uint8'), transform=Affine(20, 0, X0 - 100, 0, 20, Z0 - 100)) if v]).buffer(12, quad_segs=2).buffer(-12, quad_segs=2).simplify(6)
soil = rest.intersection(rural); LAYERS += [(URBAN, rest.difference(rural), 1), (SOIL, soil, 1)]; log('zemin km2', {i: round(g.intersection(AREA).area / 1e6, 3) for i, g, _ in LAYERS})

# --- bina özellikleri ------------------------------------------------------
gba = {}; gc = []; gh = []
for r in table('gba'):
    if r['source'] == 'osm': gba[r['id']] = r['height']
    c = geo(r['geometry']).centroid; gc.append(c); gh.append(r['height'])
gtree = STRtree(gc); shapely.prepare(low); lowline = low.boundary; ltree = STRtree(shapely.get_parts(low)); heights = {}
main = STRtree([r['g'] for r in roads if r['cls'] in ('trunk', 'primary', 'secondary', 'tertiary')]); reds = []
cs = shapely.centroid([b['g'] for b in blds]) if blds else np.array([])
for b, v in zip(blds, RED.at(shapely.get_x(cs), shapely.get_y(cs))): b['red'] = float(v)
cut = R['kiremit']; hosp = unary_union([shapely.make_valid(geo(r['geometry'])) for r in table('land_use') if r['class'] == 'hospital'] or [Polygon()]); shapely.prepare(hosp)
for i, b in enumerate(blds):
    g = shapely.geometry.polygon.orient(b['g'], -1); b['p'] = np.array(g.exterior.coords)[:-1]; c = g.centroid; A = g.area; b['A'] = A; b['c'] = (c.x, c.y)
    h = gba.get(b['rid']) if b['osm'] else None
    if h is None:
        k = gtree.nearest(c); h = gh[k] if gc[k].distance(c) < 3 else None
    b['gba'] = h; est = max(1, min(6, round((.95 + 1.35 * math.log(A)) / 3.1)))
    b['f'], b['s'] = (int(b['fl']), 0) if b['fl'] else (est, 2)
    n, m = np.roll(b['p'], -1, 0), b['p']; dv = n - m; L = np.hypot(*dv.T); nrm = np.column_stack([dv[:, 1], -dv[:, 0]]) / np.maximum(L, 1e-6)[:, None]
    mid = (m + n) / 2; pr = shapely.points(mid + nrm * .7); inside = shapely.contains_xy(g, *(mid + nrm * .05).T)
    if inside.mean() > .5: nrm = -nrm; pr = shapely.points(mid + nrm * .7)
    b['nrm'], b['L'], b['mid'] = nrm, L, mid; e = np.ones(len(L), int); q = btree.query(pr, 'within')
    for a, o in zip(*q):
        if o != i: e[a] = 0
    far = shapely.distance(shapely.points(mid + nrm * 2), low0); e[(e == 1) & (far < 4.5)] = 2; b['e'] = e
    d = main.query_nearest(c, return_distance=True, all_matches=False)[1]; b['main'] = float(d[0]) if len(d) else 999
    k = b['cls'] or ''; dc = math.hypot(*b['c'])
    if b['src'] and (k == 'mosque' or (b['name'] and ('Cami' in b['name']) and 'Cad' not in b['name'])): b['k'] = 'cami'
    elif k in ('school', 'hospital', 'library', 'public', 'office', 'civic', 'train_station'): b['k'] = 'kamu'
    elif k in ('hotel', 'commercial') or (b['name'] and any(w in b['name'] for w in ('AVM', 'Otel', 'Hotel', 'Forum', 'Mall', 'Müzesi'))): b['k'] = 'ticari'
    elif A > 900 and (h or 6) < 9: b['k'] = 'hangar'
    elif dc < 1050 and b['c'][1] > -300 and A < 420 and (h or est * 3) < 8.6: b['k'] = 'tas'      # eski doku
    else: b['k'] = 'ev'
    convex = A / g.convex_hull.area; nm = b['name'] or ''; b['q'] = 0
    if b['k'] != 'cami':
        if A > 250 and (re.search('Hastane', nm) or (A > 700 and hosp.contains(c))): b['k'], b['q'] = 'kamu', 2
        elif re.search('Okul|Lise|Kolej|Anaokul', nm) or k == 'school': b['k'], b['q'] = 'kamu', 3
        elif re.search(r'Valili|Belediye|Em[a-z]*niyet|Adliye|Adalet|Kaymakam|Müdürl|Üniversite|Fakülte|Kütüphane|Rektör|Başkanlı|Vergi|Defterdar|Jandarma|Karakol|İtfaiye|Tapu|Nüfus|Bakanlı', nm) and A > 90: b['k'], b['q'] = 'kamu', 1
    if b.get('ozel'): b['k'] = 'ozel'
    b['roof'] = 1 if b['k'] in ('ev', 'tas', 'kamu') and b['red'] > cut and convex > .93 and 45 < A < 900 else 2 if b['k'] == 'hangar' else 0
log('bina türleri', Counter(b['k'] for b in blds), 'kiremit', sum(b['roof'] == 1 for b in blds), 'gba', sum(b['gba'] is not None for b in blds), 'gerçek kat', sum(b['s'] == 0 for b in blds))

carsi = unary_union([r['g'].buffer(13) for r in roads if r['name'] in R.get('carsi', []) and r['cls'] == 'pedestrian'] or [Polygon()])
# --- işletmeler ------------------------------------------------------------
CAT = [('eat', 'yemek'), ('food', 'yemek'), ('restaurant', 'yemek'), ('cafe', 'yemek'), ('bakery', 'yemek'), ('hotel', 'otel'), ('accommodation', 'otel'), ('health', 'saglik'), ('hospital', 'saglik'), ('pharmacy', 'saglik'), ('bank', 'banka'), ('financ', 'banka'), ('jewel', 'kuyumcu'), ('education', 'okul'), ('school', 'okul'), ('mosque', 'cami'), ('relig', 'cami'), ('museum', 'muze'), ('gas_station', 'akaryakit')]
edges = [(i, k) for i, b in enumerate(blds) for k in range(len(b['L'])) if b['e'][k] == 2 and b['L'][k] > 3]
et = STRtree([LineString([blds[i]['p'][k], np.roll(blds[i]['p'], -1, 0)[k]]) for i, k in edges]); shops = defaultdict(list); plist = []; load = Counter()
for r in sorted(table('place'), key=lambda r: -r['confidence']):
    n = name(r); p = geo(r['geometry'])
    if not n or r['confidence'] < .55 or r['operating_status'] in ('permanently_closed',) or not WIDE.contains(p) or not 2 < len(n) < 60: continue
    tx = r.get('taxonomy') or {}; cat = ' '.join([r.get('basic_category') or '', *(tx.get('hierarchy') or [])]).lower(); kind = next((v for k, v in CAT if k in cat), 'dukkan'); plist.append((n.strip(), kind, round(p.x), round(p.y)))
    if kind in ('cami',) or len(n) > 30: continue
    for j in sorted(et.query(p, 'dwithin', 22), key=lambda j: et.geometries[j].distance(p))[:12]:
        i, k = edges[j]
        if blds[i]['k'] in ('cami', 'ozel') or load[j] >= int(blds[i]['L'][k] // 3.4): continue
        load[j] += 1; shops[(i, k)].append((n.strip(), kind)); break
log('mekân', len(plist), 'tabela', sum(load.values()))

# --- eşyalar ---------------------------------------------------------------
shapely.prepare(low); hard = unary_union([allb.buffer(1.2), low.buffer(.7), wat.buffer(.5)] + ([castle.buffer(16)] if castle else [])); shapely.prepare(hard); props = defaultdict(list)
tx, tz = np.meshgrid(np.arange(X0 + 5, X1, 10), np.arange(Z0 + 5, Z1, 10), indexing='ij'); tv = NDVI.at(tx, tz); shapely.prepare(soil); dry = shapely.contains_xy(soil, tx, tz)
for x, z, v, far in zip(*[q[tv >= .27].tolist() for q in (tx, tz, tv, dry)]):
        if far and rnd(x, z, 'k') > .3: continue
        for n in range(3 if v > .55 else 2 if v > .4 else 1):
            if rnd(x, z, n, 'v') > min(1, .35 + v): continue
            px, pz = x + (rnd(x, z, n) - .5) * 10, z + (rnd(z, x, n) - .5) * 10
            if not hard.contains(Point(px, pz)) and AREA.contains(Point(px, pz)): props['agac'].append((px, pz, 0, rnd(px, pz)))
bigj = [r for r in roads if r['car']]; jt = STRtree([r['g'] for r in bigj])
def along(r, step, side, off):
    g = r['g']; n = int((g.length - 12) // step)
    for i in range(n):
        s = 6 + (i + .5) * step; a, b = g.interpolate(s), g.interpolate(s + .5); dx, dz = b.x - a.x, b.y - a.y; l = math.hypot(dx, dz) or 1; dx, dz = dx / l, dz / l
        yield a.x - dz * off * side, a.y + dx * off * side, dx, dz
occupied = []
for q, r in enumerate(bigj):
    clear = lambda x, z, m: all(bigj[j] is r or bigj[j]['g'].distance(Point(x, z)) > bigj[j]['w'] / 2 + m for j in jt.query(Point(x, z).buffer(16)))
    if r['sw'] >= 1 and r['cls'] != 'service' and (r['cls'] in ('trunk', 'primary', 'secondary') or len(btree.query(r['g'], 'dwithin', 40)) > 1):
        major = r['cls'] in ('trunk', 'primary', 'secondary', 'tertiary')
        for i, (x, z, dx, dz) in enumerate(along(r, 26 if major else 34, 1, r['w'] / 2 + .45)):
            sd = 1 if i % 2 else -1
            if sd < 0: x, z = x + dz * (r['w'] + .9), z - dx * (r['w'] + .9)
            if AREA.contains(Point(x, z)) and clear(x, z, .5) and not len(btree.query(Point(x, z).buffer(.3), 'intersects')): props['lamba'].append((x, z, math.atan2(-dz * sd, dx * sd), 1 if major else 0))
    if r['w'] >= 6 and r['cls'] in ('residential', 'tertiary', 'unclassified') and len(btree.query(r['g'], 'dwithin', 30)) / max(30, r['g'].length) > .03:
        for sd in ((1, -1) if r['w'] >= 8.4 else (1 if rnd(r['id']) > .5 else -1,)):
            for x, z, dx, dz in along(r, 6.2, sd, r['w'] / 2 - 1.02):
                if rnd(x, z, 'p') < .42 and AREA.contains(Point(x, z)) and clear(x, z, 5) and not len(btree.query(Point(x, z).buffer(1.1), 'intersects')): r['pk'].add(sd); props['araba'].append((x, z, math.atan2(-dx, -dz) + (math.pi if sd < 0 else 0), rnd(z, x)))
# kaldırım kenarı babaları, çöp kutuları; parklarda banklar (yerleri üretilir, haritada yok)
def free(x, z, m): return AREA.contains(Point(x, z)) and not len(btree.query(Point(x, z).buffer(m), 'intersects'))
shopt = STRtree([Point(x, z) for _, _, x, z in plist])
for r in bigj:
    if r['sw'] < 1.3 or r['cls'] in ('service', 'trunk'): continue
    busy = len(shopt.query(r['g'], 'dwithin', 14)) / max(20, r['g'].length) > .04
    for sd in (1, -1):
        if busy:
            for x, z, dx, dz in along(r, 2.4, sd, r['w'] / 2 + .3):
                if free(x, z, .3) and all(bigj[j] is r or bigj[j]['g'].distance(Point(x, z)) > bigj[j]['w'] / 2 + 1.2 for j in jt.query(Point(x, z).buffer(12))): props['duba'].append((x, z, 0, 0))
        for x, z, dx, dz in along(r, 47, sd, r['w'] / 2 + .55):
            if free(x, z, .5) and all(bigj[j] is r or bigj[j]['g'].distance(Point(x, z)) > bigj[j]['w'] / 2 + 1 for j in jt.query(Point(x, z).buffer(12))): props['cop'].append((x, z, math.atan2(-dz * sd, dx * sd), rnd(x, z)))
for r in roads:
    if r['cls'] not in ('footway', 'pedestrian', 'path') or r['g'].length < 20: continue
    for x, z, dx, dz in along(r, 19, 1, r['w'] / 2 + .5):
        if green.contains(Point(x, z)) and free(x, z, 1): props['bank'].append((x, z, math.atan2(dz, -dx), 0))
log('eşya', {k: len(v) for k, v in props.items()})

# --- boya ------------------------------------------------------------------
strips = []
def strip(line, w):
    for q in shapely.get_parts(line):
        if q.geom_type == 'LineString' and q.length > .4: strips.append(q.buffer(w / 2, cap_style='flat', join_style='mitre'))
for r in bigj:
    if r['w'] < 6.4 or r['stone'] or (r['den'] <= .035 and r['cls'] in ('residential', 'unclassified')): continue
    oth = [bigj[j]['g'].buffer(bigj[j]['w'] / 2 + 2) for j in jt.query(r['g'], 'intersects') if bigj[j] is not r]; g = r['g'].difference(unary_union(oth)) if oth else r['g']
    lanes = [0] if r['w'] < 11 else [-r['w'] / 4, 0, r['w'] / 4]
    for q in shapely.get_parts(g):
        if q.length < 8: continue
        for o in lanes:
            c = q if o == 0 else q.offset_curve(o); s = 1.5
            for c in shapely.get_parts(c):
                if o == 0 and not r['one'] and r['w'] >= 9.5: strip(c, .14); continue
                s = 1.5
                while s + 3 < c.length: strip(substring(c, s, s + 3), .13); s += 7.5
for r in table('infrastructure'):
    if r['class'] != 'crossing' or not AREA.contains(p := geo(r['geometry']).centroid): continue
    j = jt.nearest(p); q = bigj[j]; s = q['g'].project(p); a, b = q['g'].interpolate(max(0, s - .5)), q['g'].interpolate(s + .5); l = math.hypot(b.x - a.x, b.y - a.y) or 1; dx, dz = (b.x - a.x) / l, (b.y - a.y) / l
    for t in np.arange(-q['w'] / 2 + .5, q['w'] / 2 - .2, 1): x, z = p.x - dz * t, p.y + dx * t; strips.append(LineString([(x - dx * 1.6, z - dz * 1.6), (x + dx * 1.6, z + dz * 1.6)]).buffer(.25, cap_style='flat'))
steel = [g for r in rails for o in (-.72, .72) for g in [r['g'].offset_curve(o).buffer(.05, cap_style='flat')]]
ptree, stree = STRtree(strips), STRtree(steel); log('boya', len(strips))

# --- parçalar --------------------------------------------------------------
Q = 50    # 2 cm
def zig(a): a = a.astype(np.int64); return np.where(a < 0, -2 * a - 1, 2 * a).astype('uint32')
def planes(a): a = np.asarray(a, 'uint32'); assert a.max(initial=0) < 65536; return (a & 255).astype('uint8').tobytes() + (a >> 8).astype('uint8').tobytes()
def delta(a): return zig(np.diff(a, prepend=0))
def pack(raw): c = zlib.compressobj(9, zlib.DEFLATED, -15, 9); return base64.b64encode(c.compress(raw) + c.flush()).decode()
edge0 = shapely.boundary(shapely.orient_polygons(low))
def chunk(ci, cj):
    """Zemin baytları: 1250 tam üçgenin katmanı; sonra katman başına yarım üçgenler (sıra + köşe); sonra bordür çizgileri. Yükseklikler oyunda haritadan okunur."""
    ox, oz = ci * CH, cj * CH; bx = box(ox, oz, ox + CH, oz + CH); cells = np.full(1250, 255, 'uint8'); parts = []
    cx, cz = np.meshgrid(ox + np.arange(25) * CELL, oz + np.arange(25) * CELL); cx, cz = cx.ravel(), cz.ravel()
    A = np.stack([np.stack([cx, cz], -1), np.stack([cx + CELL, cz], -1), np.stack([cx, cz + CELL], -1)], 1); B = np.stack([np.stack([cx + CELL, cz], -1), np.stack([cx + CELL, cz + CELL], -1), np.stack([cx, cz + CELL], -1)], 1)
    tri = shapely.polygons(np.concatenate([np.concatenate([A, B]), np.concatenate([A, B])[:, :1]], 1).astype(float))
    def fill(g, lay, whole=True):
        if g.is_empty: return
        shapely.prepare(g); full = shapely.contains(g, tri) if whole else np.zeros(1250, bool); cells[full] = lay; some = ~full & shapely.intersects(g, tri); pc = [p for p in shapely.get_parts(shapely.intersection(tri[some], g)) if p.geom_type == 'Polygon' and p.area > 5e-4]
        if not pc: return
        ts = shapely.get_parts(shapely.constrained_delaunay_triangles(np.array(pc))); c = shapely.get_coordinates(ts).reshape(-1, 4, 2)[:, :3]; a = (c[:, 1, 0] - c[:, 0, 0]) * (c[:, 2, 1] - c[:, 0, 1]) - (c[:, 2, 0] - c[:, 0, 0]) * (c[:, 1, 1] - c[:, 0, 1]); ok = np.abs(a) > 2e-4; c, a = c[ok], a[ok]
        if not len(c): return
        c = np.where((a > 0)[:, None, None], c[:, ::-1], c); q = np.round((c.reshape(-1, 2) - [ox, oz]) * Q).astype(int).clip(0, CH * Q); u, inv = np.unique(q, axis=0, return_inverse=True); t = inv.reshape(-1, 3); t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
        if not len(t): return
        # köşeler ilk kullanıldıkları sıraya dizilir: sıra farkları küçük kalır, iyi sıkışır
        f = t.ravel(); _, first = np.unique(f, return_index=True); order = f[np.sort(first)]; new = np.zeros(len(u), int); new[order] = np.arange(len(order)); f = new[f]; top = np.maximum.accumulate(np.concatenate([[-1], f[:-1]])) + 1; v = u[order]
        parts.append(np.array([lay, len(t), len(v)], 'uint16').tobytes() + planes(top - f) + planes(delta(v[:, 0])) + planes(delta(v[:, 1])))
    for lay, g, up in LAYERS: q = polys(shapely.intersection(g, bx)); fill(shapely.multipolygons(q) if q else Polygon(), lay)
    for t, lay in ((ptree, PAINT), (stree, STEEL)):
        k = t.query(bx, 'intersects') if len(t.geometries) else []
        if len(k): g = polys(unary_union(t.geometries[k]).intersection(bx).intersection(low if lay == PAINT else AREA)); fill(shapely.multipolygons(g), lay, False) if g else None
    ls = [np.round((shapely.get_coordinates(l) - [ox, oz]) * Q).astype(int) for l in shapely.get_parts(shapely.line_merge(shapely.intersection(edge0, box(ox + .01, oz + .01, ox + CH - .01, oz + CH - .01)), directed=True)) if l.geom_type == 'LineString' and l.length > .05]; kv = np.concatenate(ls) if ls else np.zeros((0, 2), int)
    raw = cells.tobytes() + np.array([len(parts)], 'uint16').tobytes() + b''.join(parts) + np.array([len(ls), len(kv)], 'uint16').tobytes() + planes([len(l) for l in ls]) + planes(delta(kv[:, 0])) + planes(delta(kv[:, 1]))
    bs, gb = [], []
    for bi, b in enumerate(blds):
        if not (ox <= b['c'][0] < ox + CH and oz <= b['c'][1] < oz + CH): continue
        sh = [[int(k), *s] for k in range(len(b['L'])) for s in shops.get((bi, k), [])]; o = dict(p=np.round((b['p'] - [ox, oz]) * 10).astype(int).ravel().tolist(), f=b['f'], s=b['s'], k=b['k'], e=''.join(map(str, b['e'])), y=round(float(height(*b['p'].T).min()), 1), t=round(float(height(*b['p'].T).max()), 1))
        if b['roof']: o['r'] = b['roof']
        if b['main'] < 28 or sh or (not carsi.is_empty and carsi.intersects(b['g'])): o['c'] = 1
        if sh: o['d'] = sh
        if b['name']: o['n'] = b['name']
        if b['q']: o['q'] = b['q']
        if not b['osm']: o['m'] = 1
        bs.append(o); gb.append(round(b['gba'], 1) if b['gba'] is not None else 0)
    ps = {k: [[round(x - ox, 1), round(z - oz, 1), round(yaw, 2), round(s, 2)] for x, z, yaw, s in q if ox <= x < ox + CH and oz <= z < oz + CH] for k, q in props.items()}
    js = json.dumps(dict(b=bs, p={k: v for k, v in ps.items() if v}), ensure_ascii=False, separators=(',', ':')).encode()
    return f'{ci}_{cj}', pack(np.array([len(js)], 'uint32').tobytes() + js + raw), gb

if __name__ == '__main__':
    H = np.round((H - YB) * 20) / 20 + YB; ch = [chunk(i, j) for i in range(K['minX'], K['maxX']) for j in range(K['minZ'], K['maxZ'])]; log('parça', len(ch), 'KB', round(sum(len(c[1]) for c in ch) / 1000))
    pal = ['#d9d4c7', '#a9c08a', '#b9a47e', '#e6dcc4', '#79a9c4', '#cfcabd', '#f1ece0', '#ffffff', '#8d8a86', '#d3c6a4']; q = lambda c: [(x - X0, z - Z0) for x, z in c]
    ras = features.rasterize([(g, i + 1) for i, g in enumerate((green, mound, plaza, wat, walk, stone, car, ball, soil)) if not g.is_empty] or [(box(X0, Z0, X0 + 1, Z0 + 1), 0)], out_shape=(Z1 - Z0, X1 - X0), transform=Affine(1, 0, X0, 0, 1, Z0), dtype='uint8')
    im = Image.fromarray(np.array([[int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in pal], 'uint8')[ras]); dr = ImageDraw.Draw(im)
    for b in blds: dr.polygon(q(b['p']), fill='#a89f90' if b['k'] != 'cami' else '#5f8f86', outline='#948b7c')
    if castle: dr.line(q(castle.exterior.coords), fill='#6b5a3c', width=4)
    im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(RAW / 'harita.png')
    own = AREA.buffer(2); pickle.dump(dict(chunks=ch, H=np.round((H - YB) * 20).astype('int32'), roads=[r for r in roads if r['g'].intersects(own)], blds=[dict(g=b['g'], name=b['name'], k=b['k'], c=b['c'], s=b['s'], gba=b['gba'], osm=b['osm']) for b in blds if X0 <= b['c'][0] < X1 and Z0 <= b['c'][1] < Z1], plist=[p for p in plist if X0 <= p[2] < X1 and Z0 <= p[3] < Z1], castle=castle if castle and AREA.contains(castle.centroid) else None, skipped=dict(skipped), free=shapely.simplify(low0.union(walk).difference(allb.buffer(1.2)), .3) if castle or any(X0 <= sx < X1 and Z0 <= sz < Z1 for sx, sz in [(FWD.transform(s['lon'], s['lat'])[0] - E0, N0 - FWD.transform(s['lon'], s['lat'])[1]) for s in R['spawns'] if 'lon' in s]) else None), open(RAW / 'cikti.pkl', 'wb')); log('tamam')
