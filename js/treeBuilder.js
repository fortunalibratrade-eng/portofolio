import * as THREE from 'three';
import {scene, glow} from './scene.js';
import {coreMat} from './environment.js';
import {V3} from './util.js';

/* ====================== INTI ====================== */
export const core=new THREE.Group();scene.add(core);
export const seed=new THREE.Mesh(new THREE.SphereGeometry(1.1,48,32),coreMat);seed.userData={t:"core"};
export const aura=glow(0xe8a23a,9,.55);
export const cage=new THREE.Mesh(new THREE.IcosahedronGeometry(1.7,1),new THREE.MeshBasicMaterial({color:0xffffff,wireframe:true,transparent:true,opacity:.12}));cage.userData={t:"core"};
core.add(seed,aura,cage);
export const targets=[seed,cage];
/* ====================== AKAR ORGANIK ====================== */
const barkMat=c=>new THREE.MeshStandardMaterial({color:0x2c2018,roughness:.92,metalness:0,emissive:c,emissiveIntensity:.22});
export function taperedTube(curve,segs,r0,r1,rad=8){
  const g=new THREE.TubeGeometry(curve,segs,1,rad,false),p=g.attributes.position,c=new V3(),v=new V3();
  for(let i=0;i<=segs;i++){const t=i/segs;curve.getPointAt(t,c);
    const r=THREE.MathUtils.lerp(r0,r1,Math.pow(t,.75))*(1+.14*Math.sin(t*17+r0*50));
    for(let j=0;j<=rad;j++){const k=i*(rad+1)+j;v.fromBufferAttribute(p,k).sub(c).multiplyScalar(r).add(c);p.setXYZ(k,v.x,v.y,v.z)}}
  g.computeBoundingSphere();return g;
}
export function safeCurve(pts){const o=[];pts.forEach((p,i)=>{const q=p.clone();if(o.length&&o[o.length-1].distanceTo(q)<.05){q.x+=.08*(i+1);q.y+=.08*(i+1)}o.push(q)});return new THREE.CatmullRomCurve3(o)}
export const roots=[];
export function addRoot(parent,curve,segs,r0,r1,color,speed,off,prog0=0){
  const g=taperedTube(curve,segs,r0,r1),total=g.index.count;g.setDrawRange(0,0);
  const mesh=new THREE.Mesh(g,barkMat(color));parent.add(mesh);
  const pulse=glow(color,r0>.1?1.5:1,.95);pulse.visible=false;parent.add(pulse);
  const rec={mesh,curve,total,p:prog0,target:1,pulse,speed,off};roots.push(rec);return rec;
}
