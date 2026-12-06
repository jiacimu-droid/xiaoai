import {NEIGHBOR_KEY,readNeighbors} from './resident-stories.mjs';
import {photoRecord} from './street-photo.mjs';
import {teaRoomState} from './tea-room.mjs';
import {createWalkSurface} from './world-core.mjs';

export const SWATCH_LAYBY=Object.freeze({id:'tea_trial_layby',x:-42.36,y:.05,z:7.35});
export function swatchLayout(config){
 if(config?.residentPlan?.length!==4||config.appearance?.teaRoom?.partnerExit!=='tea_partner_exit')return config;
 const l=config.layout,a=l.nodes.find(n=>n.id==='tea_partner_exit'),p=SWATCH_LAYBY;
 if(!a||Math.hypot(a.x+43.44,a.y-.05,a.z-6.85)>.01||l.nodes.some(n=>n.id===p.id))return config;
 const w=createWalkSurface(l.terrain);
 if(!w.allowed(p.x,p.z)||Math.abs((w.heightAt(p.x,p.z)??99)-p.y)>.025||
  !w.clearLine(a,p)||!w.clearLine(p,a))return config;
 return {...config,swatchLayby:p,layout:{...l,nodes:[...l.nodes,p],edges:[...l.edges,[a.id,p.id]]}};
}

export const SWATCH_KEY='wander-tea-swatch-v1';
export const SWATCHES=Object.freeze({
 left:Object.freeze({label:'暖灯从左边照',color:0xffbc79,eye:{x:-44.65,y:1.09,z:-2.37}}),
 right:Object.freeze({label:'冷灯从右边照',color:0x88beff,eye:{x:-44.02,y:1.09,z:-2.37}}),
});
export const swatchAim=Object.freeze({x:-44.33,y:.755,z:-1.725});
export const knownSwatch=side=>typeof side==='string'&&Object.hasOwn(SWATCHES,side);
export function swatchUnlocked(storage){
 try{return !!readNeighbors(storage.getItem(NEIGHBOR_KEY)).ending;}catch{return false;}
}
export function swatchView(plan,world,chapter,status){
 const s=teaRoomState(plan,world,{chapter,loaded:status.loaded});
 if(!s)return null;
 return {...s,canShoot:s.player&&s.partner&&s.ready&&status.swatchReady===true&&
  status.teaSeat?.kind==='idle'&&status.handStatus==='idle'&&!status.vendingFocus};
}
export function makeSwatchRecord(side,url){
 const picture=photoRecord(url);
 return picture&&picture.jpeg.length%4===0&&knownSwatch(side)?{...picture,side}:null;
}
export function readSwatch(raw){
 if(typeof raw!=='string'||raw.length>300100)return null;
 try{
  const v=JSON.parse(raw);
  return v?.version===1?makeSwatchRecord(v.side,'data:image/jpeg;base64,'+v.jpeg):null;
 }catch{return null;}
}
// Read the original single-photo save without rewriting it. New pairs are
// written atomically, with at most one real image for each light.
export function readSwatchPair(raw){
 if(raw===null)return {left:null,right:null};
 const old=readSwatch(raw);
 if(old)return {left:null,right:null,[old.side]:old};
 if(typeof raw!=='string'||raw.length>600200)return null;
 try{
  const obj=JSON.parse(raw);
  if(obj?.version!==2)return null;
  const next={};
  for(const side of ['left','right']){
   const value=obj[side];
   next[side]=value===null?null:typeof value==='string'?
    makeSwatchRecord(side,'data:image/jpeg;base64,'+value):null;
   if(value!==null&&!next[side])return null;
  }
  return next.left||next.right?next:null;
 }catch{return null;}
}
export function storeSwatch(storage,side,url){
 const record=makeSwatchRecord(side,url);
 if(!record)return null;
 const saved=readSwatchPair(storage.getItem(SWATCH_KEY));
 if(!saved)return null;
 const next={...saved,[side]:record};
 storage.setItem(SWATCH_KEY,JSON.stringify({version:2,left:next.left?.jpeg??null,right:next.right?.jpeg??null}));
 return next;
}
