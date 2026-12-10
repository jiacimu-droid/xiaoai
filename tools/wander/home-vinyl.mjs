import {HOME,inHome} from './home-room.mjs';
import {RECORD_KEY,RECORD_TRACKS,atRecordDeck,knownRecord,readRecord,recordBit} from './record-shop.mjs';

export const HOME_VINYL_KEY='wander-home-vinyl-v1';
const empty=Object.freeze({version:1,track:null,place:null});

function parse(raw){
 if(raw===null)return empty;
 if(typeof raw!=='string'||raw.length>104)return null;
 try{
  const v=JSON.parse(raw);
  if(v?.version===1&&v.track===null&&v.place===null)return empty;
  return v?.version===1&&knownRecord(v.track)&&(v.place==='packed'||v.place==='desk')?
   {version:1,track:v.track,place:v.place}:null;
 }catch{return null;}
}
export const readHomeVinyl=raw=>parse(raw)??empty;

export function atHomeVinyl(view){
 const p=view?.player,q=HOME.points.lamp;
 return inHome(p)&&!p.moving&&p.target===null&&Math.hypot(p.x-q.x,p.z-q.z)<.55;
}

export function homeVinylAction({storage,view,action,track,ready,active}){
 if(ready!==true||active!==true)return null;
 const prev=parse(storage.getItem(HOME_VINYL_KEY));
 if(!prev)return null;
 let next;
 if(action==='take'){
  if(!atRecordDeck(view)||!knownRecord(track)||prev.track!==null||
     !(readRecord(storage.getItem(RECORD_KEY)).heard&recordBit(track)))return null;
  next={version:1,track,place:'packed'};
 }else if(action==='return'){
  if(!atRecordDeck(view)||prev.place!=='packed'||prev.track!==track)return null;
  next=empty;
 }else{
  if(!atHomeVinyl(view)||!knownRecord(prev.track))return null;
  if(action==='place'&&prev.place==='packed')next={...prev,place:'desk'};
  else if(action==='pack'&&prev.place==='desk')next={...prev,place:'packed'};
  else return null;
 }
 storage.setItem(HOME_VINYL_KEY,JSON.stringify(next));
 return next;
}

// A scene hit is only a request, never an audio receipt.
export function homeVinylTouch(part,view,focus,record,busy){
 if(focus!=='home-vinyl'||!atHomeVinyl(view)||record?.place!=='desk'||!knownRecord(record.track))return null;
 if(part==='disc'&&!busy)return 'start';
 if(part==='arm'&&busy)return 'stop';
 return null;
}

export function canStartHomeVinyl(track,record,view,active){
 return active===true&&knownRecord(track)&&record?.track===track&&record.place==='desk'&&atHomeVinyl(view);
}

/** Sits on an unused stretch of the real study desk, between ticket and right keepsake. */
export const HOME_VINYL_DESK=Object.freeze({x:-40.415,y:.838,z:12.314,scale:.46});

export const HOME_LISTEN_KEY='wander-home-listen-v1';
export const HOME_LISTEN_PAD=HOME.points.companion;
const still=p=>!!p&&p.target===null&&!p.moving&&inHome(p);
export function homeListenReady(view){
 const p=view?.companion,s=HOME_LISTEN_PAD;
 return atHomeVinyl(view)&&still(p)&&Math.hypot(p.x-s.x,p.y-s.y,p.z-s.z)<.25;
}
export function homeListenInvitation(view){
 return atHomeVinyl(view)&&still(view.companion)&&
  Math.hypot(view.player.x-view.companion.x,view.player.z-view.companion.z)<4.5;
}
export function homeListenSame(before,now){
 return homeListenInvitation(now)&&['player','companion'].every(role=>before?.[role]&&
  Math.hypot(before[role].x-now[role].x,before[role].y-now[role].y,before[role].z-now[role].z)<.16);
}
export const homeListenOptions=track=>knownRecord(track)?[
 {id:'wait',label:'这次先不听，留在原地'},
 {id:'homeListen',label:'走到河畔小屋书桌另一侧，和玩家一起听《'+RECORD_TRACKS[track].name+'》'},
]:[];
function parseListen(raw){
 if(raw===null)return {version:1,heard:0,last:null};
 if(typeof raw!=='string'||raw.length>104)return null;
 try{
  const v=JSON.parse(raw);
  if(v?.version!==1||![1,2,3].includes(v.heard)||!knownRecord(v.last)||!(v.heard&recordBit(v.last)))return null;
  return {version:1,heard:v.heard,last:v.last};
 }catch{return null;}
}
export const readHomeListen=raw=>parseListen(raw)??{version:1,heard:0,last:null};
export function saveHomeListen(storage,view,receipt,expected){
 if(!receipt||receipt.id!==expected||!knownRecord(receipt.track)||!homeListenReady(view))return null;
 const loan=readHomeVinyl(storage.getItem(HOME_VINYL_KEY));
 if(loan.track!==receipt.track||loan.place!=='desk')return null;
 const old=parseListen(storage.getItem(HOME_LISTEN_KEY));
 if(!old)return null;
 const next={version:1,heard:old.heard|recordBit(receipt.track),last:receipt.track};
 if(next.heard!==old.heard||next.last!==old.last)storage.setItem(HOME_LISTEN_KEY,JSON.stringify(next));
 return next;
}
