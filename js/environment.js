import * as THREE from 'three';
import {Water} from 'three/addons/objects/Water.js';
import {waterNormals, masonry, plazaTex} from './textures.js';
import {Q} from './quality.js';
import {PRESETS} from './data.js';
import {scene, renderer, pmrem, hemi, sun, coreLight, GLOW, glow, shade} from './scene.js';
import {buildMountains} from './mountains.js';
import {setStarLevel} from './sky.js';
import {setBirds, updateBirds} from './birds.js';
import {tick} from './audio.js';
import {lanternGeo, metalMaterial} from './lantern.js';
import {LAND_DEG} from './layout.js';
import {$, V3, coarse} from './util.js';

/* ====================== LANGIT PROSEDURAL + ENV MAP ====================== */
export const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,defines:{OCT:Q.cloudOct},
  uniforms:{top:{value:new THREE.Color()},hor:{value:new THREE.Color()},low:{value:new THREE.Color()},moonI:{value:1},moonDir:{value:new V3(-.367,.208,-.907).normalize()},
    sunDir:{value:new V3(0,-.3,-1).normalize()},sunI:{value:0},sunCol:{value:new THREE.Color(1,.8,.6)},cloudA:{value:.3},cloudLit:{value:new THREE.Color(.8,.6,.5)},cloudDark:{value:new THREE.Color(.2,.2,.3)},uTime:{value:0}},
  vertexShader:"varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader:`varying vec3 vD;uniform vec3 top,hor,low,moonDir,sunDir,sunCol,cloudLit,cloudDark;uniform float moonI,sunI,cloudA,uTime;
  float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<OCT;i++){s+=a*vn(p);p*=2.1;a*=.5;}return s;}
  void main(){
    vec3 d=normalize(vD);float y=d.y;
    vec3 c=mix(hor,top,pow(clamp(y,0.,1.),.5));c=mix(c,low,smoothstep(0.,-.2,y));
    vec3 md=normalize(moonDir),sd=normalize(sunDir);
    float am=acos(clamp(dot(d,md),-1.,1.)),as=acos(clamp(dot(d,sd),-1.,1.));
    // pita hangat di horizon searah matahari (senja dan fajar)
    vec2 hd=normalize(d.xz+1e-4),hs=normalize(sd.xz+1e-4);
    c+=sunCol*exp(-pow((y-.015)*6.5,2.))*pow(max(dot(hd,hs),0.),3.)*.6*sunI;
    // cahaya matahari dan bulan menerangi langit di sekitarnya
    c+=sunCol*(exp(-as*as*500.)*.7+exp(-as*as*35.)*.3+exp(-as*as*3.5)*.10)*sunI;
    c+=vec3(.50,.62,.92)*(exp(-am*am*900.)*.50+exp(-am*am*70.)*.20+exp(-am*am*7.)*.07)*moonI;
    c+=vec3(.7,.8,1.)*exp(-pow((am-.384)*40.,2.))*.022*moonI;                                       // halo 22° bulan yang tipis
    // awan yang bergeser, diterangi dari arah matahari / bulan
    float cover=0.;
    float cm=smoothstep(.0,.16,y);
    if(cm>0.&&cloudA>.01){
      vec2 uv=d.xz/(y+.3)*1.15+vec2(uTime*.012,uTime*.004);
      float d0=fbm(uv*1.3),d1=fbm(uv*1.3+sd.xz*.09);
      cover=smoothstep(.48,.72,d0)*cloudA*cm;
      vec3 cc=mix(cloudDark,cloudLit,clamp(.5+(d0-d1)*4.,0.,1.));
      cc+=sunCol*pow(max(dot(d,sd),0.),6.)*.35*sunI+vec3(.45,.55,.85)*pow(max(dot(d,md),0.),10.)*.25*moonI;
      c=mix(c,cc,cover);
    }
    // piringan matahari
    float R1=.021;c=mix(c,sunCol*3.2+vec3(.25),smoothstep(R1,R1*.9,as)*sunI*(1.-cover*.7));
    // piringan bulan: maria, kawah halus, limb darkening
    float R0=.0285;
    if(am<R0*1.15){
      vec3 t1=normalize(cross(vec3(0.,1.,0.),md)),t2=cross(md,t1);vec2 p=vec2(dot(d,t1),dot(d,t2))/R0;float rr=length(p);
      float maria=smoothstep(.42,.58,fbm(p*2.4+3.7)),crat=vn(p*14.)*.09,grain=vn(p*40.)*.05;
      vec3 sc=vec3(1.,.975,.9)*(1.-.34*maria)*(.9+crat+grain)*(.80+.2*sqrt(max(0.,1.-rr*rr)));
      c=mix(c,sc*2.6,smoothstep(1.,.965,rr)*moonI*(1.-cover*.7));
    }
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});
const skyMesh=new THREE.Mesh(new THREE.SphereGeometry(500,40,20),skyMat);skyMesh.renderOrder=-1;scene.add(skyMesh);
const skyOnly=new THREE.Scene();skyOnly.add(new THREE.Mesh(new THREE.SphereGeometry(500,40,20),skyMat));
let envRT=null;
function setEnvFrom(fn){if(envRT)envRT.dispose();envRT=fn();scene.environment=envRT.texture}
/* ====================== LINGKUNGAN FISIK ====================== */
const world=new THREE.Group();scene.add(world);
const plz=plazaTex(),wallT=masonry({seed:11,rows:3,tint:[104,96,88],moss:.9});
const wallMat=(rx)=>{const m={};for(const k of["map","normalMap","roughnessMap"]){m[k]=wallT[k].clone();m[k].repeat.set(rx,1);m[k].needsUpdate=true}return new THREE.MeshStandardMaterial({...m,roughness:1,normalScale:new THREE.Vector2(1.3,1.3)})};
const top=new THREE.Mesh(new THREE.CircleGeometry(16,96),new THREE.MeshStandardMaterial({map:plz.map,normalMap:plz.normalMap,roughnessMap:plz.roughnessMap,roughness:1,normalScale:new THREE.Vector2(1.2,1.2)}));
top.rotation.x=-Math.PI/2;top.position.y=-10;
const side=new THREE.Mesh(new THREE.CylinderGeometry(16,17,1.4,96,1,true),wallMat(10));side.position.y=-10.7;
const platform=new THREE.Group();platform.add(top,side);world.add(platform);shade(top,false,true);shade(side);
const rim=new THREE.Mesh(new THREE.TorusGeometry(16.1,.3,12,120),wallMat(46));rim.rotation.x=Math.PI/2;rim.position.y=-10;world.add(rim);shade(rim);
// Kolam: pantulan sungguhan di desktop, logam gelap + env map di ponsel
const wNorm=waterNormals();
let water,cheapWater=null;
const mkCheap=()=>{const t=wNorm.clone();t.repeat.set(70,70);t.needsUpdate=true;
  const m=new THREE.Mesh(new THREE.CircleGeometry(420,32),new THREE.MeshStandardMaterial({color:0x06101c,roughness:.08,metalness:.92,normalMap:t,normalScale:new THREE.Vector2(.5,.5)}));
  m.rotation.x=-Math.PI/2;m.position.y=-11.3;world.add(m);return m};
if(Q.reflect){
  water=new Water(new THREE.CircleGeometry(420,48),{textureWidth:Math.max(64,Math.floor(innerWidth*Q.wScale)),textureHeight:Math.max(64,Math.floor(innerHeight*Q.wScale)),waterNormals:wNorm,
    sunDirection:new V3(0,1,0),sunColor:0xffffff,waterColor:0x061424,distortionScale:3.2,fog:true,alpha:1});
  // shader Water bawaan menambah vec3(0.1) ke warna air; di malam hari itu membuat air abu-abu seperti susu. Jadikan uniform (uBase) per suasana.
  water.material.fragmentShader=water.material.fragmentShader.replace('uniform vec3 waterColor;','uniform vec3 waterColor;uniform float uBase;').replace('vec3( 0.1 )','vec3( uBase )');
  water.material.uniforms.uBase={value:.004};water.material.uniforms.distortionScale.value=2.2;
  water.material.uniforms.size.value=3.2;water.rotation.x=-Math.PI/2;water.position.y=-11.3;world.add(water);
}else{water=cheapWater=mkCheap()}
export function degradeWater(){   // dipanggil governor saat FPS rendah: ganti air bercermin dengan air murah
  if(cheapWater)return;water.visible=false;cheapWater=mkCheap();water=cheapWater;
}
export const ripples=[0,1,2,3].map(i=>{const m=new THREE.Mesh(new THREE.RingGeometry(17.5,17.56,96),new THREE.MeshBasicMaterial({color:0xaec6e0,transparent:true,opacity:.2,side:THREE.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=-11.25;world.add(m);return{m,ph:i/4}});
// Lentera berkerangka hitam dengan kaca hangat (gaya sama dengan lampu jembatan)
const metalMat=metalMaterial(),lampMat=new THREE.MeshBasicMaterial({color:0xffc66b}),LG=lanternGeo(2),LS=1.5;
export const lamps=[];
for(let i=0;i<6;i++){
  // dua lentera mengapit titik pendaratan jembatan (LAND_DEG ±30°) secara simetris
  const a=i/6*Math.PI*2+(LAND_DEG-30)*Math.PI/180,g=new THREE.Group();
  g.position.set(Math.cos(a)*14,-10,Math.sin(a)*14);g.scale.setScalar(LS);
  const gl=glow(0xffb347,2.4/LS,.5);gl.position.y=LG.glowY;
  g.add(new THREE.Mesh(LG.metal,metalMat),new THREE.Mesh(LG.glass,lampMat),gl);
  if(!coarse||i%2===1){const pl=new THREE.PointLight(0xffb347,coarse?34:26,17,2);pl.position.y=LG.glowY;g.add(pl)}   // semua lentera menerangi platform (separuh di ponsel)
  shade(g);world.add(g);lamps.push(gl);
}
buildMountains(world,Q.mtn);   // medan pegunungan berpunggungan (js/mountains.js)
// Kunang-kunang
export const FF=80,ffBase=new Float32Array(FF*3),ffGeo=new THREE.BufferGeometry(),ffPos=new Float32Array(FF*3);
for(let i=0;i<FF;i++){const r=3+Math.random()*17,a=Math.random()*Math.PI*2;ffBase[i*3]=Math.cos(a)*r;ffBase[i*3+1]=-9+Math.random()*13;ffBase[i*3+2]=Math.sin(a)*r}
ffPos.set(ffBase);ffGeo.setAttribute("position",new THREE.BufferAttribute(ffPos,3));
export const flies=new THREE.Points(ffGeo,new THREE.PointsMaterial({map:GLOW,color:0xffe08a,size:.9,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false}));
world.add(flies);
// kabut tipis yang melayang di atas air (tebal saat Fajar)
const mistS=[];
for(let i=0;i<10;i++){
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW,color:0xd6e0ee,transparent:true,opacity:0,depthWrite:false}));
  const a=i/10*Math.PI*2,r=26+((i*37)%60);sp.position.set(Math.cos(a)*r,-10.3,Math.sin(a)*r);sp.scale.set(60+(i%4)*14,22+(i%3)*6,1);world.add(sp);
  mistS.push({sp,a,r,v:(i%2?1:-1)*(.003+.002*(i%3))});
}
/* ====================== PRESET (langit, cahaya, foto 360) ====================== */
const texLoader=new THREE.TextureLoader(),panos={};let curKey="malam",panoActive=false;
export const coreMat=new THREE.MeshStandardMaterial({color:0x2a1a08,emissive:0xe8a23a,emissiveIntensity:1.6,roughness:.4});

// Keadaan saat ini (S) selalu mengejar target (T) lewat pendekatan eksponensial: langit, cahaya, kabut, dan benda langit berubah halus.
// Matahari/bulan bergerak naik-turun lewat elevasinya, jadi pergantian suasana terlihat seperti matahari terbit/terbenam.
const D2R=Math.PI/180,COLS=["top","hor","low","fog","hemiS","hemiG","lightC","sunCol","cloudL","cloudD","water","core"];
const NUMS=["fogD","hemiI","lightI","exp","moonI","moonAz","moonEl","sunI","sunAz","sunEl","cloudA","star","lampK","fliesK","mistA","birds","waterBase"];
const mkState=()=>{const o={lightPos:new V3()};COLS.forEach(k=>o[k]=new THREE.Color());NUMS.forEach(k=>o[k]=0);return o};
const S=mkState(),T=mkState();let started=false,envTimers=[];
export const envMix={lampK:1};   // dibaca main.js untuk meredupkan lentera di siang/fajar
const dirOf=(az,el,out)=>{const a=az*D2R,e=el*D2R;return out.set(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e))};
function target(p){
  T.top.set(p.top);T.hor.set(p.hor);T.low.set(p.low);T.fog.set(p.fog);T.fogD=p.fogD;
  T.hemiS.set(p.hemi[0]);T.hemiG.set(p.hemi[1]);T.hemiI=p.hemi[2];T.lightC.set(p.light[0]);T.lightI=p.light[1];T.lightPos.set(...p.light[2]);T.exp=p.exp;
  T.water.set(p.water);T.core.set(p.core);T.moonI=p.moon.i;T.moonAz=p.moon.az;T.moonEl=p.moon.el;T.sunI=p.sun.i;T.sunAz=p.sun.az;T.sunEl=p.sun.el;T.sunCol.set(p.sun.col);
  T.cloudA=p.cloud.a;T.cloudL.set(p.cloud.lit);T.cloudD.set(p.cloud.dark);T.star=p.star;T.lampK=p.lampK;T.fliesK=p.fliesK;T.mistA=p.mistA;T.birds=p.birds;T.waterBase=p.waterBase;
}
const bake=()=>{if(!panoActive)setEnvFrom(()=>pmrem.fromScene(skyOnly,.04))};
export function updateEnv(dt,t){
  if(!started)return;
  const k=1-Math.exp(-dt*1.7);
  COLS.forEach(c=>S[c].lerp(T[c],k));NUMS.forEach(n=>{S[n]+=(T[n]-S[n])*k});S.lightPos.lerp(T.lightPos,k);
  const u=skyMat.uniforms;
  u.top.value.copy(S.top);u.hor.value.copy(S.hor);u.low.value.copy(S.low);
  dirOf(S.moonAz,S.moonEl,u.moonDir.value);u.moonI.value=S.moonI;dirOf(S.sunAz,S.sunEl,u.sunDir.value);u.sunI.value=S.sunI;u.sunCol.value.copy(S.sunCol);
  u.cloudA.value=S.cloudA;u.cloudLit.value.copy(S.cloudL);u.cloudDark.value.copy(S.cloudD);u.uTime.value=t;
  scene.fog.color.copy(S.fog);scene.fog.density=S.fogD*(panoActive?.3:1);
  hemi.color.copy(S.hemiS);hemi.groundColor.copy(S.hemiG);hemi.intensity=S.hemiI;
  sun.color.copy(S.lightC);sun.intensity=S.lightI;sun.position.copy(S.lightPos);renderer.toneMappingExposure=S.exp;
  if(water.isWater){
    const U=water.material.uniforms;U.time.value+=dt*.8;U.uBase.value=S.waterBase;
    tmpD.copy(u.moonDir.value).multiplyScalar(S.moonI).addScaledVector(u.sunDir.value,S.sunI);if(tmpD.lengthSq()<1e-4)tmpD.set(0,1,0);U.sunDirection.value.copy(tmpD.normalize());   // kilau mengikuti bulan/matahari yang terlihat
    U.sunColor.value.setRGB(Math.min(1,.75*S.moonI+S.sunCol.r*S.sunI),Math.min(1,.85*S.moonI+S.sunCol.g*S.sunI),Math.min(1,S.moonI+S.sunCol.b*S.sunI));
    U.waterColor.value.copy(S.water).multiplyScalar(.26);
  }else if(water.material.color){water.material.color.copy(S.water).multiplyScalar(.1);if(water.material.normalMap)water.material.normalMap.offset.x+=dt*.004}
  if(Q.shadow)sun.position.add(sun.target.position);
  coreLight.color.copy(S.core);coreMat.emissive.copy(S.core);
  envMix.lampK=S.lampK;flies.visible=S.fliesK>.03;flies.material.opacity=.85*S.fliesK;
  mistS.forEach((m,i)=>{m.a+=m.v*dt;m.sp.position.x=Math.cos(m.a)*m.r;m.sp.position.z=Math.sin(m.a)*m.r;m.sp.material.color.copy(S.fog).lerp(WHITE,.4);m.sp.material.opacity=S.mistA*(.75+.25*Math.sin(t*.25+i))});
  setStarLevel(S.star,u.moonDir.value);setBirds(S.birds);updateBirds(dt,t);
  for(let i=envTimers.length-1;i>=0;i--){envTimers[i]-=dt;if(envTimers[i]<=0){envTimers.splice(i,1);bake()}}   // pantulan lingkungan dibuat ulang di tengah dan di akhir transisi
}
const WHITE=new THREE.Color(1,1,1),tmpD=new V3();
export function applyPreset(key,onProg){
  const p=PRESETS[key];if(!p)return Promise.resolve();curKey=key;target(p);
  const first=!started;
  if(first){started=true;COLS.forEach(c=>S[c].copy(T[c]));NUMS.forEach(n=>{S[n]=T[n]});S.lightPos.copy(T.lightPos);updateEnv(.0001,0);bake()}   // pemuatan pertama: langsung, tanpa animasi
  else envTimers=[1.3,3.6];
  panoActive=false;scene.background=null;skyMesh.visible=true;
  $("#env-name").textContent="Suasana: "+p.label.toLowerCase();
  document.querySelectorAll("#presets button").forEach(b=>b.classList.toggle("on",b.dataset.k===key));
  document.dispatchEvent(new CustomEvent("zp-preset",{detail:key}));
  if(!p.file)return Promise.resolve();
  const use=t=>{if(!t||curKey!==key)return;panoActive=true;scene.background=t;skyMesh.visible=false;setEnvFrom(()=>pmrem.fromEquirectangular(t))};
  return loadPanorama(key,onProg).then(use);
}
export async function loadPanorama(key,onProg){
  const p=PRESETS[key];if(!p||!p.file)return null;if(panos[key])return panos[key];
  try{
    const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),12000);
    const res=await fetch("assets/backgrounds_360/"+p.file,{signal:ctl.signal});clearTimeout(to);
    if(!res.ok)return null;
    const total=+res.headers.get("content-length")||0,rd=res.body.getReader(),parts=[];let got=0;
    for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;if(total&&onProg)onProg(Math.min(1,got/total))}
    const u=URL.createObjectURL(new Blob(parts,{type:res.headers.get("content-type")||"image/jpeg"}));
    const t=await texLoader.loadAsync(u);URL.revokeObjectURL(u);
    t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.SRGBColorSpace;panos[key]=t;if(onProg)onProg(1);return t;
  }catch(err){return null}
}
Object.entries(PRESETS).forEach(([k,p])=>{const b=document.createElement("button");b.textContent=p.label;b.dataset.k=k;b.onclick=()=>{applyPreset(k);tick(520,420,.1)};$("#presets").append(b)});
