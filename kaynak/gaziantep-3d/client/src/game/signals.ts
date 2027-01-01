import * as THREE from 'three';
import { Buckets, hash, wrap } from '../world/geo';
import { signal } from '../world/vasita';
import type { World } from '../world/world';
import type { Path } from './traffic';
/** Trafik ışıkları. Haritada ışık kaydı yok: iki ana yolun kesiştiği yerlere konur, süreleri de tahmindir. */
const GREEN = 15, YELLOW = 3, CLEAR = 2.5, HALF = GREEN + YELLOW + CLEAR, MAX = 60;
interface Arm { lane: number; phase: 0 | 1; off: number; x: number; z: number; yaw: number; pole: [number, number] | null | undefined; twin: number }
export class Signals {
  readonly arms = new Map<number, Arm>(); time = 0; count = 0; private wait = 0; private shown: Arm[] = []; private readonly post: THREE.InstancedMesh; private readonly disc: THREE.InstancedMesh; private readonly C = new THREE.Color(); private readonly M = new THREE.Matrix4(); private readonly N = new THREE.Matrix4(); private at = { x: 1e9, z: 0 };
  constructor(lanes: Path[], turns: Path[][], private readonly w: World, scene: THREE.Scene) {
    const from = lanes.map(() => -1); turns.forEach((t, i) => { for (const q of t) from[q.to] = lanes[i]!.node; });
    const end = (l: Path) => { const p = l.p, n = p.length; return { x: p[n - 2]!, z: p[n - 1]!, yaw: Math.atan2(-(p[n - 2]! - p[n - 4]!), -(p[n - 1]! - p[n - 3]!)) }; }, main = lanes.filter((l) => l.cross && l.v >= 9.5), nodes = new Map<number, Path[]>(); for (const l of main) nodes.set(l.node, [...(nodes.get(l.node) ?? []), l]);
    // birbirine yakın düğümler (bölünmüş yolun iki yakası) tek kavşaktır
    const ids = [...nodes.keys()], pos = ids.map((k) => { const l = nodes.get(k)!.map(end); return { x: l.reduce((a, e) => a + e.x, 0) / l.length, z: l.reduce((a, e) => a + e.z, 0) / l.length }; }), group = ids.map((_, i) => i), root = (i: number): number => (group[i] === i ? i : (group[i] = root(group[i]!))); const near = new Buckets(40); pos.forEach((p, i) => near.add(p.x, p.z, i)); for (let i = 0; i < ids.length; i++) for (const j of near.near(pos[i]!.x, pos[i]!.z, 30)) if (j < i && Math.hypot(pos[i]!.x - pos[j]!.x, pos[i]!.z - pos[j]!.z) < 30) group[root(i)] = root(j);
    const sets = new Map<number, number[]>(); ids.forEach((k, i) => sets.set(root(i), [...(sets.get(root(i)) ?? []), k])); const taken: { x: number; z: number }[] = [], into = new Map<number, Path[]>(); for (const q of lanes) { const l = into.get(q.node); if (l) l.push(q); else into.set(q.node, [q]); }
    for (const s of sets.values()) { if (s.length > 7) continue; const l = s.flatMap((k) => nodes.get(k)!).filter((q) => !(q.len < 34 && s.includes(from[q.lane]!))); if (l.length < 2 || Math.max(...l.map((q) => q.v)) < 11) continue; const top = l.reduce((a, b) => (b.v > a.v ? b : a)), axis = end(top).yaw, side = l.map((q) => Math.abs(Math.sin(end(q).yaw - axis)) > 0.7), n1 = l.filter((_, i) => side[i]); if (!n1.length || n1.length === l.length) continue; const e0 = end(top); if (taken.some((t) => Math.hypot(t.x - e0.x, t.z - e0.z) < 70)) continue; taken.push(e0); this.count++; const off = hash(e0.x, e0.z) * 2 * HALF;
      // öbeğe girip ışık görmeyen küçük yollar için de ışık: aynı düğüme inen bütün şeritler
      for (const q of s.flatMap((k) => into.get(k) ?? [])) if (!(q.len < 34 && s.includes(from[q.lane]!))) { const e = end(q); this.arms.set(q.lane, { lane: q.lane, phase: Math.abs(Math.sin(e.yaw - axis)) > 0.7 ? 1 : 0, off, ...e, pole: undefined, twin: -1 }); }
    }
    const all = [...this.arms.values()], close = new Buckets(20); all.forEach((a, i) => close.add(a.x, a.z, i)); for (const a of all) for (const b of close.near(a.x, a.z, 6).map((i) => all[i]!)) if (a !== b && Math.abs(wrap(a.yaw - b.yaw)) < 0.3 && Math.hypot(a.x - b.x, a.z - b.z) < 5) { const right = (b.x - a.x) * Math.cos(a.yaw) - (b.z - a.z) * Math.sin(a.yaw); if (right > 0.5) a.twin = b.lane; }
    this.post = new THREE.InstancedMesh(signal(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), MAX); this.disc = new THREE.InstancedMesh(new THREE.CircleGeometry(0.105, 14), new THREE.MeshBasicMaterial(), MAX * 3); for (const m of [this.post, this.disc]) { m.count = 0; m.frustumCulled = false; scene.add(m); } this.post.castShadow = true;
  }
  /** 0 yeşil, 1 sarı, 2 kırmızı, 3 kırmızı ve sarı. */
  state(a: Arm): 0 | 1 | 2 | 3 { const t = (this.time + a.off + a.phase * HALF) % (2 * HALF); return t < GREEN ? 0 : t < GREEN + YELLOW ? 1 : t > 2 * HALF - 1.5 ? 3 : 2; }
  /** Bu şeridin sonundan geçilebilir mi? Sarıda ancak duramayacak kadar yakın olan geçer. */
  open(lane: number, v: number, d: number) { const a = this.arms.get(lane); if (!a) return true; const s = this.state(a); return s === 0 || (s === 1 && d < (v * v) / 7); }
  private place(a: Arm): [number, number] | null { const w = this.w, c = Math.cos(a.yaw), s = Math.sin(a.yaw); for (const back of [0, 1.5, 3, 5]) for (let r = 1.2; r < 9; r += 0.4) { const x = a.x + c * r + s * back, z = a.z - s * r + c * back, l = w.layer(x, z); if (l === 0 || l === 7 || l === 6) continue; const X = x + c * 0.35, Z = z - s * 0.35; if (w.layer(X, Z) === 0 || w.push(X, Z, 0.2, w.height(X, Z)).some((q) => Math.abs(q) > 0.01)) break; return [X, Z]; } return null; }
  update(at: { x: number; z: number }, r: number, dt: number) {
    this.time += dt; this.wait -= dt; if (this.wait < 0 || Math.hypot(at.x - this.at.x, at.z - this.at.z) > 60) {
      this.wait = 2; this.at = { x: at.x, z: at.z }; const R = Math.min(r, 260), near = [...this.arms.values()].filter((a) => a.twin < 0 && Math.hypot(a.x - at.x, a.z - at.z) < R).sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z)); this.shown = []; this.w.poles.length = 0;
      for (const a of near) { if (this.shown.length >= MAX) break; if (a.pole === undefined) { if (!this.w.loaded(a.x, a.z)) continue; a.pole = this.place(a); } if (!a.pole) continue; const [x, z] = a.pole; this.M.makeRotationY(a.yaw).setPosition(x, this.w.ground(x, z), z); const i = this.shown.push(a) - 1; this.post.setMatrixAt(i, this.M); for (let k = 0; k < 3; k++) this.disc.setMatrixAt(i * 3 + k, this.N.makeTranslation(0, 3.26 - k * 0.31, 0.215).premultiply(this.M)); this.w.poles.push([x, z, 0.12]); }
      this.post.count = this.shown.length; this.disc.count = this.shown.length * 3; this.post.instanceMatrix.needsUpdate = this.disc.instanceMatrix.needsUpdate = true; this.post.visible = this.disc.visible = this.shown.length > 0;
    }
    this.shown.forEach((a, i) => { const s = this.state(a); [s >= 2 ? 0xff2015 : 0x2a0a08, s === 1 || s === 3 ? 0xffa800 : 0x2a1e06, s === 0 ? 0x16e070 : 0x06240f].forEach((c, k) => this.disc.setColorAt(i * 3 + k, this.C.set(c))); }); if (this.disc.instanceColor) this.disc.instanceColor.needsUpdate = true;
  }
}
