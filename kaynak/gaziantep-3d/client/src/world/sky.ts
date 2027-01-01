import * as THREE from 'three';
import { U } from './materials';
/** Ufukta sis rengiyle birleşen gökyüzü kubbesi: güneş, bulut ve yıldız. */
export class Dome extends THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial> {
  constructor() { super(new THREE.SphereGeometry(1, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { low: { value: new THREE.Color() }, high: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, stars: { value: 0 }, time: U.time },
    vertexShader: 'varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 low, high, glow, sun; uniform float stars, time;
float h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(vec3(i, 1.)), h(vec3(i + vec2(1, 0), 1.)), f.x), mix(h(vec3(i + vec2(0, 1), 1.)), h(vec3(i + vec2(1, 1), 1.)), f.x), f.y); }
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return s; }
void main() { vec3 v = normalize(d); float y = max(v.y, 0.); vec3 c = mix(low, high, 1. - exp(-y * 4.2)); float s = max(dot(v, sun), 0.), up = smoothstep(0., .09, v.y); c += glow * up * (pow(s, 7.) * .2 + pow(s, 90.) * .45);
  if (y > .02) { vec2 p = v.xz / (y + .12) * 1.15 + time * .0035; float a = fbm(p), k = smoothstep(.5, .78, a) * smoothstep(.02, .22, y), lit = clamp((a - fbm(p + sun.xz * .22)) * 2.6 + .62, 0., 1.); vec3 cl = mix(mix(low, high, .35) * .82, low * .55 + glow * .52, lit); c = mix(c, cl, k * .85); s *= 1. - k * .9; }
  c += glow * up * smoothstep(.99965, .9998, s) * 9.;
  if (stars > 0.) { vec3 g = floor(v * 190.); vec3 f = fract(v * 190.) - .5; c += step(.9965, h(g)) * smoothstep(.35, .0, length(f)) * stars * smoothstep(.03, .3, y); }
  gl_FragColor = vec4(c, 1.);
#include <colorspace_fragment>
}` })); this.frustumCulled = false; this.renderOrder = -1; }
}
