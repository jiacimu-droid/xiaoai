import {createWalkSurface} from './world-core.mjs';

export const ERRAND_KEY='wander-lost-lantern-plates-v1';
const floor=.1396, point=(id,x,z)=>Object.freeze({id,x,z,y:floor});
export const PLATES=Object.freeze({
 warm:point('errand_warm_plate',-7.17,-1.58),
 blue:point('errand_blue_plate',7.22,1.62),
 board:point('errand_board',-3.60,-1.58),
 playerPick:point('errand_player_pickup',-7.14,-.95),
 partnerPick:point('errand_companion_pickup',7.20,.85),
 partnerReturn:point('errand_companion_return',-3.1,.53),
});
const empty=Object.freeze({version:1,phase:'new',mask:0});
const distances=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const stand=(a,b)=>!!a&&a.target===null&&!a.moving&&distances(a,b)<.53&&Math.abs(a.y-b.y)<.21;
export const atWarmPlate=(plan,actor)=>!!plan&&stand(actor,plan.playerPick);
const phaseOK=o=>o?.version===1&&Number.isInteger(o.mask)&&o.mask>=0&&o.mask<=3&&
 (o.phase==='new'&&o.mask===0||o.phase==='search'||o.phase==='done'&&o.mask===3);
export function readPlates(raw){
 if(typeof raw==='string'&&raw.length<=150){try{const o=JSON.parse(raw);if(phaseOK(o))return {version:1,phase:o.phase,mask:o.mask};}catch{}}
 return empty;
}
function distanceToEdge(p,a,b){
 const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));
 return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz);
}
export function withStreetErrand(manifest){
 if(manifest.streetErrand)return manifest;
 const l=manifest.layout,person=manifest.residentPlan?.find(r=>r.id==='xiaohua');
 if(!person||!person.zone&&(distances(person.p,{x:-2.5,z:-1})>.012||Math.abs(person.p.y-floor)>.02)||
  !l.chunks.some(c=>c.id==='center'&&c.url==='models/district_center.glb'))return manifest;
 const points=[['n5',PLATES.playerPick,-7],['n9',PLATES.partnerPick,7],['n6',PLATES.partnerReturn,-3]],
  by=new Map(l.nodes.map(n=>[n.id,n]));
 if(points.some(([id,n,x])=>!by.has(id)||by.has(n.id)||Math.hypot(by.get(id).x-x,by.get(id).z)>.015)||
  !by.has(person.meet.id)||distances(person.meet,PLATES.partnerReturn)<1.5)return manifest;
 const b=PLATES.board,r=.19,obstacles=[...(l.terrain.obstacles??[]),[b.x-r,b.x+r,b.z-r,b.z+r]],
  terrain={...l.terrain,obstacles},g=createWalkSurface(terrain);
 const respectsBoard=l.edges.every(([a,c])=>distanceToEdge(b,by.get(a),by.get(c))>=.49);
 if(!respectsBoard||points.some(([id,n])=>!g.clearLine(by.get(id),n)||!g.clearLine(n,by.get(id)))||
  !g.allowed(PLATES.warm.x,PLATES.warm.z)||!g.allowed(PLATES.blue.x,PLATES.blue.z)||
  !g.clearLine(PLATES.partnerPick,PLATES.partnerReturn)||!g.clearLine(PLATES.partnerReturn,PLATES.partnerPick))return manifest;
 const returnPartner=person.zone==='mall'?
  ['mall_lobby','mall_jewelry','mall_fashion','mall_home'].map(id=>by.get(id)).find(n=>n&&distances(n,person.meet)>1.6):PLATES.partnerReturn;
 if(!returnPartner)return manifest;
 return {...manifest,streetErrand:{...PLATES,partnerReturn:returnPartner,playerReturn:person.meet,shopReturn:person.zone==='mall',chunk:'center',resident:person.id},
  layout:{...l,terrain,nodes:[...l.nodes,...points.map(([,n])=>n)],edges:[...l.edges,...points.map(([id,n])=>[id,n.id]),[PLATES.partnerPick.id,PLATES.partnerReturn.id]]}};
}
export function platesState(plan,record,view,{chapter,loaded,residents}){
 if(!plan||!view?.player||!view?.companion||chapter!==4||!Array.isArray(loaded)||!loaded.includes(plan.chunk)&&!plan.shopReturn||!loaded.length)return null;
 const here=stand(view.player,plan.playerReturn),otherHome=stand(view.companion,plan.partnerReturn),
  guest=Array.isArray(residents)&&residents.includes(plan.resident);
 const finding=record.phase==='search';
 return {here,otherHome,guest,canStart:record.phase==='new'&&here&&guest,
  yourSpot:loaded.includes(plan.chunk)&&atWarmPlate(plan,view.player),otherSpot:loaded.includes(plan.chunk)&&stand(view.companion,plan.partnerPick),
  // The return legs share a narrow center segment from opposite directions.
  // Start the companion's leg only once the player is parked with Xiaohua.
  canCallReturn:finding&&record.mask===3&&here&&!otherHome&&!view.companion.moving&&view.companion.target===null,
  canFinish:finding&&record.mask===3&&here&&otherHome&&guest&&distances(view.player,view.companion)>1};
}
export function changePlates(storage,action,plan,view,context){
 const old=readPlates(storage.getItem(ERRAND_KEY)),state=platesState(plan,old,view,context);
 if(!state)return null;
 let next=null;
 if(action==='start'&&state.canStart)next={...old,phase:'search'};
 if(old.phase==='search'){
  if(action==='take-player'&&state.yourSpot&&!(old.mask&1))next={...old,mask:old.mask|1};
  if(action==='take-companion'&&state.otherSpot&&!(old.mask&2))next={...old,mask:old.mask|2};
  if(action==='finish'&&state.canFinish)next={...old,phase:'done'};
 }
 if(next)storage.setItem(ERRAND_KEY,JSON.stringify(next));
 return next;
}
