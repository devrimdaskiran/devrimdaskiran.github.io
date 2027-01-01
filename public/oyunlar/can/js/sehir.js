// Trafik ışıkları ve kavşak kuralları, KYK yurdu, sanayi sitesi, şehrin sınırı ve stadyumdaki maç
import * as THREE from 'three';
import {Yigin,renk,rng,kis,tuval,doku,aciFark} from './temel.js?v=c9475ca2';
import {Cer,PEN,bayrakDirek,bank,cit,saksiAgac,sandalye,masa} from './ozel.js?v=c9475ca2';
const PI=Math.PI,KO=[.06,.065,.07],YF='"Barlow Condensed",sans-serif';

// ---------------------------------------------------------------- kavşaklar
const RUT={trunk:5,primary:4,secondary:3,tertiary:2,unclassified:1.5,residential:1,living_street:1,service:0},YOK=new Set(['track','steps','pedestrian']);
const SURE=[14,3,2,11,3,2],TUR_=SURE.reduce((a,b)=>a+b);
export class Kavsaklar{
  constructor(D){this.D=D;this.t=0;this.m=new Map();const l=[];
    for(const y of D.yollar){let d=0;if(y.tek&&y.boy<70){const p=y.p;for(let i=2;i+3<p.length;i+=2)d+=aciFark(Math.atan2(p[i+2]-p[i],p[i+3]-p[i+1]),Math.atan2(p[i]-p[i-2],p[i+1]-p[i-1]))}y.gobek=Math.abs(d)>.55&&Math.abs(d)/y.boy>.016}
    for(const[id,r]of D.dugum){const kol=r.filter(([y])=>!YOK.has(y.sinif)).map(([y,uc])=>{const q=D.yolda(y,uc?y.boy:0),s=uc?-1:1;return{y,uc,x:q[0],z:q[1],dx:q[2]*s,dz:q[3]*s,rut:y.gobek?9:RUT[y.sinif]??0,gelen:!(y.tek==1&&!uc)&&!(y.tek==-1&&uc)}});if(kol.length<3)continue;
      const K={id,kol,x:kol[0].x,z:kol[0].z,gobek:kol.some(k=>k.y.gobek),isik:0};for(const k of kol){let w=0;for(const o of kol)if(o!==k&&Math.abs(o.dx*k.dx+o.dz*k.dz)<.8)w=Math.max(w,o.y.gen/2);k.dur=Math.min(w+(k.rut>=1?3.4:1.6),k.y.boy*.5)}K.R=Math.max(...kol.map(k=>k.dur));this.m.set(id,K);l.push(K)}
    // ışıklar: merkeze yakın, ana yolların kesiştiği, göbek olmayan kavşaklar
    const[cx,cz]=D.merkez,s=l.filter(K=>!K.gobek&&K.kol.filter(k=>k.rut>=2).length>=2&&Math.max(...K.kol.map(k=>k.rut))>=2&&K.kol.filter(k=>k.rut>=1).length>=3&&K.kol.every(k=>k.y.boy>13)&&!l.some(o=>o.gobek&&Math.hypot(o.x-K.x,o.z-K.z)<48)).map(K=>[K,K.kol.reduce((a,k)=>a+k.rut,0)*120-Math.hypot(K.x-cx,K.z-cz)]).sort((a,b)=>b[1]-a[1]);
    this.isikli=[];for(const[K]of s){if(this.isikli.length>=14)break;if(this.isikli.some(o=>Math.hypot(o.x-K.x,o.z-K.z)<120))continue;const a=K.kol.reduce((p,q)=>q.rut>p.rut?q:p);for(const k of K.kol)k.faz=Math.abs(k.dx*a.dx+k.dz*a.dz)>.7?0:1;if(!K.kol.some(k=>k.faz)||!K.kol.some(k=>!k.faz))continue;K.isik=1;K.ofs=this.isikli.length*7.3;this.isikli.push(K)}}
  // y yeşil, s sarı, k kırmızı, h kırmızı+sarı (hazırlan)
  durum(K,k){let t=(this.t+K.ofs)%TUR_,i=0;while(t>SURE[i])t-=SURE[i++];if(k.faz==0)return i==0?'y':i==1?'s':i==5?'h':'k';return i==3?'y':i==4?'s':i==2?'h':'k'}
  kol(y,yn){const K=this.m.get(yn>0?y.b:y.a);return K&&[K,K.kol.find(k=>k.y===y&&k.uc==(yn>0?1:0))]}
  // yapay zekâ aracının kavşakta inebileceği hız; a.isikta: kırmızıda bekliyor
  hiz(a,hepsi,hd,dt){a.isikta=0;const r=this.kol(a.yol,a.yn);if(!r||!r[1])return hd;const[K,k]=r,d=a.yol.boy-a.s-k.dur-a.T.l/2;if(d>34||d<-2.2)return hd;const dur=()=>d<.5?0:Math.min(hd,Math.sqrt(2*2.4*(d-.4)));
    if(K.isik){const q=this.durum(K,k);if(q=='k'||q=='h'||q=='s'&&d>a.v*a.v/11){if(d>-1.2||a.v<.5){a.isikta=1;return dur()}}if(a.son===undefined)return hd;return hd}
    if(d>11)return hd;if(a.kb!==K){a.kb=K;a.kt=0}
    let dolu=0;for(const b of hepsi){if(b===a||Math.abs(b.v)<.4||!(b.ai||b.benim))continue;const bx=b.x-K.x,bz=b.z-K.z,m=Math.hypot(bx,bz);if(m>34)continue;
      const g=Math.sin(b.yon)*bx+Math.cos(b.yon)*bz;if(g>1)continue;/* uzaklaşıyor */const s=Math.abs(b.v)*1.9+5;if(m>s)continue;let rut=1,sag=0;if(b.ai){if(b.yol===a.yol)continue;const o=K.kol.find(q=>q.y===b.yol);if(!o)continue;rut=o.rut;if(o.faz===undefined&&Math.abs(o.dx*k.dx+o.dz*k.dz)>.85&&rut==k.rut)continue;/* karşıdan gelen */sag=-k.dz*-o.dx+k.dx*-o.dz>0?0:1}else{const q=this.D.yol(b.x,b.z);if(!q||q.y===a.yol)continue;const o=K.kol.find(w=>w.y===q.y);if(!o)continue;rut=o.rut;sag=1}
      if(rut>k.rut||rut==k.rut&&sag){dolu=1;break}}
    if(dolu&&a.kt<6&&d>-1){if(a.v<.5)a.kt+=dt;return dur()}return hd}
  guncelle(dt){this.t+=dt}
  // oyuncu kırmızıda çizgiyi geçti mi
  ihlal(b){let v=0;for(const K of this.isikli){if(Math.abs(K.x-b.x)>30||Math.abs(K.z-b.z)>30)continue;for(const k of K.kol){const ux=b.x-K.x,uz=b.z-K.z,i=ux*k.dx+uz*k.dz-k.dur,s=Math.abs(ux*k.dz-uz*k.dx),f=-(Math.sin(b.yon)*k.dx+Math.cos(b.yon)*k.dz)*b.v;if(s>k.y.gen/2+.5||i>12||i<-4)continue;const o=b.ci?.[0]===k?b.ci[1]:null;if(o!=null&&o>0&&i<=0&&f>2&&this.durum(K,k)=='k')v=1;b.ci=[k,i];return v}}b.ci=null;return 0}
}
export function isikKur(O){const{W,D}=O,KV=D.kavsak,L=[];
  for(const K of KV.isikli)for(const k of K.kol){const w=k.y.gen/2,e=new Cer(W,K.x+k.dx*k.dur,K.z+k.dz*k.dur,k.dx,k.dz,0);/* +v yola bakan, sürücüye dönük; sürücünün sağı */
    const sg=-1,sag=(u,v)=>{const q=e.p(u,v);return q},g=Math.sign((e.ux*k.dz)-(e.uz*k.dx));/* sürücü -v yönünde gider: sağı = (k.dz,-k.dx) */
    const yr=(u,v)=>{const q=e.p(u,v);return D.yer(q[0],q[2],1e3)};
    // dur çizgisi ve yaya geçidi
    if(k.gelen){const a=g>0?0:-w,b=g>0?w:0,t=k.y.tek?[-w,w]:[a,b];e.ser('boya',t[0]+.2,t[1]-.2,-.1,.3,.105,1,[.94,.94,.92],2)}
    if(k.dur>4.2)for(let u=-w+.5;u<w-.3;u+=1)e.ser('boya',u-.25,u+.25,-3.1,-.6,.105,1,[.94,.94,.92],3);
    if(!k.gelen)continue;const u=g*(w+.75),y=yr(u,.5),uz=k.rut>=3||w>4;
    e.g('metal',new THREE.CylinderGeometry(.07,.1,uz?5.9:3.5,10),u,y+(uz?2.95:1.75),.5,[.20,.22,.23]);e.nok(u,.5,.16);
    const bas=(U,Y)=>{e.k('duz',U,Y-.55,.62,.36,1.12,.24,[.05,.055,.06]);e.k('duz',U,Y-.6,.50,.5,1.24,.03,[.07,.075,.08]);for(let i=0;i<3;i++){const s=new THREE.CylinderGeometry(.13,.13,.18,12,1,true,-PI/2,PI).rotateX(PI/2);e.g('brezent',s,U,Y+.36-i*.36,.82,[.05,.055,.06]);const q=e.p(U,.755,Y+.36-i*.36);L.push([K,k,i,...q,e.yaw])}};
    bas(u,y+2.75);if(uz){const c=u-g*Math.min(w*.9,3.6);e.k('metal',(u+c)/2,y+5.7,.5,Math.abs(u-c)+.1,.12,.12,[.20,.22,.23]);bas(c,y+5.35)}}
  const m=new THREE.InstancedMesh(new THREE.CircleGeometry(.115,16),new THREE.MeshBasicMaterial({toneMapped:false}),Math.max(1,L.length)),o=new THREE.Object3D(),R=[['#ff2a1a','#2a0705'],['#ffb300','#2a1d04'],['#1dff6a','#04240f']].map(l=>l.map(c=>new THREE.Color(c)));L.forEach((q,i)=>{o.position.set(q[3],q[4],q[5]);o.rotation.set(0,q[6],0);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,R[0][1])});m.frustumCulled=false;W.sahne.add(m);
  const hale=new THREE.InstancedMesh(new THREE.PlaneGeometry(1.1,1.1),new THREE.MeshBasicMaterial({map:O.T.isik,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}),Math.max(1,L.length));hale.frustumCulled=false;W.sahne.add(hale);let son='';
  KV.ciz=()=>{let a='';for(const K of KV.isikli)for(const k of K.kol)a+=KV.durum(K,k);if(a==son)return;son=a;let n=0;L.forEach(([K,k,i,x,y,z,r],j)=>{const d=KV.durum(K,k),on=i==0?d=='k'||d=='h':i==1?d=='s'||d=='h':d=='y';m.setColorAt(j,R[i][on?0:1]);if(on){o.position.set(x+Math.sin(r)*.06,y,z+Math.cos(r)*.06);o.rotation.set(0,r,0);o.updateMatrix();hale.setMatrixAt(n,o.matrix);hale.setColorAt(n++,R[i][0])}});hale.count=n;m.instanceColor.needsUpdate=true;hale.instanceMatrix.needsUpdate=true;if(hale.instanceColor)hale.instanceColor.needsUpdate=true}}

// ---------------------------------------------------------------- hazırlık: alan boşaltma, yer adları
export function sehirHazirla(D){D.kavsak=new Kavsaklar(D);D.tamir=[];
  const y={'Çan KYK Öğrenci Yurdu':[346,325],'Çan Küçük Sanayi Sitesi':[838,186]};D.yerler=D.yerler.filter(q=>!/KYK|Öğrenci Yurdu|Sanayi Sitesi/i.test(q[0]));for(const k in y)D.yerler.push([k,...y[k]])}

// ---------------------------------------------------------------- KYK yurdu: açık gri, yedi katlı, dikey pencereli blok
export function kyk(O){const{W,D}=O,yz=Math.max(...[[323,296],[340,320],[318,328],[352,298]].map(q=>D.arazi(...q))),C=new Cer(W,323.6,296.3,.62,.785,yz+.15),r=rng(44),H=3.25,DV=[.84,.84,.82],AC=[.93,.93,.91],KY=[.72,.73,.73],U=21.6,V=21.2,T=7*H;
  const yuz=(n,at,a,b)=>{const s=n[0]=='+'?1:-1,e=n[1]=='v',K=(m,p,q,y0,y1,d,c,o=0)=>e?C.k(m,(p+q)/2,y0,at+s*(o+d/2),q-p,y1-y0,d,c):C.k(m,at+s*(o+d/2),y0,(p+q)/2,d,y1-y0,q-p,c),P=(A,B,y0,y1,h,o=.04)=>C.hucre('pen',n,at+s*o,A,B,y0,y1,PEN(h));
    C.yuz('duz',n,at,a,b,-3,T,0,0,1,1,DV);for(let y=.55;y<T;y+=.65)K('duz',a,b,y-.02,y+.02,.012,[.70,.70,.69]);K('duz',a,b,-3,.45,.12,[.50,.51,.52]);
    const kc=(A,B)=>{const m=(A+B)/2;for(let f=0;f<7;f++){P(m-.55,m+.55,f*H+.95,f*H+2.35,f%3?3:6);K('duz',m-.68,m+.68,f*H+.84,f*H+.95,.14,AC);K('duz',m-.68,m+.68,f*H+2.35,f*H+2.47,.12,AC)}};
    // köşede tek pencereler, yanında boydan boya cam şerit, ortada sütunlar arası dikey pencereler
    kc(a+.3,a+3.9);kc(b-3.9,b-.3);for(const[A,B]of[[a+4.2,a+7],[b-7,b-4.2]]){for(let f=0;f<7;f++){P(A,B,f*H+.12,f*H+H-.12,3);K('duz',A,B,f*H-.12,f*H+.12,.1,KY)}for(const x of[A,(A+B)/2,B])K('metal',x-.05,x+.05,0,T-.3,.12,[.30,.32,.34])}
    const A=a+7.3,B=b-7.3,n_=10,w=(B-A)/n_;for(let i=0;i<=n_;i++){const x=A+i*w;K('duz',x-.34,x+.34,H-.1,6*H,.5,AC);K('duz',x-.44,x+.44,6*H-.3,6*H,.6,AC);K('duz',x-.44,x+.44,H-.25,H+.2,.6,AC)}
    for(let i=0;i<n_;i++){const x=A+(i+.5)*w;K('duz',x-w/2,x+w/2,H-.1,6*H,.05,[.58,.59,.60]);for(let f=1;f<6;f++){P(x-.52,x+.52,f*H+.45,f*H+H-.1,(i*5+f*3)%4==1?0:3,.08);K('duz',x-.6,x+.6,f*H+.30,f*H+.45,.13,[.50,.51,.53])}P(x-.5,x+.5,.95,2.35,6);K('duz',x-.62,x+.62,.83,.95,.13,AC);P(x-.5,x+.5,6*H+.85,6*H+2.4,3);K('duz',x-.62,x+.62,6*H+.73,6*H+.85,.13,AC)}
    K('duz',a-.3,b+.3,6*H,6*H+.3,.35,AC);K('duz',a-.5,b+.5,T-.35,T+.15,.6,AC);K('duz',a-.2,b+.2,T+.15,T+.9,.2,AC)};
  yuz('+v',V,-U,U);yuz('-v',-V,-U,U);yuz('+u',U,-V,V);yuz('-u',-U,-V,V);C.kati(-U,U,-V,V,-4,T+4.5);C.harita('#d9ac57',[-U,U,-V,V]);
  C.yat('siva',-U,U,-V,V,T+.3,2.4,[.86,.85,.83]);for(const[a,b,c,d]of[[-14,14,8,13],[-14,14,-13,-8],[-14,-8,-8,8],[8,14,-8,8]]){C.k('duz',(a+b)/2,T,(c+d)/2,b-a,3,d-c,DV);C.k('duz',(a+b)/2,T+3,(c+d)/2,b-a+.8,.3,d-c+.8,AC)}C.yat('duz',-8,8,-8,8,T+.34,1,[.16,.18,.20]);for(const[u,v]of[[-18,-17],[-17,12],[17,-16],[18,15],[0,17]])C.k('metal',u,T+.3,v,2.2,1.3,1.5,[.76,.77,.78]);
  // giriş: caddeye bakan yüzün ortası
  C.k('duz',0,3.0,V+2.6,13,.42,5.2,AC);C.k('duz',0,3.42,V+5.05,13,.7,.3,[.10,.28,.52]);C.yazi('ÇAN ÖĞRENCİ YURDU','+v',V+5.22,-6.2,6.2,3.44,4.10,{zemin:'#173f78',uz:420,parlak:1});for(const u of[-6,-2.4,2.4,6]){C.g('duz',new THREE.CylinderGeometry(.2,.2,3.1,14),u,1.5,V+4.7,AC);C.nok(u,V+4.7,.28)}for(let i=0;i<5;i++)C.hucre('pen','+v',V+.66,-5+i*2,-3.1+i*2,0,2.85,PEN(i>0&&i<4?7:3));C.k('duz',0,-1.2,V+3,13.6,1.2,6,[.70,.69,.66]);C.plat(-6.8,6.8,V,V+6,0);
  C.yazi(['T.C. GENÇLİK VE SPOR BAKANLIĞI','ÇAN ÖĞRENCİ YURDU'],'+v',V+.72,-9.4,9.4,6*H-3.2,6*H-.9,{zemin:'#f3f3f0',renk:['#c8141c','#173f78'],uz:800,parlak:.7});
  // bahçe: cadde tarafında otopark, yeşil alan, çardaklar, pota
  const iyi=(u,v,p=.5)=>{const q=C.p(u,v);return!((D.yol(q[0],q[2])?.d??9)<p)&&!D.kaldirimda(q[0],q[2])&&D.oyuk(q[0],q[2])<.1&&!D.yakinBina(q[0],q[2]).some(b=>!b.ozel&&D.icinde(b,q[0],q[2]))},yr=(u,v)=>{const q=C.p(u,v);return D.arazi(q[0],q[2])-C.y};
  C.ser('plaka',-27,27,V,V+14,.08,2.2,[.95,.93,.90],2.5,(u,v)=>iyi(u,v));C.ser('asfalt',8,30,V+14,V+34,.07,4.2,[.84,.83,.82],2.5,(u,v)=>iyi(u,v,-.2));C.ser('asfalt',U+1,U+8,-V,V+14,.09,4.2,[.84,.83,.82],2.5,(u,v)=>iyi(u,v));
  for(const[a,b,c,d]of[[-26,-9,V+8,V+13],[-27,6,V+15,V+30],[-28,-23.5,-18,V+6]])C.ser('cim',a,b,c,d,.14,2,[.85,1.05,.72],2.5,(u,v)=>iyi(u,v,.9));
  for(let k=0;k<6;k++){const u=-5+k*2.1;if(k%2==0&&iyi(u-4,V+10))saksiAgac(O,C,-24+k*2.8,V+10.5,.45+.05*k,k%4==0?2:0)}for(const[u,v]of[[-24,V+18],[-16,V+27],[-4,V+27],[3,V+18]])if(iyi(u,v,1.5))saksiAgac(O,C,u,v,.7,0);
  for(const u of[-8.6,8.6])bayrakDirek(O,C,u,V+7.5,11,2.8);
  for(const[u,v]of[[-20,V+20],[-10,V+21]]){if(!iyi(u,v,2))continue;const y=yr(u,v);for(let k=0;k<6;k++){const a=k*PI/3;C.k('duz',u+Math.cos(a)*2,y,v+Math.sin(a)*2,.13,2.3,.13,[.45,.27,.13]);C.nok(u+Math.cos(a)*2,v+Math.sin(a)*2,.15)}C.g('duz',new THREE.ConeGeometry(2.9,1.1,6).rotateY(PI/6),u,y+2.85,v,[.42,.16,.11]);masa(C,u,v,y+.1,1.5,.8,[.55,.36,.20],.74,'duz');for(const s of[-1,1]){C.k('duz',u,y+.42,v+s*.85,1.6,.05,.35,[.5,.31,.16]);for(const t of[-.4,.4])C.otur(u+t,v+s*.85,y,s>0?PI:0,{tip:r()<.6?'genc':'mont',her:1})}C.nok(u,v,.5)}
  for(const[u,v]of[[-14,V+6],[-11,V+6],[12,V+7]])bank(C,u,v,yr(u,v)+.08,0);C.otur(-14,V+6,yr(-14,V+6)+.03,0,{tip:'genc',her:1});C.otur(12.3,V+7,yr(12,V+7)+.03,0,{tip:'mont',her:1});
  // basket potası ve oynayan iki kişi
  {const u=-17,v=V+13.9;if(iyi(u,v)){}const a=U+4.5,b=-10,y=yr(a,b);C.k('metal',a,y,b-2,.14,3.4,.14,KO);C.k('duz',a,y+2.8,b-1.6,1.8,1.05,.05,AC);C.g('metal',new THREE.TorusGeometry(.23,.016,6,16).rotateX(PI/2),a,y+3.05,b-1.3,[.9,.35,.05]);C.nok(a,b-2,.15);C.dur(a+.3,b+2.4,0,PI,{tip:'genc',is:7,yerde:1});C.dur(a-1.4,b+.8,0,.6,{tip:'genc',is:0,yerde:1});C.g('duz',new THREE.SphereGeometry(.12,12,8),a+.55,y+1.5,b+2.0,[.80,.34,.08])}
  for(const[u,v,t,y,i]of[[-2,V+8,'genc',.3,1],[-1.1,V+8.5,'genc',-2.4,0],[4,V+9,'mont',PI,2],[5.5,V+4,'genc',0,3],[-4,V+3,'mont',1.2,2],[9.5,V+12,'gomlek',-1,1],[10.4,V+12.5,'genc',2,0]])C.dur(u,v,0,y,{tip:t,is:i,yerde:v>V+6?1:0});
  // güvenlik kulübesi ve bariyer
  {let u=7,v=V+30;while(v>V+15&&!iyi(u,v,2.2))v-=1;const y=yr(u,v);C.k('duz',u,y,v,2.2,2.5,2.2,AC);C.k('duz',u,y+2.5,v,2.7,.16,2.7,[.10,.28,.52]);for(const[n,a]of[['+v',v+1.13],['-v',v-1.13]])C.hucre('pen',n,a,u-.8,u+.8,y+1,y+2.1,PEN(3));C.hucre('pen','+u',u+1.13,v-.8,v+.8,y+1,y+2.1,PEN(3));C.yazi('GÜVENLİK','+u',u+1.14,v-.8,v+.8,y+2.15,y+2.48,{renk:'#173f78',uz:150});C.kati(u-1.1,u+1.1,v-1.1,v+1.1,y-1,3.5);C.k('duz',u+1.7,y,v,.25,1.1,.3,[.85,.55,.05]);const g=new THREE.BoxGeometry(6,.1,.08);g.translate(3,0,0);g.rotateZ(1.25);C.g('duz',g,u+1.7,y+1,v,[.9,.15,.1]);C.dur(u+1.9,v+1.6,0,.6,{tip:'gomlek',is:3,yerde:1})}
  for(let u=12;u<29;u+=2.7)if(iyi(u,V+20,1.5)){C.ser('boya',u-.05,u+.05,V+15,V+20,.12,1,[.92,.92,.9],2.5);const q=C.p(u+1.35,V+17.5);if(r()<.5&&u<26)D.park.push(q[0],q[2],C.yaw+(r()<.5?0:PI))}
  for(const[u,v]of[[-8,V+12],[8,V+12],[-26,V+4],[24.5,0],[20,V+13]]){const y=yr(u,v);C.g('metal',new THREE.CylinderGeometry(.05,.08,5,8),u,y+2.5,v,KO);C.g('duz',new THREE.SphereGeometry(.2,12,8),u,y+5.1,v,[1,.95,.85]);C.nok(u,v,.14);const q=C.p(u,v);O.isiklar.push([q[0],q[1]+y,q[2],17,4.6,4.2,3.2])}{const q=C.p(0,V+3);O.isiklar.push([q[0],q[1],q[2],11,4,3.8,3.2])}}

// ---------------------------------------------------------------- sanayi: açık dükkânların önünde tamir
const IS_=[['OTO TAMİR','motor'],['ROT BALANS · LASTİK','lastik'],['KAPORTA BOYA','boya'],['MOTOR YENİLEME','lift'],['EGZOZ · KAYNAK','kaynak'],['OTO ELEKTRİK','motor'],['FREN · DEBRİYAJ','lift'],['LASTİK TAMİRİ','lastik']];
export function sanayi(O){const{W,D}=O,r=rng(63),ys=[],yn_=[];let i=0;
  const B=D.binalar.filter(b=>b.tur=='I'&&b.cx>735&&b.cx<965&&b.cz>70&&b.cz<300);
  for(const b of B){const p=b.p,n=p.length;let al=0;for(let k=0;k<n;k+=2){const m=(k+2)%n;al+=p[k]*p[m+1]-p[m]*p[k+1]}const s=al>0?1:-1;
    for(let k=0;k<n;k+=2){const m=(k+2)%n,dx=p[m]-p[k],dz=p[m+1]-p[k+1],L=Math.hypot(dx,dz);if(L<7)continue;const nx=dz/L*s,nz=-dx/L*s,N=Math.floor((L-1)/8.2);
      for(let j=0;j<N;j++){const t=(j+.5)/N,x=p[k]+dx*t,z=p[k+1]+dz*t,C=new Cer(W,x,z,nx,nz,0),q=C.p(0,3.4),uc=C.p(0,5.8);const yl=D.yol(uc[0],uc[2]);if(!yl||yl.d<-.1||yl.d>11)continue;if([[-1.3,1.4],[1.3,1.4],[0,3],[-1.3,5],[1.3,5]].some(([u,v])=>{const w=C.p(u,v);return D.it(w[0],w[2],.5)||D.yakinBina(w[0],w[2]).some(e=>D.icinde(e,w[0],w[2]))}))continue;if(ys.some(w=>Math.hypot(w[0]-q[0],w[1]-q[2])<6.2))continue;ys.push([q[0],q[2]]);yn_.push([C.vx,C.vz]);usta(O,C,IS_[i%8],b,r,i++)}}}
  D.park=(l=>{const o=[];for(let k=0;k<l.length;k+=3)if(!ys.some(w=>Math.hypot(w[0]-l[k],w[1]-l[k+1])<5.4))o.push(l[k],l[k+1],l[k+2]);return o})(D.park);D.sanayiSay=i;D.ustalar=ys;D.ustaYon=yn_}
function usta(O,C,[ad,is],b,r,i){const{D}=O,y=D.arazi(...(q=>[q[0],q[2]])(C.p(0,2.5)))+.05,bh=b.y+b.h-y;C.y=y;const Y=(u,v)=>{const q=C.p(u,v);return D.arazi(q[0],q[2])+.05-y},kh=Math.min(3.3,bh-1.1);
  // açık kepenk: karanlık dükkân ağzı, raf, tabela
  C.hucre('duz','+v',.07,-1.9,1.9,-.4,kh,[0,0,1,1],[.035,.038,.042]);for(const s of[-1,1])C.k('duz',s*1.98,-.4,.1,.16,kh+.5,.2,[.42,.44,.46]);C.k('metal',0,kh-.34,.16,3.9,.4,.3,[.55,.57,.58]);for(let k=0;k<3;k++){C.k('esya',-.9,.5+k*.6,.13,1.6,.05,.12,[.5,.33,.18]);for(let j=0;j<6;j++)C.k('esya',-1.55+j*.25,.55+k*.6,.14,.16,.14+.2*r(),.1,[[.75,.12,.08],[.1,.25,.55],[.8,.65,.1],[.3,.3,.32]][(j+k+i)%4])}
  C.yazi(ad,'+v',.24,-2.1,2.1,kh+.12,kh+.85,{zemin:['#b3201a','#12467f','#d9a406','#1f5c2c'][i%4],renk:i%4==2?'#1a1a1a':'#fff',uz:190,parlak:.8});C.ser('asfalt',-2.6,2.6,.1,6,.045,3.2,[.50,.49,.48],2);C.ser('boya',-1.2+r()*.5,.4+r(),2+r(),3.4+r(),.075,1,[.05,.05,.055],2);
  const q=C.p(0,0),S=(u,v,yon,t,o)=>{const w=C.p(u,v);D.tamir.push([w[0],w[2],C.yaw+yon,t,{y:y+Y(u,v)+(o?.kalk||0),...o}])},T=(u,v,yon,is,tp='gomlek')=>C.dur(u,v,0,yon,{tip:tp,is,yerde:1,usta:1}),tur=r()<.5?'sedan':'hatch',araba=(u0=0)=>C.kati(u0-.85,u0+.85,1.1,5.2,-1,1.3);
  const takim=(u,v)=>{const a=Y(u,v);C.k('esya',u,a+.12,v,.62,.72,.42,[.78,.08,.06]);for(let k=0;k<4;k++)C.k('esya',u,a+.2+k*.16,v+.215,.54,.02,.02,[.8,.8,.82]);C.k('esya',u,a+.84,v,.66,.04,.46,[.1,.1,.11]);C.nok(u,v,.35)},last=(u,v,n)=>{const a=Y(u,v);for(let k=0;k<n;k++)C.g('esya',new THREE.TorusGeometry(.24,.095,8,18).rotateX(PI/2),u,a+.1+k*.19,v,[.035,.035,.038]);C.nok(u,v,.34)};
  if(is=='motor'){const rk=['#f2f0ea','#8c1d1d','#1f3f66','#8d9196','#c9b48a'][i%5],a=Y(0,3.2);S(0,3.2,0,'sedan',{renk:rk});araba();{const g=new THREE.BoxGeometry(1.36,.035,1.12);g.translate(0,0,.56);g.rotateX(-.98);C.g('esya',g,0,a+.95,4.12,renk(rk));C.k('esya',.5,a+.9,4.75,.02,.72,.02,[.3,.3,.3]);C.k('esya',0,a+.80,4.68,1.24,.08,.92,[.04,.04,.045]);C.k('esya',-.1,a+.86,4.66,.5,.10,.56,[.33,.34,.36]);C.k('esya',.42,a+.86,4.9,.26,.09,.2,[.1,.1,.11]);C.g('esya',new THREE.CylinderGeometry(.11,.11,.07,14),-.1,a+.99,4.66,[.75,.12,.08])}T(0,5.62,PI,4);if(i%2)T(1.3,4.9,-2.3,1,'mont');takim(1.6,2.2);last(-2.1,1,3)}
  else if(is=='lastik'){S(0,3.2,PI,tur,{});araba();T(1.28,4.35,-PI/2,5);const a=Y(1.05,4.45);C.g('esya',new THREE.TorusGeometry(.22,.09,8,18).rotateY(.5),1.5,a+.30,3.3,[.035,.035,.038]);last(-1.75,1,5);last(-2.2,1.7,4);last(1.9,1,4);C.g('esya',new THREE.CylinderGeometry(.16,.16,.6,12).rotateZ(PI/2),-1.9,Y(-1.9,3)+.3,3,[.15,.35,.65]);C.nok(-1.9,3,.3);if(i%3==0)T(-1.5,4.4,1.4,0,'mont')}
  else if(is=='boya'){S(0,3.2,0,tur,{renk:'#b9bcbd'});araba();T(1.35,3.3,-PI/2,6);C.k('esya',1.9,Y(1.9,2)+.0,2,.5,.45,.5,[.12,.3,.6]);C.g('esya',new THREE.CylinderGeometry(.13,.13,.3,10),-1.7,Y(-1.7,2)+.15,2,[.85,.85,.83]);takim(-1.7,1.1)}
  else if(is=='lift'){S(0,3.2,0,tur,{kalk:1.72});for(const s of[-1,1]){C.k('duz',s*1.32,Y(s*1.3,3.2),3.2,.26,3.3,.34,[.10,.28,.60]);C.nok(s*1.32,3.2,.25);for(const v of[2.4,4])C.k('duz',s*.85,1.85,v,.95,.1,.12,[.85,.65,.05])}T(.1,2.7,.3,8);if(i%2)T(1.9,4.6,-2.2,2,'mont');takim(-2,1.3)}
  else{const a=Y(0,2.4);C.k('esya',0,a+.78,2.4,2,.08,.8,[.33,.34,.36]);for(const s of[-.9,.9])for(const v of[2.1,2.7])C.k('esya',s,a,v,.07,.78,.07,[.2,.2,.21]);C.g('esya',new THREE.CylinderGeometry(.045,.045,1.5,10).rotateZ(PI/2),.1,a+.92,2.4,[.6,.6,.62]);C.kati(-1,1,2,2.8,-1,1.2);T(0,3.15,PI,6);const w=C.p(.15,2.45,a+.95);(D.kivilcim||(D.kivilcim=[])).push([w[0],w[1],w[2]]);C.g('esya',new THREE.CylinderGeometry(.13,.13,1.3,12),1.7,Y(1.7,1.3)+.65,1.3,[.1,.35,.6]);C.g('esya',new THREE.CylinderGeometry(.13,.13,1.3,12),2.0,Y(2,1.3)+.65,1.3,[.75,.1,.08]);C.nok(1.85,1.3,.35)}
  if(i%5==2){for(const u of[-2.3,-3.1]){const a=Y(u,2.6);sandalye(C,u,2.6,a,0,[.75,.10,.08],'esya');C.otur(u,2.6,a,u<-2.5?.35:-.3,{tip:i%2?'gomlek':'dede',her:1})}C.k('esya',-2.7,Y(-2.7,3.3)+.42,3.3,.45,.04,.45,[.55,.34,.18]);C.k('esya',-2.7,Y(-2.7,3.3),3.3,.08,.42,.08,[.3,.3,.3]);C.g('esya',new THREE.CylinderGeometry(.03,.024,.08,8),-2.6,Y(-2.7,3.3)+.5,3.3,[.62,.16,.04]);C.nok(-2.7,2.7,.5)}
  if(i%3==0)O.isiklar.push([q[0]+C.vx*2,y,q[2]+C.vz*2,9,3.6,3.2,2.4])}

// ---------------------------------------------------------------- şehrin sonu: dışarı çıkan yollara levha
export function sinir(O){const{W,D}=O,G=86,ic=(x,z)=>Math.min(x-D.minX,D.maxX-x,z-D.minZ,D.maxZ-z)-G,ys=[];
  for(const y of D.yollar){if(YOK.has(y.sinif)||y.sinif=='service')continue;const p=y.p;for(let k=0;k+3<p.length;k+=2){const a=ic(p[k],p[k+1]),b=ic(p[k+2],p[k+3]);if(a*b>=0)continue;const t=a/(a-b),x=p[k]+(p[k+2]-p[k])*t,z=p[k+1]+(p[k+3]-p[k+1])*t,l=Math.hypot(p[k+2]-p[k],p[k+3]-p[k+1]),s=a>0?-1:1,C=new Cer(W,x,z,(p[k+2]-p[k])/l*s,(p[k+3]-p[k+1])/l*s,D.arazi(x,z));if(ys.some(q=>Math.hypot(q[0]-x,q[1]-z)<14))continue;ys.push([x,z]);const w=Math.max(y.gen/2+1.2,4);
      for(const u of[-w,w]){C.k('metal',u,-1.5,0,.24,7.6,.24,[.55,.57,.58]);C.nok(u,0,.3);C.k('duz',u+Math.sign(u)*1.4,-.3,.2,2.4,1.1,.4,[.90,.90,.88]);for(let i=0;i<3;i++)C.k('duz',u+Math.sign(u)*(.55+i*.8),.25,.42,.4,.35,.03,[.85,.08,.05]);C.kati(Math.min(u,u+Math.sign(u)*2.6),Math.max(u,u+Math.sign(u)*2.6),0,.4,-1,2)}
      C.k('metal',0,5.9,0,w*2,.2,.2,[.55,.57,.58]);C.yazi(["ÇAN'IN SONU","ÇAN'DAN ÇIKIŞ YOK"],'+v',.16,-Math.min(w,4.5),Math.min(w,4.5),4.1,6.1,{zemin:'#b3161a',uz:420,parlak:1});C.hucre('duz','-v',-.02,-Math.min(w,4.5),Math.min(w,4.5),4.1,6.1,[0,0,1,1],[.5,.5,.52])}}
  D.sonlar=ys}

// ---------------------------------------------------------------- stadyumda canlı maç: 11'e 11
const LH=46,LV=28.3,DIZ=[[-44.5,0],[-31,-18],[-33,-6.5],[-33,6.5],[-31,18],[-14,-19],[-17,-6],[-17,6],[-14,19],[-3,-7],[-2,7]];
export class Mac{
  constructor(D,sahne,insan,ses){Object.assign(this,{D,ses,r:Math.random,skor:[0,0],dk:0,dur:2,bekle:null,top:{u:0,v:0,y:.12,a:0,b:0,c:0,s:null,son:0}});const C=this.C=new Cer({D},-84.5,266,-.777,-.629,73.55);
    this.l=[];for(let t=0;t<2;t++)DIZ.forEach(([u,v],i)=>{const a=insan.yap(Math.random,'genc'),k=i==0;Object.assign(a,{tk:t,no:i,kl:k,ev:[t?-u:u,t?-v:v],u:t?-u:u,w:t?-v:v,v:0,is:0,mac:1,boy:.97+.06*Math.random(),ust:k?(t?'#1f9a4a':'#e0a800'):t?'#1c4fae':'#c41a1a',alt:k?'#141517':t?'#f0f0ee':'#f2f2f0',hiz:k?5:5.6+Math.random()*1.2});insan.renkle(a);a.r[3][0]+=2;this.l.push(a)});
    const h=this.hakem=insan.yap(Math.random,'genc');Object.assign(h,{ust:'#15161a',alt:'#15161a',u:3,w:6,v:0,is:0,mac:1,hk:1,hiz:5});insan.renkle(h);h.r[3][0]+=2;
    this.tp=new THREE.Mesh(new THREE.SphereGeometry(.13,16,12),new THREE.MeshStandardMaterial({map:doku(tuval(128,64,g=>{g.fillStyle='#f4f4f2';g.fillRect(0,0,128,64);g.fillStyle='#15161a';for(const[x,y]of[[10,12],[42,12],[74,12],[106,12],[26,34],[58,34],[90,34],[122,34],[10,54],[42,54],[74,54],[106,54]]){g.beginPath();g.arc(x,y,6.5,0,7);g.fill()}})),roughness:.5}));this.tp.castShadow=true;sahne.add(this.tp);
    // skor tahtası
    this.cv=tuval(512,232,()=>{});this.cx=this.cv.getContext('2d');this.dk_=doku(this.cv,{tekrar:false});const Y=new Yigin(),c2=new Cer({D,yig:()=>Y},-84.5,266,-.777,-.629,73.55);c2.hucre('x','+u',-55.36,-32.3,-25.7,3.6,6.6,[0,0,1,1]);sahne.add(new THREE.Mesh(Y.geo(),new THREE.MeshBasicMaterial({map:this.dk_,toneMapped:false})));this.yaz();this.basla(0)}
  yaz(g){const c=this.cx;c.fillStyle='#0b0f0d';c.fillRect(0,0,512,232);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffd23a';c.font='700 74px '+YF;c.fillText(`ÇAN  ${this.skor[0]} : ${this.skor[1]}  MİSAFİR`,256,82);c.fillStyle=g?'#3dff7a':'#ff5a3a';c.font='700 60px '+YF;c.fillText(g?'GOOOL!':(this.dk|0)+'. DAKİKA',256,172);this.dk_.needsUpdate=true}
  basla(t){const b=this.top;Object.assign(b,{u:0,v:0,y:.12,a:0,b:0,c:0,s:null});this.dur=1.6;this.kim=t;this.say=0;for(const a of this.l)if(!a.kl)a.hed=[a.ev[0],a.ev[1]]}
  vur(a,u,v,h,y){const b=this.top,d=Math.hypot(u-b.u,v-b.v)||1;b.a=(u-b.u)/d*h;b.b=(v-b.v)/d*h;b.c=y;b.s=null;b.kim=a;b.ser=.45;a.vurus=.45;this.sonT=a.tk}
  guncelle(dt,O,gorunur){const C=this.C,b=this.top,R=this.r;this.yakin=Math.hypot(O.x+84.5,O.z-266)<230;this.tp.visible=this.yakin;if(!this.yakin)return;
    this.dk+=dt/5;if(this.dk>=91){this.dk=0;this.skor=[0,0];this.basla(0)}if((this.ys=(this.ys||0)-dt)<0){this.ys=1;this.yaz(this.gol>0)}
    if(this.gol>0){this.gol-=dt;if(this.gol<=0){this.basla(1-this.golT);this.yaz()}}
    if(this.dur>0)this.dur-=dt;
    // top
    if(b.ser>0)b.ser-=dt;if(b.s){const a=b.s,k=.55+.22*Math.sin(a.f*1);b.u+=(a.u+Math.sin(a.ya)*k-b.u)*Math.min(1,dt*14);b.v+=(a.w+Math.cos(a.ya)*k-b.v)*Math.min(1,dt*14);b.y=.12;b.a=b.b=b.c=0}
    else{b.u+=b.a*dt;b.v+=b.b*dt;b.y+=b.c*dt;b.c-=9.8*dt;if(b.y<.12){b.y=.12;b.c=b.c<-1.5?-b.c*.5:0}const s=Math.exp(-dt*(b.y<.2?.75:.12));b.a*=s;b.b*=s}
    if(!(this.gol>0)){const du=Math.abs(b.u)>LH+.1,dv=Math.abs(b.v)>LV+.1;if(du&&Math.abs(b.v)<3.6&&b.y<2.4){const t=b.u>0?0:1;this.skor[t]++;this.golT=t;this.gol=4.5;this.yaz(1);b.a*=.1;b.b*=.1;this.ses.tezahurat?.(Math.hypot(O.x+84.5,O.z-266))}
      else if(du||dv){const t=1-(this.sonT||0);if(du){const sv=(b.u>0?1:0)==t;/* savunan takımın vuruşu mu */b.u=Math.sign(b.u)*(sv?LH-5.5:LH-.4);b.v=sv?0:Math.sign(b.v)*(LV-.4)}else{b.v=Math.sign(b.v)*(LV-.2)}b.a=b.b=b.c=0;b.y=.12;b.s=null;this.dur=.9;this.kim=t}}
    else{if(Math.abs(b.u)>LH+.95){b.u=Math.sign(b.u)*(LH+.95);b.a=b.b=0}}
    // en yakınlar
    const yk=[null,null],yd=[1e9,1e9];for(const a of this.l){const d=Math.hypot(a.u-b.u-b.a*.35,a.w-b.v-b.b*.35)*(a.kl?(Math.abs(b.u-a.ev[0])<13?.9:9):1);if(d<yd[a.tk]){yd[a.tk]=d;yk[a.tk]=a}}
    for(const a of this.l){const yn=a.tk?-1:1;let hu,hw,hz=a.hiz*.62;const d=Math.hypot(a.u-b.u,a.w-b.v);if(a.vurus>0)a.vurus-=dt;
      if(this.gol>0){if(a.tk==this.golT&&!a.kl){hu=b.u*.8+(a.no%4-1.5)*1.7;hw=Math.sign(a.w||1)*9+(a.no%3)*1.6;hz=a.hiz;a.sevin=1}else{hu=a.ev[0];hw=a.ev[1];hz=1.6}}
      else{a.sevin=0;const kay=b.u*.62,hc=this.sonT==a.tk?1:-1;hu=a.ev[0]*.62+kay+yn*(hc>0?(a.no>8?19:a.no>4?13:9):-5);hw=a.ev[1]*.85+b.v*.28;if(a.kl){hu=a.ev[0];hw=kis(b.v*.16,-3.2,3.2)}hu=kis(hu,-LH+(a.kl?.8:3),LH-(a.kl?.8:3));
        if(b.s===a){/* top bende */const kl=[yn*LH,kis(-a.w*.1,-2.5,2.5)],m=Math.hypot(kl[0]-a.u,a.w);hu=kl[0];hw=a.w*.6;hz=a.hiz*.78;let ra=null,rd=9;for(const o of this.l)if(o.tk!=a.tk){const q=Math.hypot(o.u-a.u-yn*1.2,o.w-a.w);if(q<rd){rd=q;ra=o}}if(ra&&rd<4)hw+=(a.w>ra.w?1:-1)*9;
          if((a.kr-=dt)<0){a.kr=.35+R()*.5;if(m<25&&R()<.6||m<13){this.vur(a,yn*(LH+1),(R()<.5?-1:1)*(1+R()*3.6),17+R()*7,1.5+R()*3.4)}else if(rd<5||R()<.33||a.kl){let en=null,ep=-1e9;for(const o of this.l)if(o!==a&&o.tk==a.tk&&!o.kl){const q=Math.hypot(o.u-a.u,o.w-a.w);if(q<5||q>34)continue;let bos=9;for(const e of this.l)if(e.tk!=a.tk)bos=Math.min(bos,Math.hypot(e.u-o.u,e.w-o.w));const p=(o.u-a.u)*yn*.75+bos*1.3-Math.abs(q-15)*.2+R()*5;if(p>ep){ep=p;en=o}}if(en){const q=Math.hypot(en.u-a.u,en.w-a.w);this.vur(a,en.u+yn*2,en.w,a.kl?19:8+q*.62,q>20||a.kl?4.6:q>13&&R()<.4?3:.3)}}}}
        else if(yk[a.tk]===a&&(!b.s||b.s.tk!=a.tk)){const k=b.s?.25:kis(d/12,0,.9);hu=b.u+b.a*k;hw=b.v+b.b*k;hz=a.hiz}
        else if(!a.kl){/* markaj payı */const s=.8*Math.sin(this.dk*3+a.no*2);hu+=s*3;hw+=s*2}
        if(this.dur>0){if(yk[a.tk]===a&&a.tk!=this.kim){hu=b.u+(a.tk?1:-1)*9*(Math.abs(b.u)<40?1:-1)*(a.tk==0?1:1);hw=b.v*.8;hz=3}}
        // topu alma
        if(!b.s&&b.y<(a.kl?2.3:1.1)&&d<(a.kl?1.5:.95)&&!(b.ser>0&&b.kim===a)&&!(this.dur>0&&a.tk!=this.kim)&&!(this.dur>.3)){const h=Math.hypot(b.a,b.b);if(a.kl&&h>12&&R()<.5){/* kurtaramadı */b.ser=.3;b.kim=a}else{b.s=a;a.kr=a.kl?1.2:.25+R()*.4;this.sonT=a.tk}}
        else if(b.s&&b.s.tk!=a.tk&&d<1.15&&!b.s.kl&&R()<dt*.9){b.s=a;a.kr=.5;a.vurus=.25;this.sonT=a.tk}}
      this.yuru(a,hu,hw,hz,dt)}
    {const h=this.hakem;this.yuru(h,b.u*.85-5,b.v*.6+6,4.6,dt)}
    const q=C.p(b.u,b.v),y=this.D.arazi(q[0],q[2]);this.tp.position.set(q[0],y+.06+b.y,q[2]);const h=b.s?b.s.v:Math.hypot(b.a,b.b),ya=b.s?b.s.ya:Math.atan2(b.a,b.b);this.don=(this.don||0)+h*dt/.13;this.tp.rotation.set(this.don,Math.atan2(C.ux*Math.sin(ya)+C.vx*Math.cos(ya),C.uz*Math.sin(ya)+C.vz*Math.cos(ya)),0,'YXZ')}
  yuru(a,hu,hw,hz,dt){const du=hu-a.u,dw=hw-a.w,d=Math.hypot(du,dw),h=d<.35?0:Math.min(hz,d*1.6);a.v+=(h-a.v)*Math.min(1,dt*3.2);if(a.v<.08)a.v=0;const b=this.top,ist=d>.5?Math.atan2(du,dw):Math.atan2(b.u-a.u,b.v-a.w);a.ya??=ist;a.ya+=aciFark(ist,a.ya)*Math.min(1,dt*(6));a.u+=Math.sin(a.ya)*a.v*dt;a.w+=Math.cos(a.ya)*a.v*dt;for(const o of this.l)if(o!==a){const x=a.u-o.u,z=a.w-o.w,m=Math.hypot(x,z);if(m<.7&&m>.01){a.u+=x/m*(.7-m)*.5;a.w+=z/m*(.7-m)*.5}}
    a.f+=a.v*dt*(a.v>3?2.7:4.35);const C=this.C,q=C.p(a.u,a.w),s=Math.sin(a.ya),c=Math.cos(a.ya);a.x=q[0];a.z=q[2];a.y=this.D.arazi(q[0],q[2])+.1;a.yon=Math.atan2(C.ux*s+C.vx*c,C.uz*s+C.vz*c)}
  get liste(){return this.yakin?[...this.l,this.hakem]:[]}
}
// kaynak kıvılcımları
export class Kivilcim{constructor(D,sahne){this.l=D.kivilcim||[];const n=this.n=40,g=new THREE.BufferGeometry();this.p=new Float32Array(n*3);this.h=Array.from({length:n},()=>[0,0,0,0]);g.setAttribute('position',new THREE.BufferAttribute(this.p,3));this.m=new THREE.Points(g,new THREE.PointsMaterial({color:'#ffd27a',size:.045,toneMapped:false,transparent:true}));this.m.frustumCulled=false;this.i=new THREE.PointLight('#bfe0ff',0,9,1.6);this.m.visible=false;sahne.add(this.m,this.i);this.i.visible=false}
  guncelle(dt,O,t){let e=null,d=55;for(const q of this.l){const m=Math.hypot(q[0]-O.x,q[2]-O.z);if(m<d){d=m;e=q}}this.m.visible=!!e;this.i.intensity=0;this.i.visible=!!e;if(!e)return;const ya=Math.sin(t*.9)+Math.sin(t*2.3)*.5>-.3;this.i.position.set(e[0],e[1]+.25,e[2]);this.i.intensity=ya?5+Math.random()*16:0;for(let k=0;k<this.n;k++){const h=this.h[k],i=k*3;h[3]-=dt;if(h[3]<0&&ya){h[3]=.2+Math.random()*.5;h[0]=(Math.random()-.5)*3;h[1]=1+Math.random()*2.4;h[2]=(Math.random()-.5)*3;this.p[i]=e[0];this.p[i+1]=e[1];this.p[i+2]=e[2]}else if(h[3]<0)this.p[i+1]=-999;h[1]-=9*dt;this.p[i]+=h[0]*dt;this.p[i+1]+=h[1]*dt;this.p[i+2]+=h[2]*dt}this.m.geometry.attributes.position.needsUpdate=true}}
// Yakup'un cübbesinin eteği: gövdeye bağlı kumaş, adımla birlikte açılır
export class Cubbe{constructor(sahne,insan){this.insan=insan;const N=this.N=48,H=this.H=14,ix=[],uv=[];for(let j=0;j<=H;j++)for(let i=0;i<=N;i++)uv.push(i/N,1-j/H);for(let j=0;j<H;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i;ix.push(a,a+N+1,a+1,a+1,a+N+1,a+N+2)}const g=this.g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array((N+1)*(H+1)*3),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);
    this.cv=tuval(1024,512,()=>{});const t=this.dk=doku(this.cv,{tekrar:false});this.boya('#191e2d','#1b46a8','#d3d7da');
    this.m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:t,side:THREE.DoubleSide,roughness:.78}));this.m.frustumCulled=false;this.m.castShadow=this.m.receiveShadow=true;sahne.add(this.m)}
  boya(ku,pa,si){const c=this.cv.getContext('2d');c.fillStyle=ku;c.fillRect(0,0,1024,512);for(let i=0;i<60;i++){c.fillStyle=i%2?'rgba(0,0,0,.25)':'rgba(120,130,160,.05)';c.fillRect(i*17.5,0,8,512)}for(const s of[0,1]){const X=x=>s?1024-x:x;c.fillStyle=pa;c.fillRect(s?1024-64:0,0,64,512);c.fillStyle=si;c.fillRect(s?1024-71:64,0,7,512);c.strokeStyle=si;c.lineWidth=3;c.beginPath();for(let y=0;y<=512;y+=4)c.lineTo(X(32+Math.sin(y*.05)*9),y);c.stroke();for(let y=16;y<512;y+=31){c.beginPath();c.ellipse(X(32+(y/31&1?15:-15)),y,8,4,(y/31&1?1:-1)*.6,0,7);c.fill()}}this.dk.needsUpdate=true}
  // duruş hâlindeki kesim: bel çevresi gövdenin kendi ağından ölçülür, kemik ağırlıkları bir kez hesaplanır
  kes(){const{N,H}=this,g=this.insan.v.yokup.lod[0].geometry.attributes,P=g.position,K=g.ki,W=g.kw,M=g.mal,sm=(a,b,x)=>{x=kis((x-a)/(b-a),0,1);return x*x*(3-2*x)};
    const olc=y=>{const r=new Float32Array(N+1).fill(0),b=.17;for(let i=0;i<P.count;i++){if(M.getX(i)!=1&&M.getX(i)!=2||Math.abs(P.getY(i)-y)>.035)continue;let kol=0;for(let k=0;k<4;k++){const q=K.getComponent(i,k);if(q>=5&&q<=10)kol+=W.getComponent(i,k)}if(kol>.2)continue;const a=(Math.atan2(P.getX(i),P.getZ(i))+2*PI)%(2*PI),h=Math.hypot(P.getX(i),P.getZ(i));for(let j=0;j<=N;j++)if(Math.abs(aciFark(j/N*2*PI,a))<b)r[j]=Math.max(r[j],h)}return j=>{let t=0,n=0;for(let k=-2;k<=2;k++){const v=r[(j+k+N)%N];if(v){t+=v;n++}}return n?t/n:.19}};
    const B=olc(1.11),C=olc(1.0),D_=olc(.90);this.v=[];for(let j=0;j<=H;j++){const e=j/H,y=1.13-e*.90;for(let i=0;i<=N;i++){const bos=.15+.20*e*e,a=bos+(2*PI-2*bos)*i/N,q=a/(2*PI)*N,l=Math.round(q)%N,s=Math.sin(a),c=Math.cos(a),k=Math.sin(a*12)*.5+.5,bel=B(l)*(1-sm(1.11,1.0,y))+Math.max(C(l),D_(l))*sm(1.11,1.0,y)+.010,alt=Math.hypot(.315*s,.265*c),r=bel+(Math.max(alt,bel)-bel)*Math.pow(kis((1.0-y)/.77,0,1),.85)+k*.022*e;const x=s*r,z=c*r,om=sm(.99,1.10,y),bc=sm(1.0,c>0?.66:.72,y),dz=sm(.56,.38,y)*.82,sol=.5+.5*Math.tanh(x/.075);this.v.push([x,y,z,om,bc,dz,sol,c])}}}
  guncelle(b,gor,t){this.m.visible=gor;if(!gor)return;if(!this.v)this.kes();const d=this.insan.md,p=this.g.attributes.position.array,fx=Math.sin(b.yon),fz=Math.cos(b.yon),ox=b.x,oy=b.y,oz=b.z,q=[0,0,0],L=[0,0,0],R=[0,0,0];let k=0;
    const ek=(o,kem,x,y,z,w)=>{let m=kem*12;for(let r=0;r<3;r++,m+=4)o[r]+=w*(d[m]*x+d[m+1]*y+d[m+2]*z+d[m+3]-(r==0?ox:r==1?oy:oz))};
    for(const[x,y,z,om,bc,dz,sol,c]of this.v){q.fill(0);L.fill(0);R.fill(0);if(om)ek(q,1,x,y,z,om);if(om<1)ek(q,0,x,y,z,1-om);if(bc){ek(L,11,x,y,z,1-dz);ek(R,14,x,y,z,1-dz);if(dz){ek(L,12,x,y,z,dz);ek(R,15,x,y,z,dz)}
        // kumaş önde öne giden, arkada geride kalan bacağa yaslanır
        const f=(L[0]-R[0])*fx+(L[2]-R[2])*fz,on=f*c>0?1:0,w=sol+(on-sol)*.55*(1-Math.abs(2*sol-1));for(let r=0;r<3;r++)q[r]=q[r]*(1-bc)+(L[r]*w+R[r]*(1-w))*bc}
      const e=bc*Math.min(1,b.v*.2);p[k++]=q[0]-fx*.03*e*(c<0?1:0)+.008*bc*Math.sin(t*2.1+x*9);p[k++]=q[1];p[k++]=q[2]-fz*.03*e*(c<0?1:0)}
    this.g.attributes.position.needsUpdate=true;this.g.computeVertexNormals();this.m.position.set(ox,oy,oz)}}
