import {RECORD,atRecordDeck,atRecordGuest} from './record-shop.mjs';

export const RECORD_INVITATION=Object.freeze([
 Object.freeze({id:'wait',label:'这次先不去唱片铺'}),
 Object.freeze({id:'follow',label:'只是跟玩家走，不答应试听'}),
 Object.freeze({id:'roam0',label:'去唱片铺的试听位，和玩家一起听唱片'}),
]);

const finite=p=>p&&typeof p.node==='string'&&p.node.length>0&&[p.x,p.y,p.z].every(Number.isFinite);
const still=p=>finite(p)&&!p.moving&&p.target===null;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const nearby=c=>finite(c)&&distance(c,RECORD.points.guest)<=9&&Math.abs(c.y-RECORD.floor)<.20;
export function canInviteRecord(view,meters){
 return atRecordDeck(view)&&still(view.player)&&still(view.companion)&&nearby(view.companion)&&
    Number.isFinite(meters)&&meters>=0&&meters<=13;
}
export function currentRecordInvitation(origin,view){
 return !!origin&&atRecordDeck(view)&&still(view.player)&&still(view.companion)&&
  view.player.node===origin.player.node&&view.companion.node===origin.companion.node&&
  distance(view.player,origin.player)<.12&&distance(view.companion,origin.companion)<.12;
}
export function recordInvitationProgress(turn,view,now){
 if(!atRecordDeck(view)||!finite(view.companion))return 'cancel';
 const c=view.companion;
 if(atRecordGuest(view))return 'arrived';
 const r=RECORD.points.guest;
 if(c.target===null&&c.node===r.id&&distance(c,r)<.44&&c.moving)return 'settling';
 if(c.target!==r.id)return 'cancel';
 if(distance(c,turn.last)>.07){turn.last=c;turn.progress=now;}
 return now-turn.progress>8000?'blocked':'walking';
}
