/* Tekstur prosedural berbasis kanvas: peta tinggi -> peta normal sungguhan (Sobel), noise bertingkat, dan normal air yang bisa diulang.
   Ukuran mengikuti tingkat kualitas perangkat. Semua dibuat di sisi klien; tanpa berkas gambar. */
import * as THREE from 'three';
import {Q} from './quality.js';

export const SIZE=Q.tex;
export function rng(seed){let s=seed|0;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hash=(x,y,s)=>{const v=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453;return v-Math.floor(v)};
export function vnoise(x,y,s=0){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  const a=hash(xi,yi,s),b=hash(xi+1,yi,s),c=hash(xi,yi+1,s),d=hash(xi+1,yi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
export function fbm(x,y,s=0,o=4){let a=.5,f=1,t=0;for(let i=0;i<o;i++){t+=vnoise(x*f,y*f,s+i*7)*a;f*=2.03;a*=.5}return t}

// Float32 tinggi [0..1] (size*size) -> kanvas peta normal (ruang singgung, Y ke atas). wrap=true agar bisa diulang tanpa sambungan.
export function normalFromHeight(h,size,strength=2,wrap=true){
  const c=document.createElement("canvas");c.width=c.height=size;const x=c.getContext("2d"),img=x.createImageData(size,size),d=img.data;
  const at=(i,j)=>{if(wrap){i=(i+size)%size;j=(j+size)%size}else{i=Math.min(size-1,Math.max(0,i));j=Math.min(size-1,Math.max(0,j))}return h[j*size+i]};
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const dx=(at(i+1,j-1)+2*at(i+1,j)+at(i+1,j+1))-(at(i-1,j-1)+2*at(i-1,j)+at(i-1,j+1));
    const dy=(at(i-1,j+1)+2*at(i,j+1)+at(i+1,j+1))-(at(i-1,j-1)+2*at(i,j-1)+at(i+1,j-1));
    let nx=-dx*strength,ny=dy*strength,nz=1;const l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;
    const p=(j*size+i)*4;d[p]=(nx*.5+.5)*255;d[p+1]=(ny*.5+.5)*255;d[p+2]=(nz*.5+.5)*255;d[p+3]=255;
  }
  x.putImageData(img,0,0);return c;
}
const tex=(c,srgb=true,repeat=true)=>{const t=new THREE.CanvasTexture(c);if(repeat)t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Q.tex>=512?8:2;return t};
export {tex};

// normal air: jumlah gelombang sinus berfrekuensi bulat (jadi tileable) dengan arah dan fase acak
export function waterNormals(){
  const size=Math.min(512,SIZE),r=rng(77),w=[];
  for(let k=0;k<14;k++)w.push({fx:Math.floor(r()*9)-4||2,fy:Math.floor(r()*9)-4||3,a:.4+r()*.6,p:r()*6.28});
  const h=new Float32Array(size*size);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){let v=0;for(const q of w)v+=q.a/(Math.hypot(q.fx,q.fy))*Math.sin(2*Math.PI*(q.fx*i+q.fy*j)/size+q.p);h[j*size+i]=v*.12+.5}
  return tex(normalFromHeight(h,size,7),false);
}

/* ---------- dinding batu bata (blok ashlar): warna bervariasi, mortar lebih rendah, sudut blok membulat, bintik/lubang kecil, lumut dan kotoran di bagian bawah ---------- */
export function masonry(o={}){
  const size=o.size||SIZE,seed=o.seed||5,r=rng(seed),rows=o.rows||6,tint=o.tint||[128,112,92],moss=o.moss??.5;
  const h=new Float32Array(size*size).fill(.12),col=new Uint8ClampedArray(size*size*4),rg=new Uint8ClampedArray(size*size*4),rh=size/rows,gap=Math.max(2,Math.round(size/170));
  for(let i=0;i<size*size;i++){const p=i*4;col[p]=tint[0]*.42;col[p+1]=tint[1]*.4;col[p+2]=tint[2]*.38;col[p+3]=255;rg[p]=rg[p+1]=rg[p+2]=245;rg[p+3]=255}   // mortar
  for(let j=0;j<rows;j++){
    let px=-r()*size/4;
    while(px<size){
      const bw=size/(2.1+r()*1.7),x0=Math.round(px+gap),w=Math.round(bw-gap*2),y0=Math.round(j*rh+gap),hh=Math.round(rh-gap*2),sh=(r()-.5)*36,bs=r()*100;
      for(let yy=y0;yy<y0+hh;yy++)for(let xx=x0;xx<x0+w;xx++){
        const X=(xx+size)%size,Y=(yy+size)%size,idx=Y*size+X,p=idx*4;
        const d=Math.min(xx-x0,x0+w-xx,yy-y0,y0+hh-yy),bev=Math.min(1,d/(size/95)),n=fbm(xx*.045+bs,yy*.045,seed,4);
        h[idx]=.5+.4*Math.pow(bev,.55)+(n-.5)*.26;
        const t=(yy-y0)/hh,k=1.06-.2*t,g=(n-.5)*60;
        col[p]=Math.max(0,Math.min(255,(tint[0]+sh+g)*k));col[p+1]=Math.max(0,Math.min(255,(tint[1]+sh*.9+g*.9)*k));col[p+2]=Math.max(0,Math.min(255,(tint[2]+sh*.8+g*.8)*k));
        rg[p]=rg[p+1]=rg[p+2]=205+n*40;
      }
      px+=bw;
    }
  }
  for(let i=0;i<size*size/260;i++){   // lubang dan serpihan kecil
    const cx=r()*size|0,cy=r()*size|0,rad=1+r()*(size/200);
    for(let dy=-rad;dy<=rad;dy++)for(let dx=-rad;dx<=rad;dx++){if(dx*dx+dy*dy>rad*rad)continue;const X=(cx+dx+size)%size,Y=(cy+dy+size)%size,idx=Y*size+X;h[idx]*=.55;col[idx*4]*=.7;col[idx*4+1]*=.7;col[idx*4+2]*=.7}
  }
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){   // lumut + kotoran, makin pekat ke bawah tiap baris bata
    const idx=j*size+i,p=idx*4,bot=((j%rh)/rh),m=fbm(i*.011,j*.011,seed+9,4),mask=Math.max(0,(m-.52)*4)*(.3+.7*bot)*moss;
    const dirt=1-.18*bot*(.5+m);
    col[p]=col[p]*dirt*(1-mask*.45)+60*mask*.45;col[p+1]=col[p+1]*dirt*(1-mask*.4)+84*mask*.4;col[p+2]=col[p+2]*dirt*(1-mask*.45)+38*mask*.45;
    rg[p]=rg[p+1]=rg[p+2]=Math.min(255,rg[p]+mask*30);
  }
  return finish(col,rg,h,size);
}
function finish(col,rg,h,size){
  const cc=document.createElement("canvas");cc.width=cc.height=size;const cx=cc.getContext("2d"),im=cx.createImageData(size,size);im.data.set(col);cx.putImageData(im,0,0);
  const rc=document.createElement("canvas");rc.width=rc.height=size;const rx=rc.getContext("2d"),ri=rx.createImageData(size,size);ri.data.set(rg);rx.putImageData(ri,0,0);
  return{map:tex(cc),normalMap:tex(normalFromHeight(h,size,3.4),false),roughnessMap:tex(rc,false)};
}

/* ---------- plaza batu melingkar: cincin batu kali bersusun, bingkai balok besar, medali bintang delapan di tengah ---------- */
export function plazaTex(o={}){
  const size=o.size||SIZE,seed=o.seed||3,r=rng(seed),h=new Float32Array(size*size),col=new Uint8ClampedArray(size*size*4),rg=new Uint8ClampedArray(size*size*4),hash2=(a,b)=>{const v=Math.sin(a*91.7+b*47.3+seed)*43758.5453;return v-Math.floor(v)};
  const RB=.455,RW=.034,R0=.1,NR=Math.floor((RB-R0)/RW);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=(i+.5)/size-.5,y=(j+.5)/size-.5,rho=Math.hypot(x,y),th=Math.atan2(y,x),idx=j*size+i,p=idx*4;
    let tone=.5,hv=.1,rough=235,mortar=true;
    if(rho>.5){col[p]=24;col[p+1]=22;col[p+2]=20;col[p+3]=255;rg[p]=rg[p+1]=rg[p+2]=250;rg[p+3]=255;h[idx]=0;continue}
    if(rho>=RB){                                          // bingkai: balok besar
      const n=28,m=Math.floor((th/(2*Math.PI)+.5)*n),v=(th/(2*Math.PI)+.5)*n-m,u=(rho-RB)/(.5-RB);
      if(u>.08&&u<.94&&v>.03&&v<.97){mortar=false;tone=.42+hash2(m,99)*.3;hv=.62+.2*Math.min(1,Math.min(u-.08,.94-u)*10,Math.min(v-.03,.97-v)*10)}
    }else if(rho>=R0){                                    // cincin batu kali
      const k=Math.floor((rho-R0)/RW),n=Math.max(8,Math.floor(2*Math.PI*(R0+(k+.5)*RW)/(RW*1.5))),a=(th/(2*Math.PI)+.5)*n+(k%2)*.5,m=Math.floor(a),v=a-m,u=(rho-R0)/RW-k;
      if(u>.1&&u<.9&&v>.06&&v<.94){mortar=false;tone=.35+hash2(k,m%n)*.4;hv=.55+.3*Math.min(1,Math.min(u-.1,.9-u)*8,Math.min(v-.06,.94-v)*8)}
    }else{                                                // medali tengah: cincin dan bintang
      const star=Math.abs(Math.sin(4*th))<.16&&rho<.092,ring=Math.abs(rho-.05)<.004||Math.abs(rho-.094)<.006;
      if(ring){tone=.2;hv=.15}else{mortar=false;tone=star?.78:.5;hv=star?.78:.62}
    }
    const n=fbm(i*.05,j*.05,seed,4),gr=(n-.5)*.3;
    const b=mortar?.2:tone+gr;
    col[p]=Math.min(255,(b*190+30)*(1.05));col[p+1]=Math.min(255,b*172+28);col[p+2]=Math.min(255,b*150+26);col[p+3]=255;
    rg[p]=rg[p+1]=rg[p+2]=mortar?250:rough-n*40;rg[p+3]=255;
    h[idx]=mortar?.05:hv+(n-.5)*.2;
  }
  return finish(col,rg,h,size);
}
