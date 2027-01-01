// Arazi, yollar, çay, ağaçlar, gökyüzü ve "şurada zemin kaç metre" gibi sorular
import * as THREE from 'three';
import {Yigin,rng,kis,ara,renk,tuval,doku} from './temel.js?v=c9475ca2';
import {G,yama} from './isik.js?v=c9475ca2';

// haritadaki dükkân adlarını düzeltir, dükkân olmayanları eler, resmi daireleri mağazadan ayırır
const isim=a=>{a=a.normalize('NFC').replace(/i\u0307/g,'i').replace(/\s+/g,' ').trim().replace(/[a-zçğıöşü][A-ZÇĞİÖŞÜ]{2,}|[A-ZÇĞİÖŞÜ]{2,}[a-zçğıöşü]/.test(a)?/[^\s-]+/g:/(?!)/,w=>w[0]+w.slice(1).toLocaleLowerCase('tr'));for(const[x,y]of[[/\bCan(?= )/g,'Çan'],['Muftulugu','Müftülüğü'],['Askerlik Subesi Baskanlıgı','Askerlik Şubesi'],['Surucu Kursu','Sürücü Kursu'],[/T K I Çan Linyit.*/,'TKİ Çan Linyit İşletmesi'],[/TKI CLI.*/,'TKİ Çan Linyitleri'],['Ulku Ocakları','Ülkü Ocakları'],['UEDAS','UEDAŞ'],['Maatba','Matbaa'],[/^(Spotçu ikinci el).*/i,'Spotçu İkinci El Eşya'],['Hexxgymofficial','Hexx Gym'],['Çan Ptt','PTT Çan']])a=a.replace(x,y);return a};
const tur=(a,k)=>{if(k!='diger')return k;const q=a.normalize('NFC').toLocaleLowerCase('tr');
  if(/hava liman|mezarl|şeytan ta|stadyum|yolu$|apart|sitesi|evleri|lojman|mah\.?$|mah |sokak|konak evleri|büyük tepeköy|eceabat|^çanakkale$|anıtı|pazarı|pazar yeri|fabrika|sahası|spor aktivite|gavs|konaklama|çfl|sır üretim|termik|şantiye|bahçesi$|havuz|koca konak|şehi̇t h|demirken|karşıyaka square/.test(q))return null;
  if(/a-101/.test(q)||/büfe/.test(q))return'market';if(/restaurant|yemek|yörüğün|yeri/.test(q))return'yemek';if(/taksi|rentacar|yıkama|shell|damper|yol yardım|makina|taşımacılık|nakliyat/.test(q))return'oto';
  if(/kırtasiye|kirtasiye|kitap|ticaret|tica|spotçu|karınca|karinca|müzik|music|kuş|çanta|korse|ahşap|mermer|metal|dekorasyon|tarım|çelik|flower|enerji|balbadem|kalem$/.test(q)&&!/kurs/.test(q))return k;return'ofis'};
export async function yukle(ilerle){
  const ad=['arazi','yollar','binalar','dukkanlar','zemin','agaclar','sokak','yuzey'],o={};let n=0;
  await Promise.all(ad.map(async a=>{const r=await fetch(`data/${a}.json?v=c9475ca2`);if(!r.ok)throw Error(a+' dosyası gelmedi ('+r.status+')');o[a]=await r.json();ilerle(++n/(ad.length+1))}).concat(fetch('data/insan.json?v=c9475ca2').then(async r=>{if(!r.ok)throw Error('insan dosyası gelmedi ('+r.status+')');o.insan=Uint8Array.from(atob((await r.json()).b),c=>c.charCodeAt(0)).buffer;ilerle(++n/(ad.length+1))})));
  return o}
async function sis(b64){return new Response(new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()}
async function ac(b64){
  const b=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
  const s=new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'));
  const d=new Int16Array(await new Response(s).arrayBuffer());for(let i=1;i<d.length;i++)d[i]+=d[i-1];return d}
const coz=q=>{const o=new Float32Array(q.length);let x=0,z=0;for(let i=0;i<q.length;i+=2){x+=q[i];z+=q[i+1];o[i]=x/10;o[i+1]=z/10}return o};

export class Dunya{
  async kur(v){
    const a=v.arazi[0];Object.assign(this,{hucre:a.cell,nx:a.nx,nz:a.nz,minX:a.minX,minZ:a.minZ});this.maxX=a.minX+(a.nx-1)*a.cell;this.maxZ=a.minZ+(a.nz-1)*a.cell;
    this.H=await ac(a.taban);this.O=await ac(a.oyuk);this.T=await ac(a.tur);
    this.yollar=v.yollar.map(([sinif,ad,gen,tek,a,b,p],i)=>{const q=coz(p),n=q.length/2,s=new Float32Array(n);for(let k=1;k<n;k++)s[k]=s[k-1]+Math.hypot(q[k*2]-q[k*2-2],q[k*2+1]-q[k*2-1]);return{i,sinif,ad,gen,tek,a,b,p:q,s,boy:s[n-1]}});
    this.dugum=new Map();for(const y of this.yollar)for(const[k,u]of[[y.a,0],[y.b,1]]){if(!this.dugum.has(k))this.dugum.set(k,[]);this.dugum.get(k).push([y,u])}
    this.binalar=v.binalar.map(([tur,h,kat,cati,ob,p])=>({tur,h,kat,cati,ob,p:coz(p)}));
    this.dukkanlar=v.dukkanlar.map(([ad,kat,bina,kenar,bas,en,x,z])=>({ad:isim(ad),kat:tur(ad,kat),bina,kenar,bas,en,x,z})).filter(d=>d.kat);
    this.merkez=[-196,22];this.zemin=v.zemin;this.agac=v.agaclar;for(const s of v.sokak)this[s[0]=="yer"?"yerler":s[0]]=s.slice(1);
    // komşuluk ızgaraları
    this.yg=new Map();this.bg=new Map();
    const koy=(g,B,x0,z0,x1,z1,o)=>{for(let i=Math.floor(x0/B);i<=Math.floor(x1/B);i++)for(let j=Math.floor(z0/B);j<=Math.floor(z1/B);j++){const k=i*4096+j;let l=g.get(k);l||g.set(k,l=[]);l.push(o)}};
    for(const y of this.yollar)for(let k=0;k<y.p.length/2-1;k++){const p=y.p,x0=p[k*2],z0=p[k*2+1],x1=p[k*2+2],z1=p[k*2+3];koy(this.yg,40,Math.min(x0,x1)-14,Math.min(z0,z1)-14,Math.max(x0,x1)+14,Math.max(z0,z1)+14,{y,k,x0,z0,x1,z1})}
    this.binalar.forEach((b,i)=>{let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9,lo=1e9,hi=-1e9;const p=b.p;for(let k=0;k<p.length;k+=2){x0=Math.min(x0,p[k]);x1=Math.max(x1,p[k]);z0=Math.min(z0,p[k+1]);z1=Math.max(z1,p[k+1]);const h=this.arazi(p[k],p[k+1]);lo=Math.min(lo,h);hi=Math.max(hi,h)}
      Object.assign(b,{i,x0,z0,x1,z1,lo,cx:(x0+x1)/2,cz:(z0+z1)/2,y:lo+Math.min(1.1,(hi-lo)*.6)});if(b.tur!='P')koy(this.bg,24,x0-2,z0-2,x1+2,z1+2,b)});
    this.engel=new Map();
    // yol ve kaldırım yüzeyleri
    this.yz=[];this.bordur=[];this.kr=new Map();await Promise.all(v.yuzey.map(async q=>{if(q[0]=='bordur'){this.bordur=q[1];return}const[ad,a,b,V,I]=q,p=new Int16Array(await sis(V)),ix=new Uint16Array(await sis(I)),o={ad,X:this.minX+a*100,Z:this.minZ+b*100,p,ix};this.yz.push(o);if(ad=='kaldirim')this.kr.set(a*4096+b,o)}));
    // su yüzeyi: akarsu parçaları
    this.sg=new Map();for(const l of this.su[0])for(let i=1;i+5<l.length;i+=3){const w=l[0]+3;koy(this.sg,40,Math.min(l[i],l[i+3])-w,Math.min(l[i+1],l[i+4])-w,Math.max(l[i],l[i+3])+w,Math.max(l[i+1],l[i+4])+w,[l[0],l[i],l[i+1],l[i+2],l[i+3],l[i+4],l[i+5]])}
    // bina oturma yüksekliği: yola bakan kenarın zemini
    const duk=new Map();for(const d of this.dukkanlar){duk.has(d.bina)||duk.set(d.bina,[]);duk.get(d.bina).push(d.kenar)}
    for(const d of this.dukkanlar){const b=this.binalar[d.bina];(b.duk||(b.duk=[])).push(d)}
    for(const b of this.binalar){const p=b.p,n=p.length/2,q=[],dq=[];let hi=-1e9;for(let k=0;k<n;k++){const m=(k+1)%n,x=p[k*2],z=p[k*2+1],X=p[m*2],Z=p[m*2+1],l=Math.hypot(X-x,Z-z);hi=Math.max(hi,this.arazi(x,z));if(l<3)continue;const nx=-(Z-z)/l,nz=(X-x)/l,mx=(x+X)/2+nx*1.4,mz=(z+Z)/2+nz*1.4,y=this.yol(mx,mz);const h=this.yer(mx,mz);if(duk.get(b.i)?.includes(k))dq.push(h);if(y&&y.d<6)q.push(h)}
      const lo=b.lo,t=dq.length?dq:q;t.sort((a,b)=>a-b);let y=t.length?t[dq.length?t.length>>1:t.length-1]:lo+(hi-lo)*.8;b.y=kis(y,lo+(hi-lo)*.45,hi+.25)+(dq.length||b.tur=='D'?.06:b.tur=='I'||b.tur=='P'?.05:.38);b.hi=hi}
    return this}
  // (x,z) kaldırım üstünde mi
  kaldirimda(x,z){const a=Math.floor((x-this.minX)/100),b=Math.floor((z-this.minZ)/100),o=this.kr.get(a*4096+b);if(!o)return false;if(!o.h){o.h=Array.from({length:256},()=>[]);const p=o.p,ix=o.ix,B=625;for(let i=0;i<ix.length;i+=3){const A=ix[i]*2,C=ix[i+1]*2,E=ix[i+2]*2,x0=Math.min(p[A],p[C],p[E])/B|0,x1=Math.min(15,Math.max(p[A],p[C],p[E])/B|0),z0=Math.min(p[A+1],p[C+1],p[E+1])/B|0,z1=Math.min(15,Math.max(p[A+1],p[C+1],p[E+1])/B|0);for(let u=x0;u<=x1;u++)for(let v=z0;v<=z1;v++)o.h[v*16+u].push(i)}}
    const X=(x-o.X)*100,Z=(z-o.Z)*100,l=o.h[kis(Z/625|0,0,15)*16+kis(X/625|0,0,15)],p=o.p,ix=o.ix;for(const i of l){const A=ix[i]*2,C=ix[i+1]*2,E=ix[i+2]*2,k=(a,b)=>(p[b]-p[a])*(Z-p[a+1])-(p[b+1]-p[a+1])*(X-p[a]),s=k(A,C),t=k(C,E),u=k(E,A);if(s<=0&&t<=0&&u<=0||s>=0&&t>=0&&u>=0)return true}return false}
  // akarsu yüzeyi (yoksa null)
  suYuk(x,z){const l=this.sg.get(Math.floor(x/40)*4096+Math.floor(z/40));let y=null;if(l)for(const[w,x0,z0,h0,x1,z1,h1]of l){const dx=x1-x0,dz=z1-z0,t=kis(((x-x0)*dx+(z-z0)*dz)/(dx*dx+dz*dz||1),0,1);if(Math.hypot(x0+dx*t-x,z0+dz*t-z)<w+1.5){const h=h0+(h1-h0)*t;if(y==null||h>y)y=h}}return y}
  nokta(x,z,R=.35,y0=-1e9,y1=1e9){const k=Math.floor(x/16)*4096+Math.floor(z/16);let l=this.engel.get(k);l||this.engel.set(k,l=[]);l.push([x,z,R,y0,y1]);for(const[a,b]of[[R+.6,0],[-R-.6,0],[0,R+.6],[0,-R-.6]]){const K=Math.floor((x+a)/16)*4096+Math.floor((z+b)/16);if(K!=k){let m=this.engel.get(K);m||this.engel.set(K,m=[]);m.push([x,z,R,y0,y1])}}}
  _h(A,x,z){let u=(x-this.minX)/this.hucre,v=(z-this.minZ)/this.hucre;const i=kis(u|0,0,this.nx-2),j=kis(v|0,0,this.nz-2);u=kis(u-i,0,1);v=kis(v-j,0,1);const o=j*this.nx+i,b=A[o+1],c=A[o+this.nx];
    return u+v<=1?A[o]+u*(b-A[o])+v*(c-A[o]):A[o+this.nx+1]+(1-u)*(c-A[o+this.nx+1])+(1-v)*(b-A[o+this.nx+1])}
  taban(x,z){return this._h(this.H,x,z)/20} oyuk(x,z){return this._h(this.O,x,z)/20}
  arazi(x,z){return(this._h(this.H,x,z)-this._h(this.O,x,z))/20}
  yol(x,z){let en=null,d=1e9;const l=this.yg.get(Math.floor(x/40)*4096+Math.floor(z/40));if(l)for(const s of l){const dx=s.x1-s.x0,dz=s.z1-s.z0,t=kis(((x-s.x0)*dx+(z-s.z0)*dz)/(dx*dx+dz*dz||1),0,1),q=Math.hypot(s.x0+dx*t-x,s.z0+dz*t-z)-s.y.gen/2;if(q<d){d=q;en=s}}return en?{y:en.y,d,s:en}:null}
  // üstünde durulan yükseklik: köprüde ve yolda yol, kaldırımda kaldırım, yoksa arazi; y verilirse köprü altı ayırt edilir
  // ozel.js'nin kurduğu döşeme, rampa ve köprüler: ayak hizasına yakın olan sayılır
  yer(x,z,y){let h=this._yer(x,z,y);if(y!==undefined&&this.pg){const l=this.pg.get(Math.floor(x/16)*4096+Math.floor(z/16));if(l)for(const p of l){const a=x-p.x0,b=z-p.z0,s=a*p.dx+b*p.dz;if(s<-.02||s>p.L+.02||Math.abs(b*p.dx-a*p.dz)>p.w)continue;const q=p.y0+(p.y1-p.y0)*kis(s/p.L,0,1);if(q>h&&q<=y+.62)h=q}}return h}
  // kapalı odada tavan yüksekliği (dışarıda sonsuz)
  tavan(x,z,y){for(const[o,ux,uz,vx,vz,U,V,y0,y1]of this.tavanlar||[]){if(y<y0||y>y1+3)continue;const a=x-o[0],b=z-o[2],u=a*ux+b*uz,v=a*vx+b*vz;if(u>0&&u<U&&v>0&&v<V)return y1}return 1e9}
  _yer(x,z,y){const o=this.oyuk(x,z);if(o>.05){const t=this.taban(x,z);if(y===undefined||y>t-1.7){if(this.kaldirimda(x,z))return t+.17;const q=this.yol(x,z);if(q&&q.d<.35)return t+.05}return this.arazi(x,z)}
    return this.arazi(x,z)+(this.kaldirimda(x,z)?.17:.05)}
  yakinBina(x,z){return this.bg.get(Math.floor(x/24)*4096+Math.floor(z/24))||[]}
  icinde(b,x,z){if(x<b.x0||x>b.x1||z<b.z0||z>b.z1)return false;let c=false;const p=b.p,n=p.length;for(let i=0,j=n-2;i<n;j=i,i+=2){const zi=p[i+1],zj=p[j+1];if(zi>z!=zj>z&&x<(p[j]-p[i])*(z-zi)/(zj-zi)+p[i])c=!c}return c}
  // daireyi duvarlardan ve direklerden dışarı iter; [x,z,nx,nz] ya da null
  it(x,z,r,y=-1e9){let nx=0,nz=0,v=false;
    for(const b of this.yakinBina(x,z)){if(x<b.x0-r||x>b.x1+r||z<b.z0-r||z>b.z1+r||y>b.y+b.h)continue;const p=b.p,n=p.length;let d=1e9,qx=0,qz=0;for(let i=0;i<n;i+=2){const j=(i+2)%n,dx=p[j]-p[i],dz=p[j+1]-p[i+1],t=kis(((x-p[i])*dx+(z-p[i+1])*dz)/(dx*dx+dz*dz||1),0,1),ax=p[i]+dx*t,az=p[i+1]+dz*t,e=Math.hypot(ax-x,az-z);if(e<d){d=e;qx=ax;qz=az}}
      const ic=this.icinde(b,x,z);if(!ic&&d>=r)continue;const s=(ic?-1:1)/(d||1);nx=(x-qx)*s;nz=(z-qz)*s;x=qx+nx*r;z=qz+nz*r;v=true}
    const l=this.engel.get(Math.floor(x/16)*4096+Math.floor(z/16));if(l)for(const[ex,ez,R,y0,y1]of l){if(y>-1e8&&(y<y0-.6||y>y1))continue;const d=Math.hypot(x-ex,z-ez);if(d<r+R){nx=(x-ex)/(d||1);nz=(z-ez)/(d||1);x=ex+nx*(r+R);z=ez+nz*(r+R);v=true}}
    return v?[x,z,nx,nz]:null}
  yolda(y,s){const S=y.s,n=S.length;s=kis(s,0,y.boy);let k=1;while(k<n-1&&S[k]<s)k++;const t=(s-S[k-1])/(S[k]-S[k-1]||1),p=y.p,x0=p[k*2-2],z0=p[k*2-1],dx=p[k*2]-x0,dz=p[k*2+1]-z0,l=Math.hypot(dx,dz)||1;return[x0+dx*t,z0+dz*t,dx/l,dz/l]}
}

// ---- fotoğraf dokuları (CC0: Poly Haven, ambientCG)
export async function fotoDokular(an=8){const L=['asfalt','parke','plaka_gri','plaka_kirmizi','siva','siva_serpme','kesme_tas','kiremit','beton','cim','kuru_ot','toprak','cakil_dere','oluklu','ahsap'],F={},y=new THREE.TextureLoader();
  const al=(ad,ek,renkli)=>new Promise(r=>y.load(`doku/${ad}-${ek}.webp`,t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=an;if(renkli)t.colorSpace=THREE.SRGBColorSpace;r(t)},undefined,()=>{const t=new THREE.DataTexture(new Uint8Array(renkli?[150,148,142,255]:[128,128,255,255]),1,1);t.needsUpdate=true;if(renkli)t.colorSpace=THREE.SRGBColorSpace;r(t)}));
  await Promise.all(L.map(async a=>{[F[a],F[a+'N']]=await Promise.all([al(a,'c',true),al(a,'n',false)])}));return F}
export const GURULTU=`float gh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}
float gfb(vec2 p){return gn(p)*.5+gn(p*2.1+3.7)*.3+gn(p*4.3+9.1)*.2;}`;
const dunyaYeri=s=>{s.vertexShader=s.vertexShader.replace('void main() {','varying vec3 vDy;\nvoid main() {').replace('#include <begin_vertex>','#include <begin_vertex>\nvDy=transformed;');s.fragmentShader=s.fragmentShader.replace('void main() {','varying vec3 vDy;\n'+GURULTU+'\nvoid main() {')};
// yatay yüzeylerde kabartma ekseni dünya eksenidir
const yerNormal=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#ifdef USE_NORMALMAP
vec3 kN=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;kN.xy*=normalScale;normal=normalize((viewMatrix*vec4(kN.x,0.,kN.y,0.)).xyz+normal*kN.z);\n#endif`).replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};

export function araziKur(D,sahne,F){
  // köşe başına doku payları: çim, kuru ot, toprak, çakıl (kalanı beton) ve renk
  const W=[[.35,.5,.15,0],[.6,.25,.15,0],[.1,.45,.45,0],[.42,.33,.2,.02],[.06,.22,.3,.08],[0,0,.85,.15],[.92,.08,0,0],[.7,.25,.05,0],[.1,.15,.15,0]],R=[[1,1,1],[.72,.80,.66],[1.12,1.02,.80],[1,1,1],[1,1,1],[.42,.42,.44],[1,1,1],[.9,.95,.9],[1,1,1]];
  const m=yama(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96,normalMap:F.topragN||F.toprakN,normalScale:new THREE.Vector2(.7,.7)}),'arazi',s=>{dunyaYeri(s);yerNormal(s);s.vertexShader=s.vertexShader.replace('void main() {','attribute vec4 pay;varying vec4 vP;\nvoid main() {vP=pay;');
    s.fragmentShader=s.fragmentShader.replace('void main() {','uniform sampler2D tC,tK,tT,tS,tB;varying vec4 vP;\nvoid main() {').replace('#include <map_fragment>',`vec2 g=vDy.xz;float n1=gfb(g*.11),n2=gfb(g*.9+4.);vec4 p=vP;float bt=max(0.,1.-dot(p,vec4(1.)));p.x*=.4+1.2*n1;p.y*=.5+1.1*(1.-n1);p.z*=.2+1.7*n2*n1*1.6;float tp=dot(p,vec4(1.))+bt;p/=tp;bt/=tp;
      vec3 c=texture2D(tC,g/1.7).rgb*p.x*vec3(.92,.98,.80)+texture2D(tK,g/2.7).rgb*p.y+texture2D(tT,g/2.4).rgb*p.z+texture2D(tS,g/2.4).rgb*p.w+texture2D(tB,g/3.1).rgb*bt;
      c*=.80+.42*gfb(g*.021+7.);c*=.9+.2*n2;diffuseColor.rgb*=c;`)},{tC:{value:F.cim},tK:{value:F.kuru_ot},tT:{value:F.toprak},tS:{value:F.cakil_dere},tB:{value:F.beton}});
  const{nx,nz,hucre:h}=D,Y=(i,j)=>{i=kis(i,0,nx-1);j=kis(j,0,nz-1);const o=j*nx+i;return(D.H[o]-D.O[o])/20},M=D.merkez||[-190,20];
  const B=48;for(let J=0;J<nz-1;J+=B)for(let I=0;I<nx-1;I+=B){
    const w=Math.min(B,nx-1-I)+1,d=Math.min(B,nz-1-J)+1,p=new Float32Array(w*d*3),n=new Float32Array(w*d*3),u=new Float32Array(w*d*2),c=new Float32Array(w*d*3),q=new Float32Array(w*d*4),ix=[];
    for(let j=0;j<d;j++)for(let i=0;i<w;i++){const k=j*w+i,a=I+i,b=J+j,x=D.minX+a*h,z=D.minZ+b*h,y=Y(a,b),gx=(Y(a+1,b)-Y(a-1,b))/(2*h),gz=(Y(a,b+1)-Y(a,b-1))/(2*h),l=Math.hypot(gx,1,gz),t=D.T[b*nx+a];
      p.set([x,y,z],k*3);n.set([-gx/l,1/l,-gz/l],k*3);u.set([x/2.4,z/2.4],k*2);let v=(W[t]||W[0]).slice(),r=R[t]||R[0];const e=D.O[b*nx+a]/20,eg=kis((Math.hypot(gx,gz)-.45)*2,0,.8);
      if(t==3||t==4){const mr=kis(1-(Math.hypot(x-M[0],z-M[1])-260)/320,0,1)*(t==3?.75:.2);v=v.map(q=>q*(1-mr))}
      if(e>.7)v=[.12,.12,.1,.66*kis(e/2,.5,1)+.0];if(e>.7){const s=v[0]+v[1]+v[2]+v[3];v=v.map(q=>q/s)}
      v=[v[0]*(1-eg),v[1]*(1-eg*.7),v[2]+eg*.7,v[3]+eg*.1];q.set(v,k*4);c.set(r,k*3);
      if(i<w-1&&j<d-1)ix.push(k,k+w,k+1,k+1,k+w,k+w+1)}
    const g=new THREE.BufferGeometry();for(const[k,a,s]of[['position',p,3],['normal',n,3],['uv',u,2],['color',c,3],['pay',q,4]])g.setAttribute(k,new THREE.BufferAttribute(a,s));
    // uzak parçalar için seyrek üçgenler; parçanın kenarı hep tam kalır ki aralık açılmasın
    const kad=[[0,ix.length]];for(const s of[2,4]){const b0=ix.length;for(let j=0;j<d-1;j+=s)for(let i=0;i<w-1;i+=s){const a=Math.min(i+s,w-1),b=Math.min(j+s,d-1),o=(i+a>>1)+(j+b>>1)*w,l=[];
        if(a-i<2||b-j<2){for(let y=j;y<b;y++)for(let x=i;x<a;x++){const k=y*w+x;ix.push(k,k+w,k+1,k+1,k+w,k+w+1)}continue}
        for(let y=j;y<b;y+=i?b-j:1)l.push(y*w+i);for(let x=i;x<a;x+=b<d-1?a-i:1)l.push(b*w+x);for(let y=b;y>j;y-=a<w-1?b-j:1)l.push(y*w+a);for(let x=a;x>i;x-=j?a-i:1)l.push(j*w+x);
        for(let k=0;k<l.length;k++)ix.push(o,l[k],l[(k+1)%l.length])}kad.push([b0,ix.length-b0])}
    g.setIndex(ix);g.setDrawRange(...kad[0]);const o=new THREE.Mesh(g,m),K=D.araziP||(D.araziP=[]);o.receiveShadow=true;o.userData.kad=kad;o.userData.kutu=[D.minX+I*h,D.minZ+J*h,D.minX+(I+w-1)*h,D.minZ+(J+d-1)*h];K.push(o);sahne.add(o)}
}

const BUYUK=new Set(['trunk','primary','secondary','tertiary','unclassified']);
export function yolKur(D,sahne,T,F){
  const C=250,par=new Map(),kat=(t,x,z)=>{const k=t+'|'+Math.floor(x/C)+'|'+Math.floor(z/C);let y=par.get(k);y||par.set(k,y=new Yigin());return y};
  const ornek=(y,adim)=>{const l=[];const n=y.s.length;for(let k=0;k<n-1;k++){const L=y.s[k+1]-y.s[k],m=Math.max(1,Math.ceil(L/adim)),x0=y.p[k*2],z0=y.p[k*2+1],dx=y.p[k*2+2]-x0,dz=y.p[k*2+3]-z0;for(let q=k?1:0;q<=m;q++)l.push([x0+dx*q/m,z0+dz*q/m,y.s[k]+L*q/m])}return l};
  const yuk=(x,z,k)=>D.taban(x,z)+k,nrm=(x,z)=>{const a=D.taban(x-2,z)-D.taban(x+2,z),b=D.taban(x,z-2)-D.taban(x,z+2),l=Math.hypot(a,4,b);return[a/l,4/l,b/l]};
  // --- hazır yüzeyler
  const YK={asfalt:.05,parke:.05,kaldirim:.17},UV={asfalt:4.2,parke:2.4,kaldirim:2.4},yl=(a,b)=>new THREE.Vector2(a,b);
  const buyuk=(m,ad,kir,ek='')=>yama(m,'yol'+ad,s=>{dunyaYeri(s);if(!ad.startsWith('beton'))yerNormal(s);s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      {vec2 g=vDy.xz;float a=gfb(g*.07),b=gfb(g*.45+11.),c=gfb(g*3.1);diffuseColor.rgb*=mix(1.,.62+.62*a+.18*b,${kir});${ek}}`)});
  const Y=(ad,o,f,k,ek)=>buyuk(new THREE.MeshStandardMaterial({map:F[ad],normalMap:F[ad+'N'],polygonOffset:true,polygonOffsetFactor:f,polygonOffsetUnits:f*2,...o}),ad+k,k,ek);
  const yama_=`float ym=smoothstep(.70,.72,gn(floor(g*.13+gn(g*.02)*2.)+.5));diffuseColor.rgb*=1.-.22*ym;float ct=abs(gfb(g*.55+20.)-.5);diffuseColor.rgb*=1.-.45*(1.-smoothstep(.002,.007,ct))*smoothstep(.45,.6,a);`;
  const mat={asfalt:Y('asfalt',{roughness:.93,color:'#a7a6a8',normalScale:yl(.8,.8)},-2,'1.',yama_),parke:Y('parke',{roughness:.9,color:'#cfcac2',normalScale:yl(1.1,1.1)},-2,'.8'),kaldirim:Y('plaka_gri',{roughness:.88,color:'#e2ddd4',normalScale:yl(.9,.9)},-1,'.6'),
    toprak:Y('toprak',{roughness:.97,color:'#d8c7a8'},-1,'.7'),cizgi:buyuk(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-14}),'cizgi','.9','if(c*b>.47)discard;'),kapak:new THREE.MeshStandardMaterial({map:T.kapak,roughness:.55,metalness:.4,alphaTest:.5,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-14}),
    beton:Y('beton',{normalMap:null,vertexColors:true,roughness:.9,polygonOffset:false},0,'.8'),demir:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.35}),
    z0:Y('plaka_gri',{roughness:.85,color:'#e6dccd'},-2,'.5','float pq=step(.86,fract(g.x/9.6))+step(.86,fract(g.y/9.6));if(pq>0.)diffuseColor.rgb*=vec3(.80,.52,.45);'),z1:Y('cim',{roughness:.95,color:'#cfe6b8'},-2,'.4'),z2:Y('cim',{roughness:.95,color:'#dfe8cc'},-1,'.9'),z3:Y('beton',{roughness:.92,color:'#d5d2cb'},-1,'.8','{vec2 q=abs(fract(g/4.)-.5);diffuseColor.rgb*=1.-.35*smoothstep(.488,.494,max(q.x,q.y));}'),z4:Y('kuru_ot',{roughness:.97},-1,'.8'),z5:Y('asfalt',{roughness:.93,color:'#8d8c8e'},-2,'1.',yama_),z6:Y('plaka_kirmizi',{roughness:.86,color:'#dccfc4',polygonOffsetFactor:-3},-3,'.6')};
  const bir=new Map();for(const q of D.yz){const n=q.p.length/2,P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),k=YK[q.ad],u=UV[q.ad];for(let i=0;i<n;i++){const x=q.X+q.p[i*2]/100,z=q.Z+q.p[i*2+1]/100;P[i*3]=x;P[i*3+1]=D.taban(x,z)+k;P[i*3+2]=z;const m=nrm(x,z);N[i*3]=m[0];N[i*3+1]=m[1];N[i*3+2]=m[2];U[i*2]=x/u;U[i*2+1]=z/u}
    {const K=q.ad+'|'+Math.floor(q.X/420)+'|'+Math.floor(q.Z/420);let l=bir.get(K);l||bir.set(K,l=[]);l.push([P,N,U,q.ix,n])}
    if(q.ad=='kaldirim'){const s=new Set(),ix=q.ix,e=[];for(let i=0;i<ix.length;i+=3)for(const[a,b]of[[ix[i],ix[i+1]],[ix[i+1],ix[i+2]],[ix[i+2],ix[i]]])s.add(a*65536+b);for(const v of s){const a=v/65536|0,b=v%65536;if(s.has(b*65536+a))continue;const x=q.p[a*2],z=q.p[a*2+1],X=q.p[b*2],Z=q.p[b*2+1];if(x==X&&x%10000==0||z==Z&&z%10000==0)continue;e.push([a,b])}
      for(const[a,b]of e){const A=[P[a*3],P[a*3+1],P[a*3+2]],B=[P[b*3],P[b*3+1],P[b*3+2]],l=Math.hypot(B[0]-A[0],B[2]-A[2]);if(l<.02)continue;kat('beton',A[0],A[2]).yon([A[0],A[1]-.5,A[2]],[B[0],B[1]-.5,B[2]],B,A,[-(B[2]-A[2])/l,0,(B[0]-A[0])/l],[[0,0],[l/2,0],[l/2,.25],[0,.25]],[.8,.79,.76])}}}
  for(const[K,l]of bir){const n=l.reduce((a,q)=>a+q[4],0),m=l.reduce((a,q)=>a+q[3].length,0),P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),I=new Uint32Array(m);let v=0,w=0;for(const[p,nn,u,ix,k]of l){P.set(p,v*3);N.set(nn,v*3);U.set(u,v*2);for(let i=0;i<ix.length;i++)I[w+i]=ix[i]+v;v+=k;w+=ix.length}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setIndex(new THREE.BufferAttribute(I,1));const o=new THREE.Mesh(g,mat[K.split('|')[0]]);o.receiveShadow=true;o.renderOrder=1;sahne.add(o)}
  // bordür taşı: yolun kaldırıma değen kenarı
  for(const q of D.bordur){let x=q[0]/100,z=q[1]/100,s=0;const L=[[x,z]];for(let i=2;i<q.length;i+=2)L.push([x+=q[i]/100,z+=q[i+1]/100]);const n=L.length;if(n<2)continue;const kapali=Math.hypot(L[0][0]-L[n-1][0],L[0][1]-L[n-1][1])<.05,G=.16;let on=null;
    for(let i=0;i<n;i++){const a=i?L[i-1]:kapali?L[n-2]:L[0],b=i<n-1?L[i+1]:kapali?L[1]:L[n-1],c=L[i];let d1=[c[0]-a[0],c[1]-a[1]],d2=[b[0]-c[0],b[1]-c[1]];const l1=Math.hypot(...d1),l2=Math.hypot(...d2);if(l1<.01)d1=d2;if(l2<.01)d2=d1;const m1=Math.hypot(...d1)||1,m2=Math.hypot(...d2)||1;let tx=d1[0]/m1+d2[0]/m2,tz=d1[1]/m1+d2[1]/m2;const m=Math.hypot(tx,tz)||1;tx/=m;tz/=m;const nx=tz,nz=-tx;if(i)s+=l1;
      const y0=D.taban(c[0],c[1]),X=c[0]+nx*G,Z=c[1]+nz*G,v=[[c[0]-nx*.015,y0+.02,c[1]-nz*.015],[c[0]+nx*.01,y0+.185,c[1]+nz*.01],[X,y0+.185,Z]];
      if(on){const h=kat('beton',c[0],c[1]),k=[.93,.92,.88],u=[s-l1,s].map(q=>q/1.0),e=.5/1;for(const[a,b,N]of[[0,1,[-nx,.15,-nz]],[1,2,[0,1,0]]]){h.yon(on[a],v[a],v[b],on[b],N,[[u[0],0],[u[1],0],[u[1],.1],[u[0],.1]],k)}}on=v}}
  // --- çizgiler, kapaklar, köprüler
  const serit=(y,L,a,b,k,t,uvS,col=[1,1,1])=>{let g=null,on=null;const n=L.length;for(let i=0;i<n;i++){const p=L[Math.max(0,i-1)],q=L[Math.min(n-1,i+1)];let dx=q[0]-p[0],dz=q[1]-p[1];const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;const[x,z]=L[i],c=[];for(const o of[a,b]){const X=x-dz*o,Z=z+dx*o;c.push([X,yuk(X,Z,k),Z])}
      const h=kat(t,x,z);if(h!==g&&on){on=null;if(i){const w=L[i-1],e=[];for(const o of[a,b]){const X=w[0]-dz*o,Z=w[1]+dx*o;e.push(h.v(X,yuk(X,Z,k),Z,0,1,0,X/uvS,Z/uvS,...col))}on=e}}g=h;const s=c.map(v=>h.v(v[0],v[1],v[2],...nrm(v[0],v[2]),v[0]/uvS,v[2]/uvS,...col));if(on)h.i.push(on[0],on[1],s[1],on[0],s[1],s[0]);on=s}};
  const C0=D.merkez;let ks=0;
  for(const y of D.yollar){const kir=y.sinif=='track',b=BUYUK.has(y.sinif),w=y.gen/2,kal=!kir&&!['service','steps'].includes(y.sinif)&&!(y.sinif=='trunk'&&y.gen>8);
    if(kir||y.sinif=='steps')serit(y,ornek(y,4),-w,w,.03,kir?'toprak':'beton',3,[1,1,1]);
    const L=ornek(y,2.5),dg=u=>(D.dugum.get(u)||[]).length,ba=dg(y.a)>2?w+4:1,so=dg(y.b)>2?w+4:1,B=y.boy;
    if(b&&y.gen>=6.5&&B>16){const kes=(s,u,o,g,c)=>{const n=Math.max(2,Math.ceil(u/1.2)+1),a=Array.from({length:n},(_,i)=>{const q=s+u*i/(n-1),p=D.yolda(y,q);return[p[0],p[1],q]});serit(y,a,o-g,o+g,.062,'cizgi',4,c)},bz=[.86,.86,.83];
      if(y.tek){for(let s=ba;s<B-so-3;s+=9)kes(s,3,0,.07,bz);const ic=L.filter(q=>q[2]>ba&&q[2]<B-so);if(ic.length>1)for(const s of[-1,1])serit(y,ic,s*(w-.45)-.07,s*(w-.45)+.07,.062,'cizgi',4,s<0?[.85,.6,.12]:bz)}
      else{for(let s=ba+2;s<B-so-4;s+=7.5)kes(s,3,0,.065,bz);const ic=L.filter(q=>q[2]>ba&&q[2]<B-so);if(y.sinif!='tertiary'&&ic.length>1)for(const s of[-1,1])serit(y,ic,s*(w-.35)-.06,s*(w-.35)+.06,.062,'cizgi',4,bz)}
      if(!y.tek&&kal&&B>38&&(y.sinif=='tertiary'||y.sinif=='secondary'))for(const[u,s]of[[y.a,w+5.2],[y.b,B-w-5.2]]){if(dg(u)<3)continue;for(let o=-w+.55;o<w-.3;o+=1){const a=[s-1.5,s-.5,s+.5,s+1.5].map(q=>{const p=D.yolda(y,q);return[p[0],p[1],q]});serit(y,a,o-.02,o+.5,.064,'cizgi',4,bz)}const d=u==y.a?1:-1,q=D.yolda(y,s+d*2.6),e=D.yolda(y,s+d*3);serit(y,d>0?[[q[0],q[1]],[e[0],e[1]]]:[[e[0],e[1]],[q[0],q[1]]],d>0?-w+.2:.15,d>0?-.15:w-.2,.063,'cizgi',4,bz)}}
    if(!kir&&B>30)for(let s=15+(y.i*7)%20;s<B-8;s+=42){const p=D.yolda(y,s),o=((y.i+ks++)%2?1:-1)*w*.45,x=p[0]-p[3]*o,z=p[1]+p[2]*o;if(D.oyuk(x,z)>.1)continue;const h=kat('kapak',x,z),q=[[-.4,-.4],[-.4,.4],[.4,.4],[.4,-.4]].map(([a,c])=>[x+a,yuk(x+a,z+c,.058),z+c]);h.dort(...q,nrm(x,z),[[0,0],[0,1],[1,1],[1,0]])}
    // köprü
    const kw=kal?(Math.hypot(L[0][0]-C0[0],L[0][1]-C0[1])<430?4.8:1.75):.1,I=ornek(y,1.2);
    for(const s of[-1,1]){let on=null;for(let i=0;i<I.length;i++){const p=I[Math.max(0,i-1)],q=I[Math.min(I.length-1,i+1)],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,dx=(q[0]-p[0])/l,dz=(q[1]-p[1])/l,o=s*(w+kw+.1),x=I[i][0]-dz*o,z=I[i][1]+dx*o,oy=D.oyuk(x,z);let v=null;
        if(oy>.25){const r=D.yol(x,z);if(!r||r.d>=(r.y===y?0:1.6))v=[x,D.taban(x,z)+(kal?.17:.05),z]}
        if(v&&on){const h=kat('beton',x,z),dm=kat('demir',x,z),nx=-dz*s,nz=dx*s,P=(a,t,u)=>[a[0]+nx*t,a[1]+u,a[2]+nz*t],yz=(a,b,c,d,n,k)=>{const E=[[0,0],[.4,0],[.4,.3],[0,.3]];H.yon(a,b,c,d,n,E,k)};let H=h;const g=[.86,.85,.82];
          yz(P(on,.3,-1.1),P(v,.3,-1.1),P(v,.3,.42),P(on,.3,.42),[nx,0,nz],g);yz(P(v,0,-.1),P(on,0,-.1),P(on,0,.42),P(v,0,.42),[-nx,0,-nz],g);yz(P(on,.3,.42),P(v,.3,.42),P(v,0,.42),P(on,0,.42),[0,1,0],g);
          H=dm;const mv=[.10,.30,.36];for(const u of[.72,1.02]){const e=u>1?.045:.028;yz(P(on,.15+e,u-e),P(v,.15+e,u-e),P(v,.15+e,u+e),P(on,.15+e,u+e),[nx,0,nz],mv);yz(P(v,.15-e,u-e),P(on,.15-e,u-e),P(on,.15-e,u+e),P(v,.15-e,u+e),[-nx,0,-nz],mv);yz(P(on,.15+e,u+e),P(v,.15+e,u+e),P(v,.15-e,u+e),P(on,.15-e,u+e),[0,1,0],mv)}
          if(i%2==0)dm.kutu(v[0]+nx*.15,v[1]+.42,v[2]+nz*.15,dx,dz,.07,.6,.07,mv);D.nokta((v[0]+on[0])/2+nx*.15,(v[2]+on[2])/2+nz*.15,.32,v[1]-.4,v[1]+2)}on=v}}
    for(let i=0;i<I.length-1;i++){const[x,z]=I[i],[X,Z]=I[i+1],mx=(x+X)/2,mz=(z+Z)/2,oy=D.oyuk(mx,mz);if(oy<.25)continue;const l=Math.hypot(X-x,Z-z)||1,dx=(X-x)/l,dz=(Z-z)/l,o=w+kw+.35,h=kat('beton',mx,mz);h.yon([x+dz*o,D.taban(x,z)-1,z-dx*o],[X+dz*o,D.taban(X,Z)-1,Z-dx*o],[X-dz*o,D.taban(X,Z)-1,Z+dx*o],[x-dz*o,D.taban(x,z)-1,z+dx*o],[0,-1,0],[[0,0],[.5,0],[.5,4],[0,4]],[.55,.55,.54]);
      if(i%9==4&&oy>2)h.kutu(mx,D.arazi(mx,mz)-1,mz,-dz,dx,w*2+kw,oy+.2,1,[.75,.74,.7])}}
  for(const[t,,q]of D.zemin){const k={0:.06,1:.03,2:.03,3:.045,4:.02,5:.05,6:.07}[t],u={0:2.4,1:1.7,2:1.7,3:3,4:2.6,5:4.2,6:2.4}[t];for(let i=0;i<q.length;i+=6){const x=q[i]/10,z=q[i+1]/10,h=kat('z'+t,x,z);const s=[];for(let j=0;j<6;j+=2){const X=q[i+j]/10,Z=q[i+j+1]/10;s.push(h.v(X,D.arazi(X,Z)+k,Z,...nrm(X,Z),X/u,Z/u))}
    const a=(q[i+2]-q[i])*(q[i+5]-q[i+1])-(q[i+3]-q[i+1])*(q[i+4]-q[i]);a>0?h.i.push(s[0],s[2],s[1]):h.i.push(...s)}}
  for(const k in mat)mat[k].name=k;
  for(const[k,y]of par){const t=k.split('|')[0],o=new THREE.Mesh(y.geo(),mat[t]);o.receiveShadow=true;o.renderOrder={cizgi:3,kapak:3,z6:2}[t]||1;if(t=='beton'||t=='demir')o.castShadow=true;const uz={beton:420,demir:700,cizgi:700,kapak:200}[t];if(uz){o.geometry.computeBoundingSphere();o.userData.uz=uz;(D.yolUz||(D.yolUz=[])).push(o)}sahne.add(o)}
  return suKur(D,sahne,T)}

// ---- çay
function suKur(D,sahne,T){
  const m=yama(new THREE.MeshStandardMaterial({color:'#33423a',roughness:.07,metalness:0,transparent:true,envMapIntensity:1.5,side:THREE.DoubleSide}),'su',s=>{dunyaYeri(s);s.vertexShader=s.vertexShader.replace('void main() {','attribute vec4 ak;varying vec4 vA;\nvoid main() {vA=ak;');
    s.fragmentShader=s.fragmentShader.replace('void main() {','uniform sampler2D dal;uniform float zmn;varying vec4 vA;\nvoid main() {')
     .replace('#include <map_fragment>',`float der=vA.x;vec2 ak=normalize(vA.yz+1e-4);float f1=fract(zmn*.22),f2=fract(f1+.5),wf=abs(f1*2.-1.);vec2 g1=vDy.xz-ak*(f1-.5)*4.4,g2=vDy.xz+17.3-ak*(f2-.5)*4.4;
      float kp=mix(gfb(g1*.9),gfb(g2*.9),wf),k2=mix(gfb(g1*3.3+5.),gfb(g2*3.3+5.),wf);float kiyi=1.-smoothstep(.02,.32,der);float kopuk=smoothstep(.50,.62,kp*.55+k2*.45+kiyi*.16)*(.25+.75*kiyi);
      diffuseColor.rgb=mix(vec3(.14,.135,.09),vec3(.035,.055,.045),smoothstep(.1,1.3,der));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.66,.64),kopuk*.55);diffuseColor.a=smoothstep(-.02,.10,der)*mix(.45,.93,smoothstep(.05,.9,der));`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.07,.7,kopuk*.6);')
     .replace('#include <normal_fragment_maps>',`float uz_=length(vViewPosition);vec2 e1=vec2(.12,0.),e2=vec2(0.,.12);vec2 dd=mix(vec2(gn(g1*1.7+e1)-gn(g1*1.7-e1),gn(g1*1.7+e2)-gn(g1*1.7-e2))+.5*vec2(gn(g1*5.1+e1)-gn(g1*5.1-e1),gn(g1*5.1+e2)-gn(g1*5.1-e2)),vec2(gn(g2*1.7+e1)-gn(g2*1.7-e1),gn(g2*1.7+e2)-gn(g2*1.7-e2))+.5*vec2(gn(g2*5.1+e1)-gn(g2*5.1-e1),gn(g2*5.1+e2)-gn(g2*5.1-e2)),wf)*(.42/(1.+uz_*.05));vec3 wn=normalize(vec3(-dd.x,1.,-dd.y));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);`)},{dal:{value:T.su},zmn:G.zaman});
  const K=[-1,-.82,-.62,-.35,0,.35,.62,.82,1];
  for(const l of D.su[0]){const w=l[0]+2,n=(l.length-1)/3,P=i=>{i=kis(i,0,n-1)*3+1;return[l[i],l[i+1],l[i+2]]};for(let b=0;b<n-1;b+=30){const e=Math.min(n-1,b+30),p=[],nn=[],a=[],ix=[];for(let i=b;i<=e;i++){const q=P(i-1),r=P(i+1),c=P(i);let dx=r[0]-q[0],dz=r[1]-q[1];const L=Math.hypot(dx,dz)||1;dx/=L;dz/=L;for(const o of K){const x=c[0]-dz*w*o,z=c[1]+dx*w*o;p.push(x,c[2],z);nn.push(0,1,0);a.push(c[2]-D.arazi(x,z),dx,dz,0)}
      if(i>b){const s=(i-b)*9;for(let k=0;k<8;k++)ix.push(s-9+k,s-8+k,s+k+1,s-9+k,s+k+1,s+k)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));g.setAttribute('ak',new THREE.Float32BufferAttribute(a,4));g.setIndex(ix);const o=new THREE.Mesh(g,m);o.receiveShadow=true;o.renderOrder=4;sahne.add(o)}}
  return m}

// ---- ağaçlar: dal resimleri + gövde
function yaprakDoku(){const r=rng(21),S=512;const yap=(g,x,y,b,a,renk,ince)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=renk;g.beginPath();g.moveTo(0,-b);g.quadraticCurveTo(b*ince,-b*.1,0,b);g.quadraticCurveTo(-b*ince,-b*.1,0,-b);g.fill();g.strokeStyle='rgba(255,255,210,.16)';g.lineWidth=1.4;g.beginPath();g.moveTo(0,-b);g.lineTo(0,b);g.stroke();g.restore()};
  return tuval(S*4,S,g=>{const tur=[[80,34,24,13,.75,330],[165,24,15,9,.2,0],[72,38,30,10,.7,360],[62,24,20,11,.8,360]];for(let t=0;t<4;t++){const[H,sa,L,b,ince,n]=tur[t],cx=S*t+S/2;g.save();g.beginPath();g.rect(S*t+2,2,S-4,S-4);g.clip();g.strokeStyle='#4a3a2a';g.lineCap='round';
      const dal=[];for(let k=0;k<9;k++){const a=r()*6.28,u=90+r()*120;g.lineWidth=5;g.beginPath();g.moveTo(cx,S/2);const X=cx+Math.cos(a)*u,Y=S/2+Math.sin(a)*u;g.quadraticCurveTo(cx+Math.cos(a+.4)*u*.5,S/2+Math.sin(a+.4)*u*.5,X,Y);g.stroke();dal.push([a,u])}
      if(t==1){for(const[a0,u0]of dal.concat(dal.map(([a,u])=>[a+.35,u*.8])))for(let s=.15;s<1.12;s+=.022){const x=cx+Math.cos(a0)*u0*s,y=S/2+Math.sin(a0)*u0*s;for(const q of[-1,1]){const a=a0+q*(.7+r()*.4),l=26+r()*22;g.strokeStyle=`hsl(${H+r()*12-20},${sa+r()*14}%,${L+r()*16}%)`;g.lineWidth=3;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}}}
      else for(let k=0;k<n;k++){const a=r()*6.28,u=Math.sqrt(r())*(S*.45)*(.78+.22*Math.sin(a*5+t));yap(g,cx+Math.cos(a)*u,S/2+Math.sin(a)*u,b*(1.1+r()*.8),r()*6.28,`hsl(${H+r()*22-11},${sa+r()*14}%,${L-7+r()*20}%)`,ince)}g.restore()}})}
export function agacKur(D,sahne,kalite,F){
  const r=rng(9),yt=doku(yaprakDoku(),{tekrar:false,an:4}),uv0=[[0,0],[1,0],[1,1],[0,1]];yt.generateMipmaps=true;
  // kart kümeli taç: [x,y,z,yarıçap,dikey oran]
  const kur=(t,top,kart,boy,gv)=>{const y=new Yigin(),q=new Yigin(),pay=(u,v)=>[(t+u*.98+.01)/4,v];const R0=rng(t*31+5);
    for(const[X,Y,Z,R,O]of top){for(let k=0;k<kart;k++){const u=2*(k+.5)/kart-1,a=k*2.39996+R0(),s=Math.sqrt(1-u*u),n=[Math.cos(a)*s,u,Math.sin(a)*s],c=[X+n[0]*R*.74,Y+n[1]*R*O*.74,Z+n[2]*R*.74],b=boy*(.8+R0()*.45);
        const e1=new THREE.Vector3(R0()-.5,R0()-.5,R0()-.5).normalize(),N=new THREE.Vector3(n[0]+(R0()-.5)*.9,n[1]+(R0()-.5)*.9+.1,n[2]+(R0()-.5)*.9).normalize();e1.cross(N).normalize();const e2=new THREE.Vector3().crossVectors(N,e1),s0=y.say,g=.60+.42*(u*.5+.5)+R0()*.12;
        for(const[i,j]of uv0){const p=[c[0]+(e1.x*(i-.5)+e2.x*(j-.5))*b,c[1]+(e1.y*(i-.5)+e2.y*(j-.5))*b,c[2]+(e1.z*(i-.5)+e2.z*(j-.5))*b],m=[p[0]-X,(p[1]-Y)/O+R*.25,p[2]-Z],l=Math.hypot(...m)||1;y.v(...p,m[0]/l,m[1]/l,m[2]/l,...pay(i,j),g,g,g)}y.i.push(s0,s0+1,s0+2,s0,s0+2,s0+3)}}
    if(gv){const[a,b,h,c,dal]=gv,k=renk(c);const sil=(A,B,ra,rb,n=6)=>{const d=new THREE.Vector3(B[0]-A[0],B[1]-A[1],B[2]-A[2]),l=d.length(),g=new THREE.CylinderGeometry(rb,ra,l,n,1,true);g.translate(0,l/2,0);const m=new THREE.Matrix4().compose(new THREE.Vector3(...A),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()),new THREE.Vector3(1,1,1));q.ekle(g,m,k)};sil([0,-.3,0],[0,h,0],a,b,8);for(const[X,Y,Z,R]of dal?top:[])sil([0,h*.75,0],[X*.8,Y,Z*.8],b*.8,b*.25,5)}
    return[y.geo(),gv?q.geo():null]};
  const G=[kur(0,[[0,5.6,0,1.9,.85],[1.5,4.7,.5,1.5,.8],[-1.2,4.9,-1,1.5,.8],[.2,4.6,-1.5,1.2,.8],[-.6,4.4,1.4,1.3,.8]],9,2.1,[.2,.11,3.6,'#5b4a3a',1]),kur(1,[[0,2.6,0,1.9,.55],[0,4,0,1.6,.6],[0,5.4,0,1.15,.7],[0,6.7,0,.7,1]],10,1.9,[.17,.05,6.5,'#4d3a2b',0]),
    kur(2,[[0,3.4,0,1,1.3],[0,5.6,0,1.05,1.4],[0,7.8,0,.85,1.3],[0,9.3,0,.5,1.4]],9,1.5,[.2,.06,8.6,'#7d7466',0]),kur(3,[[0,.55,0,.75,.75],[.6,.5,.2,.55,.8]],8,.9,null)];
  const mat=yama(new THREE.MeshStandardMaterial({map:yt,vertexColors:true,alphaTest:.42,side:THREE.DoubleSide,roughness:.85,envMapIntensity:1.1}),'yaprak',s=>{s.fragmentShader=s.fragmentShader.replace('void main() {','uniform vec3 gokR;\nvoid main() {').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*(gokR*.55+vec3(.10,.13,.02)*dot(gokR,vec3(.5)));');s.vertexShader=s.vertexShader.replace('void main() {','uniform float zmn;\nvoid main() {').replace('#include <begin_vertex>',`#include <begin_vertex>
      #ifdef USE_INSTANCING
      vec3 ip=instanceMatrix[3].xyz;float rz=sin(zmn*1.3+ip.x*.3+ip.z*.2)*.5+sin(zmn*2.9+position.x*2.+ip.x)*.3;transformed.x+=rz*.018*max(0.,position.y-1.);transformed.z+=rz*.012*max(0.,position.y-1.);
      #endif`);s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;').replace('#include <alphatest_fragment>','{vec2 ts=vMapUv*vec2(2048.,512.);float mip=max(0.,.5*log2(max(dot(dFdx(ts),dFdx(ts)),dot(dFdy(ts),dFdy(ts)))));diffuseColor.a*=1.+mip*.28;}\n#include <alphatest_fragment>')},{zmn:G_zaman(),gokR:G_gok()}),
    gm=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95}),C=350,par=[],o=new THREE.Object3D(),K=new THREE.Color();
  D.agac.forEach((l,t)=>{const hu=new Map();for(let i=1;i<l.length;i+=3){if(!kalite&&i%2)continue;const x=l[i],z=l[i+1],k=Math.floor(x/C)+'|'+Math.floor(z/C);if(D.suYuk(x,z)>D.arazi(x,z))continue;hu.has(k)||hu.set(k,[]);hu.get(k).push([x,z,l[i+2]]);if(t<3)D.nokta(x,z,.3)}
    for(const q of hu.values()){const ms=G[t].map((g,j)=>{if(!g)return null;const m=new THREE.InstancedMesh(g,j?gm:mat,q.length);m.castShadow=true;m.receiveShadow=!j;m.userData.uz=t==3?300:j?420:1600;return m});q.forEach(([x,z,s],i)=>{o.position.set(x,D.arazi(x,z)-.1,z);o.rotation.y=r()*6.3;o.scale.set(s,s*(.85+r()*.35),s);o.updateMatrix();const v=.8+r()*.4;K.setRGB(v*(.9+r()*.3),v,v*.85);for(const m of ms)if(m){m.setMatrixAt(i,o.matrix);m.setColorAt(i,K)}});for(const m of ms)if(m){m.computeBoundingSphere();sahne.add(m);par.push(m)}}});
  // çay kıyısı: saz ve taş
  const st=doku(tuval(256,256,g=>{const r=rng(3);for(let i=0;i<46;i++){const x=20+r()*216,h=90+r()*150,e=(r()-.5)*70;g.fillStyle=`hsl(${52+r()*30},${25+r()*22}%,${24+r()*22}%)`;g.beginPath();g.moveTo(x-4,256);g.quadraticCurveTo(x-2+e*.2,256-h*.6,x+e,256-h);g.quadraticCurveTo(x+4+e*.2,256-h*.6,x+4,256);g.fill();if(i%7==0){g.fillStyle='#5a3f28';g.fillRect(x+e*.72-3,256-h*.92,6,26)}}}),{tekrar:false}),sm=yama(new THREE.MeshStandardMaterial({map:st,alphaTest:.4,side:THREE.DoubleSide,roughness:.9}),'saz',()=>{}),sg=new Yigin(),tg=new THREE.IcosahedronGeometry(.35,1);{for(let k=0;k<3;k++){const a=k*1.047,c=Math.cos(a)*.7,s=Math.sin(a)*.7;const q=sg.say;for(const[u,v]of uv0)sg.v((u-.5)*2*c,v*1.5,(u-.5)*2*s,0,1,0,u,v);sg.i.push(q,q+1,q+2,q,q+2,q+3)}
    const p=tg.attributes.position;for(let i=0;i<p.count;i++){const h=Math.sin(p.getX(i)*9+p.getY(i)*17+p.getZ(i)*5)*.12+.95;p.setXYZ(i,p.getX(i)*h*1.2,p.getY(i)*h*.6,p.getZ(i)*h)}tg.computeVertexNormals()}
  const saz=new Map(),tas=new Map(),koy=(m,x,z,s)=>{const k=Math.floor(x/C)+'|'+Math.floor(z/C);m.has(k)||m.set(k,[]);m.get(k).push([x,z,s])},SG=sg.geo();for(const l of D.su[0])if(l[0]>5)for(let i=1;i+5<l.length;i+=3){const dx=l[i+3]-l[i],dz=l[i+4]-l[i+1],L=Math.hypot(dx,dz)||1;for(let k=0;k<(kalite?14:5);k++){const t=r(),o=(r()<.5?-1:1)*(l[0]-6+r()*12),x=l[i]+dx*t-dz/L*o,z=l[i+1]+dz*t+dx/L*o,d=l[i+2]-D.arazi(x,z);if(D.oyuk(x,z)<.3)continue;const y=D.yol(x,z);if(y&&y.d<5)continue;if(d>-.5&&d<.25&&r()<.8)koy(saz,x,z,.6+r()*.7);else if(d>-1.2&&d<.7)koy(tas,x,z,.3+r()*r()*2)}}
  for(const[m,g,mt,u]of[[saz,SG,sm,240],[tas,tg,new THREE.MeshStandardMaterial({map:F.beton,roughness:.9,color:'#a9a294'}),260]])for(const q of m.values()){const M=new THREE.InstancedMesh(g,mt,q.length);q.forEach(([x,z,s],i)=>{o.position.set(x,D.arazi(x,z)-.05,z);o.rotation.set(0,r()*6.3,0);o.scale.setScalar(s);o.updateMatrix();M.setMatrixAt(i,o.matrix);const v=.75+r()*.45;M.setColorAt(i,K.setRGB(v,v*.98,v*.92))});M.receiveShadow=true;M.castShadow=mt!==sm;M.userData.uz=u;M.computeBoundingSphere();sahne.add(M);par.push(M)}
  return par}
const G_zaman=()=>G.zaman,G_gok=()=>G.gok;

export function gokKur(sahne,kare){
  const u={gunes:{value:new THREE.Vector3(0,1,0)},ust:{value:new THREE.Color()},alt:{value:new THREE.Color()},gece:{value:0},yag:{value:0},t:{value:0},gr:{value:new THREE.Color()},cev:{value:0}};
  const m=new THREE.Mesh(new THREE.SphereGeometry(4500,32,20),new THREE.ShaderMaterial({uniforms:u,side:THREE.BackSide,depthWrite:false,fog:false,
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;uniform vec3 gunes,ust,alt,gr;uniform float gece,t,cev,yag;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(alt,ust,pow(y,.48));float s=max(dot(v,gunes),0.);
      c+=gr*(pow(s,6.)*.22+pow(s,60.)*.35)+gr*smoothstep(.9994,.9997,s)*6.*(1.-gece);c*=1.-.25*yag;
      vec3 ay=normalize(vec3(-gunes.x,abs(gunes.y)+.25,-gunes.z));float a=dot(v,ay);c+=gece*vec3(.9,.92,1.)*smoothstep(.99965,.9998,a)*1.4;
      if(v.y>.02){vec2 p=v.xz/(v.y+.12)*1.5;float f=fb(p+t*.006),b=mix(smoothstep(.5,.78,f),1.,yag);vec3 bc=mix(mix(vec3(1.),gr,.35)*(.72+.35*s),vec3(.50,.54,.58)*(.62+.6*f),yag)*mix(1.,.07,gece);c=mix(c,bc,b*smoothstep(.02,.2,v.y)*.8);
        vec2 q=floor(v.xz/(v.y+.4)*230.);c+=gece*(1.-b)*step(.9965,h(q))*h(q+3.)*.9;}
      if(cev>.5)c=mix(c,vec3(dot(c,vec3(.3,.45,.25)))*vec3(1.03,1.,.95),.55);if(cev>.5&&v.y<0.)c=mix(c,vec3(.23,.21,.18)*(dot(alt,vec3(.33))+.05),smoothstep(0.,-.12,v.y));gl_FragColor=vec4(c,1.);if(cev>.5)return;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}));m.frustumCulled=false;m.renderOrder=-1;sahne.add(m);
  let son=9,sy=0,ce=null;const pm=new THREE.PMREMGenerator(kare),es=new THREE.Scene();
  const gunes=new THREE.DirectionalLight('#fff',3),gok=new THREE.HemisphereLight('#fff','#887',1);gunes.castShadow=true;const s=gunes.shadow;s.mapSize.set(2048,2048);const R=75;Object.assign(s.camera,{left:-R,right:R,top:R,bottom:-R,near:10,far:420});s.bias=-.0004;s.normalBias=.06;sahne.add(gunes,gunes.target,gok);sahne.fog=new THREE.Fog('#ccd',300,3200);
  const a=(h)=>new THREE.Color(h),K=[[-.25,'#101a38','#2a3654','#8a9ad0',.0,1],[-.06,'#22305a','#7d6478','#ff9a66',.05,1],[.04,'#3f64a0','#f0b088','#ffb070',2.4,1],[.22,'#3d78bd','#c9d6dc','#ffe2b8',3.6,1],[1,'#2f6cb8','#bcd3e2','#fff4e2',4.2,1]].map(q=>[q[0],a(q[1]),a(q[2]),a(q[3]),q[4],q[5]]);
  const v=new THREE.Vector3();
  return{gece:0,ayarla(saat,o,t,yg=0){const g=(saat-13.1)/24*Math.PI*2,en=40*Math.PI/180,de=.12; // güneş, 40° kuzey
      v.set(-Math.sin(g)*Math.cos(de),Math.sin(en)*Math.sin(de)+Math.cos(en)*Math.cos(de)*Math.cos(g),Math.cos(g)*Math.sin(en)*Math.cos(de)-Math.cos(en)*Math.sin(de)).normalize();
      let i=0;while(i<K.length-2&&v.y>K[i+1][0])i++;const A=K[i],B=K[i+1],k=kis((v.y-A[0])/(B[0]-A[0]),0,1);
      u.ust.value.lerpColors(A[1],B[1],k);u.alt.value.lerpColors(A[2],B[2],k);u.gr.value.lerpColors(A[3],B[3],k);const ge=this.gece=1-kis((v.y+.1)/.16,0,1);u.gece.value=ge;u.gunes.value.copy(v);u.t.value=t;if(yg>0)for(const[c,f]of[[u.ust.value,.62],[u.alt.value,.66]]){const L=(c.r*.3+c.g*.55+c.b*.15)*f;c.lerp(new THREE.Color(L*.94,L*1.0,L*1.07),yg*.9)}u.gr.value.multiplyScalar(1-yg);u.yag.value=yg;sahne.fog.near=300-210*yg;sahne.fog.far=3200-2150*yg;G.gok.value.copy(u.alt.value).lerp(u.ust.value,.35);
      sahne.fog.color.copy(u.alt.value).multiplyScalar(ge>.5?.9:1);
      const y=v.y>-.03;gunes.color.lerpColors(A[3],B[3],k);gunes.intensity=y?ara(A[4],B[4],k):1.9;if(!y)gunes.color.set('#8ea4d8');gunes.intensity*=1-.86*yg;
      const dx=y?v.x:-v.x,dy=y?Math.max(v.y,.09):.6,dz=y?v.z:-v.z,l=Math.hypot(dx,dy,dz),sn=150/2048;const X=Math.round(o.x/sn)*sn,Z=Math.round(o.z/sn)*sn;gunes.target.position.set(X,o.y,Z);gunes.position.set(X+dx/l*200,o.y+dy/l*200,Z+dz/l*200);
      gok.color.copy(u.ust.value).lerp(u.alt.value,.75);gok.groundColor.set('#7a6f5c').multiplyScalar(ge>.5?.6:.95);gok.intensity=1.35+ge*1.5;m.position.set(o.x,0,o.z);
      if(Math.abs(v.y-son)>.012||son>5||Math.abs(yg-sy)>.12||yg!=sy&&(yg==0||yg==1)){son=v.y;sy=yg;const q=m.position.clone();m.position.set(0,0,0);es.add(m);u.cev.value=1;const e=pm.fromScene(es,0,1,9000);u.cev.value=0;sahne.add(m);m.position.copy(q);if(ce)ce.dispose();ce=e;sahne.environment=e.texture}sahne.environmentIntensity=.75+ge*.5},golge:gunes}}
