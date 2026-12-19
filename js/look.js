/* Menengadah ke langit tanpa mode atau sudut khusus: kamera tetap mengorbit seperti biasa; setelah mencapai horizon,
   menyeret lebih jauh ke atas memiringkan pandangan ke langit (dan sebaliknya). Penggeser waktu muncul sendiri saat menengadah. */
import {camera,controls,renderer} from './scene.js';
import {intro} from './intro.js';
import {state} from './nav.js';
import {$} from './util.js';
import {setSkyHours} from './sky.js';

export const look={u:0};                     // sudut menengadah (radian), 0 = pandangan normal
const MAXU=82*Math.PI/180,dom=renderer.domElement,ptr=new Map(),ui=$("#sky-ui"),slider=$("#sky-time"),lab=$("#sky-time-l"),playBtn=$("#sky-play");
let playing=false,shown=false;

// dy>0: seret ke bawah (kamera naik / pandangan turun); dy<0: seret ke atas (kamera turun sampai lantai, lalu pandangan naik)
export function lookDrag(dy){
  const atFloor=controls.getPolarAngle()>=controls.maxPolarAngle-.03;
  if((dy<0&&(atFloor||look.u>0))||(dy>0&&look.u>0))look.u=Math.min(MAXU,Math.max(0,look.u-dy*2*Math.PI/innerHeight*controls.rotateSpeed));
}
dom.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&e.button!==0)return;ptr.set(e.pointerId,e.clientY)},true);
dom.addEventListener("pointermove",e=>{
  if(!ptr.has(e.pointerId))return;const dy=e.clientY-ptr.get(e.pointerId);ptr.set(e.pointerId,e.clientY);
  if(ptr.size===1&&!intro.active&&controls.enabled)lookDrag(dy);
},true);
["pointerup","pointercancel","pointerleave"].forEach(ev=>dom.addEventListener(ev,e=>ptr.delete(e.pointerId),true));

export function applyLook(dt){
  if(intro.active||state.fly.on)look.u+=(0-look.u)*Math.min(1,dt*(intro.active?6:3.5));   // saat berpindah tampilan, pandangan kembali normal
  if(look.u>.002){camera.rotateX(look.u);camera.updateMatrixWorld(true)}
  const show=look.u>.14&&!intro.active;if(show!==shown){shown=show;ui.classList.toggle("hide",!show)}
  if(playing){const v=+slider.value+dt*.4;slider.value=v>12?-12:v;onSlide()}
}
function onSlide(){const v=+slider.value;setSkyHours(v);lab.textContent=Math.abs(v)<.05?"Aries terbit":(v>0?"+":"−")+Math.abs(v).toFixed(1)+" jam"}
slider.oninput=()=>{playing=false;playBtn.textContent="Putar otomatis";onSlide()};
playBtn.onclick=()=>{playing=!playing;playBtn.textContent=playing?"Jeda":"Putar otomatis"};
$("#sky-reset").onclick=()=>{playing=false;playBtn.textContent="Putar otomatis";slider.value=0;onSlide()};
