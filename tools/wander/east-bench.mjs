import {createWalkSurface} from './world-core.mjs';
import {readTeaSeats,atSeatReady} from './tea-seat-motion.mjs';

export const EAST_BENCH=Object.freeze({x:171.88,z:37.76,ground:.17,chunk:'east_candidate',
 url:'models/arcade-east.glb',gap:1.0,width:1.48,depth:.50,oldX:162.09,oldZ:38.79});
const b=EAST_BENCH;
const benchNode=(role,sign)=>Object.freeze({id:'east_cedar_'+role,x:b.x+sign*b.gap/2,z:36.91,y:b.ground});
const nodes=Object.freeze({player:benchNode('player',-1),companion:benchNode('companion',1)});
export const eastBenchDestination=Object.freeze({id:nodes.player.id,label:'东口红木长椅'});
const roles=['player','companion'];
const pair=Object.freeze({version:1,...Object.fromEntries(roles.map(role=>[role,Object.freeze({
 ready:nodes[role].id,spot:Object.freeze({x:nodes[role].x,y:b.ground,z:b.z+.010,yaw:Math.PI}),
})]))});
export const eastBenchSlots=layout=>readTeaSeats(layout,layout?.eastBenchSeats??null,.97);
export function eastBenchLayout(layout){
 if(!layout?.eastAvenue||layout.eastBenchSeats||!layout.chunks?.some(c=>c.id===b.chunk&&c.url===b.url))return layout;
 const by=new Map(layout.nodes.map(n=>[n.id,n])),a=by.get('east_avenue_s0'),c=by.get('east_avenue_s2');
 if(a?.x!==168.7||a.z!==36.72||c?.x!==176.35||c.z!==36.72||roles.some(r=>by.has(nodes[r].id)))return layout;
 const footprint=[b.x-b.width/2,b.x+b.width/2,b.z-b.depth/2,b.z+b.depth/2];
 const terrain={...layout.terrain,obstacles:[...(layout.terrain.obstacles??[]),footprint]};
 const base=createWalkSurface(layout.terrain),walk=createWalkSurface(terrain);
 if(roles.some(role=>{
  const n=nodes[role],p=pair[role].spot;
  return !walk.allowed(n.x,n.z)||Math.abs((base.heightAt(n.x,n.z)??999)-n.y)>.015||
    !base.allowed(p.x,p.z)||Math.abs((base.heightAt(p.x,p.z)??999)-p.y)>.015||walk.allowed(p.x,p.z);
 }))return layout;
 // Keep the original avenue open. A seating pad is a spur, not a detour
 // through the other seated body or a passage through the bench.
 const links=[[a,nodes.player],[c,nodes.companion]];
 if(links.some(([p,q])=>!walk.clearLine(p,q)||!walk.clearLine(q,p)))return layout;
 for(const [id,jd] of layout.edges){
  const p=by.get(id),q=by.get(jd);
  if(!p||!q)return layout;
  if(Math.max(p.x,q.x)<b.x-1.02||Math.min(p.x,q.x)>b.x+1.02||
     Math.max(p.z,q.z)<b.z-.53||Math.min(p.z,q.z)>b.z+.53)continue;
  if(base.clearLine(p,q)&&!walk.clearLine(p,q)||base.clearLine(q,p)&&!walk.clearLine(q,p))return layout;
 }
 // The player parked on the left pad blocks s1 at normal body clearance.
 // Let a follower cross the surveyed pavement ahead of the bench instead
 // of looping via the far end. Never route through a seat or bypass collision.
 const north=by.get('east_avenue_n1');
 if(north?.x===171.1&&north.z===34.72&&[a,c].every(p=>{
  const dx=north.x-p.x,dz=north.z-p.z,len=Math.hypot(dx,dz);
  return [-.33,0,.33].every(r=>{
   const x=-dz*r/len,z=dx*r/len;
   const from={x:p.x+x,z:p.z+z},to={x:north.x+x,z:north.z+z};
   return walk.clearLine(from,to)&&walk.clearLine(to,from);
  });
 })){
  for(const p of [a,c])if(!layout.edges.some(([i,j])=>i===p.id&&j===north.id||i===north.id&&j===p.id))
   links.push([p,north]);
 }
 const next={...layout,terrain,nodes:[...layout.nodes,...Object.values(nodes)],edges:[...layout.edges,...links.map(([p,q])=>[p.id,q.id])],
  destinations:[...(layout.destinations??[]),eastBenchDestination],eastBenchSeats:pair};
 return eastBenchSlots(next)?next:layout;
}
// Move the existing three-piece cedar bench only from its surveyed planter
// to the open edge by the surveyed walkway. No new/replacement art.
export function placeEastBench(T,root){
 if(!root)return false;root.updateMatrixWorld(true);
 const want=[['Cedar resting bench','Red cedar seat slat',0,.49,[1.48,.12,.50]],
  ['Seat footing','Inky blue wayfinding enamel',-.55,.27,[.16,.38,.38]],['Seat footing.001','Inky blue wayfinding enamel',.55,.27,[.16,.38,.38]]];
 const box=new T.Box3(),center=new T.Vector3(),size=new T.Vector3();
 const parts=[];
 for(const [name,mat,dx,h,dims] of want){
  // GLTFLoader sanitizes spaces and the suffix of the second footing.
  const objects=[];root.traverse(o=>{if(o.isMesh&&o.name.replace(/[^a-zA-Z0-9]/g,'')===name.replace(/[^a-zA-Z0-9]/g,''))objects.push(o);});
  const m=objects[0];
  if(objects.length!==1||!m.parent||Array.isArray(m.material)||(mat&&m.material?.name!==mat))return false;
  box.setFromObject(m).getCenter(center);box.getSize(size);
  if(center.distanceTo(new T.Vector3(b.oldX+dx,h,b.oldZ))>.032||
     [size.x,size.y,size.z].some((v,i)=>Math.abs(v-dims[i])>.032))return false;
  const p=m.getWorldPosition(new T.Vector3()).add(new T.Vector3(b.x-b.oldX,.012,b.z-b.oldZ));
  parts.push([m,m.parent.worldToLocal(p)]);
 }
 for(const [m,p] of parts)m.position.copy(p);
 root.updateMatrixWorld(true);return true;
}
export function eastBenchOption(slots,view,seat,live){
 if(!slots||!live||!view?.player||!view.companion)return null;
 const {player,companion}=view;
 if(seat?.kind!=='idle'||Math.hypot(player.x-b.x,player.z-36.91)>2.5||Math.abs(player.y-b.ground)>.25)return null;
 if(player.target||player.moving)return {kind:null,label:'先走到长椅旁'};
 if(!atSeatReady(player,slots.player))return {kind:'player',label:'走到红木长椅旁'};
 if(companion.target||companion.moving)return {kind:null,label:'等同伴走到旁边'};
 if(!atSeatReady(companion,slots.companion))return {kind:'companion',label:'让同伴走到长椅另一边'};
 return {kind:'sit',label:'一起坐红木长椅'};
}
const inviteOptions=Object.freeze([
 Object.freeze({id:'wait',label:'这次不在东口长街的红木长椅坐，先留在原地'}),
 Object.freeze({id:'follow',label:'跟上玩家，一起走'}),
 Object.freeze({id:'roam0',label:'和玩家一起坐东口长街的红木长椅；玩家已在左侧，你到右侧站稳后再坐'}),
]);
const nearMate=p=>parked(p)&&Math.hypot(p.x-b.x,p.z-36.91)<9&&Math.abs(p.y-b.ground)<.28;
const parked=p=>p?.target===null&&!p.moving&&typeof p.node==='string'&&[p.x,p.y,p.z].every(Number.isFinite);
const sameOrigin=(p,q)=>nearMate(p)&&p.node===q.node&&Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<.08;

export function mountEastBench(doc,{layout,runtime,walk,notice,canOpen,prepare,rolePort}){
 const slots=eastBenchSlots(layout);if(!slots)return null;
 const action=doc.createElement('button');Object.assign(action,{type:'button',id:'eastBenchAction',hidden:true});
 doc.querySelector('.chapterControls').append(action);
 let frame=null,offer=null;const key='eastCedarBench',target=slots.companion.ready.id;
 const live=status=>frame?.chapter===4&&frame.visible&&status.eastBenchOK&&!doc.hidden&&!status.recovering&&
  !doc.querySelector('dialog[open]');
 const state=(status,view)=>eastBenchOption(slots,view,status.teaSeat,live(status));
 const bound=()=>rolePort?.role();
 const current=(o,v=runtime.snapshot())=>offer===o&&o.role===bound()&&live(runtime.status())&&
  canOpen()&&atSeatReady(v.player,slots.player);
 const route=v=>atSeatReady(v.companion,slots.companion)?0:runtime.routeMeters('companion',target);
 function cancel(message){
  const o=offer;offer=null;
  if(o?.walking&&runtime.snapshot().companion.target===target)runtime.command('companion',{type:'halt'});
  if(o&&message)notice(message);
 }
 function feedback(o,fallback){
  notice(o.words||fallback);
  if(o.words&&o.receipt)rolePort.offerVoice?.(o.role,o.receipt);
 }
 function sit(){
  const accepted=offer;
  offer=null;
  if(!runtime.beginEastBench())notice('两个人还没能坐下。');
  else if(accepted)feedback(accepted,'同伴已经走到红木长椅另一侧。');
 }
 async function invite(role,v){
  if(!rolePort.available()||!nearMate(v.companion))return;
  const distance=route(v);
  if(!Number.isFinite(distance)||distance<0||distance>12){notice('同伴暂时走不到长椅另一侧。');return;}
  prepare();
  const view=runtime.snapshot();
  if(bound()!==role||!atSeatReady(view.player,slots.player)||!sameOrigin(view.companion,v.companion))return;
  const o={role,from:view.companion,walking:false};offer=o;
  paint(runtime.status(),view);
  notice('问同伴想不想在东口坐一会儿…');
  try{
   const reply=await rolePort.ask(role,view,inviteOptions);
   const now=runtime.snapshot();
   if(!current(o,now)||!sameOrigin(now.companion,o.from))return;
   o.words=typeof reply?.speech==='string'?reply.speech.trim().slice(0,130):'';
   o.receipt=reply?.voiceReceipt;
   const action=reply?.actionId;
   if(action==='wait'||action==='follow'){
    // A parked avatar may still be in follow mode. Respect an explicit wait,
    // but do not reset the route when the companion is already waiting.
    const ok=now.companionMode===action||runtime.command('companion',{type:action});
    cancel();
    if(ok)feedback(o,action==='wait'?'同伴这次没选在东口坐下。':'同伴选择跟着你走。');
    else notice('这次没能切换同伴的行动。');
    return;
   }
   if(action!=='roam0'){cancel('这次没收到可以执行的入座选择。');return;}
   if(atSeatReady(now.companion,slots.companion)){sit();return;}
   const remaining=route(now);
   if(!Number.isFinite(remaining)||remaining<0||remaining>12||
      !runtime.command('companion',{type:'move',node:target,requireClear:true})){
    cancel('同伴答应了，但现在走不过去。');return;
   }
   o.walking=true;notice('同伴答应了，正走到长椅另一侧。');
  }catch{if(current(o))cancel('这次没问到答复，两个人都没有坐下。');}
  finally{if(offer===o&&!o.walking)offer=null;paint(runtime.status(),runtime.snapshot());}
 }
 function paint(status,view){
  const s=state(status,view);
  const hidden=!s;if(action.hidden!==hidden)action.hidden=hidden;
  if(!s)return;
  let label=s.label,disabled=!s.kind;
  if(offer){label=offer.walking?'取消等候':'取消邀请';disabled=false;}
  else if(bound()&&atSeatReady(view.player,slots.player)){
   const near=nearMate(view.companion);
   label=near?'问同伴要不要坐一会儿':'等同伴走到附近';
   disabled=!near||!rolePort.available()||!canOpen();
  }
  if(action.disabled!==disabled)action.disabled=disabled;
  if(action.textContent!==label)action.textContent=label;
 }
 action.onclick=()=>{
  if(action.hidden||action.disabled)return;
  if(offer){cancel('已取消这次等候。');paint(runtime.status(),runtime.snapshot());return;}
  const status=runtime.status(),view=runtime.snapshot(),s=state(status,view);if(!s||!canOpen())return;
  const role=bound();
  if(role&&atSeatReady(view.player,slots.player)){void invite(role,view);return;}
  if(s.kind==='sit'){prepare();sit();}
  else if(s.kind&&!walk(s.kind,slots[s.kind].ready.id))notice('先让开街口，再走到长椅旁。');
 };
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)cancel();});
 doc.defaultView.addEventListener('pagehide',()=>cancel());
 return {cancel,refresh(f){
  frame=f;
  const v=f.view,o=offer;
  if(o){
   if(!current(o,v))cancel();
   else if(o.walking){
    if(atSeatReady(v.companion,slots.companion)){sit();action.hidden=true;return;}
    const c=v.companion,settling=c.target===null&&c.node===target&&c.moving&&Math.hypot(
     c.x-slots.companion.ready.x,c.z-slots.companion.ready.z)<.45;
    if(!settling&&c.target!==target||(runtime.routeBlockedSeconds?.('companion')??0)>2.5)
     cancel('同伴没走到长椅旁，这次没有坐下。');
   }else if(!sameOrigin(v.companion,o.from))cancel();
  }
  paint(f.status,v);
  const seat=f.status.teaSeat,phase=seat.site==='eastBench'?seat.kind:'idle';
  if(doc.body.dataset[key]!==phase)doc.body.dataset[key]=phase;
 }};
}
