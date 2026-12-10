import {HOME,inHome} from './home-room.mjs';
import {HOME_LOUNGE,inHomeLounge} from './home-bedroom.mjs';
import {RECORD_KEY,RECORD_TRACKS,atRecordDeck,knownRecord,readRecord,recordBit} from './record-shop.mjs';

export const HOME_VINYL_KEY='wander-home-vinyl-v1';
const empty=Object.freeze({version:1,track:null,place:null});

const roomMark=room=>room==='study'?1:room==='lounge'?2:0;
const returnedMark=(track,mask)=>mask<<(track==='train'?2:0);
const bounded=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
function parse(raw){
 if(raw===null)return empty;
 if(typeof raw!=='string'||raw.length>256)return null;
 try{
  const v=JSON.parse(raw);
  if(v?.version!==1)return null;
  const {serial=0,homeHeard=0,returned=0}=v;
  if(!bounded(serial,Number.MAX_SAFE_INTEGER)||!bounded(homeHeard,3)||!bounded(returned,15))return null;
  const account={...(serial?{serial}:{}),...(returned?{returned}:{})};
  if(v.track===null&&v.place===null&&!homeHeard)return {...empty,...account};
  return knownRecord(v.track)&&(v.place==='packed'||v.place==='desk')?
   {version:1,track:v.track,place:v.place,...account,...(homeHeard?{homeHeard}:{}),
    ...(v.place==='desk'&&v.room==='lounge'?{room:'lounge'}:{})}:null;
 }catch{return null;}
}
export const readHomeVinyl=raw=>parse(raw)??empty;
export const vinylHomeHeard=(loan,room)=>!!((loan?.homeHeard??0)&roomMark(room));
export const vinylRoomsReturned=(loan,track)=>knownRecord(track)?['study','lounge'].filter(room=>
 !!((loan?.returned??0)&returnedMark(track,roomMark(room)))):[];

export function atHomeVinyl(view,room='study'){
 const p=view?.player,lounge=room==='lounge',q=lounge?HOME_LOUNGE.points.player:HOME.points.lamp;
 return (lounge?inHomeLounge(p):inHome(p))&&!p.moving&&p.target===null&&
  Math.hypot(p.x-q.x,p.z-q.z)<(lounge?.75:.55);
}
export const homeVinylRoom=record=>record?.room==='lounge'?'lounge':'study';

export function homeVinylAction({storage,view,action,track,ready,active,room='study',loungeReady=false}){
 if(ready!==true||active!==true)return null;
 const prev=parse(storage.getItem(HOME_VINYL_KEY));
 if(!prev)return null;
 let next;
 if(action==='take'){
  if(!atRecordDeck(view)||!knownRecord(track)||prev.track!==null||
     (prev.serial??0)===Number.MAX_SAFE_INTEGER||
     !(readRecord(storage.getItem(RECORD_KEY)).heard&recordBit(track)))return null;
  next={...prev,track,place:'packed',serial:(prev.serial??0)+1};
 }else if(action==='return'){
  if(!atRecordDeck(view)||prev.place!=='packed'||prev.track!==track)return null;
  const returned=(prev.returned??0)|returnedMark(track,prev.homeHeard??0);
  // Return and album proof are one write. A full disk cannot leave the
  // loan checked out while showing a receipt for its return.
  next={...empty,...(prev.serial?{serial:prev.serial}:{}),...(returned?{returned}:{})};
 }else{
  if(!['study','lounge'].includes(room)||room==='lounge'&&!loungeReady||!atHomeVinyl(view,room)||!knownRecord(prev.track))return null;
  if(action==='place'&&prev.place==='packed')next={...prev,place:'desk',...(room==='lounge'?{room}:{})};
  else if(action==='pack'&&prev.place==='desk'&&homeVinylRoom(prev)===room){
   const {room:_,...packed}=prev;next={...packed,place:'packed'};
  }else return null;
 }
 storage.setItem(HOME_VINYL_KEY,JSON.stringify(next));return next;
}

// Runtime emits this receipt only after WebAudio finishes while the real deck
// is visible in the active room. Tie it to the exact checkout, not just a title.
export function markVinylHomePlay(storage,receipt){
 const mark=roomMark(receipt?.room);
 if(!mark||!knownRecord(receipt.track)||!bounded(receipt.serial,Number.MAX_SAFE_INTEGER))return null;
 const prev=parse(storage.getItem(HOME_VINYL_KEY));
 if(!prev||prev.place!=='desk'||prev.track!==receipt.track||homeVinylRoom(prev)!==receipt.room||
    (prev.serial??0)!==receipt.serial||vinylHomeHeard(prev,receipt.room))return null;
 const next={...prev,homeHeard:(prev.homeHeard??0)|mark};
 storage.setItem(HOME_VINYL_KEY,JSON.stringify(next));return next;
}

// A scene hit is only a request, never an audio receipt.
export function homeVinylTouch(part,view,focus,record,busy){
 if(focus!=='home-vinyl'||!atHomeVinyl(view,homeVinylRoom(record))||record?.place!=='desk'||!knownRecord(record.track))return null;
 if(part==='disc'&&!busy)return 'start';
 if(part==='arm'&&busy)return 'stop';
 return null;
}

export function canStartHomeVinyl(track,record,view,active){
 return active===true&&knownRecord(track)&&record?.track===track&&record.place==='desk'&&atHomeVinyl(view,homeVinylRoom(record));
}

/** Sits on an unused stretch of the real study desk, between ticket and right keepsake. */
export const HOME_VINYL_DESK=Object.freeze({x:-40.415,y:.838,z:12.314,scale:.46});

// On the existing tea table's southwest edge, clear of its book, cups and display.
export const HOME_VINYL_LOUNGE=Object.freeze({x:-36.55,y:.58,z:15.329,scale:.34});
export const HOME_LISTEN_KEY='wander-home-listen-v1';
export const HOME_LISTEN_PAD=HOME.points.companion;
export const homeListenPad=room=>room==='lounge'?HOME_LOUNGE.points.companion:HOME_LISTEN_PAD;
const still=(p,room)=>!!p&&p.target===null&&!p.moving&&(room==='lounge'?inHomeLounge(p):inHome(p));
export function homeListenReady(view,room='study'){
 const p=view?.companion,s=homeListenPad(room);
 return atHomeVinyl(view,room)&&still(p,room)&&Math.hypot(p.x-s.x,p.y-s.y,p.z-s.z)<.25;
}
export function homeListenInvitation(view,room='study'){
 return atHomeVinyl(view,room)&&still(view.companion,room)&&
  Math.hypot(view.player.x-view.companion.x,view.player.z-view.companion.z)<4.5;
}
export function homeListenSame(before,now,room='study'){
 return homeListenInvitation(now,room)&&['player','companion'].every(role=>before?.[role]&&before[role].node===now[role].node&&
  Math.hypot(before[role].x-now[role].x,before[role].y-now[role].y,before[role].z-now[role].z)<.16);
}
export const homeListenActionId=room=>room==='lounge'?'roam0':'homeListen';
export const homeListenOptions=(track,room='study')=>knownRecord(track)?[
 {id:'wait',label:'这次先不听，留在原地'},
 {id:homeListenActionId(room),label:(room==='lounge'?'走到河畔小屋客厅茶几另一侧，和玩家一起听《':'走到河畔小屋书桌另一侧，和玩家一起听《')+RECORD_TRACKS[track].name+'》'},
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
 if(!receipt||receipt.id!==expected||!knownRecord(receipt.track)||
    (receipt.room!==undefined&&receipt.room!=='lounge'))return null;
 const room=receipt.room??'study';
 if(!homeListenReady(view,room))return null;
 const loan=readHomeVinyl(storage.getItem(HOME_VINYL_KEY));
 if(loan.track!==receipt.track||loan.place!=='desk'||homeVinylRoom(loan)!==room)return null;
 const old=parseListen(storage.getItem(HOME_LISTEN_KEY));
 if(!old)return null;
 const next={version:1,heard:old.heard|recordBit(receipt.track),last:receipt.track};
 if(next.heard!==old.heard||next.last!==old.last)storage.setItem(HOME_LISTEN_KEY,JSON.stringify(next));
 return next;
}
