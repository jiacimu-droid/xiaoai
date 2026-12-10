import {HOME_LOUNGE,inHomeLounge,atBedroom} from './home-bedroom.mjs';

export const LOUNGE_LIGHT_KEY='wander-river-lounge-light-v1';
export const LOUNGE_SWITCH=HOME_LOUNGE.points.entry;
export const LOUNGE_LIGHTS=Object.freeze({
 off:Object.freeze({label:'熄灯',strength:0,shade:0}),
 ambient:Object.freeze({label:'暖光',strength:.9,shade:.23}),
 reading:Object.freeze({label:'阅读灯',strength:2.2,shade:.58}),
});
const initial=Object.freeze({version:1,mode:'ambient',shared:false});
export const isLoungeLightMode=mode=>typeof mode==='string'&&Object.hasOwn(LOUNGE_LIGHTS,mode);
// On the inside face of the original divider just west of the opening.
export const LOUNGE_ROCKER=Object.freeze({point:Object.freeze([-34.97,1.32,HOME_LOUNGE.south+.027]),
 eye:Object.freeze([-34.59,1.49,HOME_LOUNGE.south+1.04])});
export function nextLoungeLight(mode){
 return mode==='ambient'?'reading':mode==='reading'?'off':mode==='off'?'ambient':null;
}
export const atLoungeSwitch=p=>inHomeLounge(p)&&atBedroom(p,LOUNGE_SWITCH,.52);
export function readLoungeLight(raw){
 if(raw===null)return initial; // Old saves keep the original, always-on warm appearance.
 if(typeof raw!=='string'||raw.length>140)return null;
 try{
  const r=JSON.parse(raw);
  if(r?.version===1&&isLoungeLightMode(r.mode)&&typeof r.shared==='boolean')
   return {version:1,mode:r.mode,shared:r.shared};
 }catch{}
 return null;
}
export function changeLoungeLight(storage,{mode,view,ready}){
 if(ready!==true||!isLoungeLightMode(mode)||!atLoungeSwitch(view?.player))return null;
 const old=readLoungeLight(storage.getItem(LOUNGE_LIGHT_KEY));
 if(!old||mode===old.mode)return null;
 const p=view.player,q=view.companion;
 const witnessed=mode!=='off'&&inHomeLounge(q)&&q.target===null&&!q.moving&&
  Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<4.2;
 const next={...old,mode,shared:old.shared||!!witnessed};
 storage.setItem(LOUNGE_LIGHT_KEY,JSON.stringify(next));
 return next;
}
