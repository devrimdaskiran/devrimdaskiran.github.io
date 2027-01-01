import * as THREE from 'three';
/** Dokulu, iskeletli hayvanlar. Modeller, dokular ve hareketler 0 A.D. oyunundan (Wildfire Games, CC BY-SA 3.0); tools/hayvan3d ile çevrildi. Kemikler ekran kartında hesaplanır: her hayvan kendi adımında yürür. */
interface Head { n: number; t: number; kemik: number; kare: number[]; sure: number[]; adim: number }
export interface Tur { head: Head; geo: THREE.BufferGeometry; kemik: THREE.DataTexture; doku: string }
type Paket = Map<string, [number, number]>;
const paketler = new Map<string, Promise<[ArrayBuffer, Paket]>>();
const paket = (ad: string) => { let p = paketler.get(ad); if (!p) paketler.set(ad, (p = (async () => { const r = await fetch(`./figur/${ad}.bin`); if (!r.ok) throw new Error(`${ad} indirilemedi (${r.status})`); const b = await r.arrayBuffer(), L = new DataView(b).getUint32(0, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, L))) as Record<string, [number, number]>; return [b, new Map(Object.entries(j).map(([k, [a, n]]) => [k, [a + 4 + L, n]]))] as [ArrayBuffer, Paket]; })())); return p; };
async function tur(ad: string, file: string, skin: string): Promise<Tur> {
  const [b, j] = await paket(file), [at] = j.get(`${ad}.bin`)!, L = new DataView(b).getUint32(at, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, at + 4, L))) as Head, n = head.n; let o = at + 4 + L; const take = <T>(C: { new (b: ArrayBuffer, o: number, n: number): T; BYTES_PER_ELEMENT: number }, k: number): T => { const q = new C(b, o, k); o += k * C.BYTES_PER_ELEMENT; return q; };
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(take(Float32Array, n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(take(Float32Array, n * 2), 2)); g.setAttribute('normal', new THREE.BufferAttribute(take(Int8Array, n * 4), 4, true)); g.setAttribute('ji', new THREE.BufferAttribute(take(Uint8Array, n * 4), 4)); g.setAttribute('jw', new THREE.BufferAttribute(take(Uint8Array, n * 4), 4, true));
  const rows = head.kare.reduce((a, c) => a + c, 0), k = new THREE.DataTexture(take(Uint16Array, rows * head.kemik * 12), head.kemik * 3, rows, THREE.RGBAFormat, THREE.HalfFloatType); k.needsUpdate = true; g.setIndex(new THREE.BufferAttribute(take(Uint16Array, head.t), 1));
  const [a, m] = j.get(`${skin}.webp`)!; return { head, geo: g, kemik: k, doku: URL.createObjectURL(new Blob([new Uint8Array(b, a, m)], { type: 'image/webp' })) };
}
const VERT = `uniform sampler2D uKemik; attribute vec4 ji, jw; attribute vec4 aHal;
mat4 kem(float j, float r) { int x = int(j + 0.5) * 3, y = int(r + 0.5); vec4 a = texelFetch(uKemik, ivec2(x, y), 0), b = texelFetch(uKemik, ivec2(x + 1, y), 0), c = texelFetch(uKemik, ivec2(x + 2, y), 0); return mat4(a.x, b.x, c.x, 0.0, a.y, b.y, c.y, 0.0, a.z, b.z, c.z, 0.0, a.w, b.w, c.w, 1.0); }
mat4 duru(float bas, float n, float f) { float a = floor(f), t = f - a, r0 = bas + mod(a, n), r1 = bas + mod(a + 1.0, n); mat4 m = mat4(0.0); for (int i = 0; i < 4; i++) { float w = jw[i]; if (w > 0.004) m += (kem(ji[i], r0) * (1.0 - t) + kem(ji[i], r1) * t) * w; } return m; }
mat4 iskelet() { float k = fract(aHal.w); mat4 m = mat4(0.0); float w = aHal.x < 0.0 ? 0.0 : min(1.0, aHal.y); if (w > 0.01) m += duru(0.0, NY, aHal.x) * w; if (w < 0.99) m += duru(aHal.w, ND, aHal.z) * (1.0 - w); return m; }`;
export const KAP = 32;
/** Bir türün bütün örnekleri. aHal: yürüyüş karesi, yürüme oranı, duruş karesi, duruşun ilk satırı. */
export class Suru {
  readonly mesh: THREE.InstancedMesh; readonly hal: THREE.InstancedBufferAttribute;
  constructor(readonly t: Tur, scene: THREE.Scene) {
    const g = t.geo.clone(); this.hal = new THREE.InstancedBufferAttribute(new Float32Array(KAP * 4), 4); g.setAttribute('aHal', this.hal); const m = new THREE.MeshStandardMaterial({ roughness: 0.82, side: THREE.DoubleSide, alphaTest: 0.5 }), map = new THREE.TextureLoader().load(t.doku); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.wrapS = map.wrapT = THREE.RepeatWrapping; m.map = map;
    const inject = (depth: boolean) => (s: { vertexShader: string; fragmentShader: string; uniforms: Record<string, { value: unknown }> }) => { s.uniforms.uKemik = { value: t.kemik }; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n#define NY ${t.head.kare[0]!.toFixed(1)}\n#define ND ${t.head.kare[1]!.toFixed(1)}\n${VERT}`); if (depth) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = (iskelet() * vec4(position, 1.0)).xyz;'); else { s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'mat4 isk = iskelet(); vec3 objectNormal = normalize(mat3(isk) * normal);').replace('#include <begin_vertex>', 'vec3 transformed = (isk * vec4(position, 1.0)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n{ vec3 k = diffuseColor.rgb; float gri = dot(k, vec3(0.3, 0.55, 0.15)); diffuseColor.rgb = mix(vec3(gri), k, 0.95) * 1.12; }'); } };
    m.onBeforeCompile = inject(false); m.customProgramCacheKey = () => `h3-${t.head.kare.join()}`; const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = inject(true); d.customProgramCacheKey = () => `h3g-${t.head.kare.join()}`;
    this.mesh = new THREE.InstancedMesh(g, m, KAP); this.mesh.customDepthMaterial = d; this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.count = 0; this.mesh.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(this.mesh);
  }
  /** Duruşlardan biri: ilk satır ve hız (kare/sn). */
  durus(seed: number, time: number): [number, number] { const k = this.t.head.kare, i = 1 + (Math.floor(seed * 97) % (k.length - 1)); let r = 0; for (let j = 0; j < i; j++) r += k[j]!; return [(time / this.t.head.sure[i]! + seed * 7) * k[i]!, r]; }
}
export const surular = { ac: (ad: string, file: string, skin = ad) => tur(ad, file, skin) };
