import {HOME} from './home-room.mjs';
import {createWalkSurface} from './world-core.mjs';

const node=(id,x,z)=>Object.freeze({id:'bedroom_'+id,x,y:HOME.floor,z});
export const BEDROOM=Object.freeze({
 west:HOME.east,east:-32.34,south:8.21,north:12.72,
 doorSouth:9.47,doorNorth:11.27,wall:.16,floor:HOME.floor,
 footSouth:Object.freeze([-38.24,-35.54,8.40,9.51]),
 footNorth:Object.freeze([-38.24,-35.54,11.37,12.48]),
 bedTop:.465,
 points:Object.freeze({
  hall:node('hall',-40.69,10.24),door:node('door',-39.05,10.42),
  loungeNorth:node('lounge_north',-41.14,11.54),wallSide:node('wall_side',-39.69,11.54),entryFar:node('entry_far',-39.59,10.79),
  mid:node('mid',-38.45,10.53),player:node('you',-37.45,9.96),
  companion:node('partner',-36.31,10.96),north:node('north',-37.80,10.96),
  furnish:node('furnish',-36.37,9.99),
  cross:node('cross',-34.34,10.42),bedAisle:node('bed_aisle',-36.01,10.42),window:node('window',-33.16,10.42),
  pulloutSouth:node('pullout_south',-34.28,9.12),pulloutNorth:node('pullout_north',-34.28,11.74),
 }),
 slots:Object.freeze({
  south:Object.freeze([-35.65,-35.08,9.60,10.06]),
  north:Object.freeze([-35.65,-35.08,10.78,11.24]),
 }),
});
// A second social room on its own timber deck, east of the existing
// promenade railing. Its clear entrance and furniture are used by both
// the renderer and collision, not just by a destination marker.
const loungePt=(id,x,z)=>Object.freeze({id:'river_lounge_'+id,x,y:HOME.floor,z});
export const HOME_LOUNGE=Object.freeze({
 west:BEDROOM.west,east:BEDROOM.east,south:BEDROOM.north,north:17.74,wall:BEDROOM.wall,floor:HOME.floor,
 opening:Object.freeze([-34.75,-32.72]),
 sofa:Object.freeze([-38.63,-37.59,14.20,16.39]),
 table:Object.freeze([-36.80,-35.34,15.20,16.04]),
 bookcase:Object.freeze([-38.50,-36.42,17.03,17.38]),
 shelf:loungePt('ticket_shelf',-37.12,16.58),
 points:Object.freeze({
  door:loungePt('door',-33.67,12.72),entry:loungePt('entry',-33.67,13.79),
  rug:loungePt('rug',-35.03,14.31),player:loungePt('you',-36.98,14.46),
  aisle:loungePt('aisle',-34.61,16.56),companion:loungePt('partner',-35.95,16.58),
 }),
});
export function inHomeLounge(p,margin=.08){
 const l=HOME_LOUNGE;
 return !!p&&p.x>l.west+margin&&p.x<l.east-margin&&p.z>l.south+margin&&p.z<l.north-margin&&Math.abs(p.y-l.floor)<.20;
}
export const BEDROOM_KEY='wander-river-home-bedroom-v1';
const defaults=Object.freeze({version:1,cabinet:'south',rested:0});
const validSlot=k=>typeof k==='string'&&Object.hasOwn(BEDROOM.slots,k);
export function inBedroom(p,clearance=.08){
 const b=BEDROOM;
 return p&&p.x>=b.west+clearance&&p.x<=b.east-clearance&&p.z>=b.south+clearance&&p.z<=b.north-clearance&&Math.abs(p.y-b.floor)<.20;
}
export function atBedroom(p,n,r=.42){
 return !!p&&p.target===null&&!p.moving&&Math.hypot(p.x-n.x,p.z-n.z)<=r&&Math.abs(p.y-n.y)<.14;
}
export function cabinFurnitureBlocks(slot,x,z,pad=.26){
 if(!validSlot(slot))return false;
 const [a,b,c,d]=BEDROOM.slots[slot];
 return x>a-pad&&x<b+pad&&z>c-pad&&z<d+pad;
}
export function readBedroom(raw){
 if(typeof raw==='string'&&raw.length<160){try{
  const v=JSON.parse(raw);
  if(v?.version===1&&validSlot(v.cabinet)&&Number.isInteger(v.rested)&&v.rested>=0&&v.rested<=3)
   return {version:1,cabinet:v.cabinet,rested:v.rested,...(v.ornament===true?{ornament:true}:{}),...(v.curtain===true?{curtain:true}:{})};
 }catch{}}
 return defaults;
}
export function changeBedroom(storage,{view,atRest=0,slot=null}){
 const record=readBedroom(storage.getItem(BEDROOM_KEY));
 let next=null;
 if(slot!==null&&validSlot(slot)&&slot!==record.cabinet&&atBedroom(view?.player,BEDROOM.points.furnish)&&
   ['player','companion'].every(role=>view[role]&&!cabinFurnitureBlocks(slot,view[role].x,view[role].z,.38)&&!view[role].moving&&view[role].target===null))
  next={...record,cabinet:slot};
 else if(slot===null&&Number.isInteger(atRest)&&atRest>0&&atRest<=3){
  const bits=(atRest&1&&atBedroom(view?.player,BEDROOM.points.player)?1:0)|(atRest&2&&atBedroom(view?.companion,BEDROOM.points.companion)?2:0);
  if((record.rested|bits)===record.rested)return record;
  if(bits)next={...record,rested:record.rested|bits};
 }
 if(!next)return null;
 storage.setItem(BEDROOM_KEY,JSON.stringify(next));return next;
}
export function bedroomLayout(layout){
 if(!layout?.riverHome||layout.bedroom)return layout;
 const b=BEDROOM,h=HOME,q=b.points,original=layout.terrain?.riverSurvey;
 if(original?.width!==51||original.depth!==145||original.x!==-51.25||original.z!==7||original.step!==.25||
  !Array.isArray(original.cm)||original.cm.length!==51*145)return layout;
 const l=HOME_LOUNGE,[left,right]=l.opening,j=l.points;
 const width=Math.ceil((b.east+.18-original.x)/original.step)+1,cm=Array.from({length:width*original.depth},(_,i)=>{
  const ix=i%width,iz=(i-ix)/width,x=original.x+ix*.25,z=original.z+iz*.25;
  if(x>=b.west-.25&&x<=b.east+.07&&z>=b.south&&z<=b.north||
     x>=l.west&&x<=l.east+.07&&z>=l.south&&z<=l.north)return 5;
  return ix<original.width?original.cm[iz*original.width+ix]:null;
 });
 const east=layout.terrain.obstacles.findIndex(o=>o[0]===h.east-h.wall&&o[1]===h.east&&o[2]===h.south&&o[3]===h.north);
 if(east<0)return layout;
 const obstacles=layout.terrain.obstacles.filter((_,i)=>i!==east).concat([
  [h.east-h.wall,h.east,b.south,b.doorSouth],[h.east-h.wall,h.east,b.doorNorth,b.north],
  [b.west,b.east,b.south,b.south+b.wall],
  [b.west,left,b.north-b.wall,b.north],[right,b.east,b.north-b.wall,b.north],
  [l.west,l.west+l.wall,l.south,l.north],[l.east-l.wall,l.east,l.south,l.north],[l.west,l.east,l.north-l.wall,l.north],
  l.sofa,l.table,l.bookcase,
  [b.east-b.wall,b.east,b.south,b.north],b.footSouth,b.footNorth,
 ]);
 const terrain={...layout.terrain,riverSurvey:{...original,width,cm},obstacles};
 const links=[[h.points.threshold.id,q.hall.id],[h.points.player.id,q.hall.id],[h.points.companion.id,q.door.id],
  [q.hall.id,q.door.id],[h.points.threshold.id,q.loungeNorth.id],[q.loungeNorth.id,q.wallSide.id],
  [q.wallSide.id,q.entryFar.id],[q.entryFar.id,q.door.id],[q.door.id,q.mid.id],[q.mid.id,q.player.id],[q.mid.id,q.north.id],
  [q.north.id,q.companion.id],[q.player.id,q.furnish.id],[q.furnish.id,q.companion.id],
  [q.mid.id,q.cross.id],[q.cross.id,q.bedAisle.id],[q.bedAisle.id,q.player.id],[q.bedAisle.id,q.companion.id],
  [q.cross.id,q.window.id],[q.cross.id,j.door.id],
  [q.cross.id,q.pulloutSouth.id],[q.cross.id,q.pulloutNorth.id],
  [j.door.id,j.entry.id],[j.entry.id,j.rug.id],[j.rug.id,j.player.id],
  [j.rug.id,j.aisle.id],[j.aisle.id,j.companion.id]];
 const added=[...Object.values(q),...Object.values(j)],nodes=[...layout.nodes,...added],by=new Map(nodes.map(n=>[n.id,n]));
 if(by.size!==nodes.length)return layout;
 // The fixed routes remain usable regardless of which cubby position is occupied.
 for(const slot of Object.keys(b.slots)){
  const g=createWalkSurface(terrain,(x,z)=>!cabinFurnitureBlocks(slot,x,z));
  if(added.some(n=>!g.allowed(n.x,n.z)||Math.abs(g.heightAt(n.x,n.z)-b.floor)>.012)||
   links.some(([a,c])=>!by.get(a)||!by.get(c)||!g.clearLine(by.get(a),by.get(c))||!g.clearLine(by.get(c),by.get(a))))return layout;
 }
 const shelf=l.shelf;
 const walk=createWalkSurface(terrain);
 const shelfRoute=!by.has(shelf.id)&&walk.allowed(shelf.x,shelf.z)&&
   Math.abs(walk.heightAt(shelf.x,shelf.z)-shelf.y)<.012&&
   walk.clearLine(j.aisle,shelf)&&walk.clearLine(shelf,j.aisle);
 return {...layout,terrain,bedroom:true,riverHomeLounge:true,riverLoungeTicketRoute:shelfRoute,
  bedroomRecoveryBounds:[h.west,b.east,b.south,l.north],nodes:shelfRoute?[...nodes,shelf]:nodes,
  edges:[...layout.edges,...links,...(shelfRoute?[[j.aisle.id,shelf.id]]:[])],
  destinations:[...(layout.destinations??[]),{id:j.rug.id,label:'河畔小屋 · 临水客厅'}]};
}

// This pose runs only from the corresponding physical bedside waypoint.
export function createBedroomRest(){
 const states={player:{amount:0,intent:0},companion:{amount:0,intent:0}};
 return {
  toggle(role,view){
   if(!Object.hasOwn(states,role)||!atBedroom(view[role],BEDROOM.points[role]))return false;
   const side=states[role];side.intent=side.intent?0:1;return true;
  },
  stand(role,hard=false){
   if(!Object.hasOwn(states,role))return false;
   const side=states[role],had=!!side.intent||side.amount>0;side.intent=0;
   if(hard)side.amount=0;
   return had;
  },
  step(view,dt){
   for(const role of Object.keys(states)){
    const s=states[role];
    if(!atBedroom(view[role],BEDROOM.points[role],.56)){s.amount=s.intent=0;continue;}
    if(s.amount!==s.intent){
     const d=Math.min(.10,Math.max(0,dt))/.85;
     s.amount=s.intent?Math.min(1,s.amount+d):Math.max(0,s.amount-d);
    }
   }
  },
  amount:role=>states[role]?.amount??0,
  busy:role=>!!states[role]?.intent||(states[role]?.amount??0)>0,
  complete:()=> (states.player.amount===1&&states.player.intent?1:0)|(states.companion.amount===1&&states.companion.intent?2:0),
 };
}

/** Local opening uses an actual shared bedroom, not a chapter flag or a fake arrival. */
export function canOpenBedroomScene(view,status){
 if(status?.ready!==true||status.bedroomReady!==true||status.recovering||
    status.decoration||status.curtain||status.restBusy?.player||status.restBusy?.companion||
    !['idle','unreachable',undefined].includes(status.handStatus))return false;
 const a=view?.player,b=view?.companion;
 return [a,b].every(p=>p&&!p.moving&&p.target===null&&inBedroom(p,-.025))&&
  Math.hypot(a.x-b.x,a.z-b.z)<4&&Math.abs(a.y-b.y)<.16;
}
