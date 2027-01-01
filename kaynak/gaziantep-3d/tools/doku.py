"""Fotoğraf dokuları: Poly Haven ve ambientCG (ikisi de CC0) -> client/public/doku/*.webp.
Kaynak, github.com/zuujis-cc0 yansısının yerel kopyası (KAYNAK). Her katman 512 px; renk ortalaması aşağıdaki hedefe çekilir."""
import os, glob, math, random, numpy as np
from pathlib import Path
from PIL import Image
SRC = os.environ.get('KAYNAK', 'kaynak/doku'); OUT = Path(__file__).resolve().parent.parent / 'client/public/doku'; S = 512
lin = lambda v: np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4); srgb = lambda v: np.where(v <= .0031308, v * 12.92, 1.055 * np.clip(v, 0, None) ** (1 / 2.4) - .055)
def load(name, kind):
    pats = dict(renk=['diff', 'Color'], normal=['nor_gl', 'NormalGL'], puruz=['rough', 'Roughness'], ao=['ao', 'AmbientOcclusion'])[kind]
    for p in pats:
        g = [f for f in glob.glob(f'{SRC}/*/{name}/1[kK]*/*_{p}*') if 'dx' not in f and 'rough_ao' not in f]
        if g: return np.asarray(Image.open(g[0]).convert('RGB').resize((1024, 1024), Image.LANCZOS), float) / 255
    return None
def layer(name, target, sat=1., con=1., rep=1, tint=False, nk=1.):
    """target: ortalama sRGB rengi. sat doygunluk, con karşıtlık, rep karede kaç kez yinelenir, nk kabartma gücü."""
    c = lin(load(name, 'renk')); ao = load(name, 'ao'); 
    if ao is not None: c = c * (.35 + .65 * ao)
    g = c.mean(2, keepdims=True); c = g + (c - g) * sat; m = c.reshape(-1, 3).mean(0); t = lin(np.array(target) / 255.); c = c / np.maximum(m, 1e-4); c = np.clip(1 + (c - 1) * con, .02, None) * t; c = np.clip(c / c.reshape(-1, 3).mean(0) * t, 0, 1)
    n = load(name, 'normal') * 2 - 1; r = load(name, 'puruz'); r = np.full((1024, 1024), .85) if r is None else r[..., 0]
    n[..., :2] *= nk; n /= np.linalg.norm(n, axis=2, keepdims=True); rel = np.dstack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, r])
    q = S // rep; f = lambda a: np.tile(np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).round().astype('uint8')).resize((q, q), Image.LANCZOS)), (rep, rep, 1))
    return f(srgb(c)), f(rel)
def strip(name, rows):
    for k, i in (('renk', 0), ('kabartma', 1)):
        im = Image.fromarray(np.vstack([r[i] for r in rows])); im.save(OUT / f'{name}-{k}.webp', quality=84 if i == 0 else 88, method=6)
# zemin: 0 asfalt 1 parke 2 kaldırım 3 kentsel boşluk 4 çim 5 meydan 6 balast 7 bordür 8 kuru ot 9 toprak 10 çatlak asfalt 11 seyrek ot
strip('zemin', [layer('asphalt_04', (92, 92, 94), .5, 1.5), layer('concrete_pavers_02', (156, 150, 141), .55, 1.1), layer('concrete_pavement_02', (170, 166, 158), .6, 1.3), layer('gravel_concrete', (166, 155, 137), .8, 1.5),
  layer('Grass004', (98, 112, 58), .8, 1.), layer('concrete_pavement', (186, 178, 162), .6, 1.4), layer('gravel_floor_02', (126, 121, 114), 1., 1.1), layer('asphalt_04', (176, 172, 164), .5, 1.4), layer('withered_grass', (164, 147, 108), .9, 1.),
  layer('dirt_floor', (160, 136, 104), .7, 1.), layer('asphalt_02', (84, 85, 87), .6, 1.), layer('grass_ground', (128, 122, 82), .9, 1.2)])
# duvar (duvar rengiyle çarpılır, o yüzden açık ve renksiz): 0 sıva 1 kesme taş 2 beton dam 3 kiremit 4 kale taşı
strip('duvar', [layer('white_plaster_02', (236, 236, 234), .35, .8), layer('sandstone_blocks_08', (228, 226, 222), .7, 1.5, 2, nk=1.6), layer('dirty_concrete', (208, 206, 202), .5, .8), layer('clay_roof_tiles_03', (214, 212, 210), .55, .9), layer('sandstone_blocks_05', (214, 210, 204), .7, 1.)])
# yaprak: sol yarı geniş yapraklı dal, sağ yarı iğne yapraklı dal; sol üst köşe beyaz (gövde rengi)
def pieces(name):
    b = f'{SRC}/ambientcg-atlases/{name}/1K-JPG/{name}_1K-JPG_'; c = np.asarray(Image.open(b + 'Color.jpg').convert('RGB'), float); a = np.asarray(Image.open(b + 'Opacity.jpg').convert('L')); from scipy import ndimage as nd
    l, n = nd.label(a > 90); o = []
    for s in nd.find_objects(l):
        h, w = s[0].stop - s[0].start, s[1].stop - s[1].start
        if h * w < 900: continue
        o.append(Image.fromarray(np.dstack([c[s], a[s]]).astype('uint8'), 'RGBA'))
    return o
random.seed(4); im = Image.new('RGBA', (2 * S, S), (0, 0, 0, 0))
def put(p, x, y, size, ang, v, tone):
    k = size / max(p.size); q = p.resize((max(1, round(p.width * k)), max(1, round(p.height * k))), Image.LANCZOS).rotate(ang, expand=True, resample=Image.BICUBIC); a = np.asarray(q, float).copy(); g = a[..., :3].mean(2, keepdims=True); a[..., :3] = np.clip((g + (a[..., :3] - g) * .55) * v * np.array(tone), 0, 255); q = Image.fromarray(a.astype('uint8'), 'RGBA'); im.alpha_composite(q, (int(np.clip(x - q.width / 2, 0, 2 * S - q.width)), int(np.clip(y - q.height / 2, 0, S - q.height))))
L = pieces('LeafSet024') + pieces('LeafSet022'); print('yaprak', len(L))
C = [(math.cos(i * 2.4) * S * .36 * math.sqrt((i + .5) / 17), math.sin(i * 2.4) * S * .36 * math.sqrt((i + .5) / 17)) for i in range(17)]; N = 620
for i in range(N):
    t = i / N; cx, cy = random.choice(C); x, y = cx + random.gauss(0, 24), cy + random.gauss(0, 24); d = math.hypot(x, y)
    if d < S * .47: put(random.choice(L), S / 2 + x, S / 2 + y, 24 + random.random() * 18, random.random() * 360, (.5 + t * .95) * (1 + .2 * random.random()), (1.14, 1.04, .95))
P = pieces('PineNeedles001'); print('iğne', len(P))
for i in range(2600):
    t = i / 2600; a = random.uniform(-1.35, 1.35); r = S * .46 * math.sqrt(random.random()); x = S * 1.5 + math.sin(a) * r * .95; y = S * .96 - math.cos(a) * r * 1.75
    if S + 30 < x < 2 * S - 30 and 30 < y < S - 20: put(random.choice(P), x, y, 56 + random.random() * 34, math.degrees(-a) + random.uniform(-40, 40) + 90, .5 + t * 1.0, (.95, 1.25, .95))
from PIL import ImageFilter
A = np.asarray(im).copy(); q = Image.fromarray(A[..., 3]); w = np.asarray(q.filter(ImageFilter.MaxFilter(3))); A[:, S:, 3] = w[:, S:]; im2 = Image.alpha_composite(Image.merge('RGBA', [*im.filter(ImageFilter.MaxFilter(3)).split()[:3], Image.fromarray(A[..., 3])]), im); b = np.asarray(im2).copy(); m = b[..., 3] > 0; b[~m, :3] = (120, 130, 95); b[:14, :14] = 255; Image.fromarray(b, 'RGBA').save(OUT / 'yaprak.webp', quality=88, method=6)
print({f.name: f.stat().st_size // 1024 for f in OUT.iterdir()})
