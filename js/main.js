import {preloadImages} from './preload.js';
import "./gesture.js";
import "./fullscreen.js";
import {startGuide} from "./guide.js";
import {intro, prepareIntro, startIntro, settleWorld, updateIntro} from "./intro.js";
import {updateSky, pickSky, setSkyLinear} from "./sky.js";
import {Q, governor, choiceLabel, cycleChoice} from "./quality.js";
import {createPost} from "./post.js";
import {applyLook} from "./look.js";
import {updateFish} from "./fish.js";
import * as THREE from 'three';
import {stageEl, labelsEl, renderer, scene, camera, controls} from './scene.js';
import {applyPreset, updateEnv, envMix, degradeWater, ripples, lamps, flies, FF, ffBase} from './environment.js';
import {seed, cage, aura, targets, roots} from './treeBuilder.js';
import {project} from './labels.js';
import {state, reg, subGroup, posMap, isDir, onCore, openBranch, enterFolder, goBack, resetAll} from './nav.js';
import {openFile, step, crumbs, fromHash, dr} from './ui.js';
import {$} from './util.js';

/* ====================== INPUT ====================== */
const ray=new THREE.Raycaster(),nd=new THREE.Vector2();let down={x:0,y:0};
stageEl.addEventListener("pointerdown",e=>down={x:e.clientX,y:e.clientY});
stageEl.addEventListener("pointerup",e=>{
  if(intro.active)return;
  if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>6)return;
  nd.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(nd,camera);
  const h=ray.intersectObjects(targets,false)[0];if(!h){pickSky(e.clientX,e.clientY);return}const u=h.object.userData;
  if(u.t==="core")onCore();else if(u.t==="branch")openBranch(u.id);else if(u.t==="sub")(isDir(u.node)?enterFolder(u.node,u.pos):openFile(u.node,u.pos));
});
addEventListener("keydown",e=>{
  if(e.key==="Escape"){if($("#lightbox").classList.contains("open"))$("#lightbox").classList.remove("open");else goBack()}
  else if(dr.classList.contains("open")){if(e.key==="ArrowRight")step(1);if(e.key==="ArrowLeft")step(-1)}
});
const post=createPost(renderer,scene,camera);setSkyLinear(!!post);
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);if(post)post.resize(innerWidth,innerHeight)});
$("#b-quality").textContent="Kualitas: "+choiceLabel;$("#b-quality").onclick=cycleChoice;
// governor: bila FPS terus rendah (mode Otomatis), kualitas diturunkan bertahap saat berjalan
function degrade(step){
  if(step==="resolusi"){renderer.setPixelRatio(Math.max(1,renderer.getPixelRatio()-.5));if(post)post.resize(innerWidth,innerHeight)}
  else if(step==="bloom"&&post){post.enabled=false;setSkyLinear(false)}
  else if(step==="air")degradeWater();
  else if(step==="bayangan"){renderer.shadowMap.enabled=false;scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true)})}
}
/* ====================== LOOP ====================== */
const clock=new THREE.Clock(),reduce=matchMedia("(prefers-reduced-motion:reduce)").matches;
function frame(){
  requestAnimationFrame(frame);
  const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;
  if(!reduce){
    seed.rotation.y+=dt*.3;cage.rotation.y-=dt*.12;cage.rotation.x+=dt*.07;
    const br=1+Math.sin(t*1.6)*.06;seed.scale.setScalar(br);aura.scale.setScalar(9*(1+Math.sin(t*1.6)*.08));
    ripples.forEach(r=>{const k=(t*.1+r.ph)%1,s=1+k*2.6;r.m.scale.set(s,s,1);r.m.material.opacity=(1-k)*.07});
    const pa=flies.geometry.attributes.position;
    for(let i=0;i<FF;i++){pa.setXYZ(i,ffBase[i*3]+Math.sin(t*.6+i)*.9,ffBase[i*3+1]+Math.cos(t*.8+i*1.3)*.6,ffBase[i*3+2]+Math.sin(t*.5+i*.8)*.9)}pa.needsUpdate=true;
    lamps.forEach((l,i)=>l.material.opacity=(.65+Math.sin(t*3+i*2)*.08+Math.sin(t*7.3+i)*.04)*envMix.lampK);
  }
  updateEnv(dt,t);updateSky(dt,t);updateFish(dt,t);updateIntro(dt,t);
  for(const r of roots){
    r.p+=(r.target-r.p)*Math.min(1,dt*3.5);
    r.mesh.geometry.setDrawRange(0,Math.floor(r.total*r.p/3)*3);
    if(r.p>.9&&r.target>.5&&!reduce){r.pulse.visible=true;r.curve.getPointAt((t*r.speed+r.off)%1,r.pulse.position)}else r.pulse.visible=false;
  }
  for(const r of Object.values(reg)){const s=r.grp.scale.x+(r.ts-r.grp.scale.x)*Math.min(1,dt*6);r.grp.scale.setScalar(Math.max(.001,s));r.mesh.rotation.y+=dt*.5;r.mesh.rotation.x+=dt*.25}
  const pn=performance.now()/1000;
  subGroup.children.forEach(c=>{const u=c.userData;if(u.born===undefined)return;
    const k=Math.min(1,Math.max(0,(pn-u.born)/.65)),e=1+2.70158*Math.pow(k-1,3)+1.70158*Math.pow(k-1,2);
    if(u.t==="sub")c.scale.setScalar(Math.max(.001,e)*(1+Math.sin(t*2+u.i)*.05*k));else if(u.t==="glow")c.scale.setScalar(Math.max(.001,u.base*e))});
  if(state.fly.on){ // tween berbasis waktu: ease in-out + busur kecil agar terasa sinematik
    const f=state.fly,u=Math.min(1,(performance.now()/1000-f.t0)/f.dur),e=u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;
    camera.position.lerpVectors(f.sp,f.pos,e);camera.position.y+=Math.sin(Math.PI*e)*f.arc;
    controls.target.lerpVectors(f.st,f.tgt,e);if(u>=1)f.on=false;
  }
  controls.update();applyLook(dt);project(dt);
  const gs=governor(dt);if(gs)degrade(gs);
  if(post&&post.enabled)post.render(dt,t);else renderer.render(scene,camera);
}

/* ====================== MULAI ====================== */
const B=window.Boot||{set(){},done(){return Promise.resolve()},fail(){}};
const paint=()=>new Promise(r=>requestAnimationFrame(()=>r()));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// Pemanasan nyata: jalankan semua tampilan (akar, tiap cabang, folder foto) di balik layar loading,
// supaya buffer GPU, shader, dan decode foto sudah siap saat pengunjung mulai berinteraksi.
async function warmUp(){
  const h0=location.hash;
  B.set(.82,"Menumbuhkan akar uji coba");onCore();await wait(550);
  const ids=Object.keys(reg);
  for(let i=0;i<ids.length;i++){
    const id=ids[i];B.set(.85+i*.03,"Menghangatkan cabang "+reg[id].b.label);
    openBranch(id);await wait(450);
    const d=reg[id].b.items.find(isDir);
    if(d){enterFolder(d,posMap.get(d));await wait(750)}
  }
  B.set(.97,"Merapikan ruang");resetAll();
  history.replaceState(null,"",location.pathname+location.search+h0);await paint();
}
async function boot(){
  try{
    B.set(.3,"Modul 3D termuat");await paint();
    B.set(.36,"Menyusun langit dan cahaya");await paint();
    crumbs();
    await applyPreset("malam",p=>B.set(.38+.12*p,"Memuat panorama 360° "+Math.round(p*100)+"%"));
    B.set(.5,"Menyiapkan shader");await paint();
    const hid=Object.values(reg).map(r=>[r.grp,r.grp.visible]);hid.forEach(([g])=>g.visible=true);
    if(renderer.compileAsync)await renderer.compileAsync(scene,camera);else renderer.compile(scene,camera);
    hid.forEach(([g,v])=>g.visible=v);
    B.set(.58,"Memuat foto");
    await preloadImages((f,n,t)=>B.set(.58+.22*f,`Memuat foto (${n}/${t})`));
    B.set(.8,"Memuat font");
    if(document.fonts&&document.fonts.load)await Promise.race([Promise.all(["600 24px Fraunces","400 15px Figtree","600 15px Figtree"].map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,3500))]);
    frame();await warmUp();
    B.set(.98,"Menggambar frame pertama");await paint();await paint();await paint();
    // intro sinematik: dilewati bila membuka link langsung (#...), ?intro=0, atau pengguna memilih kurangi gerakan
    let skipOnce=false;try{skipOnce=sessionStorage.getItem("zp-skipintro")==="1";sessionStorage.removeItem("zp-skipintro")}catch(e){}   // setelah ganti kualitas (muat ulang), intro dilewati sekali
    const playIntro=!location.hash&&!/[?&]intro=0/.test(location.search)&&!reduce&&!skipOnce;
    if(playIntro)prepareIntro();else settleWorld();
    B.set(1,"Siap");await B.done();
    startGuide();
    if(playIntro)startIntro();else if(location.hash)fromHash();
  }catch(err){console.error(err);B.fail("Gagal menyiapkan ruang 3D: "+(err&&err.message||err))}
}
boot();
// Foto thumbnail: bila ImgBB gagal, pakai salinan lokal di memories/kkl/
labelsEl.addEventListener("error",e=>{const t=e.target;if(t.tagName==="IMG"&&t.dataset.fb&&!t.dataset.tried){t.dataset.tried=1;t.src=t.dataset.fb}},true);
