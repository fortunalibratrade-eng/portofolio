/* Ikan yang sesekali melompat dari air lalu masuk lagi: arwana, ikan mas, koi, dan cupang.
   Tubuh dibentuk dari penampang superelips sepanjang sumbu, sisik punya peta normal sungguhan, sirip tembus cahaya dengan jari-jari,
   tubuh meliuk di shader, lintasan lompat berbentuk parabola, percikan dan riak saat keluar/masuk air. */
import * as THREE from 'three';
import {scene,camera} from './scene.js';
import {intro} from './intro.js';
import {createFX} from './debris.js';
import {sfx} from './audio.js';
import {V3} from './util.js';
import {Q} from './quality.js';
import {rng,normalFromHeight,tex,SIZE} from './textures.js';

const WATER=-11.3,G=15,TS=Math.min(512,Math.max(128,SIZE));
const PAL={
  arwana:{back:"#69737f",side:"#b9c4cc",belly:"#ebe8de",edge:.28,shine:.24,sheen:"255,196,140",fin:"#d7a86a"},
  mas:{back:"#d4441a",side:"#ff8a24",belly:"#ffd7a0",edge:.2,shine:.14,sheen:"255,230,170",fin:"#ff9a3a"},
  koi:{back:"#f1ebe0",side:"#f1ebe0",belly:"#f8f4ea",edge:.12,shine:.12,sheen:"255,255,255",fin:"#f4eee2"},
  cupang:{back:"#8c0f1c",side:"#c3202e",belly:"#d96a58",edge:.3,shine:.26,sheen:"50,120,235",fin:"#c4202f"}
};
// profil tubuh: t=0 hidung ... 1 ekor -> tinggi dan lebar relatif
const prof=(t,k)=>{const e=Math.pow(Math.sin(Math.PI*Math.pow(Math.min(1,Math.max(0,t)),k.nose)),k.full);const taper=1-k.tail*smooth(.6,1,t);return Math.max(.05,e*taper)};
function smooth(a,b,x){x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)}
const SPECIES=[
  {id:"arwana",name:"Arwana",L:3.8,H:.62,W:.36,k:{nose:.55,full:.7,tail:.8},mouth:.16,barbels:true,eye:.9,metal:.7,rough:.3,
   fins:{dorsal:[.56,.9,.12],anal:[.5,.88,.11],caudal:["round",.2,.26],pect:[.2,.1],pelv:[.1,.07]}},
  {id:"mas",name:"Ikan Mas",L:2.2,H:1.15,W:.74,k:{nose:.85,full:.9,tail:.75},mouth:0,barbels:false,eye:1.3,metal:.18,rough:.4,
   fins:{dorsal:[.28,.66,.34],anal:[.62,.8,.14],caudal:["fan",.62,.7],pect:[.2,.13],pelv:[.14,.1]}},
  {id:"koi",name:"Koi",L:3.0,H:.8,W:.62,k:{nose:.7,full:.85,tail:.78},mouth:0,barbels:true,eye:1,metal:.12,rough:.38,
   fins:{dorsal:[.36,.66,.2],anal:[.62,.8,.1],caudal:["fork",.3,.34],pect:[.2,.12],pelv:[.12,.09]}},
  {id:"cupang",name:"Cupang",L:1.8,H:.62,W:.4,k:{nose:.75,full:.85,tail:.7},mouth:.04,barbels:false,eye:1.2,metal:.3,rough:.35,
   fins:{dorsal:[.4,.72,.38],anal:[.45,.82,.34],caudal:["long",.85,.8],pect:[.18,.12],pelv:[.2,.2]}}
];

/* ---------- tekstur: kulit bersisik (warna + normal), pola koi, sirip berjari-jari ---------- */
function skin(sp){
  const pal=PAL[sp.id],r=rng(sp.id.length*37+5),c=document.createElement("canvas");c.width=c.height=TS;const x=c.getContext("2d");
  const g=x.createLinearGradient(0,0,0,TS);g.addColorStop(0,pal.side);g.addColorStop(.25,pal.back);g.addColorStop(.5,pal.side);g.addColorStop(.75,pal.belly);g.addColorStop(1,pal.side);
  x.fillStyle=g;x.fillRect(0,0,TS,TS);
  if(sp.id==="koi")koiPatches(x,r);
  const hc=document.createElement("canvas");hc.width=hc.height=TS;const hx=hc.getContext("2d");hx.fillStyle="#6a6a6a";hx.fillRect(0,0,TS,TS);
  const per=2*Math.PI*Math.sqrt((sp.H*sp.H+sp.W*sp.W)/8),kx=Math.min(1,per/sp.L),ss=TS/32;    // sisik berbentuk wajar: lebar dalam satuan tekstur diperkecil sesuai perbandingan panjang/keliling
  for(let row=0;row*ss*.62<TS+ss;row++){const cy=row*ss*.62;for(let col=-1;col*ss*kx<TS+ss;col++){const cx=col*ss*kx+(row%2)*ss*kx/2;
    for(const [ctx,hm] of [[x,false],[hx,true]]){
      ctx.save();ctx.translate(cx,cy);ctx.scale(kx,1);ctx.beginPath();ctx.arc(0,0,ss*.64,-Math.PI/2,Math.PI/2);ctx.closePath();
      if(hm){const gr=ctx.createRadialGradient(-ss*.15,0,0,0,0,ss*.64);gr.addColorStop(0,"#fff");gr.addColorStop(1,"#2a2a2a");ctx.fillStyle=gr;ctx.fill()}
      else{const l=(r()-.5)*.2;ctx.fillStyle=`rgba(${l>0?255:0},${l>0?255:0},${l>0?255:0},${Math.abs(l)})`;ctx.fill();
        ctx.strokeStyle=`rgba(0,0,0,${pal.edge})`;ctx.lineWidth=ss*.07;ctx.stroke();
        ctx.strokeStyle=`rgba(${pal.sheen},${pal.shine})`;ctx.lineWidth=ss*.1;ctx.beginPath();ctx.arc(0,0,ss*.5,-1,1);ctx.stroke()}
      ctx.restore();
    }
  }}
  const d=hx.getImageData(0,0,TS,TS).data,h=new Float32Array(TS*TS);for(let i=0;i<h.length;i++)h[i]=d[i*4]/255;
  return{map:tex(c,true,false),normalMap:tex(normalFromHeight(h,TS,2.6,true),false,false)};
}
function koiPatches(x,r){
  const c2=document.createElement("canvas");c2.width=c2.height=TS;const y=c2.getContext("2d");
  for(let i=0;i<8;i++){const cx=r()*TS,cy=TS*(.04+r()*.5),rx=TS*(.07+r()*.13),ry=rx*(.5+r()*.4);
    y.save();y.translate(cx,cy);y.scale(1,ry/rx);const g=y.createRadialGradient(0,0,0,0,0,rx);g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(1,"rgba(255,255,255,0)");y.fillStyle=g;y.fillRect(-rx,-rx,rx*2,rx*2);y.restore()}
  const id=y.getImageData(0,0,TS,TS),d=id.data;
  for(let k=0;k<d.length;k+=4){const a=d[k+3]/255,m=Math.min(1,Math.max(0,(a-.42)/.14));d[k]=226;d[k+1]=66;d[k+2]=30;d[k+3]=m*255}   // tepi petak merah-jingga dipertegas
  y.putImageData(id,0,0);x.drawImage(c2,0,0);
  x.fillStyle="rgba(20,18,18,.85)";for(let i=0;i<9;i++){x.beginPath();x.ellipse(r()*TS,TS*(.05+r()*.4),TS*(.01+r()*.02),TS*(.008+r()*.015),r()*3,0,6.28);x.fill()}
}
function finTexture(col){
  const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d"),cc=new THREE.Color(col);
  const rgb=`${cc.r*255|0},${cc.g*255|0},${cc.b*255|0}`,g=x.createRadialGradient(64,128,4,64,128,128);
  g.addColorStop(0,`rgba(${rgb},.62)`);g.addColorStop(1,`rgba(${rgb},.14)`);x.fillStyle=g;x.fillRect(0,0,128,128);
  for(let k=0;k<26;k++){const a=-Math.PI/2+(k/25-.5)*2.1;x.strokeStyle=`rgba(${rgb},${.55+.3*((k*7)%3)/3})`;x.lineWidth=1.2;x.beginPath();x.moveTo(64,128);x.lineTo(64+Math.cos(a)*190,128+Math.sin(a)*190);x.stroke()}   // jari-jari sirip
  return tex(c,true,false);
}

/* ---------- geometri ---------- */
function bodyGeo(sp,seg,rad){
  const pos=[],uv=[],idx=[],{L,H,W,k}=sp;
  for(let i=0;i<=seg;i++){
    const t=i/seg,p=prof(t,k),h=p*H/2,w=p*W/2,xx=L*(.5-t),up=sp.mouth*H*Math.max(0,1-t*7);
    for(let j=0;j<=rad;j++){
      const a=j/rad*Math.PI*2,sa=Math.sin(a),ca=Math.cos(a),e=2/2.4;
      const yy=Math.sign(sa)*Math.pow(Math.abs(sa),e)*h*(sa<0?.82:1),zz=Math.sign(ca)*Math.pow(Math.abs(ca),e)*w;
      pos.push(xx,yy+up,zz);uv.push(t,j/rad);
    }
  }
  for(let i=0;i<seg;i++)for(let j=0;j<rad;j++){const a=i*(rad+1)+j,b=a+rad+1;idx.push(a,b,a+1,a+1,b,b+1)}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
function finGeo(pts){
  const sh=new THREE.Shape();pts.forEach(([x,y],i)=>i?sh.lineTo(x,y):sh.moveTo(x,y));
  const g=new THREE.ShapeGeometry(sh,4),p=g.attributes.position,uv=g.attributes.uv;let mx=1e9,Mx=-1e9,my=1e9,My=-1e9;
  for(let i=0;i<p.count;i++){mx=Math.min(mx,p.getX(i));Mx=Math.max(Mx,p.getX(i));my=Math.min(my,p.getY(i));My=Math.max(My,p.getY(i))}
  for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)-mx)/(Mx-mx||1),(p.getY(i)-my)/(My-my||1));
  return g;
}
const xAt=(sp,t)=>sp.L*(.5-t),topY=(sp,t)=>prof(t,sp.k)*sp.H/2;
function dorsalPts(sp,a,b,hh,up){   // sirip punggung/dubur: tepi bergelombang
  const s=up?1:-1,y=t=>s*(up?topY(sp,t):topY(sp,t)*.82),H=hh*sp.L;
  return[[xAt(sp,b),y(b)],[xAt(sp,a),y(a)],[xAt(sp,a)-.02*sp.L,y(a)+s*H*.55],[xAt(sp,(a+b)/2),y((a+b)/2)+s*H],[xAt(sp,b)+.04*sp.L,y(b)+s*H*.7],[xAt(sp,b),y(b)+s*H*.25]];
}
function caudalPts(sp,type,len,spread){
  const x0=-sp.L/2+.01*sp.L,l=len*sp.L*(type==="round"?1:.9),s=spread*sp.H*.5;
  if(type==="round")return[[x0,0],[x0-l*.4,s*.7],[x0-l*.9,s*.6],[x0-l,0],[x0-l*.9,-s*.6],[x0-l*.4,-s*.7]];
  if(type==="fork")return[[x0,0],[x0-l*.5,s*.75],[x0-l,s*1.15],[x0-l*.62,s*.12],[x0-l*.55,0],[x0-l*.62,-s*.12],[x0-l,-s*1.15],[x0-l*.5,-s*.75]];
  if(type==="fan")return[[x0,0],[x0-l*.3,s*.9],[x0-l*.75,s*1.5],[x0-l*1.05,s*.9],[x0-l*.7,s*.2],[x0-l*1.1,0],[x0-l*.7,-s*.2],[x0-l*1.05,-s*.9],[x0-l*.75,-s*1.5],[x0-l*.3,-s*.9]];
  return[[x0,0],[x0-l*.3,s*.8],[x0-l*.7,s*1.4],[x0-l*1.05,s*1.0],[x0-l*.85,s*.3],[x0-l*1.1,0],[x0-l*.85,-s*.3],[x0-l*1.05,-s*1.0],[x0-l*.7,-s*1.4],[x0-l*.3,-s*.8]];   // cupang: ekor panjang melambai
}

/* ---------- membangun satu ikan ---------- */
const cache={};
function build(sp){
  const c=cache[sp.id]||(cache[sp.id]={body:bodyGeo(sp,Q.fishSeg,Math.round(Q.fishSeg*.7)),skin:skin(sp),finT:finTexture(PAL[sp.id].fin)}),{L,H,W}=sp;
  const U={uPh:{value:0},uAmp:{value:0},uL:{value:L},uK:{value:5.5/L}};
  const bend=m=>{m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nuniform float uPh,uAmp,uL,uK;").replace("#include <begin_vertex>","#include <begin_vertex>\nfloat wg=clamp((.18-transformed.x/uL)/.7,0.,1.);wg*=wg;transformed.z+=sin(uPh+transformed.x*uK)*uAmp*uL*wg;")}};
  const body=new THREE.Mesh(c.body,new THREE.MeshStandardMaterial({map:c.skin.map,normalMap:c.skin.normalMap,normalScale:new THREE.Vector2(.9,.9),metalness:sp.metal,roughness:sp.rough}));bend(body.material);
  const finM=()=>{const m=new THREE.MeshStandardMaterial({map:c.finT,transparent:true,side:THREE.DoubleSide,depthWrite:false,roughness:.55,metalness:0});bend(m);return m};
  const g=new THREE.Group();g.add(body);
  const F=sp.fins,fm=finM();
  g.add(new THREE.Mesh(finGeo(dorsalPts(sp,F.dorsal[0],F.dorsal[1],F.dorsal[2],true)),fm));
  g.add(new THREE.Mesh(finGeo(dorsalPts(sp,F.anal[0],F.anal[1],F.anal[2],false)),fm));
  g.add(new THREE.Mesh(finGeo(caudalPts(sp,F.caudal[0],F.caudal[1],F.caudal[2])),fm));
  [-1,1].forEach(s=>{   // sirip dada dan perut
    const pe=new THREE.Mesh(finGeo([[0,0],[-.06*L,.05*L*F.pect[1]*4],[-F.pect[0]*L,.04*L*F.pect[1]*3],[-F.pect[0]*L*1.05,-.01*L],[-.07*L,-.03*L]]),fm);
    pe.position.set(xAt(sp,.2),-.18*H,s*prof(.2,sp.k)*W*.45);pe.rotation.x=s*1.15;g.add(pe);
    const pv=new THREE.Mesh(finGeo([[0,0],[-.05*L,.04*L],[-F.pelv[0]*L,.02*L],[-F.pelv[0]*L*.9,-.02*L]]),fm);
    pv.position.set(xAt(sp,.45),-prof(.45,sp.k)*H*.4,s*prof(.45,sp.k)*W*.3);pv.rotation.x=s*1.3;g.add(pv);
  });
  const eyeM=new THREE.MeshStandardMaterial({color:0x07080a,roughness:.1,metalness:.2}),er=.04*H*sp.eye+.012;
  [-1,1].forEach(s=>{const e=new THREE.Mesh(new THREE.SphereGeometry(er,12,10),eyeM);e.position.set(xAt(sp,.085),topY(sp,.085)*.35+sp.mouth*H*.5,s*prof(.085,sp.k)*W*.46);g.add(e)});
  if(sp.barbels){const bm=new THREE.MeshStandardMaterial({color:PAL[sp.id].belly,roughness:.6});[-1,1].forEach(s=>{const b=new THREE.Mesh(new THREE.CylinderGeometry(.006*L,.003*L,.1*L,6),bm);b.position.set(xAt(sp,.01)+.03*L,-.1*H,s*.03*W);b.rotation.z=1.2;b.rotation.x=s*.4;g.add(b)})}
  g.visible=false;return{sp,g,U,t:0,T:1,p0:new V3(),v:new V3(),on:false,ph:0,roll:0};
}

/* ---------- animasi lompat ---------- */
const fx=createFX(new THREE.MeshBasicMaterial()),fish=SPECIES.map(build),active=[],tmp=new V3(),vel=new V3(),X=new V3(1,0,0),qt=new THREE.Quaternion(),qr=new THREE.Quaternion();
let next=5;
fish.forEach(f=>scene.add(f.g));
function spot(out){
  camera.getWorldDirection(tmp);const yaw=Math.atan2(tmp.x,-tmp.z);
  for(let k=0;k<12;k++){
    const d=24+Math.random()*24,a=yaw+(Math.random()-.5)*.9,x=camera.position.x+Math.sin(a)*d,z=camera.position.z-Math.cos(a)*d;
    if(Math.hypot(x,z)>21&&Math.hypot(x-31,z+34)>26){return out.set(x,WATER,z)}
  }
  return out.set(camera.position.x+8,WATER,camera.position.z-30);
}
export function launch(i=Math.floor(Math.random()*fish.length)){
  const f=fish[i];if(f.on||active.length>=Q.fish)return false;
  spot(f.p0);const sp=f.sp,psi=Math.random()*Math.PI*2,hv=4+Math.random()*3.5,vy=9+Math.random()*3;
  f.p0.y=WATER-sp.L*.45;f.v.set(Math.cos(psi)*hv,vy,Math.sin(psi)*hv);f.T=2*vy/G;f.t=0;f.on=true;f.ph=Math.random()*6;f.roll=(Math.random()-.5)*5;f.splashed=false;f.g.position.copy(f.p0);f.g.quaternion.setFromUnitVectors(X,vel.copy(f.v).normalize());f.g.visible=true;active.push(f);   // posisi & arah hidung langsung, agar tidak sempat tampil di titik asal
  fx.splash(f.p0.x,f.p0.z,16,.9);fx.puff(tmp.set(f.p0.x,WATER+.4,f.p0.z),{size:5,color:0xe8f2ff,a:.18,dur:1.2,rise:.8});sfx.splash(.4);
  return true;
}
export function updateFish(dt,t){
  fx.update(dt);
  if(!intro.active&&!document.hidden){next-=dt;if(next<=0){launch();if(Math.random()<.3)setTimeout(()=>launch(),400+Math.random()*500);next=5+Math.random()*7}}
  for(let i=active.length-1;i>=0;i--){
    const f=active[i];f.t+=dt;const tt=f.t;
    f.g.position.set(f.p0.x+f.v.x*tt,f.p0.y+f.v.y*tt-.5*G*tt*tt,f.p0.z+f.v.z*tt);
    vel.set(f.v.x,f.v.y-G*tt,f.v.z).normalize();
    qt.setFromUnitVectors(X,vel);qr.setFromAxisAngle(X,Math.sin(tt*3+f.ph)*.35+f.roll*Math.min(1,tt));f.g.quaternion.copy(qt).multiply(qr);
    f.U.uPh.value+=dt*(18+f.sp.L*0);f.U.uAmp.value=.13*Math.max(.15,1-tt/f.T*.7);
    if(!f.splashed&&tt>=f.T-.08){f.splashed=true;fx.splash(f.g.position.x,f.g.position.z,22,1.15);fx.puff(tmp.set(f.g.position.x,WATER+.5,f.g.position.z),{size:6,color:0xe8f2ff,a:.2,dur:1.4,rise:.8});sfx.splash(.55)}
    if(tt>f.T+.5){f.on=false;f.g.visible=false;active.splice(i,1)}
  }
}
