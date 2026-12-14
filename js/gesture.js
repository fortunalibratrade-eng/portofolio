import * as THREE from 'three';
import {renderer, camera, controls} from './scene.js';
import {state, goBack} from './nav.js';
import {$} from './util.js';

/* Kontrol tangan, fase 1.
   Telapak terbuka = putar kamera (dorong/tarik tangan = zoom) · cubit jempol+telunjuk = klik · kepalan 0,7 dtk = kembali satu langkah.
   Video diproses di perangkat, tidak dikirim ke mana pun. Butuh HTTPS atau localhost. */
const BASE="https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
const MODEL="https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

class OneEuro{ // filter penghalus: diam = stabil, gerak cepat = tetap responsif
  constructor(mc=1.4,beta=7){this.mc=mc;this.beta=beta;this.x=null;this.dx=0;this.t=0}
  a(c,dt){return 1/(1+1/(2*Math.PI*c)/dt)}
  f(v,t){if(this.x===null){this.x=v;this.t=t;return v}
    const dt=Math.max(.001,t-this.t);this.t=t;
    this.dx+=this.a(1,dt)*((v-this.x)/dt-this.dx);
    this.x+=this.a(this.mc+this.beta*Math.abs(this.dx),dt)*(v-this.x);return this.x}
  reset(){this.x=null}
}
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const fCx=new OneEuro(),fCy=new OneEuro(),fPx=new OneEuro(1,4),fPy=new OneEuro(1,4),fSz=new OneEuro(.8,2);
const st={pinch:false,fist:0,cool:0,prev:null,r0:0,s0:0,hist:[]};
let on=false,lm=null,stream=null,raf=0,lastT=-1;
const video=$("#hand-video"),panel=$("#hand-panel"),status=$("#hand-status"),cur=$("#hand-cursor"),btn=$("#b-hand");
const say=t=>status.textContent=t;

async function start(){
  if(!window.isSecureContext){panel.classList.remove("hide");say("Kamera butuh HTTPS atau localhost. Buka lewat http://localhost:PORT, bukan 0.0.0.0");setTimeout(()=>panel.classList.add("hide"),7000);return}
  btn.disabled=true;say("Memuat modul tangan…");panel.classList.remove("hide");
  try{
    const {HandLandmarker,FilesetResolver}=await import(BASE+"/vision_bundle.mjs");
    const fs=await FilesetResolver.forVisionTasks(BASE+"/wasm");
    const mk=d=>HandLandmarker.createFromOptions(fs,{baseOptions:{modelAssetPath:MODEL,delegate:d},runningMode:"VIDEO",numHands:1});
    try{lm=await mk("GPU")}catch(e){lm=await mk("CPU")}
    say("Meminta izin kamera…");
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:640,height:480},audio:false});
    video.srcObject=stream;await video.play();
    on=true;btn.textContent="Tangan: nyala";say("Angkat satu tangan ke kamera");loop();
  }catch(e){
    console.warn(e);stop();
    panel.classList.remove("hide");
    say(e&&e.name==="NotAllowedError"?"Izin kamera ditolak":e&&e.name==="NotFoundError"?"Kamera tidak ditemukan":"Gagal memuat modul tangan: "+String(e&&e.message||e).slice(0,70));
    setTimeout(()=>panel.classList.add("hide"),6000);
  }
  btn.disabled=false;
}
function stop(){
  on=false;cancelAnimationFrame(raf);
  if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;
  if(lm){try{lm.close()}catch(e){}lm=null}
  [fCx,fCy,fPx,fPy,fSz].forEach(f=>f.reset());st.prev=null;st.pinch=false;st.fist=0;st.hist=[];
  cur.classList.add("hide");panel.classList.add("hide");btn.textContent="Tangan: mati";
}
btn.onclick=()=>on?stop():start();

function loop(){
  if(!on)return;raf=requestAnimationFrame(loop);
  if(video.readyState<2||video.currentTime===lastT)return;lastT=video.currentTime;
  const now=performance.now(),r=lm.detectForVideo(video,now),h=r.landmarks&&r.landmarks[0];
  if(!h){st.prev=null;cur.classList.add("hide");say("Tangan tidak terlihat");return}
  use(h,now/1000);
}

function use(h,t){
  const d=(a,b)=>Math.hypot(h[a].x-h[b].x,h[a].y-h[b].y);
  const size=fSz.f(d(0,9)||.1,t);
  const ext=[[8,5],[12,9],[16,13],[20,17]].filter(([tip,m])=>d(tip,0)>d(m,0)*1.55).length;
  const pr=d(4,8)/size;
  st.pinch=st.pinch?pr<.5:pr<.3;
  const open=ext>=4&&!st.pinch,fist=ext===0&&pr>.5;

  // kursor dari ujung telunjuk (dicerminkan, dengan margin agar tepi layar terjangkau)
  const nx=clamp((1-h[8].x-.12)/.76,0,1),ny=clamp((h[8].y-.1)/.7,0,1);
  const x=fCx.f(nx,t)*innerWidth,y=fCy.f(ny,t)*innerHeight;
  cur.classList.remove("hide");cur.style.transform=`translate(${x}px,${y}px)`;
  const el=document.elementFromPoint(x,y);
  cur.classList.toggle("over",!!(el&&el.closest("button,a")));
  st.hist.push([x,y]);if(st.hist.length>6)st.hist.shift();

  // cubit = klik (pakai posisi beberapa frame lalu supaya tidak meleset saat jari menutup)
  if(st.pinch&&!cur.classList.contains("pinch")){click(...st.hist[0])}
  cur.classList.toggle("pinch",st.pinch);

  // telapak terbuka = orbit + zoom
  const px=fPx.f(1-(h[0].x+h[5].x+h[9].x+h[17].x)/4,t),py=fPy.f((h[0].y+h[5].y+h[9].y+h[17].y)/4,t);
  if(open){
    const off=camera.position.clone().sub(controls.target),sp=new THREE.Spherical().setFromVector3(off);
    if(st.prev){
      state.fly.on=false;
      sp.theta-=(px-st.prev[0])*3.4;
      sp.phi=clamp(sp.phi-(py-st.prev[1])*2.6,.25,controls.maxPolarAngle);
      const ratio=size/st.s0,e=ratio>1.12?ratio/1.12:ratio<.88?ratio/.88:1;
      sp.radius=clamp(sp.radius+(st.r0/Math.pow(e,1.4)-sp.radius)*.12,controls.minDistance,controls.maxDistance);
      off.setFromSpherical(sp);camera.position.copy(controls.target).add(off);
    }else{st.r0=sp.radius;st.s0=size}
    st.prev=[px,py];
  }else st.prev=null;

  // kepalan ditahan = kembali
  st.fist=fist?st.fist+(t-(st.tl||t)):0;st.tl=t;
  if(st.fist>.7&&t>st.cool){st.cool=t+1.3;st.fist=0;goBack()}
  say(st.pinch?"Cubit: klik":open?"Telapak: putar / zoom":fist?`Kepalan: kembali ${Math.round(clamp(st.fist/.7,0,1)*100)}%`:"Siap");
}

function click(x,y){
  const el=document.elementFromPoint(x,y),b=el&&el.closest("button,a");
  if(b){b.click();return}
  const o={clientX:x,clientY:y,bubbles:true,pointerId:1,pointerType:"mouse"},c=renderer.domElement;
  c.dispatchEvent(new PointerEvent("pointerdown",o));c.dispatchEvent(new PointerEvent("pointerup",o));
}
