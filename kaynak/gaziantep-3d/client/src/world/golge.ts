import * as THREE from 'three';

/** Uzak gölge: şehrin geniş bir parçasının derinliği güneşten bir kez çizilir, ancak uzaklaşınca, saat değişince ya da yeni parça gelince yenilenir. Yakındaki kesin gölgenin bittiği yerde devreye girer. */
const W = 460, SIZE = 2048, tex = new THREE.DepthTexture(SIZE, SIZE, THREE.UnsignedIntType); tex.compareFunction = THREE.LessEqualCompare; tex.minFilter = tex.magFilter = THREE.LinearFilter;
const G = { map: { value: tex }, mat: { value: new THREE.Matrix4() }, on: { value: 0 } };
export const FAR_BUILDING = 1, FAR_LEAF = 2;

/** Gölgelendiriciye uzak gölgeyi ekler. */
export function farShadow(s: { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string }) {
  s.uniforms.uFar = G.map; s.uniforms.uFarM = G.mat; s.uniforms.uFarOn = G.on;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uFarM; varying vec3 vFar;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nq = instanceMatrix * q;\n#endif\nq = modelMatrix * q; q.xyz += inverseTransformDirection(transformedNormal, viewMatrix) * 0.7; vFar = (uFarM * q).xyz; }');
  s.fragmentShader = s.fragmentShader.replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>
uniform sampler2DShadow uFar; uniform float uFarOn; varying vec3 vFar;
float farLight() { vec2 e = abs(vFar.xy - 0.5); float k = uFarOn * smoothstep(0.5, 0.46, max(e.x, e.y));
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  vec2 n = abs(vDirectionalShadowCoord[ 0 ].xy / vDirectionalShadowCoord[ 0 ].w - 0.5); k *= smoothstep(0.42, 0.49, max(n.x, n.y));
#endif
  if (k <= 0.0) return 1.0; const float t = 0.8 / ${SIZE}.0; float z = vFar.z - 0.0006, l = (texture(uFar, vec3(vFar.xy + vec2(-t, -t), z)) + texture(uFar, vec3(vFar.xy + vec2(t, -t), z)) + texture(uFar, vec3(vFar.xy + vec2(-t, t), z)) + texture(uFar, vec3(vFar.xy + vec2(t, t), z))) * 0.25; return mix(1.0, l, k); }`)
    .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= farLight();'));
}

export class FarShadow {
  private readonly cam = new THREE.OrthographicCamera(-W, W, W, -W, 10, 1900); private readonly rt = new THREE.WebGLRenderTarget(SIZE, SIZE, { depthTexture: tex }); private readonly solid = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); private readonly leaf: THREE.MeshBasicMaterial;
  private readonly last = new THREE.Vector3(1e9, 0, 0); private readonly dir = new THREE.Vector3(); private count = -1; private when = -9;
  constructor(private readonly r: THREE.WebGLRenderer, private readonly scene: THREE.Scene, map: THREE.Texture | null) { this.leaf = new THREE.MeshBasicMaterial({ colorWrite: false, map, alphaTest: 0.4, side: THREE.DoubleSide }); }
  update(at: { x: number; y: number; z: number }, sun: THREE.Vector3, chunks: number, time: number) {
    const c = this.cam, moved = Math.hypot(at.x - this.last.x, at.z - this.last.z), turned = this.dir.distanceToSquared(sun) > 1e-5; if (!(moved > 90 || turned || (chunks !== this.count && time - this.when > 2.5))) return; this.count = chunks; this.when = time; this.last.set(at.x, at.y, at.z); this.dir.copy(sun);
    c.position.copy(this.last).addScaledVector(sun, 950); c.lookAt(this.last); c.updateMatrixWorld(); G.mat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const { r, scene } = this, auto = r.shadowMap.autoUpdate, clear = r.autoClear, bg = scene.background, old = r.getRenderTarget(), info = r.info.autoReset; r.shadowMap.autoUpdate = false; scene.background = null; r.info.autoReset = false; r.setRenderTarget(this.rt); r.autoClear = false; r.clear();
    c.layers.set(FAR_BUILDING); scene.overrideMaterial = this.solid; r.render(scene, c); c.layers.set(FAR_LEAF); scene.overrideMaterial = this.leaf; r.render(scene, c);
    scene.overrideMaterial = null; scene.background = bg; r.setRenderTarget(old); r.shadowMap.autoUpdate = auto; r.autoClear = clear; r.info.autoReset = info; G.on.value = 1;
  }
}
