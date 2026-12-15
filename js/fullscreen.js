/* Mode layar penuh: masuk dari layar loading (butuh ketukan pengguna), keluar lewat Esc, tombol HUD, atau tombol F. */
import {$} from "./util.js";

const btn=$("#b-full"),root=document.documentElement;
const supported=!!(root.requestFullscreen||root.webkitRequestFullscreen);
const isFull=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);

export function toggleFull(){
  try{
    const r=isFull()?(document.exitFullscreen||document.webkitExitFullscreen).call(document)
                    :(root.requestFullscreen||root.webkitRequestFullscreen).call(root,{navigationUI:"hide"});
    if(r&&r.catch)r.catch(()=>{});
  }catch(e){}
}
const sync=()=>{btn.textContent=isFull()?"Keluar layar penuh":"Layar penuh"};
if(!supported)btn.classList.add("hide");
btn.onclick=toggleFull;
document.addEventListener("fullscreenchange",sync);
document.addEventListener("webkitfullscreenchange",sync);
addEventListener("keydown",e=>{if((e.key==="f"||e.key==="F")&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&supported)toggleFull()});
sync();
