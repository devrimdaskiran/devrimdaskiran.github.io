// İnsanlar: MakeHuman tabanlı (CC0) kemikli gövdeler, tek dokudan okunan kemik matrisleriyle toplu çizilir
import * as THREE from 'three';
import {kis,ara,renk,aciFark,tuval,doku} from './temel.js?v=807386aa';
const KS=17,UST=[-1,0,1,2,3,2,5,6,2,8,9,0,11,12,0,14,15];
const TEN=['#d9a07c','#c98e69','#e2ae8b','#b97f5c','#dda687'],SAC=['#17110e','#231811','#3a261a','#0f0d0c','#4d3423'],BEYAZ=['#8d8a86','#b9b6b0','#6f6b67'],
 KOYU=['#23282f','#2d3b2f','#5a2420','#20304a','#3a3530','#171819','#6b5638','#4b5a66','#6d2a35','#2e4a52'],ACIK=['#8fa5b8','#d9d3c5','#b4552f','#7a8f6d','#c9a64f','#a33b3b','#4d6f94','#e6e2da','#93708f'],KOT=['#2b3a52','#1e2a3d','#4b5f7c','#22252b','#3a3d40','#5b5344','#77694f'],ORTU=['#7d2b3a','#d8cdb8','#2f4a6d','#58674a','#8a5a78','#33383d','#c9a27a','#a34a3a','#cfd6da'];
const MT=[['mont',.2],['gomlek',.14],['dede',.12],['genc',.12],['kadin',.14],['manto',.11],['teyze',.09],['kizt',.08]];
export function insanCoz(buf){const n=new DataView(buf).getUint32(0,true),l=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n))),o0=4+n,o={};
  for(const q of l){let p=o0+q.bas;const al=(T,k)=>{const a=new T(buf,p,k);p+=Math.ceil(k*T.BYTES_PER_ELEMENT/4)*4;return a};q.g=q.say.map(([v,t])=>{const g=new THREE.InstancedBufferGeometry(),P=al(Int16Array,v*3),NM=new Int8Array(buf,p,v*3),m=new Uint8Array(buf,p+v*3,v);p+=Math.ceil(v)*4;const b=new Uint8Array(buf,p,v*4),w=new Uint8Array(buf,p+v*4,v*4);p+=v*8;const ix=al(Uint16Array,t*3);
      const f=new Float32Array(v*3);for(let i=0;i<v*3;i++)f[i]=P[i]/10000;const nn=new Float32Array(v*3);for(let i=0;i<v*3;i++)nn[i]=NM[i]/127;
      g.setAttribute('position',new THREE.BufferAttribute(f,3));g.setAttribute('normal',new THREE.BufferAttribute(nn,3));g.setAttribute('mal',new THREE.BufferAttribute(new Float32Array(m),1));g.setAttribute('ki',new THREE.BufferAttribute(new Float32Array(b),4));g.setAttribute('kw',new THREE.BufferAttribute(new Uint8Array(w),4,true));g.setIndex(new THREE.BufferAttribute(ix,1));return g});o[q.ad]=q}
  return o}
const STIL={yokup:0,mont:1,gomlek:2,dede:3,genc:4,kadin:5,manto:6,teyze:7,kizt:8};
const VS=`uniform sampler2D kmt;attribute vec4 ki,kw;attribute float mal,kim;attribute vec3 cT,cU,cA,cS;
varying vec3 vR,vRn,vT,vU,vA,vS;varying float vMal;
mat4 kem(float b){int x=int(b+.5)*3,y=int(kim+.5);vec4 a=texelFetch(kmt,ivec2(x,y),0),c=texelFetch(kmt,ivec2(x+1,y),0),d=texelFetch(kmt,ivec2(x+2,y),0);return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);}`;
const VM=`mat4 sk=kem(ki.x)*kw.x+kem(ki.y)*kw.y+kem(ki.z)*kw.z+kem(ki.w)*kw.w;vR=position;vRn=normal;vMal=mal;vT=cT;vU=cU;vA=cA;vS=cS;`;
const FS=`uniform vec3 cb,cp,cs;uniform vec3 gz;uniform float stil;uniform sampler2D yazi;varying vec3 vR,vRn,vT,vU,vA,vS;varying float vMal;
float ih(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float in3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(ih(i),ih(i+vec3(1,0,0)),f.x),mix(ih(i+vec3(0,1,0)),ih(i+vec3(1,1,0)),f.x),f.y),mix(mix(ih(i+vec3(0,0,1)),ih(i+vec3(1,0,1)),f.x),mix(ih(i+vec3(0,1,1)),ih(i+vec3(1,1,1)),f.x),f.y),f.z);}
float cz(float x,float w){return 1.-smoothstep(w,w+.0015+fwidth(x),abs(x));}
float iBump=0.,iPur=.8;
vec3 insanRenk(){vec3 p=vR,c,gS=vS;float forma=step(1.5,vS.r);gS.r-=2.*forma;float ax=abs(p.x);int m=int(vMal+.5);float on=step(0.,vRn.z);
 if(m==0){c=vT;vec3 e=vec3(ax,p.y,p.z)-gz;float yuz=smoothstep(.0,.03,e.z+.05)*step(p.y,gz.y+.12)*step(gz.y-.16,p.y);
  c*=.94+.12*in3(p*60.);c=mix(c,c*vec3(1.06,.80,.76),yuz*(.55*exp(-pow(length(vec2(ax-.040,e.y+.034))/.022,2.))+.5*exp(-pow(length(vec2(ax,e.y+.036))/.014,2.))));
  c*=1.-.38*yuz*exp(-pow(length(vec2(e.x*.9,e.y*1.6+.002))/.017,2.));
  float ag=e.y+.0665+ax*ax*1.5;float d=ax/.0245;float dud=step(d,1.)*smoothstep(.0088*sqrt(max(0.,1.-d*d)),.0055*sqrt(max(0.,1.-d*d)),abs(ag));c=mix(c,vT*vec3(.80,.50,.47)*(gz.z<0.?1.:1.),dud*yuz*.85*GEN_DUDAK);c*=1.-.65*yuz*step(ax,.024)*(1.-smoothstep(.0006,.0022,abs(ag-.0004)));
  float ks=e.y-.0195+(e.x*e.x)*7.-e.x*.05;c=mix(c,mix(gS,vec3(.09,.06,.045),.55),yuz*step(ax,.055)*smoothstep(.0095,.013,ax)*(1.-smoothstep(KAS*.6,KAS,abs(ks)))*.9);
  c=mix(c,mix(gS*.8,vT*.55,.45),SAKAL*(stil<.5?.12:1.)*yuz*smoothstep(-.035,-.055,e.y)*(.7+.3*in3(p*900.))*(1.-dud)*smoothstep(-.075,-.045,e.z));
  iPur=.52;iBump=in3(p*420.)*.00012;
  if(stil<.5){float zz=p.z-gz.z,yy=p.y-gz.y,ust=mix(.040,.078,smoothstep(-.07,-.15,zz)*0.+1.-smoothstep(-.15,-.07,zz)),alt=mix(-.024,-.100,1.-smoothstep(-.13,-.09,zz)),ks2=in3(p*vec3(900.,420.,900.)),gr=in3(p*vec3(60.,40.,60.));
    float yn=(1.-smoothstep(ust-.020,ust+.008,yy+.010*gr))*smoothstep(alt-.008,alt+.008,yy)*(1.-smoothstep(-.062,-.048,zz+.25*max(0.,yy)))*max(smoothstep(.050,.062,ax),1.-smoothstep(-.14,-.12,zz));float kul=smoothstep(.074,.078,ax)*step(-.115,zz)*step(abs(yy+.004),.036);yn*=1.-kul;
    c=mix(c,mix(vec3(.050,.045,.041),vec3(.25,.24,.23),ks2*.8+.25*gr),yn*(.92+.08*ks2));iPur=mix(.42,.88,yn);iBump+=ks2*.0009*yn;}}
 else if(m==1){c=vU;iPur=.86;float ko=smoothstep(.17,.20,ax);iBump=in3(p*vec3(26.,16.,26.))*.0035+in3(p*700.)*.0002;
  if(stil<.5){/* lacivert cübbe, mavi saten yaka, sim şerit; içte siyah fermuarlı kazak */
    float gv=1.-ko,on2=on*gv,yk=.030+.030*smoothstep(1.00,1.42,p.y),dy=.098+.012*smoothstep(1.2,1.42,p.y);c=cb*1.25;iPur=.82;
    float mv=on2*smoothstep(yk,yk+.002,ax)*(1.-smoothstep(dy,dy+.002,ax));c=mix(c,cp*(.75+.5*in3(p*vec3(40.,9.,40.))),mv);iPur=mix(iPur,.34,mv);
    float si=on2*cz(ax-dy-.004,.0042);c=mix(c,cs*(.7+.5*step(.5,fract(p.y*240.))),si);iPur=mix(iPur,.35,si);
    float yx=ax-(yk+dy)*.5,sl=sin(p.y*88.)*.009,lf=cz(yx-sl,.0016)+(1.-smoothstep(.0045,.006,length(vec2(yx-sign(sin(p.y*88.))*.011,(fract(p.y*28.)-.5)/28.*.55))));c=mix(c,cs,clamp(lf,0.,1.)*mv);
    float ic=on2*(1.-smoothstep(yk-.002,yk,ax));c=mix(c,vec3(.010),ic);float zp=cz(p.x,.0022)*ic*step(1.30,p.y);c=mix(c,vec3(.55),zp);
    float ar=(1.-on)*gv,ya=ar*smoothstep(1.375+ax*.25,1.378+ax*.25,p.y);c=mix(c,cp,ya);float ys=ar*cz(p.y-1.372-ax*.25,.004);c=mix(c,cs,ys);
    vec2 u=vec2(-p.x/.30+.5,(p.y-1.17)/.17);if(on<.5&&u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec4 t=texture2D(yazi,vec2(u.x,u.y*.75+.25));c=mix(c,t.rgb,t.a);}
    iBump+=-abs(sin(p.x*70.))*.0016*(1.-ic)*(1.-mv);}
  else if(stil<-1.){iPur=.5;float k=step(ax,.17);c=mix(c,vec3(.025),ko);c=mix(c,vec3(.02),step(p.y,1.045)*(1.-ko));float zp=cz(p.x,.004)*on*(1.-ko);c=mix(c,vec3(.55),zp);vec2 u=vec2(-p.x/.34+.5,(p.y-1.23)/.20);if(on<.5&&u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec4 t=texture2D(yazi,vec2(u.x,u.y*.75+.25));c=mix(c,t.rgb,t.a);}vec2 w=vec2((p.x-.045)/.085,(p.y-1.32)/.0425);if(on>.5&&w.x>0.&&w.x<1.&&w.y>0.&&w.y<1.){vec4 t=texture2D(yazi,vec2(w.x*.5,w.y*.25));c=mix(c,t.rgb,t.a);}float s=cz(fract(p.y*220.)-.5,.2)*step(p.y,1.045)*(1.-ko);iBump+=s*.0008-zp*.002;}
  else if(stil<1.5||stil>7.5){float s=abs(fract(p.y*(stil>7.5?15.:11.)+(ko>.5?ax*2.:0.))-.5)*2.;iBump+=-pow(s,6.)*.007;iPur=.55;c*=1.-.25*pow(s,8.);float zp=cz(p.x,.005)*on*(1.-ko);c=mix(c,vec3(.06),zp);iBump-=zp*.002;}
  else if(stil<2.5){vec2 g=vec2(abs(vRn.x)>.72?p.z:p.x,p.y)*14.;float a=smoothstep(.35,.4,abs(fract(g.x)-.5)),b=smoothstep(.35,.4,abs(fract(g.y)-.5));c=mix(c,c*.45,a*.55);c=mix(c,c*.45,b*.55);c=mix(c,vec3(.8),cz(fract(g.x)-.5,.02)*.35);float pl=cz(p.x-.014,.0012)*on*(1.-ko);c*=1.-.5*pl;c=mix(c,vec3(.85),on*(1.-ko)*(1.-smoothstep(.0045,.0055,length(vec2(p.x,(fract(p.y*11.)-.5)/11.)))));}
  else if(stil<3.5){float v=on*(1.-ko)*step(ax,.055*smoothstep(1.12,1.42,p.y));c=mix(c,vec3(.62,.66,.70),v);iBump-=v*.004;c*=1.-.45*on*(1.-ko)*cz(p.x-.004,.0014)*step(p.y,1.12);c*=.9+.2*step(.5,fract((p.x+p.z)*90.));}
  else if(stil<4.5){float r=max(ax-.135+max(0.,p.y-1.05)*.75,p.y-1.15);float cp=on*(1.-ko)*cz(r,.0012);c*=1.-.4*cp;iBump+=on*(1.-ko)*step(r,0.)*.003;float ip=on*cz(ax-.028-(1.42-p.y)*.06,.0022)*step(1.30,p.y)*step(p.y,1.45);c=mix(c,vec3(.85),ip);}
  else if(stil<5.5){float l=on*(1.-ko);float v=l*step(ax,.052*smoothstep(1.06,1.34,p.y));c=mix(c,vec3(.72,.68,.62),v);iBump-=v*.004;c*=1.-.4*l*cz(ax-.052*smoothstep(1.06,1.34,p.y)-.004,.0014);}
  else if(stil<6.5){float l=on*(1.-ko);c*=1.-.45*l*cz(p.x-.045,.0013);c=mix(c,c*.35,l*(1.-smoothstep(.008,.010,length(vec2(ax-.022,(fract(p.y*8.)-.5)/8.))))*step(.75,p.y));float kb=cz(p.y-1.0,.017)*(1.-ko);c*=1.-.45*kb;iBump+=kb*.004;}
  else{vec2 g=fract(vec2(atan(p.x,p.z)*5.,p.y*13.)+vec2(0.,step(.5,fract(p.y*6.5))*.5))-.5;float r=length(g);c=mix(c,mix(vec3(.75,.55,.45),vec3(.65,.70,.55),step(.5,ih(floor(p*13.)))),(1.-smoothstep(.16,.20,r))*.7);iBump+=sin(p.y*700.)*.0002;}}
 else if(m==2){c=vA;float kt=step(dot(vA,vec3(.33)),.22);iPur=.9;iBump=in3(p*vec3(22.,13.,22.))*.004+in3(p*900.)*.00025;c*=.86+.28*in3(p*vec3(500.,500.,500.))*kt+.1;float bl=exp(-pow((p.y-.66)/.16,2.))*on;c=mix(c,c*1.7+.012,bl*.4*kt);
  if(stil<5.5||stil>7.5){float dk=cz(vRn.z,.05)*step(p.y,.9);c*=1.-.25*dk;c=mix(c,c*.45,on*cz(p.x,.001)*step(.84,p.y));float cep=on*cz(length(vec2(ax-.15,p.y-.98))-.07,.0012);c=mix(c,c*.5,cep);float kem=smoothstep(.985,.988,p.y)*(1.-smoothstep(1.022,1.025,p.y));c=mix(c,vec3(.03,.02,.015),kem);c=mix(c,vec3(.6,.55,.4),kem*on*step(ax,.02));}
  else if(stil>6.5){vec2 g=fract(vec2(atan(p.x,p.z)*7.,p.y*17.))-.5;c=mix(c,c*2.2+.05,(1.-smoothstep(.15,.2,length(g)))*.55);}}
 else if(m==3){c=stil<.5?vec3(.03):stil>7.5||stil>3.5&&stil<5.5?mix(vec3(.75),vec3(.06),step(.5,fract(vU.r*37.+.3))):vec3(.035,.026,.02);iPur=.45;float b=on*step(.045,p.z)*cz(fract(p.z*70.)-.5,.18)*step(ax,.14);c*=1.-.35*b;iBump=b*.001;float tb=1.-smoothstep(.026,.029,p.y);c=mix(c,stil>7.5||stil>3.5&&stil<5.5?vec3(.62):vec3(.02),tb);iPur=mix(iPur,.85,tb);c*=.6+.4*smoothstep(.0,.02,p.y);}
 else if(m==4){if(stil<.5)discard;c=gS*(.72+.65*in3(vec3(p.x*260.,p.y*22.,p.z*260.)));iPur=.48;iBump=in3(vec3(p.x*230.,p.y*16.,p.z*230.))*.0022;}
 else if(m==5){vec2 d=vec2(ax-gz.x,p.y-gz.y+.0005);float r=length(d);c=mix(vec3(.78,.74,.71),vec3(.10,.045,.02),1.-smoothstep(.0052,.0060,r));c=mix(c,vec3(.005),1.-smoothstep(.0022,.0028,r));c*=.45+.55*smoothstep(.0065,.001,d.y);iPur=.08;}
 else if(m==6){c=gS;vec2 g=fract(vec2(atan(p.x,p.z)*6.,p.y*20.))-.5;c=mix(c,c*1.5+.03,(1.-smoothstep(.12,.17,length(g)))*step(6.5,stil)*.8);iPur=.7;iBump=in3(p*vec3(30.,20.,30.))*.004;}
 else{if(stil<.5&&p.y>1.3)discard;if(stil<.5&&p.y>1.3){c=vec3(.008);iPur=.06;}else if(p.y>1.3){c=vec3(.10,.085,.07)*(.8+.4*step(.5,fract((p.x+p.y)*130.)));iPur=.95;}else{c=stil<.5||stil>7.5||stil>3.5&&stil<5.5?vec3(.72):vec3(.02);iPur=.8;}}
 if(forma>.5){if(m==1){c=vU;iPur=.6;iBump*=.5;if(ax>.34){c=vT;iPur=.55;}else c=mix(c,vec3(.85),cz(ax-.325,.008));}else if(m==2){c=vA;iPur=.65;if(p.y<.60){c=vT;iPur=.55;iBump=0.;}if(p.y<.44){c=mix(vU,vec3(.85),cz(p.y-.42,.012));iPur=.9;}}else if(m==3)c=vec3(.03);}
 return c;}
vec3 iNormal(vec3 N){vec3 s=dFdx(-vViewPosition),t=dFdy(-vViewPosition),a=cross(t,N),b=cross(N,s);float d=dot(s,a);vec2 h=vec2(dFdx(iBump),dFdy(iBump));vec3 g=sign(d)*(h.x*a+h.y*b);return normalize(abs(d)*N-g*IB);}`;
export class Insanlar{
  constructor(D,sahne,ses,kalite,veri){this.D=D;this.ses=ses;this.v=insanCoz(veri);this.n=kalite?130:55;const N=this.N=250;this.md=new Float32Array(KS*3*N*4);this.dt=new THREE.DataTexture(this.md,KS*3,N,THREE.RGBAFormat,THREE.FloatType);this.dt.needsUpdate=true;
    const yz=doku(tuval(1024,512,g=>{g.clearRect(0,0,1024,512);g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff3d6';g.font='italic 700 190px "Barlow Condensed",Impact,sans-serif';g.fillText('YAKUP',512,95);g.fillStyle='#ffb21c';g.font='italic 700 200px "Barlow Condensed",Impact,sans-serif';g.fillText('POWER',512,270);g.fillStyle='#fff3d6';g.fillRect(150,358,724,14);
      g.font='italic 700 120px "Barlow Condensed",Impact,sans-serif';g.fillStyle='#ffb21c';g.fillText('YP',256,452)}),{tekrar:false});
    this.cub=[0,1,2].map(()=>({value:new THREE.Color()}));this.b=[];for(const ad in this.v){const q=this.v[ad],e=ad=='kadin'||ad=='manto'||ad=='teyze'||ad=='kizt',u={kmt:{value:this.dt},gz:{value:new THREE.Vector3(...q.goz)},stil:{value:STIL[ad]},yazi:{value:yz},cb:this.cub[0],cp:this.cub[1],cs:this.cub[2]};
      const m=new THREE.MeshStandardMaterial({side:THREE.DoubleSide}),d=new THREE.MeshDepthMaterial({side:THREE.DoubleSide});
      const vk=s=>{Object.assign(s.uniforms,u);s.vertexShader=VS+'\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=(sk*vec4(position,1.)).xyz;')};
      const ob=m.onBeforeCompile;m.onBeforeCompile=function(s){ob.call(this,s);vk(s);s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>',VM+'vec3 objectNormal=normalize(mat3(sk)*normal);');s.fragmentShader=`#define IB ${kalite?'1.':'.6'}\n#define KAS ${e?'.0019':'.0036'}\n#define SAKAL ${e?'0.':ad=='dede'?'.5':'.34'}\n#define GEN_DUDAK ${e?'1.':'.6'}\n`+s.fragmentShader.replace('void main() {',FS+'\nvoid main() {').replace('#include <color_fragment>','diffuseColor.rgb=insanRenk();').replace('#include <roughnessmap_fragment>','float roughnessFactor=iPur;').replace('#include <normal_fragment_maps>','normal=iNormal(normal);')};
      m.customProgramCacheKey=()=>'insan'+(e?1:0)+(ad=='dede'?1:0)+kalite;d.onBeforeCompile=s=>{vk(s);s.vertexShader=s.vertexShader.replace('vec3 transformed=',VM+'vec3 transformed=')};d.customProgramCacheKey=()=>'insand';
      q.lod=q.g.map((g,l)=>{for(const[k,n]of[['kim',1],['cT',3],['cU',3],['cA',3],['cS',3]]){const a=new THREE.InstancedBufferAttribute(new Float32Array((ad=='yokup'?1:N)*n),n);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a)}g.instanceCount=0;const o=new THREE.Mesh(g,m);o.customDepthMaterial=d;o.frustumCulled=false;o.castShadow=o.receiveShadow=true;sahne.add(o);return o});this.b.push(q)}
    this.M=Array.from({length:KS},()=>new Float32Array(12));this.A=new Float32Array(KS*3);this.o=new THREE.Object3D();this.o.rotation.order='YXZ';
    this.l=[];this.yol=D.yollar.concat(D.yaya||[]).filter(y=>['residential','tertiary','living_street','pedestrian','unclassified'].includes(y.sinif)&&y.boy>18);
    this.ben={x:0,z:0,y:0,yon:0,v:0,f:0,ten:'#dba583',sac:'#3a322d',ust:'#10131f',alt:'#10131c',tip:'yokup',boy:1.0,ben:1,ad:'Yakup Power'};this.renkle(this.ben)}
  cubRenk(...r){r.forEach((c,i)=>this.cub[i].value.set(c))}
  renkle(a){a.r=[a.ten,a.ust,a.alt,a.sac].map(renk);return a}
  yap(r=Math.random,tp){let q=r(),tip='mont';for(const[t,k]of MT)if((q-=k)<=0){tip=t;break}if(tp)tip=tp;const s=a=>a[r()*a.length|0],yas=tip=='dede'||tip=='teyze';
    return this.renkle({tip,ten:s(TEN),sac:tip=='manto'||tip=='teyze'?s(ORTU):yas||tip=='gomlek'&&r()<.3?s(BEYAZ):s(SAC),ust:s(tip=='gomlek'||tip=='genc'||tip=='kadin'||tip=='teyze'?(r()<.6?ACIK:KOYU):r()<.75?KOYU:ACIK),alt:s(tip=='teyze'?KOYU:KOT),boy:.95+r()*.09,v:0,f:r()*6,hiz:(yas?.75:1.1)+r()*.4,x:0,z:0,y:0,yon:0,dus:0,is:0,tel:r()})}
  dogur(ox,oz){const r=Math.random;if(!this.yk||Math.hypot(ox-this.yx,oz-this.yz)>35){this.yx=ox;this.yz=oz;this.yk=this.yol.filter(y=>{const p=y.p;for(let k=0;k<p.length;k+=2)if(Math.abs(p[k]-ox)<140&&Math.abs(p[k+1]-oz)<140)return true;return false});const e=[];for(const y of this.yk){const q=this.D.yolda(y,y.boy/2);let n=0;for(const d of this.D.dukkanlar)if(Math.abs(d.px-q[0])<45&&Math.abs(d.pz-q[1])<45)n++;for(let k=Math.min(8,Math.ceil(n/2)+1)*Math.ceil(y.boy/60);k--;)e.push(y)}this.yk=e}if(!this.yk.length)return null;for(let d=0;d<10;d++){const y=this.yk[r()*this.yk.length|0],s=r()*y.boy,q=this.D.yolda(y,s),m=Math.hypot(q[0]-ox,q[1]-oz);if(m>150||m<18)continue;const a=this.yap();Object.assign(a,{y_:y,s,yn:r()<.5?1:-1,yan:r()<.5?1:-1,kay:(r()-.5)*.7,dur:r()<.2?5+r()*40:0,is:r()*4|0});const p=this.konum(a);a.x=p[0];a.z=p[1];if(!y.ust&&this.D.yakinBina(a.x,a.z).some(b=>this.D.icinde(b,a.x,a.z)))continue;a.yon=Math.atan2(p[2],p[3])+(a.dur?r()*6:0);a.y=y.ust?y.yuk(a.yn>0?s:y.boy-s):this.D.yer(a.x,a.z);
      if(a.dur&&a.is==1&&this.l.length<this.n-1){const b=this.yap();Object.assign(b,a,{r:b.r,tip:b.tip,boy:b.boy,f:b.f,hiz:b.hiz,x:a.x+Math.sin(a.yon)*.95,z:a.z+Math.cos(a.yon)*.95,yon:a.yon+Math.PI,kay:a.kay+.5});if(!this.D.it(b.x,b.z,.3))this.l.push(b)}return a}return null}
  // kafe ve lokanta masalarında oturanlar
  otur(O){const M=this.oh||(this.oh=new Map()),l=[];(this.D.oturma||[]).forEach((q,i)=>{if(Math.abs(q[0]-O.x)>75||Math.abs(q[2]-O.z)>75)return;const o=q[4];if(!o?.her&&(i*7919%100)>(o?.oran||58)*(this.gece>.5?.55:1))return;let a=M.get(i);if(!a){a=this.yap(Math.random,o?.tip);Object.assign(a,{x:q[0],y:q[1],z:q[2],yon:q[3]},o?.ayak?{is:o.is||0,sabit:1,...(o.usta?{ust:['#1f3a66','#2b3c4e','#5a2420','#20304a'][i%4],alt:['#1c2c48','#22252b'][i%2]}:{})}:{otur:'sandalye'});if(o?.usta)this.renkle(a);M.set(i,a)}a.uz=(q[0]-O.x)**2+(q[2]-O.z)**2+(O.y!=null?((q[1]-O.y)**2)*9:0);l.push(a)});this.ol=l.sort((a,b)=>a.uz-b.uz).slice(0,58)}
  konum(a){const q=this.D.yolda(a.y_,a.yn>0?a.s:a.y_.boy-a.s),dx=q[2]*a.yn,dz=q[3]*a.yn,o=(a.y_.sinif=='pedestrian'?a.kay*3:(a.y_.gen/2+1+a.kay))*a.yan;return[q[0]-dz*o,q[1]+dx*o,dx,dz]}
  guncelle(dt,O,araclar){
    if((this.t=(this.t||0)-dt)<=0){this.t=.5;this.l=this.l.filter(a=>Math.hypot(a.x-O.x,a.z-O.z)<175);const hd=Math.min(this.n,Math.round((this.yk?.length||0)*1.1)+12)*(this.gece>.5?.45:1);this.otur(O);for(let i=0;i<8&&this.l.length<hd;i++){const a=this.dogur(O.x,O.z);a&&this.l.push(a)}}
    for(const a of this.l){
      if(a.dus>0){a.dus-=dt;a.x+=a.ux*dt;a.z+=a.uz*dt;a.ux*=Math.exp(-dt*2.5);a.uz*=Math.exp(-dt*2.5);a.uy-=12*dt;a.hav=Math.max(0,(a.hav||0)+a.uy*dt);const c=this.D.it(a.x,a.z,.4);if(c){a.x=c[0];a.z=c[1]}a.y=this.D.yer(a.x,a.z,a.y)+a.hav;a.v=0;if(a.dus<=0)a.kac=6;continue}
      if(a.kac>0){a.kac-=dt;a.x+=Math.sin(a.yon)*4.6*dt;a.z+=Math.cos(a.yon)*4.6*dt;a.v=4.6;const c=this.D.it(a.x,a.z,.35);if(c){a.x=c[0];a.z=c[1];a.yon+=dt*3}}
      else if(a.dur>0){a.dur-=a.sabit?0:dt;a.v=Math.max(0,a.v-dt*4)}
      else{a.v=ara(a.v,a.hiz,Math.min(1,dt*4));a.s+=a.v*dt;if(a.s>=a.y_.boy){const u=a.yn>0?a.y_.b:a.y_.a,l=(this.D.dugum.get(u)||[]).filter(([q])=>q!==a.y_&&q.sinif!='trunk');if(l.length){const[q,k]=l[Math.random()*l.length|0];a.y_=q;a.yn=k?-1:1}else a.yn=-a.yn;a.s=0}
        const p=this.konum(a),dx=p[0]-a.x,dz=p[1]-a.z,d=Math.hypot(dx,dz);if(d>.02){const k=Math.min(d,a.v*1.35*dt);a.x+=dx/d*k;a.z+=dz/d*k;a.yon+=aciFark(d>.5?Math.atan2(dx,dz):Math.atan2(p[2],p[3]),a.yon)*Math.min(1,dt*5)}const c=a.y_.ust?null:this.D.it(a.x,a.z,.28);if(c){a.x=c[0];a.z=c[1]}if(Math.random()<dt*.012){a.dur=3+Math.random()*12;a.is=Math.random()<.6?0:2}}
      a.y=a.y_?.ust&&!(a.kac>0)?a.y_.yuk(a.yn>0?a.s:a.y_.boy-a.s):this.D.yer(a.x,a.z,a.y);a.f+=a.v*dt*(a.v>3?2.7:4.35);const q=Math.abs(a.x-O.x)<40?this.D.yol(a.x,a.z):null;a.yolda=!!q&&q.d<-.2;
      for(const b of araclar){const h=Math.abs(b.v);if(h<2)continue;const dx=a.x-b.x,dz=a.z-b.z;if(Math.abs(dx)>14||Math.abs(dz)>14)continue;const fx=Math.sin(b.yon)*Math.sign(b.v),fz=Math.cos(b.yon)*Math.sign(b.v),i=dx*fx+dz*fz,s=dx*-fz+dz*fx;
        if(Math.abs(i)<b.T.l/2+.25&&Math.abs(s)<b.T.w/2+.25){if(b.ai&&h<4)continue;a.dus=3.2;a.ux=fx*h*.7-fz*s;a.uz=fz*h*.7+fx*s;a.uy=2+h*.18;a.hav=0;if(!b.ai){b.v*=.86;b.carpti=(b.carpti||0)+1;this.ses.carp(Math.min(h,6))}}
        else if(!b.ai&&!(a.kac>0)&&i>0&&i<h*(b.yarista?1.9:1.1)+3&&Math.abs(s)<b.T.w/2+(b.yarista?2:1.3)){a.kac=1.6+Math.random();a.yon=Math.atan2(-fz*(s>=0?1:-1)+fx*.25,fx*(s>=0?1:-1)+fz*.25)}}}}
  // eklem açıları: A[b*3]=x (eğilme, ileri salınım eksi), +1=y (burulma), +2=z
  poz(a,ot){const A=this.A.fill(0),t=performance.now()/1000,S=Math.sin,f=a.f,v=a.v,h=kis(v/1.1,0,1),ko=kis((v-2.2)/2.2,0,1),yr=1-ko;let y=0,yat=0,R=null;
    if(a.yuz){const k=t*2.6+f*.2;yat=1.25;A[2*3]=-.12;A[4*3]=-.75;for(const[o,s]of[[5,1],[8,-1]]){const c=k+(s>0?0:Math.PI);A[o*3]=-1.5+1.5*Math.cos(c)-.9;A[o*3+2]=s*(.35+.25*S(c));A[(o+1)*3]=-.5-.5*Math.max(0,S(c))}for(const[o,s]of[[11,1],[14,-1]]){A[o*3]=.28*S(k*2.2+(s>0?0:Math.PI));A[(o+1)*3]=.25;A[(o+2)*3]=.9}y=-.15+.05*S(k*2);return{y,yat}}
    if(a.dus>0){const k=kis((3.2-a.dus)*4,0,1)*kis(a.dus*1.6,0,1);yat=-1.5*k;A[5*3]=-1.1*k;A[8*3]=-.7*k;A[5*3+2]=.7*k;A[8*3+2]=-.9*k;A[11*3]=-.4*k;A[12*3]=.8*k;A[14*3]=-.1*k;A[15*3]=.3*k;return{y:.12*k,yat}}
    if(ot=='sandalye'){const n=S(t*.9+f*3),y=Math.pow(Math.max(0,S(t*.42+f*5)),10);A[3]=.06;A[6]=.05+.02*n;A[12]=.05+.05*n-.12*y;A[13]=.3*S(t*.31+f*4);for(const[o,s]of[[11,1],[14,-1]]){A[o*3]=-1.5;A[o*3+2]=s*.10;A[(o+1)*3]=1.5}A[15]=-.42;A[17]=.12;A[18]=-1.05;A[19]=-.35;A[24]=-.45-.5*y;A[26]=-.12;A[27]=-1.1-.95*y;A[28]=.35;return{y:0,yat:0,ot:1}}
    // motor: eller gidonda, dizler depoda, ayaklar basamakta (açılar ters kinematikle çözüldü); v'ye göre öne eğilir
    if(ot=='motor'){A[3]=.10;A[6]=.16;A[9]=.05;A[12]=-.28;A[13]=.12*S(t*.3);for(const[o,s]of[[5,1],[8,-1]]){A[o*3]=-.403;A[o*3+1]=s*-.221;A[o*3+2]=s*.581;A[o*3+3]=-1.2;A[o*3+6]=.35;A[o*3+7]=s*-1.25}for(const[o,s]of[[11,1],[14,-1]]){A[o*3]=-1.349;A[o*3+1]=s*-.443;A[o*3+2]=s*.65;A[o*3+3]=2.14;A[o*3+6]=-.72}return{y:0,yat:0,ot:1}}
    if(ot=='sofor'||ot=='yolcu'){const so=ot=='sofor',d=(a.dir||0);A[3]=-.06;A[6]=-.04;A[12]=.08;A[13]=-d*.8+.22*S(t*.5+f*3)*S(t*.23+f);for(const[o,s]of[[11,1],[14,-1]]){A[o*3]=-1.42;A[o*3+2]=s*.08;A[(o+1)*3]=.75;A[(o+2)*3]=-.2}for(const[o,s]of[[5,1],[8,-1]]){A[o*3]=so?-.92+s*d*.25:-.35;A[o*3+2]=s*.08;A[(o+1)*3]=so?-.55:-.9;A[(o+1)*3+1]=s*-.3}return{y:0,yat:0,ot:1}}
    if(a.sabit&&a.is>=4){const w=S(t*3.1+f*7),w2=S(t*1.7+f*3);let L=[];if(a.is==4){A[3]=.50;A[6]=.34;A[12]=.10;L=[-.95,-.62];A[33]=-.12;A[42]=.10}else if(a.is==5){A[3]=.22;A[6]=.22;A[12]=.12;L=[-1.05,-.45];for(const o of[11,14]){A[o*3]=o==11?-1.75:-1.25;A[(o+1)*3]=o==11?2.05:2.25;A[(o+2)*3]=o==11?-.35:.25;A[o*3+2]=o==11?.15:-.15}}else if(a.is==6){A[3]=.10;A[6]=.10;A[12]=.32;L=[-.78+.10*w2,-.70]}else if(a.is==7){const k=Math.max(0,S(t*1.3+f));A[12]=-.35;L=[-2.3-.35*k,-.95+.75*k]}else{A[3]=-.10;A[12]=-.45;L=[-2.65,-.35]}
      A[15]=L[0]+.10*w;A[24]=L[0]-.10*w;A[18]=L[1]-.12*w2;A[27]=L[1]+.14*w;A[16]=-.15;A[25]=.15+.12*w2;A[17]=.06;A[26]=-.06;A[13]=.10*w2;return{y:0,yat:0}}
    if(ot){const mo=ot=='motor';A[3]=mo?.35:.02;A[6]=mo?.25:.05;A[12]=mo?-.45:-.05;for(const[o,s]of[[11,1],[14,-1]]){A[o*3]=mo?-1.2:-1.45;A[o*3+2]=s*(mo?.28:.16);A[(o+1)*3]=mo?1.5:1.3;A[(o+2)*3]=.1}for(const[o,s]of[[5,1],[8,-1]]){A[o*3]=mo?-1.15:-.85;A[o*3+2]=s*.12;A[(o+1)*3]=mo?-.25:-.55}return{y:0,yat:0,ot:1}}
    if(a.hava){A[3]=.12;A[33]=-.68;A[36]=1.0;A[42]=.15;A[45]=.7;A[39]=A[48]=.5;A[15]=-.8;A[24]=.5;A[17]=.45;A[26]=-.45;A[18]=A[27]=-.7;return{y:0,yat:0}}
    const s=S(f),c=Math.cos(f),gl=(.40*yr+.62*ko)*h;yat=.02*h+.20*ko;
    A[1]=.10*s*h;A[2]=.035*c*h;A[3]=.03;A[4]=-.09*s*h;A[7]=-.11*s*h;A[6]=.03+.05*ko;A[8]=-.03*c*h;A[12]=-.03-.17*ko;A[13]=.08*s*h;
    for(const[o,q]of[[11,0],[14,Math.PI]]){const p=f+q,sw=S(p),sa=S(p+.35);A[o*3]=-gl*sw-(.10*yr+.30*ko)*h;const g=Math.max(0,Math.cos(p+.15));A[(o+1)*3]=h*((.16+.95*g*g)*yr+(.45+1.35*g*g)*ko);A[(o+2)*3]=h*(-.20*Math.max(0,sw)*yr+.38*Math.max(0,-S(p+.55))*yr+.5*Math.max(0,-sa)*ko);A[o*3+2]=(o==11?.02:-.02)}
    for(const[o,q,z]of[[5,Math.PI,1],[8,0,-1]]){const sw=S(f+q);A[o*3]=-(.42*yr+.85*ko)*sw*h+.05*h+ko*.2;A[o*3+2]=z*(.05+.06*ko);A[(o+1)*3]=-.10-h*(.16+.14*Math.max(0,sw))*yr-1.35*ko;A[(o+1)*3+1]=z*-.25*ko}
    if(h<.35){const k=1-h/.35,n=S(t*1.5+f*3),w=S(t*.35+f*7);A[6]+=.018*n*k;A[2]+=.035*w*k;A[33+2]-=.03*w*k;A[42+2]-=.03*w*k;A[11*3+2]+=.05*k;A[14*3+2]-=.05*k;A[13]+=.35*S(t*.27+f*5)*S(t*.6+f)*k;A[16+0]+=0;
      if(!a.ben&&a.is==1){A[24]-=(.55+.25*S(t*2.1+f*9))*k;A[27]-=(1.0+.35*S(t*2.7+f*5))*k;A[12]+=.08*S(t*2.3+f)*k;A[15]-=.15*k;A[18]-=.35*k}
      else if(!a.ben&&a.is==2){A[24]-=.62*k;A[27]-=1.45*k;A[25]=.35*k;A[12]+=.42*k;A[13]*=.2;a.telde=1}
      else if(!a.ben&&a.is==3){A[15]+=.25*k;A[24]+=.25*k;A[17]-=.1*k;A[26]+=.1*k;A[18]-=.7*k;A[27]-=.7*k;A[19]=.9*k;A[28]=-.9*k}}
    else if(!a.ben&&a.tel<.14&&v<2){A[24]=-.55;A[27]=-1.35;A[25]=.3;A[12]+=.3}
    if(a.vurus>0){const k=S(Math.min(1,a.vurus/.45)*Math.PI);A[42]=ara(A[42],-1.15,k);A[45]=ara(A[45],.25,k);A[3]-=.15*k;A[15]=ara(A[15],-.8,k)}if(a.sevin){const k=.2*S(t*9+f);for(const[o,s]of[[5,1],[8,-1]]){A[o*3]=-2.6+k*s;A[o*3+2]=s*.25;A[(o+1)*3]=-.25}}
    return{y:ko*.05*Math.max(0,S(2*f+.6))*h,yat}}
  // kemik matrislerini hesaplar ve dokunun i. satırına yazar
  kemik(a,i,ot){const J=this.v[a.tip].j,M=this.M,A=this.A,s=a.boy,q=this.poz(a,ot),o=this.o;
    for(let b=0;b<KS;b++){const x=A[b*3],y=A[b*3+1],z=A[b*3+2],cx=Math.cos(x),sx=Math.sin(x),cy=Math.cos(y),sy=Math.sin(y),cz=Math.cos(z),sz=Math.sin(z);
      // R = Ry*Rx*Rz
      const r0=cy*cz+sy*sx*sz,r1=-cy*sz+sy*sx*cz,r2=sy*cx,r4=cx*sz,r5=cx*cz,r6=-sx,r8=-sy*cz+cy*sx*sz,r9=sy*sz+cy*sx*cz,r10=cy*cx,j=J[b],m=M[b],p=UST[b];
      const tx=j[0]-(r0*j[0]+r1*j[1]+r2*j[2]),ty=j[1]-(r4*j[0]+r5*j[1]+r6*j[2]),tz=j[2]-(r8*j[0]+r9*j[1]+r10*j[2]);
      if(p<0){m[0]=r0;m[1]=r1;m[2]=r2;m[3]=tx;m[4]=r4;m[5]=r5;m[6]=r6;m[7]=ty;m[8]=r8;m[9]=r9;m[10]=r10;m[11]=tz}else{const n=M[p];for(let k=0;k<12;k+=4){const n0=n[k],n1=n[k+1],n2=n[k+2];m[k]=n0*r0+n1*r4+n2*r8;m[k+1]=n0*r1+n1*r5+n2*r9;m[k+2]=n0*r2+n1*r6+n2*r10;m[k+3]=n0*tx+n1*ty+n2*tz+n[k+3]}}}
    // ayak yere bassın: en alttaki ayağın yüksekliği kadar gövdeyi kaydır
    let dy=q.y;if(!ot&&!a.yuz&&!(a.dus>0)&&!a.hava){let e=9;for(const b of[13,16]){const m=M[b],j=J[b];for(const z of[-.05,.13]){const X=j[0],Y=0,Z=j[2]+z;e=Math.min(e,m[4]*X+m[5]*Y+m[6]*Z+m[7])}}dy-=e}else if(ot)dy-=J[0][1]-.02;
    o.position.set(a.x,a.y,a.z);o.rotation.set(q.yat,a.yon,0);o.scale.setScalar(s);o.updateMatrix();const e=o.matrix.elements,d=this.md;let w=i*KS*12;const py=q.yat&&!ot?.0:0;
    for(let b=0;b<KS;b++){const m=M[b];for(let r=0;r<3;r++){const e0=e[r],e1=e[r+4],e2=e[r+8];d[w++]=e0*m[0]+e1*m[4]+e2*m[8];d[w++]=e0*m[1]+e1*m[5]+e2*m[9];d[w++]=e0*m[2]+e1*m[6]+e2*m[10];d[w++]=e0*m[3]+e1*(m[7]+dy)+e2*m[11]+e[r+12]}}}
  ciz(km,ben,otur){let i=0;for(const q of this.b)for(const o of q.lod)o.geometry.instanceCount=0;
    const koy=(a,ot)=>{if(i>=this.N)return;const u=Math.hypot(a.x-km.x,a.z-km.z,a.y-km.y),q=this.v[a.tip],g=q.lod[u<(this.n<60?7:15)||a.ben?0:1].geometry,k=g.instanceCount++,A=g.attributes;this.kemik(a,i,ot);A.kim.array[k]=i++;A.cT.array.set(a.r[0],k*3);A.cU.array.set(a.r[1],k*3);A.cA.array.set(a.r[2],k*3);A.cS.array.set(a.r[3],k*3)};
    if(ben)koy(this.ben,otur);const kx=this.bak?this.bak[0]:0,kz=this.bak?this.bak[1]:0;for(const a of this.l.concat(this.ek||[],this.ol||[])){const dx=a.x-km.x,dz=a.z-km.z,d=dx*dx+dz*dz;if(d<150*150&&(d<400||!this.bak||dx*kx+dz*kz>Math.sqrt(d)*.2))koy(a,a.otur)}
    this.dt.needsUpdate=i>0;for(const q of this.b)for(const o of q.lod){const g=o.geometry;o.visible=g.instanceCount>0;if(o.visible)for(const k of['kim','cT','cU','cA','cS'])g.attributes[k].needsUpdate=true}}
}
