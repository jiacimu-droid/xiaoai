import test from 'node:test';
import assert from 'node:assert/strict';
import {FOLD_KEY,streetFoldPlan,foldAtStop,foldedLines,readStreetFold,atFoldStop} from './street-fold.mjs';
import {boardActivities,visibleActivities,rankNearbyOutings} from './activity-board.mjs';

const residents=[{id:'ximen'},{id:'xiaoyan'}],layout={
 nodes:[
  {id:'vending_wait',x:59.08,y:.1696,z:12.06},
  {id:'east_cedar_player',x:171.38,y:.17,z:36.91},
  {id:'south_rear_court',x:145.5,y:.17,z:79.2},
 ],
 chunks:[
  {id:'vending_stop',url:'models/vending-street.glb'},
  {id:'east_candidate',url:'models/arcade-east.glb'},
  {id:'south_street',url:'models/south-street.glb'},
 ],
};
const plan=streetFoldPlan(layout,residents);
function fixture(){
 const data=new Map(),storage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
 return {storage,data};
}
function visit(n){
 const {id,x,y,z,chunk}=plan[n];
 return {chapter:4,foreground:true,player:{node:id,x,y,z,moving:false,target:null},status:{ready:true,loaded:[chunk]}};
}
test('the optional walk requires all three original stops and residents and does not expose a chapter shortcut',()=>{
 assert.equal(plan.length,3);
 assert.equal(streetFoldPlan(layout,residents.slice(0,1)),null);
 assert.equal(streetFoldPlan({...layout,nodes:layout.nodes.slice(1)},residents),null);
 assert.equal(streetFoldPlan({...layout,chunks:[...layout.chunks.slice(1),{id:'vending_stop',url:'models/no.glb'}]},residents),null);
 const item={route:'streetFold',go:'streetFold',group:'故事',ongoing:true,walkNode:'east_cedar_player'};
 assert(!boardActivities({streetFold:item,chapter:3}).includes(item));
 const all=boardActivities({streetFold:item,chapter:4});
 assert(visibleActivities(all,'故事').includes(item));
 assert(visibleActivities(all,'进行中').includes(item));
 assert.equal(rankNearbyOutings(all,(r,n)=>n==='east_cedar_player'?12:91)[0]?.walkMeters,12);
});
test('all eight walks keep the chosen lines independently; no replay, skipped site or stale dialog writes',()=>{
 const endings=new Set();
 for(let i=0;i<8;i++){
  const {storage,data}=fixture();
  let marks=readStreetFold(storage.getItem(FOLD_KEY));
  assert.equal(marks,'');
  for(let k=0;k<3;k++){
   const choice=(i>>k)&1,old=marks;
   assert.equal(foldAtStop(storage,old,choice,visit((k+1)%3)),null);
   assert.equal(foldAtStop(storage,old,2,visit(k)),null);
   marks=foldAtStop(storage,old,choice,visit(k));
   assert.equal(marks,old+choice);
   assert.equal(foldAtStop(storage,old,1-choice,visit(k)),null);
   assert.equal(readStreetFold(storage.getItem(FOLD_KEY)),marks);
  }
  assert.equal(foldAtStop(storage,marks,1,visit(2)),null);
  assert.deepEqual([...data.keys()],[FOLD_KEY]);
  endings.add(foldedLines(marks).join(' '));
 }
 assert.equal(endings.size,8);
});
test('the real current node, foreground, stopped pose and loaded chunk are all required',()=>{
 const now=visit(1),{player,status}=now;
 assert(atFoldStop('1',now));
 for(const change of [{chapter:3},{foreground:false},{pending:{node:player.node}},{status:{...status,recovering:true}},
   {status:{...status,loaded:[]}},{status:{...status,ready:false}},...[
     {target:player.node},{moving:true},{node:'east_cedar_companion'},{x:player.x+.5},{y:player.y+.2},{z:null},
   ].map(diff=>({player:{...player,...diff}}))])assert(!atFoldStop('1',{...now,...change}));
});
test('an unreadable or newer save is not replaced and a refused write never reports success',()=>{
 const {storage,data}=fixture();
 for(const value of ['{}','{"version":2,"marks":"11"}','{"version":1,"marks":"0111"}','{"version":1,"marks":"9"}','{']){
  data.set(FOLD_KEY,value);
  assert.equal(foldAtStop(storage,'',0,visit(0)),null);assert.equal(data.get(FOLD_KEY),value);
 }
 assert.equal(foldAtStop({getItem:()=>null,setItem(){}},'',1,visit(0)),null);
});
