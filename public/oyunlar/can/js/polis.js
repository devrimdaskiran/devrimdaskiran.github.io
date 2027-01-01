// Aranma ve polis: yayaya çarpma, sert kaza ve kırmızı ışık; polis aracı yol ağından kovalar, yakalarsa ceza keser
import * as THREE from 'three';
import {kis,aciFark} from './temel.js?v=1fe4ac05';
import {enYakin,rota} from './is.js?v=1fe4ac05';
const lira=v=>v.toLocaleString('tr')+' ₺';
export class Polis{
  constructor(D,sahne,o){Object.assign(this,o);this.D=D;this.l=[];(this.arac.ekler||(this.arac.ekler=[])).push(this.l);this.puan=0;this.yak=0;this.kac=0;this.sn=0;this.ceza=0;
    const g=new THREE.BoxGeometry(.46,.13,.24);this.isik=Array.from({length:8},(_,i)=>{const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:'#000',toneMapped:false}));m.visible=false;m.userData.r=i&1;sahne.add(m);return m});this.pl=new THREE.PointLight('#3b6bff',0,22,1.4);sahne.add(this.pl)}
  get yildiz(){return this.puan<1?0:Math.min(3,Math.floor(this.puan))}
  kes(n){const k=Math.min(n,this.isler.para);this.isler.para-=k;this.depo.koy('para',this.isler.para);return k}
  // kırmızı ışık: para cezası; kovalama sırasında sayılmaz
  kirmizi(){if(!this.acik()){this.ipucu('Kırmızı ışıkta geçtin!',3);return}if(this.yildiz)return;const k=this.kes(40);this.ses.bip(740,520,.18,.07,'triangle');this.ipucu('Kırmızı ışıkta geçtin! '+(k?'Ceza: '+lira(k):'Bu seferlik uyarı'),3.5);}
  suc(p,t){if(!this.acik())return;const e=this.yildiz;this.puan=Math.min(3.9,this.puan+p);this.kac=0;if(this.yildiz>e){this.ipucu((t?t+' ':'')+(e?'Peşindeki polis arttı, kaç!':'Polis peşinde! Uzaklaşıp izini kaybettir ya da dur, cezanı öde.'),5);this.bek=e?1:2.2}}
  carpma(h){if(this.yildiz){if(h>15)this.suc(.25);return}if(h>9)this.suc(h>17?.8:.4,'Ortalığı dağıttın.')}
  bitir(birak=1){for(const a of this.l.splice(0))if(birak)this.devriye(a);this.puan=0;this.yak=this.kac=this.gor=this.bosa=this.kov=0}
  // kovalama bitince araç normal trafiğe karışır
  devriye(a){const e=enYakin(this.D,a.x,a.z);if(!e||!this.arac.yollar.includes(e.y))return;const q=this.D.yolda(e.y,e.s);if(Math.hypot(q[0]-a.x,q[1]-a.z)>9)return;const yn=e.y.tek||(Math.sin(a.yon)*q[2]+Math.cos(a.yon)*q[3]<0?-1:1);Object.assign(a,{ai:1,yol:e.y,yn,s:yn>0?e.s:e.y.boy-e.s,hu:1,v:Math.max(0,Math.min(a.v,8)),yan:0,ix:0,iz:0,sersem:0,son:null,sap:0,bek:0,gec:0,cik:0});this.arac.trafik.push(a)}
  cagir(O,cam){const A=this.arac,D=this.D;let en=null,ed=170;for(const a of A.trafik)if(a.tur=='polis'){const d=Math.hypot(a.x-O.x,a.z-O.z);if(d<ed){ed=d;en=a}}
    if(en){A.trafik.splice(A.trafik.indexOf(en),1)}else {const Y=A.yollar.filter(y=>{const d=Math.hypot(y.p[0]-O.x,y.p[1]-O.z);return d<250&&y.boy>12});for(let k=0;k<50&&!en&&Y.length;k++){const y=Y[Math.random()*Y.length|0],s=Math.random()*y.boy,[x,z,dx,dz]=D.yolda(y,s),m=Math.hypot(x-O.x,z-O.z);if(m<(this.gor?150:65)||m>210||m<120&&(x-O.x)*cam[0]+(z-O.z)*cam[1]>0||A.hepsi.some(b=>Math.hypot(b.x-x,b.z-z)<7)||D.it(x,z,1.1))continue;const r=rota(D,x,z,O.x,O.z,1);if(!r||r.u>520)continue;const i=r.l[Math.min(1,r.l.length-1)],f=(i[0]-x)*dx+(i[1]-z)*dz<0?-1:1;en=A.yap('polis',x,z,Math.atan2(dx*f,dz*f));en.v=9;A.otur(en)}}
    if(!en)return false;Object.assign(en,{ai:0,sersem:0,ix:0,iz:0,rt:Math.random()*.3,rl:null,sk:null,geri:0});this.l.push(en);return true}
  // duvara ya da köşeye takılan araç en yakın yola, gideceği yöne konur
  yola(a){const D=this.D,O=this.insan.ben,r=rota(D,a.x,a.z,O.x,O.z,1),l=r?.l;if(!l||l.length<2)return;
    // yolun ortasında, önce en yakındaki, doluysa biraz ilerideki boş yer
    let k=1,t=0;for(let u=0;u<30;u+=3){let L;for(;;){L=Math.hypot(l[k][0]-l[k-1][0],l[k][1]-l[k-1][1]);if(t<=L&&L>.01||k>=l.length-1)break;t-=L;k++}if(t>L)return;const dx=(l[k][0]-l[k-1][0])/(L||1),dz=(l[k][1]-l[k-1][1])/(L||1),x=l[k-1][0]+dx*t,z=l[k-1][1]+dz*t;t+=3;
      if(Math.hypot(x-O.x,z-O.z)<7)return;if(D.it(x+dx*1.2,z+dz*1.2,.85)||D.it(x-dx*1.2,z-dz*1.2,.85)||this.arac.hepsi.some(b=>b!==a&&Math.hypot(b.x-x,b.z-z)<3.8))continue;
      Object.assign(a,{x,z,yon:Math.atan2(dx,dz),v:2,yan:0,dir:0,ix:0,iz:0,y:D.yer(x,z),rt:0});this.arac.otur(a);return}}
  sur(a,O,hizO,dt){const D=this.D,d=Math.hypot(O.x-a.x,O.z-a.z);if((a.rt-=dt)<=0){a.rt=d<60?.55:1.1;const r=rota(D,a.x,a.z,O.x,O.z,1);a.rl=r&&r.l;a.ri=1}
    let hx=O.x,hz=O.z,son=d<24||!a.rl;if(!son){const on=7+a.v*.55;while(a.ri<a.rl.length-1&&Math.hypot(a.rl[a.ri][0]-a.x,a.rl[a.ri][1]-a.z)<on)a.ri++;[hx,hz]=a.rl[a.ri];
      // uzun düz parçada hedef, yolun üstünde biraz ileridir; yoksa virajı keser
      const[px,pz]=a.rl[a.ri-1],L=Math.hypot(hx-px,hz-pz)||1,t=kis(((a.x-px)*(hx-px)+(a.z-pz)*(hz-pz))/L+on,0,L);hx=px+(hx-px)/L*t;hz=pz+(hz-pz)/L*t}
    let vr=99;if(!son){let u=Math.hypot(hx-a.x,hz-a.z),[ax,az]=[hx,hz];for(let i=a.ri;i<a.rl.length&&u<a.v*a.v/14+14;i++){const[bx,bz]=a.rl[i],L=Math.hypot(bx-ax,bz-az);if(L<1)continue;const c=Math.abs(aciFark(Math.atan2(bx-ax,bz-az),a.yon));vr=Math.min(vr,Math.sqrt((c>1?5.5:c>.5?9:30)**2+2*6*u));u+=L;ax=bx;az=bz}}
    const er=aciFark(Math.atan2(hx-a.x,hz-a.z),a.yon),E=Math.abs(er),dur=son?Math.max(0,d-6.2):99,hd=Math.min(vr,14.3+this.yildiz*1.7,Math.sqrt(dur*9)+(son?hizO:0))*(1-.66*kis((E-.1)/1.1,0,1)),g={gaz:0,don:kis(-er*1.8,-1,1),el:false,gev:0};
    if(a.geri>0){a.geri-=dt;g.gaz=-1;g.don=-g.don}else{const f=hd-a.v;g.gaz=f>0?kis(f*.5,.05,1):0;if(f<-.8)g.gev=Math.min(12,-f*2.4);if(hd<.5&&a.v<1)g.gev=5}
    // takıldıysa önce geri gelir, olmazsa görünmeyen bir yerden yola konur
    if(hd>2){if(!a.sk||Math.hypot(a.x-a.sk[0],a.z-a.sk[1])>1.5)a.sk=[a.x,a.z,0,a.sk?.[3]||0];else if((a.sk[2]+=dt)>1.4){a.sk[2]=0;if(++a.sk[3]>7)a.sil=1;else if(a.sk[3]%2)a.geri=.9;else this.yola(a)}}else if(a.sk){a.sk[2]=0;a.sk[3]=0}
    this.arac.sur(a,g,dt,h=>{if(h>4&&d<60)this.ses.carp(h*.5)});if(a.ix||a.iz){a.x+=a.ix*dt;a.z+=a.iz*dt;const k=Math.exp(-dt*3);a.ix*=k;a.iz*=k;if(Math.hypot(a.ix,a.iz)<.1)a.ix=a.iz=0}
    for(const b of this.insan.l){const X=b.x-a.x,Z=b.z-a.z,fx=Math.sin(a.yon),fz=Math.cos(a.yon),i=X*fx+Z*fz,s=-X*fz+Z*fx;if(!(b.kac>0)&&!(b.dus>0)&&!b.sabit&&i>0&&i<a.v+5&&Math.abs(s)<2){b.kac=1.3;b.yon=Math.atan2(-fz*(s>=0?1:-1),fx*(s>=0?1:-1))}}
    return d}
  guncelle(dt,O,binek,cam,z){if(!this.acik()){if(this.puan||this.l.length)this.bitir();this.ciz(z,O);return}
    if(binek?.carpti){this.suc(.9*binek.carpti,'Yayaya çarptın!');binek.carpti=0}
    const Y=this.yildiz;if(!Y){if(this.puan>0)this.puan=Math.max(0,this.puan-dt*.012);this.ciz(z,O);return}
    if((this.bek-=dt)<=0&&this.l.length<Y&&!(this.kac>0)){this.bek=this.cagir(O,cam)?2.5:1}
    let en=1e9;const h=Math.abs((binek||this.insan.ben).v);for(const a of this.l){const d=this.sur(a,O,h,dt);en=Math.min(en,d<27&&a.sk?.[3]>1?Math.min(d,9):d)}
    for(const a of this.l.filter(a=>a.sil||Math.hypot(a.x-O.x,a.z-O.z)>330)){if(a.sil&&Math.hypot(a.x-O.x,a.z-O.z)<45){a.sil=0;a.sk=null;continue}this.l.splice(this.l.indexOf(a),1);this.bek=Math.max(this.bek,this.gor?9:2)}
    // yakalanma: polis yanındayken iki saniye durmak
    if(en<9.5&&h<2.4){this.yak+=dt;if(this.yak>2){const k=this.kes(Y*150);this.ceza+=k;this.ceza_=(this.ceza_||0)+1;this.bitir();this.ses.bip(392,262,.5,.1,'triangle');this.ipucu(k?`Yakalandın. ${lira(k)} ceza ödedin, polis seni bıraktı.`:'Yakalandın. Cebinde para yok, uyarıp bıraktılar.',6);return}}else this.yak=Math.max(0,this.yak-dt*2);
    // izini kaybettirme: uzakta ya da yaya olarak gözden ırak kalmak
    if(en<75)this.gor=1;else if(this.l.length&&!this.gor)this.bosa=(this.bosa||0)+dt;if(this.l.length&&(this.gor||this.bosa>25)&&(en>Math.max(34,82-(this.kov=(this.kov||0)+dt)*.6)||!binek&&en>16)){this.kac+=dt;if(this.kac>(binek?7:14)){this.bitir();this.ses.bip(520,1040,.3,.09);this.ipucu('İzini kaybettirdin, polis peşini bıraktı',5)}}else this.kac=Math.max(0,this.kac-dt*.35);
    // uzayan kovalamada polis birer birer vazgeçer
    if(this.kov>55){this.kov=34;this.puan=Math.floor(this.puan)-.01;if(this.yildiz<1){this.bitir();this.ipucu('Polis vazgeçti, kurtuldun',5)}else{for(const a of this.l.splice(this.yildiz))this.devriye(a);this.ipucu('Polislerden biri vazgeçti',3)}this.ciz(z,O);return}
    if((this.sn-=dt)<=0&&this.l.length){this.sn=.52;this.ton^=1;const v=.075/(1+Math.max(0,en-8)*.03);if(v>.006)this.ses.bip(this.ton?930:690,this.ton?960:670,.5,v,'triangle')}
    this.ciz(z,O)}
  ciz(t,O){let i=0,en=null,d=60;if(this.yildiz)for(const a of this.l){const m=Math.hypot(a.x-O.x,a.z-O.z);if(m<d){d=m;en=a}const s=Math.sin(a.yon),c=Math.cos(a.yon),y=a.y+1.50;for(const w of[-1,1]){const q=this.isik[i++];if(!q)break;q.visible=true;q.position.set(a.x+c*w*.27-s*.25,y,a.z-s*w*.27-c*.25);q.rotation.y=a.yon;const on=Math.sin(t*17+(w>0?Math.PI:0))>0;q.material.color.set(w>0?(on?'#ff2a1c':'#4a0a08'):on?'#2f6bff':'#0a1a4a')}}for(;i<this.isik.length;i++)this.isik[i].visible=false;
    this.pl.intensity=en?38:0;if(en){this.pl.position.set(en.x,en.y+2.1,en.z);this.pl.color.set(Math.sin(t*17)>0?'#3b6bff':'#ff3a2a')}}
  yazi(){const y=this.yildiz;return y?'★'.repeat(y)+'☆'.repeat(3-y)+(this.yak>.3?'  Yakalanıyorsun!':this.kac>1?'  İzini kaybediyorlar':'  Polis peşinde'):''}
}
