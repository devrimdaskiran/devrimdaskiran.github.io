import * as THREE from 'three';
import type { Region } from '../../../shared/types';
import { clamp, hash } from '../world/geo';
import { hex, paint, plain } from '../world/models';
import type { PeopleMesh } from '../world/people';
import { speedOf } from './car';
import type { Game } from './game';
import { Isik, type Goal } from './gorev';
/** Kuryelik: haritadaki gerçek bir dükkândan paketi al, gerçek bir adrese götür, paranı al. Ücret ve süre oyunun hesabıdır. */
export interface Teklif { mal: string; nereden: string; nereye: string; ax: number; az: number; bx: number; bz: number; yol: number; ucret: number; sure: number; /** Yolcu taşıma: arabayla yanaşıp durmak gerekir. */ yolcu?: boolean }
const MAL: Record<string, string[]> = { yemek: ['Sıcak lahmacun', 'Beyran siparişi', 'Kebap paketi', 'Baklava kutusu', 'Öğle yemeği'], kuyumcu: ['Mühürlü zarf', 'Hediye kutusu'], dukkan: ['Koli', 'Kumaş topu', 'Yedek parça', 'Kitap paketi', 'Hediye paketi'], saglik: ['İlaç poşeti', 'Tahlil zarfı'], banka: ['Evrak çantası'] }, VARIS = ['okul', 'saglik', 'banka', 'otel', 'yapi', 'dukkan', 'muze', 'kuyumcu'];
export class Kurye {
  is: Teklif | null = null; elde = false; goal: Goal | null = null; onEvent: ((k: 'basladi' | 'aldi' | 'teslim' | 'birakti', t: Teklif, para: number, zamaninda: boolean) => void) | null = null; private readonly isik: Isik; readonly kutu: THREE.Mesh; private seed = Date.now() % 1e6;
  /** Yol kenarında bekleyen ya da yeni inen yolcu. */ readonly kisi = new THREE.Group(); private kalan = 0;
  constructor(private readonly g: Game, private readonly r: Region, scene: THREE.Scene, private readonly m: PeopleMesh) { m.mesh.count = 1; m.mesh.setMatrixAt(0, new THREE.Matrix4()); this.kisi.add(m.mesh); this.kisi.visible = false; scene.add(this.kisi); this.isik = new Isik(scene, 0x35d07a); const b = (w: number, h: number, d: number, y: number, k: number) => paint(plain(new THREE.BoxGeometry(w, h, d).translate(0, y, 0)), () => hex(k)); this.kutu = new THREE.Mesh(b(0.4, 0.42, 0.34, 0, 0xc4501e), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 })); const s = new THREE.Mesh(b(0.41, 0.06, 0.35, 0.08, 0xf2f0e8), this.kutu.material); this.kutu.add(s); this.kutu.castShadow = true; this.kutu.visible = false; scene.add(this.kutu); }
  get carpan() { return (this.g.cep.var_('canta') ? 0.25 : 0) + 1 + Math.min(20, Math.floor(this.g.cep.c.is / 3)) * 0.05; }
  private rnd() { return hash(this.seed++, 9.3); }
  /** Çevreden üç iş: yakın, orta, uzak. */
  teklifler(): Teklif[] {
    const g = this.g, T = g.traffic, o: Teklif[] = []; if (!T || !this.r.places.length) return o; const near = this.r.places.filter((p) => p[0].length > 3 && p[0].length < 40 && Math.abs(p[2] - g.x) < 3200 && Math.abs(p[3] - g.z) < 3200), al = near.filter((p) => MAL[p[1]] && Math.hypot(p[2] - g.x, p[3] - g.z) < 420).concat(near.filter((p) => MAL[p[1]] && Math.hypot(p[2] - g.x, p[3] - g.z) < 1100)), ver = near.filter((p) => VARIS.includes(p[1]));
    for (const [lo, hi] of [[150, 450], [500, 1200], [1300, 2800]] as const) for (let k = 0; k < 60; k++) { const a = al[Math.floor(this.rnd() * Math.min(al.length, 400))]; if (!a) break; if (o.some((t) => t.nereden === a[0])) continue; const b = ver[Math.floor(this.rnd() * ver.length)]!, d = Math.hypot(a[2] - b[2], a[3] - b[3]); if (d < lo || d > hi || a[0] === b[0]) continue; const A = T.nearLane(a[2], a[3], 60), B = T.nearLane(b[2], b[3], 60); if (!A || !B) continue; const l = MAL[a[1]]!, yol = Math.round(Math.hypot(A.x - B.x, A.z - B.z) * 1.35); o.push({ mal: l[Math.floor(this.rnd() * l.length)]!, nereden: a[0], nereye: b[0], ax: A.x, az: A.z, bx: B.x, bz: B.z, yol, ucret: Math.round(((45 + yol * 0.09) * this.carpan) / 5) * 5, sure: Math.round(((this.g.cep.var_('termos') ? 1.3 : 1) * (50 + yol / (yol < 650 ? 3.4 : 7))) / 10) * 10 }); break; }
    return o;
  }
  /** Arabayla taşınacak iki yolcu: yakın ve uzak. */
  yolcular(): Teklif[] {
    const g = this.g, T = g.traffic, o: Teklif[] = []; if (!T || !this.r.places.length) return o; const near = this.r.places.filter((p) => p[0].length > 3 && p[0].length < 40 && Math.abs(p[2] - g.x) < 4200 && Math.abs(p[3] - g.z) < 4200), al = near.filter((p) => Math.hypot(p[2] - g.x, p[3] - g.z) < 500), ver = near.filter((p) => VARIS.includes(p[1]));
    for (const [lo, hi] of [[600, 1600], [1700, 4000]] as const) for (let k = 0; k < 60; k++) { const a = al[Math.floor(this.rnd() * al.length)], b = ver[Math.floor(this.rnd() * ver.length)]; if (!a || !b) break; const d = Math.hypot(a[2] - b[2], a[3] - b[3]); if (d < lo || d > hi) continue; const A = T.nearLane(a[2], a[3], 60), B = T.nearLane(b[2], b[3], 60); if (!A || !B) continue; const yol = Math.round(Math.hypot(A.x - B.x, A.z - B.z) * 1.35); o.push({ mal: 'Yolcu', nereden: a[0], nereye: b[0], ax: A.x, az: A.z, bx: B.x, bz: B.z, yol, ucret: Math.round((60 + yol * 0.1) / 5) * 5, sure: Math.round((60 + yol / 7.5) / 10) * 10, yolcu: true }); break; }
    return o;
  }
  private kenar(x: number, z: number, d: number) { const g = this.g, a = g.traffic?.nearLane(x, z, 20); let X = x, Z = z; if (a) for (let k = 1.5; k < 10; k += 0.5) { X = x + Math.cos(a.yaw) * k; Z = z - Math.sin(a.yaw) * k; const l = g.world.layer(X, Z); if (l !== 0 && l !== 1) { X += Math.cos(a.yaw) * 0.4; Z -= Math.sin(a.yaw) * 0.4; break; } } const k = this.kisi; k.position.set(X, g.world.ground(X, Z), Z); k.rotation.y = Math.atan2(X - x, Z - z) + d; this.m.wear(0, this.rnd()); }
  basla(t: Teklif) { this.g.missions.stop(); this.is = t; this.elde = false; this.kalan = 0; this.hedef(); this.onEvent?.('basladi', t, 0, true); }
  birak() { const t = this.is; if (!t) return; this.is = this.goal = null; this.elde = false; this.kisi.visible = false; this.isik.goster(null); this.onEvent?.('birakti', t, 0, false); }
  private hedef() { const t = this.is!, g = this.g, [x, z] = this.elde ? [t.bx, t.bz] : [t.ax, t.az]; this.goal = { name: this.elde ? t.nereye : t.nereden, text: t.yolcu ? (this.elde ? 'Yolcu: yanına çek ve dur' : 'Yolcu: arabayla yanaş ve dur') : this.elde ? `${t.mal}: teslim et` : `${t.mal}: paketi al`, x, z, left: this.elde ? t.sure : 0, total: this.elde ? t.sure : 0, dist: Math.hypot(x - g.x, z - g.z) }; }
  update(dt: number, time: number) {
    const q = this.goal, g = this.g, t = this.is; this.isik.goster(q && g.world.height(q.x, q.z), q?.x, q?.z, time); this.kutu.visible = this.elde && !t?.yolcu && !g.ride && !(g.driving && g.driving.s.spec.track) && !(g.view === 'birinci' && !g.driving) && g.view !== 'kus'; if (this.kutu.visible) { const p = g.pose(), s = Math.sin(p.yaw), c = Math.cos(p.yaw), d = g.driving ? 0.62 : 0.3; this.kutu.position.set(p.x + s * d, p.y + (g.driving ? 1.05 : 1.22), p.z + c * d); this.kutu.rotation.y = p.yaw; }
    if (this.kalan > 0 && (this.kalan -= dt) <= 0) this.kisi.visible = false; if (t?.yolcu && !this.elde && q) { const yakin = Math.hypot(q.x - g.x, q.z - g.z) < 140 && g.view !== 'kus'; if (yakin && !this.kisi.visible) this.kenar(q.x, q.z, 0); this.kisi.visible = yakin; }
    if (!q || !t || g.busy) return; q.dist = Math.hypot(q.x - g.x, q.z - g.z); if (this.elde && g.view !== 'kus') q.left = Math.max(0, q.left - dt); if (q.dist > (t.yolcu ? 9 : g.driving ? 6 : 4) || g.view === 'kus' || g.ride) return; if (t.yolcu && (!g.driving || !g.driving.s.spec.track || Math.abs(speedOf(g.driving.s)) > 1.5)) return;
    if (!this.elde) { this.elde = true; this.kisi.visible = false; this.hedef(); this.onEvent?.('aldi', t, 0, true); return; } const vakit = q.left > 0, para = Math.round(vakit ? t.ucret * (1 + 0.3 * clamp(q.left / q.total, 0, 1)) : t.ucret * 0.6); this.is = this.goal = null; this.elde = false; this.isik.goster(null); this.kutu.visible = false; if (t.yolcu) { this.kenar(t.bx, t.bz, 0); this.kisi.visible = true; this.kalan = 9; } g.cep.c.is++; g.cep.c.kazanc += para; g.cep.ekle(para); this.onEvent?.('teslim', t, para, vakit);
  }
}
