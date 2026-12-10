import test from 'node:test';
import assert from 'node:assert/strict';
import {arcadeRows,createArcadePair,arcadeReceipt,readArcade,arcadePlan,arcadeState,createArcadeSequence,sequenceReceipt,ARCADE_SEQUENCE_KEY} from './arcade.mjs';
test('all six icons rotate and exactly one shape can be matched per board pair',()=>{
 for(let s=0;s<36;s++)for(let r=0;r<3;r++)for(let j=0;j<7;j++){
  const {left,right}=arcadeRows(s,r,j);
  assert.equal(new Set([...left,...right]).size,5);
 }
});
test('independent turns, tentative errors and duplicate replies never advance a round',()=>{
 const a=createArcadePair(33),s=a.snapshot(),i=s.leftRow.indexOf(s.rightRow[0]);
 assert(a.press('left',0));assert.equal(a.press('left',1),false);
 assert(a.press('right',i===0?1:0));assert.equal(a.snapshot().feedback,'miss');
 assert(a.advance());assert.equal(a.snapshot().round,0);assert.equal(a.snapshot().misses,1);
 assert.equal(a.press('right',0,s.turn),false);
 const all=[];
 for(let k=0;k<3;k++){
  const v=a.snapshot(),one=v.leftRow.findIndex(x=>v.rightRow.includes(x));
  assert(a.press('left',one,v.turn));assert(a.press('right',v.rightRow.indexOf(v.leftRow[one]),v.turn));assert.equal(a.snapshot().feedback,'hit');
  all.push(a.advance());
 }
 assert.deepEqual(all,[true,true,true]);assert.equal(a.snapshot().done,true);
 let record;const storage={setItem(_k,v){record=v;}};
 assert.equal(arcadeReceipt(storage,null,s),null);
 assert.equal(arcadeReceipt(storage,null,a.snapshot()).best,1);
 assert.equal(readArcade(record).plays,1);
});
test('room cannot open the game before charge-free geometry and real actors are ready',()=>{
 const node=(id,x,z)=>({id,x,y:.2,z});
 const player=node('player',176.8,44.0),companion=node('companion',176.8,46.2);
 const m={layout:{nodes:[player,companion,node('entry',172,45),node('exitPlayer',171,45),node('exitCompanion',172,46)],chunks:[{id:'room'}]},
 appearance:{arcade:{entry:'entry',player:'player',companion:'companion',exitPlayer:'exitPlayer',exitCompanion:'exitCompanion',chunk:'room',room:[173,179,43,47]}}};
 const plan=arcadePlan(m),view={player:{...player,node:player.id,moving:false,target:null},companion:{...companion,node:companion.id,moving:false,target:null}};
 assert(plan);assert.equal(arcadeState(plan,view,false,['room'],4).canPlay,false);
 assert.equal(arcadeState(plan,view,true,[],4).canPlay,false);
 assert.equal(arcadeState(plan,{...view,companion:{...view.companion,target:'companion'}},true,['room'],4).canPlay,false);
 assert.equal(arcadeState(plan,view,true,['room'],4).canPlay,true);
});

test('the locked room blocks graph routes and free movement until the genuine game unlock',async()=>{
 const {createWanderWorld}=await import('./world-core.mjs');
 const nodes=[{id:'west',x:0,y:0,z:0},{id:'inside',x:3,y:0,z:0},{id:'companion',x:0,y:0,z:2}];
 const l={nodes,edges:[['west','inside'],['companion','west']],spawn:{player:'west',companion:'companion'},
  terrain:{walkable:[[-2,6,-2,4]]},arcadeGate:[1.4,5,-.7,.7]};
 const w=createWanderWorld(l);w.command('companion',{type:'wait'});
 assert.equal(w.arcadeIsOpen(),false);assert.equal(w.command('player',{type:'move',node:'inside'}),false);
 w.command('player',{type:'drive',x:1,z:0});for(let i=0;i<40;i++)w.tick(.09);
 assert(w.snapshot().player.x<=1.40001);
 assert(w.unlockArcade());assert(w.arcadeIsOpen());assert(w.command('player',{type:'move',node:'inside'}));
 for(let i=0;i<40;i++)w.tick(.09);
 assert.equal(w.snapshot().player.node,'inside');
});

test('memory cabinet conceals the other cabinet; exact ordered replay, mistakes and stale input are isolated',()=>{
 const record=new Map(),storage={getItem:k=>record.get(k)??null,setItem:(k,v)=>record.set(k,v)};
 const s=createArcadeSequence(727),first=s.snapshot();
 assert.deepEqual(first.rightRow,[null,null,null]);assert.equal(first.leftRow[2],null);
 assert.equal(s.press('left',0),false);assert.equal(s.press('right',0),false);
 assert(s.reveal());assert.equal(s.reveal(),false);assert.deepEqual(s.snapshot().leftRow,[null,null,null]);
 assert.equal(s.press('right',0,first.turn),false);
 const wrong=s.snapshot().rightRow.findIndex(x=>x!==first.leftRow[0]);assert(s.press('right',wrong));
 assert.equal(s.snapshot().feedback,'miss');assert.equal(sequenceReceipt(storage,s.snapshot()),null);
 assert(s.advance());assert.equal(s.snapshot().round,0);assert.equal(s.snapshot().misses,1);
 for(let i=0;i<3;i++){
  const pattern=s.snapshot().leftRow.filter(x=>x!==null);assert.equal(pattern.length,i===0?2:3);
  assert(s.reveal());
  for(const [j,x] of pattern.entries()){
   const {rightRow,turn}=s.snapshot();assert(s.press('right',rightRow.indexOf(x),turn));
   assert.equal(s.press('right',rightRow.indexOf(x),turn),false);
   assert.equal(s.snapshot().cursor,j+1);
  }
  assert.equal(s.snapshot().feedback,'hit');assert(s.advance());
 }
 assert.equal(s.snapshot().phase,'done');assert.equal(s.advance(),false);
 assert.deepEqual(sequenceReceipt(storage,s.snapshot()),{version:1,plays:1,best:1});
 assert.deepEqual([...record.keys()],[ARCADE_SEQUENCE_KEY]);
 assert.throws(()=>sequenceReceipt({getItem:storage.getItem,setItem(){throw Error('quota');}},s.snapshot()),/quota/);
});
