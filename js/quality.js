/* Tingkat kualitas otomatis untuk semua perangkat, dari ponsel kecil sampai PC bertenaga.
   - Deteksi awal: nama GPU, jenis layar (sentuh), RAM, dan jumlah inti CPU. Bisa dipaksa lewat tombol Kualitas (disimpan).
   - Governor: bila FPS terus rendah, kualitas diturunkan bertahap saat berjalan (resolusi, bloom, pantulan air, bayangan). */
const KEY="zp-quality";
export const TIERS={
  low:{name:"Rendah",pr:1,reflect:false,wScale:0,shadow:0,bloom:false,msaa:0,tex:256,mtn:44,rock:8,stars:.5,cloudOct:2,fish:1,fishSeg:16,round:0,meteors:1},
  mid:{name:"Sedang",pr:1.5,reflect:true,wScale:.4,shadow:1024,bloom:true,bloomRes:.5,bloomK:.8,msaa:2,tex:512,mtn:72,rock:14,stars:.8,cloudOct:3,fish:2,fishSeg:24,round:2,meteors:2},
  high:{name:"Tinggi",pr:2,reflect:true,wScale:.7,shadow:2048,bloom:true,bloomRes:.5,bloomK:1,msaa:4,tex:1024,mtn:110,rock:22,stars:1,cloudOct:4,fish:2,fishSeg:32,round:3,meteors:2}
};
function gpuName(){
  try{const c=document.createElement("canvas"),gl=c.getContext("webgl2")||c.getContext("webgl");if(!gl)return"";
    const e=gl.getExtension("WEBGL_debug_renderer_info"),s=e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):"";
    const l=gl.getExtension("WEBGL_lose_context");if(l)l.loseContext();return typeof s==="string"?s:""}catch(e){return""}
}
export const GPU=gpuName();
function detect(){
  const touch=matchMedia("(pointer:coarse)").matches,mem=navigator.deviceMemory||4,cores=navigator.hardwareConcurrency||4,g=GPU;
  if(/llvmpipe|swiftshader|software|basic render/i.test(g))return"low";
  if(touch)return mem>=6&&cores>=8&&!/Mali-(G|T)?\d{2,3}\b|Adreno \(TM\) [3-5]\d\d/i.test(g)?"mid":"low";
  if(/RTX|GTX 1[0-9]|GTX 16|Radeon (RX|Pro)|RX \d{3,4}|Apple M|Apple GPU|Arc|Quadro/i.test(g))return cores>=6?"high":"mid";
  if(/Iris|Vega|Radeon.*Graphics|Radeon\(TM\)/i.test(g))return"mid";
  if(/Intel|UHD|HD Graphics/i.test(g))return mem>=8&&cores>=8?"mid":"low";
  return cores>=8&&mem>=8?"high":"mid";
}
let saved="auto";try{saved=localStorage.getItem(KEY)||"auto"}catch(e){}
export const choice=TIERS[saved]?saved:"auto";
export const TIER=choice==="auto"?detect():choice;
export const Q=Object.assign({},TIERS[TIER]);       // salinan: governor boleh menurunkan nilai saat berjalan
export function cycleChoice(){
  const order=["auto","low","mid","high"],next=order[(order.indexOf(choice)+1)%4];
  try{localStorage.setItem(KEY,next);sessionStorage.setItem("zp-skipintro","1")}catch(e){}
  location.reload();
}
export const choiceLabel=choice==="auto"?`Otomatis (${TIERS[TIER].name})`:TIERS[TIER].name;

/* governor: panggil tiap frame. Mengembalikan nama langkah penurunan bila baru saja diterapkan. */
const gov={t:0,n:0,lvl:0,wait:0};
export function governor(dt){
  if(choice!=="auto"||gov.lvl>=4)return null;
  gov.t+=dt;gov.n++;gov.wait=Math.max(0,gov.wait-dt);
  if(gov.t<2.5)return null;
  const fps=gov.n/gov.t;gov.t=0;gov.n=0;
  if(fps>=38||gov.wait>0)return null;
  gov.wait=3;const steps=["resolusi","bloom","air","bayangan"];return steps[gov.lvl++];
}
