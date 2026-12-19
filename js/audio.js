/* Mesin suara prosedural (Web Audio API), tanpa berkas audio.
   Suasana malam: ombak, angin, dengung rendah, lonceng pentatonik acak, api obor.
   Efek: UI, pulau bangkit, batu jembatan, langkah, retakan, percikan, runtuh, tiba.
   Aktif secara bawaan (setelah ketukan pertama pengguna); pilihan disimpan di localStorage. */
import {$} from "./util.js";

const KEY="zp-sound";
let ctx=null,master=null,noiseBuf=null,enabled=true,ambStarted=false,fireOn=false,fireWanted=false,chimeTimer=0;
try{enabled=localStorage.getItem(KEY)!=="0"}catch(e){}
const btns=["#b-snd","#intro-snd","#bt-snd"].map(s=>$(s)).filter(Boolean);
const paintBtns=()=>btns.forEach(b=>{b.textContent=enabled?"Suara: nyala":"Suara: mati"});

function ensure(){
  if(ctx)return ctx;
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
  ctx=new AC();master=ctx.createGain();master.gain.value=enabled?.85:0;
  const comp=ctx.createDynamicsCompressor();comp.threshold.value=-18;comp.ratio.value=4;
  master.connect(comp);comp.connect(ctx.destination);
  const n=ctx.sampleRate*2,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
  for(let i=0;i<n;i++)d[i]=Math.random()*2-1;noiseBuf=b;
  return ctx;
}
const on=()=>enabled&&ctx&&ctx.state==="running";
const noise=()=>{const s=ctx.createBufferSource();s.buffer=noiseBuf;s.loop=true;return s};
function env(g,t,a,peak,d){
  g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(.0001,t);
  g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);
}
// nada tunggal dengan sapuan frekuensi
function tone(f0,f1,dur,type="sine",vol=.06,delay=0,attack=.012){
  if(!on())return;const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();
  o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
  env(g,t,attack,vol,dur);o.connect(g).connect(master);o.start(t);o.stop(t+attack+dur+.05);
}
// ledakan derau terfilter (percikan, retakan, gesekan batu)
function burst(type,f,q,dur,vol,delay=0,f1=null){
  if(!on())return;const t=ctx.currentTime+delay,s=noise(),fl=ctx.createBiquadFilter(),g=ctx.createGain();
  fl.type=type;fl.frequency.setValueAtTime(f,t);if(f1)fl.frequency.exponentialRampToValueAtTime(f1,t+dur);fl.Q.value=q;
  env(g,t,Math.min(.03,dur/4),vol,dur);s.connect(fl).connect(g).connect(master);s.start(t);s.stop(t+dur+.1);
}
// derau yang membesar lalu mereda perlahan (deru, ombak besar, angin)
function swell(type,f0,f1,q,dur,vol,delay=0){
  if(!on())return;const t=ctx.currentTime+delay,s=noise(),fl=ctx.createBiquadFilter(),g=ctx.createGain();
  fl.type=type;fl.Q.value=q;fl.frequency.setValueAtTime(f0,t);fl.frequency.exponentialRampToValueAtTime(f1,t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+dur*.55);g.gain.linearRampToValueAtTime(.0001,t+dur);
  s.connect(fl).connect(g).connect(master);s.start(t);s.stop(t+dur+.1);
}
function pad(freqs,dur,vol,delay=0){
  if(!on())return;const t=ctx.currentTime+delay;
  freqs.forEach((f,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type="sine";o.frequency.value=f*(1+(i-1.5)*.001);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+dur*.35);g.gain.linearRampToValueAtTime(.0001,t+dur);
    o.connect(g).connect(master);o.start(t);o.stop(t+dur+.1)});
}

/* ---------- suasana latar ---------- */
const PENTA=[440,523.25,587.33,659.25,783.99,880];
function scheduleChime(){
  clearTimeout(chimeTimer);if(!ctx)return;
  chimeTimer=setTimeout(()=>{
    if(on()){const n=PENTA[Math.floor(Math.random()*PENTA.length)];tone(n,n*.998,2.8,"sine",.018,0,.02);if(Math.random()<.4)tone(n*1.5,n*1.5,2.2,"sine",.008,.18,.02)}
    scheduleChime();
  },3500+Math.random()*6500);
}
function startAmbient(){
  if(ambStarted||!ctx)return;ambStarted=true;
  const bus=ctx.createGain(),t=ctx.currentTime;bus.gain.setValueAtTime(.0001,t);bus.gain.linearRampToValueAtTime(1,t+4);bus.connect(master);
  const lfo=(f,amt,param)=>{const l=ctx.createOscillator(),lg=ctx.createGain();l.frequency.value=f;lg.gain.value=amt;l.connect(lg).connect(param);l.start()};
  [[.095,260,.05],[.067,340,.035]].forEach(([lf,fc,v])=>{            // ombak mengalun: puncak dan jeda tenang
    const s=noise(),f=ctx.createBiquadFilter(),g=ctx.createGain();f.type="lowpass";f.frequency.value=fc;f.Q.value=.4;g.gain.value=v*.5;
    lfo(lf,v*.48,g.gain);lfo(lf,fc*.45,f.frequency);s.connect(f).connect(g).connect(bus);s.start()});
  {const s=noise(),f=ctx.createBiquadFilter(),g=ctx.createGain();f.type="bandpass";f.frequency.value=380;f.Q.value=1.3;g.gain.value=.012;   // angin tipis
   lfo(.045,.011,g.gain);s.connect(f).connect(g).connect(bus);s.start()}
  [[55,"sine",.05],[82.41,"triangle",.025],[110.2,"sine",.03],[164.8,"sine",.012]].forEach(([fr,ty,v],i)=>{   // dengung rendah (Am)
    const o=ctx.createOscillator(),g=ctx.createGain(),f=ctx.createBiquadFilter();o.type=ty;o.frequency.value=fr*(1+(i-1.5)*.0015);
    f.type="lowpass";f.frequency.value=520;g.gain.value=v;lfo(.04+i*.017,v*.6,g.gain);o.connect(f).connect(g).connect(bus);o.start()});
  scheduleChime();
}
function startFire(){
  fireWanted=true;if(fireOn||!ctx)return;fireOn=true;
  const s=noise(),f=ctx.createBiquadFilter(),g=ctx.createGain();f.type="lowpass";f.frequency.value=300;g.gain.value=.016;   // gemuruh api yang lembut
  s.connect(f).connect(g).connect(master);s.start();
  (function pop(){setTimeout(()=>{
    if(on()&&Math.random()<.55){const f0=900+Math.random()*1300;burst("bandpass",f0,.9,.05+Math.random()*.06,.012+Math.random()*.02,0,f0*.55)}
    pop()},160+Math.random()*900)})();
}

/* ---------- kontrol ---------- */
function unlock(){
  if(!enabled)return;const c=ensure();if(!c)return;
  if(c.state==="suspended")c.resume();
  startAmbient();if(fireWanted)startFire();
}
["click","keydown","touchend"].forEach(e=>addEventListener(e,unlock,true));
export function setSound(v){
  enabled=!!v;try{localStorage.setItem(KEY,enabled?"1":"0")}catch(e){}paintBtns();
  if(enabled){unlock();if(master)master.gain.setTargetAtTime(.85,ctx.currentTime,.3)}
  else if(master)master.gain.setTargetAtTime(0,ctx.currentTime,.12);
}
export const soundOn=()=>enabled;
btns.forEach(b=>b.addEventListener("click",e=>{e.stopPropagation();setSound(!enabled);if(enabled)sfx.click()}));
paintBtns();

/* ---------- efek ---------- */
export function tick(f0,f1,v){tone(f0,f1,.2,"sine",Math.min(.09,v*1.3))}   // kompatibel dengan pemanggil lama
export const sfx={
  hover:()=>tone(900,1100,.05,"sine",.018),
  click:()=>tone(520,780,.12,"triangle",.05),
  open:()=>tone(480,900,.2,"sine",.055),
  back:()=>tone(520,260,.18,"triangle",.045),
  sprout(){tone(210,640,.42,"triangle",.07);tone(320,840,.36,"sine",.05,.08);[880,1175,1568].forEach((f,i)=>tone(f,f*1.01,.5,"sine",.022,.18+i*.09))},
  whoosh:(dur=2,vol=.08)=>swell("bandpass",250,1600,.7,dur,vol),
  fire:startFire,
  rise(){   // pulau bangkit: deru rendah, gelombang naik, percikan
    swell("lowpass",150,420,1,6.5,.2);tone(38,82,6.2,"sine",.14,0,.4);
    swell("bandpass",350,1100,.8,5,.045,.4);burst("bandpass",1200,.9,.5,.12,.6);burst("bandpass",1000,.9,.6,.07,1.9);
  },
  stone(i=0){tone(120+i*6,45,.28,"sine",.18);burst("lowpass",700,.7,.09,.12);burst("highpass",2200,.5,.05,.04,.01)},
  step(){tone(95,55,.14,"sine",.07);burst("lowpass",500,.6,.05,.04)},
  crack(){[0,.05,.11].forEach(d=>burst("highpass",2800,.7,.04,.10,d));tone(90,50,.2,"sine",.1)},
  splash(v=1){burst("bandpass",1700,.9,.45,.14*v);burst("highpass",4200,.6,.25,.05*v);tone(160,70,.3,"sine",.08*v)},
  rumble(dur=5,vol=.9){swell("lowpass",90,50,1,dur,vol*.5);tone(46,28,dur,"sine",vol*.35,0,.5);burst("lowpass",800,.8,.9,.2*vol,.3)},
  ignite(){[440,659.25,880,1318.5].forEach((f,i)=>tone(f,f*.995,1.7,"sine",.05,i*.12+(i>2?.1:0),.02));pad([220,277.18,329.63],3.2,.03)},
  star(){tone(880,1320,.5,"sine",.03);tone(1320,1760,.7,"sine",.02,.06)},
  arrive(){pad([220,277.18,329.63,493.88],4.5,.04);tone(880,880,2.4,"sine",.03,.4,.05)}
};

/* ---- suara khas tiap suasana: jangkrik di malam, kicau burung di senja (jarang) dan fajar (ramai) ---- */
let ambTimers=[],ambKind="";
function setAmbience(kind){
  ambKind=kind;ambTimers.forEach(clearTimeout);ambTimers=[];const k=kind;
  const loop=(delay,fn)=>{(function next(){ambTimers.push(setTimeout(()=>{if(ambKind!==k)return;if(on())fn();next()},delay()))})()};
  if(kind==="night")loop(()=>500+Math.random()*1100,()=>{const f=4200+Math.random()*500;for(let i=0;i<3;i++)tone(f,f*.99,.045,"sine",.005,i*.07,.004)});
  else loop(()=>(kind==="dawn"?1400:2400)+Math.random()*3500,()=>{const n=2+Math.floor(Math.random()*4),b=2200+Math.random()*1800;for(let i=0;i<n;i++){const f=b*(1+(Math.random()-.4)*.35);tone(f,f*(1.1+Math.random()*.4),.08+Math.random()*.05,"sine",.012,i*.11,.01)}});
}
document.addEventListener("zp-preset",e=>setAmbience({malam:"night",senja:"dusk",fajar:"dawn"}[e.detail]||"night"));
