/* Lentera berkerangka: dasar, tiang, kerangka empat sudut, kaca hangat, atap piramida, dan ujung kecil.
   Dipakai bersama oleh lentera platform dan lampu jembatan agar gayanya serasi.
   Kerangka digabung jadi satu geometri (satu mesh) supaya ringan. */
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function lanternGeo(post=.55){
  const parts=[],add=(g,x,y,z)=>{g.translate(x,y,z);parts.push(g)};
  add(new THREE.BoxGeometry(.46,.1,.46),0,.05,0);                         // alas
  add(new THREE.CylinderGeometry(.085,.115,post,10),0,.1+post/2,0);        // tiang
  const y0=.1+post;
  add(new THREE.BoxGeometry(.38,.07,.38),0,y0+.035,0);                     // kerah penopang
  const gy=y0+.07+.25;                                                    // pusat kaca
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sz])=>add(new THREE.BoxGeometry(.05,.5,.05),sx*.17,gy,sz*.17));
  add(new THREE.BoxGeometry(.46,.055,.46),0,gy+.25+.028,0);
  const roof=new THREE.ConeGeometry(.36,.3,4);roof.rotateY(Math.PI/4);add(roof,0,gy+.25+.055+.15,0);
  add(new THREE.ConeGeometry(.045,.12,6),0,gy+.25+.055+.3+.06,0);
  const metal=mergeGeometries(parts);parts.forEach(p=>p.dispose());
  const glass=new THREE.BoxGeometry(.3,.5,.3);glass.translate(0,gy,0);
  return{metal,glass,glowY:gy};
}
export const metalMaterial=()=>new THREE.MeshStandardMaterial({color:0x17171c,roughness:.55,metalness:.6});
