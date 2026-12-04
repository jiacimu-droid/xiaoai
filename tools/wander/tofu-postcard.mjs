import {photoRecord,parsePhoto} from './street-photo.mjs';
export const TOFU_POSTCARD_KEY='wander-tofu-postcard-v1';
export function tofuPlan(config){
 const a=config?.appearance?.tofu,l=config?.layout,chunk=l?.chunks?.find(c=>c.id==='tofu'&&c.url==='models/tofu-game-space.glb');
 if(a?.chunk!=='tofu'||a.display!=='TofuSignOriginal'||!chunk||!l.terrain?.tofuSurvey)return null;
 const player=l.nodes.find(n=>n.id===a.playerNode),companion=l.nodes.find(n=>n.id===a.companionNode);
 if(!player||!companion||!['tofu_player9','tofu_companion12'].every(k=>l.nodes.some(n=>n.id===k))||
   player.id!=='tofu_player9'||companion.id!=='tofu_companion12'||
   Math.hypot(player.x-103.325,player.z-53.575,companion.x-100.575,companion.z-53.575)>.05)return null;
 return {player,companion,chunk:'tofu',display:a.display};
}
export function tofuWindow(p,already=false){
 return p?.x>=84&&p.x<=(already?129.8:127.8)&&p.z>=(already?48.5:50)&&p.z<=(already?69:67.5);
}
export function tofuVisible(chunks,restricted){
 return restricted?chunks.filter(c=>c.id==='tofu'||c.id==='south_street'):chunks;
}
export function tofuState(plan,view,{chapter,unlocked,loaded=[],sign=false}){
 if(chapter!==4||!unlocked||!plan)return null;
 const near=(p,n)=>p?.node===n.id&&!p.moving&&p.target===null&&Math.abs(p.y-n.y)<.16&&Math.hypot(p.x-n.x,p.z-n.z)<=.44;
 const player=near(view?.player,plan.player),companion=near(view?.companion,plan.companion);
 const ready=sign&&loaded.includes(plan.chunk);
 return {player,companion,ready,canPrint:player&&companion&&ready};
}
export const TOFU_FRAME=Object.freeze({eye:Object.freeze({x:101.94,y:2.72,z:46.9}),aim:Object.freeze({x:101.94,y:1.89,z:54.4})});
export function readTofuCard(raw){return parsePhoto(raw);}
export function makeTofuCard(url){return photoRecord(url);}
