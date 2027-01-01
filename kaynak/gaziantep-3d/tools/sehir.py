"""Bütün şehri üretir: python3 tools/sehir.py sehir [hazirla|karo|birlestir]
hazirla ham veriyi 2,5 km'lik karolara böler, karo her birini uret.py ile koşar (dörder dörder), birlestir oyun dosyalarını yazar."""
import sys, json, math, time, base64, zlib, pickle, subprocess, concurrent.futures as cf, multiprocessing as mp
from pathlib import Path
from collections import defaultdict, Counter
import numpy as np, shapely, pyarrow as pa, pyarrow.parquet as pq, pyarrow.compute as pc
from shapely import STRtree
from shapely.geometry import Point, box
from shapely.ops import linemerge, unary_union
from pyproj import Transformer
from PIL import Image
import trafik, yaya

ROOT = Path(__file__).resolve().parent.parent; CFG = ROOT / f'tools/regions/{sys.argv[1]}.json'; R = json.loads(CFG.read_text()); RAW = ROOT / 'data' / R['id']; OUT = ROOT / 'client/public/world' / R['id']; K, T, CH, P = R['chunks'], R['tile'], 250, 5
FWD = Transformer.from_crs(4326, 32637, always_xy=True); INV = Transformer.from_crs(32637, 4326, always_xy=True); E0, N0 = FWD.transform(*R['origin'])
NI, NJ = (K['maxX'] - K['minX']) // T, (K['maxZ'] - K['minZ']) // T; TILES = [(i, j) for i in range(NI) for j in range(NJ)]; T0 = time.time(); log = lambda *a: print(f'[{time.time()-T0:6.1f}]', *a, flush=True)
def geo(b): return shapely.transform(shapely.from_wkb(b), lambda c: (lambda e, n: np.column_stack([e - E0, N0 - n]))(*FWD.transform(c[:, 0], c[:, 1])))
def name(r): return (r.get('names') or {}).get('primary')
def pack(raw): c = zlib.compressobj(9, zlib.DEFLATED, -15, 9); return base64.b64encode(c.compress(raw) + c.flush()).decode()

BUYUK = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'motorway_link', 'trunk_link', 'primary_link', 'secondary_link'}; ORTA = {'residential', 'unclassified', 'living_street'}
def ayikla(tabs):
    """Haritada binanın içinden geçen yollar: belirsiz sokak binada biter, ana yolun ortasındaki adsız bina silinir. Binalar yarım kalmaz."""
    bt, st = tabs['building'], tabs['segment']; bg = shapely.make_valid(geo(np.array(bt['geometry'].to_pylist(), dtype=object))); sg = geo(np.array(st['geometry'].to_pylist(), dtype=object)); bn = [bool((n or {}).get('primary')) for n in bt['names'].to_pylist()]; ba = shapely.area(bg); rows = st.to_pylist(); tree = STRtree(bg); dead = set(); hit = defaultdict(list); say = Counter()
    i, j = tree.query(sg, 'intersects'); L = shapely.length(shapely.intersection(sg[i], bg[j]))
    for a, b, l in zip(i.tolist(), j.tolist(), L.tolist()):
        r = rows[a]
        if l < 1.5 or ba[b] < 7 or r['subtype'] not in ('road', 'rail') or any(k in f['values'] for f in (r['road_flags'] or []) + (r['rail_flags'] or []) for k in ('is_tunnel', 'is_bridge', 'is_covered')) or any(f['value'] for f in r['level_rules'] or []): continue
        c = r['class']
        if r['subtype'] == 'rail' or c in BUYUK: 
            if not bn[b] and ba[b] < 3000: dead.add(b)
        elif c in ORTA and not bn[b] and ba[b] < 130: dead.add(b)
        else: hit[a].append(b)
    out = []
    for a, r in enumerate(rows):
        h = [b for b in hit.get(a, []) if b not in dead]
        if not h or sg[a].geom_type != 'LineString': out.append(r); continue
        g = sg[a]; con = [(c['at'], c) for c in r['connectors'] or []]; ps = [p for p in shapely.get_parts(shapely.difference(g, unary_union([bg[b].buffer(.9) for b in h]))) if p.geom_type == 'LineString' and p.length > 9]; say['kesilen yol'] += 1
        if sum(p.length for p in ps) < .45 * g.length and r['class'] not in ORTA: say['silinen yol'] += 1; continue
        for k, p in enumerate(ps):
            q = sorted((g.project(Point(p.coords[0]), True), g.project(Point(p.coords[-1]), True))); n = dict(r)
            if p.length < 16 and not any(q[0] - 1e-6 <= t <= q[1] + 1e-6 for t, _ in con): continue
            w = max(1e-9, q[1] - q[0]); n['connectors'] = [{**c, 'at': min(1., max(0., (t - q[0]) / w))} for t, c in con if q[0] - 1e-6 <= t <= q[1] + 1e-6]; n['id'] = f"{r['id']}k{k}"; n['geometry'] = shapely.to_wkb(shapely.transform(p, lambda c: np.column_stack(INV.transform(c[:, 0] + E0, N0 - c[:, 1])))); out.append(n)
    say['silinen bina'] = len(dead); log('ayıkla', dict(say)); tabs['segment'] = pa.Table.from_pylist(out, schema=st.schema); tabs['building'] = bt.filter(pa.array([b not in dead for b in range(len(bn))]))

def hazirla():
    tabs = {f.stem: pq.read_table(f) for f in RAW.glob('*.parquet')}; ts = {}; ayikla(tabs)
    for n, t in tabs.items():
        g = geo(np.array(t['geometry'].to_pylist(), dtype=object)); b = shapely.bounds(g); ts[n] = (g, b)
    bg = shapely.make_valid(ts['building'][0]); tree = STRtree(bg); gaps = []; dens = []    # yolun iki yanındaki binaların arası
    for g in ts['segment'][0]:
        dens.append(float(len(tree.query(g, 'dwithin', 35)) / max(60, g.length)))    # metre başına yakın bina: kır yolunda kaldırım olmaz
        if g.geom_type != 'LineString' or g.length < 1: gaps.append(50.0); continue
        pts = shapely.line_interpolate_point(g, np.arange(.12, .9, max(.02, min(.25, 6 / g.length))), normalized=True); near = tree.query_nearest(pts, return_distance=True, all_matches=False, max_distance=25)[1]; gaps.append(float(2 * (np.percentile(near, 25) if len(near) >= .3 * len(pts) else 25)))
    tabs['segment'] = tabs['segment'].append_column('gap', pa.array(gaps)).append_column('yogun', pa.array(dens)); log('aralıklar')
    dem, s2 = np.load(RAW / 'dem.npz'), np.load(RAW / 's2.npz'); s2 = {k: s2[k] for k in s2.files}; c = shapely.centroid(bg); x, y = shapely.get_x(c) + E0, N0 - shapely.get_y(c); t = s2['t']; px = np.clip(((x - t[2]) / t[0]).astype(int), 0, s2['B02'].shape[1] - 1); py = np.clip(((y - t[5]) / t[4]).astype(int), 0, s2['B02'].shape[0] - 1); a, b = (s2[k].astype(float)[py, px] for k in ('B02', 'B04')); core = np.hypot(shapely.get_x(c), shapely.get_y(c)) < 2500
    R['kiremit'] = round(float(np.percentile(((b - a) / (b + a + 1))[core], 88)), 5); R['yb'] = int(math.floor(np.percentile(dem['a'], .01)) - 45); CFG.write_text(json.dumps(R, ensure_ascii=False, indent=2)); log('kiremit', R['kiremit'], 'taban', R['yb'], 'arazi', dem['a'].min(), dem['a'].max())
    for i, j in TILES:
        d = RAW / 'karo' / f'{i}_{j}'; d.mkdir(parents=True, exist_ok=True); x0, z0 = (K['minX'] + i * T) * CH, (K['minZ'] + j * T) * CH; x1, z1 = x0 + T * CH, z0 + T * CH
        for n, t in tabs.items():
            if n == 'division_area': continue
            m = 400 if n in ('building', 'gba') else 120; b = ts[n][1]; u = t.filter(pa.array((b[:, 0] < x1 + m) & (b[:, 2] > x0 - m) & (b[:, 1] < z1 + m) & (b[:, 3] > z0 - m))); f = d / f'{n}.parquet'; pq.write_table(u, f) if len(u) else f.unlink(missing_ok=True)
        def cut(a, t, e, n):
            c0, c1 = int((min(e) - t[2]) / t[0]) - 12, int((max(e) - t[2]) / t[0]) + 12; r0, r1 = int((max(n) - t[5]) / t[4]) - 12, int((min(n) - t[5]) / t[4]) + 12; c0, r0 = max(0, c0), max(0, r0); return a[r0:r1, c0:c1], np.array([t[0], 0, t[2] + c0 * t[0], 0, t[4], t[5] + r0 * t[4]])
        E, N = [E0 + x0 - 200, E0 + x1 + 200], [N0 - z0 + 200, N0 - z1 - 200]; lo, la = zip(*[INV.transform(e, n) for e in E for n in N]); a, t = cut(dem['a'], dem['t'], lo, la); np.savez(d / 'dem.npz', a=a, t=t); r = {k: cut(s2[k], s2['t'], E, N) for k in ('B02', 'B04', 'B08')}; np.savez(d / 's2.npz', t=r['B02'][1], **{k: v[0] for k, v in r.items()})
    log('karo', len(TILES))

def run(t):
    d = RAW / 'karo' / f'{t[0]}_{t[1]}'; (d / 'cikti.pkl').unlink(missing_ok=True); p = subprocess.run([sys.executable, str(ROOT / 'tools/uret.py'), sys.argv[1], f'{t[0]},{t[1]}'], capture_output=True, text=True); (d / 'gunluk.txt').write_text(p.stdout + p.stderr); return t, p.returncode, (p.stdout.strip().split('\n') or [''])[-1], p.stderr[-600:]
def karo(only=None):
    todo = only or sorted(TILES, key=lambda t: -(RAW / 'karo' / f'{t[0]}_{t[1]}/building.parquet').stat().st_size if (RAW / 'karo' / f'{t[0]}_{t[1]}/building.parquet').exists() else 0); bad = 0
    with cf.ThreadPoolExecutor(4) as ex:
        for k, (t, c, o, e) in enumerate(ex.map(run, todo)): log(k + 1, t, 'HATA ' + e if c else o); bad += bool(c)
    log('bitti, hatalı', bad)

def ag(kind, roads, area, blds, places):
    tree = STRtree([b['g'] for b in blds]); net, info = trafik.build(roads, area.buffer(-8), tree) if kind == 'trafik' else yaya.build(roads, area.buffer(-6), tree, blds, places); (OUT / f'{kind}.json').write_text(json.dumps(pack(json.dumps(net, separators=(',', ':')).encode()))); log(kind, info)
def birlestir():
    OUT.mkdir(parents=True, exist_ok=True); [f.unlink() for f in OUT.iterdir()]; X0, Z0, X1, Z1 = K['minX'] * CH, K['minZ'] * CH, K['maxX'] * CH, K['maxZ'] * CH; AREA = box(X0, Z0, X1, Z1); nx, nz = (X1 - X0) // 10 + 1, (Z1 - Z0) // 10 + 1; H = np.zeros((nz, nx), 'int32'); n = T * CH // 10
    packs, gba, roads, blds, plist, skipped, castle, frees = defaultdict(list), {}, {}, [], [], Counter(), None, []; big = Image.new('RGB', ((X1 - X0) // 8, (Z1 - Z0) // 8)); w = T * CH // 8
    for i, j in TILES:
        d = RAW / 'karo' / f'{i}_{j}'; o = pickle.load(open(d / 'cikti.pkl', 'rb')); H[j * n:(j + 1) * n + 1, i * n:(i + 1) * n + 1] = o['H']; blds += o['blds']; plist += o['plist']; skipped.update(o['skipped']); castle = castle or o['castle']
        if o['free'] is not None: frees.append(o['free'])
        for k, blob, gb in o['chunks']: a, b = map(int, k.split('_')); packs[a // P, b // P].append((k, blob)); gba[k] = gb
        for r in o['roads']:
            if r['id'] in roads: roads[r['id']]['pk'] |= r['pk']
            else: roads[r['id']] = r
        im = Image.open(d / 'harita.png'); im.quantize(24, dither=Image.Dither.NONE).save(OUT / f'h{i}_{j}.png', optimize=True); big.paste(im.resize((w, w), Image.LANCZOS), (i * w, j * w))
    roads = list(roads.values()); log('okundu', 'yol', len(roads), 'bina', len(blds), 'mekân', len(plist)); big.quantize(32, dither=Image.Dither.NONE).save(OUT / 'harita.png', optimize=True)
    for (a, b), l in packs.items(): (OUT / f'p{a}_{b}.json').write_text('{\n' + ',\n'.join(f'"{k}":"{v}"' for k, v in l) + '\n}')
    d = np.diff(np.diff(H, axis=0, prepend=0), axis=1, prepend=0).astype('int16').ravel(); z = np.where(d < 0, -2 * d - 1, 2 * d).astype('uint16'); (OUT / 'arazi.json').write_text(json.dumps(pack((z & 255).astype('uint8').tobytes() + (z >> 8).astype('uint8').tobytes())))
    (OUT / 'yukseklik-gba.json').write_text(json.dumps(dict(kaynak='GlobalBuildingAtlas LoD1, CC BY-NC 4.0', h={k: v for k, v in gba.items() if v}), separators=(',', ':'), ensure_ascii=False))
    jobs = [mp.get_context('fork').Process(target=ag, args=(k, roads, AREA, blds, [(p[2], p[3]) for p in plist])) for k in ('trafik', 'yaya')]; [p.start() for p in jobs]
    st = defaultdict(list); [st[r['name']].append(r['g']) for r in roads if r['name'] and r['g'].intersects(AREA)]; streets = []
    for nm, g in st.items():
        # aynı adlı uzak sokaklar ayrı yerlerdir
        near = [unary_union(list(q.geoms)) if q.geom_type != 'LineString' else q for q in [shapely.multilinestrings([x for x in c]) if len(c) > 1 else c[0] for c in groups(g)]]
        for m in near:
            m = linemerge(m) if m.geom_type == 'MultiLineString' else m; q = max(shapely.get_parts(m), key=lambda l: l.length); p = q.interpolate(.5, normalized=True)
            if not AREA.contains(p): p = shapely.intersection(q, AREA).representative_point()
            if p.is_empty: continue
            streets.append([nm, round(p.x), round(p.y), [np.round(np.array(l.simplify(3).coords)).astype(int).ravel().tolist() for l in shapely.get_parts(m) if l.geom_type == 'LineString']])
    dv = pq.read_table(RAW / 'division_area.parquet').to_pylist(); cty = [(name(r), geo(r['geometry'])) for r in dv if r['subtype'] == 'county']; hoods = []
    for r in dv:
        if r['subtype'] not in ('macrohood', 'neighborhood', 'locality', 'microhood') or not name(r): continue
        g = shapely.make_valid(geo(r['geometry'])).intersection(AREA)
        if g.area < 3000 or g.area > 1.5e8: continue
        g = max([p for p in shapely.get_parts(g) if p.geom_type == 'Polygon'], key=lambda p: p.area); p = g.representative_point(); hoods.append([name(r), round(p.x), round(p.y), next((n for n, c in cty if c.contains(p)), ''), np.round(np.array(g.simplify(8).exterior.coords)).astype(int).ravel().tolist()])
    seen = set(); pl = []
    for nm, k, x, z in plist + [(b['name'], 'cami' if b['k'] == 'cami' else 'yapi', round(b['c'][0]), round(b['c'][1])) for b in blds if b['name']]:
        if (nm.lower(), x // 30, z // 30) not in seen: seen.add((nm.lower(), x // 30, z // 30)); pl.append([nm, k, x, z])
    (OUT / 'yerler.json').write_text(json.dumps(pack(json.dumps(dict(streets=streets, hoods=hoods, places=pl), ensure_ascii=False, separators=(',', ':')).encode())))
    sp = []
    for s in R['spawns']:
        if 'x' in s: sp.append({k: s[k] for k in ('name', 'x', 'z', 'yaw') if k in s}); continue
        e, nn = FWD.transform(s['lon'], s['lat']); x, z = e - E0, N0 - nn; fe, fn = FWD.transform(*s['face']); p = Point(x, z)
        f = min(frees, key=lambda f: f.distance(p)) if frees else None
        if f is not None and not f.contains(p): t = shapely.ops.nearest_points(f, p)[0]; x, z = t.x, t.y
        sp.append(dict(name=s['name'], x=round(x, 1), z=round(z, 1), yaw=round(math.atan2(-(fe - E0 - x), -(N0 - fn - z)), 3)))
    (OUT / 'bolge.json').write_text(json.dumps(dict(id=R['id'], name=R['name'], origin=R['origin'], chunks=K, pack=P, yb=R['yb'], cell=10, nx=int(nx), nz=int(nz), tile=T, castle=np.round(np.array(shapely.geometry.polygon.orient(castle, -1).simplify(.6).exterior.coords)[:-1], 1).ravel().tolist(), spawns=sp, stats=dict(bina=len(blds), gercekKat=sum(b['s'] == 0 for b in blds), gba=sum(bool(b['gba'] is not None and b['s']) for b in blds), ml=sum(not b['osm'] for b in blds), mekan=len(plist), tunel=skipped['tünel'], ust=skipped['yaya üst geçidi'], kopru=skipped['zeminde çizilen köprü'], sokak=len(streets), mahalle=len(hoods))), ensure_ascii=False, separators=(',', ':')))
    # harita karoları dörder dörder tek dosyaya: artifact sürümünde en çok 512 dosya olabilir
    for f in sorted(OUT.glob('h*_*.png')):
        i, j = map(int, f.stem[1:].split('_')); g = OUT / f'h{i}_{j // 4}.json'; d = json.loads(g.read_text()) if g.exists() and j % 4 else {}
        for q in range(j // 4 * 4, j // 4 * 4 + 4):
            t = OUT / f'h{i}_{q}.png'
            if t.exists(): d[t.stem] = base64.b64encode(t.read_bytes()).decode()
        g.write_text(json.dumps(d))
    [f.unlink() for f in OUT.glob('h*_*.png')]
    log('yerler', len(streets), len(hoods), len(pl)); [p.join() for p in jobs]; fs = list(OUT.iterdir()); log('tamam', round(sum(f.stat().st_size for f in fs) / 1e6, 1), 'MB', len(fs), 'dosya'); by = Counter(); [by.update({f.name[0] if f.name[0] in 'ph' and f.name != 'harita.png' else f.name: f.stat().st_size}) for f in fs]; print(dict(by))
def groups(g):
    if len(g) == 1: return [g]
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    a, b = STRtree(g).query(g, 'dwithin', 400); lab = connected_components(coo_matrix((np.ones(len(a)), (a, b)), shape=(len(g), len(g))))[1]; o = defaultdict(list); [o[l].append(q) for l, q in zip(lab, g)]; return list(o.values())

if __name__ == '__main__':
    k = sys.argv[2] if len(sys.argv) > 2 else ''
    if k in ('', 'hazirla'): hazirla()
    if k in ('', 'karo'): karo([tuple(map(int, a.split(','))) for a in sys.argv[3:]])
    if k in ('', 'birlestir'): birlestir()
