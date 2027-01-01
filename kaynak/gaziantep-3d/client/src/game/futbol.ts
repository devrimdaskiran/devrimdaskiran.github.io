import * as THREE from 'three';
import { clamp, ease } from '../world/geo';
import { STAD } from '../world/stadyum';
import type { PeopleMesh } from '../world/people';
import type { Game } from './game';
/** Stadyumda top: yürüyünce önünde sürülür, E ile bakılan yöne şut çekilir. Uzaktan atılan gol para kazandırır. */
const R = 0.13, PRIM = 10, SERI = 50, G = 9.8;
export class Futbol {
  readonly top: THREE.Mesh; private x = 0; private y = R; private z = 0; private vx = 0; private vy = 0; private vz = 0; private bekle = 0; private sut = 0; private uzak = 0; private kosu = 0; private acik = false;
  gol = 0; seri = 0; onEvent: ((k: 'gol' | 'kurtaris' | 'dis', para: number, seri: number) => void) | null = null;
  private readonly kaleci: { o: THREE.Group; m: PeopleMesh; x: number; uc: number; faz: number; yat: number };
  constructor(private readonly g: Game, scene: THREE.Scene, m: PeopleMesh) {
    const geo = new THREE.IcosahedronGeometry(R, 3), p = geo.attributes.position!, c = new Float32Array(p.count * 3), ico = new THREE.IcosahedronGeometry(1, 0).attributes.position!, u = new THREE.Vector3(), w = new THREE.Vector3(); for (let i = 0; i < p.count; i += 3) { u.set(0, 0, 0); for (let k = 0; k < 3; k++) u.add(w.fromBufferAttribute(p, i + k)); u.normalize(); let d = 0; for (let k = 0; k < ico.count; k++) d = Math.max(d, u.dot(w.fromBufferAttribute(ico, k).normalize())); const v = d > 0.93 ? 0.03 : 0.9; for (let k = 0; k < 9; k++) c[i * 3 + k] = v; } geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    this.top = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 })); this.top.castShadow = true; this.top.visible = false; scene.add(this.top);
    const o = new THREE.Group(); m.mesh.count = 1; m.mesh.setMatrixAt(0, new THREE.Matrix4()); m.wear(0, 0.77); o.add(m.mesh); o.visible = false; o.rotation.order = 'YXZ'; scene.add(o); this.kaleci = { o, m, x: 0, uc: -1, faz: 0, yat: 0 }; this.koy();
  }
  /** Oyuncu sahada mı. */
  get sahada() { return Math.abs(this.g.x - STAD.x) < STAD.W + 4 && Math.abs(this.g.z - STAD.z) < STAD.L + 4 && Math.abs(this.g.y - STAD.y) < 3; }
  /** Topa vurulacak yakınlık. */
  get yakin() { return this.acik && this.bekle <= 0 && Math.hypot(this.g.x - STAD.x - this.x, this.g.z - STAD.z - this.z) < 1.7 && this.y < 1; }
  /** Top ceza noktasına konur. */
  private koy() { const e = this.g.z > STAD.z ? 1 : -1; this.x = 0; this.z = e * 41.5; this.y = R; this.vx = this.vy = this.vz = 0; this.sut = 0; }
  vur() { if (!this.yakin) return false; const g = this.g, hiz = g.pose().speed, v = 16 + Math.min(6, hiz) * 1.4, k = clamp(g.pitch + 0.2, 0, 0.55), a = g.yaw; this.vx = -Math.sin(a) * v * Math.cos(k); this.vz = -Math.cos(a) * v * Math.cos(k); this.vy = v * Math.sin(k) + 1.2; this.sut = 1; const e = this.vz > 0 ? 1 : -1; this.uzak = Math.abs(e * STAD.L - this.z); this.kaleci.uc = e; this.g.sound.chime(true); return true; }
  private bitti(k: 'gol' | 'kurtaris' | 'dis') { if (this.bekle > 0) return; this.bekle = k === 'gol' ? 2.2 : 1.6; let para = 0; if (k === 'gol') { this.gol++; if (this.sut && this.uzak >= 9) { this.seri++; para = PRIM + (this.seri % 5 === 0 ? SERI : 0); this.g.cep.ekle(para); } } else if (this.sut) this.seri = 0; if (k === 'gol' || this.sut) this.onEvent?.(k, para, this.seri); this.sut = 0; }
  update(dt: number) {
    const g = this.g, on = Math.hypot(g.x - STAD.x, g.z - STAD.z) < 150 && g.view !== 'kus', Y = STAD.y + 0.16; if (on !== this.acik) { this.acik = on; this.top.visible = this.kaleci.o.visible = on; this.koy(); this.bekle = 0; } if (!on) return;
    const px = g.x - STAD.x, pz = g.z - STAD.z, kal = this.kaleci; if (this.bekle > 0) { this.bekle -= dt; if (this.bekle <= 0) this.koy(); }
    // sürme: ayak topa değince oyuncunun hızından biraz hızlı gider
    if (!g.driving && !g.ride && this.bekle <= 0 && this.y < 0.6) { const dx = this.x - px, dz = this.z - pz, d = Math.hypot(dx, dz), p = g.pose(); if (d < 0.5 && p.speed > 0.4 && !this.sut) { const s = p.speed * 1.35 + 0.8, a = p.yaw; this.vx = -Math.sin(a) * s + (dx / (d || 1)) * 0.4; this.vz = -Math.cos(a) * s + (dz / (d || 1)) * 0.4; } else if (d < 0.38) { this.x = px + (dx / (d || 1)) * 0.38; this.z = pz + (dz / (d || 1)) * 0.38; } }
    for (let n = Math.ceil(dt / 0.008), h = dt / n; n > 0; n--) this.adim(h);
    const v = Math.hypot(this.vx, this.vz); if (this.sut && v < 1.2 && this.y < 0.3) this.bitti('dis'); this.top.position.set(STAD.x + this.x, Y + this.y, STAD.z + this.z); if (v > 0.05) this.top.rotateOnWorldAxis(new THREE.Vector3(this.vz / v, 0, -this.vx / v), (v * dt) / R);
    // kaleci: topun kaleye varacağı yere kayar, yetişemezse uzanır
    const e = this.sut ? kal.uc : this.z > 0 ? 1 : -1; if (!this.sut) kal.uc = e; const zk = e * (STAD.L - 0.55), t = this.vz * e > 2 ? (zk - this.z) / this.vz : -1, hedef = this.bekle > 0 ? kal.x : this.sut && t > 0 ? clamp(this.x + this.vx * t, -3.5, 3.5) : clamp(this.x * 0.25, -1.6, 1.6), fark = hedef - kal.x, hiz = (this.sut ? 3.1 : 1.8) * Math.min(1, Math.abs(fark) * 4); kal.x += Math.sign(fark) * Math.min(Math.abs(fark), hiz * dt); const uzan = this.sut && t > 0 && t < 0.32 && Math.abs(fark) > 0.45 ? Math.sign(fark) : 0; kal.yat += (uzan - kal.yat) * ease(uzan ? 9 : 4, dt); kal.faz += hiz * dt * 3; kal.o.position.set(STAD.x + kal.x, Y + Math.abs(kal.yat) * 0.25, STAD.z + zk); const yaw = e > 0 ? 0 : Math.PI; kal.o.rotation.set(0, yaw, -kal.yat * 1.15 * (e > 0 ? 1 : -1)); kal.m.anim(0, kal.faz, clamp(hiz / 4, 0, 0.5), 0, 0); kal.m.flush(); this.kosu += dt;
  }
  private adim(h: number) {
    const e = Math.sign(this.z) || 1, oz = this.z; this.vy -= G * h; this.x += this.vx * h; this.y += this.vy * h; this.z += this.vz * h; if (this.y < R) { this.y = R; this.vy = Math.abs(this.vy) > 0.7 ? -this.vy * 0.55 : 0; } const f = this.y <= R + 0.01 ? Math.exp(-0.75 * h) : Math.exp(-0.12 * h); this.vx *= f; this.vz *= f; if (this.y <= R + 0.01) { const v = Math.hypot(this.vx, this.vz), k = Math.max(0, v - 0.5 * h) / (v || 1); this.vx *= k; this.vz *= k; }
    const az = Math.abs(this.z), kal = this.kaleci, L = STAD.L, K = STAD.KAPI;
    // kaleci gövdesi, uzanınca yana uzar
    if (this.bekle <= 0 && kal.uc === e && Math.abs(oz) < L - 0.55 && az >= L - 0.75 && this.vz * e > 0) { const s = this.x - kal.x, y = kal.yat, yan = Math.abs(s) < 0.42 || (y * s > 0 && Math.abs(s) < 0.42 + Math.abs(y) * 1.15); if (yan && this.y < (Math.abs(s) < 0.42 ? 2.1 : 1.5)) { this.vz *= -0.35; this.vx = this.vx * 0.4 + s * 3; this.vy = Math.abs(this.vy) * 0.4; this.z = e * (L - 0.78); this.bitti('kurtaris'); return; } }
    // direkler ve üst direk
    if (Math.abs(az - L) < 0.16 && this.y < STAD.UST + 0.2) { for (const s of [-1, 1]) { const dx = this.x - s * (K + 0.06), dz = az - L, d = Math.hypot(dx, dz); if (d < R + 0.06 && this.vz * e > -1) { this.vx = Math.abs(this.vx) * Math.sign(dx || 1) * 0.6; this.vz *= -0.6; this.z = e * (L - 0.2); return; } } if (Math.abs(this.x) < K && Math.abs(this.y - STAD.UST - 0.06) < R + 0.05) { this.vy = (this.y > STAD.UST ? 1 : -1) * 3; this.vz *= -0.5; this.z = e * (L - 0.2); return; } }
    if (Math.abs(oz) <= L + R && az > L + R && Math.abs(this.x) < K && this.y < STAD.UST) this.bitti('gol'); if (az > L && az < L + 2.1 && Math.abs(this.x) < K + 0.1 && this.y < STAD.UST) { if (az > L + 1.7) { this.z = e * (L + 1.7); this.vz *= -0.15; this.vx *= 0.4; } if (Math.abs(this.x) > K - R) { this.x = Math.sign(this.x) * (K - R); this.vx *= -0.2; } } else if (az > L + 3 || Math.abs(this.x) > STAD.W + 2.5) { this.bitti('dis'); if (!this.sut && this.bekle <= 0) this.bekle = 1; this.vx *= 0.9; this.vz *= 0.9; this.x = clamp(this.x, -STAD.W - 5, STAD.W + 5); this.z = clamp(this.z, -L - 6, L + 6); }
  }
}
