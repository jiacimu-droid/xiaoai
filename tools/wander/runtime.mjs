import {createWanderWorld} from "./world-core.mjs";
import {createWanderRenderer} from "./render-core.mjs";
import {validateWanderManifest} from "./manifest.mjs";

// Host supplies a configured GLTFLoader with its resource base and optional KTX2/Meshopt decoders.
// All model and decoder files must be packaged locally; no credentials or remote model calls here.
export async function mountWander({THREE,canvas,loader,manifest,onError=()=>{},onEvent=()=>{}}){
  validateWanderManifest(manifest);
  const world=createWanderWorld(manifest.layout);
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"low-power"});
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,1.5));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0xc5d9e7);
  const camera=new THREE.PerspectiveCamera(52,1,.1,180);
  const p=world.snapshot().player;
  camera.position.set(p.x,p.y+4,p.z+6);
  scene.add(new THREE.HemisphereLight(0xf5f8ff,0xc0a995,2));
  const sun=new THREE.DirectionalLight(0xfff3df,2);
  sun.position.set(10,20,8);scene.add(sun);
  const view=createWanderRenderer({THREE,renderer,scene,camera,loader,world,manifest,onError,onEvent});
  let closed=false,paused=false,raf=0,last=0,contextLost=false;
  function resize(){
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
  }
  function loop(t){
    if(closed||paused||contextLost)return;
    if(last===0||t-last>=1000/30-1){
      view.frame(last===0?0:(t-last)/1000);last=t;
    }
    raf=requestAnimationFrame(loop);
  }
  function stop(){cancelAnimationFrame(raf);last=0;}
  function setPaused(value){
    if(closed)return;paused=!!value;stop();
    if(!paused&&!contextLost)raf=requestAnimationFrame(loop);
  }
  function visibility(){setPaused(document.hidden);}
  function lost(e){e.preventDefault();contextLost=true;stop();onError({id:"webgl",error:"WebGL context lost; waiting for restore"});}
  function restored(){contextLost=false;if(!closed&&!paused){stop();raf=requestAnimationFrame(loop);}}
  const observer=new ResizeObserver(resize);
  function dispose(){
    if(closed)return;closed=true;stop();observer.disconnect();
    document.removeEventListener("visibilitychange",visibility);
    canvas.removeEventListener("webglcontextlost",lost);
    canvas.removeEventListener("webglcontextrestored",restored);
    view.dispose();renderer.dispose();
  }
  try{
    resize();observer.observe(canvas);
    document.addEventListener("visibilitychange",visibility);
    canvas.addEventListener("webglcontextlost",lost);
    canvas.addEventListener("webglcontextrestored",restored);
    await view.start();visibility();
    return {command:world.command,snapshot:world.snapshot,orbit:view.orbit,zoom:view.zoom,status:view.status,setPaused,dispose};
  }catch(error){dispose();throw error;}
}
