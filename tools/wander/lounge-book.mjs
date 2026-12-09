import {HOME_LOUNGE as L,inHomeLounge,atBedroom} from './home-bedroom.mjs';

export const LOUNGE_BOOK_TITLE='等灯的人';
export const LOUNGE_BOOK_KEY='wander-lounge-book-v1';
export const BOOK_STAND=L.points.rug;
export const BOOK_POINT=Object.freeze([(L.table[0]+L.table[1])/2-.055,.625,(L.table[2]+L.table[3])/2-.054]);
export const BOOK_PAGES=Object.freeze([
 Object.freeze({title:'一 · 门外',text:'那晚下雨，小满把修好的钟抱到河边。对岸最后一班车都走了，木屋里还亮着一盏灯。她原本只打算把钟放在门口，敲门前又把被雨打软的取件单塞回了口袋。'}),
 Object.freeze({title:'二 · 桌边',text:'开门的是个裹着深绿毛衣的人。他没问她怎么才来，把桌边的纸和笔挪远了一点，说：“湿的可以搭椅背。钟先放下吧，今晚不急着走。”'}),
 Object.freeze({title:'三 · 两盏灯',text:'小满没把钟拨回准点。她坐了很久，听它用自己的慢拍子走过整点。临走时，屋里那盏灯还亮着。后来她在自己家也留了一盏。有朋友走到河边，认错一扇窗也不要紧。'}),
]);
const initial=Object.freeze({version:1,page:0,finished:false});
const validPage=p=>Number.isInteger(p)&&p>=0&&p<BOOK_PAGES.length;
export const atLoungeBook=p=>inHomeLounge(p)&&atBedroom(p,BOOK_STAND,.48);
export function readLoungeBook(raw){
 if(raw===null)return initial;
 if(typeof raw!=='string'||raw.length>128)return null;
 try{
  const r=JSON.parse(raw);
  if(r?.version===1&&validPage(r.page)&&typeof r.finished==='boolean')
   return {version:1,page:r.page,finished:r.finished};
 }catch{}
 return null;
}
export function changeLoungeBook(storage,{action,from,view,ready}){
 if(ready!==true||!atLoungeBook(view?.player))return null;
 const old=readLoungeBook(storage.getItem(LOUNGE_BOOK_KEY));
 if(!old||old.page!==from)return null;
 const page=action==='next'?from+1:action==='prev'?from-1:from;
 if(!validPage(page)||!['prev','next','finish'].includes(action)||
  action==='finish'&&(old.finished||page!==BOOK_PAGES.length-1))return null;
 const record={...old,page,finished:old.finished||action==='finish'};
 storage.setItem(LOUNGE_BOOK_KEY,JSON.stringify(record));
 return record;
}
export function loungeBookLook(view,side){
 if(!atLoungeBook(view?.player))return null;
 const [x,y,z]=BOOK_POINT,other=view.companion;
 for(const sign of side===1||side===-1?[side]:[1,-1]){
  const eye=[x+1.75,1.38,z+sign*.51],aim=[x+.12,y+.045,z-.16];
  if(inHomeLounge(other)){
   const dx=aim[0]-eye[0],dz=aim[2]-eye[2],px=other.x-eye[0],pz=other.z-eye[2];
   const k=Math.max(0,Math.min(1,(px*dx+pz*dz)/(dx*dx+dz*dz)));
   if(Math.hypot(px-k*dx,pz-k*dz)<.42)continue;
  }
  return {eye,aim,side:sign};
 }
 return null;
}

// The three inlays form one river when the spring, bridge and estuary meet.
// This is a local physical activity, independent of the role's memory.
export const RIVER_PUZZLE_KEY='wander-lounge-river-inlay-v1';
export const RIVER_TILES=Object.freeze([
 Object.freeze({id:'spring',label:'山泉',inlet:0,outlet:1,color:'#d3a462'}),
 Object.freeze({id:'bridge',label:'木桥',inlet:1,outlet:-1,color:'#839789'}),
 Object.freeze({id:'mouth',label:'河口',inlet:-1,outlet:0,color:'#b57d71'}),
]);
const riverInitial=Object.freeze({version:1,slots:Object.freeze([null,null,null]),finished:false});
const tileExists=id=>RIVER_TILES.some(tile=>tile.id===id);
export const riverSolved=slots=>RIVER_TILES.every(({id},i)=>slots?.[i]===id);
export function readRiverPuzzle(raw){
 if(raw===null)return riverInitial;
 if(typeof raw!=='string'||raw.length>160)return null;
 try{
  const {version,slots,finished}=JSON.parse(raw);
  if(version!==1||!Array.isArray(slots)||slots.length!==3||typeof finished!=='boolean')return null;
  const placed=slots.filter(id=>id!==null);
  if(!placed.every(tileExists)||new Set(placed).size!==placed.length||finished&&!riverSolved(slots))return null;
  return {version,slots,finished};
 }catch{return null;}
}
export function changeRiverPuzzle(storage,{action,slot,tile,view,ready}){
 if(ready!==true||!atLoungeBook(view?.player)||
    readLoungeBook(storage.getItem(LOUNGE_BOOK_KEY))?.finished!==true)return null;
 const old=readRiverPuzzle(storage.getItem(RIVER_PUZZLE_KEY));
 if(!old||old.finished)return null;
 const next={...old,slots:[...old.slots]};
 if(action==='finish'){
  if(!riverSolved(old.slots))return null;
  next.finished=true;
 }else{
  if(!Number.isInteger(slot)||slot<0||slot>=3)return null;
  if(action==='remove'&&next.slots[slot]!==null)next.slots[slot]=null;
  else if(action==='place'&&tileExists(tile)&&!next.slots.includes(tile)&&next.slots[slot]===null)next.slots[slot]=tile;
  else return null;
 }
 storage.setItem(RIVER_PUZZLE_KEY,JSON.stringify(next));
 return next;
}
