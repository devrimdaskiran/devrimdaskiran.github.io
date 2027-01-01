// Çarşı: işten kazanılan oyun parasıyla araç, modifiye, ev, işletme, kıyafet ve yiyecek. Gerçek para yoktur.
import {enYakin} from './is.js?v=c9475ca2';
const lira=v=>v.toLocaleString('tr')+' ₺';
export const ARAC={motor:['Motosiklet','Kuryelikte yaya gitmekten çok daha hızlı',600],sedan:['Eski sedan','Taksiye çıkılacak en ucuz araba',900],traktor:['Traktör','Yavaş ama tarlada rakipsiz',1000],hatch:['Hatchback','Çevik, çarşıda rahat',1400],dolmus:['Dolmuş','Kalabalık taksi işi için',2200],spor:['Spor araba','Yetiş görevlerinin kralı',6000]};
const BOYA=['#f2f2ef','#15171a','#a5281e','#1f4fa0','#e0a21a','#1f6b45','#6d3a86','#c9632a'],MOD={m:['Motor gücü',[400,900,1800],'Daha hızlı kalkar, son hızı artar'],t:['Lastik ve fren',[350,800],'Virajda tutunur, çabuk durur'],n:['Nitro',[1500],'']};
export const KIYAFET={lacivert:['Lacivert cübbe',0,'#191e2d','#1b46a8','#d3d7da'],bordo:['Bordo cübbe',300,'#3a1018','#8e1f2f','#e2d3b0'],yesil:['Yeşil cübbe',300,'#11271d','#1f7a4a','#dfe5da'],siyah:['Siyah cübbe',300,'#101012','#3a3c42','#c9ccd0'],mor:['Mor cübbe',400,'#1f1430','#6a35a8','#ddd3ea'],altin:['Altın işlemeli cübbe',1200,'#17130c','#7a1420','#e6b53c']};
const EV={karsi:['Karşıyaka’da ev','Yurdun yakınında, sakin',3500,[372,372]],carsi:['Çarşıda daire','Her yere yürüme mesafesi',5000,[-240,8]],ida:['İda Parkı manzaralı daire','Çan’ın en güzel manzarası',9000,null]};
const ISL={cay:['Çay ocağı ortaklığı',2500,10],bufe:['Büfe ortaklığı',4500,20],lastik:['Sanayide lastikçi dükkânı',8000,40]};
const YEM={cay:['Çay',10,45],simit:['Simit',20,120],doner:['Döner',70,420]};
// kayıt bozuk ya da elle değiştirilmişse yalnız bilinen değerler alınır
function temiz(k){const o=q=>q&&typeof q=='object'&&!Array.isArray(q)?q:{},l=(q,T)=>Array.isArray(q)?[...new Set(q)].filter(i=>Object.hasOwn(T,i)):[],s=(v,n)=>Math.max(0,Math.min(n,v|0));k=o(k);const a={};for(const i in o(k.arac))if(Object.hasOwn(ARAC,i)){const q=o(k.arac[i]);a[i]={m:s(q.m,3),t:s(q.t,2),n:s(q.n,1)};if(BOYA.includes(q.renk))a[i].renk=q.renk}const y=l(k.kiy,KIYAFET);if(!y.includes('lacivert'))y.unshift('lacivert');return{arac:a,ev:l(k.ev,EV),isl:l(k.isl,ISL),kiy:y,giy:y.includes(k.giy)?k.giy:'lacivert'}}
export class Carsi{
  constructor(D,o){Object.assign(this,o);this.D=D;this.m=temiz(this.depo.al('mal',{}));this.sek='arac';this.enerji=0;this.bir=0;this.nit=1;const p=D.yerler.find(q=>/^İda Parkı$/.test(q[0]))||D.yerler.find(q=>/İda Parkı/.test(q[0]));EV.ida[3]=p?[p[1],p[2]]:[60,40];this.giyin();
    const k=this.$('c-sek');k.onclick=e=>{const b=e.target.closest('button');if(b){this.sek=b.dataset.s;this.ciz()}};this.$('c-liste').onclick=e=>{const b=e.target.closest('button[data-i]');if(b&&!b.disabled)this.yap(...b.dataset.i.split(':'))}}
  get para(){return this.isler.para}
  kaydet(){this.depo.koy('mal',this.m);this.depo.koy('para',this.isler.para)}
  ode(n){if(this.para<n){this.soyle(`Paran yetmiyor, ${lira(n-this.para)} daha lazım. ${this.dokunmatik?'İş düğmesiyle':'G ile'} iş al.`);this.ses.bip(240,170,.2,.07,'triangle');return false}this.isler.para-=n;this.ses.bip(660,990,.14,.08);return true}
  soyle(t){this.$('c-durum').textContent=t}
  // satın alınan aracın modifiyeleri motoruna işlenir
  isle(a){const q=this.m.arac[a.tur];if(!q)return;a.T=Object.create(Object.getPrototypeOf(a.T)===Object.prototype?a.T:Object.getPrototypeOf(a.T));const T=Object.getPrototypeOf(a.T);a.T.hiz=T.hiz*(1+.10*(q.m||0));a.T.ivme=T.ivme*(1+.20*(q.m||0));a.T.tut=1+.22*(q.t||0);if(q.renk)a.renk=q.renk;a.nitro=!!q.n;a.sahip=1}
  getir(tur){const D=this.D,O=this.yer(),A=this.arac;let a=this.benim?.[tur];if(a&&a===O.binek){this.soyle('Zaten içindesin.');return}const e=enYakin(D,O.x,O.z);if(!e){this.soyle('Yakında yol yok.');return}
    let en=null;for(let k=0;k<24&&!en;k++){const s=e.s+(k%2?-1:1)*(4+(k>>1)*3);if(s<1||s>e.y.boy-1)continue;const q=D.yolda(e.y,s);for(const t of[1,-1]){const o=Math.max(0,e.y.gen/2-1.25)*t,x=q[0]-q[3]*o,z=q[1]+q[2]*o;if(Math.hypot(x-O.x,z-O.z)<2.6||D.it(x,z,1)||A.hepsi.some(b=>b!==a&&Math.hypot(b.x-x,b.z-z)<5))continue;en=[x,z,Math.atan2(q[2]*t,q[3]*t)];break}}
    // yol uzaktaysa (meydanın ortası gibi) yanındaki boşluğa
    if(!en||Math.hypot(en[0]-O.x,en[1]-O.z)>24)for(let k=0;k<48;k++){const r=4.5+(k>>4)*3.5,w=k*Math.PI/8,x=O.x+Math.sin(w)*r,z=O.z+Math.cos(w)*r;if([-1.6,0,1.6].some(t=>D.it(x+Math.sin(w)*t,z+Math.cos(w)*t,1.15)||D.yakinBina(x,z).some(b=>D.icinde(b,x+Math.sin(w)*t,z+Math.cos(w)*t)))||Math.abs(D.yer(x,z)-D.yer(O.x,O.z))>.7||D.suYuk(x,z)!=null||A.hepsi.some(b=>b!==a&&Math.hypot(b.x-x,b.z-z)<4.5))continue;en=[x,z,w];break}
    if(!en){this.soyle('Burada boş yer yok, biraz yürüyüp yine dene.');return}
    if(!a){a=A.yap(tur,en[0],en[1],en[2]);(this.benim||(this.benim={}))[tur]=a}Object.assign(a,{x:en[0],z:en[1],yon:en[2],y:D.yer(en[0],en[1]),v:0,yan:0,dir:0,ix:0,iz:0});this.isle(a);A.trafik=A.trafik.filter(b=>b!==a);if(!A.duran.includes(a))A.duran.push(a);A.otur(a);A.say=0;const u=Math.hypot(en[0]-O.x,en[1]-O.z)>15;if(u)this.hedef({x:en[0],z:en[1],ad:ARAC[tur][0]});this.kapat();this.ipucu(ARAC[tur][0]+(u?' yakınına bırakıldı, haritada işaretli':' yanında'),4)}
  giyin(){const k=KIYAFET[this.m.giy]||KIYAFET.lacivert;this.insan.cubRenk(k[2],k[3],k[4]);this.cubbe.boya(k[2],k[3],k[4])}
  yap(ne,i,x){const m=this.m;if(ne=='al'){if(this.ode(ARAC[i][2])){m.arac[i]={};this.kaydet();this.getir(i);return}}
    else if(ne=='getir'){this.getir(i);return}
    else if(ne=='boya'){const q=m.arac[i];if(q.renk!=x&&this.ode(150)){q.renk=x;this.soyle('Boyandı, güle güle kullan.')}}
    else if(ne=='mod'){const q=m.arac[i],n=q[x]||0,f=MOD[x][1][n];if(f&&this.ode(f)){q[x]=n+1;this.soyle(MOD[x][0]+' takıldı.')}}
    else if(ne=='ev'){if(this.ode(EV[i][2])){m.ev.push(i);this.soyle('Hayırlı olsun, ev senin.')}}
    else if(ne=='git'){const e=enYakin(this.D,...EV[i][3]),q=this.D.yolda(e.y,e.s),o=e.y.gen/2+1.1;this.kapat();this.isinla(q[0]-q[3]*o,q[1]+q[2]*o);this.ipucu('Evine geldin',3);return}
    else if(ne=='uyu'){this.sabah();this.enerji=Math.max(this.enerji,180);this.kapat();this.ipucu('Günaydın Yakup! Dinlendin, daha hızlı koşarsın',4);return}
    else if(ne=='isl'){if(this.ode(ISL[i][1])){m.isl.push(i);this.soyle('Ortak oldun. Kazancın sen oynarken her dakika gelir.')}}
    else if(ne=='kiy'){if(!m.kiy.includes(i)){if(!this.ode(KIYAFET[i][1]))return;m.kiy.push(i)}m.giy=i;this.giyin();this.soyle(KIYAFET[i][0]+' üstünde.')}
    else if(ne=='ye'){if(this.ode(YEM[i][1])){this.enerji=Math.min(900,this.enerji+YEM[i][2]);this.soyle(`Afiyet olsun. ${Math.ceil(this.enerji/60)} dakika daha hızlı koşarsın.`)}}
    for(const k in this.benim||{})this.isle(this.benim[k]);this.kaydet();this.ciz(1)}
  ac(){this.soyle('');this.ciz()}
  kapat(){this.$('carsi').close()}
  ciz(ayni){const $=this.$,m=this.m,p=this.para,L=[],kac=f=>p<f?' az':'',sat=(ad,ac,dug)=>L.push(`<li><div><b>${ad}</b><small>${ac}</small></div>${dug}</li>`),bt=(i,t,f)=>`<button type="button" class="tus${f==null?' ikinci':''}${f!=null?kac(f):''}" data-i="${i}">${t}</button>`;$('c-para').textContent=lira(p);
    for(const b of $('c-sek').children)b.setAttribute('aria-selected',b.dataset.s==this.sek);
    if(this.sek=='arac')for(const k in ARAC){const[a,t,f]=ARAC[k];sat(a,m.arac[k]?'Senin':t,m.arac[k]?bt('getir:'+k,'Yanıma getir'):bt('al:'+k,lira(f),f))}
    if(this.sek=='mod'){const l=Object.keys(m.arac);if(!l.length)sat('Önce bir araç al','Modifiye yalnız kendi aracına yapılır','');for(const k of l){const q=m.arac[k];L.push(`<li class="bas"><b>${ARAC[k][0]}</b></li>`);L.push(`<li><div><b>Boya</b><small>Her renk 150 ₺</small></div><div class="renkler">${BOYA.map(r=>`<button type="button" data-i="boya:${k}:${r}" style="background:${r}" aria-label="Boya ${r}"${q.renk==r?' aria-pressed="true"':''}></button>`).join('')}</div></li>`);for(const x in MOD){const[a,f,t]=MOD[x],n=q[x]||0;if(k=='traktor'&&x=='n')continue;sat(a+(f.length>1?` ${n}/${f.length}`:''),x=='n'?(this.dokunmatik?'Hızlan’a basınca patlar, sonra dolar':'Shift’e basınca patlar, sonra dolar'):t,n>=f.length?'<span class="tam">Takılı</span>':bt(`mod:${k}:${x}`,lira(f[n]),f[n]))}}}
    if(this.sek=='ev'){for(const k in EV){const[a,t,f]=EV[k];sat(a,m.ev.includes(k)?'Senin. Uyuyunca sabah olur ve dinlenirsin':t,m.ev.includes(k)?`<div class="iki">${bt('git:'+k,'Eve git')}${bt('uyu:'+k,'Uyu')}</div>`:bt('ev:'+k,lira(f),f))}L.push('<li class="bas"><b>Para getiren işler</b></li>');for(const k in ISL){const[a,f,g]=ISL[k];sat(a,`Oynarken dakikada ${g} ₺ kazandırır`,m.isl.includes(k)?'<span class="tam">Ortaksın</span>':bt('isl:'+k,lira(f),f))}}
    if(this.sek=='kiy')for(const k in KIYAFET){const[a,f,c,y,s]=KIYAFET[k],v=m.kiy.includes(k);L.push(`<li><i class="kumas" style="background:linear-gradient(90deg,${c} 40%,${s} 40% 46%,${y} 46%)"></i><div><b>${a}</b><small>${v?'Dolabında':'Yeni'}</small></div>${m.giy==k?'<span class="tam">Üstünde</span>':v?bt('kiy:'+k,'Giy'):bt('kiy:'+k,lira(f),f)}</li>`)}
    if(this.sek=='yem')for(const k in YEM){const[a,f,s]=YEM[k];sat(a,`${s<60?s+' saniye':s/60+' dakika'} daha hızlı koşarsın`,bt('ye:'+k,lira(f),f))}
    $('c-liste').innerHTML=L.join('');if(!ayni)$('c-liste').scrollTop=0}
  guncelle(dt,bas,a){if(this.enerji>0&&(this.enerji-=dt)<=0)this.ipucu('Enerjin bitti, Çarşı’dan bir şeyler ye',4);
    const g=this.m.isl.reduce((t,k)=>t+ISL[k][2],0);if(g&&(this.bir+=dt)>=60){this.bir-=60;this.isler.para+=g;this.kaydet()}
    // nitro: dolu depo üç saniye sürer, on iki saniyede dolar
    if(a?.nitro&&bas&&this.nit>0&&!this.nbek){this.nit-=dt/3;if(this.nit<=0)this.nbek=1;a.itki=1}else{if(a)a.itki=0;this.nit=Math.min(1,this.nit+dt/12);if(this.nit>.5)this.nbek=0}}
}
