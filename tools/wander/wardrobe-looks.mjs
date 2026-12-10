import {PLAYER_ACCESSORIES} from './player-outfit.mjs';
import {isCasualColor} from './casual-colors.mjs';
import {photoRecord} from './street-photo.mjs';

export const LOOKS_KEY='wander-wardrobe-looks-v1';
export const LOOK_NAMES=Object.freeze(['搭配一','搭配二']);
export const LOOK_PHOTO_KINDS=Object.freeze(['wardrobe-look-1','wardrobe-look-2']);
export const LOOK_PHOTO_TITLES=Object.freeze(Object.fromEntries(
 LOOK_PHOTO_KINDS.map((kind,i)=>[kind,LOOK_NAMES[i]+'的留影'])));
export const isLookPhotoStorageKey=key=>key===null||key===LOOKS_KEY||[0,1].some(i=>photoKey(i)===key);
export function wardrobeLookPhotoChoices(storage){
 const photos=lookPhotos(storage);
 return LOOK_PHOTO_KINDS.flatMap((kind,i)=>{
  const record=photos.read(i);
  return record?[{kind,record,available:()=>photos.read(i)?.jpeg===record.jpeg}]:[];
 });
}
const empty=()=>({version:1,slots:[null,null],active:null});
function readLook(value){
 if(!value||!['uniform','casual'].includes(value.style)||!['original','swept','tucked'].includes(value.hair)||
  typeof value.color!=='string'||!/^[a-z][a-z0-9_-]{0,45}$/.test(value.color)||
  !value.accessories||typeof value.accessories!=='object'||Array.isArray(value.accessories))return null;
 if(Object.hasOwn(value,'casualColor')&&!isCasualColor(value.casualColor))return null;
 const accessories={};
 for(const key of Object.keys(value.accessories)){
  if(!Object.hasOwn(PLAYER_ACCESSORIES,key)||typeof value.accessories[key]!=='boolean')return null;
  accessories[key]=value.accessories[key];
 }
 return {style:value.style,hair:value.hair,color:value.color,accessories,
  ...(value.casualColor&&value.casualColor!=='original'?{casualColor:value.casualColor}:{})};
}
export function parseLooks(raw){
 if(raw==null)return empty();
 if(typeof raw!=='string'||raw.length>2048)return null;
 try{
  const value=JSON.parse(raw);
  if(value?.version!==1||!Array.isArray(value.slots)||value.slots.length!==2)return null;
  const slots=value.slots.map(readLook),active=readLook(value.active);
  return value.slots.every((item,i)=>item===null||slots[i])&&(value.active===null||active)?{version:1,slots,active}:null;
 }catch{return null;}
}
// Keep pictures out of the v1 clothes record so older APKs can still read
// and modify it. A picture is shown only with the exact outfit that was shot.
const LOOK_PHOTO_LIMIT=32_000;
const photoKey=slot=>'wander-look-photo-v1:'+slot;
const sameLook=(a,b)=>Boolean(a&&b&&JSON.stringify(a)===JSON.stringify(b));
export function lookPhotos(storage){
 const at=(slot)=>slot===0||slot===1?wardrobeLooks(storage).read()?.slots[slot]:null;
 return {
  read(slot){
   try{
    const look=at(slot),raw=look&&storage.getItem(photoKey(slot));
    if(!raw||raw.length>LOOK_PHOTO_LIMIT+512)return null;
    const value=JSON.parse(raw);
    return value?.version===1&&sameLook(look,readLook(value.look))&&typeof value.jpeg==='string'&&
     value.jpeg.length<=LOOK_PHOTO_LIMIT?photoRecord('data:image/jpeg;base64,'+value.jpeg):null;
   }catch{return null;}
  },
  save(slot,look,url){
   const current=at(slot),picture=typeof url==='string'&&url.length<LOOK_PHOTO_LIMIT+64&&photoRecord(url);
   if(!sameLook(current,readLook(look))||!picture||picture.jpeg.length>LOOK_PHOTO_LIMIT)return false;
   storage.setItem(photoKey(slot),JSON.stringify({...picture,look:current}));
   return true;
  },
 };
}

// One write commits the whole outfit. Failed support, render changes or storage
// never leave a partially equipped outfit or overwrite the two saved presets.
export function wardrobeLooks(storage){
 const latest=()=>parseLooks(storage.getItem(LOOKS_KEY));
 const write=record=>storage.setItem(LOOKS_KEY,JSON.stringify(record));
 return {
  read:latest,
  save(slot,look){
   const record=latest(),v=readLook(look);
   if(!record||!v||slot!==0&&slot!==1)return false;
   record.slots[slot]=v;write(record);return true;
  },
  updateActive(look){
   const record=latest(),v=readLook(look);
   if(!record?.active||!v)return false;
   write({...record,active:v});return true;
  },
  wear(slot,current,available,paint,expected){
   const record=latest(),next=record?.slots[slot],before=readLook(current);
   if(!next||!before||!available(next)||
    (expected!==undefined&&JSON.stringify(readLook(expected))!==JSON.stringify(next)))return false;
   let committed=false;
   try{
    if(!paint(next))return false;
    write({...record,active:next});committed=true;return next;
   }finally{if(!committed)paint(before);}
  },
 };
}
