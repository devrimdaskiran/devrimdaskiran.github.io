import * as THREE from 'three';
import { rng } from './geo';

/** Zemin, sıva, taş ve yapraklar CC0 fotoğraflardan gelir (tools/doku.py); pencere, kapı ve kepenkler üstüne burada çizilir. Fotoğraf inmezse hepsi elle çizilir. Alfa: 255 duvar rengiyle boyanır, 128 kendi rengi, 0 cam. */
export interface Photos { zemin: [ImageBitmap, ImageBitmap]; duvar: [ImageBitmap, ImageBitmap]; yaprak: ImageBitmap }
export let PHOTO: Photos | null = null;
export async function photos() { const f = async (n: string) => { const r = await fetch(`./doku/${n}.webp`); if (!r.ok) throw new Error(n); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }; try { const [a, b, c, d, e] = await Promise.all(['zemin-renk', 'zemin-kabartma', 'duvar-renk', 'duvar-kabartma', 'yaprak'].map(f)); PHOTO = { zemin: [a!, b!], duvar: [c!, d!], yaprak: e! }; } catch (e) { console.info('Fotoğraf dokuları yok, çizim dokuları kullanılıyor', e); } }
/** Boyama kodu: FOTO + n, o bölgede n. fotoğraf katmanı görünür. */
const FOTO = 230;
const WALL = 255, OWN = 128, GLASS = 0;
type Paint = (x: number, y: number, w: number, h: number, c: string, k?: number) => void;
type Draw = (r: Paint, R: () => number, S: number, noise: (a: number, grain?: number) => void) => void;

/** İki doku birden üretir: renk ve kabartma (xy eğim, z oyuk gölgesi, w pürüz). Yükseklik boyanan şeyin türünden ve parlaklığından çıkar. */
function layers(S: number, unit: number, list: Draw[], aniso: number, bump: number, foto: [ImageBitmap, ImageBitmap] | null, sakin = 1): { map: THREE.DataArrayTexture; rel: THREE.DataArrayTexture } {
  const make = () => { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true })!; g.scale(S / unit, S / unit); return g; }, a = make(), m = make(), out = new Uint8Array(S * S * 4 * list.length), rel = new Uint8Array(S * S * 4 * list.length), H = new Float32Array(S * S), B = new Float32Array(S * S), T = new Float32Array(S * S), W = (v: number) => ((v % S) + S) % S;
  const blur = (from: Float32Array, to: Float32Array, r: number) => { const k = 1 / (2 * r + 1); for (let y = 0; y < S; y++) { let q = 0; for (let x = -r; x <= r; x++) q += from[y * S + W(x)]!; for (let x = 0; x < S; x++) { T[y * S + x] = q * k; q += from[y * S + W(x + r + 1)]! - from[y * S + W(x - r)]!; } } for (let x = 0; x < S; x++) { let q = 0; for (let y = -r; y <= r; y++) q += T[W(y) * S + x]!; for (let y = 0; y < S; y++) { to[y * S + x] = q * k; q += T[W(y + r + 1) * S + x]! - T[W(y - r) * S + x]!; } } };
  const strips = foto?.map((im) => { const n = Math.round(im.height / im.width), c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d', { willReadFrequently: true })!; return Array.from({ length: n }, (_, i) => { g.drawImage(im, 0, i * im.width, im.width, im.width, 0, 0, S, S); return g.getImageData(0, 0, S, S).data; }); });
  // Sıva fotoğrafındaki lekeler her pencerede yinelenince cephe kirli duruyordu: ilk katmanın karşıtlığı `sakin` kadar bırakılır.
  const orta = strips?.[0]?.[0] ? [0, 1, 2].map((c) => { const d = strips[0]![0]!; let q = 0; for (let i = c; i < d.length; i += 4) q += d[i]!; return q / (d.length / 4); }) : null;
  list.forEach((draw, k) => {
    const R = rng((k + 1) / 97); let amp = 0, grain = 1; a.fillStyle = '#eee'; a.fillRect(0, 0, unit, unit); m.fillStyle = '#fff'; m.fillRect(0, 0, unit, unit);
    draw((x, y, w, h, c, q = WALL) => { a.fillStyle = c; a.fillRect(x, y, w, h); m.fillStyle = `rgb(${q},${q},${q})`; m.fillRect(x, y, w, h); }, R, unit, (n, g = 1) => { amp = n; grain = g; });
    const A = a.getImageData(0, 0, S, S).data, M = m.getImageData(0, 0, S, S).data, soft = Float32Array.from({ length: 4096 }, () => R() - 0.5), oct = (x: number, y: number, n: number, off: number) => { const gx = (x / S) * n, gy = (y / S) * n, ix = Math.floor(gx), iy = Math.floor(gy), sm = (t: number) => t * t * (3 - 2 * t), u = sm(gx - ix), v = sm(gy - iy), q = (i: number, j: number) => soft[((j % n) * 61 + (i % n) * 17 + off) & 4095]!; return (q(ix, iy) * (1 - u) + q(ix + 1, iy) * u) * (1 - v) + (q(ix, iy + 1) * (1 - u) + q(ix + 1, iy + 1) * u) * v; };
    const noise = new Float32Array(S * S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) noise[y * S + x] = oct(x, y, 4, 0) * 0.9 + oct(x, y, 11, 99) * 0.55 + oct(x, y, 32, 711) * 0.4 + (soft[(x * 1597 + y * 2851 + ((x * y) >> 3)) & 4095]!) * (grain > 1 ? 0.45 : 0.8);
    for (let i = 0; i < S * S; i++) { const g = M[i * 4]!, l = (A[i * 4]! + A[i * 4 + 1]! + A[i * 4 + 2]!) / 765; H[i] = g < 60 ? 0 : (g < 200 ? 0.3 : 0.62) + l * 0.42 + noise[i]! * amp * 0.0035; }
    blur(H, B, Math.max(2, Math.round(S / 46)));
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x, o = ((S - 1 - y) * S + x + k * S * S) * 4, code = M[i * 4]!, pi = strips && code >= FOTO && code < FOTO + 20 ? code - FOTO : -1, glass = M[i * 4]! < 60, d = glass ? 0 : noise[i]! * amp * 1.5, ao = Math.max(0.35, Math.min(1, 1 - Math.max(0, B[i]! - H[i]!) * (glass ? 0.7 : 1.15))), nx = (H[y * S + W(x - 1)]! - H[y * S + W(x + 1)]!) * bump, ny = (H[W(y + 1) * S + x]! - H[W(y - 1) * S + x]!) * bump, l = Math.hypot(nx, ny, 1);
      for (let c = 0; c < 3; c++) out[o + c] = Math.max(0, Math.min(255, A[i * 4 + c]! + d)); out[o + 3] = M[i * 4]!; rel[o] = 127.5 + (nx / l) * 127; rel[o + 1] = 127.5 + (ny / l) * 127; rel[o + 2] = ao * 255; rel[o + 3] = Math.max(0, Math.min(255, 215 - noise[i]! * 60));
      if (pi >= 0) { const C = strips![0]![pi]!, N = strips![1]![pi]!, j = i * 4; const m = pi === 0 && sakin < 1 ? orta : null; for (let c = 0; c < 3; c++) out[o + c] = m ? m[c]! + (C[j + c]! - m[c]!) * sakin : C[j + c]!; out[o + 3] = 255; const ex = nx * 0.8 + (N[j]! - 127.5) / 127, ey = ny * 0.8 + (N[j + 1]! - 127.5) / 127, e = Math.hypot(ex, ey, 1); rel[o] = 127.5 + (ex / e) * 127; rel[o + 1] = 127.5 + (ey / e) * 127; rel[o + 3] = N[j + 2]!; }
    }
  });
  const tex = (d: Uint8Array<ArrayBuffer>, srgb: boolean) => { const t = new THREE.DataArrayTexture(d, S, S, list.length); t.format = THREE.RGBAFormat; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t; }; return { map: tex(out, true), rel: tex(rel, false) };
}

/** Fotoğraf varsa onu koyar, yoksa elle çizer. */
const or = (i: number, d: Draw): Draw => (r, R, S, n) => { if (PHOTO) r(0, 0, S, S, '#e0e0e0', FOTO + i); else d(r, R, S, n); };
const stone = (rows: number, cols: number, tone = 232): Draw => (r, R, S, n) => { if (PHOTO) { r(0, 0, S, S, '#e0e0e0', FOTO + 1); return; } const h = S / rows, w = S / cols; r(0, 0, S, S, '#b9b0a2'); for (let j = 0; j < rows; j++) for (let i = -1; i < cols; i++) { const v = tone + (R() - 0.5) * 34, o = j % 2 ? w / 2 : 0; const c = `rgb(${v},${v - 2},${v - 6})`; r(i * w + o + 1, j * h + 1, w - 2, h - 2, c); if (i === -1 && o) r(S - w / 2 + 1, j * h + 1, w / 2 - 1, h - 2, c); } n(16); };
const plaster: Draw = (r, _R, S, n) => { if (PHOTO) { r(0, 0, S, S, '#e0e0e0', FOTO); return; } r(0, 0, S, S, '#ededeb'); n(12, 2); };
function pane(r: Paint, x: number, y: number, w: number, h: number, frame: string, cols: number, rows = 1, glass = '#46545e') { r(x, y, w, h, frame, OWN); const f = 5, cw = (w - f) / cols, ch = (h - f) / rows; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { r(x + f + i * cw, y + f + j * ch, cw - f, ch - f, glass, GLASS); r(x + f + i * cw, y + f + j * ch, (cw - f) * 0.35, ch - f, '#b9b6ab', OWN); } }
const sill = (r: Paint, x: number, y: number, w: number) => { r(x - 5, y, w + 10, 7, '#d8d4cc', OWN); r(x - 3, y + 7, w + 6, 5, '#9d978d'); };

const FACADE: Draw[] = [
  plaster, stone(8, 4),
  (r, R, S, n) => { stone(8, 4)(r, R, S, n); r(72, 40, 112, 178, '#cfc5b2'); r(80, 34, 96, 12, '#d9cfbc'); pane(r, 82, 52, 92, 158, '#5d4028', 2, 3); r(74, 210, 108, 9, '#e2d8c6'); for (let i = 0; i < 5; i++) r(86 + i * 19, 130, 3, 80, '#33302c', OWN); },
  (r, R, S, n) => { plaster(r, R, S, n); pane(r, 66, 62, 124, 120, '#e8e8e4', 2); sill(r, 66, 182, 124); r(0, 246, S, 6, '#dadad6'); },
  (r, R, S, n) => { plaster(r, R, S, n); r(62, 52, 132, 14, '#c9c9c4', OWN); pane(r, 66, 66, 124, 116, '#7a5a3c', 2); for (let i = 0; i < 7; i++) r(66, 66 + i * 6, 124, 5, i % 2 ? '#c4c0b4' : '#d2cec2', OWN); sill(r, 66, 182, 124); for (let i = 0; i < 9; i++) r(70 + i * 14, 108, 2, 74, '#4a4844', OWN); },
  (r, R, S, n) => { plaster(r, R, S, n); pane(r, 22, 46, 84, 202, '#ecece8', 1, 2); pane(r, 126, 62, 104, 118, '#ecece8', 2); sill(r, 126, 180, 104); r(0, 0, S, 9, '#d6d6d0'); },
  (r, R, S, n) => { plaster(r, R, S, n); r(0, 52, S, 140, '#cdccc8'); pane(r, 6, 62, 244, 118, '#dcdcd8', 4); r(0, 184, S, 6, '#aaa9a4'); },
  (r, _R, S, n) => { r(0, 0, S, S, '#5b666c', OWN); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) r(i * 128 + 3, j * 170 + 3, 122, j ? 80 : 162, j ? '#3a4b57' : '#54707f', GLASS); n(3); },
  (r, _R, S, n) => { r(0, 0, S, S, '#d9d6cf'); r(0, 0, S, 62, '#6a6660', OWN); r(8, 66, 240, 190, '#3c3c3c', OWN); r(14, 72, 104, 178, '#6d7f86', GLASS); r(126, 72, 56, 184, '#4e5c62', GLASS); r(190, 72, 52, 178, '#6d7f86', GLASS); r(8, 238, 110, 18, '#4a4540', OWN); r(186, 238, 62, 18, '#4a4540', OWN); r(130, 160, 3, 26, '#c8c8c8', OWN); n(6); },
  (r, _R, S, n) => { r(0, 0, S, S, '#d5d2ca'); r(0, 0, S, 62, '#8d8a84', OWN); r(10, 62, 236, 22, '#8a8f92', OWN); for (let y = 84; y < 252; y += 9) { r(10, y, 236, 6, '#a9adae', OWN); r(10, y + 6, 236, 3, '#7f8486', OWN); } r(114, 236, 28, 6, '#44484a', OWN); n(10, 2); },
  (r, R, S, n) => { plaster(r, R, S, n); r(86, 58, 84, 198, '#5b4a3a', OWN); for (let i = 0; i < 2; i++) { r(92 + i * 38, 90, 34, 70, '#584838', OWN); r(96 + i * 38, 96, 26, 58, '#3b464c', GLASS); r(92 + i * 38, 168, 34, 80, '#6b5745', OWN); } r(80, 50, 96, 8, '#cfccc4'); r(20, 110, 38, 52, '#46545e', GLASS); },
  (r, R, S, n) => { stone(8, 4)(r, R, S, n); r(66, 40, 124, 216, '#c9bea8'); r(82, 30, 92, 12, '#d6ccb8'); r(80, 58, 96, 198, '#54351f', OWN); for (let i = 0; i < 6; i++) r(82 + i * 16, 60, 13, 196, i % 2 ? '#6a4529' : '#5f3d24', OWN); for (let j = 0; j < 3; j++) r(80, 92 + j * 56, 96, 5, '#3a2a1c', OWN); r(126, 58, 4, 198, '#2c1d12', OWN); },
  or(2, (r, R, S, n) => { r(0, 0, S, S, '#d8d6d2'); for (let i = 0; i < 26; i++) r(R() * S, R() * S, 10 + R() * 60, 3 + R() * 22, R() < 0.5 ? '#c8c5c0' : '#e2e0dc'); r(0, 126, S, 3, '#b0ada8'); r(126, 0, 3, S, '#b0ada8'); n(22, 2); }),
  or(3, (r, R, S, n) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const v = 205 + R() * 45; r(i * 32, j * 32, 32, 32, `rgb(${v},${v},${v})`); r(i * 32 + 25, j * 32, 7, 32, '#8c8c8c'); r(i * 32, j * 32 + 26, 32, 6, '#7a7a7a'); r(i * 32 + 8, j * 32, 8, 26, `rgb(${v + 12},${v + 12},${v + 12})`); } n(14); }),
  (r, _R, S, n) => { for (let i = 0; i < 16; i++) { r(i * 16, 0, 8, S, '#e6e6e6'); r(i * 16 + 8, 0, 8, S, '#b4b4b4'); } n(10, 2); },
  (r, _R, S, n) => { r(0, 0, S, S, '#e4e4e2'); for (let i = 0; i < 8; i++) r(i * 32, 0, 3, S, '#bdbdba'); r(0, 126, S, 3, '#c6c6c2'); n(18, 2); },
  (r, _R, S, n) => { r(0, 0, S, S, '#fff'); n(4); },
  (r, R, S, n) => { for (let i = 0; i < 8; i++) { const v = 200 + R() * 40; r(i * 32, 0, 30, S, `rgb(${v},${v},${v})`); r(i * 32 + 30, 0, 2, S, '#666'); } n(16); },
  or(4, (r, R, S, n) => { stone(6, 3, 220)(r, R, S, n); for (let i = 0; i < 30; i++) r(R() * S, R() * S, 3 + R() * 9, 2 + R() * 7, R() < 0.6 ? '#a39a8a' : '#cfc7b8'); n(30, 2); }),
  (r, R, S, n) => { r(0, 0, S, S, '#3c3c3c'); for (let i = 0; i < 2600; i++) { const x = R() * S, y = R() * S, w = 4 + R() * 7, h = 3 + R() * 5, v = 70 + (i / 2600) * 95 + R() * 75; for (const a of [0, -S]) for (const b of [0, -S]) if (x + w + a > 0 && y + h + b > 0) { r(x + a, y + b, w, h, `rgb(${v},${v},${v * 0.86})`); r(x + a + 1, y + b + h, w - 1, 1, '#4a4a4a'); } } n(26, 1); },
];

/** Zemin katmanları shared/types.ts içindeki G sırasında; yanında dokunun metre cinsinden boyu. */
export const GROUND_SCALE = () => (PHOTO ? [4, 2, 2.4, 3.2, 2.2, 2.7, 2, 8, 2, 1.5, 4, 1, 4] : [5, 1.6, 1.6, 7, 4, 2.4, 2.5, 8, 2, 1, 7, 1, 9]);
const flat = (c: string, a: number, g = 1): Draw => (r, _R, S, n) => { r(0, 0, S, S, c, OWN); n(a, g); };
const GROUND: Draw[] = [
  (r, R, S, n) => { r(0, 0, S, S, '#5a5a5b', OWN); for (let i = 0; i < 5; i++) r(R() * S, R() * S, 20 + R() * 70, 14 + R() * 50, R() < 0.5 ? '#545455' : '#5f5f5f', OWN); let x = S * 0.3; for (let y = 0; y < S; y += 4) { x += (R() - 0.5) * 7; r(x, y, 1.5, 4, '#434344', OWN); } n(11); },
  (r, R, S, n) => { r(0, 0, S, S, '#6d665c', OWN); const q = S / 8; for (let j = 0; j < 8; j++) for (let i = -1; i < 8; i++) { const v = 142 + R() * 34, o = j % 2 ? q / 2 : 0, c = `rgb(${v},${v - 7},${v - 18})`; r(i * q + o + 1.5, j * q + 1.5, q - 3, q - 3, c, OWN); if (i < 0 && o) r(S - q / 2 + 1.5, j * q + 1.5, q / 2 - 1.5, q - 3, c, OWN); } n(16); },
  (r, R, S, n) => { r(0, 0, S, S, '#85817a', OWN); const q = S / 4; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const v = 166 + R() * 18; r(i * q + 1, j * q + 1, q - 2, q - 2, `rgb(${v},${v - 4},${v - 11})`, OWN); } n(14); },
  (r, R, S, n) => { r(0, 0, S, S, '#a89c88', OWN); for (let i = 0; i < 40; i++) r(R() * S, R() * S, 8 + R() * 60, 6 + R() * 34, ['#a19480', '#b0a591', '#a69a87', '#9a8f7e'][i % 4]!, OWN); n(17, 2); },
  (r, R, S, n) => { r(0, 0, S, S, '#5f7239', OWN); for (let i = 0; i < 1500; i++) r(R() * S, R() * S, 1.5, 3 + R() * 7, ['#6c8042', '#53662f', '#7a8a4c', '#5a6e36'][i % 4]!, OWN); n(26); },
  (r, R, S, n) => { r(0, 0, S, S, '#8f8778', OWN); const q = S / 4; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const v = ((i + j) % 2 ? 196 : 178) + R() * 12; r(i * q + 1, j * q + 1, q - 2, q - 2, `rgb(${v},${v - 9},${v - 26})`, OWN); } n(12); },
  (r, R, S, n) => { r(0, 0, S, S, '#6f6a64', OWN); for (let i = 0; i < 900; i++) { const v = 90 + R() * 70; r(R() * S, R() * S, 4 + R() * 7, 3 + R() * 6, `rgb(${v},${v - 4},${v - 9})`, OWN); } n(24); },
  flat('#3f5c5a', 8, 4), flat('#dcdad2', 22), flat('#b3afa6', 18),
  (r, R, S, n) => { r(0, 0, S, S, '#a3946f', OWN); for (let i = 0; i < 260; i++) r(R() * S, R() * S, 4 + R() * 26, 3 + R() * 14, ['#96875f', '#b0a27e', '#8d8a5a', '#a89a78'][i % 4]!, OWN); n(34, 2); }, flat('#8d8f92', 10),
  (r, R, S, n) => { r(0, 0, S, S, '#a68c6a', OWN); const q = S / 16; for (let i = 0; i < 16; i++) for (let y = 0; y < S; y += 16) r(i * q + R() * 5, y, 9 + R() * 6, 17, ['#97795a', '#8f7455', '#9c8160'][Math.floor(R() * 3)]!, OWN); for (let i = 0; i < 240; i++) r(R() * S, R() * S, 2 + R() * 7, 2 + R() * 6, R() < 0.4 ? '#c4b190' : R() < 0.6 ? '#8f8f58' : '#86694a', OWN); n(30, 2); },
];
export const facadeTexture = (aniso: number, small: boolean) => layers(small ? 256 : 512, 256, FACADE, aniso, small ? 1.6 : 2.4, PHOTO?.duvar ?? null, 0.38);
export const groundTexture = (aniso: number, small: boolean) => { const P: Record<number, number> = { 0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 9: 7, 10: 8, 12: 9 }; return layers(small ? 256 : 512, 512, PHOTO ? [...GROUND.map((d, i) => (P[i] === undefined ? d : or(P[i]!, d))), or(10, GROUND[0]!), or(11, GROUND[4]!)] : GROUND, aniso, 2.2, PHOTO?.zemin ?? null); };
