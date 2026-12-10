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
export function mountEastBench(doc,{layout,runtime,walk,notice,canOpen,prepare}){
 const slots=eastBenchSlots(layout);if(!slots)return null;
 const action=doc.createElement('button');Object.assign(action,{type:'button',id:'eastBenchAction',hidden:true});
 doc.querySelector('.chapterControls').append(action);
 let frame=null;const key='eastCedarBench';
 const state=(status,view)=>eastBenchOption(slots,view,status.teaSeat,
  frame?.chapter===4&&frame.visible&&status.eastBenchOK&&!doc.hidden&&!status.recovering);
 action.onclick=()=>{
  if(action.hidden||doc.querySelector('dialog[open]'))return;
  const s=state(runtime.status(),runtime.snapshot());if(!s?.kind)return;
  if(!canOpen())return;
  if(s.kind==='sit'){prepare();if(!runtime.beginEastBench())notice('先让两个人都站稳，再坐下。');}
  else if(!walk(s.kind,slots[s.kind].ready.id))notice('先让开街口，再走到长椅旁。');
 };
 return {refresh(f){
  frame=f;const s=state(f.status,f.view);
  const hidden=!s||doc.hidden||!!doc.querySelector('dialog[open]');
  if(action.hidden!==hidden)action.hidden=hidden;
  if(s){const disabled=!s.kind;if(action.disabled!==disabled)action.disabled=disabled;
   if(action.textContent!==s.label)action.textContent=s.label;}
  const seat=f.status.teaSeat,phase=seat.site==='eastBench'?seat.kind:'idle';
  if(doc.body.dataset[key]!==phase)doc.body.dataset[key]=phase;
 }};
}
