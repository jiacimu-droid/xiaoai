import {SHOP,shopScope} from './corner-shop.mjs';

export const CHECKOUT_INVITATION=Object.freeze([
 Object.freeze({id:'wait',label:'这次先不过来，留在原地'}),
 Object.freeze({id:'roam0',label:'走到暖灯便利店柜台旁，陪玩家结账'}),
]);

export function shopWorkInvitation(kind, work){
 const task=kind==='shift'?'帮玩家整理两格饭团':kind==='order'&&work?.day?'和玩家一起核对便利店订单':null;
 return task?[
  CHECKOUT_INVITATION[0],
  {id:'roam0',label:'走到暖灯便利店冷柜旁，'+task},
 ]:null;
}

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const finite=p=>p&&typeof p.node==='string'&&p.node.length>0&&[p.x,p.y,p.z].every(Number.isFinite);
const parked=p=>finite(p)&&!p.moving&&p.target===null;
const unchanged=(a,b)=>finite(a)&&parked(b)&&a.node===b.node&&distance(a,b)<.12;
export function checkoutCanAsk(view){
 return !!view&&parked(view.player)&&parked(view.companion)&&shopScope(view).till&&!shopScope(view).partner&&
  Math.abs(view.companion.y-SHOP.floor)<.23&&distance(view.companion,SHOP.points.guest)<=9;
}
export const checkoutReachable=meters=>Number.isFinite(meters)&&meters>=0&&meters<=14;

export function checkoutChoice(origin,view,reply,meters){
 if(!checkoutCanAsk(view)||!unchanged(origin?.player,view.player)||
    !unchanged(origin?.companion,view.companion)||!checkoutReachable(meters))return 'stale';
 if(reply?.actionId==='wait')return 'declined';
 return reply?.actionId==='roam0'?'accept':'unknown';
}

export function checkoutProgress(turn,view,now){
 if(!view||!parked(view.player)||!shopScope(view).till||!finite(view.companion))return 'left';
 const c=view.companion,p=SHOP.points.guest;
 if(shopScope(view).partner)return 'arrived';
 if(c.target===null&&c.node===p.id&&c.moving&&distance(c,p)<.46)return 'settling';
 if(c.target!==p.id)return 'left';
 if(distance(c,turn.last)>.07){turn.last=c;turn.progress=now;}
 return now-turn.progress>=8000?'blocked':'walking';
}
