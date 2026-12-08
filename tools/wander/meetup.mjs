import {teaRoomPlan} from './tea-room.mjs';

const cap=55;
const finite=n=>Number.isFinite(n);
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const valid=n=>n&&[n.x,n.y,n.z].every(finite);
const idle=p=>valid(p)&&!p.moving&&p.target===null;
const places=Object.freeze([
 ['river','河畔步道','river_west_2','river_path_2',['tea_outside','tea_room']],
 ['street','老街的暖灯下','errand_companion_return',null,['center']],
 ['newstreet','长街灯下','newstreet_20','newstreet_20_side',['new_street_surface','new_street_facades']],
 ['metro','地铁西口外','metro_exit_you','metro_exit_partner',['metro_apron']],
 ['teahouse','西边茶间',null,null,[]],
 ['entry','旧鸟居前','n12','s12',['east'],true],
]);
export function meetupKey(role){return typeof role==='string'&&role.length>0&&role.length<=128?'wander-places-together-v1:'+encodeURIComponent(role):null;}
export const meetupNames=Object.freeze(Object.fromEntries(places.map(([id,name])=>[id,name])));

export function meetupPlaces(config){
 const nodes=new Map(config.layout.nodes.map(p=>[p.id,p]));
 const chunks=new Set(config.layout.chunks.map(c=>c.id));
 return places.flatMap(([id,name,p,c,required,inviteOnly])=>{
  let player,companion;
  if(id==='teahouse'){
   const plan=teaRoomPlan(config);
   if(!plan)return [];
   player=plan.player;companion=plan.partner;required=[plan.chunk];
  }else{
   player=nodes.get(p);companion=nodes.get(c??config.streetErrand?.playerReturn?.id);
  }
  return valid(player)&&valid(companion)&&player.id!==companion.id&&gap(player,companion)>=1.5&&
    gap(player,companion)<=4&&Math.abs(player.y-companion.y)<.25&&required.every(x=>chunks.has(x))?
   [{id,name,player,companion,required,...(inviteOnly?{inviteOnly:true}:{})}]:[];
 });
}
export function meetupRoute(site,routeMeters,view){
 if(!site||site.inviteOnly)return null;
 const waitingHere=atMeetup(view?.companion,site.companion);
 // When both are already on the two marks, there is no new visit to plan.
 if(waitingHere&&atMeetup(view?.player,site.player))return null;
 const meters=waitingHere?0:routeMeters('companion',site.companion.id);
 const playerMeters=routeMeters('player',site.player.id);
 return finite(meters)&&(waitingHere||meters>=1)&&meters<=cap&&
  finite(playerMeters)&&playerMeters>=0&&playerMeters<=cap?{...site,waitingHere,meters,playerMeters}:null;
}
export function meetupOptions(places,routeMeters,view){
 const choices=places.map(site=>meetupRoute(site,routeMeters,view)).filter(Boolean)
  .sort((a,b)=>a.meters-b.meters).slice(0,3);
 return [{id:'wait',label:'留在原地歇一会儿'},{id:'follow',label:'跟上玩家，一起走'},
  ...choices.map((site,i)=>({id:'roam'+i,site,label:site.waitingHere?
   '在'+site.name+'等玩家（玩家走约'+Math.ceil(site.playerMeters)+'米）':
   '走到'+site.name+'（约'+Math.ceil(site.meters)+'米）'}))];
}
export function sameMeetupOrigin(origin,view){
 return ['player','companion'].every(r=>idle(origin[r])&&idle(view[r])&&gap(origin[r],view[r])<.6&&Math.abs(origin[r].y-view[r].y)<.15);
}
function atSite(p,node){
 return valid(p)&&valid(node)&&gap(p,node)<.56&&Math.abs(p.y-node.y)<.16;
}
export function atMeetup(p,node){
 return idle(p)&&atSite(p,node);
}
// The world clears the final route node on the arrival frame; the walking
// flag stays set through that frame. Wait for a real settled body, not a
// false cancellation between the command disappearing and the next tick.
export function meetupTransit(p,node){
 return p?.target===node.id||p?.target===null&&p.moving&&atSite(p,node);
}
export function meetupComplete(site,view,loaded){
 return atMeetup(view.player,site.player)&&atMeetup(view.companion,site.companion)&&gap(view.player,view.companion)>=.85&&
  site.required.some(id=>loaded?.includes(id));
}
export function readMeetups(raw){
 if(typeof raw!=='string'||raw.length>180)return [];
 try{const v=JSON.parse(raw);if(v?.version===1&&Array.isArray(v.places)&&v.places.length<=places.length&&
  v.places.every(id=>typeof id==='string'&&Object.hasOwn(meetupNames,id)))return [...new Set(v.places)];}catch{}
 return [];
}
export function saveMeetup(storage,site,view,loaded,role){
 const key=meetupKey(role);if(!key)return null;
 if(!Object.hasOwn(meetupNames,site.id)||!meetupComplete(site,view,loaded))return null;
 const old=readMeetups(storage.getItem(key));
 if(old.includes(site.id))return old;
 const places=[...old,site.id];
 storage.setItem(key,JSON.stringify({version:1,places}));
 return places;
}
