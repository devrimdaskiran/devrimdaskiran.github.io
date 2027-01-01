// Bütün sesler tarayıcıda üretilir; ses dosyası yoktur
export class Ses{
  constructor(){this.a=null;this.duzey=.7}
  ac(){if(this.a){this.a.resume?.()?.catch?.(()=>{});return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{const a=this.a=new A(),m=this.m=a.createGain();m.gain.value=this.duzey;m.connect(a.destination);
    const b=this.g=a.createBuffer(1,a.sampleRate*2,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const gr=(tip,f,q)=>{const s=a.createBufferSource();s.buffer=b;s.loop=true;const k=a.createBiquadFilter();k.type=tip;k.frequency.value=f;k.Q.value=q;const g=a.createGain();g.gain.value=0;s.connect(k).connect(g).connect(m);s.start();return{k,g}};
    this.ruz=gr('lowpass',420,.4);this.las=gr('bandpass',900,.8);this.kay=gr('bandpass',2100,6);this.su=gr('highpass',1400,.3);this.yg=gr('highpass',2600,.2);
    const mg=this.mg=a.createGain();mg.gain.value=0;const lp=this.mlp=a.createBiquadFilter();lp.type='lowpass';lp.frequency.value=700;const ws=a.createWaveShaper(),c=new Float32Array(256);for(let i=0;i<256;i++){const x=i/128-1;c[i]=Math.tanh(x*1.5)}ws.curve=c;this.o=[[2,'triangle',.5],[1,'sawtooth',.22],[4.02,'sine',.12]].map(([r,t,v])=>{const o=a.createOscillator(),g=a.createGain();o.type=t;g.gain.value=v;o.connect(g).connect(ws);o.start();return[o,r]});ws.connect(lp).connect(mg).connect(m)}catch(e){this.a=null}}
  ayar(v){this.duzey=v;if(this.a)this.m.gain.setTargetAtTime(v,this.a.currentTime,.05)}
  yagmur(k){if(this.a)this._(this.yg.g.gain,k*.055,.4)}
  // oyun durunca motor, lastik ve rüzgâr susar; sekme arkadaysa ses tamamen durur
  sus(){if(this.a)for(const p of[this.mg.gain,this.las.g.gain,this.kay.g.gain,this.ruz.g.gain,this.su.g.gain,this.yg.g.gain])this._(p,0,.06)}
  arka(k){if(this.a)(k?this.a.suspend?.():this.a.resume?.())?.catch?.(()=>{})}
  _(p,v,t=.08){p.setTargetAtTime(v,this.a.currentTime,t)}
  kare(a,gaz,suya,gece){if(!this.a)return;const h=a?Math.abs(a.v):0;if(a){/* sakin sürüşte erken vites, kısık ve tok ses; devir yalnız gaza uzun basıp hızlanınca yükselir */
      const E=a.tur=='motor'?1.55:a.tur=='kamyon'||a.tur=='otobus'||a.tur=='traktor'?.62:a.tur=='spor'?1.12:1,V=[0,4.5,9,14,20,28,99];let vi=0;while(vi<5&&h>V[vi+1])vi++;const k=Math.min(1,(h-V[vi])/(V[vi+1]-V[vi])),hz=Math.min(1,Math.max(0,(h-11)/20));this.yuk=(this.yuk||0)+((gaz?.25+.75*hz:0)-(this.yuk||0))*.05;const y=this.yuk,rp=E*(13.5+(h<.4?0:3+k*(6+hz*7)+hz*9+y*5));
      for(const[o,r]of this.o)this._(o.frequency,rp*r*2,.16);this._(this.mlp.frequency,150+y*330+h*9,.2);this._(this.mg.gain,(h<.4?.055:.06)+y*.075,.2)}else this._(this.mg.gain,0,.12);
    this._(this.las.g.gain,Math.min(.16,h*.006));this._(this.kay.g.gain,a?.kay&&h>4?.22:0,.05);this._(this.ruz.g.gain,.045+Math.min(.1,h*.003));this._(this.su.g.gain,Math.max(0,.05*(1-suya/45)));
    if(gece<.5&&Math.random()<.006)this.kus()}
  bip(f0,f1,s,v,tip='sine',t0=0){if(!this.a)return;const a=this.a,t=a.currentTime+t0,o=a.createOscillator(),g=a.createGain();o.type=tip;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+s);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+s);o.connect(g).connect(this.m);o.start(t);o.stop(t+s+.05)}
  patla(f,s,v,q=.7,tip='lowpass'){if(!this.a)return;const a=this.a,t=a.currentTime,b=a.createBufferSource();b.buffer=this.g;const k=a.createBiquadFilter();k.type=tip;k.frequency.value=f;k.Q.value=q;const g=a.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+s);b.connect(k).connect(g).connect(this.m);b.start(t,Math.random());b.stop(t+s)}
  adim(){this.patla(480+Math.random()*350,.09,.16)} carp(h){this.patla(260+h*40,.3+h*.02,Math.min(.9,.15+h*.05));this.patla(2600,.16,Math.min(.3,h*.02),2,'bandpass')} kapi(){this.patla(300,.14,.5);this.patla(1500,.05,.2,1,'bandpass')}
  kus(){const n=2+Math.random()*4|0,f=2400+Math.random()*1800;for(let i=0;i<n;i++)this.bip(f,f*(1.2-Math.random()*.4),.09,.018,'sine',i*.13)}
  tezahurat(d){if(!this.a)return;const k=Math.min(1,40/(20+d)),a=this.a,t=a.currentTime,b=a.createBufferSource();b.buffer=this.g;b.loop=true;const f=a.createBiquadFilter();f.type='bandpass';f.frequency.setValueAtTime(500,t);f.frequency.linearRampToValueAtTime(950,t+.8);f.frequency.linearRampToValueAtTime(600,t+4);f.Q.value=.9;const g=a.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.35*k,t+.5);g.gain.exponentialRampToValueAtTime(.001,t+4.5);b.connect(f).connect(g).connect(this.m);b.start(t);b.stop(t+4.6)}
  sicra(){this.patla(1100+Math.random()*700,.32,.20,.6,'bandpass');this.patla(420,.2,.10)}
  korna(a){if(!this.a)return;const d=this.dinle&&a?Math.hypot(a.x-this.dinle.x,a.z-this.dinle.z):0,v=(a?.ai?.05:.12)/(1+d*.09);if(v>.012)for(const f of a?.tur=='kamyon'||a?.tur=='otobus'?[185,233]:[392,494])this.bip(f,f*.995,.42,v,'triangle')}
}
