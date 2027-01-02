// Sokak yarışı: hazır parkurlar, üç rakip, kontrol noktaları, derece ve ödül
import * as THREE from 'three';
import {kis,aciFark} from './temel.js?v=807386aa';
import {rota} from './is.js?v=807386aa';
const lira=v=>v.toLocaleString('tr')+' ₺',sn=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
// yerler, giriş parası, ilk üçün ödülü, rakiplerin araçları
export const PARKUR=[
 {ad:'Çarşı sprinti',y:['Çan Lisesi','Çan Otogar'],g:0,o:[600,250,100],r:['hatch','sedan','hatch'],h:0},
 {ad:'Okul yolu',y:['Çan Lisesi','Çan Meslek Yüksekokulu'],g:200,o:[1500,600,200],r:['hatch','sedan','spor'],h:1.5},
 {ad:'Ocaktan otogara',y:['ocak','Çan Otogar'],g:500,o:[3500,1400,500],r:['spor','hatch','spor'],h:3}];
const AD=['Selim','Burcu','Kadir'],RENK=['#0f3f8f','#c2410c','#0b6b4a'],ADIM=4;
export class Yaris{
  constructor(D,sahne,o){Object.assign(this,o);this.D=D;this.l=[];(this.arac.ekler||(this.arac.ekler=[])).push(this.l);this.d='';this.hat=[];
    const k=this.depo.al('yaris',null);this.en=PARKUR.map((_,i)=>Array.isArray(k)&&Number.isFinite(k[i])&&k[i]>5&&k[i]<3600?k[i]:0);
    const m=this.isler.h.material.clone();m.fragmentShader=m.fragmentShader.replace('vec3(1.,.62,.12)','vec3(.2,1.,.45)');this.m=new THREE.Mesh(this.isler.h.geometry,m);this.m.visible=false;this.m.renderOrder=7;sahne.add(this.m)}
  get acik(){return this.d=='say'||this.d=='kos'}
  get kilit(){return this.d=='say'}
  // parkuru dört metrede bir noktaya böler; her noktada virajın izin verdiği hız
  yol(i){if(this.hat[i])return this.hat[i];const l=[],Y=PARKUR[i].y.map(a=>this.nokta(a));if(Y.some(q=>!q))return null;for(let k=1;k<Y.length;k++){const r=rota(this.D,Y[k-1].x,Y[k-1].z,Y[k].x,Y[k].z);if(!r)return null;l.push(...r.l)}
    const P=[];let t=0;for(let k=1;k<l.length;k++){const[a,b]=[l[k-1],l[k]],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<1e-3)continue;for(;t<L;t+=ADIM)P.push({x:a[0]+(b[0]-a[0])*t/L,z:a[1]+(b[1]-a[1])*t/L});t-=L}
    const n=P.length,y=k=>{const a=P[kis(k-1,0,n-2)],b=P[kis(k,1,n-1)];return Math.atan2(b.x-a.x,b.z-a.z)};
    P.forEach((p,k)=>{const a=P[Math.max(0,k-1)],b=P[Math.min(n-1,k+1)];p.yon=Math.atan2(b.x-a.x,b.z-a.z);const c=Math.abs(aciFark(y(k+2),y(k-1)));p.v=kis(Math.sqrt(8.5*12/Math.max(c,.02)),6,40);p.gen=this.D.yol(p.x,p.z)?.y.gen||5});
    for(let k=n-2;k>=0;k--)P[k].v=Math.min(P[k].v,Math.sqrt(P[k+1].v**2+2*6.5*ADIM));
    return this.hat[i]=P}
  sec(i){this.birak();const P=this.yol(i);if(!P){this.ipucu('Bu parkur şu an kapalı.');return}this.i=i;this.P=P;this.d='git';this.t=0;this.rt=0;this.h={x:P[2].x,z:P[2].z,ad:'Yarış başlangıcı',is:1};this.hedef(this.h);this.ipucu(`${PARKUR[i].ad}: arabayla başlangıca git ve dur`,5)}
  birak(){if(this.b)this.b.yarista=0;for(const a of this.l.splice(0))this.devriye(a);if(this.h&&this.hedefi()===this.h)this.hedef(null);this.h=this.r=null;this.m.visible=false;if(this.n0){this.arac.n=this.n0;this.n0=0}this.d=''}
  bitti(t,s=6){this.birak();this.ipucu(t,s)}
  // parkur üstünde p'ye en yakın sıra; geriye az, ileriye çok bakılır
  izle(x,z,k,ge=3,il=14){let e=1e9,q=k;for(let i=Math.max(0,k-ge);i<Math.min(this.P.length,k+il);i++){const d=Math.hypot(this.P[i].x-x,this.P[i].z-z);if(d<e){e=d;q=i}}return[q,e]}
  yan(p,o){const m=Math.max(0,p.gen/2-1.1);o=kis(o,-m,m);return[p.x-Math.cos(p.yon)*o,p.z+Math.sin(p.yon)*o]}
  koy(a,k,o){const p=this.P[k],[x,z]=this.yan(p,o);Object.assign(a,{x,z,yon:p.yon,v:0,yan:0,dir:0,ix:0,iz:0,sersem:0,suda:0,burun:0,y:this.D.yer(x,z)});this.arac.otur(a)}
  diz(b){const K=PARKUR[this.i],P=this.P,A=this.arac;if(this.isler.para<K.g){this.bitti(`Giriş ${lira(K.g)}, o kadar paran yok. Biraz çalış da gel.`);return}
    this.isler.para-=K.g;this.depo.koy('para',this.isler.para);const ic=a=>P.slice(0,14).some(p=>Math.hypot(p.x-a.x,p.z-a.z)<7);A.trafik=A.trafik.filter(a=>!ic(a));this.n0=A.n;A.n=Math.round(A.n*.45);A.trafik.length=Math.min(A.trafik.length,A.n);
    this.koy(b,1,1.5);this.b=b;b.yarista=1;this.don(b.yon);K.r.forEach((t,k)=>{const a=A.yap(t,0,0,0);a.renk=RENK[k];a.rakip=AD[k];this.koy(a,[1,3,3][k],[-1.5,1.5,-1.5][k]);Object.assign(a,{k:[1,3,3][k],o:[-1.2,1.2,0][k],us:[.84,.97,.91][k],bit:0,sk:null,taki:0,geri:0});this.l.push(a)});
    const n=P.length,ar=Math.max(3,Math.round(n*ADIM/230));this.kn=Array.from({length:ar},(_,i)=>Math.round((n-2)*(i+1)/ar));this.ki=0;this.k=1;this.t=0;this.say=3.2;this.son=4;this.biten=0;this.dis=0;this.in=0;this.d='say';this.sonra=0;this.hedefK()}
  hedefK(){const p=this.P[this.kn[this.ki]];this.h={x:p.x,z:p.z,ad:this.ki==this.kn.length-1?'Bitiş':'Kontrol noktası',is:1};this.hedef(this.h)}
  sira(){let n=1;for(const a of this.l)if(a.bit||a.k>this.k)n++;return n}
  sur(a,dt){const P=this.P,n=P.length,son=n-2;[a.k]=this.izle(a.x,a.z,a.k);if(!a.bit&&a.k>=son-1){a.bit=++this.biten;if(a.bit==1&&this.ki<this.kn.length)this.ipucu(a.rakip+' bitişe vardı!',3)}
    const il=Math.min(n-1,a.k+2+Math.round(a.v*.5/ADIM)),fx=Math.sin(a.yon),fz=Math.cos(a.yon),fark=(a.k-this.k)*ADIM;
    // öndeki aracın boş tarafından geçer
    let o=a.o,hd=99;for(const b of this.arac.hepsi){if(b===a)continue;const X=b.x-a.x,Z=b.z-a.z,i=X*fx+Z*fz,s=-X*fz+Z*fx,w=(a.T.w+b.T.w)/2+.35;if(i<0||i>9+a.v*1.25||Math.abs(s)>w+.4)continue;const q=P[kis(a.k+Math.round(i/ADIM),0,n-1)],bo=-(b.x-q.x)*Math.cos(q.yon)+(b.z-q.z)*Math.sin(q.yon),m=Math.max(0,q.gen/2-1),sa=bo+w+.3,so=bo-w-.3;const c=sa<=m+.6&&(so<-m-.6||Math.abs(sa-o)<Math.abs(so-o))?sa:so>=-m-.6?so:null;if(c==null)hd=Math.min(hd,Math.max(Math.abs(b.v)*(Math.cos(b.yon-a.yon)>0?1:0),(i-5)*.9));else o=c;if(i<5.5&&Math.abs(s)<w-.5)hd=Math.min(hd,Math.max(3,Math.abs(b.v)))}
    a.og=(a.og??a.o)+kis(o-(a.og??a.o),-dt*4.5,dt*4.5);const[hx,hz]=this.yan(P[il],a.og),er=aciFark(Math.atan2(hx-a.x,hz-a.z),a.yon),E=Math.abs(er);
    // arayı açan rakip biraz yavaşlar, geride kalan biraz hızlanır
    const tav=(this.kolay()?13.6:17.5)+PARKUR[this.i].h,lk=1-kis(fark/260,-.16,.2);hd=Math.min(hd,P[Math.min(n-1,a.k+1)].v*(.8+.2*a.us),tav*a.us*lk)*(1-.6*kis((E-.15)/1,0,1));if(a.bit)hd=0;
    const g={gaz:0,don:kis(-er*1.9,-1,1),el:false,gev:0};if(a.geri>0){a.geri-=dt;g.gaz=-1;g.don=-g.don}else{const f=hd-a.v;g.gaz=f>0?kis(f*.6,.05,1):0;if(f<-.6)g.gev=Math.min(13,-f*2.6)}
    if(hd>2){if(!a.sk||Math.hypot(a.x-a.sk[0],a.z-a.sk[1])>2)a.sk=[a.x,a.z,0];else if((a.sk[2]+=dt)>1.3){a.sk[2]=0;if(++a.taki%2)a.geri=.8;else{const k=Math.min(son-2,a.k+1);if(!this.arac.hepsi.some(b=>b!==a&&Math.hypot(b.x-P[k].x,b.z-P[k].z)<4))this.koy(a,k,0)}}}
    this.arac.sur(a,g,dt,h=>{const d=Math.hypot(a.x-this.b.x,a.z-this.b.z);if(h>4&&d<50)this.ses.carp(h*.4)});if(a.ix||a.iz){a.x+=a.ix*dt;a.z+=a.iz*dt;const k=Math.exp(-dt*3);a.ix*=k;a.iz*=k;if(Math.hypot(a.ix,a.iz)<.1)a.ix=a.iz=0}
    for(const b of this.insan.l){const X=b.x-a.x,Z=b.z-a.z,i=X*fx+Z*fz,s=-X*fz+Z*fx;if(!(b.kac>0)&&!(b.dus>0)&&!b.sabit&&i>0&&i<a.v+5&&Math.abs(s)<2){b.kac=1.3;b.yon=Math.atan2(-fz*(s>=0?1:-1),fx*(s>=0?1:-1))}}}
  guncelle(dt,z,binek){if(!this.d)return;const O=this.oyuncu(),H=this.h;if(this.isler.i||this.gorevde()){this.bitti('Yarış iptal: başka bir işe başladın.');return}
    if(H){this.m.visible=true;const s=this.d=='git'?4.5:5.5;this.m.position.set(H.x,this.D.yer(H.x,H.z)-.2,H.z);this.m.scale.set(s,30,s);this.m.material.uniforms.z.value=z}
    if(this.d=='git'){const d=Math.hypot(O.x-H.x,O.z-H.z);if(this.hedefi()!==H){this.birak();return}if((this.rt-=dt)<=0){this.rt=1.6;this.r=d<12?null:rota(this.D,O.x,O.z,H.x,H.z)?.l}
      if(d<9){if(!binek||binek.T.iki||['traktor','kamyon','otobus'].includes(binek.tur)){if(!this.uy){this.uy=1;this.ipucu('Yarışa arabayla girilir',3)}}else if(Math.abs(binek.v)<1.2)this.diz(binek);else if(!this.uy){this.uy=1;this.ipucu('Başlamak için dur',2.5)}}else this.uy=0;return}
    if(this.hedefi()!==H)this.hedef(H);
    if(this.d=='say'){if(binek!==this.b){this.bitti('Arabadan indin, yarış iptal.');return}this.say-=dt;const k=Math.ceil(this.say);if(k<this.son){this.son=k;if(k>0){this.ses.bip(440,440,.16,.1,'triangle');this.ipucu(String(k),1.1)}else{this.ses.bip(880,880,.45,.11,'triangle');this.ipucu('Bas gaza!',1.6);this.d='kos'}}return}
    this.t+=dt;for(const a of this.l)this.sur(a,dt);
    const[k,d]=this.izle(O.x,O.z,this.k,20,26),K=this.kn,p=this.P[K[this.ki]];if(k<=K[this.ki])this.k=k;this.r=this.P.slice(this.k,this.P.length).filter((_,i)=>i%3==0).map(q=>[q.x,q.z]);
    if(Math.hypot(O.x-p.x,O.z-p.z)<11&&binek===this.b){this.k=K[this.ki];if(++this.ki>=K.length){this.varis();return}this.ses.bip(660,990,.14,.07);this.hedefK()}
    if(binek!==this.b){if((this.in+=dt)>15){this.bitti('Arabanı bıraktın, yarıştan çekildin.');return}}else this.in=0;
    if(d>45){if(!this.dis)this.ipucu('Parkurdan çıktın, mavi çizgiye dön',3);if((this.dis+=dt)>25||d>260){this.bitti('Parkurdan uzaklaştın, yarış bitti.');return}}else this.dis=0;
    if(this.biten==this.l.length&&(this.sonra+=dt)>45)this.bitti('Rakipler çoktan bitirdi. Bir dahaki sefere!')}
  varis(){const y=1+this.biten,K=PARKUR[this.i],o=K.o[y-1]||0,t=this.t,e=this.en[this.i],rek=!e||t<e;if(rek){this.en[this.i]=Math.round(t*10)/10;this.depo.koy('yaris',this.en)}if(o){this.isler.para+=o;this.depo.koy('para',this.isler.para)}
    if(y==1){for(const[i,f]of[523,659,784,1047].entries())this.ses.bip(f,f,.28,.09,'triangle',i*.13);this.ses.tezahurat?.(4)}else this.ses.bip(523,659,.3,.08,'triangle');
    this.sonuc={y,t,o};this.bitti(`${y==1?'Birinci oldun!':y+'. bitirdin.'} Süre ${sn(t)}${rek&&e?', yeni rekorun':''}.${o?' +'+lira(o):' Ödül yok, yine dene.'}`,7)}
  yazi(){return this.d=='git'?'Yarış başlangıcına git':this.d=='say'?'Hazır ol':`${this.sira()}/${this.l.length+1}   ${sn(this.t)}   Nokta ${this.ki+1}/${this.kn.length}`}
  ciz(kutu,sec){kutu.replaceChildren(...PARKUR.map((K,i)=>{const b=document.createElement('button'),s=document.createElement('span'),t=document.createElement('small'),P=this.yol(i);b.type='button';s.textContent=K.ad;t.textContent=`${P?(P.length*ADIM/1000).toFixed(1).replace('.',',')+' km. ':''}${K.g?'Giriş '+lira(K.g):'Giriş bedava'}, birinciye ${lira(K.o[0])}${this.en[i]?'. Rekorun '+sn(this.en[i]):''}`;b.append(s,t);b.disabled=!P;b.onclick=()=>sec(i);return b}))}
}
