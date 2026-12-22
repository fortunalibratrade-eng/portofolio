/* Pasca-pemrosesan: bloom (cahaya lentera, obor, bulan berpendar), vignette halus, dan butiran film tipis.
   Hanya dibuat bila tingkat kualitas mengizinkan; selain itu render langsung. */
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {Q} from './quality.js';

const GRADE={uniforms:{tDiffuse:{value:null},uT:{value:0}},
  vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader:`uniform sampler2D tDiffuse;uniform float uT;varying vec2 vUv;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 q=vUv-.5;
    c.rgb*=1.-dot(q,q)*.75;                                   // vignette
    c.rgb+=(h(vUv*vec2(1920.,1080.)+uT)-.5)*.012;             // butiran film
    gl_FragColor=c;}`};

export function createPost(renderer,scene,camera){
  if(!Q.bloom||!renderer.getContext||!renderer.capabilities)return null;
  try{
    const sz=renderer.getSize(new THREE.Vector2()),pr=renderer.getPixelRatio();
    const rt=new THREE.WebGLRenderTarget(sz.x*pr,sz.y*pr,{type:THREE.HalfFloatType,samples:renderer.capabilities.isWebGL2?Q.msaa:0});
    const composer=new EffectComposer(renderer,rt);composer.setPixelRatio(pr);composer.setSize(sz.x,sz.y);
    composer.addPass(new RenderPass(scene,camera));
    const bloom=new UnrealBloomPass(new THREE.Vector2(sz.x*Q.bloomRes,sz.y*Q.bloomRes),.55*Q.bloomK,.6,.85);composer.addPass(bloom);
    const grade=new ShaderPass(GRADE);composer.addPass(grade);composer.addPass(new OutputPass());
    return{composer,bloom,grade,enabled:true,
      render(dt,t){grade.uniforms.uT.value=t%10;composer.render(dt)},
      resize(w,h){composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(w,h)}};
  }catch(e){console.warn("post-processing dimatikan:",e);return null}
}
