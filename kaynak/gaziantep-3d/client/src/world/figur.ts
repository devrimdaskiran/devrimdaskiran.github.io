import * as THREE from 'three';
import { inflate } from './geo';
/** tools/figurler.py'nin yazdığı yontulmuş modeller: insanlar, hayvanlar, heykel. */
interface Raw { n: number; t: number; lo: [number, number, number]; s: number; d: string; /** İskelet ağırlığı kanalları var. */ w?: 1 }
export interface Entry { near: Raw; far: Raw; yakin?: Raw; piv?: number[] }
export type Figures = Record<string, { near: THREE.BufferGeometry; far: THREE.BufferGeometry; yakin?: THREE.BufferGeometry; piv: number[] }>;
/** part = (kemik, renk yuvası, gölge). */
async function open(m: Raw) {
  const a = await inflate(m.d), n = m.n, q = new Uint16Array(a.buffer, 0, n * 3), N = new Int8Array(a.buffer, n * 6, n * 3), L = new Uint8Array(a.buffer, n * 9, n * (m.w ? 5 : 3)), T = new Uint16Array(a.buffer.slice(n * (m.w ? 14 : 12))), pos = new Float32Array(n * 3), nr = new Int8Array(n * 4), part = new Float32Array(n * 3), idx = n > 65535 ? new Uint32Array(m.t * 3) : new Uint16Array(m.t * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { pos[i * 3 + k] = m.lo[k]! + q[k * n + i]! * m.s; nr[i * 4 + k] = N[k * n + i]!; part[i * 3 + k] = k < 2 ? L[k * n + i]! : L[2 * n + i]! / 80 || 1; }
  for (let i = 0; i < m.t; i++) for (let k = 0; k < 3; k++) idx[i * 3 + k] = T[k * m.t + i]!;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 4, true)); g.setAttribute('part', new THREE.BufferAttribute(part, 3)); if (m.w) { const w = new Uint8Array(n * 2); for (let i = 0; i < n; i++) { w[i * 2] = L[3 * n + i]!; w[i * 2 + 1] = L[4 * n + i]!; } g.setAttribute('wgt', new THREE.BufferAttribute(w, 2, true)); } g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
}
export async function figures(name: 'insan' | 'hayvan' | 'heykel'): Promise<Figures> {
  const r = await fetch(`./figur/${name}.json`); if (!r.ok) throw new Error(`${name} modelleri indirilemedi (${r.status})`); const j = await r.json() as Record<string, Entry> | Entry, all = ('near' in j ? { heykel: j } : j) as Record<string, Entry>, out: Figures = {};
  await Promise.all(Object.entries(all).map(async ([k, v]) => { const [near, far, yakin] = await Promise.all([open(v.near), open(v.far), v.yakin ? open(v.yakin) : undefined]); out[k] = { near, far, yakin, piv: v.piv ?? [0.84, 0.47] }; })); return out;
}
