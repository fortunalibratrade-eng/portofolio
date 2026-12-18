/* Intro sinematik. Tahap 1 (loading + izin layar penuh) ada di layar loading (index.html + main.js).
   Di sini: 2) pulau & gerbang bangkit → tombol "Masuk"  3) jembatan terbentang, kamera melintas
           4) jembatan roboh, tiba di platform, OrbitControls aktif kembali. */
import * as THREE from 'three';
import {camera,controls,coreLight} from './scene.js';
import {coreMat,lamps} from './environment.js';
import {aura} from './treeBuilder.js';
import {labels,makeLabel} from './labels.js';
import {coreLabel} from './nav.js';
import {sfx} from './audio.js';
import {$,V3} from './util.js';
import {LAND,INW,G,WATER_Y,PLATEAU_Y,DECK_TOP0,N_SEG,buildIsland,buildBridge} from './intro-assets.js';
import {createFX} from './debris.js';

export const intro={active:false,phase:"off"};

const clamp01=x=>Math.min(1,Math.max(0,x));
const sm=x=>{x=clamp01(x);return x*x*(3-2*x)};
const eio=x=>{x=clamp01(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2};
const eoc=x=>1-Math.pow(1-clamp01(x),3);
const eob=x=>{x=clamp01(x);return 1+2.70158*Math.pow(x-1,3)+1.70158*Math.pow(x-1,2)};

const world=buildIsland(),bridge=buildBridge(world.stone),fx=createFX(world.stone);
const CORE=new V3(0,0,0),OVER=new V3(0,8.6,55);
const C0=new V3(-3,-2.5,21),T0=new V3(20,-5,-20),C1=new V3(20,-1,0),T1=new V3(G.x,2,G.z);
const Cb=new V3(G.x-INW.x*19,PLATEAU_Y+7,G.z-INW.z*19),Via=new V3(52,-3,-8),Tb=new V3(LAND.x,-8.4,LAND.z);
const A=new V3(LAND.x*.6,-6.6,LAND.z*.6),BACK=bridge.pt(.45,0);
const BASE={light:260,emis:1.6,aura:.55};

const S={phase:"off",t:0,torch:0,shake:0,dimT:.85,acc:0,bang:false,fire:false,lastSin:0,from:null,tFrom:null,c1:null,c2:null,col:[]};
let dim=0,saved=null;
const enterLabel=makeLabel("lbl-enter","Masuk",new V3(G.x+INW.x*2,PLATEAU_Y+9,G.z+INW.z*2),"#e8a23a",()=>startBridge(),{hidden:true,min:.95,max:1.3});
const skipBtn=$("#intro-skip"),sndBtn=$("#intro-snd"),fade=$("#intro-fade");

function applyDim(){
  coreLight.intensity=BASE.light*(1-.82*dim);coreMat.emissiveIntensity=BASE.emis*(1-.78*dim);aura.material.opacity=BASE.aura*(1-.72*dim);
  for(const l of lamps)l.material.opacity*=(1-.7*dim);
}
// arahkan pandangan dengan interpolasi yaw/pitch (aman walau dua arah hampir berlawanan)
function aim(from,a,b,w){
  const da=a.clone().sub(from),db=b.clone().sub(from);
  const ya=Math.atan2(da.x,da.z),yb=Math.atan2(db.x,db.z),pa=Math.atan2(da.y,Math.hypot(da.x,da.z)),pb=Math.atan2(db.y,Math.hypot(db.x,db.z));
  let dy=yb-ya;dy=Math.atan2(Math.sin(dy),Math.cos(dy));
  const y=ya+dy*w,p=pa+(pb-pa)*w;
  controls.target.set(from.x+Math.sin(y)*Math.cos(p)*20,from.y+Math.sin(p)*20,from.z+Math.cos(y)*Math.cos(p)*20);
}
const wp=s=>s.g.position;
const showSeg=(s,e)=>{s.g.position.set(s.home.x,s.home.y-(1-e)*2.4,s.home.z);s.g.scale.setScalar(.88+.12*e)};

export function prepareIntro(){
  intro.active=true;S.phase="ready";S.t=0;S.torch=0;S.shake=0;S.dimT=.85;dim=.85;
  saved={min:controls.minDistance,max:controls.maxDistance,pol:controls.maxPolarAngle};
  controls.enabled=false;controls.minDistance=.1;controls.maxDistance=1e5;controls.maxPolarAngle=Math.PI;
  document.body.classList.add("intro");skipBtn.classList.remove("hide");sndBtn.classList.remove("hide");S.fire=false;coreLabel.target=0;
  world.setRise(0);camera.position.copy(C0);controls.target.copy(T0);controls.update();
}
// Jalur tanpa intro (link langsung, ?intro=0): langsung tampilkan pulau & gerbang, buang jembatan dan partikelnya
export function settleWorld(){world.setRise(1);bridge.dispose();fx.dispose()}
export function startIntro(){if(intro.active&&S.phase==="ready"){S.phase="rise";S.t=0}}

function startBridge(){
  if(S.phase!=="wait")return;
  S.phase="bridge";S.t=0;enterLabel.target=0;sfx.click();sfx.whoosh(2.8,.07);
  S.from=camera.position.clone();S.tFrom=controls.target.clone();S.c1=new THREE.CatmullRomCurve3([S.from,Via,Cb]);
}
function startCross(){
  const eye=2.3;
  
  S.c2=new THREE.CatmullRomCurve3([Cb,new V3(G.x-INW.x*5,DECK_TOP0+eye,G.z-INW.z*5),new V3(G.x+INW.x*1,DECK_TOP0+eye,G.z+INW.z*1),
    bridge.pt(0,eye),bridge.pt(.5,eye),bridge.pt(1,eye),A]);
  S.phase="cross";S.t=0;S.lastSin=0;sfx.whoosh(10,.04);
}
function startCollapse(){
  S.phase="collapse";S.t=0;sfx.rumble(5.6,.9);
  S.col=bridge.segs.map(()=>({vy:0,cracked:false,splashed:false,done:false,wz:(Math.random()<.5?-1:1)*(.7+Math.random()*.9),wx:(Math.random()-.5)*1.4}));
}

function torches(t,k){
  world.flames.forEach((f,i)=>{
    f.outer.scale.setScalar(k*(3.4+Math.sin(t*9+i*2)*.25+Math.sin(t*14.3+i)*.15)+.001);
    f.inner.scale.setScalar(k*(1.7+Math.sin(t*11+i)*.2)+.001);
  });
  world.lights.forEach((l,i)=>{l.intensity=k*(70+Math.sin(t*10+i*3)*10+Math.sin(t*17+i)*5)});
}

export function updateIntro(dt,t){
  world.tick(dt,t);
  if(!intro.active){torches(t,1);return}   // setelah intro: obor gerbang tetap menyala sebagai pemandangan
  fx.update(dt);S.t+=dt;
  const ph=S.phase;intro.phase=ph;
  if(ph==="skipping"){torches(t,S.torch);return}
  if(ph==="ready"){camera.position.copy(C0);controls.target.copy(T0)}
  else if(ph==="rise"){
    const k=S.t/7;camera.position.lerpVectors(C0,C1,eio(k));controls.target.lerpVectors(T0,T1,eio(k));
    const r=eoc((S.t-.6)/5.2);world.setRise(r);
    if(S.t>.6&&!S.bang){S.bang=true;fx.splash(G.x,G.z,40,1.9);fx.ripple(G.x,G.z,36,3.2);sfx.rise()}
    S.acc+=dt;
    if(S.acc>.22&&S.t<6){
      S.acc=0;const a=Math.random()*6.28,rad=12+Math.random()*11;
      fx.puff(new V3(G.x+Math.cos(a)*rad,WATER_Y+.6,G.z+Math.sin(a)*rad),{size:18+Math.random()*9,color:0xbccbe0,a:.16,dur:4.5,rise:.7,spread:1.3});
      if(S.t<5.4&&Math.random()<.6)fx.ripple(G.x+(Math.random()-.5)*14,G.z+(Math.random()-.5)*14,14+Math.random()*10,2.4);
      if(r>.05&&r<.9&&Math.random()<.5){const b=Math.random()*6.28;fx.splash(G.x+Math.cos(b)*18,G.z+Math.sin(b)*18,8,.8)}
    }
    S.torch=sm((S.t-4)/2.2);
    if(!S.fire&&S.torch>.05){S.fire=true;sfx.fire()}
    if(S.t>=7){S.phase="wait";S.t=0}
  }
  else if(ph==="wait"){
    S.torch=1;enterLabel.target=1;
    camera.position.set(C1.x+Math.sin(S.t*.3)*.6,C1.y+Math.sin(S.t*.45)*.25,C1.z+Math.cos(S.t*.25)*.5);controls.target.copy(T1);
  }
  else if(ph==="bridge"){
    const k=eio(S.t/2.8);camera.position.copy(S.c1.getPoint(k));controls.target.lerpVectors(S.tFrom,Tb,k);
    bridge.segs.forEach((s,i)=>{
      const kk=(S.t-(1.4+i*.24))/.55;if(kk<=0)return;
      if(!s.shown){s.shown=true;fx.puff(wp(s).clone().setY(s.home.y+.4),{size:4.5,color:0xd8cdb8,a:.25,dur:1.6,rise:.5});sfx.stone(i)}
      showSeg(s,eob(kk));
    });
    if(S.t>1.4+N_SEG*.24+.9)startCross();
  }
  else if(ph==="cross"){
    const u=eio(S.t/10);camera.position.copy(S.c2.getPoint(u));camera.position.y+=Math.sin(S.t*5.2)*.035*(1-u*.5);
    {const sn=Math.sin(S.t*5.2);if(sn<0&&S.lastSin>=0&&u>.15&&u<.9)sfx.step();S.lastSin=sn}
    const ah=S.c2.getPoint(Math.min(1,u+.06));ah.y+=.15;controls.target.copy(ah).lerp(CORE,sm((u-.7)/.3));
    if(u>.82)S.dimT=.05;
    if(S.t>=10){S.phase="arrive";S.t=0;sfx.ignite()}
  }
  else if(ph==="arrive"){
    camera.position.copy(A);controls.target.copy(CORE);S.dimT=.05;
    if(S.t>1.1)startCollapse();
  }
  else if(ph==="collapse"){
    camera.position.copy(A);aim(A,CORE,BACK,eio(S.t/1));
    const N=N_SEG,end=.5+(N-1)*.2+.4+1.1;
    bridge.segs.forEach((s,i)=>{
      const c=S.col[i],lt=S.t-(.5+(N-1-i)*.2);       // runtuh dari sisi platform menuju gerbang
      if(lt<0||c.done)return;
      if(!c.cracked){c.cracked=true;fx.chunk(wp(s),7,1);fx.puff(wp(s),{size:5,color:0xd2c6b0,a:.3,dur:2.2});sfx.crack()}
      if(lt<.4){s.g.position.set(s.home.x+Math.sin(lt*90+i)*.05,s.home.y+Math.sin(lt*70)*.03,s.home.z+Math.cos(lt*80)*.05);s.g.rotateZ(Math.sin(lt*60)*.002)}
      else{
        c.vy-=15*dt;s.g.position.y+=c.vy*dt;s.g.rotateZ(c.wz*dt);s.g.rotateX(c.wx*dt);
        if(!c.splashed&&s.g.position.y<WATER_Y+.6){c.splashed=true;fx.splash(s.g.position.x,s.g.position.z,16,1.3);fx.chunk(s.g.position,4,.6);fx.puff(s.g.position,{size:7,color:0xdfe9f5,a:.3,dur:2});sfx.splash(1)}
        if(s.g.position.y<WATER_Y-6){c.done=true;s.g.visible=false}
      }
    });
    S.shake=.16*clamp01(S.t/.4)*(S.t<end-.5?1:clamp01(1-(S.t-(end-.5))/1.2));
    if(S.t>end+.5){S.phase="swing";S.t=0;S.shake=0}
  }
  else if(ph==="swing"){
    camera.position.copy(A);aim(A,CORE,BACK,1-eio(S.t/1.5));
    if(S.t>=1.5){S.phase="pull";S.t=0;S.dimT=0}
  }
  else if(ph==="pull"){
    camera.position.lerpVectors(A,OVER,eio(S.t/2.6));controls.target.copy(CORE);
    if(S.t>=2.6){sfx.arrive();finish();return}
  }
  if(S.shake>0){camera.position.x+=(Math.sin(t*53)+Math.sin(t*37))*S.shake*.5;camera.position.y+=Math.sin(t*61)*S.shake*.4}
  dim+=(S.dimT-dim)*Math.min(1,dt*1.6);applyDim();torches(t,S.torch);
}

function finish(){
  if(!intro.active)return;
  S.phase="off";intro.phase="off";intro.active=false;
  bridge.dispose();fx.dispose();world.setRise(1);dim=0;
  coreLight.intensity=BASE.light;coreMat.emissiveIntensity=BASE.emis;aura.material.opacity=BASE.aura;
  const i=labels.indexOf(enterLabel);if(i>=0)labels.splice(i,1);enterLabel.el.remove();
  controls.minDistance=saved?saved.min:6;controls.maxDistance=saved?saved.max:60;controls.maxPolarAngle=saved?saved.pol:Math.PI*.52;
  controls.enabled=true;camera.position.copy(OVER);controls.target.copy(CORE);controls.update();
  document.body.classList.remove("intro");skipBtn.classList.add("hide");sndBtn.classList.add("hide");coreLabel.target=1;
}
skipBtn.onclick=()=>{
  if(!intro.active||S.phase==="skipping")return;
  S.phase="skipping";intro.phase="skipping";sfx.whoosh(.5,.07);fade.classList.add("on");
  setTimeout(()=>{finish();fade.classList.remove("on")},300);
};
