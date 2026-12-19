/* Kawanan burung (siluet) yang terbang melintasi langit saat Senja dan Fajar. Satu InstancedMesh, sayap mengepak di shader. */
import * as THREE from 'three';
import {scene,camera} from './scene.js';
import {V3} from './util.js';

const R=230,FL=3,PER=5,TOT=FL*PER,D2R=Math.PI/180;
let level=0,target=0;
export const setBirds=l=>{target=l};

const geo=new THREE.PlaneGeometry(1,.5),ph=new Float32Array(TOT).map(()=>Math.random()*6.28);
geo.setAttribute("aPh",new THREE.InstancedBufferAttribute(ph,1));
const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,uniforms:{uT:{value:0},uA:{value:0}},
  vertexShader:"attribute float aPh;varying vec2 vUv;varying float vP;void main(){vUv=uv;vP=aPh;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}",
  fragmentShader:`varying vec2 vUv;varying float vP;uniform float uT,uA;
  void main(){vec2 p=(vUv-.5)*vec2(2.,1.);float fl=sin(uT*7.+vP*3.)*.5+.5;
    float wy=.08-abs(p.x)*(.28+.25*fl)+(.2*fl-.1)*abs(p.x);                 // sayap membentuk huruf V yang mengepak
    float th=.05*(1.-abs(p.x))+.012;float a=smoothstep(th,th*.45,abs(p.y-wy))*(1.-smoothstep(.82,1.,abs(p.x)));
    a=max(a,smoothstep(.07,.03,length(p*vec2(1.,2.))));                       // badan
    gl_FragColor=vec4(.02,.02,.03,a*uA);}`});
const mesh=new THREE.InstancedMesh(geo,mat,TOT);mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=3;scene.add(mesh);

const fl=[0,1,2].map(i=>({az:-80-i*40,el:10+i*6,sp:(.07+.012*i)*(i%2?-1:1),wob:Math.random()*6}));
const M=new THREE.Matrix4(),P=new V3(),S=new V3(8,8,8);
export function updateBirds(dt,t){
  level+=(target-level)*Math.min(1,dt*1.2);mesh.visible=level>.02;mat.uniforms.uA.value=level;if(!mesh.visible)return;
  mat.uniforms.uT.value=t;
  fl.forEach((f,i)=>{
    f.az+=f.sp*dt/D2R;if(f.az>95||f.az<-95){f.az=f.sp>0?-95:95;f.el=9+Math.random()*16}
    for(let j=0;j<PER;j++){
      const k=j-2,az=(f.az+k*1.6)*D2R,el=(f.el+Math.abs(k)*-.9+Math.sin(t*.6+f.wob+j)*.5)*D2R;   // formasi V
      P.set(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)).multiplyScalar(R);
      M.compose(P,camera.quaternion,S);mesh.setMatrixAt(i*PER+j,M);
    }
  });
  mesh.instanceMatrix.needsUpdate=true;
}
