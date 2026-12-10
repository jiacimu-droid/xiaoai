import {RIVER_TILES,RIVER_PUZZLE_KEY,LOUNGE_BOOK_KEY,readLoungeBook,atLoungeBook,readRiverPuzzle} from './lounge-book.mjs';

export const RETURN_RIVER_KEY='wander-lounge-river-return-v1';
const empty=Object.freeze({version:1,slots:Object.freeze([null,null,null]),turned:0,finished:false});
const bits=new Map(RIVER_TILES.map((t,i)=>[t.id,1<<i]));
export const isRiverTurned=(state,id)=>Boolean((state?.turned??0)&(bits.get(id)??0));
export function returnRiverPorts(id,turned){
 const tile=RIVER_TILES.find(t=>t.id===id);
 return tile?(turned?[-tile.outlet,-tile.inlet]:[tile.inlet,tile.outlet]):null;
}
export function returnRiverSolved(state){
 if(state?.slots?.length!==3||state.slots[0]!=='mouth'||state.slots[1]!=='bridge'||state.slots[2]!=='spring')return false;
 const [a,b,c]=state.slots.map(id=>returnRiverPorts(id,isRiverTurned(state,id)));
 return a[0]===0&&a[1]===b[0]&&b[1]===c[0]&&c[1]===0;
}
export function readReturnRiver(raw){
 if(raw===null)return empty;
 if(typeof raw!=='string'||raw.length>160)return null;
 try{
  const {version,slots,turned,finished}=JSON.parse(raw);
  if(version!==1||!Array.isArray(slots)||slots.length!==3||!Number.isInteger(turned)||turned<0||turned>7||
     typeof finished!=='boolean')return null;
  const placed=slots.filter(id=>id!==null);
  if(new Set(placed).size!==placed.length||!placed.every(id=>bits.has(id))||
    (turned&~placed.reduce((mask,id)=>mask|bits.get(id),0))!==0)return null;
  const next={version,slots,turned,finished};
  return finished&&!returnRiverSolved(next)?null:next;
 }catch{return null;}
}
export function changeReturnRiver(storage,{action,slot,tile,view,ready}){
 if(ready!==true||!atLoungeBook(view?.player)||!readLoungeBook(storage.getItem(LOUNGE_BOOK_KEY))?.finished||
    !readRiverPuzzle(storage.getItem(RIVER_PUZZLE_KEY))?.finished)return null;
 const old=readReturnRiver(storage.getItem(RETURN_RIVER_KEY));
 if(!old||old.finished)return null;
 const next={...old,slots:[...old.slots]};
 if(action==='finish'){
  if(!returnRiverSolved(old))return null;
  next.finished=true;
 }else{
  if(!Number.isInteger(slot)||slot<0||slot>2)return null;
  const id=next.slots[slot];
  if(action==='place'&&id===null&&bits.has(tile)&&!next.slots.includes(tile))next.slots[slot]=tile;
  else if(action==='turn'&&bits.has(id))next.turned^=bits.get(id);
  else if(action==='remove'&&bits.has(id)){next.turned&=~bits.get(id);next.slots[slot]=null;}
  else return null;
 }
 storage.setItem(RETURN_RIVER_KEY,JSON.stringify(next));return next;
}
