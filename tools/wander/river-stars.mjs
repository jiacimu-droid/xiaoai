import {riverPortraitFrame} from './river-portrait.mjs';

export const RIVER_STARS_KEY='wander-river-stars-v1';
export const RIVER_STARS_TITLE='河面上的灯桥';
// Directions in the same world space used by the existing sky shader.
// The fourth star is a nearby decoy, not one of the three golden marks.
export const STAR_RAYS=Object.freeze([[1,.32,.235],[1,.60,-.10],[1,.82,.16],[1,.44,-.29]].map(Object.freeze));
export const STAR_AIM=Object.freeze([1,.56,0]);
export function riverStarWindow(view,status,lighting,weather){
 return lighting==='evening'&&weather==='dry'&&!!riverPortraitFrame(view,status);
}
export function riverStarPick(points,x,y,radius=15){
 if(!Number.isFinite(x)||!Number.isFinite(y)||!(radius>0))return -1;
 let best=radius,index=-1;
 points.forEach((p,i)=>{
  if(!p||p.visible!==true)return;
  const dist=Math.hypot(p.x-x,p.y-y);
  if(dist<best){best=dist;index=i;}
 });
 return index;
}
export function riverStarStep(step,index){
 if(!Number.isInteger(step)||step<0||step>=3||!Number.isInteger(index)||index<0||index>=4)return step;
 if(index<step)return step; // a second tap on a lit star changes nothing
 return index===step?step+1:0;
}
export function readRiverStars(raw){
 return raw==='{"version":1,"shape":"lamp-bridge"}';
}
export function saveRiverStars(storage,step,eligible){
 if(step!==3||eligible!==true)return false;
 if(!readRiverStars(storage.getItem(RIVER_STARS_KEY)))
  storage.setItem(RIVER_STARS_KEY,'{"version":1,"shape":"lamp-bridge"}');
 return true;
}
