import * as THREE from 'three';
import { hash } from '../world/geo';
import type { Region } from '../../../shared/types';
import type { Game } from './game';
/** Süreli görev: haritadaki gerçek bir yere yetişme. Varış yeri, o yere en yakın yol şerididir. */
export interface Goal { name: string; text: string; x: number; z: number; left: number; total: number; dist: number }
const SAY: Record<string, string> = { okul: 'Şu okula yetiş', cami: 'Camiye yetiş', saglik: 'Acele et, sağlık merkezine', muze: 'Müzeye yetiş', yapi: 'Buraya yetiş', akaryakit: 'Yakıt bitiyor, istasyona', banka: 'Banka kapanmadan yetiş', otel: 'Yolcuyu otele bırak' };
/** Haritadaki tür bazen yanlış (okul diye yazılmış hastane gibi): ad da türe uymalı. */
const FITS: Record<string, RegExp> = { okul: /okul|lise|koleji?\b|üniversite|fakülte/i, cami: /cami|mescid|mescit/i, saglik: /hastane|sağlık|poliklinik|tıp merkezi/i, muze: /müze/i, otel: /otel|hotel|konak/i };
/** Hedefin üstündeki ışık sütunu. */
export class Isik {
  private readonly beam = new THREE.Group(); private readonly mat: THREE.ShaderMaterial;
  constructor(scene: THREE.Scene, renk = 0xffb733) {
    const k = new THREE.Color(renk), l = k.clone().lerp(new THREE.Color(0xffffff), 0.35);
    const mat = this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 q; varying vec3 n, v; void main() { q = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalMatrix * normal; v = -p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: `uniform float t; varying vec2 q; varying vec3 n, v; void main() { float e = 1.0 - abs(dot(normalize(n), normalize(v))), a = pow(1.0 - q.y, 1.1) * (0.2 + 0.5 * e * e) * (0.9 + 0.1 * sin(q.y * 60.0 - t * 4.0)); gl_FragColor = vec4(mix(vec3(${k.r.toFixed(3)}, ${k.g.toFixed(3)}, ${k.b.toFixed(3)}), vec3(${l.r.toFixed(3)}, ${l.g.toFixed(3)}, ${l.b.toFixed(3)}), e), a); }` });
    void mat; const c = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 90, 32, 1, true).translate(0, 45, 0), this.mat), ring = new THREE.Mesh(new THREE.RingGeometry(3.0, 3.5, 40).rotateX(-Math.PI / 2).translate(0, 0.12, 0), new THREE.MeshBasicMaterial({ color: renk, transparent: true, opacity: 0.85, depthWrite: false })); c.renderOrder = 3; this.beam.add(c, ring); this.beam.visible = false; scene.add(this.beam);
  }
  goster(y: number | null, x = 0, z = 0, time = 0) { this.beam.visible = y !== null; if (y === null) return; this.mat.uniforms.t!.value = time; this.beam.position.set(x, y, z); }
}
export class Missions {
  goal: Goal | null = null; done = 0; best = 0; onEvent: ((kind: 'yeni' | 'vardi' | 'bitti', g: Goal) => void) | null = null; private readonly isik: Isik; private seed = Date.now() % 1e6; private readonly past: string[] = [];
  constructor(private readonly g: Game, private readonly r: Region, scene: THREE.Scene) {
    this.isik = new Isik(scene);
  }
  private rnd() { return hash(this.seed++, 5.1); }
  /** Yeni hedef seçer; araçtaysan uzak, yayaysan yakın. */
  start(): Goal | null {
    const g = this.g, T = g.traffic; g.kurye.birak(); if (!T || !this.r.places.length) return null; const car = !!g.driving, lo = car ? 350 : 130, hi = car ? 1500 : 420, l = this.r.places.filter((p) => SAY[p[1]] && (FITS[p[1]]?.test(p[0]) ?? true) && p[0].length > 3 && p[0].length < 46 && !this.past.includes(p[0]) && Math.abs(p[2] - g.x) < hi && Math.abs(p[3] - g.z) < hi && Math.hypot(p[2] - g.x, p[3] - g.z) > lo), kinds = [...new Set(l.map((p) => p[1]))];
    for (let k = 0; k < 40 && l.length; k++) { const kind = kinds[Math.floor(this.rnd() * kinds.length)]!, m = l.filter((p) => p[1] === kind), p = m[Math.floor(this.rnd() * m.length)]!, at = T.nearLane(p[2], p[3], 60); if (!at) continue; const d = Math.hypot(at.x - g.x, at.z - g.z), total = Math.round((car ? 22 + (d * 1.45) / 10.5 : 25 + (d * 1.4) / 3.6) / 5) * 5; this.past.push(p[0]); if (this.past.length > 30) this.past.shift(); this.goal = { name: p[0], text: SAY[kind]!, x: at.x, z: at.z, left: total, total, dist: d }; this.onEvent?.('yeni', this.goal); return this.goal; } return null;
  }
  stop() { this.goal = null; this.done = 0; this.isik.goster(null); }
  update(dt: number, time: number) {
    const q = this.goal, g = this.g; this.isik.goster(q && g.world.height(q.x, q.z), q?.x, q?.z, time); if (!q) return; q.dist = Math.hypot(q.x - g.x, q.z - g.z); if (g.view !== 'kus' && !g.busy) q.left -= dt;
    if (q.dist < (g.driving ? 5.5 : 3.8)) { this.done++; this.best = Math.max(this.best, this.done); this.goal = null; this.onEvent?.('vardi', q); this.start(); } else if (q.left <= 0) { this.goal = null; this.onEvent?.('bitti', q); this.done = 0; }
  }
}
