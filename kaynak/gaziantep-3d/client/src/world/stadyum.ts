import * as THREE from 'three';
import { F } from './buildings';
import { hash } from './geo';
import { Mesh, type RGB, type V3 } from './mesh';
/**
 * Gaziantep Stadyumu. Yeri, yönü ve dış ölçüsü haritadaki taban izinden; saha 105 x 68 m.
 * Tribün basamakları, çatı, cephe ve giriş yerleri tahmindir, stadyumun birebir kopyası değildir.
 */
export const STAD = { x: 37, z: -6398, y: 907.6, a: 84, b: 106, L: 52.5, W: 34, KAPI: 3.66, UST: 2.44 } as const;
const N = 72, IA = 43, IB = 61.5, OA = 82, OB = 104, KIRMIZI: RGB = [178, 24, 34], SIYAH: RGB = [44, 44, 48], BEYAZ: RGB = [238, 238, 236], BETON: RGB = [176, 174, 170];
const se = (t: number, a: number, b: number): [number, number] => { const c = Math.cos(t), s = Math.sin(t), e = 2 / 2.7; return [a * Math.sign(c) * Math.abs(c) ** e, b * Math.sign(s) * Math.abs(s) ** e]; };
/** t: yön, s: 0 saha kenarı, 1 dış duvar. */
const at = (t: number, s: number): [number, number] => se(t, IA + (OA - IA) * s, IB + (OB - IB) * s);
/** Dört yöndeki tünel dilimleri. */
const tunel = (i: number) => { const k = ((i % (N / 4)) + N / 4) % (N / 4); return k === 0 || k === N / 4 - 1; };
const SIRA: [number, number, number, number][] = []; { let h = 1.15, s = 0.02; for (let i = 0; i < 15; i++) { SIRA.push([s, s + 0.026, h, 0]); s += 0.026; h += 0.44; } s += 0.055; h += 2.6; for (let i = 0; i < 19; i++) { SIRA.push([s, s + 0.0245, h, 1]); s += 0.0245; h += 0.62; } }
export function stadyum() {
  const m = new Mesh(), P = (i: number, s: number, y: number): V3 => { const [x, z] = at((i / N) * Math.PI * 2, s); return [x, y, z]; }, solids: [number[], number, number][] = [], boyu = (i: number, s: number) => { const a = P(i, s, 0), b = P(i + 1, s, 0); return Math.hypot(a[0] - b[0], a[2] - b[2]); };
  const ust = SIRA[SIRA.length - 1]![2], alt = SIRA.filter((q) => !q[3]), yk = SIRA.find((q) => q[3])!;
  for (let i = 0; i < N; i++) {
    const mid = ((i + 0.5) / N) * Math.PI * 2, ic: V3 = [-Math.cos(mid), 0, -Math.sin(mid)], dis: V3 = [-ic[0], 0, -ic[2]], g = tunel(i), blok = Math.floor((i + 1) / 2), renk = (k: number, r: number): RGB => (k ? (r % 7 === 3 ? BEYAZ : blok % 3 ? KIRMIZI : SIYAH) : r % 5 === 2 ? SIYAH : KIRMIZI);
    // zemin halkası: koşu yolu yok, kenar betonu
    m.quad(P(i, 0, 0.02), P(i + 1, 0, 0.02), P(i + 1, 1.02, 0.02), P(i, 1.02, 0.02), F.DAM, BETON, 0, 1, 0, 8, 1, [0, 1, 0]);
    SIRA.forEach(([a, b, h, k], r) => { if (g && !k) return; const u = boyu(i, a) / 7.5, h0 = r && SIRA[r - 1]![3] === k ? SIRA[r - 1]![2] : k ? h - 1.1 : 0.02, c = renk(k, r); m.quad(P(i, a, h0), P(i + 1, a, h0), P(i + 1, a, h), P(i, a, h), F.DUZ, r && SIRA[r - 1]![3] === k ? [120, 118, 116] : BEYAZ, 0, 1, 0, 1, 0.75, ic); m.quad(P(i, a, h), P(i + 1, a, h), P(i + 1, b, h), P(i, b, h), F.DUZ, [150, 148, 145], 0, 1, 0, 1, 0.9, [0, 1, 0]); m.quad(P(i, a + 0.01, h + 0.38), P(i + 1, a + 0.01, h + 0.38), P(i + 1, a + 0.019, h + 0.42), P(i, a + 0.019, h + 0.42), F.SAC, c, 0, u, 0, 0.1, 1, [0, 1, 0]); m.quad(P(i, a + 0.019, h + 0.05), P(i + 1, a + 0.019, h + 0.05), P(i + 1, a + 0.022, h + 0.8), P(i, a + 0.022, h + 0.8), F.SAC, c, 0, u, 0, 1, 0.8, ic); });
    const s1 = alt[alt.length - 1]![1], h1 = alt[alt.length - 1]![2], s2 = yk[0], h2 = yk[2] - 1.1, kat = g ? 4.6 : h1;
    if (!g) { m.quad(P(i, s1, h1), P(i + 1, s1, h1), P(i + 1, s2 + 0.05, h1), P(i, s2 + 0.05, h1), F.DAM, BETON, 0, 1, 0, 1, 1, [0, 1, 0]); m.quad(P(i, s2 + 0.05, h1), P(i + 1, s2 + 0.05, h1), P(i + 1, s2, h2), P(i, s2, h2), F.CAM, [90, 100, 110], 0, 2, 0, 1, 0.8, ic); }
    else m.quad(P(i, s2, h2), P(i + 1, s2, h2), P(i + 1, 1, h2), P(i, 1, h2), F.DUZ, [120, 118, 116], 0, 1, 0, 1, 0.7, [0, -1, 0]);
    for (const d of [0, 1]) if (g && !tunel(i + (d ? 1 : -1))) { const q = i + d, n: V3 = [-Math.sin((q / N) * 6.2832) * (d ? 1 : -1), 0, Math.cos((q / N) * 6.2832) * (d ? 1 : -1)]; for (const [a, b, y] of [...alt.map((r) => [r[0], r[1], r[2]] as const), [s1, 1, h2] as const]) m.quad(P(q, a, 0), P(q, b, 0), P(q, b, y), P(q, a, y), F.DUZ, [196, 192, 186], 0, 1, 0, 1, 0.8, [-n[0], 0, -n[2]]); }
    // dış cephe: altta camlı kat, üstte eğik panolar
    if (!g) m.quad(P(i, 1, -6), P(i + 1, 1, -6), P(i + 1, 1, 0), P(i, 1, 0), F.DUZ, BETON, 0, 1, 0, 1, 0.8, dis), m.quad(P(i, 1, 0), P(i + 1, 1, 0), P(i + 1, 1, 5.4), P(i, 1, 5.4), F.CAM, [150, 160, 168], 0, 3, 0, 1.5, 0.9, dis); else m.quad(P(i, 1, 4.6), P(i + 1, 1, 4.6), P(i + 1, 1, 5.4), P(i, 1, 5.4), F.DUZ, KIRMIZI, 0, 1, 0, 1, 1, dis); void kat;
    for (const [o, dd] of [[1, dis], [0.985, ic]] as const) { const pan = i % 6 < 2 ? KIRMIZI : i % 6 === 3 ? [206, 208, 210] as RGB : BEYAZ; m.quad(P(i, o, 5.4), P(i + 1, o, 5.4), P(i + 1, o + 0.07, ust + 5.5), P(i, o + 0.07, ust + 5.5), dd === dis ? F.SAC : F.DUZ, dd === dis ? pan : [150, 150, 150], 0, 0.75, 0, 3, 0.92, dd); } m.quad(P(i, 1, 5.35), P(i + 1, 1, 5.35), P(i + 1, 1.03, 5.35), P(i, 1.03, 5.35), F.DUZ, SIYAH, 0, 1, 0, 1, 1, [0, -1, 0]);
    m.quad(P(i, 0.965, ust), P(i + 1, 0.965, ust), P(i + 1, 1.04, ust), P(i, 1.04, ust), F.DUZ, BETON, 0, 1, 0, 1, 1, [0, 1, 0]);
    // çatı: dıştan içe yükselen ince halka, uçta aydınlatma kuşağı
    const y0 = ust + 5.5, y1 = ust + 9.5, y2 = ust + 8.8; m.quad(P(i, 1.07, y0), P(i + 1, 1.07, y0), P(i + 1, 0.34, y1), P(i, 0.34, y1), F.SAC, BEYAZ, 0, 1, 0, 1, 1, [0, 1, 0]); m.quad(P(i, 1.07, y0 - 0.35), P(i + 1, 1.07, y0 - 0.35), P(i + 1, 0.34, y2), P(i, 0.34, y2), F.DUZ, [196, 198, 200], 0, 1, 0, 1, 0.8, [0, -1, 0]); m.quad(P(i, 1.07, y0 - 0.35), P(i + 1, 1.07, y0 - 0.35), P(i + 1, 1.07, y0), P(i, 1.07, y0), F.DUZ, KIRMIZI, 0, 1, 0, 1, 1, dis); m.quad(P(i, 0.34, y2), P(i + 1, 0.34, y2), P(i + 1, 0.34, y1), P(i, 0.34, y1), F.DUZ, KIRMIZI, 0, 1, 0, 1, 1, ic);
    if (i % 3 === 0) { const a = P(i, 1.0, 0), dx = -ic[0], dz = -ic[2]; for (let k = 0; k < 9; k++) { const s = 1.03 - k * 0.075, p = P(i, s, 0), y = y0 - 0.9 + (y2 - y0) * ((1.07 - s) / 0.73); m.box(p[0], y, p[2], dx, dz, 1.6, 0.34, 0.14, F.DUZ, [150, 154, 158]); } void a; }
    if (!g) solids.push([[...xz(P(i, 0, 0)), ...xz(P(i + 1, 0, 0)), ...xz(P(i + 1, 1, 0)), ...xz(P(i, 1, 0))], -6, ust + 5]);
  }
  // kaleler, yedek kulübeleri, köşe bayrakları
  for (const e of [-1, 1]) { const z = e * STAD.L; for (const s of [-1, 1]) { m.box(s * (STAD.KAPI + 0.06), 0.05, z, 1, 0, 0.06, STAD.UST + 0.1, 0.06, F.DUZ, BEYAZ); m.box(s * (STAD.KAPI + 0.06), 0.05, z + e * 1.9, 1, 0, 0.03, 1.7, 0.03, F.DUZ, BEYAZ); solids.push([[s * 3.66, z - 0.06, s * 3.8, z - 0.06, s * 3.8, z + e * 2, s * 3.66, z + e * 2], -1, 2.4]); } m.box(0, STAD.UST + 0.03, z, 1, 0, STAD.KAPI + 0.12, 0.12, 0.06, F.DUZ, BEYAZ); solids.push([[-3.7, z + e * 1.9, 3.7, z + e * 1.9, 3.7, z + e * 2.05, -3.7, z + e * 2.05], -1, 2]);
    for (const s of [-1, 1]) { m.box(s * STAD.W, 0.05, z, 1, 0, 0.02, 1.5, 0.02, F.DUZ, [240, 220, 60]); m.box(s * STAD.W - s * 0.2, 1.2, z, 1, 0, 0.2, 0.3, 0.012, F.DUZ, KIRMIZI); }
    const zb = e * 11; m.box(-STAD.W - 3.6, 0.05, zb, 1, 0, 0.5, 0.45, 5, F.DUZ, KIRMIZI); m.box(-STAD.W - 4.2, 0.05, zb, 1, 0, 0.06, 2.2, 5.2, F.CAM, [150, 170, 185]); m.box(-STAD.W - 3.5, 2.2, zb, 1, 0, 0.9, 0.08, 5.3, F.DUZ, BEYAZ); solids.push([[-38.3, zb - 5.2, -36.9, zb - 5.2, -36.9, zb + 5.2, -38.3, zb + 5.2], -1, 2.3]); }
  return { mesh: m, solids, ust };
}
const xz = (p: V3): [number, number] => [p[0], p[2]];
/** Kale ağları: çizgi doku. */
export function aglar() { const p: number[] = [], uv: number[] = [], q = (a: V3, b: V3, c: V3, d: V3, u: number, v: number) => { p.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(0, 0, u, 0, u, v, 0, 0, u, v, 0, v); }; for (const e of [-1, 1]) { const z = e * STAD.L, k = STAD.KAPI, B = z + e * 1.9, h = STAD.UST; q([-k, 0, B], [k, 0, B], [k, 1.75, B], [-k, 1.75, B], 30, 7); q([-k, 1.75, B], [k, 1.75, B], [k, h, z], [-k, h, z], 30, 8); for (const s of [-1, 1]) q([s * k, 0, z], [s * k, 0, B], [s * k, 1.75, B], [s * k, h, z], 8, 8); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; }
/** Çim ve çizgiler tek dokuda. Uzun kenar z ekseninde. */
export function cim() {
  const S = 18, W = (STAD.W + 5) * 2, L = (STAD.L + 5) * 2, c = document.createElement('canvas'); c.width = W * S; c.height = L * S; const g = c.getContext('2d')!, X = (x: number) => (x + W / 2) * S, Z = (z: number) => (z + L / 2) * S; for (let i = -1; i < 22; i++) { g.fillStyle = i % 2 ? '#6f8f4a' : '#5f8040'; g.fillRect(0, Z(-STAD.L + i * 5.25), c.width, 5.25 * S + 1); }
  for (let i = 0; i < 90000; i++) { g.fillStyle = hash(i, 1) < 0.5 ? 'rgba(20,50,10,.16)' : 'rgba(150,180,90,.12)'; g.fillRect(hash(i, 2) * c.width, hash(i, 3) * c.height, 2, 3 + hash(i, 4) * 5); }
  g.strokeStyle = g.fillStyle = '#f2f4ee'; g.lineWidth = 0.13 * S; const R = (x: number, z: number, w: number, h: number) => g.strokeRect(X(x), Z(z), w * S, h * S), A = (x: number, z: number, r: number, a = 0, b = 6.2832) => { g.beginPath(); g.arc(X(x), Z(z), r * S, a, b); g.stroke(); }, D = (x: number, z: number) => { g.beginPath(); g.arc(X(x), Z(z), 0.14 * S, 0, 7); g.fill(); }; R(-34, -52.5, 68, 105); g.beginPath(); g.moveTo(X(-34), Z(0)); g.lineTo(X(34), Z(0)); g.stroke(); A(0, 0, 9.15); D(0, 0);
  for (const e of [-1, 1]) { const b = e < 0 ? -52.5 : 52.5 - 16.5; R(-20.16, b, 40.32, 16.5); R(-9.16, e < 0 ? -52.5 : 47, 18.32, 5.5); D(0, e * 41.5); const q = Math.acos(5.5 / 9.15), m = e < 0 ? Math.PI / 2 : -Math.PI / 2; A(0, e * 41.5, 9.15, m - q, m + q); for (const s of [-1, 1]) { const o = s < 0 ? (e < 0 ? 0 : -Math.PI / 2) : e < 0 ? Math.PI / 2 : Math.PI; A(s * 34, e * 52.5, 1, o, o + Math.PI / 2); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { geo: new THREE.PlaneGeometry(W, L).rotateX(-Math.PI / 2), t };
}
/** Koltuktaki taraftarlar: uzaktan okunacak kadar yalın gövdeler. Yer ve renk tohumdan. */
export function taraftar(n: number): [number, number, number, number, number][] { const o: [number, number, number, number, number][] = []; for (let k = 0; o.length < n && k < n * 4; k++) { const i = Math.floor(hash(k, 5.1) * N), r = SIRA[Math.floor(hash(k, 7.7) * SIRA.length)]!; if (tunel(i) && !r[3]) continue; if (hash(Math.floor(i / 2), r[3] + 3) < 0.3) continue; const t = ((i + 0.1 + 0.8 * hash(k, 9.9)) / N) * Math.PI * 2, [x, z] = at(t, r[0] + 0.014); o.push([x, r[2] + 0.4, z, Math.atan2(-x / IA, -z / IB), hash(k, 2.2)]); } return o; }
