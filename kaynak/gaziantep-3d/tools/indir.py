"""Ham veriyi indirir: python3 tools/indir.py merkez
Overture (yol, bina, mekân), Copernicus DEM, Sentinel-2 ve GlobalBuildingAtlas yükseklikleri. Yalnız bölgeye düşen satırlar okunur."""
import sys, re, io, json, time, math, urllib.request, urllib.parse, concurrent.futures as cf
from pathlib import Path
import pyarrow as pa, pyarrow.parquet as pq, pyarrow.compute as pc, numpy as np, rasterio
from rasterio.windows import from_bounds
from pyproj import Transformer

ROOT = Path(__file__).resolve().parent.parent
R = json.loads((ROOT / f'tools/regions/{sys.argv[1]}.json').read_text())
OUT = ROOT / 'data' / R['id']; OUT.mkdir(parents=True, exist_ok=True)
FWD = Transformer.from_crs(4326, 32637, always_xy=True); INV = Transformer.from_crs(32637, 4326, always_xy=True)
E0, N0 = FWD.transform(*R['origin']); C = R['chunks']; PAD = 150
UTM = (E0 + C['minX'] * 250 - PAD, N0 - C['maxZ'] * 250 - PAD, E0 + C['maxX'] * 250 + PAD, N0 - C['minZ'] * 250 + PAD)
co = [INV.transform(x, y) for x in (UTM[0], UTM[2]) for y in (UTM[1], UTM[3])]
B = (min(c[0] for c in co), min(c[1] for c in co), max(c[0] for c in co), max(c[1] for c in co))
OV = 'https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/'
GBA = 'https://s3.us-west-2.amazonaws.com/us-west-2.opendata.source.coop/'

class Remote(io.RawIOBase):
    def __init__(s, url, size): s.u, s.n, s.p = url, size, 0
    def seekable(s): return True
    def readable(s): return True
    def tell(s): return s.p
    def seek(s, o, w=0): s.p = o if w == 0 else s.p + o if w == 1 else s.n + o; return s.p
    def read(s, n=-1):
        n = s.n - s.p if n < 0 else n
        if n == 0: return b''
        for i in range(4):
            try:
                d = urllib.request.urlopen(urllib.request.Request(s.u, headers={'Range': f'bytes={s.p}-{s.p+n-1}'}), timeout=60).read()
                s.p += len(d); return d
            except Exception:
                if i == 3: raise
                time.sleep(1 + i)

def size(url): return int(urllib.request.urlopen(urllib.request.Request(url, method='HEAD'), timeout=60).headers['Content-Length'])
def rows(url, n):
    f = pq.ParquetFile(Remote(url, n)); md = f.metadata
    if not md.num_row_groups: return None
    names = [md.row_group(0).column(i).path_in_schema for i in range(md.num_columns)]
    if 'bbox.xmin' not in names: return None
    ix = {k: names.index('bbox.' + k) for k in ('xmin', 'xmax', 'ymin', 'ymax')}; out = []
    for g in range(md.num_row_groups):
        s = {k: md.row_group(g).column(i).statistics for k, i in ix.items()}
        if all(s.values()) and (s['xmin'].min > B[2] or s['xmax'].max < B[0] or s['ymin'].min > B[3] or s['ymax'].max < B[1]): continue
        t = f.read_row_group(g); b = t['bbox'].combine_chunks()
        t = t.filter(pc.and_(pc.and_(pc.less(b.field('xmin'), B[2]), pc.greater(b.field('xmax'), B[0])), pc.and_(pc.less(b.field('ymin'), B[3]), pc.greater(b.field('ymax'), B[1]))))
        if len(t): out.append(t)
    return pa.concat_tables(out, promote_options='permissive') if out else None

def overture(theme, typ):
    x = urllib.request.urlopen(OV + '?list-type=2&prefix=' + urllib.parse.quote(f"release/{R['overture']}/theme={theme}/type={typ}/"), timeout=60).read().decode()
    fs = re.findall(r'<Key>([^<]+\.parquet)</Key>.*?<Size>(\d+)</Size>', x)
    with cf.ThreadPoolExecutor(16) as ex: r = [t for t in ex.map(lambda a: rows(OV + a[0], int(a[1])), fs) if t is not None]
    if r: t = pa.concat_tables(r, promote_options='permissive'); pq.write_table(t, OUT / f'{typ}.parquet'); print(typ, len(t), flush=True)

def gba():
    lo, la = math.floor(B[0] / 5) * 5, math.ceil(B[3] / 5) * 5
    u = GBA + f'tge-labs/globalbuildingatlas-lod1/e{lo:03d}_n{la}_e{lo+5:03d}_n{la-5}.parquet'
    t = rows(u, size(u)); pq.write_table(t, OUT / 'gba.parquet'); print('gba', len(t), flush=True)

def raster():
    """Komşu karolar tek dizide birleşir."""
    from rasterio.merge import merge
    P = .01; ks = [f'Copernicus_DSM_COG_10_N{la:02d}_00_E{lo:03d}_00_DEM' for la in range(math.floor(B[1] - P), math.floor(B[3] + P) + 1) for lo in range(math.floor(B[0] - P), math.floor(B[2] + P) + 1)]
    ds = [rasterio.open(f'/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/{k}/{k}.tif') for k in ks]; a, t = merge(ds, bounds=(B[0] - P, B[1] - P, B[2] + P, B[3] + P)); np.savez(OUT / 'dem.npz', a=a[0], t=np.array(t)[:6]); print('dem', ks, a.shape, flush=True)
    bands = {}; S = R['sentinel'] if isinstance(R['sentinel'], list) else [R['sentinel']]
    for b in ('B02', 'B03', 'B04', 'B08'):
        ds = [rasterio.open(f"/vsicurl/https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/{k}/{b}.tif") for k in S]; a, t = merge(ds, bounds=UTM); bands[b] = a[0]; t = np.array(t)[:6]
    np.savez(OUT / 's2.npz', t=t, **bands); print('sentinel', a.shape, (bands['B08'] == 0).mean(), flush=True)

with cf.ThreadPoolExecutor(4) as ex:
    js = [ex.submit(raster), ex.submit(gba)] + [ex.submit(overture, *a) for a in (('buildings', 'building'), ('transportation', 'segment'), ('places', 'place'), ('base', 'land_use'), ('base', 'land'), ('base', 'water'), ('base', 'infrastructure'), ('divisions', 'division_area'))]
    for j in js:
        try: j.result()
        except Exception as e: print('HATA', repr(e)[:300], flush=True)
