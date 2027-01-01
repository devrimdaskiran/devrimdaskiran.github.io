// Ana döngü: girdi, kamera, oyuncu, arayüz
import * as THREE from 'three';
import {dokular,kis,ara,aciFark,rng} from './temel.js?v=d670ca54';
import {Isler,enYakin} from './is.js?v=d670ca54';
import {yukle,Dunya,araziKur,yolKur,agacKur,gokKur,fotoDokular} from './dunya.js?v=d670ca54';
import {IsikHarita,G} from './isik.js?v=d670ca54';
import {binaKur,esyaKur} from './bina.js?v=d670ca54';
import {ozelHazirla,ozelKur} from './ozel.js?v=d670ca54';
import {Mac,Kivilcim,Cubbe} from './sehir.js?v=d670ca54';
import {Araclar} from './arac.js?v=d670ca54';
import {Insanlar} from './insan.js?v=d670ca54';
import {Ses} from './ses.js?v=d670ca54';
import {Carsi} from './carsi.js?v=d670ca54';
import {Harita} from './harita.js?v=d670ca54';
import {Polis} from './polis.js?v=d670ca54';
import {Canlar} from './can.js?v=d670ca54';
import {Hava} from './hava.js?v=d670ca54';
import {Hikaye} from './hikaye.js?v=d670ca54';

const $=i=>document.getElementById(i),dokunmatik=matchMedia('(pointer:coarse)').matches&&!matchMedia('(pointer:fine)').matches;
const depo={al(k,v){try{return JSON.parse(localStorage.getItem('can3d.'+k))??v}catch{return v}},koy(k,v){try{localStorage.setItem('can3d.'+k,JSON.stringify(v))}catch{}}};
const SAATLER=['gercek','akar','7.2','12.5','18.4','22'],ayar={kalite:dokunmatik?0:1,surus:1,ses:.7,saat:'gercek',hassas:1,polis:1,hava:'degisken'};{const k=depo.al('ayar',{}),sy=(a,b)=>v=>Number.isFinite(v)&&v>=a&&v<=b,D={kalite:sy(0,1),surus:sy(0,1),ses:sy(0,1),hassas:sy(.1,5),polis:sy(0,1),saat:v=>SAATLER.includes(v),hava:v=>['degisken','acik','yagmur'].includes(v)};if(k&&typeof k=='object')for(const a in D)if(D[a](k[a]))ayar[a]=k[a]}
const bekle=()=>new Promise(r=>setTimeout(r,0)),durum=(t,k)=>{$('yuk-y').textContent=t;$('yuk-c').style.width=k*100+'%'};
let kare;try{kare=new THREE.WebGLRenderer({canvas:$('sahne'),antialias:true,powerPreference:'high-performance'})}catch(e){$('gir').textContent='Oyun açılamadı';$('yuk-y').textContent='Tarayıcında 3D görüntü (WebGL) kapalı. Tarayıcı ayarlarından donanım hızlandırmayı aç, sonra sayfayı yenile.';throw e}
kare.shadowMap.enabled=true;kare.shadowMap.type=THREE.PCFShadowMap;kare.toneMapping=THREE.ACESFilmicToneMapping;kare.toneMappingExposure=.80;
const sahne=new THREE.Scene(),cam=new THREE.PerspectiveCamera(62,1,.3,6000);
let D,T,F,gok,isikH,su,agac,bina,esya,arac,insan,harita,ses=new Ses();ses.duzey=ayar.ses;
let kip='menu',binek=null,hedef=null,bakis={y:0,p:.18},uzaklik=1,zaman=0,sonYon=0,hiz={y:0},mola=false,sarsinti=0,yakin=null;
const tus={},ks={x:0,y:0,gaz:0,fren:0,el:0,kos:0};

// telefonda yan ekran ve tam ekran
const dikMq=matchMedia('(orientation:portrait) and (max-width:700px)'),dikey=()=>dokunmatik&&dikMq.matches;document.body.classList.toggle('tel',dokunmatik);
async function tamEkran(){const e=document.documentElement,f=e.requestFullscreen||e.webkitRequestFullscreen;try{if(f&&!document.fullscreenElement)await f.call(e,{navigationUI:'hide'})}catch{}try{await screen.orientation.lock('landscape');return true}catch{return false}}
if(document.documentElement.requestFullscreen)$('b-tam').classList.add('var');$('b-tam').onclick=tamEkran;addEventListener('fullscreenchange',()=>document.body.classList.toggle('tamda',!!document.fullscreenElement));
$('cevir-t').onclick=async()=>{if(!await tamEkran()&&dikey())$('cevir-n').textContent='Dönmediyse telefonun otomatik döndürmesini aç ve telefonu yan tut.'};
// çözünürlük: kare hızı düşerse azalır; azaltmak işe yaramıyorsa (ör. pil tasarrufu 30 karede tutuyorsa) geri alınır
const ALT=()=>dokunmatik?1:.7,oran=()=>{const d=devicePixelRatio||1;return Math.max(Math.min(d,ALT()),Math.min(d,ayar.kalite?1.75:1.5)*olcek)};let olSon=null,olBek=0;
function olcekle(){const h=dokunmatik?27:40;if(olSon){if(fps<olSon.fps*1.1){olcek=olSon.o;olBek=12}olSon=null;kare.setPixelRatio(oran());return}if(olBek>0){olBek--;return}let o=olcek;if(fps<h&&oran()>ALT()+.01){olSon={fps,o:olcek};o=Math.max(.5,olcek*.84)}else if(fps>56)o=Math.min(1,olcek*1.08);if(Math.abs(o-olcek)>.005){olcek=o;kare.setPixelRatio(oran())}}
let olcek=1,olS=0;function boyut(){const w=innerWidth,h=innerHeight;kare.setPixelRatio(oran());kare.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();boya=1;for(const[c,q]of[[$('kharita'),180],[$('bh'),0]]){const r=devicePixelRatio||1;c.width=(q||w)*r;c.height=(q||h)*r}if($('harita').open)haritaCiz()}
function kaliteUygula(){gok.golge.castShadow=!!ayar.kalite;kare.shadowMap.enabled=!!ayar.kalite;sahne.traverse(o=>{if(o.material)o.material.needsUpdate=true});boyut()}

async function baslat(){
  try{await document.fonts?.load('700 20px "Barlow Condensed"')}catch{}
  durum('Çan’ın haritası geliyor',.03);const v=await yukle(k=>durum('Çan’ın haritası geliyor',.03+k*.3));await bekle();
  D=await new Dunya().kur(v);ozelHazirla(D);durum('Tepeler ve linyit ocağı kuruluyor',.38);await bekle();T=dokular();F=await fotoDokular(ayar.kalite?8:2);gok=gokKur(sahne,kare);araziKur(D,sahne,F);
  durum('Caddeler ve köprüler döşeniyor',.5);await bekle();su=yolKur(D,sahne,T,F);const isiklar=[];
  durum('Binalar ve dükkânlar kuruluyor',.62);await bekle();bina=binaKur(D,sahne,T,F,ayar.kalite,isiklar);durum('Okul, hastane ve stadyum kuruluyor',.72);await bekle();{const o=ozelKur(D,sahne,T,F,ayar.kalite,isiklar);bina.isikli.push(...o.isikli);bina.uz.push(...o.uz)}
  durum('Ağaçlar dikiliyor',.8);await bekle();esya=esyaKur(D,sahne,T,F,ayar.kalite,isiklar);agac=agacKur(D,sahne,ayar.kalite,F);isikH=new IsikHarita(kare,isiklar);
  durum('Araçlar ve insanlar geliyor',.9);await bekle();arac=new Araclar(D,sahne,ses,ayar.kalite,T);insan=new Insanlar(D,sahne,ses,ayar.kalite,v.insan);harita=new Harita(D);mac=new Mac(D,sahne,insan,ses);kiv=new Kivilcim(D,sahne);cubbe=new Cubbe(sahne,insan);
  durum('Hazır',1);kaliteUygula();menuKur();
  {const e=enYakin(D,D.meydan[0]+14,D.meydan[1]+10);let en=null,ed=1e9;for(let s=3;s<e.y.boy-3;s+=2)for(const w of[-1,1]){const q=D.yolda(e.y,s),o=e.y.gen/2-1.15,x=q[0]-q[3]*o*w,z=q[1]+q[2]*o*w,m=Math.hypot(x-D.meydan[0]-14,z-D.meydan[1]-10);if(m<ed&&!D.it(x,z,1.1)&&!arac.duran.some(a=>Math.hypot(a.x-x,a.z-z)<5.5)){ed=m;en=[x,z,Math.atan2(q[2]*w,q[3]*w)]}}if(en){const a=arac.yap('spor',...en);a.renk='#e2a400';arac.otur(a);arac.duran.push(a);arac.yokup=a}}
  const b=insan.ben;const kay=window.claude?.hot?.data?.oyun||null;isinla(D.meydan[0]+14,D.meydan[1]+10,Math.PI*1.2);
  if(kay){isinla(kay.x,kay.z,kay.yon);gir()}
  try{window.claude?.hot?.snapshot(()=>kip=='oyun'?{oyun:{x:insan.ben.x,z:insan.ben.z,yon:insan.ben.yon}}:{})}catch{}
  $('yuk').hidden=true;$('gir').disabled=false;$('gir').textContent='Çan’a gir';addEventListener('resize',boyut);son=performance.now();requestAnimationFrame(dongu);isler=new Isler(D,sahne,{ses,depo,ipucu,insan,dokunmatik,hedef:h=>hedef=h,oyuncu:()=>({x:(binek||insan.ben).x,z:(binek||insan.ben).z,v:Math.abs((binek||insan.ben).v),binek})});carsi=new Carsi(D,{$,isler,depo,ses,ipucu,insan,cubbe,arac,dokunmatik,hedef:h=>hedef=h,yer:()=>({x:(binek||insan.ben).x,z:(binek||insan.ben).z,binek}),isinla,sabah:()=>{ayar.saat='akar';akan=7;hy=4;depo.koy('ayar',ayar)}});polis=new Polis(D,sahne,{isler,depo,ses,ipucu,insan,arac,acik:()=>!!ayar.polis});canlar=new Canlar(D,sahne,{arac,isler,depo,ses,ipucu});hava=new Hava(D,sahne,ses,dokunmatik);hikaye=new Hikaye(D,sahne,{isler,depo,ses,ipucu,arac,polis,canlar,dokunmatik,hedef:h=>hedef=h,hedefVar:()=>!!hedef,oyuncu:()=>({x:(binek||insan.ben).x,z:(binek||insan.ben).z,binek}),odul:()=>{if(!carsi.m.kiy.includes('altin'))carsi.m.kiy.push('altin');carsi.m.giy='altin';carsi.giyin();carsi.kaydet()}});isler.bitti=()=>hikaye.isBitti();window.oyun={hikaye,polis,canlar,hava,carsi,isler,mac,D,sahne,cam,insan,arac,ayar,bakis,isinla,bin,in_:inis,gir,kare,isikH,harita,tus,get binek(){return binek},adim,gok};document.documentElement.dataset.hazir=1}

function isinla(x,z,yon){if(binek)inis(true);const c=D.it(x,z,.6);if(c){x=c[0];z=c[1]}const b=insan.ben;Object.assign(b,{x,z,y:D.yer(x,z),v:0,hava:false});hiz.y=0;if(yon!=null){b.yon=yon;bakis.y=yon;bakis.p=.16}kamYer=null;arac.trafik=arac.trafik.filter(a=>Math.hypot(a.x-x,a.z-z)>12)}
function gir(){if(dokunmatik)tamEkran();kip='oyun';ses.ac();$('menu').hidden=true;$('hud').hidden=false;document.body.classList.toggle('dok',dokunmatik);kamYer=null;if(!depo.al('gordu',0)){depo.koy('gordu',1);ipucu(dokunmatik?'Sol çubukla yürü, sağ tarafı sürükleyip etrafa bak. İş ile para kazan, Görev ile hikâyeye başla.':'WASD ile yürü, fareyle bak. F ile arabaya bin, G ile iş al, J ile hikâyeye başla. Kazandığını E ile Çarşı’da harca.',9)}}
let ipT;function ipucu(t,s=3){$('ipucu').textContent=t;$('ipucu').hidden=false;clearTimeout(ipT);ipT=setTimeout(()=>$('ipucu').hidden=true,s*1000)}
function bin(a){const i=arac.trafik.indexOf(a);if(i>=0)arac.trafik.splice(i,1);const j=arac.duran.indexOf(a);if(j>=0){arac.duran.splice(j,1);arac.park=(arac.park||[]).filter(q=>q!==a)}if(a.ai){const y=insan.yap();Object.assign(y,{x:a.x+Math.cos(a.yon)*(a.T.w/2+.8),z:a.z-Math.sin(a.yon)*(a.T.w/2+.8),y:a.y,yon:a.yon+Math.PI/2,kac:4,y_:a.yol,s:kis(a.s,0,a.yol.boy),yn:a.yn,yan:-1,kay:0});insan.l.push(y)}Object.assign(a,{ai:0,ix:0,iz:0,sersem:0,dir:0,yan:0});binek=a;ses.kapi();bakis.p=.16;if(dokunmatik)bakis.y=a.yon;ipucu(a.T.ad+(dokunmatik?ayar.surus?': çubuğu nereye itersen oraya gider':'':'  ·  WASD sür, Boşluk el freni, H korna, F in'),3.5)}
function inis(sessiz){const a=binek;if(!a)return;if(Math.abs(a.v)>6&&!sessiz){ipucu('Önce yavaşla');return}const b=insan.ben;let x=a.x+Math.cos(a.yon)*(a.T.w/2+.55),z=a.z-Math.sin(a.yon)*(a.T.w/2+.55);const c=D.it(x,z,.36);if(c){x=c[0];z=c[1]}Object.assign(b,{x,z,y:D.yer(x,z),yon:a.yon,v:0});a.v=a.yan=0;a.kay=false;a.fren=false;arac.duran.push(a);arac.say=0;binek=null;if(!sessiz)ses.kapi()}

// ---- oyuncu
function yuru(dt){const b=insan.ben;let x=(tus.KeyD||tus.ArrowRight?1:0)-(tus.KeyA||tus.ArrowLeft?1:0)+ks.x,y=(tus.KeyW||tus.ArrowUp?1:0)-(tus.KeyS||tus.ArrowDown?1:0)-ks.y;const m=Math.hypot(x,y),kos=tus.ShiftLeft||tus.ShiftRight||ks.kos||(dokunmatik&&m>.95),sy=D.suYuk(b.x,b.z),der=sy==null||b.y>sy+.3?0:sy-D.arazi(b.x,b.z),h=(m>.1?Math.min(1,m)*(kos?6.2*(carsi?.enerji>0?1.35:1):2.1):0)*(der>.25?Math.max(.42,1-der*.5):1);b.yuz=der>1.15;
  if(h){const y0=bakis.y+Math.atan2(-x,y);b.yon+=aciFark(y0,b.yon)*Math.min(1,dt*11)}b.v+=(h-b.v)*Math.min(1,dt*9);
  const ox=b.x,oz=b.z;b.x+=Math.sin(b.yon)*b.v*dt;b.z+=Math.cos(b.yon)*b.v*dt;let c=D.it(b.x,b.z,.35,b.y+.3);if(c){b.x=c[0];b.z=c[1]}for(const a of arac.yakin||[]){const dx=b.x-a.x,dz=b.z-a.z,fx=Math.sin(a.yon),fz=Math.cos(a.yon),i=dx*fx+dz*fz,s=-dx*fz+dz*fx,L=a.T.l/2+.3,W=a.T.w/2+.3;if(Math.abs(i)<L&&Math.abs(s)<W){if(L-Math.abs(i)<W-Math.abs(s)){const k=(L-Math.abs(i))*Math.sign(i);b.x+=fx*k;b.z+=fz*k}else{const k=(W-Math.abs(s))*Math.sign(s);b.x-=fz*k;b.z+=fx*k}if(a.v>5&&!b.sars){sarsinti=.5;b.sars=1.5;ses.carp(4)}}}
  const ic=(x,z)=>D.yakinBina(x,z).some(q=>D.icinde(q,x,z)&&b.y<q.y+q.h-.2);if(ic(b.x,b.z)){if(!ic(ox,oz)){b.x=ox;b.z=oz}else for(let r=1;r<30;r++){let ok=0;for(let k=0;k<12;k++){const X=ox+Math.cos(k*.524)*r,Z=oz+Math.sin(k*.524)*r;if(!ic(X,Z)&&!D.it(X,Z,.3)){b.x=X;b.z=Z;ok=1;break}}if(ok)break}}if(b.sars)b.sars=Math.max(0,b.sars-dt);const e=45;b.x=kis(b.x,D.minX+e,D.maxX-e);b.z=kis(b.z,D.minZ+e,D.maxZ-e);
  const g=b.yuz?sy-.34:D.yer(b.x,b.z,b.y);if(der>.2&&b.v>.6&&(b.sic=(b.sic||0)-dt)<0){b.sic=.45;ses.sicra()}if((tus.Space||ks.el)&&!b.hava&&!b.yuz){b.hava=true;hiz.y=4.6;tus.Space=0;ks.el=0}if(b.hava){hiz.y-=13*dt;b.y+=hiz.y*dt;if(b.y<=g){b.y=g;b.hava=false;ses.adim()}}else b.y=Math.abs(g-b.y)<.6?ara(b.y,g,Math.min(1,dt*20)):g;
  const f=b.f;b.f+=b.v*dt*(b.v>3?2.6:4.2);if(!b.hava&&!b.yuz&&b.v>.4&&Math.floor(f/Math.PI)!=Math.floor(b.f/Math.PI))ses.adim();
  yakin=null;let en=3.1;for(const a of arac.hepsi||[]){if(a.tur=='polis')continue;const d=Math.hypot(a.x-b.x,a.z-b.z)-a.T.l*.25;if(d<en){en=d;yakin=a}}}
let kamYer=null;const kv=new THREE.Vector3(),kb=new THREE.Vector3();
// telefonda kolay sürüş: çubuğu nereye itersen araç oraya döner, bırakınca yavaşlayıp durur, geri çekince geri gider
const klavye=()=>tus.KeyW||tus.KeyS||tus.KeyA||tus.KeyD||tus.ArrowUp||tus.ArrowDown||tus.ArrowLeft||tus.ArrowRight;
function cubukSur(a,dt){const m=Math.min(1,Math.hypot(ks.x,ks.y)),v=a.v,T=a.T,el=!!ks.el,g={gaz:0,don:0,el,gev:0};if(ks.fren){a.takil=0;return{gaz:-1,don:kis(ks.x*1.1,-1,1),el,gev:0}}
  // iki engel arasında sıkıştıysa (4 saniye yerinde sayıyorsa) yola alınır
  if(m>.3||ks.gaz){if(!a.sk||Math.hypot(a.x-a.sk[0],a.z-a.sk[1])>1.6)a.sk=[a.x,a.z,0];else if((a.sk[2]+=dt)>4){a.sk=null;a.kurtul=0;yolaDon();return g}}else a.sk=null;
  if(a.kurtul>0){a.kurtul-=dt;g.gaz=-1;g.don=-a.kurY;return g}
  if(m<.16&&!ks.gaz){g.gev=Math.abs(v)>.3?5:2;a.geri=0;return g}
  let er=m<.16?0:aciFark(bakis.y+Math.atan2(-ks.x,-ks.y),a.yon);const M=Math.abs(er);a.geri=!ks.gaz&&(a.geri?M>1.75:M>2.3);
  if(a.geri){const h=-5.5*m;g.don=kis(ks.x*1.3,-1,1);if(v>.8)g.gaz=-1;else if(v>h)g.gaz=-1;else g.gev=3;return g}
  // çubuk ortadayken araç yolun yönüne kendiliğinden hizalanır
  if(Math.abs(ks.x)<.3&&M<.5){const q=D.yol(a.x,a.z);if(q&&q.d<.5){const r=D.yolda(q.y,q.s);let ye=aciFark(Math.atan2(r[2],r[3]),a.yon);if(Math.abs(ye)>Math.PI/2)ye=aciFark(ye+Math.PI,0);if(Math.abs(ye)<.5)er=er*.35+ye*.9}}
  const E=Math.abs(er),hd=(ks.gaz?T.hiz:Math.min(T.hiz*.8,a.tur=='spor'?19:T.l>7?12:15)*Math.pow(Math.max(m,.16),1.3))*(1-.62*kis((E-.12)/1.1,0,1)),fk=hd-v;g.gaz=fk>0?kis(fk*.45,.05,1):0;if(fk<-.8)g.gev=Math.min(10,-fk*2.2);g.don=kis(-er*1.7,-1,1);
  // duvara dayandıysa biraz geri gelip döner
  a.takil=Math.abs(v)<.5?(a.takil||0)+dt:0;if(a.takil>1.1){a.takil=0;a.kurtul=.9;a.kurY=g.don||1}return g}
function kamera(dt){
  if(kip=='menu'){const t=zaman*.028,m=D.meydan;const r=230+60*Math.sin(t*.7),x=m[0]-60+Math.cos(t+2.4)*r,z=m[1]+Math.sin(t+2.4)*r;cam.position.set(x,D.arazi(x,z)+78,z);const g=innerWidth>820?-55:0;kb.set(m[0]-60+Math.sin(t+2.4)*g,D.arazi(m[0],m[1])+6,m[1]-Math.cos(t+2.4)*g);cam.lookAt(kb);return}
  const b=binek||insan.ben,a=binek;let L=a?(3.3+a.T.l*.85+Math.abs(a.v)*.045)*uzaklik:3.7*uzaklik,h=a?(a.tur=='kamyon'?2.6:a.tur=='otobus'?2.9:a.tur=='dolmus'?2.2:1.35):b.yuz?1.75:1.62;
  if(a){const s=performance.now()-sonBak;if(s>900&&Math.abs(a.v)>1.5){const y=a.v<-1&&!(dokunmatik&&ayar.surus)?a.yon+Math.PI:a.yon;bakis.y+=aciFark(y,bakis.y)*Math.min(1,dt*2.6);bakis.p+=(.17-bakis.p)*Math.min(1,dt*1.5)}}
  kb.set(b.x,b.y+h,b.z);if(!a){kb.x+=-Math.cos(bakis.y)*.38;kb.z+=Math.sin(bakis.y)*.38}
  const cp=Math.cos(bakis.p),dx=-Math.sin(bakis.y)*cp,dy=Math.sin(bakis.p),dz=-Math.cos(bakis.y)*cp;let l=L;for(let i=1;i<=16;i++){const t=L*i/16,x=kb.x+dx*t,y=kb.y+dy*t,z=kb.z+dz*t;if(D.yakinBina(x,z).some(q=>y<q.y+q.h+.4&&D.icinde(q,x,z))){l=Math.max(.5,t-L/16-.25);break}}
  if(!kamYer)kamYer=l;kamYer=l<kamYer?l:ara(kamYer,l,Math.min(1,dt*4));cam.position.set(kb.x+dx*kamYer,kb.y+dy*kamYer,kb.z+dz*kamYer);let g=D.yer(cam.position.x,cam.position.z,cam.position.y)+.35;const sk=D.suYuk(cam.position.x,cam.position.z);if(sk!=null&&cam.position.y>sk-1.5&&cam.position.y<sk+3)g=Math.max(g,sk+.3);if(cam.position.y<g)cam.position.y=g;if(!a){const t=D.tavan(b.x,b.z,b.y)-.22;if(cam.position.y>t)cam.position.y=t}
  if(sarsinti>0){sarsinti-=dt*1.6;cam.position.x+=(Math.random()-.5)*sarsinti*.35;cam.position.y+=(Math.random()-.5)*sarsinti*.35}cam.lookAt(kb);const f=62+(a?Math.min(16,Math.abs(a.v)*.38):insan.ben.v>4?4:0);if(Math.abs(cam.fov-f)>.05){cam.fov+=(f-cam.fov)*Math.min(1,dt*4);cam.updateProjectionMatrix()}}
const far=new THREE.SpotLight('#fff0d0',0,70,.55,.6,1.2);sahne.add(far,far.target);
function saat(){if(ayar.saat=='akar'&&akan!=null)return akan;if(ayar.saat!='gercek'&&ayar.saat!='akar')return+ayar.saat;const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Istanbul',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date()).split(':');return+p[0]+p[1]/60}

let isler=null,gk=0,mac=null,kiv=null,cubbe=null,carsi=null,hikaye=null,polis=null,canlar=null,hava=null,akan=null,yerT=0,boya=0,sonT=0,sonK=0;let son=0,hudT=0,sny=0,fps=60;
function dongu(t){requestAnimationFrame(dongu);const dt=Math.min(.05,(t-son)/1000||.016);fps=ara(fps,1000/Math.max(1,t-son),.05);son=t;if(!mola&&!dikey()&&kapali()){durdu=0;if((olS+=dt)>2.5&&kip=='oyun'&&!document.hidden){olS=0;olcekle()}adim(dt)}else{if(!durdu){durdu=1;ses.sus()}if(boya){boya=0;kare.render(sahne,cam)}}}
let durdu=0;document.addEventListener('visibilitychange',()=>{ses.arka(document.hidden);if(document.hidden){for(const k in tus)tus[k]=0;yerKaydet()}});addEventListener('pagehide',()=>yerKaydet());
// kaldığın yer: birkaç saniyede bir ve sayfadan çıkarken saklanır
function yerKaydet(){if(kip!='oyun')return;const O=binek||insan.ben;depo.koy('yer',[Math.round(O.x*10)/10,Math.round(O.z*10)/10,Math.round(O.yon*100)/100])}
$('sahne').addEventListener('webglcontextlost',e=>{e.preventDefault();yerKaydet();ipucu('Görüntü kesildi, geri geliyor…',60)});$('sahne').addEventListener('webglcontextrestored',()=>{ipucu('Görüntü geri geldi',2);isikH.son=null;kaliteUygula()});
function adim(dt,cizme){zaman+=dt;if(ayar.saat=='akar')akan=((akan??saat())+dt/60)%24;
  const O=binek||insan.ben;
  if(kip=='oyun'){if(binek){const a=binek,g=dokunmatik&&ayar.surus&&!klavye()?cubukSur(a,dt):{gaz:(tus.KeyW||tus.ArrowUp?1:0)-(tus.KeyS||tus.ArrowDown?1:0)+ks.gaz-ks.fren,don:kis((tus.KeyD||tus.ArrowRight?1:0)-(tus.KeyA||tus.ArrowLeft?1:0)+ks.x*1.2,-1,1),el:!!(tus.Space||ks.el)};arac.sur(a,g,dt,h=>{ses.carp(h);polis?.carpma(h);sarsinti=Math.min(1,h*.05);if(h>4)navigator.vibrate?.(40)});insan.ben.x=a.x;insan.ben.z=a.z;ses.kare(a,g.gaz>0,suUzak,gok.gece);yakin=null}else{yuru(dt);ses.kare(null,0,suUzak,gok.gece)}}
  if(kip=='oyun'&&isler)isler.guncelle(dt,zaman);ses.dinle=O;const yon=[Math.sin(bakis.y),Math.cos(bakis.y)];
  if(kip=='menu'){const m=D.meydan;arac.guncelle(dt,{x:m[0]-60,z:m[1],yon:0},null,insan.l,null);insan.guncelle(dt,{x:m[0]-60,z:m[1]},arac.trafik)}
  else{arac.guncelle(dt,insan.ben,yon,insan.l,binek);insan.guncelle(dt,O,binek?arac.trafik.concat(binek):arac.trafik)}
  if(mac){mac.guncelle(dt,O);kiv.guncelle(dt,O,zaman);D.kavsak.ciz?.();if(kip=='oyun'){sonKontrol(dt,O);carsi?.guncelle(dt,tus.ShiftLeft||tus.ShiftRight||ks.gaz,binek);polis?.guncelle(dt,binek||insan.ben,binek,yon,zaman);hikaye?.guncelle(dt,zaman);canlar?.guncelle(dt,binek||insan.ben,zaman,!!binek);if((yerT-=dt)<0){yerT=6;yerKaydet()}}}hava?.guncelle(dt,ayar.hava);
  if(cizme)return;kamera(dt);
  const s=saat();if(kip=='menu'){const m=D.meydan;gok.ayarla(s,{x:m[0]-60,y:D.arazi(...m),z:m[1]},zaman,hava?.k);const c=gok.golge.shadow.camera;if(c.right!=260){c.left=c.bottom=-260;c.right=c.top=260;c.updateProjectionMatrix()}}else{const c=gok.golge.shadow.camera;if(c.right!=75){c.left=c.bottom=-75;c.right=c.top=75;c.updateProjectionMatrix()}gok.ayarla(s,{x:O.x+yon[0]*35,y:O.y,z:O.z+yon[1]*35},zaman,hava?.k)}
  hava?.ciz(cam,O,gok.gece);const ge=Math.max(gok.gece,(hava?.k||0)*.35);for(const[m,v]of bina.isikli)m.emissiveIntensity=ge*v;esya.isikGuncelle(ge);isikH.guncelle(cam.position.x+yon[0]*(kip=='menu'?0:70),cam.position.z+yon[1]*(kip=='menu'?0:70),ge);esya.salla(zaman);G.zaman.value=zaman;{const y=new THREE.Vector3();cam.getWorldDirection(y);insan.bak=[y.x,y.z]}
  far.intensity=binek&&ge>.25?420*ge:0;if(far.intensity){const f=[Math.sin(binek.yon),Math.cos(binek.yon)];far.position.set(binek.x+f[0]*(binek.T.l/2-.2),binek.y+.9,binek.z+f[1]*(binek.T.l/2-.2));far.target.position.set(binek.x+f[0]*22,binek.y-.6,binek.z+f[1]*22)}
  const cx=cam.position.x,cz=cam.position.z,uz=ayar.kalite?1:.55;for(const l of[agac,bina.uz,esya.uz,D.yolUz])for(const m of l){const c=(m.geometry.boundingSphere&&!m.isInstancedMesh?m.geometry:m).boundingSphere;m.visible=Math.hypot(c.center.x-cx,c.center.z-cz)-c.radius<m.userData.uz*uz}
  insan.gece=ge;insan.ek=arac.binenler(cam.position,t=>insan.yap(Math.random,t)).concat(mac?mac.liste:[]);{const a=binek,q=a&&(a.T.acik||a.T.koltuk?.[0]),b=insan.ben;if(q){const s={x:b.x,y:b.y,z:b.z,yon:b.yon,v:b.v};arac.koltukta(a,q,b);const o=b.otur;b.otur=null;insan.ciz(cam.position,true,o);cubbe?.guncelle(b,true,zaman);Object.assign(b,s)}else{insan.ciz(cam.position,kip=='oyun'&&!binek,false);cubbe?.guncelle(b,kip=='oyun'&&!binek,zaman)}}
  arac.ciz(ge,binek,cam.position);if(kare.shadowMap.enabled){const y=fps<50&&kip=='oyun';kare.shadowMap.autoUpdate=!y;if(y&&(gk^=1))kare.shadowMap.needsUpdate=true}kare.render(sahne,cam);if(kip=='oyun'&&(hudT-=dt)<=0){hudT=.09;hud(s)}}
// haritanın sonu ve kırmızı ışık uyarıları
function sonKontrol(dt,O){const e=Math.min(O.x-D.minX,D.maxX-O.x,O.z-D.minZ,D.maxZ-O.z)-50,y=e<45?2:e<190?1:0;if(binek&&e<8&&Math.abs(binek.v)>1)binek.v*=Math.exp(-dt*5);sonK-=dt;if(y&&(y>sonT||y==2&&sonK<0)){ipucu(y==2?'Çan’ın sonu. Çan’dan çıkış yok, geri dön!':'Çan’ın sonuna geliyorsun. Çan’dan çıkış yok.',4);sonK=5}sonT=y;if(binek&&D.kavsak.ihlal(binek))polis.kirmizi()}
let suUzak=99,sokakAd='',hy=4;
function hud(s){const O=binek||insan.ben;if(isler){if(!hedef&&isler.i)hedef=isler.i.h;harita.rota=isler.r?.l||hikaye.r;const y=isler.yazi();if(!y.is&&hikaye.adim){y.is=hikaye.yazi();y.az=hikaye.az}$('para').textContent=y.para;$('is').textContent=y.is;$('is').hidden=!y.is;$('is').classList.toggle('az',y.az)}harita.kucuk($('kharita'),O.x,O.z,bakis.y,hedef,binek?110+Math.abs(binek.v)*5:95,canlar.kalan.filter(c=>Math.hypot(c.x-O.x,c.z-O.z)<130).map(c=>[c.x,c.z,'#e9a92f']).concat(polis.l.map(a=>[a.x,a.z,zaman*3%1<.5?'#1f4fd0':'#d02a1f'])));{const t=polis.yazi();if($('polis').textContent!=t)$('polis').textContent=t;$('polis').hidden=!t}
  if(++hy%5==0){const q=D.yol(O.x,O.z);let ad=q&&q.d<16?q.y.ad:'';if(!ad){let e=1e9;for(const d of D.yerler){const m=Math.hypot(d[1]-O.x,d[2]-O.z);if(m<45&&m<e){e=m;ad=d[0]}}}if(ad!=sokakAd){sokakAd=ad;$('sokak').textContent=ad;$('sokak').hidden=!ad}let e=99;for(const l of D.su[0])if(l[0]>10)for(let i=1;i<l.length;i+=3)e=Math.min(e,Math.hypot(l[i]-O.x,l[i+2-1]-O.z));suUzak=e;$('saat').textContent=String(s|0).padStart(2,'0')+':'+String((s%1)*60|0).padStart(2,'0')}
  $('hiz').hidden=!binek;if(binek)$('hiz-s').textContent=Math.round(Math.abs(binek.v)*3.6);$('bin').hidden=!yakin;if(yakin)$('bin-y').textContent=yakin.T.ad+': bin';
  if(hedef){const m=Math.hypot(hedef.x-O.x,hedef.z-O.z);$('hedef').hidden=false;$('hedef').textContent=(hedef.ad||'İşaret')+'  '+(m>950?(m/1000).toFixed(1).replace('.',',')+' km':Math.round(m/5)*5+' m');if(m<14&&!hedef.is){ipucu((hedef.ad||'İşaret')+': geldin');hedef=null}}else $('hedef').hidden=true;
  document.body.classList.toggle('aracta',!!binek);$('d-el').textContent=binek?'El freni':'Zıpla'}

// ---- girdi
let sonBak=0;const kapali=()=>!document.querySelector('dialog[open]');
addEventListener('keydown',e=>{if(e.target.matches('input,textarea,select')||kip!='oyun')return;const k=e.code;if(!kapali()){if(k=='KeyM'&&$('harita').open)$('harita').close();return}
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))e.preventDefault();if(e.repeat)return;tus[k]=1;
  if(k=='KeyF')binek?inis():yakin&&bin(yakin);else if(k=='KeyH')korna();else if(k=='KeyG')isler.tus();else if(k=='KeyM')haritaAc();else if(k=='KeyN')notAc();else if(k=='KeyB')geriAc();else if(k=='KeyE')carsiAc();else if(k=='KeyJ')gorevAc();else if(k=='KeyP'||k=='Escape'&&!document.pointerLockElement&&!kilitDustu())ayarAc();else if(k=='KeyR')yolaDon();else if(k=='KeyV'||k=='KeyC')uzaklik=uzaklik==1?1.7:uzaklik==1.7?.62:1;else if(k=='KeyT')saatIleri()});
addEventListener('keyup',e=>tus[e.code]=0);addEventListener('blur',()=>{for(const k in tus)tus[k]=0});
let dustu=0;const kilitDustu=()=>performance.now()-dustu<400;document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement)dustu=performance.now()});
const yolaDon=()=>{const O=binek||insan.ben,e=enYakin(D,O.x,O.z);if(!e)return;const q=D.yolda(e.y,e.s),n=Math.cos(O.yon)*q[3]+Math.sin(O.yon)*q[2]<0?-1:1,o=e.y.tek?0:Math.min(e.y.gen*.25,2.6),yon=Math.atan2(q[2]*n,q[3]*n);let x=q[0]-q[3]*n*o,z=q[1]+q[2]*n*o;if(D.it(x,z,1)){x=q[0];z=q[1]}if(!binek){isinla(x,z,yon);return}Object.assign(binek,{x,z,yon,v:0,yan:0,dir:0,burun:0,suda:0,y:D.yer(x,z)});arac.otur(binek);arac.trafik=arac.trafik.filter(a=>Math.hypot(a.x-x,a.z-z)>9);bakis.y=yon;bakis.p=.17;kamYer=null};
const korna=()=>{if(!binek)return;ses.korna(binek);for(const a of insan.l)if(!a.dus&&Math.hypot(a.x-binek.x,a.z-binek.z)<13&&a.yolda){a.kac=1.5}};
const saatIleri=()=>{ayar.saat=SAATLER[(SAATLER.indexOf(ayar.saat)+1)%SAATLER.length];akan=null;depo.koy('ayar',ayar);$('a-saat').value=ayar.saat;ipucu({gercek:'Çan’ın gerçek saati',akar:'Hızlı akan gün','7.2':'Sabah','12.5':'Öğle','18.4':'Akşamüstü','22':'Gece'}[ayar.saat]);hy=4};
const bak=(dx,dy,k=1)=>{bakis.y-=dx*.0024*ayar.hassas*k;bakis.p=kis(bakis.p+dy*.002*ayar.hassas*k,-.35,1.25);sonBak=performance.now()};
const sh=$('sahne');let sur=null;sh.addEventListener('pointerdown',e=>{if(kip!='oyun')return;ses.ac();if(e.pointerType=='mouse'){if(!document.pointerLockElement){try{sh.requestPointerLock?.()?.catch?.(()=>{})}catch{}}}if(sur===null||e.pointerType=='mouse'){sur=e.pointerId;sx=e.clientX;sy=e.clientY;try{sh.setPointerCapture(e.pointerId)}catch{}}});let sx=0,sy=0;
sh.addEventListener('pointermove',e=>{if(kip!='oyun')return;if(document.pointerLockElement){bak(kis(e.movementX,-200,200),kis(e.movementY,-200,200));return}if(e.pointerId===sur){bak(e.clientX-sx,e.clientY-sy,e.pointerType=='mouse'?1.6:2.3);sx=e.clientX;sy=e.clientY}});
for(const n of['pointerup','pointercancel'])sh.addEventListener(n,e=>{if(e.pointerId===sur)sur=null});sh.addEventListener('wheel',e=>{uzaklik=kis(uzaklik*(1+Math.sign(e.deltaY)*.1),.5,3)},{passive:true});
{const c=$('cubuk'),t=$('topuz');let id=null;const oy=e=>{const r=c.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/(r.width*.38),y=(e.clientY-r.top-r.height/2)/(r.height*.38);const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}ks.x=x;ks.y=y;t.style.transform=`translate(${x*38}px,${y*38}px)`};c.addEventListener('pointerdown',e=>{id=e.pointerId;c.setPointerCapture(id);ses.ac();oy(e)});c.addEventListener('pointermove',e=>e.pointerId===id&&oy(e));for(const n of['pointerup','pointercancel'])c.addEventListener(n,e=>{if(e.pointerId===id){id=null;ks.x=ks.y=0;t.style.transform=''}});
  for(const[i,k]of[['d-gaz','gaz'],['d-fren','fren'],['d-el','el']]){const b=$(i);b.addEventListener('pointerdown',e=>{e.preventDefault();ks[k]=1;b.setPointerCapture(e.pointerId)});for(const n of['pointerup','pointercancel'])b.addEventListener(n,()=>ks[k]=0)}
  $('d-korna').onclick=korna;$('d-yol').onclick=yolaDon;$('d-is').onclick=$('b-is').onclick=()=>isler.tus()}
$('bin').onclick=()=>yakin&&bin(yakin);$('d-in').onclick=()=>inis();

// ---- menü, arama, harita, ayarlar, notlar
const git=(q,dogrudan)=>{let x=q.x,z=q.z,yon=q.yon;if(yon==null){const y=D.yol(x,z);if(y&&y.d<30){const e=y.s,t=kis(((x-e.x0)*(e.x1-e.x0)+(z-e.z0)*(e.z1-e.z0))/((e.x1-e.x0)**2+(e.z1-e.z0)**2||1),0,1),px=e.x0+(e.x1-e.x0)*t,pz=e.z0+(e.z1-e.z0)*t;yon=Math.atan2(x-px,z-pz);x=ara(px,x,.5);z=ara(pz,z,.5)}else yon=0}isinla(x,z,yon);if(kip!='oyun')gir();ipucu(q.ad||'Geldin')};
function sonuc(kutu,l,f){kutu.replaceChildren(...l.map(q=>{const b=document.createElement('button'),s=document.createElement('span'),t=document.createElement('small');s.textContent=q.ad;t.textContent=q.tur;b.append(s,t);b.onclick=()=>f(q);return b}))}
function menuKur(){const B=[['Şehir Meydanı',...D.meydan.map((v,i)=>v+[14,10][i])]],al=(r,a)=>{const q=harita.dizin.find(q=>r.test(q.ad)&&q.tur=='Yer');if(q)B.push([a,q.x,q.z])};al(/^Çan Otogar|Otobüs Terminali/,'Otogar');al(/Çan Meslek Yüksekokulu|Çan Myo/i,'Meslek Yüksekokulu');al(/Devlet Hastanesi/,'Devlet Hastanesi');al(/^Çan Kaymakaml/,'Kaymakamlık');al(/Stadyumu/,'Stadyum');const f=harita.dizin.find(q=>/Kaleseramik Ana Kapı/.test(q.ad));B.push(['Seramik fabrikası',f?f.x:-820,f?f.z:278],['Linyit ocağı',-1345,-25,-Math.PI/2]);
  {const k=depo.al('yer',null);if(Array.isArray(k)&&k.length==3&&k.every(Number.isFinite)&&k[0]>D.minX+60&&k[0]<D.maxX-60&&k[1]>D.minZ+60&&k[1]<D.maxZ-60&&Math.hypot(k[0]-D.meydan[0]-14,k[1]-D.meydan[1]-10)>40)B.unshift(['Kaldığım yer',...k])}
  $('duraklar').replaceChildren(...B.map(([ad,x,z,yon])=>{const b=document.createElement('button');b.textContent=ad;b.onclick=()=>git({ad,x,z,yon});return b}))}
$('gir').onclick=()=>gir();$('ara').oninput=e=>{const l=harita?harita.ara(e.target.value):[];sonuc($('bulunan'),l,git);$('bulunan').hidden=!l.length;$('duraklar').hidden=!!l.length;$('yok').hidden=!!l.length||!e.target.value.trim()};
const ac=d=>{document.exitPointerLock?.();for(const k in tus)tus[k]=0;d.showModal()};
function haritaCiz(){harita.ciz($('bh'),binek?{x:binek.x,z:binek.z,yon:binek.yon}:insan.ben,hedef,canlar.l.filter(c=>canlar.b.has(c.ad)).map(c=>[c.x,c.z,'#c98a12']));$('h-can').textContent=canlar.yazi()+(canlar.kalan.length?'. Yaklaşınca küçük haritada sarı nokta çıkar.':'. Hepsi bulundu!')}
function haritaAc(){const o=binek||insan.ben;Object.assign(harita.buyuk,{x:o.x,z:o.z,k:.8});secim=null;$('h-sec').hidden=true;$('h-ara').value='';$('h-bulunan').hidden=true;ac($('harita'));$('h-kapat').focus();boyut()}
let secim=null;{const c=$('bh'),P=new Map();let oy=0,ilk=0;const yer=(x,y)=>{const B=harita.buyuk;return[B.x+(x-innerWidth/2)/B.k,B.z+(y-innerHeight/2)/B.k]},zoom=(k,x,y)=>{const B=harita.buyuk,a=yer(x,y);B.k=kis(B.k*k,.12,5);const b=yer(x,y);B.x+=a[0]-b[0];B.z+=a[1]-b[1];haritaCiz()};
  c.addEventListener('pointerdown',e=>{P.set(e.pointerId,[e.clientX,e.clientY]);c.setPointerCapture(e.pointerId);oy=0});
  c.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!p)return;const B=harita.buyuk,dx=e.clientX-p[0],dy=e.clientY-p[1];oy+=Math.abs(dx)+Math.abs(dy);if(P.size==1){B.x-=dx/B.k;B.z-=dy/B.k;p[0]=e.clientX;p[1]=e.clientY;haritaCiz()}else{const o=[...P].find(([i])=>i!=e.pointerId)[1],d0=Math.hypot(p[0]-o[0],p[1]-o[1]);p[0]=e.clientX;p[1]=e.clientY;zoom(Math.hypot(p[0]-o[0],p[1]-o[1])/(d0||1),(p[0]+o[0])/2,(p[1]+o[1])/2)}});
  c.addEventListener('pointerup',e=>{const tek=P.size==1;P.delete(e.pointerId);if(tek&&oy<8){const[x,z]=yer(e.clientX,e.clientY);const q=harita.dizin.filter(q=>Math.hypot(q.x-x,q.z-z)*harita.buyuk.k<16&&(q.tur=='Yer'||harita.buyuk.k>1.9))[0],y=D.yol(x,z);sec(q||{x,z,ad:y&&y.d<20&&y.y.ad||'Seçtiğin yer'})}});c.addEventListener('pointercancel',e=>P.delete(e.pointerId));
  c.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0014),e.clientX,e.clientY)},{passive:false});$('h-arti').onclick=()=>zoom(1.5,innerWidth/2,innerHeight/2);$('h-eksi').onclick=()=>zoom(1/1.5,innerWidth/2,innerHeight/2)}
function sec(q){secim=q;hedef={x:q.x,z:q.z,ad:q.ad};$('h-ad').textContent=q.ad;$('h-sec').hidden=false;haritaCiz()}
$('h-git').onclick=()=>{$('harita').close();hedef=null;git(secim)};$('h-isaret').onclick=()=>{$('harita').close();ipucu('Haritada işaretlendi: '+secim.ad)};$('h-sil').onclick=()=>{hedef=secim=null;$('h-sec').hidden=true;haritaCiz()};
$('h-ara').oninput=e=>{const l=harita.ara(e.target.value).slice(0,8);sonuc($('h-bulunan'),l,q=>{$('h-bulunan').hidden=true;Object.assign(harita.buyuk,{x:q.x,z:q.z,k:2.2});sec(q)});$('h-bulunan').hidden=!l.length};
const carsiAc=()=>{if(!carsi)return;carsi.ac();ac($('carsi'))};$('b-carsi').onclick=carsiAc;$('para').onclick=carsiAc;
const gorevAc=()=>{if(!hikaye)return;hikaye.ciz($);ac($('gorev'))};$('b-gorev').onclick=gorevAc;$('k-basla').onclick=()=>{$('gorev').close();if(isler.i)isler.bitir();hikaye.basla()};$('k-birak').onclick=()=>{hikaye.birak();$('gorev').close()};
const surusYaz=()=>{$('d-gaz').textContent=ayar.surus?'Hızlan':'Gaz'};surusYaz();
const ayarAc=()=>{$('a-kalite').value=ayar.kalite;$('a-ses').value=ayar.ses;$('a-saat').value=ayar.saat;$('a-has').value=ayar.hassas;$('a-surus').value=ayar.surus;$('a-polis').value=ayar.polis;$('a-hava').value=ayar.hava;ac($('ayar'))};
$('a-kalite').onchange=e=>{ayar.kalite=+e.target.value;depo.koy('ayar',ayar);arac.n=ayar.kalite?64:30;insan.n=ayar.kalite?110:50;kaliteUygula()};$('a-polis').onchange=e=>{ayar.polis=+e.target.value;depo.koy('ayar',ayar)};$('a-hava').onchange=e=>{ayar.hava=e.target.value;depo.koy('ayar',ayar)};$('a-surus').onchange=e=>{ayar.surus=+e.target.value;depo.koy('ayar',ayar);surusYaz()};$('a-ses').oninput=e=>{ayar.ses=+e.target.value;ses.ayar(ayar.ses);depo.koy('ayar',ayar)};$('a-saat').onchange=e=>{ayar.saat=e.target.value;akan=null;hy=4;depo.koy('ayar',ayar)};$('a-has').oninput=e=>{ayar.hassas=+e.target.value;depo.koy('ayar',ayar)};
$('a-menu').onclick=()=>{$('ayar').close();yerKaydet();menuKur();polis.bitir();ses.sus();if(binek)inis(true);kip='menu';$('menu').hidden=false;$('hud').hidden=true};
let notlar=depo.al('notlar',[]);notlar=Array.isArray(notlar)?notlar.filter(n=>n&&typeof n.t=='string'):[];function notCiz(){$('n-liste').replaceChildren(...notlar.map((n,i)=>{const l=document.createElement('li'),s=document.createElement('span'),b=document.createElement('button');s.textContent=n.t+(n.y?' ('+n.y+')':'');b.textContent='Sil';b.onclick=()=>{notlar.splice(i,1);depo.koy('notlar',notlar);notCiz()};l.append(s,b);return l}));$('n-kopya').hidden=!notlar.length}
// geri bildirim: web3forms üzerinden oyunu yapanın e-postasına düşer; anahtar herkese açık türdendir
const GERI={adres:'https://api.web3forms.com/submit',anahtar:'8911a967-89e9-4e40-889b-909d3f3dca3c',surum:8};
const geriAc=()=>{$('g-durum').textContent='';$('g-kopya').hidden=true;ac($('geri'));dokunmatik||$('g-yazi').focus()};
const geriMetin=()=>{const b=binek||insan.ben;return[$('g-yazi').value.trim(),'',`Gönderen: ${$('g-ad').value.trim()||'adsız'}`,`Yer: x ${Math.round(b.x)}, z ${Math.round(b.z)}${$('sokak').textContent?' · '+$('sokak').textContent:''}`,`Durum: ${binek?binek.T.ad+' sürüyor':'yaya'}, oyun saati ${$('saat').textContent}`,`Sürüm ${GERI.surum} · ${dokunmatik?'telefon ya da tablet':'bilgisayar'} · ${innerWidth}x${innerHeight} · ${/Edg|Firefox|Chrome|Safari/.exec(navigator.userAgent)?.[0]||'başka tarayıcı'}`].join('\n')};
$('g-form').onsubmit=async e=>{e.preventDefault();const y=$('g-yazi').value.trim(),d=$('g-durum');if(y.length<3){d.textContent='Önce bir şeyler yaz.';return}if(Date.now()-depo.al('geriT',0)<20000){d.textContent='Az önce gönderdin, birkaç saniye bekle.';return}$('g-yolla').disabled=true;d.textContent='Gönderiliyor…';
  try{const r=await fetch(GERI.adres,{method:'POST',headers:{'content-type':'application/json',accept:'application/json'},body:JSON.stringify({access_key:GERI.anahtar,subject:'[Çan oyunu] '+y.replace(/\s+/g,' ').slice(0,60),from_name:'Çan oyunu',message:geriMetin(),botcheck:$('g-bot').value})}),j=await r.json().catch(()=>({}));if(!r.ok||j.success===false)throw 0;depo.koy('geriT',Date.now());$('g-yazi').value='';d.textContent='Gönderildi, eyvallah! Okuyup düzelteceğiz.'}
  catch{$('g-kopya').hidden=false;if(location.hostname=='devrimdaskiran.github.io')d.textContent='Gönderilemedi. İnternetini ya da reklam engelleyicini kontrol edip yeniden dene.';else{const l=document.createElement('a');l.href='https://devrimdaskiran.github.io/oyunlar/can/';l.target='_blank';l.rel='noopener';l.textContent='sitedeki oyundan';d.replaceChildren('Bu kopyadan mesaj gidemiyor. Metni kopyalayıp ',l,' gönder.')}}$('g-yolla').disabled=false};
$('g-kopya').onclick=async()=>{try{await navigator.clipboard.writeText(geriMetin());$('g-durum').textContent='Kopyalandı.'}catch{$('g-yazi').value=geriMetin();$('g-yazi').select();$('g-durum').textContent='Metin seçildi, kopyalayabilirsin.'}};
const notAc=()=>{notCiz();$('n-durum').textContent='';ac($('not'));$('n-yazi').focus()};
$('n-form').onsubmit=e=>{e.preventDefault();const t=$('n-yazi').value.trim();if(!t)return;const O=binek||insan.ben;notlar.push({t,x:Math.round(O.x),z:Math.round(O.z),bak:Math.round(((bakis.y*180/Math.PI)%360+360)%360),y:sokakAd});depo.koy('notlar',notlar);$('n-yazi').value='';notCiz()};
$('n-kopya').onclick=async()=>{const m=notlar.map(n=>`- ${n.t} [x=${n.x}, z=${n.z}, bakış=${n.bak}${n.y?', '+n.y:''}]`).join('\n');try{await navigator.clipboard.writeText('Çan oyunu düzeltme notları:\n'+m);$('n-durum').textContent='Kopyalandı. Claude’a yapıştırabilirsin.'}catch{$('n-durum').textContent=m}};
for(const[b,f]of[['b-harita',haritaAc],['b-ayar',ayarAc],['b-geri',geriAc],['b-kam',()=>uzaklik=uzaklik==1?1.7:uzaklik==1.7?.62:1]])$(b).onclick=f;$('kharita').onclick=haritaAc;
for(const b of document.querySelectorAll('[data-kapat]'))b.onclick=()=>b.closest('dialog').close();
baslat().catch(e=>{console.error(e);$('yuk-y').textContent='Oyun açılamadı: '+e.message;$('yuk-c').style.background='#b3261e'});
