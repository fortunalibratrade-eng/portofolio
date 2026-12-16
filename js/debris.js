/* Efek partikel untuk intro: pecahan batu (InstancedMesh), percikan air, riak, dan kabut/debu.
   Semua objek di-pool (jumlah tetap), jadi tidak ada alokasi per frame dan seluruhnya bisa dibuang sekaligus. */
import * as THREE from 'three';
import {scene,GLOW} from './scene.js';
import {V3} from './util.js';

const WATER=-11.3;

export function createFX(stoneMat){
  const root=new THREE.Group();scene.add(root);let dead=false;

  // ---- pecahan batu ----
  const NC=90,chunks=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),stoneMat,NC),C=[];
  chunks.frustumCulled=false;chunks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);root.add(chunks);
  const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),S=new V3(),ZERO=new THREE.Matrix4().makeScale(0,0,0);
  for(let i=0;i<NC;i++){chunks.setMatrixAt(i,ZERO);C.push({on:false,hit:false,p:new V3(),v:new V3(),r:new V3(),w:new V3(),s:1})}
  let ci=0;
  function chunk(pos,n,power=1){
    for(let k=0;k<n;k++){
      const c=C[ci=(ci+1)%NC];c.on=true;c.hit=false;
      c.p.set(pos.x+(Math.random()-.5)*2,pos.y+Math.random()*.6,pos.z+(Math.random()-.5)*2);
      c.v.set((Math.random()-.5)*5*power,2+Math.random()*5*power,(Math.random()-.5)*5*power);
      c.r.set(Math.random()*6,Math.random()*6,Math.random()*6);c.w.set((Math.random()-.5)*8,(Math.random()-.5)*8,(Math.random()-.5)*8);
      c.s=.18+Math.random()*.5;
    }
  }

  // ---- riak di permukaan air ----
  const rings=[];
  for(let i=0;i<10;i++){
    const m=new THREE.Mesh(new THREE.RingGeometry(.45,.6,40),new THREE.MeshBasicMaterial({color:0xcfe3f5,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}));
    m.rotation.x=-Math.PI/2;m.visible=false;root.add(m);rings.push({m,t:9,size:1,d:1});
  }
  let ri=0;
  function ripple(x,z,size=4,dur=1.2){const r=rings[ri=(ri+1)%rings.length];r.m.position.set(x,WATER+.04,z);r.t=0;r.size=size;r.d=dur;r.m.visible=true}

  // ---- tetesan percikan ----
  const ND=160,dg=new THREE.BufferGeometry(),dp=new Float32Array(ND*3).fill(-500),dv=new Float32Array(ND*3),dl=new Float32Array(ND);
  dg.setAttribute("position",new THREE.BufferAttribute(dp,3));
  const drops=new THREE.Points(dg,new THREE.PointsMaterial({map:GLOW,color:0xe6f2ff,size:.55,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));
  drops.frustumCulled=false;root.add(drops);
  let di=0;
  function splash(x,z,n=16,power=1){
    for(let k=0;k<n;k++){
      di=(di+1)%ND;dp[di*3]=x+(Math.random()-.5)*1.5;dp[di*3+1]=WATER+.1;dp[di*3+2]=z+(Math.random()-.5)*1.5;
      dv[di*3]=(Math.random()-.5)*4*power;dv[di*3+1]=4+Math.random()*6*power;dv[di*3+2]=(Math.random()-.5)*4*power;dl[di]=1;
    }
    ripple(x,z,3+power*2);
  }

  // ---- kabut dan debu (sprite lembut) ----
  const NP=48,puffs=[];
  for(let i=0;i<NP;i++){
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW,transparent:true,opacity:0,depthWrite:false}));
    s.visible=false;root.add(s);puffs.push({s,t:9,d:1,v:new V3(),size:1,a:.3});
  }
  let pi=0;
  function puff(pos,{size=6,color=0xcfd8e6,a=.22,dur=3,rise=.8,spread=.6}={}){
    const p=puffs[pi=(pi+1)%NP];p.s.position.copy(pos);p.s.material.color.setHex(color);
    p.t=0;p.d=dur;p.size=size;p.a=a;p.v.set((Math.random()-.5)*spread,rise*(.5+Math.random()*.5),(Math.random()-.5)*spread);p.s.visible=true;
  }

  function update(dt){
    if(dead)return;
    for(let i=0;i<NC;i++){
      const c=C[i];if(!c.on)continue;
      c.v.y-=16*dt;c.p.addScaledVector(c.v,dt);c.r.addScaledVector(c.w,dt);
      if(c.p.y<WATER&&c.v.y<0&&!c.hit){c.hit=true;splash(c.p.x,c.p.z,5,.5);c.v.multiplyScalar(.15)}
      if(c.p.y<WATER-3){c.on=false;chunks.setMatrixAt(i,ZERO);continue}
      E.set(c.r.x,c.r.y,c.r.z);Q.setFromEuler(E);S.setScalar(c.s);M.compose(c.p,Q,S);chunks.setMatrixAt(i,M);
    }
    chunks.instanceMatrix.needsUpdate=true;
    for(const r of rings){if(!r.m.visible)continue;r.t+=dt;const k=r.t/r.d;
      if(k>=1)r.m.visible=false;else{r.m.scale.setScalar(.6+k*r.size);r.m.material.opacity=.55*(1-k)}}
    for(let i=0;i<ND;i++){
      if(dl[i]<=0)continue;
      dv[i*3+1]-=18*dt;dp[i*3]+=dv[i*3]*dt;dp[i*3+1]+=dv[i*3+1]*dt;dp[i*3+2]+=dv[i*3+2]*dt;
      if(dp[i*3+1]<WATER){dl[i]=0;dp[i*3+1]=-500}
    }
    dg.attributes.position.needsUpdate=true;
    for(const p of puffs){
      if(!p.s.visible)continue;p.t+=dt;const k=p.t/p.d;
      if(k>=1){p.s.visible=false;continue}
      p.s.position.addScaledVector(p.v,dt);p.s.scale.setScalar(p.size*(.6+k*1.1));
      p.s.material.opacity=p.a*(k<.2?k/.2:1-(k-.2)/.8);
    }
  }

  function dispose(){
    dead=true;scene.remove(root);chunks.dispose();
    root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&o.material!==stoneMat)o.material.dispose()});
  }
  return{chunk,splash,ripple,puff,update,dispose};
}
