/* Langit malam: bintang dari katalog nyata (RA/Dek, magnitudo), seluruh 12 rasi zodiak, Orion, Salib Selatan,
   ratusan bintang latar dan pita Bima Sakti tipis, kerlip, bintang jatuh, dan cahaya bulan purnama yang memudarkan bintang di dekatnya.
   Nama rasi TIDAK ditulis; baru muncul (bersama garisnya) ketika salah satu bintangnya diketuk.
   Posisi dihitung dari lintang pengamat (-6,4°) dan waktu sideris; Aries diatur terbit di tengah pandangan awal dan dibuat paling jelas. */
import * as THREE from 'three';
import {scene,camera,GLOW} from './scene.js';
import {makeLabel} from './labels.js';
import {V3} from './util.js';
import {Q} from './quality.js';
import {sfx} from './audio.js';

const R=470,PHI=-6.4*Math.PI/180,D2R=Math.PI/180,H2R=Math.PI/12,SID=1.0027379;
// [nama, nama Indonesia, bintang [RA jam, Dek °, magnitudo, warna?], garis [i,j]]  (warna: o jingga, b biru-putih, y kuning)
const CONS=[
["Aries","Domba Jantan",[[2.1194,23.46,2.0,"o"],[1.9106,20.81,2.64],[1.8919,19.29,3.86],[2.8331,27.26,3.63]],[[3,0],[0,1],[1,2]]],
["Taurus","Banteng",[[4.5986,16.51,.85,"o"],[5.4383,28.61,1.65,"b"],[5.6275,21.14,3.0],[4.4781,15.87,3.4],[4.33,15.63,3.65],[4.382,17.54,3.77],[4.477,19.18,3.53],[4.011,12.49,3.47],
  [3.7914,24.1,2.87,"b"],[3.7634,24.37,3.87,"b"],[3.7478,24.11,3.7,"b"],[3.7527,24.47,4.3,"b"],[3.7724,23.95,4.2,"b"],[3.8203,24.05,3.62,"b"],[3.8217,24.14,5.0,"b"]],[[2,0],[0,3],[3,4],[4,5],[5,6],[6,1],[4,7]]],
["Gemini","Kembar",[[7.5767,31.89,1.58],[7.7553,28.03,1.14,"o"],[6.6286,16.4,1.93],[6.7322,25.13,3.0,"o"],[6.3829,22.51,2.88,"o"],[6.2475,22.51,3.28,"o"],[7.3353,21.98,3.5],[7.0686,20.57,3.79]],[[0,3],[3,4],[4,5],[1,6],[6,7],[7,2],[3,6]]],
["Cancer","Kepiting",[[8.2753,9.18,3.52,"o"],[8.7447,18.15,3.94],[8.7214,21.47,4.66],[8.9747,11.86,4.25],[8.7783,28.76,4.02,"y"]],[[0,1],[1,2],[2,4],[1,3]]],
["Leo","Singa",[[10.1394,11.97,1.35,"b"],[11.8177,14.57,2.14,"b"],[10.3328,19.84,2.08,"y"],[11.235,20.52,2.56],[11.2372,15.43,3.34],[9.7642,23.77,2.98,"o"],[10.2781,23.42,3.44],[9.8792,26.0,3.88,"o"],[10.1222,16.76,3.5]],[[0,8],[8,2],[2,6],[6,7],[7,5],[2,3],[3,1],[3,4],[4,1],[0,4]]],
["Virgo","Perawan",[[13.42,-11.16,.97,"b"],[12.694,-1.45,2.74,"y"],[13.036,10.96,2.83,"y"],[13.578,-.6,3.37],[11.845,1.76,3.61],[12.927,3.4,3.38],[14.267,-6.0,4.08,"o"]],[[4,1],[1,5],[5,2],[1,3],[3,0],[3,6]]],
["Libra","Timbangan",[[14.848,-16.04,2.75],[15.283,-9.38,2.61,"b"],[15.592,-14.79,3.91,"o"],[15.067,-25.28,3.29,"o"]],[[0,1],[1,2],[2,3],[3,0]]],
["Scorpius","Kalajengking",[[16.49,-26.43,1.06,"o"],[16.09,-19.8,2.62,"b"],[16.0,-22.62,2.32,"b"],[15.98,-26.11,2.89,"b"],[16.353,-25.59,2.89,"b"],[16.598,-28.21,2.82],[16.836,-34.29,2.29,"o"],[16.865,-38.05,3.0,"b"],[16.9,-42.36,3.6],[17.2,-43.24,3.33,"b"],[17.622,-42.99,1.87,"y"],[17.793,-40.13,3.0,"b"],[17.708,-39.03,2.41,"b"],[17.56,-37.1,1.63,"b"],[17.51,-37.3,2.69,"b"]],[[1,2],[2,3],[2,4],[4,0],[0,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14]]],
["Sagittarius","Pemanah",[[18.4029,-34.38,1.85,"b"],[18.35,-29.83,2.7,"o"],[18.466,-25.42,2.81,"o"],[18.9211,-26.3,2.05,"b"],[19.0436,-29.88,2.6],[18.0966,-30.42,2.99,"o"],[18.7608,-27.0,3.17,"b"],[19.1156,-27.67,3.32]],[[0,1],[1,2],[2,6],[6,3],[3,7],[7,4],[4,0],[1,5]]],
["Capricornus","Kambing Laut",[[20.3003,-12.55,3.57,"y"],[20.3501,-14.78,3.08,"y"],[20.7686,-25.27,4.14],[20.8514,-26.92,4.1],[21.4443,-22.41,3.74],[21.7846,-16.13,2.87],[21.6678,-16.66,3.68],[21.3686,-16.83,4.28],[21.0997,-17.23,4.07]],[[0,1],[1,8],[8,7],[7,6],[6,5],[5,4],[4,3],[3,2],[2,0]]],
["Aquarius","Pembawa Air",[[21.5259,-5.57,2.91,"y"],[22.0964,-.32,2.96,"y"],[22.9108,-15.82,3.27],[22.3609,-1.39,3.84],[22.4803,-.02,3.65],[22.5906,-.12,4.0],[22.4208,1.38,4.66],[20.7947,-9.5,3.77],[22.2807,-7.78,4.16],[22.8767,-7.58,3.74]],[[7,0],[0,1],[1,3],[3,4],[4,5],[3,6],[6,4],[5,9],[9,2]]],
["Pisces","Ikan",[[2.034,2.76,3.82],[1.5242,15.35,3.62,"o"],[1.7567,9.16,4.26],[23.2866,3.28,3.69],[23.9886,6.86,4.0],[23.6656,5.63,4.13],[23.4659,6.38,4.28],[23.0658,3.82,4.53],[1.0494,7.89,4.28],[.8142,7.58,4.44],[1.6881,5.49,4.44],[1.5028,6.14,4.84],[1.2287,7.58,4.9]],[[7,3],[3,6],[6,5],[5,4],[4,9],[9,8],[8,12],[12,11],[11,10],[10,0],[0,2],[2,1]]]
];
const ORION=["Orion","Pemburu",[[5.9195,7.41,.5,"o"],[5.4189,6.35,1.64,"b"],[5.6793,-1.94,1.77,"b"],[5.6036,-1.2,1.69,"b"],[5.5334,-.3,2.23,"b"],[5.2423,-8.2,.13,"b"],[5.7959,-9.67,2.07,"b"],[5.5855,9.93,3.39,"b"]],[[0,2],[2,3],[3,4],[4,1],[1,7],[7,0],[4,5],[2,6]]];
const EXTRA=[[6.7525,-16.72,-1.46,"b"],[7.655,5.22,.38,"y"],[5.2782,46.0,.08,"y"],[14.261,19.18,-.05,"o"],[18.6156,38.78,.03,"b"],[19.8464,8.87,.77,"b"],[20.6905,45.28,1.25,"b"],[22.9608,-29.62,1.16,"b"],
  [6.3992,-52.7,-.74,"y"],[1.6286,-57.24,.46,"b"],[14.0637,-60.37,.61,"b"],[14.66,-60.83,-.27,"y"],[12.4433,-63.1,.77,"b"],[12.7953,-59.69,1.25,"b"],[12.5194,-57.11,1.64,"o"],[12.2524,-58.75,2.8,"b"]];
const COL={o:[1,.66,.42],b:[.72,.82,1],y:[1,.93,.74],w:[.86,.92,1],g:[1,.88,.62]};

// bintang
const ST=[];const add=(ra,dec,m,c="w",ar=false)=>{ST.push({ra,dec,m,c:COL[c],ar});return ST.length-1};
CONS.forEach(c=>{c.idx=c[2].map(s=>add(s[0],s[1],s[2],s[3],true))});   // true = bintang zodiak (lebih besar dan terang)
ORION.idx=ORION[2].map(s=>add(s[0],s[1],s[2],s[3]));
EXTRA.forEach(s=>add(s[0],s[1],s[2],s[3]));
let seed=1234;const rnd=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
for(let i=0;i<Math.round(1100*Q.stars);i++)add(rnd()*24,Math.asin(2*rnd()-1)/D2R,3.5+Math.pow(rnd(),.5)*2,"w");
const gauss=()=>{let s=0;for(let i=0;i<6;i++)s+=rnd();return(s-3)/Math.sqrt(.5)};
for(let i=0;i<Math.round(800*Q.stars);i++){   // pita Bima Sakti: bintang redup terkonsentrasi di bidang galaksi
  const l=rnd()*Math.PI*2,b=gauss()*7*D2R,gx=Math.cos(b)*Math.cos(l),gy=Math.cos(b)*Math.sin(l),gz=Math.sin(b);
  const x=-.0548755604*gx+.4941094279*gy-.867666149*gz,y=-.8734370902*gx-.44482963*gy-.1980763734*gz,z=-.4838350155*gx+.7469822445*gy+.4559837762*gz;
  add(((Math.atan2(y,x)/D2R+360)%360)/15,Math.asin(z)/D2R,5.2+rnd()*1.3,"w");
}

function dir(ra,dec,lst,yaw,out){   // (RA jam, Dek °) -> vektor satuan di scene; utara = -Z, timur = +X
  const H=lst-ra*H2R,d=dec*D2R,cd=Math.cos(d),sd=Math.sin(d),cH=Math.cos(H),sp=Math.sin(PHI),cp=Math.cos(PHI);
  const S=cd*cH*sp-sd*cp,W=cd*Math.sin(H),U=sd*sp+cd*cH*cp,x=-W,cy=Math.cos(yaw),sy=Math.sin(yaw);
  return out.set(x*cy+S*sy,U,-x*sy+S*cy);
}
// Aries (Hamal) terbit di tengah pandangan awal pada ketinggian ~12°
const HAMAL=CONS[0][2][0],dH=HAMAL[1]*D2R,cosH=(Math.sin(12*D2R)-Math.sin(dH)*Math.sin(PHI))/(Math.cos(dH)*Math.cos(PHI));
const LST0=HAMAL[0]*H2R-Math.acos(Math.min(1,cosH));
const t0=dir(HAMAL[0],HAMAL[1],LST0,0,new V3()),YAW=Math.atan2(t0.x,-t0.z);

// ---- bintang (Points) ----
const N=ST.length,pos=new Float32Array(N*3),sz=new Float32Array(N),br=new Float32Array(N),cl=new Float32Array(N*3),ph=new Float32Array(N);
ST.forEach((s,i)=>{
  const k=s.ar?1.22:1;
  sz[i]=Math.min(10,Math.max(1.4,1.5+(5.6-s.m)*.95))*k;br[i]=Math.min(1.5,Math.max(.2,.28+(5.4-s.m)*.2))*(s.ar?1.28:1);
  cl.set(s.c,i*3);ph[i]=rnd();
});
const sg=new THREE.BufferGeometry();
sg.setAttribute("position",new THREE.BufferAttribute(pos,3));sg.setAttribute("aSize",new THREE.BufferAttribute(sz,1));sg.setAttribute("aBri",new THREE.BufferAttribute(br,1));
sg.setAttribute("aCol",new THREE.BufferAttribute(cl,3));sg.setAttribute("aPh",new THREE.BufferAttribute(ph,1));
const uni={uPx:{value:Math.min(window.devicePixelRatio||1,Q.pr)},uT:{value:0},uStar:{value:1},uMoon:{value:new V3(-.367,.208,-.907)},uLin:{value:0}};
const stars=new THREE.Points(sg,new THREE.ShaderMaterial({uniforms:uni,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,
  vertexShader:`attribute float aSize,aBri,aPh;attribute vec3 aCol;uniform float uPx,uT,uStar;uniform vec3 uMoon;varying vec3 vC;varying float vA;
  void main(){vec3 n=normalize(position);float ext=smoothstep(-.02,.16,n.y);                       // ekstingsi atmosfer dekat horizon
    float wash=1.-.92*exp(-(1.-dot(n,normalize(uMoon)))*70.);                                      // bulan purnama memudarkan bintang di sekitarnya
    float tw=1.+.18*sin(uT*(2.+aPh*3.)+aPh*40.);vA=aBri*ext*wash*tw*uStar;vC=aCol;
    gl_PointSize=aSize*uPx*(.85+.15*tw);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float uLin;varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(mix(vC,pow(vC,vec3(2.2)),uLin),exp(-d*d*4.)*vA);}`}));
stars.frustumCulled=false;stars.renderOrder=1;scene.add(stars);

// ---- garis rasi (per rasi), halo Aries, label nama (muncul saat diketuk) ----
const ALL=[...CONS,ORION];
const mkLines=(pairs,color)=>{const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(new Float32Array(pairs.length*6),3));
  const m=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));m.frustumCulled=false;m.renderOrder=1;scene.add(m);return{m,pairs}};
const lines=ALL.map((c,ci)=>mkLines(c[3].map(([a,b])=>[c.idx[a],c.idx[b]]),0x9fc0f0));
const halos=[];
CONS.forEach((c,ci)=>c.idx.forEach(i=>{if(ST[i].m<3.4){
  const col=new THREE.Color(...ST[i].c).lerp(new THREE.Color(1,.88,.65),.35);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW,color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,opacity:0}));
  sp.scale.setScalar(ST[i].m<2.2?30:ST[i].m<3?22:15);scene.add(sp);halos.push({s:sp,i,ci})}}));
const labs=ALL.map((c,ci)=>({rec:makeLabel("lbl-const"+(ci===0?" aries":""),ci===0?"Aries · Domba Jantan":`${c[0]} · ${c[1]}`,new V3(),"#bcd0f0",()=>{},{hidden:true,far:true,min:1,max:1}),c}));

// ---- keadaan ----
let hours=0,lst=LST0,level=1,nextMeteor=7,sel=-1,selT=0,selStar=-1,speed=30,acc=0;
const tmp=new V3(),cen=new V3();
function recompute(){
  for(let i=0;i<N;i++){dir(ST[i].ra,ST[i].dec,lst,YAW,tmp).multiplyScalar(R);pos[i*3]=tmp.x;pos[i*3+1]=tmp.y;pos[i*3+2]=tmp.z}
  sg.attributes.position.needsUpdate=true;
  for(const g of lines){const a=g.m.geometry.attributes.position.array;g.pairs.forEach(([p,q],k)=>{a.set(pos.subarray(p*3,p*3+3),k*6);a.set(pos.subarray(q*3,q*3+3),k*6+3)});g.m.geometry.attributes.position.needsUpdate=true}
  halos.forEach(h=>h.s.position.set(pos[h.i*3],pos[h.i*3+1],pos[h.i*3+2]));
  placeLabel();refreshLabels();
}
// nama rasi diletakkan tepat di bawah bintang yang diketuk (bukan di titik tengah rasi, yang bisa jauh di luar layar)
function placeLabel(){if(sel<0||selStar<0)return;const r=labs[sel].rec;r.world.set(pos[selStar*3]*.99,pos[selStar*3+1]*.99-9,pos[selStar*3+2]*.99);r.alt=pos[selStar*3+1]/R}
const refreshLabels=()=>labs.forEach(({rec},ci)=>{rec.target=ci===sel&&rec.alt>.05&&level>.5?1:0});
recompute();

export function setSkyHours(h){hours=h;lst=LST0+h*H2R*SID;recompute()}
export const skyHours=()=>hours;
export function setSkySpeed(v){speed=v}   // detik langit per detik nyata; 0 = jeda
export function setSkyLinear(on){uni.uLin.value=on?1:0;MET.forEach(m=>{m.m.material.uniforms.uLin.value=on?1:0})}
export function setStarLevel(l,moon){level=l;uni.uStar.value=Math.min(1,l);uni.uMoon.value.copy(moon).normalize();stars.visible=l>.02}

// ketuk bintang -> nama rasi + garisnya muncul; ketuk di tempat lain -> hilang
const pv=new V3();
export function pickSky(x,y){
  if(level<.5){return false}
  let best=-1,bi=-1,bd=28*28;const w=innerWidth,h=innerHeight;
  ALL.forEach((c,ci)=>c.idx.forEach(i=>{
    pv.set(pos[i*3],pos[i*3+1],pos[i*3+2]);if(pv.y<R*.03)return;   // hanya yang di atas horizon
    pv.project(camera);if(pv.z>1)return;
    const dx=(pv.x*.5+.5)*w-x,dy=(-pv.y*.5+.5)*h-y,d=dx*dx+dy*dy;if(d<bd){bd=d;best=ci;bi=i}
  }));
  if(best<0){if(sel>=0){sel=-1;refreshLabels()}return false}
  sel=best;selStar=bi;selT=8;placeLabel();refreshLabels();sfx.star();return true;
}

// ---- bintang jatuh ----
const MET=[0,1].slice(0,Q.meteors).map(()=>{
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(new Float32Array(12),3));g.setAttribute("aAlong",new THREE.BufferAttribute(new Float32Array([0,0,1,1]),1));g.setIndex([0,1,2,2,1,3]);
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,side:THREE.DoubleSide,uniforms:{uA:{value:0},uLin:{value:0}},
    vertexShader:"attribute float aAlong;varying float vL;void main(){vL=aAlong;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"varying float vL;uniform float uA,uLin;void main(){vec3 c=mix(vec3(1.,.97,.9),vec3(.6,.75,1.),vL);gl_FragColor=vec4(mix(c,pow(c,vec3(2.2)),uLin),pow(1.-vL,2.2)*uA);}"}));
  m.frustumCulled=false;m.visible=false;m.renderOrder=2;scene.add(m);return{m,on:false,t:0,dur:1,speed:1,rad:new V3(),tan:new V3()};
});
const hp=new V3(),tp=new V3(),pr=new V3(),fw=new V3(),LEN=.16;
function spawn(me){
  camera.getWorldDirection(fw);const yaw=Math.atan2(fw.x,-fw.z)+(Math.random()-.5)*1.3,el=(14+Math.random()*38)*D2R;
  me.rad.set(Math.sin(yaw)*Math.cos(el),Math.sin(el),-Math.cos(yaw)*Math.cos(el));
  me.tan.crossVectors(me.rad,tmp.set(Math.random()-.5,Math.random()-.5,Math.random()-.5)).normalize();if(me.tan.y>0)me.tan.negate();   // selalu jatuh ke bawah
  me.t=0;me.dur=.9+Math.random()*.7;me.speed=.7/me.dur;me.on=true;me.m.visible=true;
}
function stepMeteor(me,dt){
  me.t+=dt;if(me.t>=me.dur){me.on=false;me.m.visible=false;return}
  const th=me.t*me.speed,tt=th-LEN;
  hp.copy(me.rad).multiplyScalar(Math.cos(th)).addScaledVector(me.tan,Math.sin(th)).multiplyScalar(R*.97);
  tp.copy(me.rad).multiplyScalar(Math.cos(tt)).addScaledVector(me.tan,Math.sin(tt)).multiplyScalar(R*.97);
  pr.crossVectors(tmp.copy(hp).sub(camera.position),tmp.copy(tp).sub(hp)).normalize();
  const a=me.m.geometry.attributes.position.array;
  [[hp,1.3],[hp,-1.3],[tp,.1],[tp,-.1]].forEach(([v,w],i)=>{a[i*3]=v.x+pr.x*w;a[i*3+1]=v.y+pr.y*w;a[i*3+2]=v.z+pr.z*w});
  me.m.geometry.attributes.position.needsUpdate=true;
  me.m.material.uniforms.uA.value=Math.min(1,me.t/.12)*Math.min(1,(me.dur-me.t)/.3)*.95;
}

export function updateSky(dt,t){
  uni.uT.value=t;
  if(speed>0){hours+=dt*speed/3600;lst=LST0+hours*H2R*SID;acc+=dt;if(acc>(speed>=300?0:Q.pr<=1?.1:.05)){acc=0;recompute()}}   // langit bergerak otomatis
  const on=level>.5,k=Math.min(1,dt*3);
  if(sel>=0){selT-=dt;if(selT<=0){sel=-1;refreshLabels()}}
  lines.forEach((g,ci)=>{const tg=on?(ci===sel?.85:(ci<12?.16:0)):0;g.m.material.opacity+=(tg-g.m.material.opacity)*k;g.m.visible=g.m.material.opacity>.01});   // Aries: garis emas tipis selalu ada; rasi lain hanya saat dipilih
  halos.forEach(({s,i,ci})=>{const tg=on?(.26+.08*Math.sin(t*1.6+i))*(sel===ci?1.7:1):0;s.material.opacity+=(tg-s.material.opacity)*k;s.visible=s.material.opacity>.01});
  if(on&&!document.hidden){nextMeteor-=dt;if(nextMeteor<=0){const f=MET.find(x=>!x.on);if(f)spawn(f);nextMeteor=14+Math.random()*26}}
  MET.forEach(m=>{if(m.on)stepMeteor(m,dt)});
}
