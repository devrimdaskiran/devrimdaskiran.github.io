// Yakup'un hikâyesi: sırayla açılan on bölüm. Adım türleri: is, bin, git, kac, can
import * as THREE from 'three';
import {enYakin,rota} from './is.js?v=1fe4ac05';
const lira=v=>v.toLocaleString('tr')+' ₺';
export const BOLUM=[
 {ad:'Diploma tamam, iş lazım',soz:'Cübbe üstünde, diploma cebinde ama cüzdan boş. Çarşı esnafı kurye arıyor. Bir teslimat yap, adın duyulsun.',o:150,a:[{t:'is',n:1,y:'Bir iş bitir: yaya kurye, motorla kurye ya da taksi'}]},
 {ad:'Ödünç motor',soz:'Sanayideki usta motorunu bir günlüğüne veriyor. Karşılığında otogara bir parça yetiştireceksin.',o:250,a:[{t:'bin',tur:'motor',yer:'Çan Küçük Sanayi Sitesi',y:'Sanayideki motora bin'},{t:'git',tur:'motor',yer:'Çan Otogar',y:'Parçayı otogara götür',k:9}]},
 {ad:'Okula yetiş',soz:'Çan MYO’da tören var, kürsüde seni bekliyorlar. Bir araba bul ve geç kalma.',o:400,a:[{t:'git',arac:1,yer:'Çan Otogar',y:'Bir araba bul, otogara gel'},{t:'git',arac:1,yer:'Çan Meslek Yüksekokulu',y:'Arabayla okula yetiş',k:10.5}]},
 {ad:'Yurtta kalan çanta',soz:'Ev arkadaşın çantasını KYK yurdunda unutmuş. Al, İda Parkı’nda bekliyor.',o:300,a:[{t:'git',yer:'Çan KYK Öğrenci Yurdu',y:'KYK yurduna git'},{t:'git',yer:'İda Parkı',y:'Çantayı İda Parkı’na götür',k:6}]},
 {ad:'Maç günü',soz:'Çan takımı sahada. Tribünün yanına git, yarım dakika takımı destekle.',o:200,a:[{t:'git',yer:'Dr. İbrahim Bodur Stadyumu',y:'Stadyuma git'},{t:'git',yer:'Dr. İbrahim Bodur Stadyumu',bek:30,y:'Maçı izle',r:60}]},
 {ad:'Kömür sevkiyatı',soz:'Linyit ocağında şoför hasta. Kamyonu al, kömürü seramik fabrikasına indir. Ağırdır, acele etme.',o:800,a:[{t:'bin',tur:'kamyon',yer:'ocak',y:'Ocaktaki kömür kamyonuna bin'},{t:'git',tur:'kamyon',yer:'fabrika',y:'Kömürü fabrikaya götür'}]},
 {ad:'Yanlış anlaşılma',soz:'Polis seni başkasına benzetti. Anlatmaya vakit yok, bir araba bul ve izini kaybettir.',o:600,a:[{t:'kac',y:'Bir araca bin, sonra polisten kaç'}]},
 {ad:'Çan’ın çanları',soz:'Dedelerden kalma altın çanlar şehre saklanmış. Beş tanesini bul, gerisini sonra ararsın.',o:500,a:[{t:'can',n:5,y:'Altın çan bul'}]},
 {ad:'Çan turu',soz:'Kahvede iddiaya girdin: şehri bir turda dolaşacaksın. Arabayla beş durak, süre akıyor.',o:1500,a:[{t:'git',arac:1,yer:'Çan Kaymakamlığı',y:'Arabayla başlangıca gel: Kaymakamlık'},...['Çan Lisesi','Dr. İbrahim Bodur Stadyumu','Çan Otogar','Çan Belediyesi','Çan Kaymakamlığı'].map((yer,i)=>({t:'git',arac:1,yer,y:`Durak ${i+1}/5: ${yer}`,k:11}))]},
 {ad:'Çan’ın gururu',soz:'Duymayan kalmadı. Meydanda kalabalık toplandı, seni bekliyorlar.',o:5000,a:[{t:'git',yer:'meydan',y:'Meydana git'}],son:1}];
export class Hikaye{
  constructor(D,sahne,o){Object.assign(this,o);this.D=D;const k=this.depo.al('hik',0);this.b=Number.isInteger(k)?Math.max(0,Math.min(BOLUM.length,k)):0;this.e=-1;this.t=0;this.rt=0;this.r=null;this.h=null;const m=this.isler.h.material.clone();m.fragmentShader=m.fragmentShader.replace('vec3(1.,.62,.12)','vec3(.25,.6,1.)');this.m=new THREE.Mesh(this.isler.h.geometry,m);this.m.visible=false;this.m.renderOrder=7;sahne.add(this.m);this.bitenIs=0}
  nokta(ad){const D=this.D,q=ad=='ocak'?[-1335,-40]:ad=='fabrika'?[-820,278]:ad=='meydan'?D.meydan:(y=>y&&[y[1],y[2]])(D.yerler.find(y=>y[0]==ad));if(!q)return null;const e=enYakin(D,q[0],q[1]);if(!e)return null;const[x,z,dx,dz]=D.yolda(e.y,e.s);return{x,z,dx,dz,gen:e.y.gen,e}}
  get bolum(){return BOLUM[this.b]} get adim(){return this.e>=0?this.bolum?.a[this.e]:null}
  basla(){if(!this.bolum)return;this.e=-1;this.sonraki()}
  birak(){this.e=-1;this.h=null;this.r=null;this.m.visible=false;if(this.benimHedef)this.hedef(null);this.benimHedef=null}
  sonraki(){this.e++;const a=this.adim;this.h=this.r=null;this.rt=0;this.t=0;this.sure=0;this.say=0;this.bitenIs=0;this.m.visible=false;if(this.benimHedef){this.hedef(null);this.benimHedef=null}if(!a){this.bitir();return}
    if(a.yer){const n=this.nokta(a.yer);if(!n){this.sonraki();return}this.h={x:n.x,z:n.z,ad:'Görev',is:1};if(a.t=='bin'){let s=this.arac.duran.find(q=>q.tur==a.tur&&Math.hypot(q.x-n.x,q.z-n.z)<(a.tur=='kamyon'?400:40)&&!q.sahip);if(!s){const o=Math.max(0,n.gen/2-.8);s=this.arac.yap(a.tur,n.x-n.dz*o,n.z+n.dx*o,Math.atan2(n.dx,n.dz));this.arac.otur(s);this.arac.duran.push(s);this.arac.say=0}this.h={x:s.x,z:s.z,ad:'Görev',is:1}}
      if(a.k){const O=this.oyuncu(),r=rota(this.D,O.x,O.z,this.h.x,this.h.z),u=r?r.u:Math.hypot(O.x-this.h.x,O.z-this.h.z)*1.4;this.sure=Math.round(u/a.k+18)}}
    this.ipucu(a.y+(this.sure?`. ${this.sure} saniyen var`:''),5)}
  bitir(){const B=this.bolum;this.birak();this.b++;this.depo.koy('hik',this.b);this.isler.para+=B.o;this.depo.koy('para',this.isler.para);for(const[i,f]of[523,659,784,1047].entries())this.ses.bip(f,f,.28,.09,'triangle',i*.13);if(B.son){this.odul?.();this.ses.tezahurat?.(5)}this.ipucu(B.son?`Hikâye tamam! +${lira(B.o)} ve altın işlemeli cübbe senin.`:`Bölüm tamam: ${B.ad}. +${lira(B.o)}. Sıradaki: ${this.bolum.ad} (${this.dokunmatik?'Görev':'J'})`,8)}
  olmadi(t){this.birak();this.ses.bip(330,160,.5,.1,'triangle');this.ipucu(t+` Yeniden denemek için ${this.dokunmatik?'Görev':'J'}.`,6)}
  isBitti(){this.bitenIs++}
  guncelle(dt,z){const a=this.adim;if(!a)return;const O=this.oyuncu(),H=this.h,bos=!this.isler.i;let bitti=0;
    if(this.sure&&(this.t+=dt)>this.sure){this.olmadi('Süre bitti.');return}
    if(H){const d=Math.hypot(O.x-H.x,O.z-H.z),b=O.binek;this.m.visible=true;this.m.position.set(H.x,this.D.yer(H.x,H.z)-.2,H.z);this.m.scale.set(b?4:3,34,b?4:3);this.m.material.uniforms.z.value=z;
      if(bos){if(this.benimHedef!==H||!this.hedefVar()){this.hedef(H);this.benimHedef=H}if((this.rt-=dt)<=0){this.rt=1.6;this.r=d<12?null:rota(this.D,O.x,O.z,H.x,H.z)?.l}}else{this.r=null;this.benimHedef=null}
      if(a.t=='git'&&d<(a.r||10)){if(a.tur?b?.tur!=a.tur:a.arac&&(!b||b.tur=='traktor')){if(!this.uy){this.uy=1;this.ipucu(a.tur=='kamyon'?'Kamyonla gelmelisin':a.tur?'Motorla gelmelisin':'Arabayla gelmelisin',3)}}else if(a.bek){if((this.say+=dt)>=a.bek)bitti=1}else bitti=1}else this.uy=0}
    if(a.t=='bin'&&O.binek?.tur==a.tur)bitti=1;
    if(a.t=='is'&&this.bitenIs>=a.n)bitti=1;
    if(a.t=='can'&&this.canlar.b.size>=a.n)bitti=1;
    if(a.t=='kac'){if(!this.polis.acik()){bitti=1}else if(!this.say){if(O.binek){this.say=1;this.cz=this.polis.ceza_||0;this.polis.suc(2.1,'Polis seni başkasına benzetti.')}}else if(!this.polis.yildiz){if((this.polis.ceza_||0)>this.cz){this.olmadi('Yakalandın.');return}bitti=1}}
    if(bitti)this.sonraki()}
  yazi(){const a=this.adim;if(!a)return'';const k=this.sure?this.sure-this.t:0;return a.t=='can'?`Altın çan ${Math.min(a.n,this.canlar.b.size)}/${a.n}`:a.bek&&this.say>0?`Maçı izle ${Math.ceil(a.bek-this.say)}`:(k?`${Math.floor(k/60)}:${String(Math.floor(k%60)).padStart(2,'0')}  `:'')+(a.t=='is'?'Bir iş bitir':a.t=='kac'?this.say?'Polisten kaç':'Bir araca bin':a.y)}
  get az(){return this.sure>0&&this.sure-this.t<15}
  // pencere
  ciz($){const B=this.bolum;$('k-no').textContent=B?`Bölüm ${this.b+1}/${BOLUM.length}`:'Hikâye tamam';$('k-ad').textContent=B?B.ad:'Çan seni konuşuyor';$('k-soz').textContent=B?B.soz:'Bütün bölümleri bitirdin. İş alabilir, kalan altın çanları arayabilir, Çarşı’da para harcayabilirsin.';$('k-odul').textContent=B?'Ödül: '+lira(B.o)+(B.son?' ve altın işlemeli cübbe':''):'';$('k-adim').textContent=this.adim?'Şimdi: '+this.adim.y:'';$('k-basla').hidden=!B;$('k-basla').textContent=this.adim?'Baştan başla':'Başla';$('k-birak').hidden=!this.adim}
}
