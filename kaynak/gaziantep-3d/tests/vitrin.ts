// Model vitrini: tarayıcıda tek tek modellere bakmak için (tests/vitrin.mjs derler).
import * as THREE from 'three';
type M = { n: number; t: number; lo: number[]; s: number; d: string };
const COL = [[0.72, 0.5, 0.4], [0.3, 0.36, 0.48], [0.2, 0.22, 0.28], [0.14, 0.1, 0.08], [0.08, 0.075, 0.07], [0.85, 0.83, 0.8], [0.5, 0.4, 0.3]];
async function mesh(m: M, bronze: boolean) {
  const s = atob(m.d), a = Uint8Array.from(s, (c) => c.charCodeAt(0)), b = await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(), n = m.n, q = new Uint16Array(b, 0, n * 3), N = new Int8Array(b, n * 6, n * 3), L = new Uint8Array(b, n * 9, n * 3), T = new Uint16Array(b.slice(n * 12)), pos = new Float32Array(n * 3), nr = new Float32Array(n * 3), col = new Float32Array(n * 3), idx: number[] = [];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { pos[i * 3 + k] = m.lo[k]! + q[k * n + i]! * m.s; nr[i * 3 + k] = N[k * n + i]! / 127; col[i * 3 + k] = bronze ? [0.26, 0.2, 0.13][k]! : COL[L[n + i]!]![k]! * (L[2 * n + i]! / 80 || 1); }
  for (let i = 0; i < m.t; i++) idx.push(T[i]!, T[m.t + i]!, T[2 * m.t + i]!); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: bronze ? 0.42 : 0.85, metalness: bronze ? 0.55 : 0 }));
}
(window as never as { ciz: unknown }).ciz = async (list: { m: M; x: number; yaw: number }[], cam: number[], bronze: boolean) => {
  const r = new THREE.WebGLRenderer({ antialias: true }); r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.ACESFilmicToneMapping; document.body.replaceChildren(r.domElement); const sc = new THREE.Scene(); sc.background = new THREE.Color(0xb8c8d4); sc.add(new THREE.HemisphereLight(0xdfeaff, 0x8a7a62, 1.6)); const d = new THREE.DirectionalLight(0xfff0dc, 3); d.position.set(-3, 5, -4); sc.add(d);
  for (const q of list) { const o = await mesh(q.m, bronze); o.position.x = q.x; o.rotation.y = q.yaw; sc.add(o); } const c = new THREE.PerspectiveCamera(cam[6] ?? 35, innerWidth / innerHeight, 0.05, 100); c.position.set(cam[0]!, cam[1]!, cam[2]!); c.lookAt(cam[3]!, cam[4]!, cam[5]!); r.render(sc, c);
};
