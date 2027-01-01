import type { Region } from '../../../shared/types';
import { inPoly } from '../world/geo';
export interface Hit { name: string; kind: string; x: number; z: number; yaw?: number; w: number; k: string }
/** Türkçe harfler, büyük-küçük harf ve noktalama aramayı bozmasın. */
export const fold = (s: string) => s.toLocaleLowerCase('tr').replace(/[ıİ]/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const KIND: Record<string, string> = { otel: 'Otel', akaryakit: 'Akaryakıt', banka: 'Banka', dukkan: 'İşyeri', yemek: 'Yeme içme', saglik: 'Sağlık', okul: 'Eğitim', muze: 'Müze, kültür', kuyumcu: 'Kuyumcu', cami: 'Cami', yapi: 'Bina' };
export class Places {
  all: Hit[] = [];
  constructor(readonly r: Region) { this.fill(); }
  fill() { const r = this.r; const h = (name: string, kind: string, x: number, z: number, w: number, yaw?: number): Hit => ({ name, kind, x, z, w, yaw, k: fold(name) }); this.all = [...r.spawns.map((s) => h(s.name, 'Önerilen yer', s.x, s.z, 4, s.yaw)), ...r.hoods.map((q) => h(q[0], `${/mahallesi$/i.test(q[0]) ? 'Mahalle' : 'Mahalle, köy'}, ${q[3]}`, q[1], q[2], 3)), ...r.streets.map((q) => h(q[0], 'Cadde, sokak', q[1], q[2], 2)), ...r.places.map((q) => h(q[0], KIND[q[1]] ?? 'Yer', q[2], q[3], q[1] === 'yapi' || q[1] === 'cami' || q[1] === 'muze' ? 1 : 0))]; }
  find(q: string, x: number, z: number, n = 30): Hit[] { const t = fold(q).split(' ').filter(Boolean); if (!t.length) return this.all.slice(0, this.r.spawns.length); const out: [number, Hit][] = []; for (const h of this.all) { let s = h.w * 6; const words = h.k.split(' '); if (!t.every((w) => { const i = words.findIndex((v) => v.startsWith(w)); if (i === 0) s += 8; else if (i > 0) s += 5; else if (w.length > 2 && h.k.includes(w)) s += 1; else return false; return true; })) continue; if (h.k === t.join(' ')) s += 40; else if (h.k.startsWith(t.join(' '))) s += 10; out.push([s - Math.hypot(h.x - x, h.z - z) / 400, h]); } return out.sort((a, b) => b[0] - a[0]).slice(0, n).map((o) => o[1]); }
  hood(x: number, z: number): string { for (const h of this.r.hoods) if (h[4].length > 5 && inPoly(x, z, h[4])) return `${h[0]}, ${h[3]}`; return ''; }
  street(x: number, z: number, max = 18): string { let best = '', d = max; for (const [n, , , ls] of this.r.streets) for (const l of ls) for (let i = 0; i + 3 < l.length; i += 2) { const ax = l[i]!, az = l[i + 1]!, dx = l[i + 2]! - ax, dz = l[i + 3]! - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), q = Math.hypot(ax + dx * t - x, az + dz * t - z); if (q < d) { d = q; best = n; } } return best; }
}
