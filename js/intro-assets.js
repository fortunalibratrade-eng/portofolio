/* Aset 3D untuk intro sinematik: pulau karang + gerbang batu + jembatan modular berlengkung.
   Semua prosedural (tanpa file eksternal). Tata letak mengikuti gambar acuan:
   pulau besar & tinggi di kanan-belakang (+X, -Z), jembatan pendek menurun ke tepi platform. */
import * as THREE from 'three';
import {mergeGeometries, mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {scene,glow,GLOW,shade} from './scene.js';
import {masonry,fbm} from './textures.js';
import {Q} from './quality.js';
import {V3} from './util.js';
import {lanternGeo, metalMaterial} from './lantern.js';
import {GATE_DEG, LAND_DEG} from './layout.js';

const rad=d=>d*Math.PI/180;
export const DIR=new V3(Math.cos(rad(GATE_DEG)),0,Math.sin(rad(GATE_DEG)));            // dari pusat menuju gerbang
export const LAND=new V3(Math.cos(rad(LAND_DEG))*15,0,Math.sin(rad(LAND_DEG))*15);      // titik pendaratan di tepi platform
export const GATE_DIST=58,ISL_SCALE=1.7,WATER_Y=-11.3,PLATEAU_Y=-7.0,DECK_TOP0=-6.8,DECK_TOP1=-9.75,N_SEG=16;
export const G=DIR.clone().multiplyScalar(GATE_DIST);
export const INW=LAND.clone().sub(G).setY(0).normalize();   // arah jembatan (gerbang → platform); gerbang menghadap ke sini

function streakTex(){
  const c=document.createElement("canvas");c.width=64;c.height=256;const x=c.getContext("2d");
  for(let i=0;i<46;i++){
    const a=.25+Math.random()*.6,g=x.createLinearGradient(0,0,0,256);
    g.addColorStop(0,`rgba(255,255,255,${a})`);g.addColorStop(.5,`rgba(210,235,255,${a*.6})`);g.addColorStop(1,`rgba(255,255,255,${a})`);
    x.fillStyle=g;x.fillRect(Math.random()*64,0,1+Math.random()*2.5,256);
  }
  x.globalCompositeOperation="destination-in";const m=x.createLinearGradient(0,0,64,0);
  m.addColorStop(0,"rgba(0,0,0,0)");m.addColorStop(.25,"rgba(0,0,0,1)");m.addColorStop(.75,"rgba(0,0,0,1)");m.addColorStop(1,"rgba(0,0,0,0)");
  x.fillStyle=m;x.fillRect(0,0,64,256);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t;
}
// Balok bersudut membulat (kualitas Sedang/Tinggi) dengan UV berskala dunia menurut arah normal, jadi susunan batu tidak melar
function rbox(w,h,d,S=2.4,r=.06){
  const g=Q.round>0?new RoundedBoxGeometry(w,h,d,Q.round,Math.min(r,w*.45,h*.45,d*.45)):new THREE.BoxGeometry(w,h,d);
  const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));
    if(ax>=ay&&ax>=az)uv.setXY(i,p.getZ(i)/S,p.getY(i)/S);else if(ay>=az)uv.setXY(i,p.getX(i)/S,p.getZ(i)/S);else uv.setXY(i,p.getX(i)/S,p.getY(i)/S)}
  return g;
}
const sbox=(w,h,d,S=2.4)=>rbox(w,h,d,S,S<2?.03:.06);
const nz=(x,y,z)=>Math.sin(x*1.3+Math.sin(y*1.7+z))*Math.cos(z*1.1+Math.sin(x*.9))*.5+Math.sin(y*2.1+x*.7)*Math.cos(z*1.9)*.25;
function rockGeo(r,top,seed,det){
  let g=new THREE.IcosahedronGeometry(r,det);g.deleteAttribute("normal");g.deleteAttribute("uv");g=mergeVertices(g,1e-4);   // titik bersama -> normal halus
  const p=g.attributes.position,v=new V3(),col=new Float32Array(p.count*3),c=new THREE.Color(),moss=new THREE.Color(.11,.17,.08);
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);
    const n=nz(v.x*.32+seed,v.y*.32,v.z*.32+seed)+.45*nz(v.x*.9,v.y*.9+seed,v.z*.9)+.12*nz(v.x*2.4,v.y*2.4,v.z*2.4+seed);
    v.multiplyScalar(1+n*.22);v.y*=.62;if(v.y>top)v.y=top+(v.y-top)*.04;p.setXYZ(i,v.x,v.y,v.z);
  }
  g.computeVertexNormals();
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);const st=fbm(v.x*.18+seed,v.z*.18,seed,4),k=.78+.34*st+.12*(Math.sin(v.y*2.6+st*5)*.5+.5);   // lapisan batuan (strata)
    c.setRGB(.30*k,.28*k,.26*k);if(top<50&&v.y>top-.35)c.lerp(moss,.55);if(v.y<1.3)c.multiplyScalar(.62);               // dataran berlumut, dasar basah
    col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;
  }
  g.setAttribute("color",new THREE.BufferAttribute(col,3));return g;
}

export function buildIsland(){
  const M=masonry({seed:21,rows:5,tint:[152,134,108],moss:.35}),stone=new THREE.MeshStandardMaterial({map:M.map,normalMap:M.normalMap,roughnessMap:M.roughnessMap,roughness:1,normalScale:new THREE.Vector2(1.2,1.2)});
  const rock=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96,metalness:0});
  const S=ISL_SCALE,TOP=3.6,FINAL_Y=PLATEAU_Y-TOP*S,HIDDEN_Y=FINAL_Y-24,WL=(WATER_Y-FINAL_Y)/S;   // WL: tinggi garis air dalam koordinat lokal pulau
  const isl=new THREE.Group();isl.position.set(G.x,HIDDEN_Y,G.z);isl.scale.setScalar(S);scene.add(isl);
  const rockMesh=new THREE.Mesh(rockGeo(10.5,TOP,1.7,Q.rock),rock);isl.add(rockMesh);
  [[13.5,.4,2.6,3.1],[-12,1.1,3.2,5.3],[4,15,2.3,7.7],[-6,-13,2.8,9.1],[11,-9,2.1,2.2]].forEach(([x,z,r,s])=>{
    const b=new THREE.Mesh(rockGeo(r,99,s,Math.max(6,Q.rock-8)),rock);b.position.set(x,WL+.2,z);isl.add(b)});

  // gerbang: pilar, lengkung dari balok-balok (voussoir), kornis, tangga, dan dua obor
  const gate=new THREE.Group();gate.position.y=TOP;gate.rotation.y=Math.atan2(INW.x,INW.z);isl.add(gate);
  const add=(geo,x,y,z,rz=0)=>{const m=new THREE.Mesh(geo,stone);m.position.set(x,y,z);m.rotation.z=rz+(rz===0?(Math.random()-.5)*.01:0);gate.add(m);return m};   // jitter kecil: terlihat dipahat tangan
  const pillar=sbox(1.7,7.2,1.9),base=sbox(2.4,.9,2.5),cap=sbox(2.2,.7,2.3);
  [-1,1].forEach(s=>{add(pillar,s*3.4,3.6,0);add(base,s*3.4,.45,0);add(cap,s*3.4,7.5,0)});
  const vous=sbox(1,1.1,1.9),key=sbox(1.25,1.4,2.1),CY=7.85,R=3.4,NV=9;
  for(let i=0;i<NV;i++){const th=Math.PI*(i+.5)/NV;add(i===(NV-1)/2?key:vous,Math.cos(th)*R,CY+Math.sin(th)*R,0,th)}
  add(sbox(10.4,.8,2.5),0,12.1,0);add(sbox(9.2,.35,2.2),0,12.65,0);
  [-4,0,4].forEach(x=>add(sbox(1.2,.7,1.4),x,13.1,0));
  add(sbox(7.6,.35,2.2),0,.17,2.3);add(sbox(6.2,.35,1.5),0,.17,3.3);add(sbox(8.6,.35,2.6),0,-.1,2.8);
  const bowlMat=new THREE.MeshStandardMaterial({color:0x2b2623,roughness:.7,metalness:.4}),flames=[],lights=[];
  [-1,1].forEach(s=>{
    const px=s*6.1;
    const ped=new THREE.Mesh(new THREE.CylinderGeometry(.5,.72,1.5,10),stone);ped.position.set(px,.75,1.5);gate.add(ped);
    const bowl=new THREE.Mesh(new THREE.CylinderGeometry(.95,.55,.55,12),bowlMat);bowl.position.set(px,1.75,1.5);gate.add(bowl);
    const outer=glow(0xff8a2a,3.4,.85),inner=glow(0xffe2a0,1.7,.95);outer.position.set(px,2.4,1.5);inner.position.set(px,2.2,1.5);gate.add(outer,inner);
    const l=new THREE.PointLight(0xff9a3c,0,40,2);l.position.set(px,3,2.2);gate.add(l);flames.push({outer,inner});lights.push(l);
  });

  shade(isl);
  // air terjun kecil di tepi pulau: jalurnya mengikuti permukaan batu (diukur dengan raycast)
  isl.updateMatrixWorld(true);
  const rc=new THREE.Raycaster(),dn=new V3(0,-1,0);
  const surf=(lx,lz)=>{rc.set(new V3(G.x+lx*S,HIDDEN_Y+60,G.z+lz*S),dn);const h=rc.intersectObject(rockMesh)[0];return h?(h.point.y-HIDDEN_Y)/S:null};
  const streak=streakTex(),wfMat=new THREE.MeshBasicMaterial({map:streak,color:0xdff0ff,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false});
  const wa=1.08,dx=Math.cos(wa),dz=Math.sin(wa),tx=-dz,tz=dx;let rt=null,rb=null,foam=null;
  for(let r=6;r<=15;r+=.2){const y=surf(dx*r,dz*r);if(y===null)break;if(rt===null&&y<TOP-.9)rt=r;if(rt!==null&&y<=WL+.3){rb=r;break}}
  if(rt!==null&&rb!==null){
    const pos=[],uv=[],idx=[],ROWS=5,w=.9;
    for(let k=0;k<ROWS;k++){
      const r=rt+(rb-rt)*k/(ROWS-1),y=surf(dx*r,dz*r)??0,cx=dx*(r+.12),cz=dz*(r+.12);
      pos.push(cx-tx*w,y+.08,cz-tz*w,cx+tx*w,y+.08,cz+tz*w);uv.push(0,k/(ROWS-1)*2,1,k/(ROWS-1)*2);
      if(k)idx.push(2*k-2,2*k-1,2*k,2*k,2*k-1,2*k+1);
    }
    const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);
    isl.add(new THREE.Mesh(g,wfMat));
    foam=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW,color:0xe8f3ff,transparent:true,opacity:0,depthWrite:false}));
    foam.position.set(dx*(rb+.5),WL+.2,dz*(rb+.5));foam.scale.setScalar(4);isl.add(foam);
  }
  // kabut tipis di sekeliling kaki pulau
  const mist=[];
  for(let k=0;k<8;k++){
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW,color:0xc8d6e8,transparent:true,opacity:0,depthWrite:false}));
    const a=k/8*Math.PI*2,r=11+(k%3)*1.6,sz=9+(k%4)*1.6;s.position.set(Math.cos(a)*r,WL+.6,Math.sin(a)*r);s.scale.setScalar(sz);isl.add(s);mist.push({s,a,r,sz,ph:1+(k%3)*.4});
  }
  const sm=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
  let rise=0;
  return{isl,stone,flames,lights,
    setRise(k){
      rise=k;isl.position.y=HIDDEN_Y+(FINAL_Y-HIDDEN_Y)*k;
      wfMat.opacity=.8*sm((k-.7)/.3);if(foam)foam.material.opacity=.4*sm((k-.7)/.3);
      mist.forEach(m=>{m.s.material.opacity=.13*sm(k)});
    },
    tick(dt,t){   // animasi terus-menerus: air terjun mengalir, kabut melayang
      streak.offset.y=(streak.offset.y-dt*1.5)%1;
      if(foam)foam.scale.setScalar(4*(1+Math.sin(t*3)*.08));
      mist.forEach(m=>{const a=m.a+t*.02*m.ph;m.s.position.x=Math.cos(a)*m.r;m.s.position.z=Math.sin(a)*m.r;m.s.scale.setScalar(m.sz*(1+Math.sin(t*.4+m.a)*.06))});
    }};
}

// lengkung batu di bawah geladak; turun sampai di bawah permukaan air sehingga jembatan tampak bertumpu
function archGeo(seg,bottom){
  const hs=seg*.515,hw=seg*.38,sh=new THREE.Shape();
  sh.moveTo(-hs,bottom);sh.lineTo(hs,bottom);sh.lineTo(hs,-.35);sh.lineTo(-hs,-.35);sh.lineTo(-hs,bottom);
  const yc=-.65,ho=new THREE.Path();
  ho.moveTo(-hw,bottom+.01);ho.lineTo(-hw,yc-hw);ho.absarc(0,yc-hw,hw,Math.PI,0,true);ho.lineTo(hw,bottom+.01);ho.lineTo(-hw,bottom+.01);
  sh.holes.push(ho);
  const g=new THREE.ExtrudeGeometry(sh,{depth:4,bevelEnabled:false,curveSegments:10});g.translate(0,0,-2);
  const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/2.4,uv.getY(i)/2.4);
  return g;
}

export function buildBridge(stone){
  const group=new THREE.Group();scene.add(group);
  const s0=G.clone().addScaledVector(INW,6.4*ISL_SCALE),s1=LAND.clone();
  const len=Math.hypot(s1.x-s0.x,s1.z-s0.z),seg=len/N_SEG,yaw=Math.atan2(-INW.z,INW.x);
  const qYaw=new THREE.Quaternion().setFromAxisAngle(new V3(0,1,0),yaw),qPitch=new THREE.Quaternion().setFromAxisAngle(new V3(0,0,1),-Math.atan((DECK_TOP0-DECK_TOP1)/len));
  const deckG=sbox(seg*1.03,.7,4.8);
  // pagar: kepala pagar + rel bawah + empat baluster, digabung jadi satu geometri per sisi
  const rp=[],rb=(w,h,d,x,y,z)=>{const g=sbox(w,h,d,1.6);g.translate(x,y,z);rp.push(g)};
  rb(seg*1.03,.14,.3,0,1.12,0);rb(seg*1.03,.14,.3,0,.42,0);for(let j=0;j<4;j++)rb(.12,.7,.12,(j-1.5)*seg/4,.77,0);
  const railG=mergeGeometries(rp);rp.forEach(g=>g.dispose());
  const LG=lanternGeo(.55),metalM=metalMaterial(),lampM=new THREE.MeshBasicMaterial({color:0xffc66b});
  const LAMP_U=[1,3,5,7,9,11,13].map(k=>k/14);   // 7 pasang: simetris, jarak merata, kiri dan kanan berpasangan
  const pt=(u,lift=0)=>new V3(s0.x+(s1.x-s0.x)*u,DECK_TOP0+(DECK_TOP1-DECK_TOP0)*u+lift,s0.z+(s1.z-s0.z)*u);
  const segs=[];
  for(let i=0;i<N_SEG;i++){
    const u=(i+.5)/N_SEG,g=new THREE.Group(),home=pt(u,-.35);
    const put=(geo,mat,x,y,z)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);g.add(o)};
    put(deckG,stone,0,0,0);put(railG,stone,0,0,2.15);put(railG,stone,0,0,-2.15);
    put(archGeo(seg,-12.6-home.y),stone,0,0,0);
    LAMP_U.forEach(lu=>{
      if(Math.floor(lu*N_SEG)!==i)return;const xo=(lu*N_SEG-i-.5)*seg;
      [-1,1].forEach(s=>{
        put(LG.metal,metalM,xo,1.19,s*2.15);put(LG.glass,lampM,xo,1.19,s*2.15);
        const gl=glow(0xffb347,2.2,.55);gl.position.set(xo,1.19+LG.glowY,s*2.15);g.add(gl);
      });
    });
    g.quaternion.copy(qYaw).multiply(qPitch);g.position.copy(home).setY(home.y-40);   // tersembunyi di bawah air sampai dimunculkan
    group.add(g);segs.push({g,home,u,shown:false});
  }
  shade(group);
  return{group,segs,pt,s0,s1,
    dispose(){
      scene.remove(group);
      group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&o.material!==stone)o.material.dispose()});
      segs.length=0;
    }};
}
