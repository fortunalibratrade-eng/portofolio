/* Menengadah ke langit tanpa mode atau sudut khusus: kamera tetap mengorbit seperti biasa; setelah mencapai horizon,
   menyeret lebih jauh ke atas memiringkan pandangan ke langit (dan sebaliknya). Penggeser waktu muncul sendiri saat menengadah. */
import {camera,controls,renderer} from './scene.js';
import {intro} from './intro.js';
import {state} from './nav.js';
import {$} from './util.js';
import {setSkySpeed} from './sky.js';

export const look={u:0};                     // sudut menengadah (radian), 0 = pandangan normal
const MAXU=82*Math.PI/180,dom=renderer.domElement,ptr=new Map();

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
}
// kecepatan gerak bintang: otomatis, dipilih lewat HUD (disimpan); hanya tampil di suasana Malam
const box=$("#sky-speed");let v0=30;try{v0=+(localStorage.getItem("zp-skyspeed")??30)}catch(e){}
const setSpeed=v=>{setSkySpeed(v);box.querySelectorAll("button").forEach(b=>b.classList.toggle("on",+b.dataset.v===v))};
box.querySelectorAll("button").forEach(b=>b.onclick=()=>{const v=+b.dataset.v;setSpeed(v);try{localStorage.setItem("zp-skyspeed",v)}catch(e){}});
setSpeed(v0);
document.addEventListener("zp-preset",e=>box.classList.toggle("hide",e.detail!=="malam"));
