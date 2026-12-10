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

// The solo challenge reuses the physical cabinets but never issues a pair
// ticket: the player alone memorizes and enters the order.
export const ARCADE_SEQUENCE_KEY='wander-arcade-sequence-v1';
export const arcadeSequenceLength=round=>round===0?2:3;
export function createArcadeSequence(seed=0){
 let rng=Number.isSafeInteger(seed)?modulo(seed,4294967296):0;
 function draw(n){rng=(Math.imul(rng,1664525)+1013904223)>>>0;return Math.floor(rng/4294967296*n);}
 function shuffled(values){const a=[...values];for(let i=a.length-1;i>0;i--){const j=draw(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
 let round=0,misses=0,phase='preview',feedback=null,turn=0,cursor=0,order=[],keys=[],selected=null;
 function deal(){
  const batch=shuffled(ARCADE_ICONS.map((_,i)=>i)).slice(0,3);
  order=batch.slice(0,arcadeSequenceLength(round));keys=shuffled(batch);
  if(order.every((v,i)=>keys[i]===v))keys.push(keys.shift());
  phase='preview';cursor=0;feedback=null;selected=null;
 }
 deal();
 function snapshot(){
  return {kind:'sequence',phase,round,misses,turn,cursor,feedback,done:phase==='done',
   left:null,right:selected,leftRow:phase==='preview'?Array.from({length:3},(_,i)=>order[i]??null):[null,null,null],
   rightRow:phase==='preview'?[null,null,null]:[...keys]};
 }
 function reveal(){
  if(phase!=='preview')return false;
  phase='input';turn++;return true;
 }
 function press(side,idx,token=turn){
  if(side!=='right'||token!==turn||phase!=='input'||!choices.includes(idx))return false;
  turn++;selected=idx;
  if(keys[idx]!==order[cursor]){feedback='miss';phase='feedback';return true;}
  cursor++;
  if(cursor===order.length){feedback='hit';phase='feedback';}
  return true;
 }
 function advance(){
  if(phase!=='feedback')return false;
  turn++;
  if(feedback==='hit')round++;else misses++;
  if(round===3){phase='done';return true;}
  deal();return true;
 }
 return {snapshot,reveal,press,advance};
}
export function sequenceReceipt(storage,result){
 if(result?.kind!=='sequence'||result.phase!=='done'||result.done!==true)return null;
 return arcadeReceipt({
  setItem(_key,body){storage.setItem(ARCADE_SEQUENCE_KEY,body);}
 },storage.getItem(ARCADE_SEQUENCE_KEY),result);
}
