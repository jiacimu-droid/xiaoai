// The app role can choose, but only the current game can prove a route or arrival.
import {teaRoomState} from './tea-room.mjs';
export function teaPlayerReady(plan,view,{chapter,loaded,visible}={}){
 const state=teaRoomState(plan,view,{chapter,loaded});
 return !!(visible&&state?.indoors&&state.player&&state.ready);
}
export function teaInvitation(plan,view,context){
 if(!teaPlayerReady(plan,view,context)||!view?.companion)return null;
 const c=view.companion, point=plan.partner;
 if(c.target!==null||c.moving||Math.hypot(c.x-point.x,c.z-point.z)<.42)return null;
 return {node:point.id,origin:{x:view.player.x,z:view.player.z}};
}
export function teaChoices(offer){
 return !offer?[]:[{id:'wait',label:'先留在现在的位置'},
  {id:'teavisit',label:'走进茶间，到茶桌另一侧',node:offer.node}];
}
export function teaReplyMatches(old,plan,view,context){
 const fresh=teaInvitation(plan,view,context);
 return !!fresh&&old?.node===fresh.node&&
  Math.hypot(old.origin.x-fresh.origin.x,old.origin.z-fresh.origin.z)<.39;
}
export function enactTeaChoice(runtime,offer,result){
 if(!offer)return null;
 const selected=teaChoices(offer).find(o=>o.id===result?.actionId);
 if(!selected)return null;
 const action=selected.node?{type:'move',node:selected.node}:{type:'wait'};
 return runtime.command('companion',action)?selected:null;
}
export function confirmTeaArrival(plan,view,context,event){
 const c=view?.companion,p=plan?.partner;
 // A real last tick may still carry moving=true despite reaching the node.
 return teaPlayerReady(plan,view,context)&&event?.type==='arrived'&&event.role==='companion'&&
  event.node===p.id&&c?.node===p.id&&c.target===null&&
  Math.hypot(c.x-p.x,c.z-p.z)<.28&&Math.abs(c.y-p.y)<.30;
}
