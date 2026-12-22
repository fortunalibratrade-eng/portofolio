/* Pegunungan realistis: medan tinggi (heightfield) dengan punggungan "ridged noise", lereng ber-normal halus,
   warna per titik dari tinggi dan kemiringan (batuan kebiruan, kaki gelap, salju di bagian tinggi yang landai). */
import * as THREE from 'three';

const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
function vnoise(x,y){
  const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  const a=hash(xi,yi),b=hash(xi+1,yi),c=hash(xi,yi+1),d=hash(xi+1,yi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;
}
function ridged(x,y){let a=.5,f=1,s=0,w=1;for(let i=0;i<6;i++){let n=1-Math.abs(vnoise(x*f,y*f)*2-1);n*=n;s+=n*a*w;w=Math.min(1,n*2.2);f*=2.03;a*=.5}return s}
function fbm(x,y){let a=.5,f=1,s=0;for(let i=0;i<4;i++){s+=vnoise(x*f,y*f)*a;f*=2.1;a*=.5}return s}

function mountain(R,H,seed,seg){
  const g=new THREE.PlaneGeometry(2*R,2*R,seg,seg);g.rotateX(-Math.PI/2);
  const p=g.attributes.position,n=p.count,h=new Float32Array(n);
  for(let i=0;i<n;i++){
    const x=p.getX(i),z=p.getZ(i),d=Math.hypot(x,z)/R;
    const dd=Math.min(1,d*(1+.28*(fbm(x*.02+seed,z*.02)-.5)));            // siluet tidak berupa lingkaran sempurna
    const env=Math.pow(Math.max(0,1-dd),1.55);
    const y=H*env*(.28+1.05*ridged(x*.018+seed*3.1,z*.018-seed))+(fbm(x*.05,z*.05+seed)-.5)*H*.05*env;
    p.setY(i,y);h[i]=y;
  }
  g.computeVertexNormals();
  const nr=g.attributes.normal,col=new Float32Array(n*3),c=new THREE.Color(),snow=new THREE.Color(.78,.85,.97),foot=new THREE.Color(.03,.05,.05);
  for(let i=0;i<n;i++){
    const t=Math.min(1,h[i]/H),slope=1-nr.getY(i),rock=.07+.11*t+.07*slope;
    c.setRGB(rock*.9,rock*1.02,rock*1.22);
    if(t>.5)c.lerp(snow,Math.min(1,Math.max(0,(t-.5)*2)*(1-Math.min(1,slope*1.9))*1.15));
    if(t<.18)c.lerp(foot,(1-t/.18)*.5);
    col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;
  }
  g.setAttribute("color",new THREE.BufferAttribute(col,3));
  return g;
}

export function buildMountains(parent,segBack){
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96,metalness:0});
  // [azimut° dari arah belakang (+ ke kanan), jarak, radius dasar, tinggi puncak]: busur belakang tinggi seperti pada gambar acuan
  const back=[[-76,178,88,38],[-54,196,104,50],[-31,172,80,34],[-9,190,98,54],[13,176,84,40],[35,192,102,46],[58,174,86,35],[80,186,96,42]];
  const ring=[];for(let a=100;a<=260;a+=20)ring.push([a,180+(a%40)*.5,84,24+((a*7)%12)]);
  [...back.map(m=>[...m,segBack]),...ring.map(m=>[...m,Math.round(segBack*.55)])].forEach(([az,d,R,H,seg],i)=>{
    const m=new THREE.Mesh(mountain(R,H,i*2.3+.7,seg),mat),t=az*Math.PI/180;
    m.position.set(Math.sin(t)*d,-13.2,-Math.cos(t)*d);m.rotation.y=i*1.3;parent.add(m);
  });
}
