import * as THREE from 'three';
import { clamp, ease, hash, wrap } from '../world/geo';
import { TRAM, TramModel, TramTrack, type TramFile } from '../world/tramvay';
import { U } from '../world/materials';
import type { World } from '../world/world';
import type { Block } from './traffic';
import { SPOTS, spots, type Spec } from './fleet';
/** Tramvay seferleri: her hatta iki yönde sefer sayısından hesaplanan aralıkla işler, durakta bekler, öndekine yanaşmaz. */
interface Way { line: number; dir: number; p: Float32Array; at: Float32Array; lim: Float32Array; len: number; stops: [number, string][]; to: string }
export interface Tram { way: number; s: number; v: number; rest: number; next: number; x: number; y: number; z: number; yaw: number; model: TramModel | null; stuck: number; end: number; open: boolean }
const STEP = 4, VMAX = 12.5, ACC = 0.95, DEC = 1.05, HEAD = [216, 366, 340];
const part = (half: number): Spec => ({ half, width: TRAM.W + 0.03, axle: half * 0.7, track: 0.72, r: 0.33, accel: 0, brake: 0, top: 0, steer: 0, cam: 17, look: 3, eye: [0, 2.2, 0], lamp: [0, 0, 0] });
export const ENDS = part((TRAM.half - TRAM.joint) / 2), MIDS = part(TRAM.joint); for (const k of [ENDS, MIDS]) SPOTS.set(k, spots(k));
const A = { x: 0, z: 0 }, B = { x: 0, z: 0 }, C = { x: 0, z: 0 }, D = { x: 0, z: 0 };
export class Trams {
  readonly list: Tram[] = []; readonly track: TramTrack; private readonly ways: Way[] = []; private readonly pool: TramModel[] = []; private tick = 0; onBell: ((d: number) => void) | null = null; served = 0;
  constructor(readonly f: TramFile, private readonly w: World, private readonly scene: THREE.Scene) {
    this.track = new TramTrack(f, w, scene); f.hat.forEach(([, , , dirs], line) => dirs.forEach(([q, st], dir) => {
      const p = Float32Array.from(q, (v) => v / 10), n = p.length / 2, at = new Float32Array(n); for (let i = 1; i < n; i++) at[i] = at[i - 1]! + Math.hypot(p[i * 2]! - p[i * 2 - 2]!, p[i * 2 + 1]! - p[i * 2 - 1]!); const len = at[n - 1]!, stops = st.map(([s, t]): [number, string] => [clamp(s / 10, TRAM.half + 0.5, len - TRAM.half - 0.5), t]), W: Way = { line, dir, p, at, len, stops, lim: new Float32Array(Math.ceil(len / STEP) + 2), to: stops[stops.length - 1]![1] }; this.ways.push(W);
      // viraj hızı ve ona göre önceden yavaşlama
      for (let i = 0; i < W.lim.length; i++) { const s = i * STEP; this.get(W, s - 7, A); this.get(W, s, B); this.get(W, s + 7, C); const t = Math.abs(wrap(Math.atan2(B.x - A.x, B.z - A.z) - Math.atan2(C.x - B.x, C.z - B.z))); W.lim[i] = clamp(Math.sqrt((0.75 * 7) / Math.max(t, 0.02)), 3.2, VMAX); } for (let i = W.lim.length - 2; i >= 0; i--) W.lim[i] = Math.min(W.lim[i]!, Math.sqrt(W.lim[i + 1]! ** 2 + 2 * DEC * STEP));
    })); this.ways.forEach((W, k) => { const gap = (HEAD[W.line] ?? 300) * 7.2; for (let s = TRAM.half + 1 + hash(k, 2) * gap * 0.8; s < W.len - TRAM.half; s += gap) this.list.push({ way: k, s, v: 0, rest: 0, next: W.stops.findIndex((q) => q[0] > s + 2), x: 0, y: 0, z: 0, yaw: 0, model: null, stuck: 0, end: 0, open: false }); }); for (const t of this.list) this.pose(t);
  }
  private get(W: Way, s: number, o: { x: number; z: number }) { const a = W.at, p = W.p; s = clamp(s, 0, W.len); let lo = 1, hi = a.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m]! < s) lo = m + 1; else hi = m; } const t = (s - a[lo - 1]!) / Math.max(1e-4, a[lo]! - a[lo - 1]!); o.x = p[lo * 2 - 2]! + (p[lo * 2]! - p[lo * 2 - 2]!) * t; o.z = p[lo * 2 - 1]! + (p[lo * 2 + 1]! - p[lo * 2 - 1]!) * t; return o; }
  private pose(t: Tram) { const W = this.ways[t.way]!; this.get(W, t.s + 3, A); this.get(W, t.s - 3, B); this.get(W, t.s, C); t.x = C.x; t.z = C.z; t.yaw = Math.atan2(-(A.x - B.x), -(A.z - B.z)); t.y = this.w.height(t.x, t.z); }
  info(t: Tram) { const W = this.ways[t.way]!, h = this.f.hat[W.line]!; return { code: h[0], to: W.to, next: W.stops[t.next]?.[1] ?? W.to, stopped: t.open }; }
  /** Gövdelerin yerleri: çarpışma ve yol verme bunu kullanır. */
  boxes(x: number, z: number, r: number) { const o: { x: number; z: number; yaw: number; v: number; spec: Spec; ray: true }[] = []; for (const t of this.list) { if (Math.abs(t.x - x) + Math.abs(t.z - z) > r * 1.4 + 20) continue; const W = this.ways[t.way]!; for (const [a, b, k] of [[TRAM.half, TRAM.joint, ENDS], [TRAM.joint, -TRAM.joint, MIDS], [-TRAM.joint, -TRAM.half, ENDS]] as const) { this.get(W, t.s + a, A); this.get(W, t.s + b, B); o.push({ x: (A.x + B.x) / 2, z: (A.z + B.z) / 2, yaw: Math.atan2(-(A.x - B.x), -(A.z - B.z)), v: t.v, spec: k, ray: true }); } } return o; }
  /** Otomobiller raydaki tramvaya ve yaklaşan tramvaya yol verir. */
  blocks(x: number, z: number, r: number) { const o: Block[] = []; for (const t of this.list) { if (Math.abs(t.x - x) + Math.abs(t.z - z) > r * 1.4) continue; const W = this.ways[t.way]!; for (let s = -TRAM.half + 1; s <= TRAM.half + Math.min(14, t.v * 1.6); s += 2.2) { const q = this.get(W, t.s + s, { x: 0, z: 0 }); o.push({ ...q, r: 1.1 }); } } return o; }
  nearest(x: number, z: number, r = 5) { let best: Tram | null = null, d = r; for (const t of this.list) if (t.open && Math.abs(t.x - x) + Math.abs(t.z - z) < 40) for (const b of this.boxes(x, z, 30)) { const S = Math.sin(b.yaw), c = Math.cos(b.yaw), dx = x - b.x, dz = z - b.z, q = Math.hypot(Math.max(0, Math.abs(dx * S + dz * c) - b.spec.half), Math.max(0, Math.abs(dx * c - dz * S) - b.spec.width)); if (q < d && Math.hypot(b.x - t.x, b.z - t.z) < 12) { d = q; best = t; } } return best; }
  /** front: öndeki engeller (oyuncu, otomobiller). hold: oyuncunun içinde olduğu tramvay. */
  update(at: { x: number; z: number }, cars: { x: number; z: number; r: number }[], dt: number, hold: Tram | null) {
    this.tick++; for (let n = 0; n < this.list.length; n++) { const t = this.list[n]!, W = this.ways[t.way]!; let v = W.lim[Math.min(W.lim.length - 1, Math.floor((t.s + 3) / STEP))]!; const st = W.stops[t.next], dist = Math.hypot(t.x - at.x, t.z - at.z);
      t.open = t.rest > 0.8; if (t.rest > 0) { t.rest -= dt; v = 0; if (t.rest <= 0) { t.next++; if (t.next >= W.stops.length) { const k = this.ways.findIndex((q) => q.line === W.line && q.dir !== W.dir), E = this.ways[k]!; if (k >= 0 && t !== hold) { const s0 = E.stops[0]![0]; if (this.list.some((o) => o !== t && o.way === k && o.s < s0 + 40) || (dist < 140 && (t.end += 3) < 30)) { t.next--; t.rest = 3; } else { t.way = k; t.s = s0; t.next = 0; t.v = 0; t.end = 0; t.rest = 14; this.pose(t); } } else { t.next--; t.rest = 3; } } else if (dist < 90) this.onBell?.(dist); } }
      else if (st) { const d = st[0] - t.s; if (d < 0.35 && t.v < 0.8) { t.v = 0; v = 0; t.rest = 11 + hash(t.next, n) * 6; this.served++; } else v = Math.min(v, Math.max(0.35, Math.sqrt(2 * DEC * Math.max(0, d)))); }
      // öndeki tramvay ve yoldaki engel
      if (dist < 900) { let g = 1e9; for (const o of this.list) { if (o === t) continue; const dx = o.x - t.x, dz = o.z - t.z, far = Math.hypot(dx, dz); if (far > 95 || Math.abs(wrap(o.yaw - t.yaw)) > 1.3) continue; const S = Math.sin(t.yaw), c = Math.cos(t.yaw), u = -dx * S - dz * c; if (u <= 0 || Math.abs(dx * c - dz * S) > (o.way === t.way ? 40 : 2 + u * 0.15) || (o.way === t.way && o.s < t.s)) continue; g = Math.min(g, far - 2 * TRAM.half - 3); }
        if (dist < 160 && t.v > 0.05 || t.stuck > 0) for (const c of cars) { const dx = c.x - t.x, dz = c.z - t.z; if (Math.abs(dx) + Math.abs(dz) > 80) continue; for (let s = TRAM.half + 0.6; s < TRAM.half + 24; s += 1.6) { this.get(W, t.s + s, A); if (Math.hypot(A.x - c.x, A.z - c.z) < c.r + 1.25) { g = Math.min(g, s - TRAM.half - 1.2); break; } } } if (g < 1e8) v = Math.min(v, t.stuck > 14 ? 1.5 : Math.sqrt(2 * 2 * Math.max(0, g - 0.6))); if (t.rest <= 0 && t.v < 0.1 && g < 6) { if (!t.stuck) this.onBell?.(dist); t.stuck += dt; } else if (t.v > 1) t.stuck = 0; }
      t.v = Math.max(0, t.v + clamp((v - t.v) / Math.max(dt, 1e-3), -3.2, ACC) * dt); t.s += t.v * dt; if (dist < 1100 || (this.tick + n) % 30 === 0) this.pose(t);
    } this.track.update(at); void ease;
  }
  draw(at: { x: number; z: number }, far: number) {
    for (const t of this.list) { const d = Math.hypot(t.x - at.x, t.z - at.z), on = d < far; if (!on) { if (t.model && d > far + 30) { t.model.group.removeFromParent(); this.pool.push(t.model); t.model = null; } continue; } const W = this.ways[t.way]!, h = this.f.hat[W.line]!; if (!t.model) { t.model = this.pool.pop() ?? new TramModel(); this.scene.add(t.model.group); } const m = t.model; if (m.group.userData.way !== t.way) { m.group.userData.way = t.way; m.dress(h[0], `#${h[2]}`, W.to.toLocaleUpperCase('tr-TR')); }
      this.get(W, t.s + TRAM.half - 2, A); this.get(W, t.s + TRAM.joint, B); this.get(W, t.s - TRAM.joint, C); this.get(W, t.s - TRAM.half + 2, D); const y = [A, B, C, D].map((q) => this.w.height(q.x, q.z) + 0.03), set = (g: THREE.Object3D, p: { x: number; z: number }, y0: number, q: { x: number; z: number }, y1: number) => { const L = Math.hypot(q.x - p.x, q.z - p.z) || 1; g.position.set(p.x, y0, p.z); g.rotation.set(Math.atan2(y1 - y0, L), Math.atan2(-(q.x - p.x), -(q.z - p.z)), 0, 'YXZ'); }; set(m.a, B, y[1]!, A, y[0]!); set(m.m, B, y[1]!, C, y[2]!); set(m.b, C, y[2]!, D, y[3]!); set(m.j[0]!, B, y[1]!, A, y[0]!); set(m.j[1]!, C, y[2]!, D, y[3]!); m.j[0]!.rotation.y -= wrap(m.a.rotation.y - t.yaw) / 2; m.j[1]!.rotation.y -= wrap(m.b.rotation.y - t.yaw - Math.PI) / 2; void U; }
  }
  /** Sürücü camının yeri. */
  eye(t: Tram) { const W = this.ways[t.way]!; this.get(W, t.s + TRAM.half - 1.4, A); this.get(W, t.s + TRAM.half + 4, B); return { x: A.x, y: this.w.height(A.x, A.z) + 2.15, z: A.z, yaw: Math.atan2(-(B.x - A.x), -(B.z - A.z)) }; }
}
