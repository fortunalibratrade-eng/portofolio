/* Lentera berkerangka: dasar, tiang, kerangka empat sudut, kaca hangat, atap piramida, dan ujung kecil.
   Dipakai bersama oleh lentera platform dan lampu jembatan agar gayanya serasi.
   Kerangka digabung jadi satu geometri (satu mesh) supaya ringan. */
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function lanternGeo(post=.55){
  const parts=[],add=(g,x,y,z)=>{g.translate(x,y,z);parts.push(g)};
  add(new THREE.BoxGeometry(.34,.08,.34),0,.04,0);
  add(new THREE.CylinderGeometry(.06,.08,post,8),0,.08+post/2,0);
  const y0=.08+post;
  add(new THREE.BoxGeometry(.3,.06,.3),0,y0+.03,0);
  const gy=y0+.06+.23;                                   // pusat kaca
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sz])=>add(new THREE.BoxGeometry(.045,.46,.045),sx*.15,gy,sz*.15));
  add(new THREE.BoxGeometry(.38,.05,.38),0,gy+.23+.025,0);
  const roof=new THREE.ConeGeometry(.3,.26,4);roof.rotateY(Math.PI/4);add(roof,0,gy+.23+.05+.13,0);
  add(new THREE.ConeGeometry(.04,.1,6),0,gy+.23+.05+.26+.05,0);
  const metal=mergeGeometries(parts);parts.forEach(p=>p.dispose());
  const glass=new THREE.BoxGeometry(.26,.44,.26);glass.translate(0,gy,0);
  return{metal,glass,glowY:gy};
}
export const metalMaterial=()=>new THREE.MeshStandardMaterial({color:0x17171c,roughness:.55,metalness:.6});
