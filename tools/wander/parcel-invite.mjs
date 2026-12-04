import {relayState} from './parcel-relay.mjs';

export const RELAY_CHOICES=Object.freeze([
 Object.freeze({id:'wait',label:'这次先不接蓝布包'}),
 Object.freeze({id:'street',label:'接路口木架上的蓝布包，走去贩卖机旁放下'}),
]);
const roles=['player','companion'];
const valid=(p,t)=>p?.node===t?.id&&Number.isFinite(p?.y)&&Math.abs(p.y-t.y)<.20;
export function parcelOpportunity(plan,record,view,{chapter,loaded}){
 if(record.step!==2||!relayState(plan,record,view,{chapter,loaded})?.can)return false;
 return roles.every(k=>valid(view[k],plan.stages[2][k]));
}
export function parcelDecision(ticket,choice,{role,record,ready,foreground}){
 if(!ticket||!foreground||!ready||ticket.role!==role||ticket.count!==record.count||record.step!==2)return 'stale';
 if(choice?.actionId==='wait')return 'declined';
 return choice?.actionId==='street'?'take':'failed';
}
export function parcelTrip(plan,record,view,{role,ticket,chapter,loaded,foreground}){
 if(!foreground||chapter!==4||record.step!==3||ticket?.role!==role||ticket.count!==record.count)return 'cancel';
 const location=plan.stages[3].companion,c=view?.companion;
 if(c?.target===location.id)return 'travel';
 if(!c||c.target!==null||!valid(c,location)||Math.hypot(c.x-location.x,c.z-location.z)>.55)return 'cancel';
 if(c.moving)return 'travel';
 return valid(view.player,plan.stages[3].player)&&relayState(plan,record,view,{chapter,loaded})?.can?'deliver':'wait-player';
}
