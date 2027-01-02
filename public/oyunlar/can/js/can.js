// Şehre saklı 20 altın çan: bulanı para kazandırır; yerleri haritadaki gerçek yerlerin yanındadır
import{isim}from'./adlar.js';
import * as THREE from 'three';
import {enYakin} from './is.js?v=807386aa';
const YER=['Şehir Meydanı','Menderes Parkı','Çarşı Cami','Kaynanalar Parkı','İda Parkı','Çan Otogar','Dr. İbrahim Bodur Stadyumu','Çan Kaymakamlığı','Çan Lisesi','Çan Fen Lisesi','Akşemseddin Cami','Yeni Cami','Fatih Cami','Çan Belediyesi Termal Park','Garip Analar Piknik Alanı','Çan Meslek Yüksekokulu','Cumhuriyet İlkokulu','Sadullah Kozlıu Parkı','Erenler camii','Çan Belediyesi İsmet İnönü Parkı','Çan Merkez Anadolu Lisesi','Etili','Harmanlar Spor Aktivite Alanı','Çan Anaokulu'];
export const ODUL=100,BUYUK=3000;
export class Canlar{
  constructor(D,sahne,o){Object.assign(this,o);this.D=D;const b=this.depo.al('can',[]);this.b=new Set(Array.isArray(b)?b.filter(q=>typeof q=='string'):[]);this.l=[];
    for(const ad of YER){if(this.l.length>=20)break;const q=D.yerler.find(q=>q[0]==isim(ad));if(!q)continue;const e=this.bosluk(q[1],q[2],ad.length);if(e)this.l.push({ad,x:e[0],z:e[1],y:D.yer(e[0],e[1])})}
    for(const ad of this.b)if(!this.l.some(q=>q.ad==ad))this.b.delete(ad);
    const p=[[.02,.62],[.07,.61],[.13,.57],[.17,.48],[.19,.34],[.23,.18],[.31,.06],[.36,0],[.33,0],[.27,.07],[.2,.2],[.15,.45],[.02,.53]].map(q=>new THREE.Vector2(...q)),m=new THREE.MeshStandardMaterial({color:'#f2b632',metalness:.85,roughness:.22,emissive:'#7a4a00',emissiveIntensity:.5,side:THREE.DoubleSide});
    this.m=new THREE.InstancedMesh(new THREE.LatheGeometry(p,28),m,20);this.t=new THREE.InstancedMesh(new THREE.SphereGeometry(.075,12,8),m,20);this.k=new THREE.InstancedMesh(new THREE.TorusGeometry(.07,.022,8,18),m,20);this.h=new THREE.InstancedMesh(new THREE.RingGeometry(.55,.72,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ffc845',transparent:true,opacity:.6,depthWrite:false}),20);
    for(const q of[this.m,this.t,this.k,this.h]){q.frustumCulled=false;q.count=0;sahne.add(q)}this.m.castShadow=true;this.o=new THREE.Object3D()}
  // yere basılan, duvarsız ve yoldan uzak en yakın nokta
  bosluk(X,Z,n){const D=this.D,P=this.arac.duran.filter(a=>Math.hypot(a.x-X,a.z-Z)<85),araba=(x,z,r)=>P.some(a=>{const s=Math.sin(a.yon),c=Math.cos(a.yon),i=(x-a.x)*s+(z-a.z)*c,n=(x-a.x)*c-(z-a.z)*s;return Math.abs(i)<a.T.l/2+r&&Math.abs(n)<a.T.w/2+r}),f=(x,z)=>!D.it(x,z,1.5)&&!araba(x,z,1.8)&&!D.yakinBina(x,z).some(b=>D.icinde(b,x,z))&&D.suYuk(x,z)==null&&Math.abs(D.yer(x+1,z)-D.yer(x-1,z))<.5&&Math.abs(D.yer(x,z+1)-D.yer(x,z-1))<.5;
    for(let r=6;r<70;r+=2)for(let k=0;k<14;k++){const w=k*Math.PI/7+n,x=X+Math.cos(w)*r,z=Z+Math.sin(w)*r,y=D.yol(x,z);if(y&&y.d<2.2)continue;if(!f(x,z))continue;
      // yoldan yürünerek varılabiliyor mu: en yakın yola düz çizgide engel olmasın
      const e=enYakin(D,x,z);if(!e)continue;const q=D.yolda(e.y,e.s),L=Math.hypot(q[0]-x,q[1]-z);if(L>45)continue;let ok=1;for(let t=0;t<L&&ok;t+=.7){const a=x+(q[0]-x)*t/L,b=z+(q[1]-z)*t/L;if(D.it(a,b,.4)||araba(a,b,.5)||D.yakinBina(a,b).some(c=>D.icinde(c,a,b)))ok=0}if(ok)return[x,z]}return null}
  guncelle(dt,O,t,arac){let n=0;const o=this.o;for(const c of this.l){if(this.b.has(c.ad))continue;const d=Math.hypot(c.x-O.x,c.z-O.z);if(d<(arac?2.6:1.5)){this.al(c);continue}if(d>220)continue;
      const y=c.y+.75+Math.sin(t*2+c.x)*.09,w=t*1.3+c.z,s=Math.sin(t*3.1+c.x)*.16;o.rotation.set(s,w,0);o.position.set(c.x,y,c.z);o.scale.setScalar(1.25);o.updateMatrix();this.m.setMatrixAt(n,o.matrix);o.translateY(-.02);o.translateZ(-s*.35);o.updateMatrix();this.t.setMatrixAt(n,o.matrix);o.position.set(c.x,y,c.z);o.translateY(.84);o.updateMatrix();this.k.setMatrixAt(n,o.matrix);o.position.set(c.x,c.y+.04,c.z);o.rotation.set(0,0,0);o.scale.setScalar(1+.12*Math.sin(t*3));o.updateMatrix();this.h.setMatrixAt(n++,o.matrix)}
    for(const q of[this.m,this.t,this.k,this.h]){q.count=n;q.instanceMatrix.needsUpdate=true}}
  al(c){this.b.add(c.ad);const n=this.b.size,N=this.l.length,p=ODUL+(n==N?BUYUK:0);this.isler.para+=p;this.depo.koy('can',[...this.b]);this.depo.koy('para',this.isler.para);for(const[i,f]of[1047,1319,1568,2093].entries())this.ses.bip(f,f*.997,.9,.07,'sine',i*.11);this.ipucu(n==N?`Bütün çanları buldun! +${p.toLocaleString('tr')} ₺. Çan’ın sahibi artık Yakup.`:`Altın çan ${n}/${N}: ${c.ad}. +${p} ₺`,6)}
  get kalan(){return this.l.filter(c=>!this.b.has(c.ad))}
  yazi(){return`Altın çan ${this.b.size}/${this.l.length}`}
}
