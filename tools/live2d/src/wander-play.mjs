import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mountWander} from '../../wander/runtime.mjs';
import {createLanternWalk} from '../../wander/puzzle.mjs';
import {roleOptions,enactRoleChoice,makeRoleRequests} from '../../wander/role-bridge.mjs';
import {createStreetStory} from '../../wander/street-story.mjs';
async function playLocalStreet(){
const $=s=>document.querySelector(s),canvas=$('#view'),controls=[...document.querySelectorAll('button')];
controls.forEach(b=>b.disabled=true);
const base=window.location.pathname.startsWith('/assets/wander/')?'/wanderpack/':'./';
const key='wander-lantern-v1';
let lastStage=0;try{lastStage=Number(localStorage.getItem(key)||0);}catch{}
const puzzle=createLanternWalk(lastStage);
const storyKey='wander-pocket-letter-v1';
let save={};try{save=JSON.parse(localStorage.getItem(storyKey)||'{}')||{};}catch{}
let actor='player',running=false;
const config=await fetch(base+'manifest.json').then(r=>{if(!r.ok)throw new Error('没有找到资源包');return r.json()}).catch(e=>{$('#fault').hidden=false;$('#fault').textContent=e.message;return null});
if(config)try{
 const story=createStreetStory(config.layout.nodes,save.progress);
 const nodes=new Map(config.layout.nodes.map(n=>[n.id,n]));
 let loader=new GLTFLoader();
 loader.setPath(base);
 const native=makeRoleRequests(window.WanderRoleNative);
 let requestGeneration=0, awaiting=false, arrival=null;
 const session=String(Date.now())+'-'+Math.random().toString(36).slice(2,9);
 const speech=$('#roleSpeech');
 function roleNotice(message){speech.hidden=false;speech.textContent=message;}
 const runtime=await mountWander({THREE,canvas,loader,manifest:config,
  onError:({id,error})=>{$('#fault').hidden=false;$('#fault').textContent=id+'：'+error;},
  onEvent:e=>{
   if(e.type==='arrived'&&e.role==='companion'&&arrival?.node===e.node){
    roleNotice(arrival.roleName+'已到'+arrival.label.replace(/^(走到|去|到)/,'').split('，')[0]+'。');arrival=null;
   }
  },
 });
 const select=$('#gameRole'),ask=$('#askRole');
 const action=$('#storyAction'),help=$('#storyHelp'),journal=$('#journal'),book=$('#book');
 const read=()=>{const view=runtime.snapshot(),stage=puzzle.step(view);return {view,stage,side:story.inspect(view,stage)};};
 if(window.WanderRoleNative){
  select.hidden=false;ask.hidden=false;ask.disabled=true;
  native.call({type:'roster'}).then(data=>{
   for(const role of (data.roles||[]).slice(0,80)){
    if(typeof role.id!=='string'||!role.id||typeof role.name!=='string')continue;
    const opt=document.createElement('option');opt.value=role.id;opt.textContent=role.name.slice(0,80);select.append(opt);
   }
   ask.disabled=!select.options.length;
   if(ask.disabled)roleNotice('还没有可供选择的应用角色。');
  }).catch(e=>roleNotice(e.message));
  select.onchange=()=>{requestGeneration++;arrival=null;};
  ask.onclick=async()=>{
   if(awaiting||!select.value)return;
   awaiting=true;ask.disabled=true;arrival=null;
   const revision=++requestGeneration, role=select.value, roleName=select.selectedOptions[0].textContent;
   const {view,stage,side}=read(),chapter=side?.index??null;
   const offered=roleOptions(stage,config.layout.nodes,config.layout.destinations||[],chapter);
   const compact=p=>({node:p.node,x:Math.round(p.x*10)/10,z:Math.round(p.z*10)/10});
   try{
    const result=await native.call({type:'choose',role,session,stage,chapter,player:compact(view.player),companion:compact(view.companion),options:offered.map(({id,label})=>({id,label}))});
    if(revision!==requestGeneration||role!==select.value)return;
    const fresh=read();
    if(stage!==fresh.stage||chapter!==(fresh.side?.index??null)){roleNotice('机关进度变了，请让角色重选下一步。');return;}
    const accepted=enactRoleChoice(runtime,result,offered);
    if(!accepted){roleNotice('角色的动作没被当前地图接受，没有替他执行。');return;}
    if(accepted.node)arrival={node:accepted.node,label:accepted.label,roleName};
    const words=typeof result.speech==='string'?result.speech.trim().slice(0,130):'';
    roleNotice((words?roleName+'：'+words+' · ':'')+(accepted.node?'已选路线，正在前往':accepted.label));
   }catch(e){if(revision===requestGeneration)roleNotice(e.message);}
   finally{awaiting=false;ask.disabled=!select.options.length;}
  };
 }
 // Older packs have no extension controls. New destinations are declared
 // by the local map and must refer to nodes verified by the game.
 const ids=new Set(config.layout.nodes.map(n=>n.id));
 const places=new Map();
 const routeButtons=$('.dock');
 if(Array.isArray(config.layout.destinations)&&routeButtons){
  for(const item of config.layout.destinations.slice(0,4)){
   if(!item||typeof item.label!=='string'||item.label.trim().length===0||item.label.length>12||!ids.has(item.id)||places.has(item.id))continue;
   places.set(item.id,item.label.trim());
   const b=document.createElement('button');
   b.textContent=item.label.trim();
   b.dataset.node=item.id;
   routeButtons.insertBefore(b,$('#follow'));
   controls.push(b);
  }
 }
 controls.filter(b=>b!==ask).forEach(b=>b.disabled=false);
 const storyText=[
  '便签：如果今晚有人找到这页，请沿路走到最后一盏灯下。别一个人来。',
  '信纸从中间撕开了。另一半就在不远处，可以分头找。',
  '两张纸合在一起：「以后有谁经过这里，我都想给你留一盏灯。」',
  '你们在纪念册写下了今晚的经过。街灯还亮着，要不要再走一会儿？',
 ];
 action.onclick=()=>{
  const {view,stage}=read();
  const next=story.advance(view,stage);
  if(!next)return;
  try{localStorage.setItem(storyKey,JSON.stringify(story.serialize()));}
  catch{roleNotice('这次纪念册写入失败，离开后可能无法保留进度。');}
  $('#storyLine').hidden=false;$('#storyLine').textContent=storyText[next.index-1];
  if(next.index===4){journal.hidden=false;book.showModal();}
  updateHUD();
 };
 help.onclick=()=>{
  const {side}=read();
  if(!side?.needsPartner)return;
  requestGeneration++;arrival=null;
  if(!runtime.command('companion',{type:'move',node:side.partnerNode}))roleNotice('同伴现在走不到那个落脚点。');
 };
 journal.onclick=()=>book.showModal();
 $('#closeBook').onclick=()=>book.close();
 let point=null, pinch=null, cameraYaw=-1.02;
 runtime.orbit(cameraYaw,-.08);
 const points=new Map();
 const separation=()=>Math.hypot(...[...points.values()].slice(0,2).reduce((a,p,i)=>i?[a[0]-p.x,a[1]-p.y]:[p.x,p.y],[]));
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY});point={x:e.clientX,y:e.clientY};pinch=points.size>=2?separation():null});
 canvas.addEventListener('pointermove',e=>{if(!points.has(e.pointerId))return;points.set(e.pointerId,{x:e.clientX,y:e.clientY});if(points.size>=2){let next=separation();if(pinch!==null)runtime.zoom((pinch-next)*.014);pinch=next;return}if(point){const turn=(point.x-e.clientX)*.008;cameraYaw+=turn;runtime.orbit(turn,(e.clientY-point.y)*.008);}point={x:e.clientX,y:e.clientY};});
 const end=e=>{points.delete(e.pointerId);point=null;pinch=null;};
 canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
 canvas.addEventListener('wheel',e=>{e.preventDefault();runtime.zoom(Math.max(-2,Math.min(2,e.deltaY*.006)))},{passive:false});
 for(const b of controls){
  if(b.dataset.role)b.onclick=()=>{runtime.command(actor,{type:'drive',x:0,z:0});actor=b.dataset.role;for (const other of controls.filter(x=>x.dataset.role))other.setAttribute('aria-pressed',String(other===b));};
  if(b.dataset.node)b.onclick=()=>{if(actor==='companion'){requestGeneration++;arrival=null;}runtime.command(actor,{type:'move',node:b.dataset.node==='n12'&&actor==='companion'?'s12':b.dataset.node});};
 }
 $('#follow').onclick=()=>{requestGeneration++;arrival=null;runtime.command('companion',{type:'follow'});};
 $('#sprint').onclick=()=>{running=!running;$('#sprint').setAttribute('aria-pressed',String(running));for(const role of ['player','companion'])runtime.command(role,{type:running?'run':'walk'});};
 $('#zoomIn').onclick=()=>runtime.zoom(-.9);$('#zoomOut').onclick=()=>runtime.zoom(.9);
 const held=new Map();
 function applyDrive(){
  let x=0,z=0;for(const v of held.values()){x+=v[0];z+=v[1];}
  if(actor==='companion'&&(x||z)){requestGeneration++;arrival=null;}
  runtime.command(actor,{type:'drive',x:x*Math.cos(cameraYaw)+z*Math.sin(cameraYaw),z:-x*Math.sin(cameraYaw)+z*Math.cos(cameraYaw)});
 }
 const compass={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]};
 addEventListener('keydown',e=>{if(compass[e.key]){e.preventDefault();held.set(e.key,compass[e.key]);applyDrive();}});
 addEventListener('keyup',e=>{if(held.delete(e.key))applyDrive();});
 for(const b of controls.filter(b=>b.dataset.x!==undefined)){
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);held.set(e.pointerId,[Number(b.dataset.x),Number(b.dataset.z)]);applyDrive();};
  b.onpointerup=b.onpointercancel=e=>{if(held.delete(e.pointerId))applyDrive();};
 }
 addEventListener('blur',()=>{if(held.size){held.clear();applyDrive();}});
 function updateHUD(){
  if(document.hidden)return;
  const snap=runtime.snapshot(),status=runtime.status(),stage=puzzle.step(snap);
  if(stage!==lastStage){lastStage=stage;try{localStorage.setItem(key,String(stage));}catch{}}
  const part=story.inspect(snap,stage);
  $('#goal').textContent=part?.label??puzzle.label(stage);
  action.hidden=!part?.canAct;
  if(!action.hidden)action.textContent=part.verb;
  help.hidden=!part?.needsPartner;
  journal.hidden=part?.index!==4;
  runtime.mark(nodes.get(part?.node));
  document.body.dataset.chapter=String(part?.index??-1);
  $('#status').textContent='已载入 '+status.loaded.length+' / '+config.layout.chunks.length+' 片街区 · 拖动旋转，双指缩放';
  document.body.dataset.stage=String(stage);
  const here=places.get(snap.player.node);
  if(here&&snap.player.target===null&&!snap.player.moving){
   $('#status').textContent='已到达：'+here+' · 拖动旋转，双指缩放';
   document.body.dataset.landmark=snap.player.node;
  }else delete document.body.dataset.landmark;
  document.body.dataset.ready=String(status.ready&&status.loaded.length>0);
 }
 const painter=setInterval(updateHUD,250);updateHUD();
 addEventListener('pagehide',()=>{clearInterval(painter);native.close();runtime.dispose();},{once:true});
}catch(e){$('#fault').hidden=false;$('#fault').textContent='加载失败：'+e.message;}
}
playLocalStreet();
