import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Buses } from '../game/buses';
import type { Seat } from '../game/crowd';
import { hash } from './geo';
import { hex, paint, plain } from './models';
import type { World } from './world';
/** Otobüs durakları. Yeri, adı ve hatları belediyenin verisinden; direğin ve kulübenin biçimi, bekleyen sayısı tahmin. */
interface Stop { id: number; x: number; z: number; y: number; yaw: number; hut: [number, number, number] | null; seats: Seat[]; board: THREE.Mesh | null }
const N = 48;
export class Stops {
  private readonly made = new Map<number, Stop | null>(); private near: Stop[] = []; private tick = 0; private readonly hut: THREE.InstancedMesh; private readonly glass: THREE.InstancedMesh; private readonly pole: THREE.InstancedMesh; private readonly away = new Map<number, number>(); private time = 0;
  constructor(readonly b: Buses, private readonly w: World, private readonly scene: THREE.Scene, private readonly lane: (i: number, s: number) => { x: number; z: number; yaw: number }) {
    const box = (W: number, H: number, D: number, x: number, y: number, z: number, c: number) => paint(plain(new THREE.BoxGeometry(W, H, D).translate(x, y, z)), () => hex(c)), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2 }), inst = (g: THREE.BufferGeometry, q: THREE.Material, cast: boolean) => { const o = new THREE.InstancedMesh(g, q, N); o.count = 0; o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; scene.add(o); return o; };
    // yerel eksen: x yol boyunca, +z yola doğru
    const frame = 0x3a3f44, p = [box(3.9, 0.1, 1.6, 0, 2.5, 0.05, 0x2b4f86), box(3.9, 0.16, 0.05, 0, 2.47, 0.86, 0xe8e8e4), box(3.3, 0.05, 0.42, 0, 0.46, -0.4, 0x8a5a34)]; for (const x of [-1.8, 1.8]) { p.push(box(0.07, 2.45, 0.07, x, 1.22, -0.66, frame), box(0.07, 2.45, 0.07, x, 1.22, 0.45, frame), box(0.05, 0.05, 1.1, x, 0.3, -0.1, frame)); } p.push(box(3.6, 0.06, 0.05, 0, 0.3, -0.66, frame), box(3.6, 0.06, 0.05, 0, 2.2, -0.66, frame)); for (const x of [-1.2, 1.2]) p.push(box(0.06, 0.44, 0.34, x, 0.22, -0.4, frame)); this.hut = inst(mergeGeometries(p)!, m, true);
    const g = [new THREE.BoxGeometry(3.55, 1.85, 0.02).translate(0, 1.25, -0.66)]; for (const x of [-1.8, 1.8]) g.push(new THREE.BoxGeometry(0.02, 1.85, 1.0).translate(x, 1.25, -0.12)); this.glass = inst(mergeGeometries(g)!, new THREE.MeshStandardMaterial({ color: 0x9fb8bd, transparent: true, opacity: 0.28, roughness: 0.08, metalness: 0.1, depthWrite: false }), false);
    this.pole = inst(mergeGeometries([paint(plain(new THREE.CylinderGeometry(0.035, 0.035, 2.9, 8).translate(0, 1.45, 0)), () => hex(0xc9ccce)), box(0.68, 0.94, 0.035, 0, 2.4, 0.045, 0x2b4f86)])!, m, true);
  }
  private build(id: number): Stop | null {
    const at = this.b.spot.get(id); if (!at) return null; const l = this.lane(at[0], at[1]), rx = Math.cos(l.yaw), rz = -Math.sin(l.yaw), W = this.w; let edge = -1; for (let o = 1; o < 11; o += 0.25) { const g = W.layer(l.x + rx * o, l.z + rz * o); if (g !== 0) { edge = o; break; } } if (edge < 0) return null;
    // kapı, köşe ya da ağaç denk gelirse yol boyunca biraz kaydırılır
    const fx = -Math.sin(l.yaw), fz = -Math.cos(l.yaw); for (const u of [0, -3, 3, -6, 6, -9, 9]) {
      const X = l.x + rx * (edge + 0.55) + fx * u, Z = l.z + rz * (edge + 0.55) + fz * u; if (W.layer(X, Z) === 0 || W.push(X, Z, 0.35, W.ground(X, Z)).some(Boolean)) continue; if ([...W.posts(X, Z, 0.7)].length) continue; const hx = l.x + rx * (edge + 1.75) + fx * (u - 2.7), hz = l.z + rz * (edge + 1.75) + fz * (u - 2.7), free = [-1.8, 0, 1.8].every((k) => { const a = hx + fx * k, b = hz + fz * k; return W.layer(a, b) !== 0 && W.layer(a - rx * 0.9, b - rz * 0.9) !== 0 && !W.push(a, b, 1.1, W.ground(a, b)).some(Boolean) && ![...W.posts(a, b, 1.2)].length; });
      const s: Stop = { id, x: X, z: Z, y: W.ground(X, Z), yaw: l.yaw, hut: free ? [hx, W.ground(hx, hz), hz] : null, seats: [], board: null }, face = l.yaw + Math.PI / 2, n = Math.min(4, 1 + Math.floor(hash(id, 1.7) * 2.2 + this.b.f.duraklar[id]![3].length * 0.22)), kinds = -1; W.poles.push([X, Z, 0.08]);
      const seat = (a: number, b: number, pose: number, yaw: number) => { const x = (free ? hx : X) + fx * a + rx * b, z = (free ? hz : Z) + fz * a + rz * b; if (W.push(x, z, 0.25, s.y).some(Boolean) || W.layer(x, z) === 0) return; s.seats.push({ x, z, yaw, pose, id: `durak${id}_${s.seats.length}`, kind: kinds }); };
      if (free) { for (let k = -1.8; k <= 1.8; k += 0.45) W.poles.push([hx + fx * k + rx * 0.66, hz + fz * k + rz * 0.66, 0.08]); for (const k of [-1.8, 1.8]) W.poles.push([hx + fx * k - rx * 0.45, hz + fz * k - rz * 0.45, 0.07]); if (n > 1) seat(-0.7, 0.36, 3, face); if (n > 2) seat(0.75, 0.36, 3, face); seat(2.5, 0.1, 1, face + 0.5); if (n > 3) seat(0.1, -0.75, 1, face - 0.3); } else { seat(-1.1, 0.35, 1, face + 0.4); if (n > 1) seat(-1.9, 0.3, 2, face - 0.2); if (n > 3) seat(1.2, 0.4, 1, face); }
      return s; } return null;
  }
  private sign(s: Stop) {
    const [name, , , lines] = this.b.f.duraklar[s.id]!, c = document.createElement('canvas'); c.width = 192; c.height = 256; const g = c.getContext('2d')!; g.fillStyle = '#1f4a86'; g.fillRect(0, 0, 192, 256); g.fillStyle = '#fff'; g.fillRect(8, 74, 176, 174); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 54px "Barlow Condensed", "Arial Narrow", sans-serif'; g.fillText('DURAK', 96, 40);
    g.fillStyle = '#12161a'; const words = name.split(' '), rows: string[] = []; g.font = '700 25px "Barlow Condensed", "Arial Narrow", sans-serif'; for (const q of words) { const t = rows.length ? `${rows[rows.length - 1]} ${q}` : q; if (rows.length && g.measureText(t).width <= 164) rows[rows.length - 1] = t; else rows.push(q); } rows.slice(0, 3).forEach((t, i) => g.fillText(t, 96, 94 + i * 26, 168)); let y = 94 + Math.min(3, rows.length) * 26 + 6; g.font = '700 21px "Barlow Condensed", "Arial Narrow", sans-serif'; const codes = lines.map((i) => this.b.f.hatlar[i]!), per = codes.length > 12 ? 5 : 4, w = 172 / per; codes.slice(0, per * 5).forEach(([k, , t], i) => { const x = 10 + (i % per) * w, yy = y + Math.floor(i / per) * 25; if (yy > 236) return; g.fillStyle = ['#c4501b', '#e0a800', '#2f7fc4'][t]!; g.fillRect(x + 1, yy - 11, w - 2, 22); g.fillStyle = '#fff'; g.fillText(k, x + w / 2, yy + 1, w - 6); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.9), new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.12, roughness: 0.5 })), back = m.clone(); back.rotation.y = Math.PI; const o = new THREE.Mesh(new THREE.BufferGeometry()); m.position.set(0, 2.4, 0.066); back.position.set(0, 2.4, 0.024); o.add(m, back); o.position.set(s.x, s.y, s.z); o.rotation.y = s.yaw; this.scene.add(o); return o;
  }
  /** Bekleyenlerin yerleri; az önce otobüse binenlerinki bir süre boş kalır. */
  seats() { return this.near.flatMap((s) => ((this.away.get(s.id) ?? -1) > this.time ? [] : s.seats)); }
  board(id: number) { this.away.set(id, this.time + 45); return `durak${id}_`; }
  at(x: number, z: number, r: number) { const s = this.near.find((q) => Math.hypot(q.x - x, q.z - z) < r); return s ? this.b.f.duraklar[s.id]! : null; }
  get count() { return { yakin: this.near.length, kulube: this.near.filter((s) => s.hut).length, tabela: [...this.made.values()].filter((s) => s?.board).length }; }
  update(at: { x: number; z: number }, dt: number) {
    this.time += dt; if (this.tick++ % 30) return; const D = this.b.f.duraklar, R = this.w.quality === 'dusuk' ? 170 : 300, l: [number, Stop][] = [];
    for (let i = 0; i < D.length; i++) { const d = Math.hypot(D[i]![1] - at.x, D[i]![2] - at.z); if (d > R + 40) { const s = this.made.get(i); if (s?.board) this.free(s); continue; } if (!this.made.has(i)) { if (!this.w.loaded(D[i]![1], D[i]![2])) continue; this.made.set(i, this.build(i)); } const s = this.made.get(i); if (s && d < R) l.push([d, s]); }
    l.sort((a, b) => a[0] - b[0]); this.near = l.slice(0, N).map((q) => q[1]); l.forEach(([d, s], k) => { if (d < 70 && k < 14) s.board ??= this.sign(s); else if (s.board && d > 95) this.free(s); });
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1); let h = 0; this.near.forEach((s, i) => { Q.setFromAxisAngle(Y, s.yaw); this.pole.setMatrixAt(i, M.compose(P.set(s.x, s.y, s.z), Q, S)); if (s.hut) { Q.setFromAxisAngle(Y, s.yaw - Math.PI / 2); M.compose(P.set(...s.hut), Q, S); this.hut.setMatrixAt(h, M); this.glass.setMatrixAt(h++, M); } }); this.pole.count = this.near.length; this.hut.count = this.glass.count = h; for (const o of [this.pole, this.hut, this.glass]) { o.visible = o.count > 0; o.instanceMatrix.needsUpdate = true; }
  }
  private free(s: Stop) { this.scene.remove(s.board!); s.board!.traverse((o) => { if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial) { o.material.map?.dispose(); o.material.dispose(); o.geometry.dispose(); } }); s.board = null; }
}
