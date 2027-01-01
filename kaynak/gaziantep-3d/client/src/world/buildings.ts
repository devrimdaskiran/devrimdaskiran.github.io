import earcut from 'three/src/extras/lib/earcut.js';
import type { Building } from '../../../shared/types';
import { clamp, hash, obb, rng } from './geo';
import { Mesh, type RGB, type V3 } from './mesh';
import type { Front } from './stalls';

/** Cephe dokusu katmanları, textures.ts ile aynı sıra. */
export const F = { SIVA: 0, TAS: 1, TASPEN: 2, PEN: 3, KEPPEN: 4, BALKON: 5, SERIT: 6, CAM: 7, VITRIN: 8, KEPENK: 9, KAPI: 10, TASKAPI: 11, DAM: 12, KIREMIT: 13, SAC: 14, KUBBE: 15, DUZ: 16, AHSAP: 17, KALE: 18 } as const;
export interface Sign { x: number; y: number; z: number; nx: number; nz: number; w: number; name: string; kind: string; /** Yarı yükseklik; verilmezse dükkân tabelası. */ h?: number }
/** Oyunun binaya dair bildiği: çarpışma, kamera ve bilgi kutusu bunu kullanır. */
export interface Solid { p: number[]; bb: [number, number, number, number]; y: number; top: number; f: number; s: 0 | 1 | 2; h: number; k: Building['k']; n: string; m: boolean }

const TAS: RGB[] = [[226, 205, 168], [217, 194, 155], [232, 214, 181], [208, 186, 150], [221, 203, 172]];
/** Sıva renkleri: Antep apartmanlarında görülen beyaz, krem, gri, somon, fıstık yeşili, mavi, sarı, kiremit. Hangi binanın hangi renk olduğu tahmindir. */
const SIVA: RGB[] = [[246, 245, 240], [246, 245, 240], [240, 232, 212], [232, 214, 178], [236, 196, 160], [226, 168, 140], [206, 128, 100], [242, 222, 168], [234, 206, 140], [198, 212, 176], [158, 184, 148], [184, 208, 220], [138, 172, 196], [214, 216, 216], [176, 182, 186], [136, 142, 148], [232, 200, 200], [206, 176, 190], [214, 204, 186], [188, 168, 142]];
/** Apartmanın ikinci rengi: balkon, kat bandı ve düşey şeritte. */
const VURGU: RGB[] = [[150, 62, 46], [196, 104, 52], [60, 92, 122], [74, 108, 84], [92, 96, 102], [246, 244, 238], [214, 158, 62], [118, 74, 62], [52, 60, 70]];
const DAMLAR: RGB[] = [[176, 174, 170], [150, 152, 154], [206, 206, 202], [188, 176, 156], [168, 112, 92], [126, 130, 132], [142, 158, 142], [226, 226, 222]];
const TENTE: RGB[] = [[150, 34, 32], [34, 84, 60], [36, 62, 112], [190, 140, 40], [120, 60, 36], [230, 226, 215]];
const WHITE: RGB = [235, 235, 232], GREY: RGB = [150, 150, 148], DARK: RGB = [70, 68, 66];

export function build(list: Building[], gba: number[], cx: number, cz: number, H: (x: number, z: number) => number): { base: Mesh; fine: Mesh; signs: Sign[]; solids: Solid[]; fronts: Front[]; flags: [number, number, number][]; doors: Sign[] } {
  const flags: [number, number, number][] = [], base = new Mesh(), fine = new Mesh(), signs: Sign[] = [], doors: Sign[] = [], solids: Solid[] = [], fronts: Front[] = [];
  list.forEach((b, bi) => {
    if (b.k === 'ozel') return; // elle kurulan yapı, landmarks.ts
    const p = b.p.map((v) => v / 10), n = p.length, R = rng(hash(cx * 977 + b.p[0]!, cz * 1231 + b.p[1]!)), h0 = gba[bi] ?? 0; let f = b.f, s = b.s;
    if (s === 2 && h0 > 0) { f = clamp(Math.round(h0 / 3.15), 1, 25); s = 1; }
    const box = obb(p), stone = b.k === 'tas' || b.k === 'cami', shop = !!b.c && b.k !== 'cami' && b.k !== 'kamu', fh = b.k === 'hangar' ? 4 : stone ? 3.4 : 3.1, g0 = b.k === 'cami' ? 0 : shop ? 3.9 : fh, slope = b.t - b.y, gf = slope < 1.3 ? b.t + 0.05 : b.y + slope * (shop ? 0.22 : 0.45);
    if (b.k === 'cami') f = 1; const top = b.k === 'cami' ? gf + clamp(4.5 + Math.sqrt(box.area) * 0.16, 5, 9) : gf + g0 + (f - 1) * fh, raw = (stone ? TAS : SIVA)[Math.floor(R() * (stone ? TAS : SIVA).length)]!, big = b.q === 1 && box.area > 260, hosp = b.q === 2, tint: RGB = big ? [226, 212, 184] : hosp ? [236, 238, 238] : raw;
    const mall = /\bAVM\b|alışveriş m|Forum Gaziantep|Primemall|Prime Cadde|Sankopark/i.test(b.n ?? ''), flat = b.k === 'ev' && !stone, acc = flat && R() < 0.62 ? VURGU[Math.floor(R() * VURGU.length)]! : null;
    const glass = mall || b.k === 'ticari' || (b.k === 'kamu' && f > 5 && !big && !hosp) || (b.k === 'ev' && f > 6 && box.area > 500 && R() < 0.35), blank = stone || big ? F.TAS : F.SIVA;
    const up = b.k === 'cami' ? F.TASPEN : b.k === 'hangar' ? F.SIVA : glass ? F.CAM : hosp ? (f > 2 ? F.SERIT : F.PEN) : big ? (f > 6 ? F.SERIT : F.TASPEN) : b.k === 'tas' ? F.TASPEN : f >= 4 ? [F.BALKON, F.SERIT, F.PEN][Math.floor(R() * 3)]! : [F.PEN, F.KEPPEN, F.PEN][Math.floor(R() * 3)]!;
    const bayW = up === F.SERIT || up === F.CAM ? 3.6 : up === F.TASPEN ? 2.7 : 3.1, by = new Map<number, { name: string; kind: string }[]>(); for (const d of b.d ?? []) { const l = by.get(d[0]) ?? []; l.push({ name: d[1], kind: d[2] }); by.set(d[0], l); }
    const pitched = (b.r === 1 || b.r === 2) && box.fill > 0.86, par = pitched ? 0 : b.k === 'hangar' ? 0.4 : 0.85, foot = b.y - 0.7;
    let area = 0; for (let i = 0; i < n; i += 2) area += p[i]! * p[(i + 3) % n]! - p[(i + 2) % n]! * p[i + 1]!; const o = area > 0 ? 1 : -1;
    let longest = -1, ll = 0; for (let i = 0; i < n; i += 2) { const l = Math.hypot(p[(i + 2) % n]! - p[i]!, p[(i + 3) % n]! - p[i + 1]!); if (b.e[i / 2] === '2' && l > ll) { ll = l; longest = i / 2; } } if (longest < 0 && (b.q || mall)) for (let i = 0; i < n; i += 2) { const l = Math.hypot(p[(i + 2) % n]! - p[i]!, p[(i + 3) % n]! - p[i + 1]!); if (b.e[i / 2] !== '0' && l > ll) { ll = l; longest = i / 2; } }
    for (let i = 0; i < n; i += 2) {
      const e = i / 2, ax = p[i]!, az = p[i + 1]!, bx = p[(i + 2) % n]!, bz = p[(i + 3) % n]!, L = Math.hypot(bx - ax, bz - az); if (L < 0.05) continue;
      const dx = (bx - ax) / L, dz = (bz - az) / L, N: V3 = [dz * o, 0, -dx * o], kind = b.e[e], open = kind !== '0' && L > 1.7, bays = Math.max(1, Math.round(L / bayW)), wall = (y0: number, y1: number, lay: number, u: number, v0: number, v1: number, ao = 1, c = tint) => base.quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], lay, c, 0, u, v0, v1, ao, N);
      const plain = L / 3;
      wall(foot, gf, blank, plain, 0, (gf - foot) / 3, 0.7);
      if (b.k === 'cami') { wall(gf, top, open ? F.TASPEN : F.TAS, open ? Math.max(1, Math.round(L / 3.4)) : plain, 0, open ? 1 : (top - gf) / 3, 0.85); wall(top, top + 0.7, F.TAS, plain, 0, 0.23); continue; }
      const street = kind === '2', own = by.get(e); if ((b.q || mall) && e === longest && L > 2.4) doors.push({ x: (ax + bx) / 2 + N[0] * (L > 6 ? (big || hosp ? (box.area > 700 ? 5 : 3.2) : 2) + 0.6 : 0.3), y: gf, z: (az + bz) / 2 + N[2] * (L > 6 ? (big || hosp ? (box.area > 700 ? 5 : 3.2) : 2) + 0.6 : 0.3), nx: N[0], nz: N[2], w: 2, name: b.n ?? '', kind: mall ? 'avm' : hosp ? 'hastane' : b.q === 3 ? 'okul' : 'resmi' });
      if (!open) wall(gf, top, blank, plain, 0, (top - gf) / 3, 0.8);
      else {
        if (street && shop && L > 2.6) {   // dükkân sırası
          const m = Math.max(own?.length ?? 0, Math.max(1, Math.round(L / 3.9))), w = L / m;
          for (let k = 0; k < m; k++) {
            const q = own?.[k], at = (t: number, y: number): V3 => [ax + dx * w * (k + t), y, az + dz * w * (k + t)], lay = q || R() < 0.45 ? F.VITRIN : F.KEPENK; base.quad(at(0, gf), at(1, gf), at(1, gf + g0), at(0, gf + g0), lay, tint, tema(q?.name ?? '', q?.kind ?? '', ax + k * 7.3), tema(q?.name ?? '', q?.kind ?? '', ax + k * 7.3) + 1, 0, 1, 0.85, N);
            if (lay === F.VITRIN) fronts.push({ x: ax + dx * w * (k + 0.5), y: gf, z: az + dz * w * (k + 0.5), dx, dz, nx: N[0], nz: N[2], w: Math.min(w, 5.5), name: q?.name ?? '', kind: q?.kind ?? '' });
            if (q) signs.push({ x: ax + dx * w * (k + 0.5) + N[0] * 0.16, y: gf + g0 - 0.52, z: az + dz * w * (k + 0.5) + N[2] * 0.16, nx: N[0], nz: N[2], w: Math.min(w * 0.94, 5.5), name: q.name, kind: q.kind });
            if (q && R() < 0.5) { const c = TENTE[Math.floor(R() * TENTE.length)]!, y = gf + g0 - 1.02, D = 1.25, a = at(0.04, y), d = at(0.96, y), a1: V3 = [a[0] + N[0] * D, y - 0.45, a[2] + N[2] * D], d1: V3 = [d[0] + N[0] * D, y - 0.45, d[2] + N[2] * D]; fine.quad(a1, d1, d, a, F.DUZ, c, 0, 1, 0, 1, 1, [0, 1, 0]); fine.quad(a1, d1, d, a, F.DUZ, c, 0, 1, 0, 1, 0.55, [0, -1, 0]); fine.quad([a1[0], a1[1] - 0.22, a1[2]], [d1[0], d1[1] - 0.22, d1[2]], d1, a1, F.DUZ, c, 0, 1, 0, 1, 0.8, N); }
          }
        } else if (b.k === 'hangar') { const m = Math.max(1, Math.round(L / 5)); wall(gf, gf + g0, street ? F.KEPENK : F.SIVA, street ? m : plain, 0, street ? 1 : g0 / 3, 0.85); }
        else {
          const door = e === longest ? Math.floor(R() * bays) : -1, w = L / bays, lay = up === F.CAM ? F.CAM : stone ? F.TASPEN : street ? F.KEPPEN : up;
          for (let k = 0; k < bays; k++) { const lk = k === door ? (stone ? F.TASKAPI : F.KAPI) : lay, A = (t: number, y: number): V3 => [ax + dx * w * (k + t), y, az + dz * w * (k + t)]; if (k !== door && (door >= 0)) { base.quad(A(0, gf), A(1, gf), A(1, gf + g0), A(0, gf + g0), lk, tint, k, k + 1, 0, 1, 0.8, N); } else if (k === door) base.quad(A(0, gf), A(1, gf), A(1, gf + g0), A(0, gf + g0), lk, tint, 0, 1, 0, 1, 0.8, N); }
          if (door < 0) wall(gf, gf + g0, lay, bays, 0, 1, 0.8);
        }
        if (f > 1) wall(gf + g0, top, up, bays, 0, f - 1);
        if (acc && !glass && f >= 3 && L > 7) { const w = L / bays, style = Math.floor(hash(b.p[0]!, b.p[1]!) * 3), X = (t: number, d: number): [number, number] => [ax + dx * t + N[0] * d, az + dz * t + N[2] * d]; if (style < 2) for (const t of style ? [0.3, L - 0.3] : Array.from({ length: Math.max(0, bays - 1) }, (_, k) => w * (k + 1)).filter((_, k) => k % 2 === 0)) { const [x, z] = X(t, 0.07); base.box(x, gf + g0, z, dx, dz, style ? 0.3 : 0.17, top + par - gf - g0, 0.08, F.DUZ, acc, F.DUZ); } if (style) for (let k = 0; k < f; k += style === 2 ? 1 : f) { const [x, z] = X(L / 2, 0.06); base.box(x, gf + g0 + k * fh - 0.14, z, dx, dz, L / 2, 0.24, 0.07, F.DUZ, acc); } }
        if (f >= 3 && b.k === 'ev' && !glass && street && L > 5) {   // balkonlar
          const w = L / bays, c = acc ?? (R() < 0.5 ? WHITE : tint), solid = R() < 0.5;
          for (let k = Math.floor(R() * 2); k < bays; k += 2) for (let q = 1; q < f; q++) {
            const x = ax + dx * w * (k + 0.5) + N[0] * 0.55, z = az + dz * w * (k + 0.5) + N[2] * 0.55, y = gf + g0 + (q - 1) * fh, hw = w * 0.46; fine.box(x, y - 0.14, z, dx, dz, hw, 0.16, 0.56, F.DUZ, c);
            if (solid) fine.box(x + N[0] * 0.52, y, z + N[2] * 0.52, dx, dz, hw, 0.95, 0.05, F.DUZ, acc ?? tint); else { fine.box(x + N[0] * 0.52, y + 0.92, z + N[2] * 0.52, dx, dz, hw, 0.05, 0.03, F.DUZ, DARK); for (let r = -4; r <= 4; r++) fine.box(x + N[0] * 0.52 + (dx * hw * r) / 4, y, z + N[2] * 0.52 + (dz * hw * r) / 4, dx, dz, 0.012, 0.93, 0.012, F.DUZ, DARK); }
          }
        }
        if (b.k !== 'hangar' && !glass && !big && !hosp && f > 1 && L > 4 && R() < 0.5) { const k = R() * (L - 2) + 1, y = gf + g0 + Math.floor(R() * (f - 1)) * fh + 0.35; fine.box(ax + dx * k + N[0] * 0.17, y, az + dz * k + N[2] * 0.17, dx, dz, 0.4, 0.55, 0.16, F.DUZ, WHITE); }
      }
      if ((big || hosp) && open && L > 5) {   // kurum cephesi: düşey şeritler, kat silmesi, saçak
        const w = L / bays, c: RGB = big ? [212, 194, 160] : [64, 128, 156], X = (t: number, d: number): [number, number] => [ax + dx * t + N[0] * d, az + dz * t + N[2] * d]; for (let k = 0; k <= bays; k += big ? 1 : 3) { const [x, z] = X(clamp(w * k, 0.35, L - 0.35), 0.14); base.box(x, gf, z, dx, dz, big ? 0.34 : 0.22, top - gf + 0.1, 0.24, big ? F.TAS : F.DUZ, c, F.DUZ, 3); }
        const [mx, mz] = X(L / 2, 0.12); base.box(mx, gf + g0 - 0.12, mz, dx, dz, L / 2 + 0.1, 0.3, 0.2, F.DUZ, big ? [236, 226, 204] : [214, 220, 222]); base.box(mx, top - 0.1, mz, dx, dz, L / 2 + 0.3, 0.55, 0.5, F.DUZ, big ? [236, 226, 204] : [214, 220, 222]); }
      if ((b.q || mall) && e === longest && L > 6) {   // ana giriş: sahanlık, sütunlar, saçak, tabela, bayrak
        const X = (t: number, d: number): [number, number] => [ax + dx * t + N[0] * d, az + dz * t + N[2] * d], W = Math.min(L * 0.36, hosp ? 12 : 8), D = big || hosp ? (box.area > 700 ? 5 : 3.2) : 2, H0 = g0 + (big && f > 2 ? fh * 0.9 : 0.1), m = L / 2, col: RGB = big ? [238, 230, 212] : [226, 230, 232], [sx, sz] = X(m, D / 2); let yer = -1e9; for (const t of [-W, 0, W]) { const q = X(m + t, D + 0.8); yer = Math.max(yer, H(q[0], q[1]) + 0.05); } const giris = mall || Math.max(gf, b.t) - yer > 0.35 || yer - gf > 0.35 ? yer : gf, taban = giris === gf ? Math.max(gf, b.t) : giris; if (giris !== gf) { const q = (t: number, y: number): V3 => { const [x, z] = X(m + t, 0.12); return [x, y, z]; }, w = W * 0.82; base.quad(q(-w, giris + 0.1), q(w, giris + 0.1), q(w, giris + H0), q(-w, giris + H0), F.CAM, [120, 138, 150], 0, Math.max(3, Math.round(w / 1.1)), 0, 1, 1, N); }
        base.box(sx, foot - 1, sz, dx, dz, W + 0.5, taban - foot + 1.12, D / 2 + 0.3, F.DUZ, [200, 192, 178], F.TAS, 3); for (let i = 1; i < 4; i++) { const [x, z] = X(m, D + 0.3 + i * 0.16); base.box(x, foot - 1, z, dx, dz, W + 0.5, taban - foot + 1.12 - i * 0.16, i * 0.16, F.DUZ, [206, 198, 184]); }
        if (L > 9) { const q = Math.max(1, Math.round(W / 2.6)); for (let i = 0; i <= q; i++) { const [x, z] = X(m - W + (2 * W * i) / q, D - 0.35); if (big) base.lathe(x, giris + 0.1, z, [[0.5, 0], [0.5, 0.25], [0.36, 0.45], [0.31, H0 - 0.6], [0.48, H0 - 0.2], [0.48, H0]], 12, F.DUZ, col); else base.lathe(x, giris + 0.1, z, [[0.2, 0], [0.2, H0]], 10, F.DUZ, col); } base.box(sx, giris + 0.1 + H0, sz, dx, dz, W + 0.7, big ? 0.95 : 0.55, D / 2 + 0.35, F.DUZ, hosp ? [196, 44, 44] : col, F.DAM, 3);
          const nn = b.n ?? ''; if (nn) { const sw = Math.min(L * 0.72, clamp(nn.length * (mall ? 0.9 : 0.55), 6, mall ? 30 : 20)), hh = sw / 12.2, up_ = giris + 0.1 + H0 + (big ? 0.95 : 0.55), [x, z] = X(m, top - up_ > hh * 2 + 0.6 ? 0.45 : D + 0.4); signs.push({ x, y: Math.min(up_ + hh + 0.5, Math.max(up_ - 0.45, top - hh)), z, nx: N[0], nz: N[2], w: sw, name: nn.toLocaleUpperCase('tr'), kind: mall ? 'avm' : hosp ? 'hastane' : b.q === 3 ? 'okul' : 'resmi', h: hh }); }
          for (const g of big && box.area > 900 ? [-1, 0, 1] : [0]) { const [x, z] = X(m + W + 3.2 + g * 1.6, D + 1); flags.push([x, b.y, z]); } }
      }
      if (par) { wall(top, top + par, blank, plain, 0, par / 3); base.quad([ax, top, az], [bx, top, bz], [bx, top + par, bz], [ax, top + par, az], F.SIVA, GREY, 0, plain, 0, par / 3, 0.7, [-N[0], 0, -N[2]]); if (open && f > 1) fine.box((ax + bx) / 2 + N[0] * 0.08, top - 0.12, (az + bz) / 2 + N[2] * 0.08, dx, dz, L / 2 + 0.08, 0.22, 0.1, blank, tint, blank, 3); }
    }
    const { cx: ox, cz: oz, ux, uz, a, b: w } = box, Y = b.k === 'cami' ? top : top, P = (s: number, t: number, y: number): V3 => [ox + ux * s - uz * t, y, oz + uz * s + ux * t];
    if (pitched && box.fill < 0.985) {   // girintili taban: çatı duvarları izler, dikdörtgene taşmaz
      const rise = w * (b.r === 1 ? 0.42 : 0.2), lay = b.r === 1 ? F.KIREMIT : F.SAC, c: RGB = b.r === 1 ? [[176, 112, 86], [160, 98, 76], [186, 128, 102]][Math.floor(R() * 3)] as unknown as RGB : [168, 172, 174], S = (x: number, z: number): [number, number] => [(x - ox) * ux + (z - oz) * uz, -(x - ox) * uz + (z - oz) * ux], hy = (t: number) => Y + rise * Math.max(0, 1 - Math.abs(t) / w), q: [number, number][] = []; for (let i = 0; i < n; i += 2) q.push(S(p[i]!, p[i + 1]!));
      for (const g of [1, -1]) { const h: number[] = []; q.forEach(([s0, t0], i) => { const [s1, t1] = q[(i + 1) % q.length]!; if (t0 * g >= 0) h.push(s0, t0); if (t0 * t1 < 0) h.push(s0 + ((s1 - s0) * t0) / (t0 - t1), 0); }); const t = earcut(h, [], 2); for (let i = 0; i < t.length; i += 3) { const v = [0, 1, 2].map((k) => [h[t[i + k]! * 2]!, h[t[i + k]! * 2 + 1]!] as const); base.tri(...(v.map(([a, d]) => P(a, d, hy(d))) as [V3, V3, V3]), lay, c, v.flatMap(([a, d]) => [(a + box.a) / 2, ((w - Math.abs(d)) * Math.hypot(1, rise / w)) / 2])); } }
      q.forEach((m, i) => { const k = q[(i + 1) % q.length]!, e = Math.hypot(k[0] - m[0], k[1] - m[1]); if (e < 0.05) return; const cut: [number, number][] = [m]; if (m[1] * k[1] < 0) cut.push([m[0] + ((k[0] - m[0]) * m[1]) / (m[1] - k[1]), 0]); cut.push(k); const A = P(m[0], m[1], 0), B = P(k[0], k[1], 0), N: V3 = [((B[2] - A[2]) / e) * o, 0, (-(B[0] - A[0]) / e) * o]; for (let j = 0; j + 1 < cut.length; j++) { const a = cut[j]!, d = cut[j + 1]!; if (hy(a[1]) + hy(d[1]) - 2 * Y < 0.02) continue; base.quad(P(a[0], a[1], Y), P(d[0], d[1], Y), P(d[0], d[1], hy(d[1])), P(a[0], a[1], hy(a[1])), blank, tint, 0, e / 3, 0, rise / 6, 0.9, N); } });
    } else if (pitched) {   // kırma ya da beşik çatı
      const E = b.r === 1 ? 0.45 : 0.2, A = a + E, W = w + E, rise = W * (b.r === 1 ? 0.42 : 0.2), y = Y - 0.05, hip = b.r === 1 ? Math.min(A, W) : 0, lay = b.r === 1 ? F.KIREMIT : F.SAC, c: RGB = b.r === 1 ? [[176, 112, 86], [160, 98, 76], [186, 128, 102]][Math.floor(R() * 3)] as unknown as RGB : [168, 172, 174], sl = Math.hypot(W, rise) / 2;
      for (const g of [1, -1]) { const q: V3[] = [P(-A, W * g, y), P(A, W * g, y), P(A - hip, 0, y + rise), P(-A + hip, 0, y + rise)]; base.quad(q[0]!, q[1]!, q[2]!, q[3]!, lay, c, 0, A, 0, sl, 1, [0, 1, 0]); if (hip) base.tri(P(A * g, -W, y), P(A * g, W, y), P((A - hip) * g, 0, y + rise), lay, c, [0, 0, W, 0, W / 2, sl]); else base.tri(P(A * g, -W, y), P(A * g, W, y), P(A * g, 0, y + rise), blank, tint, [0, 0, 1, 0, 0.5, 1], [ux * g, 0, uz * g]); base.quad(P(-A, W * g, y), P(A, W * g, y), P(A, w * g, y), P(-A, w * g, y), F.DUZ, GREY, 0, 1, 0, 1, 0.6, [0, -1, 0]); }
    }
    {
      const t = earcut(p, [], 2), dam: RGB = b.k === 'cami' ? tint : stone ? ([[196, 182, 156], [180, 166, 140], [204, 192, 170]] as RGB[])[Math.floor(R() * 3)]! : DAMLAR[Math.floor(R() * DAMLAR.length)]!; if (!pitched) for (let i = 0; i < t.length; i += 3) { const q = [0, 1, 2].map((k): V3 => [p[t[i + k]! * 2]!, Y, p[t[i + k]! * 2 + 1]!]) as [V3, V3, V3]; base.tri(...q, F.DAM, dam, q.flatMap((v) => [v[0] / 5, v[2] / 5])); }
    }
    if (hosp && !pitched && box.area > 1800 && f > 3 && w > 11) { base.lathe(ox, Y, oz, [[10, 0], [10, 0.5], [0.0005, 0.5]], 32, F.DUZ, [92, 98, 104]); base.lathe(ox, Y + 0.02, oz, [[9, 0.5], [8.4, 0.52], [8.4, 0.5]], 32, F.DUZ, WHITE); for (const g of [-1, 1]) base.box(ox + ux * 2.2 * g, Y + 0.5, oz + uz * 2.2 * g, ux, uz, 0.5, 0.05, 3.6, F.DUZ, WHITE); base.box(ox, Y + 0.5, oz, ux, uz, 2.2, 0.05, 0.5, F.DUZ, WHITE); }
    if (b.k === 'cami') { let L0 = 0, at = -1; for (let i = 0; i < n; i += 2) { const l = Math.hypot(p[(i + 2) % n]! - p[i]!, p[(i + 3) % n]! - p[i + 1]!) * (b.e[i / 2] === '2' ? 1.6 : b.e[i / 2] === '0' ? 0.01 : 1); if (l > L0) { L0 = l; at = i; } } const ax = p[at]!, az = p[at + 1]!, bx = p[(at + 2) % n]!, bz = p[(at + 3) % n]!, l = Math.hypot(bx - ax, bz - az), nx = ((bz - az) / l) * o, nz = (-(bx - ax) / l) * o, mx = (ax + bx) / 2, mz = (az + bz) / 2; doors.push({ x: mx + nx * 0.3, y: gf, z: mz + nz * 0.3, nx, nz, w: 2, name: b.n ?? '', kind: 'cami' }); base.quad([mx + nx * 0.05 - nz * -1.2, gf - 0.1, mz + nz * 0.05 - nx * 1.2], [mx + nx * 0.05 + nz * -1.2, gf - 0.1, mz + nz * 0.05 + nx * 1.2], [mx + nx * 0.05 + nz * -1.2, gf + 3, mz + nz * 0.05 + nx * 1.2], [mx + nx * 0.05 - nz * -1.2, gf + 3, mz + nz * 0.05 - nx * 1.2], F.TASKAPI, tint, 0, 1, 0, 1, 1, [nx, 0, nz]); }
    let high = Y + par;
    if (b.k === 'cami') {
      const r = clamp(w * 0.72, 2.2, 9), lead: RGB = R() < 0.6 ? [150, 158, 160] : [214, 200, 172], dome: [number, number][] = [[r + 0.25, 0], [r + 0.25, r * 0.32], [r, r * 0.34]]; for (let i = 1; i <= 8; i++) { const t = (i / 8) * Math.PI * 0.5; dome.push([Math.max(0.0005, r * Math.cos(t)), r * 0.34 + r * 0.86 * Math.sin(t)]); }
      base.lathe(ox, Y, oz, dome.slice(0, 3), 20, F.TAS, tint, 3); base.lathe(ox, Y, oz, dome.slice(2), 20, F.KUBBE, lead, 4); base.lathe(ox, Y + r * 1.2, oz, [[0.1, 0], [0.06, 0.9], [0.22, 1.05], [0.0005, 1.5]], 6, F.DUZ, [196, 160, 70]); high = Y + r * 1.3;
      let m = P(a - 1.2, w - 1.2, 0), q = 1.02; const H = clamp(17 + r * 1.9, 20, 36); m = [m[0], gf, m[2]];
      base.lathe(m[0], gf - 1, m[2], [[1.6, 0], [1.6, 7], [q, 8.4], [q * 0.94, H * 0.74], [1.5, H * 0.76], [1.55, H * 0.78 + 0.9]], 12, F.TAS, tint, 3); base.lathe(m[0], gf - 1, m[2], [[1.5, H * 0.78], [0.0005, H * 0.78]], 12, F.DAM, tint, 3); base.lathe(m[0], gf - 1, m[2], [[0.8, H * 0.78], [0.78, H * 0.89], [0.98, H * 0.895], [0.0005, H]], 12, F.TAS, lead, 3); base.lathe(m[0], gf - 1 + H, m[2], [[0.06, -0.2], [0.05, 0.8], [0.18, 0.95], [0.0005, 1.3]], 6, F.DUZ, [196, 160, 70]);
    } else if (!pitched && b.k !== 'hangar' && box.area > 35) {   // damdaki su deposu ve güneş kolektörü
      const m = Math.min(4, 1 + Math.floor(box.area / 160)); for (let i = 0; i < m; i++) if (R() < 0.62) { const q = P((R() - 0.5) * a * 1.1, (R() - 0.5) * w * 1.1, 0); if (!inside(q[0], q[2], p)) continue; fine.box(q[0], Y, q[2], 1, 0, 0.45, 1.1, 0.3, F.DUZ, GREY); fine.lathe(q[0], Y + 1.1, q[2], [[0.42, 0], [0.42, 1.1], [0.0005, 1.25]], 8, F.DUZ, R() < 0.6 ? WHITE : [120, 150, 180]); fine.quad([q[0] - 0.95, Y + 0.25, q[2] + 1.9], [q[0] + 0.95, Y + 0.25, q[2] + 1.9], [q[0] + 0.95, Y + 1.35, q[2] + 0.5], [q[0] - 0.95, Y + 1.35, q[2] + 0.5], F.CAM, [90, 100, 120], 0, 1, 0, 1, 1, [0, 1, 0]); }
      if (f > 3 && box.area > 110) fine.box(ox, Y, oz, ux, uz, 1.7, 2.6, 2.1, F.SIVA, tint, F.DAM, 3);
    }
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; const w2 = p.map((v, i) => v + (i % 2 ? cz : cx) * 250); for (let i = 0; i < n; i += 2) { x0 = Math.min(x0, w2[i]!); x1 = Math.max(x1, w2[i]!); z0 = Math.min(z0, w2[i + 1]!); z1 = Math.max(z1, w2[i + 1]!); }
    solids.push({ p: w2, bb: [x0, z0, x1, z1], y: foot, top: high, f, s, h: top - gf, k: b.k, n: b.n ?? '', m: !!b.m });
  });
  return { base, fine, signs, solids, fronts, flags, doors };
}
/** Vitrin içinin türü doku ekseninin tam kısmında taşınır: 32'lik dilim rafta ne olduğunu, kalan o dükkânın tohumunu verir. 0 genel, 1 kuyumcu, 2 yiyecek, 3 kumaş ve giyim, 4 eczane. */
function tema(name: string, kind: string, s: number) { const h = hash(s, name.length + 2.1), t = kind === 'kuyumcu' ? 1 : kind === 'yemek' || /Baklava|Fırın|Market|Kuruyemiş|Baharat|Kasap|Gıda|Künefe/i.test(name) ? 2 : /Giyim|Tekstil|Moda|Ayakkabı|Kundura|Butik|Kumaş|Halı|Kilim|Çeyiz|Gelinlik|Terzi/i.test(name) ? 3 : kind === 'saglik' ? 4 : name ? 0 : [0, 2, 3, 3][Math.floor(h * 4)]!; return t * 32 + Math.floor(hash(s + 3.3, h) * 31); }
function inside(x: number, z: number, p: number[]) { let c = false; for (let i = 0, n = p.length, j = n - 2; i < n; j = i, i += 2) if (p[i + 1]! > z !== p[j + 1]! > z && x < ((p[j]! - p[i]!) * (z - p[i + 1]!)) / (p[j + 1]! - p[i + 1]!) + p[i]!) c = !c; return c; }
