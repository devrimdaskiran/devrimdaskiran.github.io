// Sokaktakilerle konuşma: yaklaşınca düğme çıkar, karşılıklı iki üç cümle konuşma balonunda yazar
import * as THREE from 'three';
import {aciFark} from './temel.js?v=20d59b30';
const S={
 selam:['Selamün aleyküm.','Merhaba, kolay gelsin.','Nasılsın, iyi misin?','Hayırlı günler.'],
 selamG:['İyi akşamlar.','Selamün aleyküm, hayırlı geceler.','Kolay gelsin, geç kalmışsın.'],
 dede:['Aleyküm selam evlat. Bu yollar eskiden hep tarlaydı.','Gel otur bir çay iç. Acelen mi var?','Bizim zamanımızda ocağa yürüyerek giderdik.','Sağ ol evladım. Dizler tutmuyor ama geziyoruz işte.','Trafik lambasında bekle evladım, polis ceza yazıyor.'],
 teyze:['Maşallah, ne efendi çocuk. Annen sağ mı?','Pazara indim, domates yine pahalı.','Yavrum üşütürsün, üstüne bir şey al.','Bizim torun da yüksekokulda okuyor.'],
 genc:['Abi sen Yakup Power değil misin? Bir selfie alalım!','Sınav haftası, kafam kazan gibi.','Yurdun yemeği bugün güzeldi valla.','Akşam lisenin önünde yarış var diyorlar. Görev menüsünden yazılıyormuşsun.','Maç var bugün, stada geliyor musun?'],
 is:['Vardiyadan çıktım, ayakta uyuyorum.','Fabrikada işler yoğun, şükür.','Kurye arıyor esnaf, İş düğmesine bas da para kazan.','Motoru sanayiye bıraktım, akşama hazır dediler.','Çarşıda park yeri bulana aşk olsun.'],
 kadin:['Merhaba. İda Parkı’na yürüyorum, hava alayım dedim.','Çarşıda indirim varmış, oraya gidiyorum.','Otobüsü kaçırdım yine, yürüyorum artık.','İyiyim, sağ ol. Sen nasılsın?'],
 gece:['Bu saatte sokakta ne işin var?','Eve geç kaldım, sonra konuşuruz.','Gece Çan başka güzel, değil mi?'],
 yagmur:['Şemsiyeyi evde unuttum, ıslandık.','Yağmur bastırdı, çabuk bir saçak altına geç.'],
 polis:['Polis seni arıyor, ben bir şey görmedim!','Aman benden uzak dur, başımı belaya sokma.'],
 cubbe:['Cübbeyle geziyorsun, mezun mu oldun? Tebrikler!','Oo, mezunumuz gelmiş. Hayırlı olsun.'],
 usta:['Elim yağlı, tokalaşamam. Hoş geldin.','Şu aracı bitireyim, seninkine de bakarız.'],
 oturan:['Otur, bir çay söyleyelim.','Burada oturuyoruz işte, gelen geçene bakıyoruz.','Çay burada güzel, tavsiye ederim.'],
 kapa:['Hadi görüşürüz.','Sağ ol, kolay gelsin.','Eyvallah, dikkat et kendine.','Allah’a emanet.'],
 son:['Görüşürüz.','Sen de. Hadi eyvallah.','Selam söyle evdekilere.']};
const TIP={dede:'dede',teyze:'teyze',manto:'kadin',kadin:'kadin',genc:'genc',kizt:'genc'};
export class Konus{
  constructor(D,o){Object.assign(this,o);this.D=D;this.a=null;this.l=[];this.v=new THREE.Vector3();this.soy=new WeakMap();this.ipu=40}
  sec(a){let k=this.soy.get(a);if(!k||k.n>40)this.soy.set(a,k={n:0});return k}
  al(L){const t=S[L];let i=Math.random()*t.length|0;if(t[i]===this.sonS)i=(i+1)%t.length;return this.sonS=t[i]}
  // konuşulabilecek en yakın kişi: önünde ve yanında duran
  bul(b){if(this.a||b.hava||b.yuz||b.v>4.5)return null;let e=2.3,q=null;for(const a of this.insan.l.concat(this.insan.ol||[])){if(a.kac>0||a.dus>0||Math.abs(a.y-b.y)>1.3||a.sabit&&a.dur>1e8)continue;const dx=a.x-b.x,dz=a.z-b.z,d=Math.hypot(dx,dz)+(1-Math.cos(aciFark(Math.atan2(dx,dz),b.yon)))*.35;if(d<e){e=d;q=a}}return q}
  basla(a){const O=this.durum(),k=this.sec(a),T=a.otur?'oturan':a.sabit&&a.is>=4?'usta':TIP[a.tip]||'is',r=Math.random();this.a=a;this.i=-1;this.t=0;
    let c,ek=null;if(O.aranan)c=this.al('polis');else if(!k.n&&!O.hedef&&O.kalan.length&&this.ipu<=0&&r<.45)[c,ek]=this.ipucuVer(a,O);else if(O.yagmur&&r<.4&&!a.otur)c=this.al('yagmur');else if(r<.2)c=this.al('cubbe');else if(O.gece&&r<.35)c=this.al('gece');else if(a.tip=='teyze'&&!k.n&&r<.3&&O.enerji<60){c='Dur, börek yaptım. Al bir dilim de güç gelsin.';ek=()=>{this.doyur(60);this.ipucu('Börek yedin, bir dakika daha hızlı koşarsın',4)}}else c=this.al(T);
    k.n++;this.ek=ek;this.l=[[1,this.al(O.gece?'selamG':'selam')],[0,c],[1,this.al('kapa')],[0,this.al('son')]];if(O.aranan)this.l.length=2;this.ileri()}
  // en yakın altın çanın aşağı yukarı yerini söyler, haritaya işaret koyar
  ipucuVer(a,O){const c=O.kalan.slice().sort((p,q)=>Math.hypot(p.x-a.x,p.z-a.z)-Math.hypot(q.x-a.x,q.z-a.z))[0];let en=null,e=160;for(const y of this.D.yerler){const d=Math.hypot(y[1]-c.x,y[2]-c.z);if(d<e){e=d;en=y[0]}}const so=en||this.D.yol(c.x,c.z)?.y.ad;this.ipu=90;
    return[so?`Geçen gün ${so} tarafında altın gibi bir şey parlıyordu.`:'Şu ileride altın gibi bir şey parlıyordu geçen gün.',()=>{const A=Math.random()*6.28;this.hedef({x:c.x+Math.cos(A)*14,z:c.z+Math.sin(A)*14,ad:'Altın çan söylentisi'});this.ipucu('Haritana işaretlendi: altın çan söylentisi',4)}]}
  ileri(){if(!this.a)return;this.i++;if(this.i==2&&this.ek){this.ek();this.ek=null}const q=this.l[this.i];if(!q){this.bitir();return}this.t=1.1+q[1].length*.052;this.balon.textContent=q[1];this.balon.classList.toggle('ben',!!q[0]);this.balon.hidden=false;
    const f=q[0]?118:{dede:105,teyze:205,manto:200,kadin:215,kizt:235,genc:150}[this.a.tip]||125;for(let k=0,n=Math.min(6,2+q[1].length/14|0);k<n;k++)this.ses.bip(f*(1+Math.random()*.25),f*(.9+Math.random()*.2),.075,.022,'triangle',k*.115)}
  bitir(){const a=this.a;this.a=null;this.balon.hidden=true;if(a&&!a.sabit&&!a.otur){a.dur=Math.min(a.dur||0,.6);a.is=0}}
  guncelle(dt,b,binek){if(this.ipu>0)this.ipu-=dt;const a=this.a;if(!a)return;const dx=b.x-a.x,dz=b.z-a.z;if(binek||Math.hypot(dx,dz)>4.5||a.kac>0||a.dus>0){this.bitir();return}
    if(!a.otur&&!a.sabit){a.dur=Math.max(a.dur||0,1);a.is=this.l[this.i]?.[0]?0:1;a.yon+=aciFark(Math.atan2(dx,dz),a.yon)*Math.min(1,dt*6)}if(b.v<.3)b.yon+=aciFark(Math.atan2(-dx,-dz),b.yon)*Math.min(1,dt*6);if((this.t-=dt)<=0)this.ileri()}
  // balonu konuşanın başının üstüne taşır
  ciz(cam,b){if(!this.a||this.balon.hidden)return;const k=this.l[this.i]?.[0]?b:this.a,v=this.v.set(k.x,k.y+(k.otur?1.45:1.98*(k.boy||1)),k.z).project(cam),W=innerWidth,H=innerHeight;if(v.z>1){this.balon.style.opacity=0;return}const g=this.balon.offsetWidth/2+8;this.balon.style.opacity=1;this.balon.style.transform=`translate(${Math.round(Math.max(g,Math.min(W-g,(v.x+1)/2*W)))}px,${Math.round(Math.max(this.balon.offsetHeight+54,Math.min(H-20,(1-v.y)/2*H)))}px) translate(-50%,-100%)`}
}
