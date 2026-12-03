import {createWanderWorld} from "./world-core.mjs";
import {createWanderRenderer} from "./render-core.mjs";
import {validateWanderManifest} from "./manifest.mjs";
import {photoCrop} from "./photo-readback.mjs";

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
  const lampPositions=(list,cap)=>Array.isArray(list)?list.slice(0,cap)
    .filter(xyz=>Array.isArray(xyz)&&xyz.length===3&&xyz.every(Number.isFinite)):[];
  const streetLamps=lampPositions(manifest.appearance?.lamps,48).map(position=>({position,indoor:false}));
  const hallLamps=lampPositions(manifest.appearance?.metro?.lights,20).map(position=>({position,indoor:true}));
  const fixtureDefs=[...streetLamps,...hallLamps];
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
        const cost=({position:xyz})=>(xyz[0]-cellX)**2+(xyz[2]-cellZ)**2;
        const nearby=fixtureDefs.slice().sort((a,b)=>cost(a)-cost(b));
        accents.forEach((lamp,i)=>{
          const at=nearby[i];lamp.visible=cost(at)<144;
          lamp.position.fromArray(at.position);
          lamp.color.setHex(at.indoor?0xffe3bf:0xffa84f);
          lamp.intensity=at.indoor?35:18;lamp.distance=at.indoor?8.8:6.5;
        });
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
  let photoTask=null,fastPhoto=true;
  function resize(){
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
  }
  function loop(t){
    if(closed||paused||contextLost)return;
    // Do not queue new GPU draws in front of the photograph's readback.
    // DOM/UI still paints, and we do not fast-forward physics afterwards.
    if(photoTask?.pendingGPU){last=t;raf=requestAnimationFrame(loop);return;}
    if(last===0||t-last>=1000/30-1){
      view.frame(last===0?0:(t-last)/1000);last=t;
    }
    raf=requestAnimationFrame(loop);
  }
  function takePhoto(frame){
    if(closed||paused||contextLost||!frame||photoTask)return null;
    const t=performance.now(),marked=marker.visible;
    const task=new AbortController();
    photoTask=task;marker.visible=false;
    let result;
    try{
      result=view.capturePhoto(frame,(source,stats)=>{
        const crop=photoCrop(source.width,source.height);
        if(!crop)return null;
        const output=document.createElement('canvas');
        output.width=Math.min(880,crop.w);
        output.height=Math.max(1,Math.round(output.width*9/16));
        const ctx=output.getContext('2d',{alpha:false});
        if(!ctx)return null;
        const encode=(mode,submitMs)=>new Promise(resolve=>{
          // The visible game canvas is no longer involved in encoding.
          output.toBlob(blob=>{
            if(!blob||closed||contextLost||task.signal.aborted){resolve(null);return;}
            const reader=new FileReader();
            reader.onload=()=>resolve(task.signal.aborted?null:
              {url:reader.result,stats:{...stats,mode,submitMs,ms:performance.now()-t}});
            reader.onerror=reader.onabort=()=>resolve(null);
            reader.readAsDataURL(blob);
          },'image/jpeg',.84);
        });
        if(fastPhoto&&typeof globalThis.createImageBitmap==='function'){
          try{
            // This same-task call takes ownership of the pixels from the shot,
            // before the WebGL canvas can discard its drawing buffer.
            const pending=createImageBitmap(source,crop.x,crop.y,crop.w,crop.h,{
              resizeWidth:output.width,resizeHeight:output.height,resizeQuality:'high',
            });
            const submitMs=performance.now()-t;
            task.pendingGPU=true;
            return pending.catch(err=>{
              if(!task.signal.aborted)fastPhoto=false;
              throw err;
            }).finally(()=>{task.pendingGPU=false;}).then(bitmap=>{
              try{
                if(task.signal.aborted)return null;
                ctx.drawImage(bitmap,0,0);
                return encode('bitmap',submitMs);
              }finally{bitmap.close?.();}
            });
          }catch{fastPhoto=false;}
        }
        // Old WebViews still get the same shot, copied during its render turn.
        ctx.drawImage(source,crop.x,source.height-crop.y-crop.h,crop.w,crop.h,0,0,output.width,output.height);
        return encode('compat',performance.now()-t);
      });
    }catch(error){result=Promise.reject(error);}
    finally{marker.visible=marked;}
    let cancel;
    const stopped=new Promise(resolve=>{
      cancel=()=>resolve(null);
      if(task.signal.aborted)cancel();else task.signal.addEventListener('abort',cancel,{once:true});
    });
    const timeout=setTimeout(()=>{if(task.pendingGPU)fastPhoto=false;task.abort();},9000);
    return Promise.race([Promise.resolve(result),stopped]).finally(()=>{
      clearTimeout(timeout);task.signal.removeEventListener('abort',cancel);
      if(photoTask===task)photoTask=null;
    });
  }
  function stop(){cancelAnimationFrame(raf);last=0;}
  function setPaused(value){
    if(closed)return;paused=!!value;if(paused){photoTask?.abort();view.releaseHands(true);view.inspectSign();}stop();
    if(!paused&&!contextLost)raf=requestAnimationFrame(loop);
  }
  function visibility(){setPaused(document.hidden);}
  function lost(e){e.preventDefault();contextLost=true;photoTask?.abort();view.releaseHands(true);stop();onError({id:"webgl",error:"WebGL context lost; waiting for restore"});}
  function restored(){contextLost=false;if(!closed&&!paused){stop();raf=requestAnimationFrame(loop);}}
  const observer=new ResizeObserver(resize);
  function dispose(){
    if(closed)return;closed=true;photoTask?.abort();stop();observer.disconnect();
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
    return {command:world.command,snapshot:world.snapshot,orbit:view.orbit,zoom:view.zoom,inspectSign:view.inspectSign,status:view.status,beginHands:view.beginHands,releaseHands:view.releaseHands,takePhoto,mark(point){marker.visible=Boolean(point);if(point)marker.position.set(point.x,point.y+.10,point.z);},setPaused,dispose};
  }catch(error){dispose();throw error;}
}
