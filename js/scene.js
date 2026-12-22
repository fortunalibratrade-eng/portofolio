import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {DATA} from './data.js';
import {$, coarse} from './util.js';
import {Q} from './quality.js';

export const stageEl=$("#stage"), labelsEl=$("#labels");

export let renderer;
try{
  renderer=new THREE.WebGLRenderer({antialias:!Q.bloom&&!coarse,powerPreference:"high-performance"});
}catch(e){
  $("#boot").remove();
  const fb=$("#fallback");fb.style.display="block";
  fb.innerHTML="<h1>Zainal Parhan</h1><p>Browser ini tidak mendukung WebGL, jadi ini versi daftar.</p>";
  DATA.branches.forEach(b=>{const h=document.createElement("h3");h.textContent=b.label;h.style.marginTop="22px";fb.append(h);const ul=document.createElement("ul");b.items.forEach(i=>{const li=document.createElement("li");if(i.url){const a=document.createElement("a");a.href=i.url;a.textContent=i.title;a.rel="noopener noreferrer";li.append(a)}else li.textContent=i.title;ul.append(li)});fb.append(ul)});
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio,Q.pr));
renderer.setSize(innerWidth,innerHeight);
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=Q.shadow>0;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
stageEl.appendChild(renderer.domElement);

export const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x070c16,.0075);
export const camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,.1,1200);
camera.position.set(0,8.6,55);
export const controls=new OrbitControls(camera,renderer.domElement);
Object.assign(controls,{enableDamping:true,dampingFactor:.06,rotateSpeed:.7,minDistance:6,maxDistance:60,maxPolarAngle:Math.PI*.52,enablePan:false});
export const pmrem=new THREE.PMREMGenerator(renderer);
/* ====================== CAHAYA ====================== */
export const hemi=new THREE.HemisphereLight(0xffffff,0x000000,.5);scene.add(hemi);
export const sun=new THREE.DirectionalLight(0xffffff,1);scene.add(sun);
if(Q.shadow){   // bayangan cahaya bulan/matahari: dibatasi pada area platform dan jembatan
  sun.castShadow=true;sun.shadow.mapSize.set(Q.shadow,Q.shadow);const sc=sun.shadow.camera;sc.left=-44;sc.right=44;sc.top=44;sc.bottom=-44;sc.near=1;sc.far=320;
  sun.shadow.bias=-.0005;sun.shadow.normalBias=.05;sun.target.position.set(8,-9,-10);scene.add(sun.target);
}
export const shade=(obj,cast=true,recv=true)=>obj.traverse(o=>{if(o.isMesh){o.castShadow=cast&&Q.shadow>0;o.receiveShadow=recv&&Q.shadow>0}});
export const fill=new THREE.DirectionalLight(0x6f86b3,.55);fill.position.set(-40,25,40);scene.add(fill);   // cahaya pengisi dingin dari depan-kiri agar lereng gunung terbaca
export const coreLight=new THREE.PointLight(0xe8a23a,260,70,2);scene.add(coreLight);

function glowTex(){const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(.25,"rgba(255,255,255,.45)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)}
export const GLOW=glowTex();
export const glow=(color,size,op=.9)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW,color,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false}));s.scale.setScalar(size);return s};
