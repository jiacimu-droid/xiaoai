import {photoRecord,parsePhoto} from './street-photo.mjs';
import {SCOUT_NOTE_KEY,readScoutNote} from './resident-stories.mjs';

export const SCOUT_FRAME_KEY='wander-tailor-scout-frame-v1';
export const SCOUT_FRAME_KIND='tailor-scout-photo';

export function scoutComposition(person,player,note){
 if(person?.id!=='xiaohua'||person.url!=='models/resident-xiaohua.glb'||
    person.atLookout!==true||person.moving||!readScoutNote(note)||
    !player||player.moving||player.target!==null)return null;
 const {x,y,z}=person.p??{};
 if(x!==7||z!==0||!Number.isFinite(y)||!Number.isFinite(player.x)||!Number.isFinite(player.z)||
    !Number.isFinite(player.y)||Math.abs(y-player.y)>.23)return null;
 const dx=player.x-x,dz=player.z-z,near=Math.hypot(dx,dz);
 if(near<.65||near>1.86||dz<.48)return null;
 const cuff=note==='seam',range=cuff?.94:1.30,height=cuff?.89:.78;
 // Aim below the head even for the wider crop. The second angle is a
 // still reference for the hem, not a claim that a moving clip was filmed.
 return {stillLife:true,eye:{x:x+dx/near*range,y:y+height,z:z+dz/near*range},
  aim:{x,y:y+height,z},lookout:'xiaohua'};
}

export function readScoutFrame(storage){
 try{
  const note=storage.getItem(SCOUT_NOTE_KEY),raw=storage.getItem(SCOUT_FRAME_KEY);
  if(!readScoutNote(note)||typeof raw!=='string'||raw.length>310000)return null;
  const stored=JSON.parse(raw);
  if(stored?.note!==note)return null;
  const record=parsePhoto(JSON.stringify(stored.record));
  return record?{kind:SCOUT_FRAME_KIND,note,record,available:()=>{
   try{return storage.getItem(SCOUT_NOTE_KEY)===note&&storage.getItem(SCOUT_FRAME_KEY)===raw;}catch{return false;}
  }}:null;
 }catch{return null;}
}

export function saveScoutFrame(storage,note,url){
 const record=photoRecord(url);
 if(!record||!readScoutNote(note)||storage.getItem(SCOUT_NOTE_KEY)!==note||
    storage.getItem(SCOUT_FRAME_KEY)!==null)return null;
 storage.setItem(SCOUT_FRAME_KEY,JSON.stringify({note,record}));
 return readScoutFrame(storage);
}
