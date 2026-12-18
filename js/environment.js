import * as THREE from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {PRESETS} from './data.js';
import {scene, pmrem, hemi, sun, coreLight, GLOW, glow} from './scene.js';
import {tick} from './audio.js';
import {lanternGeo, metalMaterial} from './lantern.js';
import {LAND_DEG} from './layout.js';
import {$, V3, coarse} from './util.js';

/* ====================== LANGIT PROSEDURAL + ENV MAP ====================== */
export const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{top:{value:new THREE.Color()},hor:{value:new THREE.Color()},low:{value:new THREE.Color()},star:{value:1},moonI:{value:1},moonDir:{value:new V3(.4,.5,-.75).normalize()}},
  vertexShader:"varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader:`varying vec3 vD;uniform vec3 top,hor,low,moonDir;uniform float star,moonI;
  float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  void main(){vec3 d=normalize(vD);float y=d.y;
   vec3 c=mix(hor,top,pow(clamp(y,0.,1.),.5));c=mix(c,low,smoothstep(0.,-.2,y));
   vec3 g=floor(d*260.);float s=step(.9972,h(g))*smoothstep(.03,.35,y)*star;c+=vec3(s)*(.5+.5*h(g+3.));
   float m=dot(d,moonDir);c+=vec3(1.,.95,.82)*smoothstep(.99935,.9997,m)*moonI+vec3(.45,.55,.8)*pow(max(m,0.),160.)*.3*moonI;
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`});
const skyMesh=new THREE.Mesh(new THREE.SphereGeometry(500,40,20),skyMat);skyMesh.renderOrder=-1;scene.add(skyMesh);
const skyOnly=new THREE.Scene();skyOnly.add(new THREE.Mesh(new THREE.SphereGeometry(500,40,20),skyMat));
let envRT=null;
function setEnvFrom(fn){if(envRT)envRT.dispose();envRT=fn();scene.environment=envRT.texture}
/* ====================== LINGKUNGAN FISIK ====================== */
function stoneTex(){
  const S=512,c=document.createElement("canvas");c.width=c.height=S;const x=c.getContext("2d");
  const b=document.createElement("canvas");b.width=b.height=S;const bx=b.getContext("2d");
  x.fillStyle="#3a2f27";x.fillRect(0,0,S,S);bx.fillStyle="#777";bx.fillRect(0,0,S,S);
  const n=6,st=S/n;
  for(let r=0;r<n;r++)for(let q=-1;q<=n;q++){const ox=(r%2)*st*.5,px=q*st+ox,py=r*st,sh=30+((r*7+q*13)%5+5)*3;
    x.fillStyle=`rgb(${sh+34},${sh+24},${sh+12})`;x.fillRect(px+3,py+3,st-6,st-6);bx.fillStyle="#bbb";bx.fillRect(px+5,py+5,st-10,st-10)}
  for(let i=0;i<7000;i++){const px=Math.random()*S,py=Math.random()*S,l=Math.random()>.5;x.fillStyle=l?"rgba(255,255,255,.05)":"rgba(0,0,0,.1)";x.fillRect(px,py,2,2);bx.fillStyle=l?"rgba(255,255,255,.2)":"rgba(0,0,0,.25)";bx.fillRect(px,py,2,2)}
  const m=new THREE.CanvasTexture(c),bm=new THREE.CanvasTexture(b);
  [m,bm].forEach(t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(4,4);t.anisotropy=4});
  m.colorSpace=THREE.SRGBColorSpace;return[m,bm];
}
export const world=new THREE.Group();scene.add(world);
const [sMap,sBump]=stoneTex();
const platform=new THREE.Mesh(new THREE.CylinderGeometry(16,17,1.4,64),new THREE.MeshStandardMaterial({map:sMap,bumpMap:sBump,bumpScale:1.4,roughness:.82,metalness:.05}));
platform.position.y=-10.7;world.add(platform);
const rim=new THREE.Mesh(new THREE.TorusGeometry(16.1,.3,10,80),new THREE.MeshStandardMaterial({color:0x3a414d,roughness:.7}));
rim.rotation.x=Math.PI/2;rim.position.y=-10;world.add(rim);
// Kolam: pantulan sungguhan di desktop, logam gelap + env map di ponsel
let water;
if(!coarse){
  water=new Reflector(new THREE.CircleGeometry(180,48),{color:0x5a6a7c,textureWidth:Math.floor(innerWidth*.5),textureHeight:Math.floor(innerHeight*.5),clipBias:.003});
}else{
  water=new THREE.Mesh(new THREE.CircleGeometry(180,32),new THREE.MeshStandardMaterial({color:0x06101c,roughness:.06,metalness:.95}));
}
water.rotation.x=-Math.PI/2;water.position.y=-11.3;world.add(water);
export const ripples=[0,1,2,3].map(i=>{const m=new THREE.Mesh(new THREE.RingGeometry(17.5,17.65,72),new THREE.MeshBasicMaterial({color:0xaec6e0,transparent:true,opacity:.2,side:THREE.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=-11.25;world.add(m);return{m,ph:i/4}});
// Lentera berkerangka hitam dengan kaca hangat (gaya sama dengan lampu jembatan)
const metalMat=metalMaterial(),lampMat=new THREE.MeshBasicMaterial({color:0xffc66b}),LG=lanternGeo(2),LS=1.4;
export const lamps=[];
for(let i=0;i<6;i++){
  // dua lentera mengapit titik pendaratan jembatan (LAND_DEG ±30°) secara simetris
  const a=i/6*Math.PI*2+(LAND_DEG-30)*Math.PI/180,g=new THREE.Group();
  g.position.set(Math.cos(a)*14,-10,Math.sin(a)*14);g.scale.setScalar(LS);
  const gl=glow(0xffb347,3.2/LS,.75);gl.position.y=LG.glowY;
  g.add(new THREE.Mesh(LG.metal,metalMat),new THREE.Mesh(LG.glass,lampMat),gl);
  if(!coarse||i%2===1){const pl=new THREE.PointLight(0xffb347,coarse?34:26,17,2);pl.position.y=LG.glowY;g.add(pl)}   // semua lentera menerangi platform (separuh di ponsel)
  world.add(g);lamps.push(gl);
}
// Pegunungan: kerucut bergerigi dengan punggungan; gelap di kaki, kebiruan di puncak; busur belakang lebih tinggi
const mtMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true});
function mountainGeo(r,h,seed){
  const g=new THREE.ConeGeometry(r,h,30,18,false),p=g.attributes.position,v=new THREE.Vector3(),col=new Float32Array(p.count*3),c=new THREE.Color();
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);const t=(v.y+h/2)/h,an=Math.atan2(v.z,v.x);
    const rid=Math.abs(Math.sin(an*5+seed)*Math.cos(an*3-seed*1.3))*.55+Math.abs(Math.sin(an*11+v.y*.3+seed))*.25;
    const k=1+(rid-.35)*.6*(1-t*.55)+Math.sin(v.y*.19+seed*2)*.09;
    p.setXYZ(i,v.x*k,v.y+Math.sin(an*7+seed)*h*.012,v.z*k);
    c.setHSL(.6,.2,.085+.2*t+(t>.8?.16*(t-.8)/.2:0));col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;
  }
  g.setAttribute("color",new THREE.BufferAttribute(col,3));g.computeVertexNormals();return g;
}
for(let i=0;i<24;i++){
  const a=i/24*Math.PI*2,back=Math.max(0,Math.cos(a+Math.PI/2)),d=150+(i%3)*25,h=(32+((i*11)%26))*(1+back*.5),r=(34+((i*7)%20))*(1+back*.25);
  const m=new THREE.Mesh(mountainGeo(r,h,i*1.7),mtMat);m.position.set(Math.cos(a)*d,-12+h*.42,Math.sin(a)*d);m.rotation.y=i;world.add(m);
}
// Kunang-kunang
export const FF=80,ffBase=new Float32Array(FF*3),ffGeo=new THREE.BufferGeometry(),ffPos=new Float32Array(FF*3);
for(let i=0;i<FF;i++){const r=3+Math.random()*17,a=Math.random()*Math.PI*2;ffBase[i*3]=Math.cos(a)*r;ffBase[i*3+1]=-9+Math.random()*13;ffBase[i*3+2]=Math.sin(a)*r}
ffPos.set(ffBase);ffGeo.setAttribute("position",new THREE.BufferAttribute(ffPos,3));
export const flies=new THREE.Points(ffGeo,new THREE.PointsMaterial({map:GLOW,color:0xffe08a,size:.9,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false}));
world.add(flies);
/* ====================== PRESET (langit, cahaya, foto 360) ====================== */
const texLoader=new THREE.TextureLoader(),panos={};let curKey="malam",coreColor=new THREE.Color(0xe8a23a);
export const coreMat=new THREE.MeshStandardMaterial({color:0x2a1a08,emissive:0xe8a23a,emissiveIntensity:1.6,roughness:.4});
export function applyPreset(key,onProg){
  const p=PRESETS[key];if(!p)return Promise.resolve();curKey=key;
  const u=skyMat.uniforms;u.top.value.set(p.top);u.hor.value.set(p.hor);u.low.value.set(p.low);u.star.value=p.star;u.moonI.value=p.moon;
  scene.fog.color.set(p.fog);scene.fog.density=p.fogD;
  hemi.color.set(p.hemi[0]);hemi.groundColor.set(p.hemi[1]);hemi.intensity=p.hemi[2];
  sun.color.set(p.sun[0]);sun.intensity=p.sun[1];sun.position.set(...p.sun[2]);
  coreColor.set(p.core);coreLight.color.copy(coreColor);coreMat.emissive.copy(coreColor);
  flies.visible=p.star>0||key==="senja";
  scene.background=null;skyMesh.visible=true;
  setEnvFrom(()=>pmrem.fromScene(skyOnly,.04));
  $("#env-name").textContent="Suasana: "+p.label.toLowerCase();
  document.querySelectorAll("#presets button").forEach(b=>b.classList.toggle("on",b.dataset.k===key));
  if(!p.file)return Promise.resolve();
  const use=t=>{if(!t||curKey!==key)return;scene.background=t;skyMesh.visible=false;scene.fog.density=p.fogD*.3;setEnvFrom(()=>pmrem.fromEquirectangular(t))};
  return loadPanorama(key,onProg).then(use);
}
// Unduh panorama 360° dengan progres byte sungguhan. Mengembalikan null bila file tidak ada.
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
