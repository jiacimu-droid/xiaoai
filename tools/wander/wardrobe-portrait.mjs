import {parsePhoto,photoRecord} from './street-photo.mjs';

export const WARDROBE_PHOTO_KEY='wander-wardrobe-portrait-v1';
export const WARDROBE_PHOTO_KIND='wardrobe-portrait';

export function wardrobePortraitCrop(width,height){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<5||height<5)return null;
 const k=Math.floor(Math.min(width/4,height/5)),w=k*4,h=k*5;
 return {x:Math.floor((width-w)/2),y:Math.floor((height-h)/2),w,h};
}

export function wardrobePortraitChoice(storage){
 try{
  const edition=storage.getItem(WARDROBE_PHOTO_KEY),record=parsePhoto(edition);
  return record?{kind:WARDROBE_PHOTO_KIND,record,
   available(){try{return storage.getItem(WARDROBE_PHOTO_KEY)===edition;}catch{return false;}}}:null;
 }catch{return null;}
}

export function saveWardrobePortrait(storage,expected,url){
 const record=photoRecord(url);
 if(!record||(expected!==null&&!parsePhoto(expected))||storage.getItem(WARDROBE_PHOTO_KEY)!==expected)return null;
 storage.setItem(WARDROBE_PHOTO_KEY,JSON.stringify(record));
 return record;
}
