// A token is earned only after three separate, actual two-cabinet matches.
export const ARCADE_KEY='wander-arcade-pair-v1';
export const ARCADE_ICONS=Object.freeze(['月亮','银杏','水波','星星','石桥','风铃']);
const choices=[0,1,2];
const isPoint=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
const flatDist=(a,b)=>isPoint(a)&&isPoint(b)?Math.hypot(a.x-b.x,a.z-b.z):Infinity;
export const arcadeParked=(actor,node)=>actor?.node===node?.id&&flatDist(actor,node)<.56&&Math.abs(actor.y-node.y)<.22&&actor.target===null&&!actor.moving;
const ARC_EMPTY=Object.freeze({version:1,plays:0,best:null});
export function arcadePlan(m){
 const p=m?.appearance?.arcade,nodes=m?.layout?.nodes;
 if(!p||!Array.isArray(nodes)||!m.layout?.chunks?.some(x=>x.id===p.chunk))return null;
 const all=new Map(nodes.map(n=>[n.id,n])),names=['entry','player','companion','exitPlayer','exitCompanion'];
 const pts=Object.fromEntries(names.map(k=>[k,all.get(p[k])]));
 if(!Object.values(pts).every(isPoint)||new Set(Object.values(pts).map(n=>n.id)).size!==names.length||
  flatDist(pts.player,pts.companion)<1.45||flatDist(pts.exitPlayer,pts.exitCompanion)<1.0||
  !Array.isArray(p.room)||p.room.length!==4||!p.room.every(Number.isFinite)||p.room[0]>=p.room[1]||p.room[2]>=p.room[3])return null;
 return {...pts,chunk:p.chunk,room:[...p.room]};
}
export const inArcade=(plan,q)=>!!plan&&isPoint(q)&&q.x>=plan.room[0]&&q.x<=plan.room[1]&&q.z>=plan.room[2]&&q.z<=plan.room[3];
export function arcadeState(plan,view,unlocked,loaded,chapter){
 if(!plan||chapter!==4||!isPoint(view?.player)||!isPoint(view?.companion))return null;
 const ready=loaded.includes(plan.chunk);
 const near=flatDist(view.player,plan.entry)<7.5||inArcade(plan,view.player);
 const playerAt=ready&&arcadeParked(view.player,plan.player),partnerAt=ready&&arcadeParked(view.companion,plan.companion);
 return {near,ready,unlocked,inside:inArcade(plan,view.player),partnerInside:inArcade(plan,view.companion),playerAt,partnerAt,
  canPlay:unlocked&&playerAt&&partnerAt&&flatDist(view.player,view.companion)>1.4};
}
export function readArcade(raw){
 let v;try{v=typeof raw==='string'?JSON.parse(raw):raw;}catch{return ARC_EMPTY;}
 if(v?.version!==1||!Number.isInteger(v.plays)||v.plays<1||v.plays>999999||!Number.isInteger(v.best)||v.best<0||v.best>999999)return ARC_EMPTY;
 return {version:1,plays:v.plays,best:v.best};
}
const modulo=(n,d)=>((n%d)+d)%d;
function order(a,rotation){return [...a.slice(rotation),...a.slice(0,rotation)];}
export function arcadeRows(seed,round,attempt){
 const k=modulo(seed+round*2+attempt,6), arr=Array.from({length:6},(_,i)=>modulo(k+i,6));
 const left=order(arr.slice(0,3),modulo(seed+round+attempt,3));
 const right=order([arr[3],arr[4],arr[0]],modulo(Math.floor(seed/7)+round+attempt*2,3));
 return {left,right};
}
export function createArcadePair(seed=0){
 const s=Number.isSafeInteger(seed)?modulo(seed,65521):0;
 let round=0,misses=0,left=null,right=null,feedback=null,turn=0;
 function snapshot(){
  const rows=arcadeRows(s,round,misses);return {round,misses,left,right,leftRow:rows.left,rightRow:rows.right,feedback,turn,done:round>=3};
 }
 function press(side,index,token=turn){
  if(token!==turn||!choices.includes(index)||round>=3||feedback||!['left','right'].includes(side))return false;
  if(side==='left'){if(left!==null)return false;left=index;}else{if(right!==null)return false;right=index;}
  if(left!==null&&right!==null){const a=arcadeRows(s,round,misses);feedback=a.left[left]===a.right[right]?'hit':'miss';}
  return true;
 }
 function advance(){
  if(!feedback||round>=3)return false;
  if(feedback==='hit')round++;else misses++;
  turn++;left=null;right=null;feedback=null;return true;
 }
 return {snapshot,press,advance};
}
export function arcadeReceipt(storage,record,result){
 if(!result?.done||result.round!==3||!Number.isInteger(result.misses)||result.misses<0||result.misses>999999)return null;
 const previous=readArcade(record);
 const row={version:1,plays:Math.min(999999,previous.plays+1),best:previous.best===null?result.misses:Math.min(previous.best,result.misses)};
 storage.setItem(ARCADE_KEY,JSON.stringify(row));return row;
}
