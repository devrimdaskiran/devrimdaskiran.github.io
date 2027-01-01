"""Yol ağından trafik şeritleri üretir: her şerit bir yönde sürülen çizgi, her geçiş bir kavşaktaki dönüş eğrisi.
Yollar, tek yönler ve kavşaklar haritadan; şerit sayısı ve yeri yol genişliği gibi tahmindir."""
import math
from collections import defaultdict
import numpy as np, shapely
from shapely.geometry import Point, LineString
from shapely.ops import substring
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
V = dict(trunk=13.5, primary=12.5, secondary=11, tertiary=9.7, residential=7, unclassified=7, living_street=4.5)
PARK = 2.05

def shift(p, off):
    """Çizgiyi gidiş yönünün sağına kaydırır."""
    d = np.diff(p, axis=0); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; n = np.stack([-d[:, 1], d[:, 0]], 1); m = np.vstack([n[:1], n[:-1] + n[1:], n[-1:]]); m /= np.linalg.norm(m, axis=1)[:, None] + 1e-9
    k = np.ones(len(p)); k[1:-1] = 1 / np.maximum(.6, (m[1:-1] * n[1:]).sum(1)); return p + m * (off * k)[:, None]
def curve(a, b):
    p0, p3 = a[-1], b[0]; h0, h3 = a[-1] - a[-2], b[1] - b[0]; h0 /= np.linalg.norm(h0) + 1e-9; h3 /= np.linalg.norm(h3) + 1e-9; k = np.linalg.norm(p3 - p0) * .39; t = np.linspace(0, 1, 9)[:, None]
    return (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * (p0 + h0 * k) + 3 * (1 - t) * t * t * (p3 - h3 * k) + t ** 3 * p3
def hits(p, tree):
    """Bir otomobil bu çizgi boyunca bir binaya değer mi?"""
    l = LineString(p)
    if l.length < .5: return False
    s = np.append(np.arange(0, l.length, 1.5), l.length); f = shapely.get_coordinates(shapely.line_interpolate_point(l, np.minimum(l.length, s + 1.3))); r = shapely.get_coordinates(shapely.line_interpolate_point(l, np.maximum(0, s - 1.3))); d = f - r; d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; c = (f + r) / 2
    box = shapely.linestrings(np.stack([c - d * 1.35, c + d * 1.35], 1)); return len(tree.query(shapely.buffer(box, .92, cap_style='square'), 'intersects')[0]) > 0

def build(roads, area, tree):
    use = [r for r in roads if r['cls'] in V and not r['stone'] and r['g'].intersects(area)]; key = lambda p: (round(p[0] * 2), round(p[1] * 2)); edges, node = [], defaultdict(list)
    for r in use:
        g = r['g']; at = sorted({0, round(g.length, 2), *[round(g.project(Point(c)), 2) for c in r['conn'] if g.distance(Point(c)) < .1]})
        for a, b in zip(at, at[1:]):
            if b - a < .6: continue
            q = np.array(substring(g, a, b).coords); e = dict(p=q, r=r, a=key(q[0]), b=key(q[-1]), len=b - a); edges.append(e); node[e['a']].append(e); node[e['b']].append(e)
    lanes, start, stat = [], defaultdict(list), dict(dar=0, bina=0, tek=0); leave, enter = set(), set()
    for i, e in enumerate(edges):
        r = e['r']; w = r['w']; lo, hi = -w / 2 + (PARK if -1 in r['pk'] else 0), w / 2 - (PARK if 1 in r['pk'] else 0); span = hi - lo
        if r['one']: n = 2 if span >= 6 else 1; plan = [(1, [lo + span * (k + .5) / n for k in range(n)][::-1])]
        else: n = 2 if span >= 11 else 1; plan = [(1, [hi - span / 2 * (k + .5) / n for k in range(n)]), (-1, [-(lo + span / 2 * (k + .5) / n) for k in range(n)])]
        if span / (n if r['one'] else 2 * n) < 1.95:
            if r['one'] or span < 2.5: stat['dar'] += 1; continue
            stat['tek'] += 1; e['dar'] = True; mid = (lo + hi) / 2; plan = [(1, [mid]), (-1, [-mid])]    # iki yön aynı şeridi sırayla kullanır
        for d, offs in plan:
            p = e['p'] if d > 0 else e['p'][::-1]; na, nb = (e['a'], e['b']) if d > 0 else (e['b'], e['a']); L = LineString(p)
            trim = lambda k: min(.42 * L.length, max([1.2] + [o['r']['w'] / 2 + 1.6 for o in node[k] if o is not e and len(node[k]) > 2]))
            q = np.array(substring(L, trim(na), L.length - trim(nb)).coords)
            for k, o in enumerate(offs):
                s = shift(q, o)
                if not area.contains(LineString(s)): leave.add(na); enter.add(nb); continue
                if hits(s, tree): stat['bina'] += 1; continue
                lanes.append(dict(p=s, e=i, k=k, a=na, b=nb, v=V[r['cls']])); start[na].append(len(lanes) - 1)
    con = []
    for i, l in enumerate(lanes):
        for j in start[l['b']]:
            m = lanes[j]
            if m['e'] == l['e'] or (m['k'] != l['k'] and any(lanes[x]['e'] == m['e'] and lanes[x]['k'] == l['k'] for x in start[l['b']])): continue
            h0, h1 = l['p'][-1] - l['p'][-2], m['p'][1] - m['p'][0]; turn = abs(math.atan2(h0[0] * h1[1] - h0[1] * h1[0], h0 @ h1)); c = curve(l['p'], m['p'])
            if turn > 2.5 or hits(np.vstack([l['p'][-2:], c[1:-1], m['p'][:2]]), tree): continue
            con.append((i, j, c))
    # Haritanın kenarı tek bir dış düğüm sayılır: oradan çıkan araç kaybolur, girenler oradan gelir. Dışarıya da başka yola da çıkmayan şeritler atılır.
    n = len(lanes); src = [c[0] for c in con] + [i for i, l in enumerate(lanes) if l['b'] in leave] + [n] * n; dst = [c[1] for c in con] + [n for l in lanes if l['b'] in leave] + [i if l['a'] in enter else n for i, l in enumerate(lanes)]
    lab = connected_components(coo_matrix((np.ones(len(src)), (src, dst)), shape=(n + 1, n + 1)), directed=True, connection='strong')[1][:n]; size = np.bincount(lab); keep = {o: k for k, o in enumerate(np.nonzero(size[lab] >= 14)[0])}
    zone = {}    # birbirine değen dar parçalar tek bir sıra bekleme bölgesidir
    def paint(i, z):
        todo = [i]
        while todo:
            i = todo.pop()
            if i in zone: continue
            zone[i] = z; todo += [j for k in (edges[i]['a'], edges[i]['b']) for j in at_node[k] if edges[j].get('dar')]
    at_node = defaultdict(list)
    for i, e in enumerate(edges): at_node[e['a']].append(i); at_node[e['b']].append(i)
    for i, e in enumerate(edges):
        if e.get('dar') and i not in zone: paint(i, len(set(zone.values())))
    nid = {}; dm = lambda p: np.round(np.array(LineString(p).simplify(.05).coords) * 10).astype(int).ravel().tolist(); out = [[nid.setdefault(lanes[o]['b'], len(nid)), 1 if len({x for q in node[lanes[o]['b']] for x in (q['a'], q['b'])}) > 3 else 0, lanes[o]['v'], dm(lanes[o]['p']), zone.get(lanes[o]['e'], -1)] for o in keep]
    km = sum(LineString(lanes[o]['p']).length for o in keep) / 1000
    return dict(lanes=out, turns=[[keep[i], keep[j], dm(c)] for i, j, c in con if i in keep and j in keep]), dict(şerit=n, kalan=len(keep), km=round(km, 1), öbek=int((size >= 14).sum()), **stat)
