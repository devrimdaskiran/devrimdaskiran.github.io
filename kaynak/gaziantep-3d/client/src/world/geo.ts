export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (k: number, dt: number) => 1 - Math.exp(-k * dt);
export const wrap = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
export function hash(a: number, b = 0) { let h = Math.imul((a * 73.13) | 0, 374761393) ^ Math.imul((b * 91.7) | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export function rng(seed: number) { let s = (seed * 4294967295) >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function bytes(b: string): ArrayBuffer { const s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; }
/** Sıkıştırılmış metni açar: taban 64 içinde ham deflate. */
export async function inflate(b: string): Promise<Uint8Array<ArrayBuffer>> { const st = new Blob([bytes(b)]).stream().pipeThrough(new DecompressionStream('deflate-raw')); return new Uint8Array(await new Response(st).arrayBuffer()); }
export const unzig = (v: number) => (v & 1 ? -((v + 1) >> 1) : v >> 1);
/** Noktaları karelere dağıtır: çevredekileri bütün şehri taramadan bulmak için. */
export class Buckets { private readonly m = new Map<number, number[]>(); constructor(private readonly size: number) {} private k(a: number, b: number) { return a * 8192 + b; } add(x: number, z: number, i: number) { const k = this.k(Math.floor(x / this.size), Math.floor(z / this.size)), l = this.m.get(k); if (l) l.push(i); else this.m.set(k, [i]); } near(x: number, z: number, r: number) { const o: number[] = [], s = this.size; for (let a = Math.floor((x - r) / s); a <= Math.floor((x + r) / s); a++) for (let b = Math.floor((z - r) / s); b <= Math.floor((z + r) / s); b++) { const l = this.m.get(this.k(a, b)); if (l) for (const i of l) o.push(i); } return o; } }
/** p: x0,z0,x1,z1,... */
export function inPoly(x: number, z: number, p: ArrayLike<number>) { let c = false; for (let i = 0, n = p.length, j = n - 2; i < n; j = i, i += 2) { const zi = p[i + 1]!, zj = p[j + 1]!; if (zi > z !== zj > z && x < ((p[j]! - p[i]!) * (z - zi)) / (zj - zi) + p[i]!) c = !c; } return c; }
/** Kenar yönüne göre en küçük dikdörtgen: merkez, birim yön, yarı boylar, doluluk. */
export function obb(p: number[]) {
  let best = { cx: 0, cz: 0, ux: 1, uz: 0, a: 1, b: 1, fill: 0 }, area = 0; const n = p.length;
  for (let i = 0; i < n; i += 2) area += p[i]! * p[(i + 3) % n]! - p[(i + 2) % n]! * p[i + 1]!; area = Math.abs(area) / 2; let min = Infinity;
  for (let i = 0; i < n; i += 2) {
    const dx = p[(i + 2) % n]! - p[i]!, dz = p[(i + 3) % n]! - p[i + 1]!, l = Math.hypot(dx, dz); if (l < 0.5) continue; const ux = dx / l, uz = dz / l;
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity; for (let k = 0; k < n; k += 2) { const a = p[k]! * ux + p[k + 1]! * uz, b = -p[k]! * uz + p[k + 1]! * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
    const s = (a1 - a0) * (b1 - b0); if (s < min) { min = s; const a = (a0 + a1) / 2, b = (b0 + b1) / 2; best = { cx: a * ux - b * uz, cz: a * uz + b * ux, ux, uz, a: (a1 - a0) / 2, b: (b1 - b0) / 2, fill: area / s }; }
  }
  if (best.b > best.a) best = { ...best, ux: -best.uz, uz: best.ux, a: best.b, b: best.a };
  return { ...best, area };
}
