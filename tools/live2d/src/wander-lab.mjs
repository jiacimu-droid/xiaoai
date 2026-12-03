import * as THREE from "three";
import {FBXLoader} from "three/addons/loaders/FBXLoader.js";
import {OBJLoader} from "three/addons/loaders/OBJLoader.js";
import {MTLLoader} from "three/addons/loaders/MTLLoader.js";
import {TGALoader} from "three/addons/loaders/TGALoader.js";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {GLTFExporter} from "three/addons/exporters/GLTFExporter.js";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {inflateSync} from "fflate";
import {indexArchive,extractEntries,modelKind,auxiliaryKind} from "../../wander/archive.mjs";
const $=id=>document.getElementById(id);
const mb=n=>(n/1048576).toFixed(1)+" MiB";
const basename=p=>p.split(/[\\/]/).pop(),dir=p=>p.slice(0,p.lastIndexOf("/")+1),stem=p=>basename(p).replace(/\.[^.]+$/,"");
const status=(s,error=false)=>{$("status").textContent=s;$("status").classList.toggle("error",error)};
let file=null,index=null,selection=new Set(),operation=null,disposed=false,output=null,root=null,mixer=null,clips=[],renderer=null,scene,camera,controls,observer,frame=0,last=0,paused=false;
const setBusy=(busy,cancellable=false)=>{$("file").disabled=busy;$("scan").disabled=busy;$("cancel").disabled=!busy||!cancellable;$("models").disabled=busy||!index?.items.some(e=>modelKind(e.path));$("convert").disabled=busy||!$("models").value;$("suggest").disabled=busy||!$("models").value;$("save").disabled=busy||!output;$("download").disabled=busy||!output};
async function job(work,{cancellable=false}={}){
 if(operation||disposed)return;const ctl=new AbortController();operation=ctl;setBusy(true,cancellable);
 try{await work(ctl.signal)}catch(e){if(!disposed)status(e.name==="AbortError"?"已取消":String(e.message||e),e.name!=="AbortError")}
 finally{if(operation===ctl)operation=null;if(!disposed)setBusy(false)}
}
$("cancel").onclick=()=>operation?.abort();
function selectedModel(){return index?.items.find(e=>e.key===$("models").value)}
function renderEntries(){
 const list=$("entries");list.replaceChildren();if(!index)return;
 const q=$("search").value.toLowerCase();const matches=index.items.filter(e=>auxiliaryKind(e.path)&&(!q||e.path.toLowerCase().includes(q)));
 for(const e of matches.slice(0,160)){
  const label=document.createElement("label");label.className="entry";const cb=document.createElement("input");cb.type="checkbox";cb.checked=selection.has(e.key);cb.onchange=()=>{if(cb.checked)selection.add(e.key);else selection.delete(e.key);updateInventory()};const name=document.createElement("span");name.textContent=e.path+" · "+mb(e.size);label.append(cb,name);list.append(label);
 }
 if(matches.length>160){const p=document.createElement("p");p.className="muted";p.textContent="显示前 160 项，请搜索缩小范围";list.append(p)}
}
function updateInventory(){if(!index)return;const models=index.items.filter(e=>modelKind(e.path));const types={};for(const e of index.items){const suffix=e.path.split(".").pop().toLowerCase();types[suffix]=(types[suffix]||0)+1}const important=["unity","prefab","fbx","obj","glb","blend","pmx","pmd","png","jpg","mat"].filter(k=>types[k]).map(k=>k+" "+types[k]).join(" · ");const picked=index.items.filter(e=>selection.has(e.key)||e.key===$("models").value).reduce((n,e)=>n+e.size,0);$("inventory").textContent=index.items.length+" 项资源 · "+models.length+" 个可转换模型 · "+important+" · 已选 "+mb(picked)}
$("search").oninput=renderEntries;
$("models").onchange=()=>{selection.clear();renderEntries();updateInventory()};
$("suggest").onclick=()=>{const m=selectedModel();if(!m)return;selection.clear();let size=m.size;for(const e of index.items){if(auxiliaryKind(e.path)&&dir(e.path)===dir(m.path)&&size+e.size<=120*1048576){selection.add(e.key);size+=e.size}}renderEntries();updateInventory()};
$("file").onchange=()=>{file=null;index=null;selection.clear();$("models").replaceChildren();$("entries").replaceChildren();$("inventory").textContent="请读取新选择的资源目录";setBusy(false)};
$("scan").onclick=()=>job(async signal=>{
 file=$("file").files[0];if(!file)throw Error("请先选择文件");
 index=null;selection.clear();$("models").replaceChildren();$("entries").replaceChildren();$("inventory").textContent="正在扫描…";
 status("正在读取 "+file.name+"（"+mb(file.size)+"），不会上传。");
 const result=await indexArchive(file,{signal,progress:n=>status("流式读取资源目录："+mb(n)+"（解压后扫描量）")});
 if(signal.aborted)throw new DOMException("已取消","AbortError");
 index=result;const models=index.items.filter(e=>modelKind(e.path));
 for(const e of models){const option=document.createElement("option");option.value=e.key;option.textContent=e.path+" · "+mb(e.size);$("models").append(option)}
 updateInventory();renderEntries();status(models.length?"资源目录读取成功，请选择模型和必要贴图。":"已读取目录，但未发现可转换的 FBX、OBJ 或 GLB。请检查资源格式。");
},{cancellable:true});
function disposeObject(obj){if(!obj)return;const seen=new Set();const free=x=>{if(x?.dispose&&!seen.has(x)){seen.add(x);x.dispose()}};obj.traverse(o=>{free(o.geometry);free(o.skeleton);for(const m of Array.isArray(o.material)?o.material:[o.material]){if(!m)continue;for(const t of Object.values(m))if(t?.isTexture)free(t);free(m)}})}
function clearPreview(){if(root){mixer?.stopAllAction();mixer?.uncacheRoot(root);scene?.remove(root);disposeObject(root)}root=null;mixer=null;clips=[];$("empty").hidden=false}
function draw(t){if(disposed||paused||document.hidden||!renderer||!root)return;if(last&&t-last<1000/30-1){frame=requestAnimationFrame(draw);return}const dt=last?Math.min((t-last)/1000,.1):0;last=t;mixer?.update(dt);controls.update();renderer.render(scene,camera);frame=requestAnimationFrame(draw)}
function stopDraw(){cancelAnimationFrame(frame);frame=0;last=0}
function startDraw(){stopDraw();if(!paused&&!disposed&&!document.hidden&&root)frame=requestAnimationFrame(draw)}
function initRenderer(){
 if(renderer)return;renderer=new THREE.WebGLRenderer({canvas:$("canvas"),antialias:true,powerPreference:"low-power"});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;
 scene=new THREE.Scene();scene.background=new THREE.Color(0xdce6e0);camera=new THREE.PerspectiveCamera(45,1,.01,1000);controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;
 scene.add(new THREE.HemisphereLight(0xffffff,0x817d72,2.1));const sun=new THREE.DirectionalLight(0xfff3df,2.3);sun.position.set(5,9,7);scene.add(sun);
 observer=new ResizeObserver(()=>{const w=Math.max(1,$("preview").clientWidth),h=Math.max(1,$("preview").clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()});observer.observe($("preview"));
}
function present(gltf){
 initRenderer();clearPreview();root=gltf.scene;clips=gltf.animations||[];scene.add(root);root.updateMatrixWorld(true);
 const box=new THREE.Box3().setFromObject(root),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()),max=Math.max(size.x,size.y,size.z,.1);
 if(!Number.isFinite(max)||box.isEmpty())throw Error("模型没有有效的三维网格");
 camera.near=Math.max(.001,max/2000);camera.far=max*100;camera.updateProjectionMatrix();controls.target.copy(center);camera.position.copy(center).add(new THREE.Vector3(max*1.4,max*.8,max*1.7));controls.minDistance=max*.05;controls.maxDistance=max*8;controls.update();mixer=new THREE.AnimationMixer(root);
 $("clips").replaceChildren();const off=document.createElement("option");off.textContent="静态预览";off.value="";$("clips").append(off);
 clips.forEach((c,i)=>{const o=document.createElement("option");o.value=String(i);o.textContent=(c.name||"动作 "+(i+1))+" · "+c.duration.toFixed(1)+"s";$("clips").append(o)});$("clips").disabled=!clips.length;
 let meshes=0,bones=0,triangles=0;root.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count||o.geometry.attributes.position?.count||0)/3}if(o.isBone)bones++});
 $("details").textContent=meshes+" 个网格 · "+Math.round(triangles).toLocaleString()+" 三角面 · "+bones+" 骨骼 · "+clips.length+" 源动画；"+(bones?"可检验骨骼表现":"未检测到骨骼，属于静态模型或需另行绑定");
 $("empty").hidden=true;startDraw();
}
$("clips").onchange=()=>{mixer?.stopAllAction();if(mixer&&$("clips").value!=="")mixer.clipAction(clips[Number($("clips").value)]).reset().play()};
function bufferOf(b){return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
const mime=p=>({png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp",bmp:"image/bmp",tga:"application/octet-stream"}[p.split(".").pop().toLowerCase()]||"application/octet-stream");
function managerFor(assets,modelPath){
 const urls=new Map(),byName=new Map(),missing=new Set(),manager=new THREE.LoadingManager();
 for(const [p,b] of assets){if(p===modelPath||!auxiliaryKind(p)||p.toLowerCase().endsWith(".mtl"))continue;const url=URL.createObjectURL(new Blob([b],{type:mime(p)}));urls.set(p.toLowerCase(),url);const key=basename(p).toLowerCase();if(!byName.has(key))byName.set(key,[]);byName.get(key).push(url)}
 manager.addHandler(/\.tga$/i,new TGALoader(manager));
 manager.setURLModifier(input=>{
  if(/^(blob:|data:)/i.test(input))return input;
  let path;try{path=decodeURIComponent(input).replace(/\\/g,"/")}catch{path=input}
  const match=urls.get(path.toLowerCase())||urls.get((dir(modelPath)+path).toLowerCase());if(match)return match;
  const candidates=byName.get(basename(path).toLowerCase());if(candidates?.length===1)return candidates[0];
  missing.add(path);return "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==";
 });
 manager.onError=url=>missing.add(url.startsWith("blob:")?"贴图解码失败":url.slice(0,150));
 return {manager,missing,release:()=>{for(const u of urls.values())URL.revokeObjectURL(u)}};
}
async function parseSelected(assets,path){
 const ctx=managerFor(assets,path),kind=modelKind(path),b=assets.get(path);let object=null,animations=[];
 let complete;const done=new Promise(r=>complete=r);ctx.manager.onLoad=complete;ctx.manager.itemStart("wander-parse");
 try{
  if(kind==="fbx"){object=new FBXLoader(ctx.manager).parse(bufferOf(b),"");animations=object.animations||[]}
  else if(kind==="obj"){
   const loader=new OBJLoader(ctx.manager);const mats=[...assets.keys()].filter(x=>x.toLowerCase().endsWith(".mtl"));const match=mats.find(x=>stem(x)===stem(path))||(mats.length===1?mats[0]:null);
   if(match){const materials=new MTLLoader(ctx.manager).parse(new TextDecoder().decode(assets.get(match)),"");materials.preload();loader.setMaterials(materials)}
   object=loader.parse(new TextDecoder().decode(b));
  }else if(kind==="glb"){const g=await new GLTFLoader(ctx.manager).parseAsync(bufferOf(b),"");object=g.scene;animations=g.animations||[]}
  else throw Error("不支持的模型格式");
  ctx.manager.itemEnd("wander-parse");
  let timer;try{await Promise.race([done,new Promise((_,reject)=>timer=setTimeout(()=>reject(Error("纹理读取超时")),30000))])}finally{clearTimeout(timer)}
  if(ctx.missing.size)throw Error("缺少或无法读取贴图："+[...ctx.missing].slice(0,8).join("、")+"。请选择正确贴图后重试；不会保存不完整模型。");
  return {object,animations,release:ctx.release};
 }catch(e){disposeObject(object);ctx.release();throw e}
}
async function showOutput(data,name){
 const gltf=await new GLTFLoader().parseAsync(data.slice(0),"");
 try{present(gltf)}catch(e){if(root===gltf.scene)clearPreview();else disposeObject(gltf.scene);throw e}
 output={data,name};status("已生成并重新加载 GLB："+name+" · "+mb(data.byteLength)+"。请检查画面与动作，再保存。");
}
$("convert").onclick=()=>job(async signal=>{
 const m=selectedModel();if(!m||!file)throw Error("请先选择模型");output=null;
 status("正在提取所选实际资源…");
 const data=await extractEntries(file,index,[m.key,...selection],(b,n)=>inflateSync(b,{out:new Uint8Array(n)}),{signal,progress:n=>status("流式提取："+mb(n))});
 if(signal.aborted)throw new DOMException("已取消","AbortError");
 status("正在解析网格、材质和骨骼…");const parsed=await parseSelected(data,m.path);
 try{if(disposed||signal.aborted)return;let meshes=0;parsed.object.traverse(o=>{if(o.isMesh)meshes++});if(!meshes)throw Error("文件不含可渲染网格");status("正在导出通用 GLB…");
 const glb=await new GLTFExporter().parseAsync(parsed.object,{binary:true,animations:parsed.animations,onlyVisible:false,maxTextureSize:Number($("textureSize").value)});
 if(!(glb instanceof ArrayBuffer))throw Error("GLB 导出结果无效");if(!disposed&&!signal.aborted)await showOutput(glb,stem(m.path)+".glb");
 }finally{disposeObject(parsed.object);parsed.release()}
});
function openDb(){return new Promise((resolve,reject)=>{const req=indexedDB.open("wander-assets-v1",2);req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains("models"))db.createObjectStore("models",{keyPath:"id"});const catalog=db.createObjectStore("catalog",{keyPath:"id"});const cursor=req.transaction.objectStore("models").openCursor();cursor.onsuccess=()=>{const c=cursor.result;if(c){const v=c.value;catalog.put({id:v.id,name:v.name,size:v.data.byteLength,createdAt:v.createdAt});c.continue()}}};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error("请先关闭另一个素材工作台"))})}
async function dbTask(stores,mode,fn){const db=await openDb();try{return await new Promise((resolve,reject)=>{const tx=db.transaction(stores,mode),req=fn(tx);tx.oncomplete=()=>resolve(req?.result);tx.onerror=()=>reject(tx.error||Error("本机存储失败"));tx.onabort=()=>reject(tx.error||Error("本机存储事务取消"))})}finally{db.close()}}
async function library(){
 const all=await dbTask("catalog","readonly",tx=>tx.objectStore("catalog").getAll());const el=$("library");el.replaceChildren();
 if(!all.length){el.textContent="尚未保存模型。";return}
 for(const item of all){const row=document.createElement("div");row.className="lib";const name=document.createElement("span");name.textContent=item.name+" · "+mb(item.size);const open=document.createElement("button");open.textContent="预览";open.onclick=()=>job(async()=>{const data=await dbTask("models","readonly",tx=>tx.objectStore("models").get(item.id));if(!data)throw Error("模型已删除");await showOutput(data.data,data.name)});const del=document.createElement("button");del.textContent="删除";del.onclick=()=>job(async()=>{await dbTask(["models","catalog"],"readwrite",tx=>{tx.objectStore("models").delete(item.id);return tx.objectStore("catalog").delete(item.id)});await library()});row.append(name,open,del);el.append(row)}
}
$("save").onclick=()=>job(async()=>{if(!output)return;const id=crypto.randomUUID(),createdAt=Date.now();await dbTask(["models","catalog"],"readwrite",tx=>{tx.objectStore("models").put({id,name:output.name,data:output.data,createdAt});return tx.objectStore("catalog").put({id,name:output.name,size:output.data.byteLength,createdAt})});status("GLB 已保存到当前应用本机模型库。");await library()});
let activeExportSession=null;
function nativeRequest(bridge,session,action,fields={}){
 const id=crypto.randomUUID();
 return new Promise((resolve,reject)=>{
  const timeout=setTimeout(()=>{bridge.onmessage=null;reject(Error("系统导出接口响应超时"))},20000);
  bridge.onmessage=event=>{let r;try{r=JSON.parse(event.data)}catch{return}if(r.id!==id)return;clearTimeout(timeout);bridge.onmessage=null;if(r.ok)resolve(r);else reject(Error(r.error||"系统导出失败"))};
  try{bridge.postMessage(JSON.stringify({id,session,action,...fields}))}catch(e){clearTimeout(timeout);bridge.onmessage=null;reject(e)}
 });
}
function base64Chunk(bytes){let s="";for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)}
$("download").onclick=()=>job(async signal=>{
 if(!output)return;
 const data=output.data,name=output.name,bridge=window.WanderExportNative;
 if(!bridge){const u=URL.createObjectURL(new Blob([data],{type:"model/gltf-binary"}));const a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),30000);status("系统未提供原生保存接口，已尝试浏览器下载。若没有下载文件，请保留本机模型库。");return}
 const session=crypto.randomUUID();activeExportSession=session;
 try{
  await nativeRequest(bridge,session,"begin",{name,size:data.byteLength});
  const bytes=new Uint8Array(data),step=96*1024;
  for(let off=0,seq=0;off<bytes.length;off+=step,seq++){
   if(signal.aborted)throw new DOMException("已取消","AbortError");
   await nativeRequest(bridge,session,"chunk",{seq,data:base64Chunk(bytes.subarray(off,off+step))});
   if(seq%16===0)status("准备系统保存："+mb(Math.min(off+step,bytes.length))+" / "+mb(bytes.length));
  }
  if(signal.aborted)throw new DOMException("已取消","AbortError");
  await nativeRequest(bridge,session,"finish");status("请在 Android 文件选择器中选择保存位置。实际保存结果由系统通知显示。");
 }catch(e){try{await nativeRequest(bridge,session,"cancel")}catch{}throw e}
 finally{activeExportSession=null}
},{cancellable:true});
function visibility(){if(document.hidden)stopDraw();else startDraw()}
window.__wanderPause=value=>{paused=!!value;if(paused)stopDraw();else startDraw()};
function close(){if(disposed)return;disposed=true;operation?.abort();if(activeExportSession&&window.WanderExportNative){try{window.WanderExportNative.postMessage(JSON.stringify({id:crypto.randomUUID(),session:activeExportSession,action:'cancel'}))}catch{}}stopDraw();clearPreview();controls?.dispose();observer?.disconnect();renderer?.dispose();document.removeEventListener("visibilitychange",visibility)}
document.addEventListener("visibilitychange",visibility);window.addEventListener("pagehide",close);
window.addEventListener("message",e=>{if(e.source===parent&&e.data?.channel==="wander-lab-host"&&e.data.type==="exit"){close()}});
$("exit").onclick=()=>{close();if(window.parent!==window)parent.postMessage({channel:"wander-lab",type:"exit"},location.origin);else if(window.WanderExit?.close)window.WanderExit.close();else history.back()};
library().catch(e=>status("本机模型库暂不可用："+e.message,true));
