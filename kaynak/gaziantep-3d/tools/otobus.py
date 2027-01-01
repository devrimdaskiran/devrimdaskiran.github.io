"""Gerçek otobüs hatları: Gaziantep Büyükşehir Belediyesi / Gaziulaş GTFS (Gaziantep Açık Veri Lisansı) -> client/public/world/sehir/hatlar.json.
python3 tools/otobus.py <gtfs klasörü>. Güzergâh çizgisi, oyunun trafik şeritlerine Viterbi ile oturtulur; oturmayan yerde hat parçalara bölünür.
Çıktı: hatlar [kod, ad, tür (0 belediye, 1 sarı özel, 2 mavi özel), günlük sefer], yollar [hat, [şerit...], [[sıra, s dm, durak]...]], duraklar [ad, x, z, [hat...]]."""
import csv, json, sys, base64, zlib, heapq, math, unicodedata
from pathlib import Path
from collections import defaultdict, Counter
import numpy as np, shapely
from shapely.geometry import LineString, Point
from shapely import STRtree
from pyproj import Transformer
ROOT = Path(__file__).resolve().parent.parent; D = Path(sys.argv[1]); OUT = ROOT / 'client/public/world/sehir'; R = json.loads((ROOT / 'tools/regions/sehir.json').read_text())
FWD = Transformer.from_crs(4326, 32637, always_xy=True); E0, N0 = FWD.transform(*R['origin']); K = R['chunks']; X0, X1, Z0, Z1 = (K[k] * 250 for k in ('minX', 'maxX', 'minZ', 'maxZ'))
rd = lambda f: csv.DictReader(open(D / f, encoding='utf-8-sig'))
def xz(lat, lon): e, n = FWD.transform(lon, lat); return e - E0, N0 - n
FIX = {'19 Mayıs Lisesi-Kocatepe': '19 MAYIS LİSESİ-KOCATEPE', 'Şehir Hastanesi-Hasan Kalyoncu Ünv.': 'ŞEHİR HASTANESİ-H.KALYONCU ÜNV.', 'Inci̇li̇kaya-Şehi̇r Hastanesi̇': 'İNCİLİKAYA-ŞEHİR HASTANESİ'}
def up(s):
    """Kaynakta büyük harfli adlar yanlış küçültülmüş: noktası ayrı yazılan i gerçek i, noktasız kalan i aslında ı."""
    s = ' '.join(s.split())
    if s in FIX: return FIX[s]
    if 'i\u0307' not in s: s = ' '.join(w.replace('i', 'ı') if any(v in w.lower() for v in 'aouı') else w.replace('i', 'i\u0307') for w in s.split())    # iz kalmamışsa ünlü uyumu
    return s.replace('i\u0307', 'İ').replace('i', 'I').replace('ı', 'I').upper().replace('\u0307', '')
LOW = str.maketrans('Iİ', 'ıi')
WORD = {'Şehıtkamıl': 'Şehitkamil', 'Nıkah': 'Nikah', 'Inşaat': 'İnşaat', 'Fatıh': 'Fatih', 'Inci': 'İnci', 'Turğut': 'Turgut'}
def title(s): return ' '.join(WORD.get(w, w) for w in title0(s).split())
def title0(s): return ' '.join((w[0] + w[1:].translate(LOW).lower()) if len(w) > 1 else w for w in up(s).replace('.', '. ').replace('-', ' - ').split()).replace(' .', '.')
raw = json.loads((OUT / 'trafik.json').read_text()); net = json.loads(zlib.decompress(base64.b64decode(raw), -15)); LN = [np.array(l[3], float).reshape(-1, 2) / 10 for l in net['lanes']]; LS = [LineString(p) for p in LN]; LEN = [g.length for g in LS]; V = [l[2] for l in net['lanes']]; TREE = STRtree(LS)
NEXT = defaultdict(list)
for a, b, p in net['turns']: NEXT[a].append((b, LineString(np.array(p, float).reshape(-1, 2) / 10).length))
def dirat(i, s): a, b = LS[i].interpolate(max(0, s - 2)), LS[i].interpolate(min(LEN[i], s + 2)); return math.atan2(b.x - a.x, b.y - a.y)
REACH = {}
def reach(a, lim=170):
    if a in REACH: return REACH[a]
    best, o, q = {}, {}, [(0., 0, a, ())]; n = 0
    while q:
        d, _, i, path = heapq.heappop(q)
        for b, t in NEXT[i]:
            e = d + t
            if e < lim and e < best.get(b, 1e9): best[b] = e; o[b] = (e, path + (b,)); n += 1; heapq.heappush(q, (e + LEN[b], n, b, path + (b,)))
    REACH[a] = o; return o
def match(P):
    """Noktaları şeritlere oturtur; dönen: [şerit dizisi]."""
    g = LineString(P); S = np.arange(0, g.length, 25.); prev, back, runs = None, [], []
    pts = [g.interpolate(s) for s in S]; fwd = [g.interpolate(min(g.length, s + 6)) for s in S]; bwd = [g.interpolate(max(0, s - 6)) for s in S]; table = []
    for k, p in enumerate(pts):
        h = math.atan2(fwd[k].x - bwd[k].x, fwd[k].y - bwd[k].y); c = []
        for i in TREE.query(p, 'dwithin', 24):
            s = LS[i].project(p); q = LS[i].interpolate(s); d = q.distance(p); w = abs((dirat(i, s) - h + math.pi) % (2 * math.pi) - math.pi)
            if w < 1.15 and (0.01 < s < LEN[i] - .01 or d < 9): c.append((int(i), s, (d / 9) ** 2 + (w * 1.4) ** 2 + (1.5 if V[i] < 8 else 0)))
        c.sort(key=lambda x: x[2]); c = c[:9]; row = []
        for i, s, e in c:
            b = (e + 14, None)    # kopuş
            if prev:
                b = (min(x[2] for x in prev) + e + 14, None)
                for j, (a, sa, ca, _) in enumerate(prev):
                    if a == i and s >= sa - 6: d = s - sa; pa = ()
                    elif i in reach(a): t, pa = reach(a)[i]; d = LEN[a] - sa + t + s
                    else: continue
                    v = ca + e + abs(d - 25) / 9
                    if v < b[0]: b = (v, (j, pa))
            row.append((i, s, b[0], b[1]))
        table.append(row); prev = row or None
    cur, k = [], len(table) - 1; j = None
    while k >= 0:
        row = table[k]
        if not row: k -= 1; j = None; runs.append(cur); cur = []; continue
        if j is None: j = min(range(len(row)), key=lambda x: row[x][2]); 
        i, s, _, b = row[j]
        if not cur: cur = [i]
        if b is None: runs.append(cur); cur = []; j = None
        else:
            for x in reversed(b[1][:-1]): cur.insert(0, x)
            pi = table[k - 1][b[0]][0]
            if b[1]: cur.insert(0, pi)
            j = b[0]
        k -= 1
    runs.append(cur); return [r for r in runs[::-1] if r ], g.length
LINK = {}
def link(a, b):
    """Trafik ağında bağı olmayan iki şerit arasında yalnız otobüsün kullandığı kısa geçiş."""
    A, B = LN[a], LN[b]; g = B[0] - A[-1]; d = float(np.hypot(*g)); h0, h1 = A[-1] - A[-2], B[1] - B[0]; h0, h1 = h0 / np.hypot(*h0), h1 / np.hypot(*h1); t = abs(math.atan2(h0[0] * h1[1] - h0[1] * h1[0], h0 @ h1))
    if a == b or d > 60 or d < 1.5 or t > 2.0 or g @ h0 < -.2 * d or g @ h1 < -.2 * d: return None
    k = d * .39; u = np.linspace(0, 1, 9)[:, None]; c = (1 - u) ** 3 * A[-1] + 3 * (1 - u) ** 2 * u * (A[-1] + h0 * k) + 3 * (1 - u) * u * u * (B[0] - h1 * k) + u ** 3 * B[0]; return d, np.round(c * 10).astype(int).ravel().tolist()
def join(rs):
    out = []
    for r in rs:
        if out:
            q = out[-1]; best = None
            for i in range(min(3, len(q))):
                for j in range(min(3, len(r))):
                    a, b = q[-1 - i], r[j]; ok = next((x for x in NEXT[a] if x[0] == b), None); l = (0, None) if ok else link(a, b)
                    if l and (best is None or l[0] + (i + j) * 12 < best[0]): best = (l[0] + (i + j) * 12, i, j, a, b, l[1])
            if best:
                _, i, j, a, b, c = best
                if c: LINK[a, b] = c
                q[len(q) - i:] = []; q += r[j:]; continue
        out.append(list(r))
    return out
routes = {r['route_id']: r for r in rd('routes.txt') if r['route_type'] == '3' and r['agency_id'] in ('1', '2', '3')}; trips = [t for t in rd('trips.txt') if t['route_id'] in routes]
week = Counter(t['route_id'] for t in trips if t['service_id'] == '0'); top = {}
for (r, d), c in ((k, Counter(t['shape_id'] for t in trips if (t['route_id'], t['direction_id']) == k)) for k in {(t['route_id'], t['direction_id']) for t in trips}): top[r, d] = c.most_common(1)[0][0]
want = {}; [want.setdefault((t['route_id'], t['direction_id']), t['trip_id']) for t in trips if top[t['route_id'], t['direction_id']] == t['shape_id']]; tid = {v: k for k, v in want.items()}; seq = defaultdict(list)
for s in rd('stop_times.txt'):
    if s['trip_id'] in tid: seq[tid[s['trip_id']]].append((int(s['stop_sequence']), s['stop_id']))
stops = {s['stop_id']: (title(s['stop_name']), *xz(float(s['stop_lat']), float(s['stop_lon']))) for s in rd('stops.txt')}; shapes = defaultdict(list)
for s in rd('shapes.txt'): shapes[s['shape_id']].append((int(s['shape_pt_sequence']), float(s['shape_pt_lat']), float(s['shape_pt_lon'])))
MISS = Counter(); lines, ways, sid, sout, tot, got, lost = [], [], {}, [], 0, 0, 0; order = sorted(routes, key=lambda r: routes[r]['route_short_name'])
for r in order:
    q = routes[r]; li = len(lines); any_ = False
    for d in '01':
        if (r, d) not in top: continue
        pts = [xz(a, b) for _, a, b in sorted(shapes[top[r, d]])]; pts = [p for i, p in enumerate(pts) if not i or math.dist(p, pts[i - 1]) > .5]; parts, cur = [], []
        for p in pts:    # yalnız oyun alanındaki kısım
            if X0 + 10 < p[0] < X1 - 10 and Z0 + 10 < p[1] < Z1 - 10: cur.append(p)
            elif cur: parts.append(cur); cur = []
        parts.append(cur); st = [stops[s] + (s,) for _, s in sorted(seq[r, d])]; used = set()
        for part in parts:
            if len(part) < 2: continue
            rs, L = match(part); rs = [x for x in join(rs) if sum(LEN[i] for i in x) > 300]; tot += L; got += sum(sum(LEN[i] for i in x) for x in rs)
            for run in rs:
                hold = []; at = 0
                for k, (n, x, z, s) in enumerate(st):
                    if k in used: continue
                    p = Point(x, z); c = [(LS[i].distance(p) + (j - at) * .4, j) for j, i in enumerate(run) if j >= at and LS[i].distance(p) < 32]
                    if not c: MISS['uzak'] += 1; continue
                    _, j = min(c); i = run[j]; s0 = LS[i].project(p); h = dirat(i, s0); o = LS[i].interpolate(s0); right = -(x - o.x) * math.cos(h) + (z - o.y) * math.sin(h)
                    if right < -6: MISS['karşı'] += 1; continue    # karşı kaldırımın durağı
                    used.add(k); at = j
                    if s not in sid: sid[s] = len(sout); sout.append([n, round(x, 1), round(z, 1), []])
                    if li not in sout[sid[s]][3]: sout[sid[s]][3].append(li)
                    hold.append([j, round(s0 * 10), sid[s]])
                ways.append([li, run, hold]); any_ = True
            lost += sum(1 for k, s in enumerate(st) if k not in used and X0 < s[1] < X1 and Z0 < s[2] < Z1)
    if any_: lines.append([q['route_short_name'].upper(), up(q['route_long_name']), {'1': 0, '2': 1, '3': 2}[q['agency_id']], week[r]])
    else: ways[:] = [w for w in ways if w[0] != li]
bad = sum(1 for _, run, _ in ways for a, b in zip(run, run[1:]) if b not in {x for x, _ in NEXT[a]} and (a, b) not in LINK); fold = lambda w: w.lower().replace('ı', 'i'); vote = defaultdict(Counter)
for q in rd('stops.txt'):
    if 'i\u0307' in q['stop_name']: vote.update({}); [vote[fold(w)].update([w]) for w in title(q['stop_name']).split()]
def fix(w):
    v = vote.get(fold(w)); w = v.most_common(1)[0][0] if v and w not in v else w; k = [c for c in w.lower() if c in 'aeıioöuü']
    return w[:-1] + 'i' if len(k) > 1 and w.endswith('ı') and k[-2] in 'eiöü' else w
for q in sout: q[0] = ' '.join(fix(w) for w in q[0].split())
print(dict(MISS)); print('ek bağ', len(LINK), 'hat', len(lines), 'parça', len(ways), 'durak', len(sout), 'km', round(tot / 1000), 'oturan', round(got / 1000), 'oturmayan durak geçişi', lost, 'kopuk bağ', bad)
c = zlib.compressobj(9, zlib.DEFLATED, -15, 9); b = json.dumps(dict(hatlar=lines, yollar=ways, duraklar=sout, baglar=[[a, b, c] for (a, b), c in LINK.items()]), ensure_ascii=False, separators=(',', ':')).encode(); (OUT / 'hatlar.json').write_text(json.dumps(base64.b64encode(c.compress(b) + c.flush()).decode())); print((OUT / 'hatlar.json').stat().st_size // 1024, 'KB', [l[:3] for l in lines[:30]], [s[0] for s in sout[:30]])
