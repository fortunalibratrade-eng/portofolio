import * as THREE from 'three';

export const $=s=>document.querySelector(s);
export const V3=THREE.Vector3, UP=new THREE.Vector3(0,1,0);
export const coarse=matchMedia("(pointer:coarse)").matches;
export const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
