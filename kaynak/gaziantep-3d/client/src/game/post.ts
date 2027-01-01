import * as THREE from 'three';
import { N8AOPass } from 'n8ao';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
/** Köşelere ve temas noktalarına ortam gölgesi veren son işlem. */
export class Post {
  private readonly c: EffectComposer; private readonly ao: N8AOPass; private w = 0; private h = 0; private pr = 0;
  constructor(private readonly r: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) { this.c = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType })); this.ao = new N8AOPass(scene, camera, 4, 4); const q = this.ao.configuration; q.aoRadius = 1.6; q.distanceFalloff = 0.6; q.intensity = 2.6; q.halfRes = true; q.gammaCorrection = false; this.ao.setQualityMode('Medium'); this.c.addPass(this.ao); this.c.addPass(new OutputPass()); this.c.addPass(new SMAAPass()); }
  render() { const s = this.r.getSize(new THREE.Vector2()), p = this.r.getPixelRatio(); if (s.x !== this.w || s.y !== this.h || p !== this.pr) { [this.w, this.h, this.pr] = [s.x, s.y, p]; this.c.setPixelRatio(p); this.c.setSize(s.x, s.y); } this.c.render(); }
  dispose() { this.ao.dispose?.(); this.c.dispose(); }
}
