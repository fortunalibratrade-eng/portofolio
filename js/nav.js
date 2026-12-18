import * as THREE from 'three';
import {DATA} from './data.js';
import {scene, camera, controls, glow} from './scene.js';
import {targets, roots, addRoot, safeCurve} from './treeBuilder.js';
import {labels, makeLabel} from './labels.js';
import {tick, sfx} from './audio.js';
import {closeDrawer, openFile, crumbs, setHash} from './ui.js';
import {$, V3, UP, esc} from './util.js';

/* ====================== CABANG UTAMA ====================== */
export const state={sprouted:false,path:[],file:null,fly:{on:false,pos:new V3(),tgt:new V3(),sp:new V3(),st:new V3(),t0:0,dur:1,arc:0}};
export const reg={},subGroup=new THREE.Group();scene.add(subGroup);
export const posMap=new Map(),lvlCam={tgt:new V3(),pos:new V3()};
export const kids=n=>n.items||n.children||[],isDir=n=>!!(n.items||n.children),nTitle=n=>n.title||n.label;
export let tint="#e8a23a";
export const timers=[],later=(f,ms)=>timers.push(setTimeout(f,ms)),clearTimers=()=>{timers.splice(0).forEach(clearTimeout)};
const polys=[()=>new THREE.OctahedronGeometry(.85),()=>new THREE.DodecahedronGeometry(.85),()=>new THREE.IcosahedronGeometry(.85),()=>new THREE.OctahedronGeometry(.85)];
DATA.branches.forEach((b,bi)=>{
  const end=new V3(...b.pos),col=new THREE.Color(b.color);
  const c1=new V3(end.x*.28,end.y*.56+(end.y>=0?1.8:-1.8),end.z*.34),c2=new V3(end.x*.72,end.y*.88,end.z*.78);
  const root=addRoot(scene,safeCurve([new V3(),c1,c2,end]),64,.2,.07,col,.3+bi*.02,bi*.25);root.target=0;
  const grp=new THREE.Group();grp.position.copy(end);grp.scale.setScalar(.001);grp.visible=false;scene.add(grp);
  const mesh=new THREE.Mesh(polys[bi](),new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:.7,roughness:.25,metalness:.2}));
  mesh.userData={t:"branch",id:b.id};grp.add(mesh,glow(col,5,.5));targets.push(mesh);
  const lab=makeLabel("lbl-branch",`<i></i><span>${esc(b.label)}</span><b>${b.items.length}</b>`,end.clone().add(new V3(0,-1.9,0)),b.color,()=>openBranch(b.id),{hidden:true,min:.75,max:1.1});
  reg[b.id]={b,grp,mesh,root,lab,ts:.001,end};
});

export function fly(tgt,pos){const f=state.fly;f.sp.copy(camera.position);f.st.copy(controls.target);f.tgt.copy(tgt);f.pos.copy(pos);
  const d=f.sp.distanceTo(pos);f.t0=performance.now()/1000;f.dur=Math.min(2.1,Math.max(1,d/24));f.arc=Math.min(5,d*.08);f.on=true}
controls.addEventListener("start",()=>state.fly.on=false);

export function onCore(){
  if(state.sprouted){goHome();return}
  state.sprouted=true;sfx.sprout();
  coreLabel.el.querySelector("small").style.visibility="hidden";
  Object.values(reg).forEach((r,i)=>{r.root.target=1;later(()=>{r.grp.visible=true;r.ts=1;r.lab.target=1},300+i*100)});
  fly(new V3(),new V3(0,5.5,34));crumbs();
}

export function clearSubs(){
  for(let i=roots.length-1;i>=0;i--)if(roots[i].mesh.parent===subGroup)roots.splice(i,1);
  for(let i=targets.length-1;i>=0;i--)if(targets[i].userData.t==="sub")targets.splice(i,1);
  subGroup.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});
  subGroup.clear();
  for(let i=labels.length-1;i>=0;i--)if(labels[i].sub){labels[i].el.remove();labels.splice(i,1)}
}

/* Tampilkan isi folder aktif (path terakhir). Folder = cabang baru, file = buka kartu. */
export function showLevel(){
  clearSubs();clearTimers();coreLabel.target=0;
  const node=state.path[state.path.length-1],o=posMap.get(node).clone(),list=kids(node),n=list.length,col=new THREE.Color(tint);
  const out=new V3(o.x,0,o.z);if(out.lengthSq()<.01)out.set(0,0,1);out.normalize();
  const right=new V3().crossVectors(UP,out).normalize(),up=UP;
  const offs=[];let reach=16,wE=0,hE=0;
  if(n<=4){
    for(let i=0;i<n;i++){const a=(i-(n-1)/2)*.68;offs.push(new V3().addScaledVector(right,Math.sin(a)*5.98).addScaledVector(up,Math.cos(a)*4.42).addScaledVector(out,1.8+(i%2)*1.1))}
    wE=2*5.98*Math.sin(.68*(n-1)/2)+14;hE=12.4;
  }else{
    const cols=camera.aspect<.75?2:n>9?5:4,rows=Math.ceil(n/cols);
    for(let i=0;i<n;i++){const r=Math.floor(i/cols),inRow=Math.min(cols,n-r*cols),x=(i%cols-(inRow-1)/2)*7.2,y=((rows-1)/2-r)*4.6+1;
      offs.push(new V3().addScaledVector(right,x).addScaledVector(up,y).addScaledVector(out,3.2+Math.abs(x)*.06))}
    wE=(cols-1)*7.2+12;hE=(rows-1)*4.6+8;
  }
  // jarak kamera dihitung dari ukuran gugus dan rasio layar, jadi tetap muat di ponsel maupun monitor lebar
  const th=Math.tan(24*Math.PI/180);reach=Math.max(14,Math.max(hE/(2*th),wE/(2*th*camera.aspect))*1.1+4);
  const pts=offs.map(f=>o.clone().add(f)),lift=Math.max(0,-7.8-Math.min(...pts.map(p=>p.y)));pts.forEach(p=>p.y+=lift);
  state.path.slice(1).forEach((hn,hi)=>{
    const a=posMap.get(state.path[hi]),b=posMap.get(hn),last=hi===state.path.length-2;
    const ao=a.clone().normalize(),ar=new V3().crossVectors(UP,ao).normalize(),au=new V3().crossVectors(ao,ar).normalize();
    addRoot(subGroup,safeCurve([a,a.clone().lerp(b,.5).addScaledVector(au,.85),b]),28,.1,.05,col,.4,hi*.2,1);
    const hm=new THREE.Mesh(new THREE.BoxGeometry(.9,.9,.9),new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:.8,roughness:.3}));
    hm.position.copy(b);hm.userData={t:"hub"};subGroup.add(hm);
    const hg=glow(col,4.4,.6);hg.position.copy(b);subGroup.add(hg);
    if(!last)makeLabel("lbl-leaf dir",`<div><small>folder</small>${esc(nTitle(hn))}</div>`,b.clone().add(new V3(0,-1.3,0)),tint,()=>jumpTo(hi+1),{sub:true,min:.78,max:1.05});
  });
  list.forEach((it,i)=>{
    const sp=pts[i],dir=isDir(it),born=performance.now()/1000+.3+i*.05;posMap.set(it,sp);
    addRoot(subGroup,safeCurve([o,o.clone().lerp(sp,.5).addScaledVector(up,.85),sp]),28,.1,.035,col,.4,i*.17);
    const m=new THREE.Mesh(dir?new THREE.BoxGeometry(.72,.72,.72):new THREE.SphereGeometry(.4,20,16),new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:dir?.6:.95,roughness:.3}));
    m.position.copy(sp);m.userData={t:"sub",node:it,pos:sp,i,born};m.scale.setScalar(.001);subGroup.add(m);targets.push(m);
    const g=glow(col,dir?3.4:2.4,.55);g.position.copy(sp);g.userData={t:"glow",born,base:dir?3.4:2.4};g.scale.setScalar(.001);subGroup.add(g);
    const thumb=it.img?`<img src="${esc(it.img)}" data-fb="${esc(it.imgLocal||"")}" alt="" loading="lazy" referrerpolicy="no-referrer">`:"";
    const meta=dir?`folder · ${kids(it).length} isi`:esc(it.code||"");
    const lab=makeLabel("lbl-leaf"+(dir?" dir":"")+(it.img?" pic":""),`${thumb}<div><small>${meta}</small>${esc(nTitle(it))}</div>`,sp.clone().add(new V3(0,-1.2,0)),tint,()=>dir?enterFolder(it,sp):openFile(it,sp),{hidden:true,sub:true,min:.78,max:1.08});
    lab.el.dataset.k=it.id;later(()=>lab.target=1,150+i*45);
  });
  const cen=pts.reduce((a,p)=>a.add(p),new V3()).multiplyScalar(1/Math.max(1,n));
  const cp=cen.clone().addScaledVector(out,reach).addScaledVector(up,reach*.1);cp.y=Math.max(-6.5,cp.y);
  lvlCam.tgt.copy(cen);lvlCam.pos.copy(cp);fly(cen,cp);
  crumbs();setHash();
}

export function openBranch(id){
  if(!state.sprouted)onCore();
  const r=reg[id];if(!r)return;
  tick(300,520,.06);closeDrawer();state.file=null;state.path=[r.b];tint=r.b.color;posMap.set(r.b,r.end);
  Object.values(reg).forEach(x=>{x.lab.target=x===r?1:.3;x.lab.el.style.pointerEvents="auto"});
  showLevel();
}
export function enterFolder(node,pos){tick(320,560,.06);closeDrawer();state.file=null;state.path.push(node);posMap.set(node,pos);showLevel()}
export function jumpTo(i){closeDrawer();state.file=null;state.path=state.path.slice(0,i+1);showLevel()}
export const coreLabel=makeLabel("lbl-core",`${esc(DATA.core)}<small>ketuk untuk menumbuhkan akar</small>`,new V3(0,-2.9,0),"#e8a23a",()=>onCore(),{min:.8,max:1.1});
export function goHome(){
  sfx.back();closeDrawer();clearSubs();clearTimers();state.path=[];state.file=null;coreLabel.target=1;
  Object.values(reg).forEach(x=>{x.lab.target=state.sprouted?1:0});
  fly(new V3(),state.sprouted?new V3(0,5.5,34):new V3(0,8.6,55));crumbs();setHash();
}
export function goBack(){
  if(state.file){closeDrawer();state.file=null;fly(lvlCam.tgt,lvlCam.pos);crumbs();setHash()}
  else if(state.path.length>1){closeDrawer();state.path.pop();showLevel()}
  else if(state.path.length===1)goHome();
}

/* Dipakai setelah pemanasan di layar loading: kembalikan ke keadaan awal (hanya inti). */
export function resetAll(){
  closeDrawer();clearSubs();clearTimers();state.path=[];state.file=null;state.sprouted=false;
  Object.values(reg).forEach(r=>{r.root.target=0;r.root.p=0;r.grp.visible=false;r.grp.scale.setScalar(.001);r.ts=.001;r.lab.target=0;r.lab.alpha=0});
  coreLabel.el.querySelector("small").style.visibility="visible";coreLabel.target=1;coreLabel.alpha=1;
  state.fly.on=false;camera.position.set(0,8.6,55);controls.target.set(0,0,0);controls.update();crumbs();setHash();
}
