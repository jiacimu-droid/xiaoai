import {parsePhoto,photoRecord} from './street-photo.mjs';
export const TEA_ROOM_KEY='wander-tea-room-frame-v1';
export function teaRoomPlan(manifest){
 const a=manifest?.appearance?.teaRoom,l=manifest?.layout;
 if(!a||!l?.terrain?.westSurvey||!Array.isArray(l.nodes)||!Array.isArray(l.chunks)||
   typeof a.chunk!=='string'||typeof a.frame!=='string'||!/^[A-Za-z0-9_-]{1,48}$/.test(a.frame)||
   !Array.isArray(a.interior)||a.interior.length!==4||!a.interior.every(Number.isFinite)||
   a.interior[0]>=a.interior[1]||a.interior[2]>=a.interior[3]||
   !l.chunks.some(c=>c.id===a.chunk))return null;
 const nodes=new Map(l.nodes.map(n=>[n.id,n]));
 const [street,player,partner,exit,partnerExit]=['street','player','partner','exit','partnerExit'].map(k=>nodes.get(a[k]));
 if(!street||!player||!partner||!exit||!partnerExit||new Set([street,player,partner,exit,partnerExit]).size!==5||
    !insideTeaRoom(a.interior,player)||!insideTeaRoom(a.interior,partner)||
    insideTeaRoom(a.interior,exit)||insideTeaRoom(a.interior,partnerExit)||
    Math.hypot(player.x-partner.x,player.z-partner.z)<1.5||
    Math.hypot(exit.x-partnerExit.x,exit.z-partnerExit.z)<1.5)return null;
 return {chunk:a.chunk,frame:a.frame,interior:a.interior,street,player,partner,exit,partnerExit};
}
export function insideTeaRoom([minX,maxX,minZ,maxZ],p){
 return !!p&&p.x>=minX&&p.x<=maxX&&p.z>=minZ&&p.z<=maxZ;
}
const at=(body,n)=>body&&body.target===null&&!body.moving&&Math.hypot(body.x-n.x,body.z-n.z)<.42;
export function teaRoomState(plan,view,{chapter,loaded=[],album}={}){
 if(!plan||chapter!==4||!view?.player)return null;
 const player=!!at(view.player,plan.player),partner=!!at(view.companion,plan.partner);
 const indoors=insideTeaRoom(plan.interior,view.player);
 const near=indoors||Math.hypot(view.player.x-plan.street.x,view.player.z-plan.street.z)<9;
 return {player,partner,indoors,near,ready:loaded.includes(plan.chunk),canFrame:player&&partner&&loaded.includes(plan.chunk)&&!!album};
}
export function installTeaPhoto({storage,plan,view,chapter,loaded,album,frameReady}){
 const state=teaRoomState(plan,view,{chapter,loaded,album});
 const record=typeof album?.jpeg==='string'?photoRecord('data:image/jpeg;base64,'+album.jpeg):null;
 if(!frameReady||!state?.canFrame||!record)return null;
 // Freeze the JPEG version on the physical frame instead of depending on a
 // mutable album reference. A failed save must not change the displayed art.
 storage.setItem(TEA_ROOM_KEY,JSON.stringify(record));
 return record;
}
export const parseTeaPhoto=parsePhoto;
