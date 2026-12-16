/* Aset 3D untuk intro sinematik: pulau karang + gerbang batu + jembatan modular.
   Semua prosedural (tanpa file eksternal). Tata letak mengikuti sketsa:
   pulau & gerbang di kanan-belakang (+X, -Z), jembatan diagonal menuju tepi platform. */
import * as THREE from 'three';
import {scene,glow} from './scene.js';
import {V3} from './util.js';

export const DIR=new V3(Math.SQRT1_2,0,-Math.SQRT1_2);     // dari pusat menuju gerbang
export const INW=DIR.clone().negate();                      // dari gerbang menuju platform
export const GATE_DIST=48,WATER_Y=-11.3,PLATEAU_Y=-9.2,DECK_TOP0=-9.0,DECK_TOP1=-9.75,N_SEG=14;
export const G=DIR.clone().multiplyScalar(GATE_DIST);

function sandTex(){
  const S=256,c=document.createElement("canvas");c.width=c.height=S;const x=c.getContext("2d");
  x.fillStyle="#6f6150";x.fillRect(0,0,S,S);
  const rows=4,rh=S/rows,cols=3;
  for(let r=0;r<rows;r++){const off=(r%2)*S/6;for(let q=-1;q<=cols;q++){const sh=(Math.random()-.5)*28;
    x.fillStyle=`rgb(${(128+sh)|0},${(112+sh)|0},${(92+sh)|0})`;x.fillRect(q*S/cols+off+2,r*rh+2,S/cols-4,rh-4)}}
  for(let i=0;i<2600;i++){x.fillStyle=Math.random()>.5?"rgba(255,240,210,.05)":"rgba(0,0,0,.09)";x.fillRect(Math.random()*S,Math.random()*S,2,2)}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
// Box dengan UV berskala dunia, supaya susunan bata tidak melar pada balok panjang
function sbox(w,h,d,S=2.4){
  const g=new THREE.BoxGeometry(w,h,d),uv=g.attributes.uv,f=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
  for(let i=0;i<24;i++){const [a,b]=f[Math.floor(i/4)];uv.setXY(i,uv.getX(i)*a/S,uv.getY(i)*b/S)}
  return g;
}
const nz=(x,y,z)=>Math.sin(x*1.3+Math.sin(y*1.7+z))*Math.cos(z*1.1+Math.sin(x*.9))*.5+Math.sin(y*2.1+x*.7)*Math.cos(z*1.9)*.25;
function rockGeo(r,top,seed){
  const g=new THREE.IcosahedronGeometry(r,5),p=g.attributes.position,v=new V3();
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);
    const n=nz(v.x*.32+seed,v.y*.32,v.z*.32+seed)+.45*nz(v.x*.9,v.y*.9+seed,v.z*.9);
    v.multiplyScalar(1+n*.22);v.y*=.62;if(v.y>top)v.y=top+(v.y-top)*.04;
    p.setXYZ(i,v.x,v.y,v.z);
  }
  return g;
}

export function buildIsland(){
  const tex=sandTex(),stone=new THREE.MeshStandardMaterial({map:tex,bumpMap:tex,bumpScale:.7,roughness:.92,color:0xd9cdb6});
  const rock=new THREE.MeshStandardMaterial({color:0x4a4641,roughness:1,flatShading:true});
  const TOP=3.6,FINAL_Y=PLATEAU_Y-TOP,HIDDEN_Y=FINAL_Y-17;
  const isl=new THREE.Group();isl.position.set(G.x,HIDDEN_Y,G.z);scene.add(isl);
  isl.add(new THREE.Mesh(rockGeo(10.5,TOP,1.7),rock));
  [[13.5,.4,2.6,3.1],[-12,1.1,3.2,5.3],[4,15,2.3,7.7],[-6,-13,2.8,9.1],[11,-9,2.1,2.2]].forEach(([x,z,r,s])=>{
    const b=new THREE.Mesh(rockGeo(r,99,s),rock);b.position.set(x,2.1,z);isl.add(b)});

  // gerbang: pilar, lengkung dari balok-balok (voussoir), kornis, tangga, dan dua obor
  const gate=new THREE.Group();gate.position.y=TOP;gate.rotation.y=Math.atan2(INW.x,INW.z);isl.add(gate);
  const add=(geo,x,y,z,rz=0)=>{const m=new THREE.Mesh(geo,stone);m.position.set(x,y,z);m.rotation.z=rz;gate.add(m);return m};
  const pillar=sbox(1.7,7.2,1.9),base=sbox(2.4,.9,2.5),cap=sbox(2.2,.7,2.3);
  [-1,1].forEach(s=>{add(pillar,s*3.4,3.6,0);add(base,s*3.4,.45,0);add(cap,s*3.4,7.5,0)});
  const vous=sbox(1,1.1,1.9),key=sbox(1.25,1.4,2.1),CY=7.85,R=3.4,NV=9;
  for(let i=0;i<NV;i++){const th=Math.PI*(i+.5)/NV;add(i===(NV-1)/2?key:vous,Math.cos(th)*R,CY+Math.sin(th)*R,0,th)}
  add(sbox(10.4,.8,2.5),0,12.1,0);add(sbox(9.2,.35,2.2),0,12.65,0);
  [-4,0,4].forEach(x=>add(sbox(1.2,.7,1.4),x,13.1,0));
  add(sbox(7.6,.35,2.2),0,.17,2.3);add(sbox(6.2,.35,1.5),0,.17,3.3);
  const bowlMat=new THREE.MeshStandardMaterial({color:0x2b2623,roughness:.7,metalness:.4}),flames=[],lights=[];
  [-1,1].forEach(s=>{
    const px=s*6.1;
    const ped=new THREE.Mesh(new THREE.CylinderGeometry(.5,.72,1.5,10),stone);ped.position.set(px,.75,1.5);gate.add(ped);
    const bowl=new THREE.Mesh(new THREE.CylinderGeometry(.95,.55,.55,12),bowlMat);bowl.position.set(px,1.75,1.5);gate.add(bowl);
    const outer=glow(0xff8a2a,3.4,.85),inner=glow(0xffe2a0,1.7,.95);outer.position.set(px,2.4,1.5);inner.position.set(px,2.2,1.5);gate.add(outer,inner);
    const l=new THREE.PointLight(0xff9a3c,0,26,2);l.position.set(px,3,2.2);gate.add(l);flames.push({outer,inner});lights.push(l);
  });
  return{isl,stone,flames,lights,
    setRise(k){isl.position.y=HIDDEN_Y+(FINAL_Y-HIDDEN_Y)*k}};
}

export function buildBridge(stone){
  const group=new THREE.Group();scene.add(group);
  const s0=G.clone().addScaledVector(INW,6.4),s1=DIR.clone().multiplyScalar(15);
  const len=Math.hypot(s1.x-s0.x,s1.z-s0.z),seg=len/N_SEG,yaw=Math.atan2(-INW.z,INW.x);
  const qYaw=new THREE.Quaternion().setFromAxisAngle(new V3(0,1,0),yaw),qPitch=new THREE.Quaternion().setFromAxisAngle(new V3(0,0,1),-Math.atan((DECK_TOP0-DECK_TOP1)/len));
  const deckG=sbox(seg*1.03,.7,4.8),railG=sbox(seg*1.03,.9,.45),capG=sbox(seg*1.03,.18,.7),pierG=sbox(1.1,3,3.6);
  const postG=sbox(.2,.9,.2),lampG=new THREE.BoxGeometry(.4,.5,.4),roofG=new THREE.BoxGeometry(.56,.12,.56);
  const LAMP_U=[.08,.29,.5,.71,.92];   // simetris terhadap tengah jembatan, jarak merata, kiri dan kanan berpasangan
  const lampM=new THREE.MeshBasicMaterial({color:0xffc66b});
  const pt=(u,lift=0)=>new V3(s0.x+(s1.x-s0.x)*u,DECK_TOP0+(DECK_TOP1-DECK_TOP0)*u+lift,s0.z+(s1.z-s0.z)*u);
  const segs=[];
  for(let i=0;i<N_SEG;i++){
    const u=(i+.5)/N_SEG,g=new THREE.Group(),home=pt(u,-.35);
    const m=(geo,x,y,z)=>{const o=new THREE.Mesh(geo,stone);o.position.set(x,y,z);g.add(o)};
    m(deckG,0,0,0);[-1,1].forEach(s=>{m(railG,0,.8,s*2.15);m(capG,0,1.33,s*2.15)});
    if(i%2===0)m(pierG,0,-1.85,0);
    LAMP_U.forEach(lu=>{
      if(Math.floor(lu*N_SEG)!==i)return;const xo=(lu*N_SEG-i-.5)*seg;
      [-1,1].forEach(s=>{
        const post=new THREE.Mesh(postG,stone);post.position.set(xo,1.87,s*2.15);g.add(post);
        const l=new THREE.Mesh(lampG,lampM);l.position.set(xo,2.57,s*2.15);g.add(l);
        const rf=new THREE.Mesh(roofG,stone);rf.position.set(xo,2.88,s*2.15);g.add(rf);
        const gl=glow(0xffb347,2.2,.55);gl.position.set(xo,2.57,s*2.15);g.add(gl);
      });
    });
    g.quaternion.copy(qYaw).multiply(qPitch);g.position.copy(home).setY(home.y-40);   // tersembunyi di bawah air sampai dimunculkan
    group.add(g);segs.push({g,home,u,shown:false});
  }
  return{group,segs,pt,s0,s1,
    dispose(){
      scene.remove(group);
      group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&o.material!==stone)o.material.dispose()});
      segs.length=0;
    }};
}
