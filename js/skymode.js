/* Mode "Langit malam": kamera berdiri di tepi platform dan menengadah; seret untuk melihat ke segala arah.
   Garis dan nama rasi muncul (Aries paling terang); penggeser waktu memutar langit agar rasi lain terbit dan terbenam. */
import {camera,controls} from './scene.js';
import {intro} from './intro.js';
import {state,goHome} from './nav.js';
import {sfx} from './audio.js';
import {$,V3} from './util.js';
import {setSkyHours,setSkyMode} from './sky.js';

export const skyMode={active:false,busy:false};
const btn=$("#b-sky"),ui=$("#sky-ui"),slider=$("#sky-time"),lab=$("#sky-time-l"),playBtn=$("#sky-play");
const EYE=new V3(0,-5.5,12),PITCH=22*Math.PI/180;
let anim=null,saved=null,playing=false;
const eio=x=>{x=Math.min(1,Math.max(0,x));return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2};
const angLerp=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;
const aimOf=(p,t)=>{const d=t.clone().sub(p),L=d.length();d.divideScalar(L);return{yaw:Math.atan2(d.x,-d.z),pitch:Math.asin(d.y),dist:L}};
const setView=(p,yaw,pitch,dist)=>{camera.position.copy(p);controls.target.set(p.x+Math.sin(yaw)*Math.cos(pitch)*dist,p.y+Math.sin(pitch)*dist,p.z-Math.cos(yaw)*Math.cos(pitch)*dist)};

function begin(toPos,toYaw,toPitch,toDist,entering){
  const a=aimOf(camera.position,controls.target);
  anim={t:0,dur:2.4,entering,from:{pos:camera.position.clone(),yaw:a.yaw,pitch:a.pitch,dist:a.dist},to:{pos:toPos,yaw:toYaw,pitch:toPitch,dist:toDist}};
  skyMode.busy=true;controls.enabled=false;
}
function enter(){
  if(skyMode.active||skyMode.busy||intro.active)return;
  if(state.path.length||state.file)goHome();
  state.fly.on=false;sfx.open();
  saved={pos:state.sprouted?new V3(0,5.5,34):new V3(0,8.6,55),tgt:new V3()};
  document.body.classList.add("sky");setSkyMode(true);
  controls.minDistance=.05;controls.maxDistance=1e5;controls.minPolarAngle=Math.PI*.44;controls.maxPolarAngle=Math.PI*.97;
  begin(EYE.clone(),0,PITCH,.1,true);
}
function exit(){
  if((!skyMode.active&&!anim)||(skyMode.busy&&!anim.entering))return;
  sfx.back();playing=false;playBtn.textContent="Putar otomatis";ui.classList.add("hide");setSkyMode(false);
  controls.maxDistance=1e5;controls.enabled=false;skyMode.active=false;
  const a=aimOf(saved.pos,saved.tgt);begin(saved.pos.clone(),a.yaw,a.pitch,a.dist,false);
}
export function updateSkyMode(dt){
  if(playing){const v=+slider.value+dt*.4;slider.value=v>12?-12:v;onSlide()}
  if(!anim)return;
  anim.t+=dt;const e=eio(anim.t/anim.dur),f=anim.from,to=anim.to;
  setView(new V3().lerpVectors(f.pos,to.pos,e),angLerp(f.yaw,to.yaw,e),f.pitch+(to.pitch-f.pitch)*e,f.dist*Math.pow(to.dist/f.dist,e));
  if(anim.t<anim.dur)return;
  if(anim.entering){
    controls.maxDistance=.5;controls.enableZoom=false;controls.enablePan=false;controls.rotateSpeed=-.5;controls.enabled=true;
    skyMode.active=true;ui.classList.remove("hide");btn.textContent="Keluar dari langit";
  }else{
    document.body.classList.remove("sky");btn.textContent="Langit malam";
    controls.minDistance=6;controls.maxDistance=60;controls.minPolarAngle=0;controls.maxPolarAngle=Math.PI*.52;controls.rotateSpeed=.7;controls.enableZoom=true;controls.enabled=true;
    camera.position.copy(saved.pos);controls.target.copy(saved.tgt);
  }
  skyMode.busy=false;anim=null;
}
function onSlide(){const v=+slider.value;setSkyHours(v);lab.textContent=Math.abs(v)<.05?"Aries terbit":(v>0?"+":"−")+Math.abs(v).toFixed(1)+" jam"}
slider.oninput=()=>{playing=false;playBtn.textContent="Putar otomatis";onSlide()};
playBtn.onclick=()=>{playing=!playing;playBtn.textContent=playing?"Jeda":"Putar otomatis"};
$("#sky-reset").onclick=()=>{playing=false;playBtn.textContent="Putar otomatis";slider.value=0;onSlide()};
$("#sky-exit").onclick=exit;
btn.onclick=()=>skyMode.active?exit():enter();
addEventListener("keydown",e=>{if(e.key==="Escape"&&(skyMode.active||skyMode.busy)){e.stopImmediatePropagation();exit()}},true);
document.addEventListener("zp-preset",e=>{const night=e.detail==="malam";btn.classList.toggle("hide",!night);if(!night&&skyMode.active)exit()});
