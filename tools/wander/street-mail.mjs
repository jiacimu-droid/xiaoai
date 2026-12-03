import {createWalkSurface} from './world-core.mjs';
import {parsePhoto} from './street-photo.mjs';

export const MAIL_KEY='wander-street-mail-v1';
export const MAIL_NOTE_LIMIT=96;
const ID='courtyard_mail';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const plain=raw=>typeof raw==='string'
 ? Array.from(raw.replace(/[\u0000-\u001F\u007F]/g,' ').trim()).slice(0,MAIL_NOTE_LIMIT).join(''):'';
export function mailPlan(manifest){
 const l=manifest?.layout,data=manifest?.appearance?.mailbox;
 if(data?.id!==ID||![data.x,data.z].every(Number.isFinite)||!l?.terrain)return null;
 const chunk=l.chunks?.find(c=>c.id===ID&&c.url==='models/courtyard-mail.glb');
 if(!chunk||data.x<chunk.minX||data.x>chunk.maxX||data.z<chunk.minZ||data.z>chunk.maxZ)return null;
 const player=l.nodes?.find(n=>n.id===data.playerNode),partner=l.nodes?.find(n=>n.id===data.partnerNode);
 if(!player||!partner||gap(player,partner)<1.5||gap(player,partner)>3.4||
   gap(player,data)>2.4||gap(partner,data)>4)return null;
 const {allowed}=createWalkSurface(l.terrain);
 if(allowed(data.x,data.z)||!allowed(player.x,player.z)||!allowed(partner.x,partner.z))return null;
 return {id:ID,player,partner,x:data.x,z:data.z};
}
export function mailState(plan,view,{chapter,album,record,loaded=[]}){
 if(!plan||chapter!==4||!view?.player||!view.companion||(!album&&!record))return null;
 const at=(body,p)=>!body.moving&&body.target===null&&gap(body,p)<.5;
 const player=at(view.player,plan.player),partner=at(view.companion,plan.partner);
 const nearby=gap(view.player,plan.player)<2.4;
 const ready=loaded.includes(ID)&&loaded.includes('new_street_facades');
 return {player,partner,nearby,ready,filed:!!record,canFile:!record&&!!album&&player&&partner&&ready};
}
export function parseMail(raw){
 if(typeof raw!=='string'||raw.length>301000)return null;
 try{
  const m=JSON.parse(raw);
  if(m?.version!==1||m.location!==ID||typeof m.note!=='string'||plain(m.note)!==m.note)return null;
  const photo=parsePhoto(JSON.stringify({version:1,jpeg:m.jpeg}));
  return photo?{version:1,location:ID,note:m.note,jpeg:photo.jpeg}:null;
 }catch{return null;}
}
export function fileMail({storage,plan,view,chapter,album,loaded,note}){
 const existing=parseMail(storage.getItem(MAIL_KEY));
 if(existing)return {status:'recorded',record:existing};
 if(!mailState(plan,view,{chapter,album,loaded})?.canFile)return {status:'blocked'};
 const photo=parsePhoto(JSON.stringify(album));
 if(!photo)return {status:'blocked'};
 const record={version:1,location:ID,note:plain(note),jpeg:photo.jpeg};
 // One atomic local write: a later retake cannot replace the enclosed photo.
 storage.setItem(MAIL_KEY,JSON.stringify(record));
 return {status:'filed',record};
}
