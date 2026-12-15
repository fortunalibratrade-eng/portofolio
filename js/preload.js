import {DATA} from "./data.js";
const keep=[]; // tahan referensi agar gambar tidak dibuang dari cache sebelum dipakai

function collect(n,out){if(n.img)out.push(n);(n.items||n.children||[]).forEach(c=>collect(c,out))}

/* Unduh dan decode semua foto sebelum loading selesai.
   Selesai saat semua tuntas, atau (setelah 15 dtk) bila minimal 60% sudah siap; batas keras 30 dtk. */
export function preloadImages(onProg){
  const nodes=[];DATA.branches.forEach(b=>collect(b,nodes));
  const total=nodes.length;
  if(!total)return Promise.resolve({total:0,ok:0});
  const t0=performance.now();let settled=0,ok=0,finished=false;
  return new Promise(resolve=>{
    const check=()=>{
      if(finished)return;const el=performance.now()-t0;
      if(settled===total||(el>15000&&ok/total>=.6)||el>30000){finished=true;clearInterval(iv);resolve({total,ok})}
    };
    const done=good=>{settled++;if(good)ok++;if(onProg)onProg(settled/total,settled,total);check()};
    const iv=setInterval(check,500);
    nodes.forEach(n=>{
      const im=new Image();im.referrerPolicy="no-referrer";keep.push(im);let tried=false;
      im.onload=()=>{(im.decode?im.decode():Promise.resolve()).catch(()=>{}).then(()=>done(true))};
      im.onerror=()=>{if(!tried&&n.imgLocal){tried=true;im.src=n.imgLocal}else done(false)};
      im.src=n.img;
    });
  });
}
