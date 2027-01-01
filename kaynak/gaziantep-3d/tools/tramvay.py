"""Tramvay hatları: ray çizgisi Overture/OSM, hat ve durak sırası belediyenin GTFS verisi -> client/public/world/sehir/tramvay.json. python3 tools/tramvay.py <gtfs klasörü>
Çıktı: hat [kod, ad, renk, [[noktalar dm], [[s dm, durak adı], ...]] x yön], ray [tekil ray çizgileri dm], direk [x, z, yön, kol], peron [ad, köşeler dm]."""
import sys, json, csv, heapq, math, pickle
from collections import defaultdict
from pathlib import Path
import numpy as np, shapely
from shapely.geometry import LineString, Point
from shapely.ops import substring
G = Path(sys.argv[1]); sys.argv = ['x', 'sehir']; sys.path.insert(0, str(Path(__file__).parent)); import sehir, pyarrow.parquet as pq
RAW, geo = sehir.RAW, sehir.geo; dm = lambda c: np.round(np.asarray(c) * 10).astype(int).ravel().tolist()
def xz(lat, lon): e, n = sehir.FWD.transform(lon, lat); return e - sehir.E0, sehir.N0 - n
rd = lambda f: csv.DictReader(open(G / f, encoding='utf-8-sig'))
seg = [r for r in pq.read_table(RAW / 'segment.parquet').to_pylist() if r['class'] == 'tram']; L = [geo(r['geometry']) for r in seg]
# düğüm: bağlantı noktaları
E = defaultdict(list); P = {}; pieces = []
for r, g in zip(seg, L):
    at = sorted({0., 1., *[c['at'] for c in r['connectors'] or []]})
    for a, b in zip(at, at[1:]):
        q = substring(g, a, b, normalized=True)
        if q.geom_type == 'LineString' and q.length > .1: pieces.append(q)
key = lambda p: (round(p[0] * 2), round(p[1] * 2)); tree = shapely.STRtree(pieces)
def wrong(q):
    """Sağdan işler: sağında 2-7 m ötede başka ray varsa bu yönde ters raydadır."""
    m, n = q.interpolate(.45, True), q.interpolate(.55, True); l = math.hypot(n.x - m.x, n.y - m.y) or 1; dx, dz = (n.x - m.x) / l, (n.y - m.y) / l; probe = LineString([(m.x - dz * 1.8, m.y + dx * 1.8), (m.x - dz * 7.5, m.y + dx * 7.5)]); left = LineString([(m.x + dz * 1.8, m.y - dx * 1.8), (m.x + dz * 7.5, m.y - dx * 7.5)])
    return len(tree.query(probe, 'intersects')) > 0 and not len(tree.query(left, 'intersects'))
for i, q in enumerate(pieces):
    c = list(q.coords); a, b = key(c[0]), key(c[-1]); P[a], P[b] = c[0], c[-1]; E[a].append((b, q.length * (6 if wrong(q) else 1), i, False)); E[b].append((a, q.length * (6 if wrong(q.reverse()) else 1), i, True))
ends = list(P); EP = np.array([P[k] for k in ends])
def hd(i, rev, end): c = np.array(pieces[i].coords); c = c[::-1] if rev else c; d = c[-1] - c[max(-len(c), -2)] if end else c[1] - c[0]; return math.atan2(d[1], d[0])
def route(src, dst):
    """Durum (ray parçası, yön): keskin dönüş yasak."""
    Q = []; best = {}; prev = {}; n = 0
    for k, c0 in src:
        for b, w, i, r in E[k]: Q.append((c0 + w, n, (i, r), b, None)); n += 1
    heapq.heapify(Q); goal = {k: c for k, c in dst}; fin = None
    while Q:
        d, _, s, k, p = heapq.heappop(Q)
        if s in best: continue
        best[s] = d; prev[s] = p
        if k in goal: fin = s; break
        h = hd(*s, True)
        for b, w, i, r in E[k]:
            if i == s[0] or abs((hd(i, r, False) - h + math.pi) % (2 * math.pi) - math.pi) > .9: continue
            heapq.heappush(Q, (d + w, n, (i, r), b, s)); n += 1
    o = []
    while fin is not None: o.append(fin); fin = prev[fin]
    return o[::-1]
def line(st): c = []; [c.extend((list(pieces[i].coords)[::-1] if r else list(pieces[i].coords))[1 if c else 0:]) for i, r in st]; return LineString(c)
stops = {s['stop_id']: (s['stop_name'].replace('i\u0307', 'i'), *xz(float(s['stop_lat']), float(s['stop_lon']))) for s in rd('stops.txt')}; routes = {r['route_id']: r for r in rd('routes.txt')}; T = {'50010': 'T1', '50020': 'T2', '50030': 'T3'}; trips = {}
n_trip = defaultdict(int)
for t in rd('trips.txt'):
    if t['route_id'] in T: k = (t['route_id'], t['direction_id']); n_trip[k] += 1; trips.setdefault(k, t['trip_id'])
want = set(trips.values()); ST = defaultdict(list)
for s in rd('stop_times.txt'):
    if s['trip_id'] in want: ST[s['trip_id']].append((int(s['stop_sequence']), s['stop_id']))
inf = pq.read_table(RAW / 'infrastructure.parquet').to_pylist(); AL = shapely.union_all(L); TR = {'ı': 'i'}
nm = lambda r: (r['names'] or {}).get('primary') or ''
per = [(nm(r), shapely.make_valid(geo(r['geometry']))) for r in inf if r['class'] == 'platform']; per = [(n, g) for n, g in per if g.geom_type == 'Polygon' and g.area > 20 and g.distance(AL) < 9]
out = dict(hat=[], ray=[], direk=[], peron=[[n, dm(shapely.geometry.polygon.orient(g.simplify(.3), -1).exterior.coords[:-1])] for n, g in per]); ways = []
for (rid, dr), tid in sorted(trips.items()):
    sq = [stops[i] for _, i in sorted(ST[tid])]; sq = [(next((m for m, h in per if m and h.distance(Point(x, z)) < 45), n), x, z) for n, x, z in sq]; a, b = Point(sq[0][1:]), Point(sq[-1][1:]); near = lambda p, r: [(ends[i], float(np.hypot(*(EP[i] - [p.x, p.y])))) for i in np.argsort(np.hypot(*(EP - [p.x, p.y]).T))[:12] if np.hypot(*(EP[i] - [p.x, p.y])) < r]
    # duraklar arası parça parça: her ara durağa en yakın ray, doğru yönde
    best = None
    for src in near(a, 220):
        for dst in near(b, 220):
            st = route([src], [dst])
            if not st: continue
            g = line(st); off = [g.distance(Point(q[1:])) for q in sq]; v = sum(min(o, 60) for o in off) + .05 * sum(w for i, r in st for _, w, j, q in E[key((pieces[i].coords[-1] if r else pieces[i].coords[0]))] if j == i) / 1 * .2 - .0 * g.length
            if best is None or v < best[0]: best = (v, g, off)
    if best is None: print('yol yok', T[rid], dr); continue
    v, g, off = best; s = [(g.project(Point(q[1:])), q[0]) for q in sq]; ok = [(round(x * 10), n) for (x, n), o in zip(s, off) if o < 45]; print(T[rid], dr, 'uzunluk', round(g.length), 'durak', len(ok), '/', len(sq), 'sıralı', all(p[0] < q[0] for p, q in zip(ok, ok[1:])), 'en uzak', round(max(off)), 'sefer', n_trip[rid, dr], sq[0][0], '->', sq[-1][0])
    ways.append(g); ok.sort(); h = next((h for h in out['hat'] if h[0] == T[rid]), None)
    if not h: h = [T[rid], routes[rid]['route_long_name'], routes[rid]['route_color'], []]; out['hat'].append(h)
    h[3].append([dm(g.simplify(.04).coords), ok])
U = shapely.line_merge(shapely.union_all([shapely.set_precision(g, .1) for g in ways])); out['ray'] = [dm(l.simplify(.06).coords) for l in shapely.get_parts(U) if l.length > 1]
# direkler: iki ray arası genişse ortada, değilse dışta; yola denk gelen atlanır
rd_ = [];
for f in (RAW / 'karo').glob('*/cikti.pkl'): rd_ += [r['g'].buffer(r['w'] / 2 + .3) for r in pickle.load(open(f, 'rb'))['roads'] if r['g'].distance(U) < 14]
RT = shapely.STRtree(rd_); free = lambda x, z: not len(RT.query(Point(x, z), 'intersects')); grid = defaultdict(list); PT = shapely.STRtree([g for _, g in per]); parts = list(shapely.get_parts(U)); UT = shapely.STRtree(parts)
for g in ways:
    s = 12.
    while s < g.length - 5:
        p, q = g.interpolate(s), g.interpolate(s + 1); dx, dz = q.x - p.x, q.y - p.y; l = math.hypot(dx, dz) or 1; dx /= l; dz /= l; s += 4
        if any(math.hypot(x - p.x, z - p.y) < 31 for i in (-1, 0, 1) for j in (-1, 0, 1) for x, z in grid[int(p.x // 40) + i, int(p.y // 40) + j]): continue
        lx, lz = dz, -dx; cut = LineString([(p.x + lx * 1.8, p.y + lz * 1.8), (p.x + lx * 9, p.y + lz * 9)]).intersection(U); gap = min((math.hypot(c[0] - p.x, c[1] - p.y) for c in shapely.get_coordinates(cut)), default=None)
        cand = ([(-gap / 2, 0)] if gap and gap > 3.5 else []) + [(o, 0) for o in np.arange(2.1, 7.5, .6)]
        for o, _ in cand:
            x, z = p.x - lx * o, p.y - lz * o
            if free(x, z) and shapely.distance(Point(x, z), U) > 1.6 and not len(PT.query(Point(x, z), 'intersects')): out['direk'].append([round(x, 1), round(z, 1), round(math.atan2(-dx, -dz), 2), round(float(o if o < 0 else o + (gap or 0)), 1)]); grid[int(p.x // 40), int(p.y // 40)].append((p.x, p.y)); break
(sehir.OUT / 'tramvay.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':'))); print('ray', len(out['ray']), round(U.length), 'm direk', len(out['direk']), 'peron', len(per), (sehir.OUT / 'tramvay.json').stat().st_size // 1024, 'KB')
