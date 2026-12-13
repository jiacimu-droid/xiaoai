import {createWalkSurface} from './world-core.mjs';
import {HOME,inHome} from './home-room.mjs';
export const LOST_KEY='wander-west-lost-room-v1',LOST_TITLE='地铁西厅 · 雨伞招领';
export const LOST_SIGNS=Object.freeze(['水纹','月牙','银杏']);
export const LOST_ORDER=Object.freeze([2,0,1]);
export const LOST_HELP=Object.freeze([
 Object.freeze({id:'wait',label:'这次先不帮忙归还雨伞'}),
 Object.freeze({id:'follow',label:'跟上玩家，一起走'}),
 Object.freeze({id:'roam0',label:'走到招领柜右边的踏板，帮玩家扶住柜门，让玩家归还雨伞'}),
]);
const pt=(key,x,z)=>Object.freeze({id:'lost_room_'+key,x,y:.31,z});
export const LOST=Object.freeze({
 floor:.287,west:138.72,east:142.98,front:19.70,back:22.28,left:139.97,right:141.50,wall:.126,
 anchors:Object.freeze({
  street:'east_test_1_01',west:'east_test_1_00',east:'east_test_1_02',
 }),
 points:Object.freeze({
  entry:pt('entry',140.575,19.05),door:pt('door',140.72,20.18),
  player:pt('inspect',139.63,20.84),companion:pt('pedal',141.86,20.81),
  exitPlayer:pt('hall_left',138.94,19.06),exitCompanion:pt('hall_right',142.52,19.06),
 }),
 shelves:Object.freeze([139.64,140.82,142.00]),
});
const cabinet=[138.91,142.78,21.71,22.18];
export function insideLost(p){
 return !!p&&p.x>LOST.west+.10&&p.x<LOST.east-.10&&p.z>LOST.front+.10&&p.z<LOST.back-.10&&Math.abs(p.y-.31)<.19;
}
export function lostLayout(m){
 const l=m?.layout,A=LOST.anchors,q=LOST.points;
 if(!l?.terrain||l.lostRoom||m.appearance?.metro?.chunk!=='metro_hall'||!l.chunks?.some(c=>c.id==='metro_hall'&&c.url==='models/metro-hall.glb'))return m;
 const base=new Map(l.nodes.map(p=>[p.id,p])),a=base.get(A.street);
 if(!a||Math.hypot(a.x-140.575,a.y-.31,a.z-18.075)>.025||!base.has(A.west)||!base.has(A.east))return m;
 const {west:x,east:X,front:z,back:Z,left:d,right:D,wall:t}=LOST;
 const terrain={...l.terrain,obstacles:[...(l.terrain.obstacles??[]),
  [x,x+t,z,Z],[X-t,X,z,Z],[x,X,Z-t,Z],[x,d,z,z+t],[D,X,z,z+t],cabinet,[140.29,141.35,21.34,21.71],
 ]};
 const g=createWalkSurface(terrain),newPoints=Object.values(q),nodes=[...l.nodes,...newPoints],by=new Map(nodes.map(p=>[p.id,p]));
 const edges=[[A.street,q.entry.id],[A.west,q.exitPlayer.id],[A.east,q.exitCompanion.id],
  [q.entry.id,q.exitPlayer.id],[q.entry.id,q.exitCompanion.id],[q.entry.id,q.door.id],
  [q.door.id,q.player.id],[q.door.id,q.companion.id]];
 if(by.size!==nodes.length||newPoints.some(p=>!g.allowed(p.x,p.z)||Math.abs((g.heightAt(p.x,p.z)??99)-p.y)>.025)||
    edges.some(([a,b])=>!g.clearLine(by.get(a),by.get(b))||!g.clearLine(by.get(b),by.get(a))))return m;
 return {...m,layout:{...l,terrain,nodes,edges:[...l.edges,...edges],lostRoom:true}};
}
const parked=(body,spot)=>body?.target===null&&!body.moving&&body.node===spot.id&&
 Math.hypot(body.x-spot.x,body.z-spot.z)<.24&&Math.abs(body.y-spot.y)<.16;
export const lostAt=v=>insideLost(v?.player)&&parked(v.player,LOST.points.player)?1|(insideLost(v?.companion)&&parked(v.companion,LOST.points.companion)?2:0):0;
const gap=(a,b)=>a&&b?Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z):Infinity;
export function canAskLostHelp(view){
 const c=view?.companion;
 return !!(lostAt(view)&1)&&c?.target===null&&!c.moving&&
    typeof c.node==='string'&&gap(c,LOST.points.companion)<6&&Math.abs(c.y-LOST.floor)<.20;
}
export function stillLostHelp(origin,view){
 const c=view?.companion,was=origin?.companion;
 return canAskLostHelp(view)&&c.node===was?.node&&gap(c,was)<.13&&gap(view.player,origin?.player)<.13;
}
export function readLost(raw){
 if(raw===null||raw===undefined)return 0;
 if(typeof raw!=='string'||raw.length>80)return null;
 try{
  const d=JSON.parse(raw);
  return d?.version===1&&Number.isInteger(d.returned)&&d.returned>=0&&d.returned<=3?d.returned:null;
 }catch{return null;}
}
const duration=1.26;
export function createLostRoom(){
 let count=0,inspected=false,open=false,flow=0,serial=0,stamp=null,rattle=0;
 function reset(){inspected=false;open=false;flow=0;stamp=null;rattle=0;}
 function set(v){
  if(!Number.isInteger(v)||v<0||v>3)return false;
  count=v;reset();return true;
 }
 function room(action,slot,view,ready){
  if(action==='cancel'){reset();return true;}
  const where=lostAt(view);
  if(!ready||count>=3||!where||stamp)return false;
  if(action==='inspect'){inspected=true;return true;}
  if(where!==3||!inspected)return false;
  if(action==='lever'){open=true;return true;}
  if(action!=='return'||!open||!Number.isInteger(slot)||slot<0||slot>2)return false;
  if(slot!==LOST_ORDER[count]){rattle=.36;return 'wrong';}
  stamp={id:++serial,from:count,slot};flow=0;return true;
 }
 function tick(view,ready,dt){
  const where=lostAt(view);
  if(!ready||!where){if(open||inspected||stamp)reset();return;}
  if(where!==3&&(open||stamp)){open=false;stamp=null;flow=0;rattle=0;}
  if(rattle&&Number.isFinite(dt)&&dt>0)rattle=Math.max(0,rattle-Math.min(.10,dt));
  if(stamp&&Number.isFinite(dt)&&dt>0)flow=Math.min(duration,flow+Math.min(.10,dt));
 }
 function status(){return {count,inspected,open,rattle,ratio:flow/duration,slot:stamp?.slot??null,
  receipt:stamp&&flow>=duration?{...stamp,rendered:true}:null};}
 return {set,room,tick,status};
}
export function saveLost(storage,receipt,view,ready){
 if(!ready||lostAt(view)!==3||receipt?.rendered!==true||!Number.isInteger(receipt.id)||receipt.id<1)return null;
 const n=readLost(storage.getItem(LOST_KEY));
 if(n===null||receipt.from!==n||n>=3||receipt.slot!==LOST_ORDER[n])return null;
 storage.setItem(LOST_KEY,JSON.stringify({version:1,returned:n+1}));
 return n+1;
}

export const LOAN_UMBRELLA_KEY='wander-west-loaner-umbrella-v1';
const carriedUmbrella='{"version":1,"borrowed":true}', parkedUmbrella='{"version":1,"borrowed":true,"at":"home"}';
export function readUmbrellaLocation(raw){
 return raw===null?'counter':raw===carriedUmbrella?'carried':raw===parkedUmbrella?'home':null;
}
export function readLoanUmbrella(raw){
 const where=readUmbrellaLocation(raw);
 return where===null?null:where!=='counter';
}
export function atUmbrellaHook(view){
 const p=view?.player,n=HOME.points.umbrella;
 return inHome(p)&&!p.moving&&p.target===null&&Math.hypot(p.x-n.x,p.z-n.z)<.41;
}
export function changeLoanUmbrella(storage,view,ready,action){
 if(ready!==true||readLost(storage.getItem(LOST_KEY))!==3)return null;
 const prior=readUmbrellaLocation(storage.getItem(LOAN_UMBRELLA_KEY));
 if(prior===null)return null;
 if(action==='hang'||action==='take'){
  if(!atUmbrellaHook(view))return null;
  if(action==='hang'&&prior==='carried'){storage.setItem(LOAN_UMBRELLA_KEY,parkedUmbrella);return {borrowed:true,at:'home'};}
  if(action==='take'&&prior==='home'){storage.setItem(LOAN_UMBRELLA_KEY,carriedUmbrella);return {borrowed:true};}
  return null;
 }
 if(!(lostAt(view)&1))return null;
 if(action==='borrow'&&prior==='counter'){storage.setItem(LOAN_UMBRELLA_KEY,carriedUmbrella);return {borrowed:true};}
 if(action==='return'&&prior==='carried'){storage.removeItem(LOAN_UMBRELLA_KEY);return {borrowed:false};}
 return null;
}
// A shared canopy stays within reach of the bearer and on one continuous surface.
export function sharedUmbrellaCenter(player,companion,clear){
 if(!player||!companion||!clear)return null;
 if(![player.x,player.y,player.z,companion.x,companion.y,companion.z].every(Number.isFinite))return null;
 const gap=Math.hypot(player.x-companion.x,player.z-companion.z);
 if(gap<.63||gap>1.06||Math.abs(player.y-companion.y)>.16||!clear(player,companion))return null;
 return {x:(player.x+companion.x)/2,y:Math.max(player.y,companion.y),z:(player.z+companion.z)/2};
}
export const SHARED_UMBRELLA_KEY='wander-west-shared-umbrella-v1';
export const umbrellaClearance=(x,z,center)=>!!center&&Math.hypot(x-center.x,z-center.z)<.60;
