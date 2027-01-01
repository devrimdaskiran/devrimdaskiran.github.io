"""Yayaların yürüdüğü çizgiler: kaldırımların ortası, taş sokaklar ve yaya yolları. Uçları yakın olan çizgiler birbirine bağlanır."""
import math
from collections import defaultdict
import numpy as np, shapely
from shapely.geometry import LineString, Point
from shapely.strtree import STRtree

def build(roads, area, tree, blds, shops):
    paths = []; rt = STRtree([r['g'] for r in roads]); st = STRtree([Point(p) for p in shops]) if shops else None
    for r in roads:
        g = r['g']
        if g.length < 6 or not g.intersects(area) or r['cls'] in ('service', 'track', 'steps', 'cycleway'): continue
        if r['sw'] >= .5: offs = [r['w'] / 2 + r['sw'] / 2, -(r['w'] / 2 + r['sw'] / 2)]
        elif r['stone'] and r['w'] >= 2: offs = [r['w'] * .22]
        else: continue
        lanes = shapely.union_all([roads[j]['g'].buffer(roads[j]['w'] / 2 + .15, cap_style='flat') for j in rt.query(g.buffer(max(map(abs, offs)) + 1), 'intersects') if not roads[j]['stone'] and roads[j]['sw'] + roads[j]['w'] > 3])
        for o in offs:
            l = g.offset_curve(o).intersection(area)
            if r['sw'] >= .5: l = l.difference(lanes)
            near = tree.query(l, 'dwithin', .55) if not l.is_empty else []
            if len(near): l = l.difference(shapely.union_all([blds[i]['g'] for i in near]).buffer(.5, quad_segs=2))
            for q in shapely.get_parts(l):
                if q.geom_type != 'LineString' or q.length < 5: continue
                q = q.simplify(.15); w = 1 + (min(9, len(st.query(q, 'dwithin', 12))) if st else 0); paths.append((q, w, r['stone']))
    ends = [Point(q.coords[k]) for q, _, _ in paths for k in (0, -1)]; et = STRtree(ends); links = []; a, b = et.query(ends, 'dwithin', 13); near = defaultdict(list)
    for i, j in zip(a, b):
        if i // 2 != j // 2: near[i].append((ends[i].distance(ends[j]), j))
    lines, own = [], []
    for i, l in near.items():
        for d, j in sorted(l)[:4]: lines.append(LineString([ends[i], ends[j]]) if d > .01 else LineString([ends[i], (ends[i].x + .01, ends[i].y)])); own.append((i, j))
    bad = set(tree.query(lines, 'dwithin', .3)[0].tolist()) if lines else set(); out = [[] for _ in ends]
    for k, (i, j) in enumerate(own):
        if k not in bad: out[i].append(int(j))
    dm = lambda q: np.round(np.array(q.coords) * 10).astype(int).ravel().tolist()
    return dict(paths=[[w, dm(q)] for q, w, _ in paths], links=out), dict(çizgi=len(paths), km=round(sum(q.length for q, _, _ in paths) / 1000, 1), bağ=sum(map(len, out)), kör=sum(not l for l in out))
