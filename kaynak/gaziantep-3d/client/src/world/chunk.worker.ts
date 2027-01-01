import { G, KERB, type ChunkFile, type Prop } from '../../../shared/types';
import { build, type Sign, type Solid } from './buildings';
import { hash, inflate, rng, unzig } from './geo';
import type { MeshData } from './mesh';
import { parklar } from './park';
import { stalls, type Stalls } from './stalls';

export interface GroundData { pos: Float32Array; nrm: Int8Array; lay: Uint8Array; idx: Uint32Array }
export type Props = Record<'agac' | 'lamba' | 'araba' | 'duba' | 'cop' | 'bank', Prop[]>;
export interface Built { ground: GroundData; base: MeshData; fine: MeshData; signs: Sign[]; solids: Solid[]; mask: Uint8Array; props: Props; stalls: Stalls; flags: [number, number, number][]; doors: Sign[]; /** Kurulan parklar: x, z, yarıçap. */ parks: [number, number, number][] }
/** h: parçanın çevresiyle birlikte 28x28 yükseklik (10 m arayla, metre). */
export interface Job { id: number; blob: string; gba: number[]; cx: number; cz: number; h: Float32Array }
const LIFT = (l: number) => (l === G.WALK || l === G.URBAN || l === G.PLAZA || l === G.GRASS || l === G.ROCK || l === G.SOIL ? KERB : l === G.WATER ? -0.25 : l === G.PAINT ? 0.012 : l === G.STEEL ? 0.03 : 0);

const heightOf = (H: Float32Array) => (x: number, z: number) => { const fx = Math.min(26.999, Math.max(0, x / 10 + 1)), fz = Math.min(26.999, Math.max(0, z / 10 + 1)), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * 28 + i, a = H[k]!, b = H[k + 1]!, c = H[k + 28]!, d = H[k + 29]!; return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v); };
function ground(raw: Uint8Array, height: (x: number, z: number) => number): { ground: GroundData; mask: Uint8Array } {
  const pos: number[] = [], nrm: number[] = [], lay: number[] = [], idx: number[] = [], mask = new Uint8Array(62500).fill(G.URBAN); let at = 0;
  const u16 = () => { const v = raw[at]! | (raw[at + 1]! << 8); at += 2; return v; }, plane = (n: number) => { const o = new Uint16Array(n); for (let i = 0; i < n; i++) o[i] = raw[at + i]! | (raw[at + n + i]! << 8); at += 2 * n; return o; }, run = (n: number) => { const p = plane(n), o = new Float32Array(n); let v = 0; for (let i = 0; i < n; i++) o[i] = (v += unzig(p[i]!)) / 50; return o; };
  const vert = (x: number, z: number, l: number) => { const gx = (height(x + 6, z) - height(x - 6, z)) / 12, gz = (height(x, z + 6) - height(x, z - 6)) / 12, q = 127 / Math.hypot(gx, 1, gz); pos.push(x, height(x, z) + LIFT(l), z); nrm.push(-gx * q, q, -gz * q, 0); lay.push(l); return lay.length - 1; };
  // tam üçgenler
  const seen = new Map<number, number>(), grid = (i: number, j: number, l: number) => { const k = (j * 26 + i) * 16 + l; let v = seen.get(k); if (v === undefined) seen.set(k, (v = vert(i * 10, j * 10, l))); return v; };
  for (let k = 0; k < 625; k++) { const i = k % 25, j = (k / 25) | 0, a = raw[k]!, b = raw[k + 625]!; if (a !== 255) idx.push(grid(i, j + 1, a), grid(i + 1, j, a), grid(i, j, a)); if (b !== 255) idx.push(grid(i, j + 1, b), grid(i + 1, j + 1, b), grid(i + 1, j, b)); if (a !== 255 || b !== 255) for (let z = 0; z < 10; z++) for (let x = 0; x < 10; x++) { const l = x + z < 9 ? a : b; if (l !== 255) mask[(j * 10 + z) * 250 + i * 10 + x] = l; } }
  at = 1250; const parts = u16();
  for (let p = 0; p < parts; p++) {
    const l = u16(), nt = u16(), nv = u16(), code = plane(nt * 3), X = run(nv), Z = run(nv), base = lay.length; for (let i = 0; i < nv; i++) vert(X[i]!, Z[i]!, l); let top = 0;
    for (let i = 0; i < nt; i++) { const t = [0, 0, 0]; for (let k = 0; k < 3; k++) { const v = top - code[i * 3 + k]!; if (v === top) top++; t[k] = v; idx.push(base + v); } if (l === G.PAINT || l === G.STEEL) continue; // çarpışma ve ses için metre metre katman
      const [a, b, c] = t as [number, number, number], ax = X[a]!, az = Z[a]!, bx = X[b]!, bz = Z[b]!, cx = X[c]!, cz = Z[c]!, D = (bx - ax) * (cz - az) - (cx - ax) * (bz - az); if (!D) continue;
      for (let z = Math.max(0, Math.ceil(Math.min(az, bz, cz) - 0.5)); z <= Math.min(249, Math.floor(Math.max(az, bz, cz) - 0.5)); z++) for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)); x <= Math.min(249, Math.floor(Math.max(ax, bx, cx) - 0.5)); x++) { const px = x + 0.5 - ax, pz = z + 0.5 - az, u = (px * (cz - az) - pz * (cx - ax)) / D, v = (pz * (bx - ax) - px * (bz - az)) / D; if (u >= 0 && v >= 0 && u + v <= 1) mask[z * 250 + x] = l; } }
  }
  // bordürler: çizginin solu yoldur
  const nl = u16(), nk = u16(), len = plane(nl), X = run(nk), Z = run(nk); let o = 0;
  for (let q = 0; q < nl; q++) { for (let i = o; i + 1 < o + len[q]!; i++) { const ax = X[i]!, az = Z[i]!, dx = X[i + 1]! - ax, dz = Z[i + 1]! - az, L = Math.hypot(dx, dz); if (L < 0.03) continue; const n = Math.max(1, Math.ceil(L / 5)), nx = (-dz / L) * 127, nz = (dx / L) * 127; for (let k = 0; k <= n; k++) { const x = ax + (dx * k) / n, z = az + (dz * k) / n, y = height(x, z), b = lay.length; pos.push(x, y - 0.03, z, x, y + KERB, z); nrm.push(nx, 0, nz, 0, nx, 0, nz, 0); lay.push(G.KERB, G.KERB); if (k < n) idx.push(b, b + 3, b + 1, b, b + 2, b + 3); } } o += len[q]!; }
  return { ground: { pos: new Float32Array(pos), nrm: new Int8Array(nrm), lay: new Uint8Array(lay), idx: new Uint32Array(idx) }, mask };
}
addEventListener('message', async (e: MessageEvent<Job>) => {
  const j = e.data;
  try {
    const a = await inflate(j.blob), n = new DataView(a.buffer).getUint32(0, true), f = JSON.parse(new TextDecoder().decode(a.subarray(4, 4 + n))) as ChunkFile, H = heightOf(j.h), g = ground(a.subarray(4 + n), H);
    const b = build(f.b, j.gba, j.cx, j.cz, H), st = stalls(b.fronts, b.fine, g.mask, H, rng(hash(j.cx * 3.3, j.cz * 7.1))), pk = parklar(b.fine, g.mask, b.solids, j.cx * 250, j.cz * 250, H, rng(hash(j.cx * 5.9, j.cz * 2.3))), dolu = (x: number, z: number, e: number) => pk.alan.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] * e), out: Built = { ...g, stalls: { spots: [...st.spots, ...pk.spots], posts: [...st.posts, ...pk.posts] }, base: b.base.done(), fine: b.fine.done(), signs: b.signs, flags: b.flags, doors: b.doors, parks: pk.alan, solids: b.solids, props: { agac: (f.p.agac ?? []).filter((t) => !dolu(t[0], t[1], 0.95)), lamba: f.p.lamba ?? [], araba: f.p.araba ?? [], duba: f.p.duba ?? [], cop: f.p.cop ?? [], bank: (f.p.bank ?? []).filter((t) => !dolu(t[0], t[1], 0.95)) } };
    const t = [out.ground, out.base, out.fine].flatMap((m) => Object.values(m).map((q: { buffer: ArrayBuffer }) => q.buffer)); postMessage({ id: j.id, r: out }, { transfer: [...t, out.mask.buffer as ArrayBuffer] });
  } catch (err) { postMessage({ id: j.id, error: String(err) }); }
});
