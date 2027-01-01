import * as THREE from 'three';
import { G } from '../../../shared/types';
import { clamp } from '../world/geo';
import type { World } from '../world/world';
import { speedOf, type CarState } from './car';
/** Lastik izi ve duman: kayan, kilitlenen ya da patinaj yapan tekerlek yola koyu iz, toprakta giden tekerlek açık iz bırakır. */
const N = 2600, P = 90;
export class Skids {
  private readonly pos = new Float32Array(N * 18); private readonly col = new Float32Array(N * 24); private readonly geo = new THREE.BufferGeometry(); private at = 0; count = 0; private readonly last = new Map<string, { x: number; z: number; a: [number, number, number]; b: [number, number, number]; k: number }>();
  private readonly puff: { x: number; y: number; z: number; vx: number; vz: number; t: number; dust: boolean }[] = []; private readonly pp = new Float32Array(P * 3); private readonly pc = new Float32Array(P * 4); private readonly ps = new Float32Array(P); private readonly pg = new THREE.BufferGeometry(); private next = 0; readonly smoke: THREE.Points;
  constructor(scene: THREE.Scene, private readonly w: World) {
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); this.geo.setAttribute('color', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage)); this.geo.setDrawRange(0, 0);
    const m = new THREE.Mesh(this.geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 1; scene.add(m);
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,.8)'); r.addColorStop(0.5, 'rgba(255,255,255,.32)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    this.pg.setAttribute('position', new THREE.BufferAttribute(this.pp, 3)); this.pg.setAttribute('color', new THREE.BufferAttribute(this.pc, 4)); this.pg.setAttribute('boy', new THREE.BufferAttribute(this.ps, 1)); const pm = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), vertexColors: true, transparent: true, depthWrite: false, size: 1 }); pm.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float boy;').replace('gl_PointSize = size;', 'gl_PointSize = size * boy;'); }; this.smoke = new THREE.Points(this.pg, pm); this.smoke.frustumCulled = false; this.smoke.visible = false; scene.add(this.smoke);
  }
  /** Bir aracın bu karedeki izleri. */
  track(c: CarState, id: number) {
    const s = Math.sin(c.yaw), q = Math.cos(c.yaw), f = speedOf(c), side = c.vx * q - c.vz * s, K = c.spec, l = this.w.layer(c.x, c.z), soft = l === G.SOIL || l === G.GRASS || l === G.ROCK; if (Math.hypot(c.vx, c.vz) < 0.25 && c.slip < 0.3) { for (let i = 0; i < 4; i++) this.last.delete(`${id}_${i}`); return; }
    const wheels = K.track ? [[-K.track, K.axle], [K.track, K.axle], [-K.track, -K.axle], [K.track, -K.axle]] : [[0, K.axle], [0, -K.axle]];
    wheels.forEach(([v, u], i) => {
      const back = u! > 0, k = soft ? Math.min(0.5, 0.18 + c.slip * 0.4) : c.slip * (back ? 1 : c.lock ? 1 : 0.55), key = `${id}_${i}`, x = c.x + s * u! + q * v!, z = c.z + q * u! - s * v!, o = this.last.get(key); if (k < 0.12) { this.last.delete(key); return; }
      if (o && Math.hypot(x - o.x, z - o.z) < 0.22) return; const dx = c.vx, dz = c.vz, d = Math.hypot(dx, dz) || 1, W = (K.half > 2.5 ? 0.15 : K.track ? 0.1 : 0.05), nx = (-dz / d) * W, nz = (dx / d) * W, y = this.w.ground(x, z) + 0.022, a: [number, number, number] = [x + nx, y, z + nz], b: [number, number, number] = [x - nx, y, z - nz];
      if (o && Math.hypot(x - o.x, z - o.z) < 3) { const j = this.at * 18; this.pos.set([...o.a, ...o.b, ...b, ...o.a, ...b, ...a], j); const t = soft ? [0.16, 0.12, 0.08] : [0.012, 0.012, 0.013]; for (const [n, e] of [o.k, o.k, k, o.k, k, k].entries()) this.col.set([...t, clamp(e, 0, 1) * 0.72], this.at * 24 + n * 4); for (const [nm, n] of [['position', 18], ['color', 24]] as const) { const r = this.geo.attributes[nm] as THREE.BufferAttribute; r.addUpdateRange(this.at * n, n); r.needsUpdate = true; } this.at = (this.at + 1) % N; this.count = Math.min(N, this.count + 1); this.geo.setDrawRange(0, this.count * 6); }
      this.last.set(key, { x, z, a, b, k }); if (back && ((!soft && k > 0.45) || (soft && Math.abs(f) > 6))) this.puffs(x, y, z, side * q * 0.2, -side * s * 0.2, soft);
    });
  }
  private puffs(x: number, y: number, z: number, vx: number, vz: number, dust: boolean) { this.puff[this.next] = { x, y: y + 0.2, z, vx: vx + (Math.random() - 0.5) * 0.8, vz: vz + (Math.random() - 0.5) * 0.8, t: 0, dust }; this.next = (this.next + 1) % P; }
  update(dt: number) { for (const n of ['position', 'color']) { const r = this.geo.attributes[n] as THREE.BufferAttribute; if (!r.needsUpdate && r.updateRanges.length > 600) r.clearUpdateRanges(); } let n = 0; for (const p of this.puff) { if (!p || p.t > 1.5) continue; p.t += dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += dt * 0.7; this.pp.set([p.x, p.y, p.z], n * 3); const a = (1 - p.t / 1.5) * 0.34 * Math.min(1, p.t * 8); this.pc.set(p.dust ? [0.55, 0.45, 0.32, Math.max(0, a)] : [0.8, 0.8, 0.82, Math.max(0, a)], n * 4); this.ps[n++] = 0.7 + p.t * 2.2; } this.smoke.visible = n > 0; this.pg.setDrawRange(0, n); if (n) for (const k of ['position', 'color', 'boy']) this.pg.attributes[k]!.needsUpdate = true; }
}
