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
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.10;
  const shadows=(globalThis.navigator?.deviceMemory??4)>2;
  renderer.shadowMap.enabled=shadows;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0x9faaca);
  scene.fog=new THREE.Fog(0xb5abbc,24,83);
  const camera=new THREE.PerspectiveCamera(49,1,.10,135);
  const p=world.snapshot().player;
  camera.position.set(p.x-5,p.y+3.6,p.z+3);
  const hemi=new THREE.HemisphereLight(0xbdcff8,0x8b685b,1.66);
  const sun=new THREE.DirectionalLight(0xffd5a3,1.94);
  const rim=new THREE.DirectionalLight(0x9fbaff,.70);
  rim.position.set(1,5,10);
  sun.castShadow=shadows;
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.camera.left=-17;sun.shadow.camera.right=17;
  sun.shadow.camera.top=17;sun.shadow.camera.bottom=-17;
  sun.shadow.camera.near=.2;sun.shadow.camera.far=51;
  sun.shadow.bias=-.00025;sun.shadow.normalBias=.025;
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(hemi,sun,sun.target,rim);
  const skyGeometry=new THREE.SphereGeometry(103,32,18);
  const skyMaterial=new THREE.ShaderMaterial({
    depthWrite:false,side:THREE.BackSide,fog:false,
    uniforms:{upper:{value:new THREE.Color(0x596eab)},horizon:{value:new THREE.Color(0xf7baa7)}},
    vertexShader:`varying vec3 vSky; void main(){vSky=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`varying vec3 vSky;uniform vec3 upper;uniform vec3 horizon;
      void main(){float t=smoothstep(-.12,.65,normalize(vSky).y);gl_FragColor=vec4(mix(horizon,upper,t),1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  });
  const sky=new THREE.Mesh(skyGeometry,skyMaterial);sky.renderOrder=-50;sky.frustumCulled=false;scene.add(sky);
  // Nearby fixtures contribute real warm light. A reusable pair bounds the
  // GPU work regardless of how many street fixtures are installed in the map.
  const fixtureDefs=Array.isArray(manifest.appearance?.lamps)?manifest.appearance.lamps.slice(0,48).filter(
    xyz=>Array.isArray(xyz)&&xyz.length===3&&xyz.every(Number.isFinite)):[];
  const accents=Array.from({length:Math.min(2,fixtureDefs.length)},()=>{
    const light=new THREE.PointLight(0xffa84f,18,6.5,2);
    scene.add(light);
    return light;
  });
  let lastFocus="";
  function frameLighting(pose){
    const cellX=Math.round(pose.x/3)*3,cellZ=Math.round(pose.z/3)*3,key=cellX+":"+cellZ;
    if(key!==lastFocus){
      lastFocus=key;
      if(shadows){
        sun.target.position.set(cellX,0,cellZ);
        sun.position.set(cellX-11,17,cellZ-9);
        sun.shadow.needsUpdate=true;
        renderer.shadowMap.needsUpdate=true;
      }
      if(accents.length){
        const cost=xyz=>(xyz[0]-cellX)**2+(xyz[2]-cellZ)**2;
        const nearby=fixtureDefs.slice().sort((a,b)=>cost(a)-cost(b));
        accents.forEach((lamp,i)=>{lamp.visible=cost(nearby[i])<144;lamp.position.fromArray(nearby[i]);});
      }
    }
  }
  sun.position.set(p.x-11,17,p.z-9);
  frameLighting(p);
  // A single reusable world-space navigation cue, not a light per objective.
  const markerGeometry=new THREE.TorusGeometry(.32,.033,8,26);
  const markerMaterial=new THREE.MeshBasicMaterial({color:0xffc77c,transparent:true,opacity:.82});
  const marker=new THREE.Mesh(markerGeometry,markerMaterial);
  marker.rotation.x=-Math.PI/2;marker.visible=false;scene.add(marker);
  const view=createWanderRenderer({THREE,renderer,scene,camera,loader,world,manifest,onError,onEvent,frameLighting,hasShadows:shadows});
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
  function takePhoto(frame){
    if(closed||paused||contextLost||!frame)return null;
    const t=performance.now(),marked=marker.visible;
    marker.visible=false;
    try{
      return view.capturePhoto(frame,(source,stats)=>{
        const w=source.width,h=source.height,aspect=16/9;
        if(w<2||h<2)return null;
        const sw=Math.min(w,h*aspect),sh=Math.min(h,w/aspect);
        const output=document.createElement('canvas');
        output.width=Math.max(1,Math.min(880,Math.floor(sw)));
        output.height=Math.max(1,Math.round(output.width/aspect));
        const context=output.getContext('2d',{alpha:false});
        if(!context)return null;
        // Copy synchronously, before WebGL clears the displayed drawing buffer.
        context.drawImage(source,(w-sw)/2,(h-sh)/2,sw,sh,0,0,output.width,output.height);
        return {url:output.toDataURL('image/jpeg',.84),stats:{...stats,ms:performance.now()-t}};
      });
    }finally{marker.visible=marked;}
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
    view.dispose();markerGeometry.dispose();markerMaterial.dispose();skyGeometry.dispose();skyMaterial.dispose();sun.shadow.dispose();renderer.dispose();
  }
  try{
    resize();observer.observe(canvas);
    document.addEventListener("visibilitychange",visibility);
    canvas.addEventListener("webglcontextlost",lost);
    canvas.addEventListener("webglcontextrestored",restored);
    await view.start();visibility();
    return {command:world.command,snapshot:world.snapshot,orbit:view.orbit,zoom:view.zoom,status:view.status,takePhoto,mark(point){marker.visible=Boolean(point);if(point)marker.position.set(point.x,point.y+.10,point.z);},setPaused,dispose};
  }catch(error){dispose();throw error;}
}
