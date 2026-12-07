import {createWalkSurface} from './world-core.mjs';

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const within=(p,c)=>p.x>=c.minX&&p.x<=c.maxX&&p.z>=c.minZ&&p.z<=c.maxZ;
const finite=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
export const HOLD_ALTERNATIVES=Object.freeze([
 Object.freeze({id:'holdhands',label:'愿意和玩家并肩牵手'}),
 Object.freeze({id:'wait',label:'暂时不牵手'}),
]);
export const WALK_ALTERNATIVES=Object.freeze([
 Object.freeze({id:'walkhands',label:'愿意牵着手并肩慢走一段'}),
 Object.freeze({id:'wait',label:'暂时不牵手散步'}),
]);
export function handholdStation(m,kind='hold'){
 const l=m?.layout,d=m?.appearance?.[kind==='walk'?'handwalk':'handhold'];
 if(!l?.terrain||!d||d.chunk!=='next_street_details'||!Number.isFinite(d.yaw)||Math.abs(d.yaw)>Math.PI)return null;
 const c=l.chunks?.find(c=>c.id===d.chunk&&c.url==='models/nextstreet_original_props.glb');
 const player=l.nodes?.find(n=>n.id===d.player),companion=l.nodes?.find(n=>n.id===d.companion);
 if(!c||!finite(player)||!finite(companion)||!within(player,c)||!within(companion,c)||
    gap(player,companion)<.84||gap(player,companion)>.93||Math.abs(player.y-companion.y)>.05)return null;
 const dx=companion.x-player.x,dz=companion.z-player.z;
 if(Math.abs((Math.sin(d.yaw)*dx+Math.cos(d.yaw)*dz)/gap(player,companion))>.14)return null;
 const {allowed,clearLine}=createWalkSurface(l.terrain);
 if(!allowed(player.x,player.z)||!allowed(companion.x,companion.z)||!clearLine(player,companion))return null;
 const station={chunk:d.chunk,player,companion,yaw:d.yaw};
 if(kind!=='walk')return station;
 const endP=l.nodes?.find(n=>n.id===d.endPlayer),endC=l.nodes?.find(n=>n.id===d.endCompanion);
 if(!finite(endP)||!finite(endC)||!within(endP,c)||!within(endC,c)||gap(player,endP)<1||
    gap(player,endP)>8||gap(companion,endC)>8||
    !clearLine(player,endP)||!clearLine(companion,endC)||
    Math.abs(Math.sin((Math.atan2(endP.x-player.x,endP.z-player.z)-d.yaw)*.5))>.045)return null;
 return {...station,tracks:{player:{start:player,end:endP},companion:{start:companion,end:endC}}};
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
  issue(mode,role,intent="hold"){
   if(pending||!['local','role'].includes(mode)||(mode==='role'&&!role)||!['hold','walk'].includes(intent))return null;
   pending={token:++serial,mode,role,intent};
   return pending.token;
  },
  settle(token,{mode,role,action,ready,intent="hold"}){
   if(!pending||pending.token!==token||pending.mode!==mode||pending.role!==role||pending.intent!==intent)return 'stale';
   pending=null;
   if(!ready)return 'stale';
   return action===(intent==='walk'?'walkhands':'holdhands')?'accept':action==='wait'?'decline':'invalid';
  },
  cancel(){pending=null;},
  pending(){return pending?.mode??null;},
 };
}

// A held direction after consent is intent, not a reason to break the pose.
// If that attempt ends before the hands meet, require a neutral stick
// before the same input can become ordinary solo movement.
export function createHandLeadInput(){
 let pending=false,needsNeutral=false;
 const forming=status=>status?.playerLeadsHands&&['positioning','aligning'].includes(status.handStatus);
 return {
  needsReplay(status){return pending&&!forming(status);},
  mode(status,player,active){
   if(!active||!player)pending=needsNeutral=false;
   if(!player)return 'normal';
   if(needsNeutral)return 'wait';
   if(forming(status)){pending=active;return 'wait';}
   if(status?.playerLeadsHands&&status.handStatus==='walking'){pending=false;return 'lead';}
   if(pending){pending=false;needsNeutral=true;return 'wait';}
   return 'normal';
  },
 };
}
