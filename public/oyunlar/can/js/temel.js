// Ortak yardımcılar: rastgelelik, geometri biriktirici, dokular
import * as THREE from 'three';
export const kis=(v,a,b)=>v<a?a:v>b?b:v, ara=(a,b,t)=>a+(b-a)*t;
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const aciFark=(a,b)=>{let d=(a-b)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};
export const sade=s=>s.toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g,c=>({ç:'c',ğ:'g',ı:'i',ö:'o',ş:'s',ü:'u',â:'a',î:'i',û:'u'})[c]);

// Büyüyen tipli dizi: düz sayı dizisinin sekizde biri ile yarısı kadar yer tutar
export class Tampon{
  constructor(T,k=1){this.a=new T(96);this.k=k;this.length=0}
  push(){const n=arguments.length,l=this.length,k=this.k;if(l+n>this.a.length){const b=new this.a.constructor(Math.ceil((l+n)*1.6));b.set(this.a);this.a=b}const a=this.a;for(let i=0;i<n;i++)a[l+i]=arguments[i]*k;return this.length=l+n}
  slice(s,e){const q=[];for(let i=s;i<Math.min(e,this.length);i++)q.push(this.a[i]/this.k);return q}
  get dolu(){return this.a.slice(0,this.length)}}
// ekran kartına yüklenen sabit geometrinin işlemci tarafındaki kopyası bırakılır
function birak(){this.array=null}
// üçlüleri dörder baytlık hizada saklar
const uclu=(t,T)=>{const n=t.length/3,d=new T(n*4),a=t.a;for(let i=0,j=0,k=0;i<n;i++,j+=4,k+=3){d[j]=a[k];d[j+1]=a[k+1];d[j+2]=a[k+2]}const b=new THREE.InterleavedBuffer(d,4);b.onUpload(birak);return new THREE.InterleavedBufferAttribute(b,3,0,true)};
// Üçgenleri tek bir BufferGeometry'de toplar
export class Yigin{
  constructor(){this.p=new Tampon(Float32Array);this.n=new Tampon(Int8Array,127);this.u=new Tampon(Float32Array);this.c=new Tampon(Uint8ClampedArray,255);this.i=new Tampon(Uint32Array)}
  get say(){return this.p.length/3}
  v(x,y,z,nx,ny,nz,u,w,r=1,g=1,b=1){this.p.push(x,y,z);this.n.push(nx,ny,nz);this.u.push(u,w);this.c.push(r,g,b);return this.p.length/3-1}
  dort(a,b,c,d,n,uv,col=[1,1,1]){ // a,b,c,d saat yönünün tersine
    const s=this.say;[a,b,c,d].forEach((q,k)=>this.v(q[0],q[1],q[2],n[0],n[1],n[2],uv[k][0],uv[k][1],col[0],col[1],col[2]));this.i.push(s,s+1,s+2,s,s+2,s+3)}
  // yönü normale göre kendisi düzelten dörtgen
  yon(a,b,c,d,n,uv,col){const e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],k=(e[1]*f[2]-e[2]*f[1])*n[0]+(e[2]*f[0]-e[0]*f[2])*n[1]+(e[0]*f[1]-e[1]*f[0])*n[2];k<0?this.dort(b,a,d,c,n,[uv[1],uv[0],uv[3],uv[2]],col):this.dort(a,b,c,d,n,uv,col)}
  uc(a,b,c,uv,col=[1,1,1]){
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    let n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];const l=Math.hypot(...n)||1;n=n.map(q=>q/l);
    const s=this.say;[a,b,c].forEach((q,k)=>this.v(q[0],q[1],q[2],n[0],n[1],n[2],uv[k][0],uv[k][1],col[0],col[1],col[2]));this.i.push(s,s+1,s+2)}
  yuz(a,b,c,d,col,uv=[[0,0],[1,0],[1,1],[0,1]]){const s=this.say;this.uc(a,b,c,[uv[0],uv[1],uv[2]],col);const n=this.n.slice(s*3,s*3+3);
    this.v(d[0],d[1],d[2],n[0],n[1],n[2],uv[3][0],uv[3][1],col[0],col[1],col[2]);this.i.push(s,s+2,s+3)}
  // y ekseni etrafında dönük kutu; (cx,cz) merkez, dir=(dx,dz) uzun kenarın yönü
  kutu(cx,y0,cz,dx,dz,L,h,W,col,uv=null){const hx=dx*L/2,hz=dz*L/2,wx=-dz*W/2,wz=dx*W/2,y1=y0+h;
    const P=(s,t,y)=>[cx+hx*s+wx*t,y,cz+hz*s+wz*t];const q=uv||[[.004,.004],[.006,.004],[.006,.006],[.004,.006]];
    this.dort(P(-1,1,y0),P(1,1,y0),P(1,1,y1),P(-1,1,y1),[-dz,0,dx],q,col);this.dort(P(1,-1,y0),P(-1,-1,y0),P(-1,-1,y1),P(1,-1,y1),[dz,0,-dx],q,col);
    this.dort(P(1,1,y0),P(1,-1,y0),P(1,-1,y1),P(1,1,y1),[dx,0,dz],q,col);this.dort(P(-1,-1,y0),P(-1,1,y0),P(-1,1,y1),P(-1,-1,y1),[-dx,0,-dz],q,col);
    this.dort(P(-1,1,y1),P(1,1,y1),P(1,-1,y1),P(-1,-1,y1),[0,1,0],q,col)}
  ekle(g,m,col){ // three geometrisi ekler
    const s=this.say,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,c=g.attributes.color,a=new THREE.Vector3(),nm=new THREE.Matrix3();if(m)nm.getNormalMatrix(m);
    for(let k=0;k<p.count;k++){a.fromBufferAttribute(p,k);if(m)a.applyMatrix4(m);this.p.push(a.x,a.y,a.z);a.fromBufferAttribute(n,k);if(m)a.applyMatrix3(nm).normalize();this.n.push(a.x,a.y,a.z);
      this.u.push(u?u.getX(k):0,u?u.getY(k):0);col?this.c.push(...col):c?this.c.push(c.getX(k),c.getY(k),c.getZ(k)):this.c.push(1,1,1)}
    if(g.index)for(const k of g.index.array)this.i.push(s+k);else for(let k=0;k<p.count;k++)this.i.push(s+k);return this}
  sabit(t,n){return new THREE.BufferAttribute(t.dolu,n).onUpload(birak)}
  // pozisyon 12, normal 4, doku 8, renk 4 bayt; biriktirici bir kez kullanılır
  geo(){const g=new THREE.BufferGeometry(),b=this.say>65535;g.setAttribute('position',this.sabit(this.p,3));g.setAttribute('normal',uclu(this.n,Int8Array));g.setAttribute('uv',this.sabit(this.u,2));g.setAttribute('color',uclu(this.c,Uint8Array));
    g.setIndex(new THREE.BufferAttribute(b?this.i.dolu:Uint16Array.from(this.i.a.subarray(0,this.i.length)),1).onUpload(birak));g.computeBoundingSphere();this.p=this.n=this.u=this.c=this.i=null;return g}
}
// Kutuları tek tek köşe yerine örnek olarak saklar (bir kutu 540 yerine 76 bayt); yalnız dokusuz malzemeler için
let birim=null;const birimKutu=()=>{if(!birim){const y=new Yigin();y.kutu(0,0,0,1,0,1,1,1,[1,1,1]);birim=y.geo();for(const k in birim.attributes)(birim.attributes[k].data||birim.attributes[k]).onUpload(()=>{});birim.index.onUpload(()=>{})}return birim};
export class KutuYigin extends Yigin{
  constructor(){super();this.k=new Tampon(Float32Array);this.kr=new Tampon(Float32Array)}
  kutu(cx,y0,cz,dx,dz,L,h,W,col,uv){if(uv)return super.kutu(cx,y0,cz,dx,dz,L,h,W,col,uv);this.k.push(dx*L,0,dz*L,0,0,h,0,0,-dz*W,0,dx*W,0,cx,y0,cz,1);this.kr.push(col[0],col[1],col[2])}
  aglar(m){const l=[],n=this.k.length/16;if(n){const q=new THREE.InstancedMesh(birimKutu(),m,0);q.instanceMatrix=new THREE.InstancedBufferAttribute(this.k.dolu,16);q.instanceColor=new THREE.InstancedBufferAttribute(this.kr.dolu,3);q.count=n;q.computeBoundingSphere();l.push(q)}this.k=this.kr=null;if(this.say)l.push(new THREE.Mesh(this.geo(),m));return l}
}
export const renk=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]};

export function tuval(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c}
export function doku(c,{tekrar=true,renkli=true,an=8}={}){const t=new THREE.CanvasTexture(c);if(tekrar)t.wrapS=t.wrapT=THREE.RepeatWrapping;if(renkli)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=an;return t}
const benek=(g,w,h,n,a,r)=>{for(let i=0;i<n;i++){const v=r()*255|0;g.fillStyle=`rgba(${v},${v},${v},${a})`;const s=1+r()*2;g.fillRect(r()*w,r()*h,s,s)}};
export function dokular(){
  const r=rng(5),T={};
  T.cami=doku(tuval(1024,512,(g,w,h)=>{g.fillStyle='#e6dfcf';g.fillRect(0,0,w,h);for(let y=0;y<16;y++)for(let x=0;x<17;x++){const v=218+r()*20|0;g.fillStyle=`rgb(${v},${v-8},${v-26})`;g.fillRect(x*64-(y%2)*32+1,y*32+1,62,30)}benek(g,w,h,16000,.05,r);
    for(let x=0;x<2;x++){const X=x*512+256,ke=(R,y1,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(X-R,y1);g.lineTo(X-R,200);g.quadraticCurveTo(X-R,200-R*.9,X,200-R*1.35);g.quadraticCurveTo(X+R,200-R*.9,X+R,200);g.lineTo(X+R,y1);g.fill()};ke(124,452,'#b9ae96');ke(112,446,'#f0ebdf');ke(96,436,'#1d2f36');g.save();g.beginPath();g.rect(X-96,60,192,376);g.clip();for(let k=0;k<5;k++)for(let j=0;j<9;j++){g.fillStyle=['#26566b','#7a2b2b','#2e6a4c','#b58a34'][(k+j*3)%4];g.globalAlpha=.55;g.beginPath();g.arc(X-76+k*38,90+j*42,13,0,7);g.fill()}g.globalAlpha=1;g.strokeStyle='#d9d2bf';g.lineWidth=5;for(let k=-1;k<2;k++){g.beginPath();g.moveTo(X+k*48,60);g.lineTo(X+k*48,436);g.stroke()}for(let k=0;k<5;k++){g.beginPath();g.moveTo(X-96,150+k*64);g.lineTo(X+96,150+k*64);g.stroke()}g.restore()}}));
  T.kapak=doku(tuval(256,256,(g,w)=>{g.clearRect(0,0,w,w);g.fillStyle='#4a4a4c';g.beginPath();g.arc(128,128,122,0,7);g.fill();g.fillStyle='#38383a';g.beginPath();g.arc(128,128,108,0,7);g.fill();g.fillStyle='#5a5a5c';for(let y=-6;y<7;y++)for(let x=-6;x<7;x++)if(Math.hypot(x,y)<6.3)g.fillRect(128+x*16-5,128+y*16-5,10,10)}),{tekrar:false});
  T.su=doku(tuval(256,256,(g,w,h)=>{g.fillStyle='#8080ff';g.fillRect(0,0,w,h);const d=g.getImageData(0,0,w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=Math.PI*2/w,k=(y*w+x)*4;d.data[k]=128+22*Math.sin(a*(x*3+y*2))+16*Math.sin(a*(x*7-y*5))+9*Math.cos(a*(x*13+y*11));d.data[k+1]=128+22*Math.cos(a*(y*3-x*2))+16*Math.sin(a*(y*8+x*3))+9*Math.cos(a*(y*15-x*9))}g.putImageData(d,0,0)}),{renkli:false});
  T.isik=doku(tuval(128,128,(g,w)=>{const e=g.createRadialGradient(64,64,0,64,64,64);e.addColorStop(0,'rgba(255,255,255,1)');e.addColorStop(.35,'rgba(255,255,255,.42)');e.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=e;g.fillRect(0,0,w,w)}),{tekrar:false});
  return T}
