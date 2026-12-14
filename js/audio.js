import {$} from './util.js';

/* ====================== SUARA (opsional, mati secara default) ====================== */
let ac=null,sndOn=false;
export function tick(f0,f1,v){if(!sndOn)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state==="suspended")ac.resume();const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+.18);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.22);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.25)}catch(e){}}
$("#b-snd").onclick=e=>{sndOn=!sndOn;e.target.textContent=sndOn?"Suara: nyala":"Suara: mati";tick(500,800,.06)};
