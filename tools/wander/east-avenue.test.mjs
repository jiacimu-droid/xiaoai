import assert from 'node:assert/strict';
import test from 'node:test';
import {eastAvenueLayout,EAST_AVENUE} from './east-avenue.mjs';
import {createWanderWorld} from './world-core.mjs';

function fixture(){
 const origin={id:'east_test_1_16',x:165.425,y:.17,z:35.575};
 const back={id:'east_test_1_17',x:167.175,y:.17,z:37.325};
 const town={id:'already_here',x:165.425,y:.17,z:33};
 const cmRuns=[...Array.from({length:677},()=>[1,17]).flat(),94*112-677,17];
 return {
  terrain:{farEastSurvey:{x:159.3,z:20,step:.35,width:94,depth:112,cmRuns}},
  chunks:[{id:'east_candidate',url:'models/arcade-east.glb',minX:146,maxX:201,minZ:18,maxZ:64}],
  spawn:{player:origin.id,companion:town.id},nodes:[origin,back,town],
  edges:[[origin.id,back.id],[origin.id,town.id]],destinations:[{id:town.id,label:'原来的广场'}],
 };
}
test('the east avenue is an extra loop, not a replacement of the original route or collision map',()=>{
 const a=fixture(),b=eastAvenueLayout(a);
 assert(b.eastAvenue);assert.equal(b.terrain,a.terrain);assert.equal(b.chunks,a.chunks);
 assert.deepEqual(b.nodes.slice(0,3),a.nodes);assert.deepEqual(b.edges.slice(0,2),a.edges);
 assert.deepEqual(b.destinations,[...a.destinations,EAST_AVENUE]);
 assert.equal(eastAvenueLayout(b),b);
 const loop=b.edges.slice(2);assert.equal(loop[0][0],a.nodes[0].id);assert.equal(loop.at(-1)[1],a.nodes[1].id);
 assert(loop.every((e,i)=>!i||loop[i-1][1]===e[0]));
});
test('missing mesh, missing side clearance and unsupported pack do not add the avenue',()=>{
 const l=fixture();
 for(const a of [
  {...l,chunks:[]},{...l,edges:l.edges.slice(1)},{...l,terrain:{...l.terrain,farEastSurvey:{...l.terrain.farEastSurvey,width:93}}},
  {...l,terrain:{...l.terrain,obstacles:[[180.1,181,36,36.58]]}},
 ])assert.equal(eastAvenueLayout(a),a);
});
test('walk to the avenue, resume there and use the other lane without moving a waiting companion',()=>{
 const l=eastAvenueLayout(fixture()),w=createWanderWorld(l);
 w.command('companion',{type:'wait'});
 function run(w,id){
  assert(w.command('player',{type:'move',node:id,requireClear:true}));
  for(let i=0;i<1600&&w.snapshot().player.node!==id;i++)w.tick(.05);
  assert.equal(w.snapshot().player.node,id);assert.equal(w.snapshot().player.target,null);
  for(let i=0;i<8;i++)w.tick(.05);
 }
 run(w,EAST_AVENUE.id);const saved=w.checkpoint(),redo=createWanderWorld(l,{savedCheckpoint:saved});
 assert.deepEqual(redo.checkpoint(),saved);run(redo,'east_avenue_s4');run(redo,'east_test_1_17');
 assert.deepEqual(redo.checkpoint().companion,saved.companion);
});
