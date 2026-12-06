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
// A nearby coordinate is not a view through the door or a loaded room.
export function teaLocalConversationAllowed(plan,view,status){
 if(!plan)return true;
 const player=insideTeaRoom(plan.interior,view?.player);
 const companion=insideTeaRoom(plan.interior,view?.companion);
 return player===companion&&(!companion||status?.loaded?.includes(plan.chunk)===true);
}

export function teaConversationFacts(plan,view,status){
 if(!plan||!insideTeaRoom(plan.interior,view?.companion)||!teaLocalConversationAllowed(plan,view,status))return '';
 const facts=['你在西边茶间室内，玩家也在这间房。'];
 if(status.teaSeat?.site==='tea'&&status.teaSeat.kind==='seated')
  facts.push('你们已分别坐在茶桌两侧。');
 else if(status.teaSeatOK)facts.push('茶桌两侧各有一张坐垫。');
 if(status.teaFrameReady)facts.push(status.teaPhotoVisible?'墙上的相框里摆着合影。':'墙上有相框，目前没摆入合影。');
 if(status.teaCupBusy)facts.push('端杯或放杯的动作还在进行，不能说已经一起喝完。');
 else if(status.teaCupReady)facts.push('茶杯在茶桌上。');
 return facts.join('');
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
