// Sokak ışığı haritası: lambalar ve vitrinler yukarıdan bir dokuya çizilir, bütün malzemeler o dokudan aydınlanır
import * as THREE from 'three';
export const G={im:{value:null},imB:{value:new THREE.Vector4(0,0,420,0)},gece:{value:0},zaman:{value:0},gok:{value:new THREE.Color()}};
const C=THREE.ShaderChunk;
C.lights_pars_begin=`uniform sampler2D im;uniform vec4 imB;
vec3 sokakIsigi(vec3 vp,vec3 n){if(imB.w<.01)return vec3(0.);mat3 iv=transpose(mat3(viewMatrix));vec3 w=cameraPosition-iv*vp;vec2 u=(w.xz-imB.xy)/imB.z+.5;vec2 k=abs(u-.5)*2.;float s=1.-smoothstep(.85,1.,max(k.x,k.y));if(s<=0.)return vec3(0.);
 vec4 t=texture2D(im,u);float l=dot(t.rgb,vec3(.4,.4,.2));if(l<.0005)return vec3(0.);float h=w.y-(t.a/l-200.);vec3 N=iv*n;float e=1.2/imB.z*2.;vec2 g=vec2(dot(texture2D(im,u+vec2(e,0.)).rgb-texture2D(im,u-vec2(e,0.)).rgb,vec3(.4)),dot(texture2D(im,u+vec2(0.,e)).rgb-texture2D(im,u-vec2(0.,e)).rgb,vec3(.4)));
 vec3 L=normalize(vec3(g.x,l*.30+.0001,-0.+g.y));float yon=mix(.16+.30*max(dot(N,L),0.),.95,smoothstep(.3,.9,N.y));return t.rgb/(1.+l*.30)*yon*s*imB.w*(1.-smoothstep(5.,9.5,h));}
`+C.lights_pars_begin;
C.lights_fragment_end+=`\nreflectedLight.indirectDiffuse+=sokakIsigi(vViewPosition,geometryNormal)*diffuseColor.rgb;\n`;
THREE.Material.prototype.onBeforeCompile=function(s){s.uniforms.im=G.im;s.uniforms.imB=G.imB};
// malzemeye GLSL eki takar; ortak ışık değişkenlerini korur
export function yama(m,anahtar,f,un={}){const e=THREE.Material.prototype.onBeforeCompile;m.onBeforeCompile=function(s){e.call(this,s);Object.assign(s.uniforms,un);f(s)};m.customProgramCacheKey=()=>anahtar;return m}
export class IsikHarita{
  constructor(kare,lambalar){this.k=kare;this.l=lambalar;this.rt=new THREE.WebGLRenderTarget(720,720,{type:THREE.HalfFloatType,depthBuffer:false,generateMipmaps:false});G.im.value=this.rt.texture;const N=this.N=900;
    this.g=new THREE.InstancedBufferGeometry();const p=new THREE.PlaneGeometry(2,2);this.g.index=p.index;this.g.setAttribute('position',p.attributes.position);this.a=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4);this.r=new THREE.InstancedBufferAttribute(new Float32Array(N*3),3);this.g.setAttribute('yer',this.a);this.g.setAttribute('rk',this.r);
    this.m=new THREE.ShaderMaterial({uniforms:{m:{value:new THREE.Vector3()}},depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendEquation:THREE.AddEquation,
      vertexShader:'attribute vec4 yer;attribute vec3 rk;uniform vec3 m;varying vec2 p;varying vec4 c;void main(){p=position.xy;vec2 w=(yer.xz-m.xy+p*yer.w)/m.z*2.;c=vec4(rk,dot(rk,vec3(.4,.4,.2))*(yer.y+200.));gl_Position=vec4(w,0.,1.);}',
      fragmentShader:'varying vec2 p;varying vec4 c;void main(){float r=length(p);float s=max(0.,1.-r*r);gl_FragColor=c*s*s/(1.+r*r*7.);}'});
    this.s=new THREE.Scene();const o=new THREE.Mesh(this.g,this.m);o.frustumCulled=false;this.s.add(o);this.c=new THREE.Camera();this.x=1e9}
  guncelle(x,z,gece){G.gece.value=gece;G.imB.value.w=gece*.7;if(gece<.01||Math.hypot(x-this.x,z-this.z)<14)return;const S=420;x=Math.round(x/(S/720))*(S/720);z=Math.round(z/(S/720))*(S/720);this.x=x;this.z=z;
    let n=0;for(const q of this.l){if(Math.abs(q[0]-x)>S/2+18||Math.abs(q[2]-z)>S/2+18)continue;if(n>=this.N)break;this.a.setXYZW(n,q[0],q[1],q[2],q[3]);this.r.setXYZ(n,q[4],q[5],q[6]);n++}this.g.instanceCount=n;this.a.needsUpdate=this.r.needsUpdate=true;this.m.uniforms.m.value.set(x,z,S);G.imB.value.set(x,z,S,gece*.7);
    const k=this.k,e=k.getRenderTarget(),c=new THREE.Color();k.getClearColor(c);const al=k.getClearAlpha();k.setRenderTarget(this.rt);k.setClearColor(0,0);k.clear();k.render(this.s,this.c);k.setRenderTarget(e);k.setClearColor(c,al)}
}
