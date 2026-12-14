import {DATA} from './data.js';
import {tick} from './audio.js';
import {state, reg, posMap, kids, isDir, nTitle, tint, fly, showLevel, openBranch, jumpTo, goHome, goBack} from './nav.js';
import {$, V3} from './util.js';

/* ====================== KARTU FILE ====================== */
export const dr=$("#drawer");
export function openFile(it,pos){
  tick(480,880,.06);state.file=it;crumbs();setHash();
  document.querySelectorAll(".lbl-leaf").forEach(e=>e.classList.toggle("sel",e.dataset.k===it.id));
  const d=pos.clone().normalize();fly(pos,pos.clone().addScaledVector(d,12).add(new V3(2.2,1.4,0)).setY(Math.max(-3.5,pos.y+2)));
  dr.style.setProperty("--c",tint);
  $("#d-status").textContent=it.status||it.code||"";$("#d-title").textContent=nTitle(it);$("#d-desc").textContent=it.desc||"";
  const im=$("#d-img");im.classList.toggle("hide",!it.img);if(it.img){im.referrerPolicy="no-referrer";delete im.dataset.t;im.onerror=()=>{if(it.imgLocal&&!im.dataset.t){im.dataset.t=1;im.src=it.imgLocal}};im.src=it.img;im.alt=nTitle(it)}
  const hl=$("#d-hl");hl.innerHTML="";const pts=it.hl||[];hl.classList.toggle("hide",!pts.length);pts.forEach(t=>{const li=document.createElement("li");li.textContent=t;hl.append(li)});
  const tg=$("#d-tags");tg.innerHTML="";(it.tags||[]).forEach(t=>{const s=document.createElement("span");s.textContent=t;tg.append(s)});
  const go=$("#d-go");if(it.url){go.href=it.url;go.classList.remove("hide")}else go.classList.add("hide");
  const files=kids(state.path[state.path.length-1]).filter(x=>!isDir(x));
  $("#d-count").textContent=`${files.indexOf(it)+1} dari ${files.length}`;
  dr.classList.add("open");dr.scrollTop=0;
}
export function closeDrawer(){dr.classList.remove("open");document.querySelectorAll(".lbl-leaf").forEach(e=>e.classList.remove("sel"))}
export function step(d){
  if(!state.file)return;const files=kids(state.path[state.path.length-1]).filter(x=>!isDir(x));
  const n=files[(files.indexOf(state.file)+d+files.length)%files.length];openFile(n,posMap.get(n));
}
$("#d-close").onclick=()=>goBack();
$("#d-prev").onclick=()=>step(-1);$("#d-next").onclick=()=>step(1);
$("#d-img").onclick=()=>{const lb=$("#lightbox");lb.querySelector("img").src=$("#d-img").src;$("#lb-cap").textContent=$("#d-title").textContent;lb.classList.add("open")};
$("#lb-x").onclick=()=>$("#lightbox").classList.remove("open");
$("#lightbox").onclick=e=>{if(e.target.id==="lightbox")e.target.classList.remove("open")};
const menu=$("#back-menu"),bb=$("#b-back");
const setMenu=o=>{menu.classList.toggle("hide",!o);bb.setAttribute("aria-expanded",o)};
bb.onclick=e=>{e.stopPropagation();setMenu(menu.classList.contains("hide"))};
$("#bk-step").onclick=()=>{setMenu(false);goBack()};
$("#bk-home").onclick=()=>{setMenu(false);goHome()};
addEventListener("click",()=>setMenu(false));

export function crumbs(){
  const c=$("#crumbs");c.innerHTML="";
  const add=(t,fn,now)=>{const e=document.createElement(fn?"button":"span");e.textContent=t;if(now)e.className="now";if(fn)e.onclick=fn;c.append(e)};
  const sep=()=>{const s=document.createElement("span");s.textContent="/";c.append(s)};
  add(DATA.core.toLowerCase(),state.path.length?goHome:null,!state.path.length);
  state.path.forEach((n,i)=>{sep();const last=i===state.path.length-1&&!state.file;add(nTitle(n),last?null:()=>jumpTo(i),last)});
  if(state.file){sep();add(nTitle(state.file),null,true)}
  const has=state.path.length>0;bb.disabled=!has;
  const prev=state.file?state.path[state.path.length-1]:state.path.length>1?state.path[state.path.length-2]:null;
  $("#bk-step").textContent="Satu langkah ke belakang"+(has?` (${prev?nTitle(prev):DATA.core.toLowerCase()})`:"");
}
export function setHash(){const ids=state.path.map(n=>n.id).concat(state.file?[state.file.id]:[]);history.replaceState(null,"",location.pathname+location.search+(ids.length?"#"+ids.join("/"):""))}
export function fromHash(){
  const ids=location.hash.slice(1).split("/").filter(Boolean);if(!reg[ids[0]])return;
  openBranch(ids[0]);
  for(let k=1;k<ids.length;k++){const n=kids(state.path[state.path.length-1]).find(x=>x.id===ids[k]);if(!n)break;
    if(isDir(n)){state.path.push(n);showLevel()}else{openFile(n,posMap.get(n));break}}
}
