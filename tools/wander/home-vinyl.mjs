import {HOME,inHome} from './home-room.mjs';
import {RECORD_KEY,atRecordDeck,knownRecord,readRecord,recordBit} from './record-shop.mjs';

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

export function canStartHomeVinyl(track,record,view,active){
 return active===true&&knownRecord(track)&&record?.track===track&&record.place==='desk'&&atHomeVinyl(view);
}

/** Sits on an unused stretch of the real study desk, between ticket and right keepsake. */
export const HOME_VINYL_DESK=Object.freeze({x:-40.415,y:.838,z:12.314,scale:.46});
