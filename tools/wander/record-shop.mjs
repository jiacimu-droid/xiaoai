import {doorShelter} from './lighting.mjs';
import {createWalkSurface} from './world-core.mjs';
import {roomBoom} from './room-camera.mjs';

const point=(id,x,z)=>Object.freeze({id:'record_'+id,x,y:.05,z});
const pts=Object.freeze({
 porch:point('porch',-46.88,34.80),door:point('door',-46.88,35.70),foyer:point('foyer',-46.88,36.63),
 deck:point('deck',-46.98,38.48),guest:point('guest',-45.63,37.66),
 mateExit:point('mate_exit',-48.02,34.79),
});
export const RECORD=Object.freeze({west:-49.65,east:-44.51,south:35.66,north:40.28,floor:.05,wall:.13,
 doorWest:-47.81,doorEast:-45.96,ceiling:2.79,points:pts,
 furniture:Object.freeze([[-49.50,-48.91,36.62,39.91],[-48.50,-45.24,39.27,40.16],[-45.13,-44.67,36.80,39.04]]),
});
// The existing timber fascia projects beyond the walls and across the
// chase-camera sightline. Keep the outside camera out of this silhouette.
export const recordOutsideBoom=roomBoom([
 [RECORD.west,RECORD.floor,RECORD.south,RECORD.east,RECORD.ceiling,RECORD.north],
 [RECORD.west-.12,RECORD.ceiling-.115,RECORD.south-.73,
  RECORD.east+.12,RECORD.ceiling+.115,RECORD.north+.069],
],.23);
export const RECORD_KEY='wander-record-shop-v1';
const tracks=Object.freeze({
 glow:Object.freeze({name:'河面微光',beat:.44,notes:[65,69,72,74,72,69,67,65,62,65,67,69,72,69,67,65],bass:[53,55,50,53],color:0x64bfb5}),
 train:Object.freeze({name:'末班之前',beat:.42,notes:[72,75,77,79,77,75,72,70,67,70,72,75,74,70,67,72],bass:[48,51,46,48],color:0xe1a678}),
});
export const RECORD_TRACKS=tracks;
export const knownRecord=k=>typeof k==='string'&&Object.hasOwn(tracks,k);
export const recordBit=k=>k==='glow'?1:k==='train'?2:0;
export function inRecordShop(p,margin=.02){
 const s=RECORD;
 return !!p&&p.x>s.west+margin&&p.x<s.east-margin&&p.z>s.south+margin&&p.z<s.north-margin&&Math.abs(p.y-s.floor)<.22;
}
export function recordShopShelter(p,inside=inRecordShop(p)){
 return !p?0:doorShelter(inside,p.z-RECORD.south,p.x,RECORD.doorWest,RECORD.doorEast,p.y,RECORD.floor);
}
const at=(p,n)=>inRecordShop(p)&&p.target===null&&!p.moving&&Math.hypot(p.x-n.x,p.z-n.z)<.44;
export const atRecordDeck=v=>at(v?.player,pts.deck);
export const atRecordGuest=v=>at(v?.companion,pts.guest);
export const recordReady=v=>atRecordDeck(v)&&atRecordGuest(v);
export function recordExitStep(plan,view,now){
 const p=view?.player,c=view?.companion;
 if(!p||!c||p.moving||p.target||Math.hypot(p.x-plan.x,p.z-plan.z)>.15)return {state:'abandon'};
 const end=pts.mateExit;
 if(c.target===null&&c.node===end.id&&Math.hypot(c.x-end.x,c.z-end.z)<.32){
  // A real arrival exposes target=null one frame before the walk animation
  // settles. That frame is not a canceled route; keep the player at the deck.
  return c.moving?{state:'wait',plan}:{state:'walk'};
 }
 if(c.target!==end.id)return {state:'blocked'};
 if(Math.hypot(c.x-plan.cx,c.z-plan.cz)>.07)return {state:'wait',plan:{...plan,cx:c.x,cz:c.z,time:now}};
 return now-plan.time>8000?{state:'blocked'}:{state:'wait',plan};
}
const empty=()=>({version:1,heard:0,last:null});
function parse(raw){
 if(raw===null)return empty();
 if(typeof raw!=='string'||raw.length>96)return null;
 try{
  const v=JSON.parse(raw);
  if(v?.version!==1||!Number.isInteger(v.heard)||v.heard<0||v.heard>3||
     (v.heard===0?v.last!==null:!knownRecord(v.last)||!(v.heard&recordBit(v.last))))return null;
  return {version:1,heard:v.heard,last:v.last,...(Number.isInteger(v.solo)&&v.solo>0&&v.solo<=3?{solo:v.solo}:{})};
 }catch{return null;}
}
export const readRecord=raw=>parse(raw)??empty();

// A receipt only exists after the audio end AND a still-valid rendered frame.
// It is consumed by the view once, not recreated by searching local history.
export function saveRecord(storage,receipt,current,active){
 if(!active||receipt?.solo===true||receipt?.blind===true||!knownRecord(receipt?.track)||!recordReady(current))return null;
 const prev=parse(storage.getItem(RECORD_KEY));
 if(!prev)return null;
 const next={...prev,heard:prev.heard|recordBit(receipt.track),last:receipt.track};
 storage.setItem(RECORD_KEY,JSON.stringify(next));return next;
}
// A solo audition is not pair attendance, a score, or a lending receipt.
export function saveSoloRecord(storage,receipt,current,active){
 if(!active||receipt?.solo!==true||receipt.blind||receipt.hits!==undefined||
    !knownRecord(receipt.track)||!atRecordDeck(current))return null;
 const prev=parse(storage.getItem(RECORD_KEY));
 if(!prev)return null;
 const solo=(prev.solo??0)|recordBit(receipt.track);
 if(solo===prev.solo)return prev;
 const next={...prev,solo};storage.setItem(RECORD_KEY,JSON.stringify(next));return next;
}
export function recordLayout(layout){
 if(!layout?.riverWalk||layout.recordShop||!layout.chunks?.some(c=>c.id==='tea_outside'&&c.url==='models/tea-outside.glb'))return layout;
 const q=pts,b=RECORD,all=new Map(layout.nodes.map(n=>[n.id,n])),anchor=all.get('river_turn');
 if(!anchor||Math.hypot(anchor.x+46.7,anchor.y-.05,anchor.z-34)>.011||
    Object.values(q).some(p=>all.has(p.id)))return layout;
 const blocks=[[b.west,b.east,b.north-b.wall,b.north],[b.west,b.west+b.wall,b.south,b.north],
  [b.east-b.wall,b.east,b.south,b.north],[b.west,b.doorWest,b.south,b.south+b.wall],
  [b.doorEast,b.east,b.south,b.south+b.wall],...b.furniture];
 const original=createWalkSurface(layout.terrain);
 const terrain={...layout.terrain,obstacles:[...(layout.terrain.obstacles??[]),...blocks]},surface=createWalkSurface(terrain);
 // The promenade already has real ground here. Preserve every originally
 // passable outside edge and do not punch through an old wall to add a route.
 if(layout.edges.some(([a,c])=>{
  const u=all.get(a),v=all.get(c);
  if(Math.max(u.x,v.x)<b.west-.26||Math.min(u.x,v.x)>b.east+.26||
     Math.max(u.z,v.z)<b.south-.26||Math.min(u.z,v.z)>b.north+.26)return false;
  return original.clearLine(u,v)&&!surface.clearLine(u,v)||original.clearLine(v,u)&&!surface.clearLine(v,u);
 }))return layout;
 for(const n of Object.values(q))all.set(n.id,n);
 const edges=[[anchor.id,q.porch.id],[q.porch.id,q.door.id],[q.door.id,q.foyer.id],[q.foyer.id,q.deck.id],
  [q.foyer.id,q.guest.id],[q.deck.id,q.guest.id],[q.porch.id,q.mateExit.id]];
 if(Object.values(q).some(p=>!surface.allowed(p.x,p.z))||
    edges.some(([a,c])=>!surface.clearLine(all.get(a),all.get(c))||!surface.clearLine(all.get(c),all.get(a))))return layout;
 return {...layout,terrain,recordShop:true,nodes:[...layout.nodes,...Object.values(q)],edges:[...layout.edges,...edges]};
}
