import * as THREE from 'three';
import {labelsEl, camera} from './scene.js';
import {sfx} from './audio.js';
import {$, V3} from './util.js';

/* ====================== LABEL DOM ====================== */
export const labels=[];
export function makeLabel(cls,html,world,color,onClick,opts={}){
  const el=document.createElement("button");el.className="lbl "+cls;el.style.setProperty("--c",color);el.innerHTML=html;
  el.addEventListener("click",e=>{e.stopPropagation();onClick()});el.addEventListener("pointerenter",()=>sfx.hover());
  labelsEl.append(el);
  const rec={el,world,alpha:opts.hidden?0:1,target:opts.hidden?0:1,min:opts.min||.8,max:opts.max||1.12,shown:-1,sub:!!opts.sub,far:!!opts.far};labels.push(rec);return rec;
}
const pv=new V3();
export function project(dt){
  const hw=innerWidth/2,hh=innerHeight/2;
  for(const L of labels){
    L.alpha+=(L.target-L.alpha)*Math.min(1,dt*7);
    pv.copy(L.world);const d=camera.position.distanceTo(pv);pv.project(camera);
    const vis=pv.z<1&&Math.abs(pv.x)<1.2&&Math.abs(pv.y)<1.2;
    const fade=L.far?1:THREE.MathUtils.clamp(1-(d-95)/35,0,1);
    const o=vis?+(L.alpha*fade).toFixed(2):0;
    if(o!==L.shown){L.shown=o;L.el.style.opacity=o;L.el.style.visibility=o<.02?"hidden":"visible";}
    if(!vis)continue;
    const s=THREE.MathUtils.clamp(28/Math.max(10,d),L.min*(innerWidth<720?.7:1),L.max);
    L.el.style.transform=`translate3d(${(pv.x*hw+hw).toFixed(1)}px,${(-pv.y*hh+hh).toFixed(1)}px,0) translate(-50%,-50%) scale(${s.toFixed(3)})`;
  }
}
