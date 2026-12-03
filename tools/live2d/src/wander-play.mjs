import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mountWander} from '../../wander/runtime.mjs';
import {createLanternWalk} from '../../wander/puzzle.mjs';
async function playLocalStreet(){
const $=s=>document.querySelector(s),canvas=$('#view'),controls=[...document.querySelectorAll('button')];
controls.forEach(b=>b.disabled=true);
const base=window.location.pathname.startsWith('/assets/wander/')?'/wanderpack/':'./';
const key='wander-lantern-v1';
let lastStage=0;try{lastStage=Number(localStorage.getItem(key)||0);}catch{}
const puzzle=createLanternWalk(lastStage);
let actor='player',running=false;
const config=await fetch(base+'manifest.json').then(r=>{if(!r.ok)throw new Error('没有找到资源包');return r.json()}).catch(e=>{$('#fault').hidden=false;$('#fault').textContent=e.message;return null});
if(config)try{
 let loader=new GLTFLoader();
 loader.setPath(base);
 const runtime=await mountWander({THREE,canvas,loader,manifest:config,
  onError:({id,error})=>{$('#fault').hidden=false;$('#fault').textContent=id+'：'+error;},
 });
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
 controls.forEach(b=>b.disabled=false);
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
  if(b.dataset.node)b.onclick=()=>runtime.command(actor,{type:'move',node:b.dataset.node==='n12'&&actor==='companion'?'s12':b.dataset.node});
 }
 $('#follow').onclick=()=>runtime.command('companion',{type:'follow'});
 $('#sprint').onclick=()=>{running=!running;$('#sprint').setAttribute('aria-pressed',String(running));for(const role of ['player','companion'])runtime.command(role,{type:running?'run':'walk'});};
 $('#zoomIn').onclick=()=>runtime.zoom(-.9);$('#zoomOut').onclick=()=>runtime.zoom(.9);
 const held=new Map();
 function applyDrive(){
  let x=0,z=0;for(const v of held.values()){x+=v[0];z+=v[1];}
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
 const painter=setInterval(()=>{
  if(document.hidden)return;
  const snap=runtime.snapshot(),status=runtime.status(),stage=puzzle.step(snap);
  if(stage!==lastStage){lastStage=stage;try{localStorage.setItem(key,String(stage));}catch{}}
  $('#goal').textContent=puzzle.label(stage);
  $('#status').textContent='已载入 '+status.loaded.length+' / '+config.layout.chunks.length+' 片街区 · 拖动旋转，双指缩放';
  document.body.dataset.stage=String(stage);
  const here=places.get(snap.player.node);
  if(here&&snap.player.target===null&&!snap.player.moving){
   $('#status').textContent='已到达：'+here+' · 拖动旋转，双指缩放';
   document.body.dataset.landmark=snap.player.node;
  }else delete document.body.dataset.landmark;
  document.body.dataset.ready=String(status.ready&&status.loaded.length>0);
 },250);
 addEventListener('pagehide',()=>{clearInterval(painter);runtime.dispose();},{once:true});
}catch(e){$('#fault').hidden=false;$('#fault').textContent='加载失败：'+e.message;}
}
playLocalStreet();
