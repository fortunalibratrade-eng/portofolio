/* Pemandu pengunjung baru: petunjuk kontekstual bertahap + panel bantuan.
   Petunjuk hanya muncul sampai langkahnya dilakukan satu kali (disimpan di localStorage), jadi pengunjung lama tidak diganggu. */
import {$} from "./util.js";
import {state} from "./nav.js";
import {intro} from "./intro.js";
import {look} from "./look.js";
import {sfx} from "./audio.js";

const KEY="zp-seen",coarse=matchMedia("(pointer:coarse)").matches;
let seen={},dismissed=false,cur="",running=false;
try{seen=JSON.parse(localStorage.getItem(KEY)||"{}")}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(seen))}catch(e){}};
const coach=$("#coach"),txt=$("#coach-t"),help=$("#help");

const TEXT={
  "intro:ready":"Pulau dan gerbang akan bangkit dari laut…",
  "intro:rise":"Pulau dan gerbang sedang bangkit dari laut…",
  "intro:wait":(coarse?"Ketuk":"Klik")+" tombol Masuk di gerbang untuk menyeberang",
  "intro:bridge":"Jembatan batu sedang terbentang…",
  "intro:cross":"Menyeberangi jembatan menuju platform. Intro bisa dilewati kapan saja.",
  "intro:arrive":"Selamat datang di ruang portofolio",
  "intro:collapse":"Lihat ke belakang: jembatan runtuh di belakangmu",
  "intro:swing":"Selamat datang di ruang portofolio","intro:pull":"Selamat datang di ruang portofolio",
  sprout:(coarse?"Ketuk":"Klik")+" inti cahaya “Zainal Parhan” untuk menumbuhkan akar. "+(coarse?"Seret satu jari untuk memutar, cubit untuk zoom. Seret ke atas melewati horizon untuk melihat langit.":"Seret untuk memutar, scroll untuk zoom. Seret ke atas melewati horizon untuk melihat langit."),
  branches:"Pilih satu cabang: who i am ?, why me ?, memories, atau projects ?",
  level:"Kubus = folder (buka untuk melihat isinya), bola = detail. Tombol Kembali ada di kanan atas.",
  sky:(coarse?"Ketuk":"Klik")+" sebuah bintang untuk melihat nama rasinya. Geser “Putar waktu” agar rasi lain terbit dan terbenam.",
  file:coarse?"Gunakan tombol Sebelumnya/Berikutnya di kartu. Ketuk foto untuk memperbesar.":"Tombol panah ← → berpindah item, Esc kembali. Klik foto untuk memperbesar."
};
function stage(){
  if(intro.active)return "intro:"+(intro.phase||"ready");
  if(look.u>.14)return "sky";
  if(state.file)return "file";
  if(!state.sprouted)return "sprout";
  if(!state.path.length)return "branches";
  return "level";
}
// dimulai setelah layar loading selesai, supaya pemanasan di balik layar tidak dihitung sebagai "sudah dilihat"
export function startGuide(){running=true;cur=""}
setInterval(()=>{
  if(!running)return;
  const s=stage();
  if(s!==cur){if(cur&&!cur.startsWith("intro")){seen[cur]=true;save()}cur=s}
  const t=TEXT[s],show=!dismissed&&t&&(s.startsWith("intro")||!seen[s]);
  coach.classList.toggle("hide",!show);if(show&&txt.textContent!==t)txt.textContent=t;
  const c=document.querySelector(".lbl-core");if(c)c.classList.toggle("nudge",s==="sprout");
},250);
$("#coach-x").onclick=()=>{dismissed=true;coach.classList.add("hide")};

const toggle=()=>{const h=help.classList.toggle("hide");if(!h)sfx.open();else sfx.back()};
$("#b-help").onclick=toggle;$("#help-x").onclick=toggle;
help.onclick=e=>{if(e.target===help)toggle()};
addEventListener("keydown",e=>{
  if(!help.classList.contains("hide")&&e.key==="Escape"){e.stopImmediatePropagation();toggle();return}
  if((e.key==="?"||e.key==="h"||e.key==="H")&&!intro.active&&!e.ctrlKey&&!e.metaKey)toggle();
},true);
