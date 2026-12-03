import {createWalkSurface} from './world-core.mjs';

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const within=(p,c)=>p.x>=c.minX&&p.x<=c.maxX&&p.z>=c.minZ&&p.z<=c.maxZ;
const finite=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
export const HOLD_ALTERNATIVES=Object.freeze([
 Object.freeze({id:'holdhands',label:'愿意和玩家并肩牵手'}),
 Object.freeze({id:'wait',label:'暂时不牵手'}),
]);
export function handholdStation(m){
 const l=m?.layout,d=m?.appearance?.handhold;
 if(!l?.terrain||!d||d.chunk!=='next_street_details'||!Number.isFinite(d.yaw)||Math.abs(d.yaw)>Math.PI)return null;
 const c=l.chunks?.find(c=>c.id===d.chunk&&c.url==='models/nextstreet_original_props.glb');
 const player=l.nodes?.find(n=>n.id===d.player),companion=l.nodes?.find(n=>n.id===d.companion);
 if(!c||!finite(player)||!finite(companion)||!within(player,c)||!within(companion,c)||
    gap(player,companion)<.84||gap(player,companion)>.93||Math.abs(player.y-companion.y)>.05)return null;
 const dx=companion.x-player.x,dz=companion.z-player.z;
 if(Math.abs((Math.sin(d.yaw)*dx+Math.cos(d.yaw)*dz)/gap(player,companion))>.14)return null;
 const {allowed,clearLine}=createWalkSurface(l.terrain);
 if(!allowed(player.x,player.z)||!allowed(companion.x,companion.z)||!clearLine(player,companion))return null;
 return {chunk:d.chunk,player,companion,yaw:d.yaw};
}
export function handholdState(station,view,chapter,loaded=[],rigsReady=false){
 if(!station||!finite(view?.player)||!finite(view?.companion)||chapter!==4)return null;
 const nearby=gap(view.player,station.player)<4.8;
 const at=(body,p)=>body.node===p.id&&body.target===null&&!body.moving&&gap(body,p)<.12;
 const player=at(view.player,station.player),companion=at(view.companion,station.companion);
 return {nearby,player,companion,ready:player&&companion&&rigsReady&&loaded.includes(station.chunk)};
}
// A late model response cannot undo a manual cancellation, a role swap or motion.
export function createHandholdInvitation(){
 let pending=null,serial=0;
 return {
  issue(mode,role){
   if(pending||!['local','role'].includes(mode)||(mode==='role'&&!role))return null;
   pending={token:++serial,mode,role};
   return pending.token;
  },
  settle(token,{mode,role,action,ready}){
   if(!pending||pending.token!==token||pending.mode!==mode||pending.role!==role)return 'stale';
   pending=null;
   if(!ready)return 'stale';
   return action==='holdhands'?'accept':action==='wait'?'decline':'invalid';
  },
  cancel(){pending=null;},
  pending(){return pending?.mode??null;},
 };
}
