import assert from 'node:assert/strict';
import test from 'node:test';
import {createWanderWorld} from './world-core.mjs';
import {southLaneLoop,SOUTH_LANE_WALK} from './south-lane-loop.mjs';

function fixture(){
 const cmRuns=Array.from({length:3008},(_,i)=>i%2?17:1);
 cmRuns.push(118*91-1504,17);
 return {
  nodes:[{id:'south_lane_6',x:157.05,y:.09,z:63.24},{id:'old_street',x:155.6,y:.17,z:62.9}],
  edges:[['south_lane_6','old_street']],spawn:{player:'south_lane_6',companion:'old_street'},
  terrain:{southStreetSurvey:{x:118.6,z:59.9,step:.35,width:118,depth:91,cmRuns}},
  chunks:[{id:'south_street',url:'models/south-street.glb',minX:115,maxX:167,minZ:57,maxZ:95}],
  destinations:[{id:'old_street',label:'原先的街口'}],
 };
}
test('south street court keeps the existing map, terrain, waypoints and destination order',()=>{
 const layout=fixture(),next=southLaneLoop(layout);
 assert.equal(next.southRearLoop,true);
 assert.equal(next.terrain,layout.terrain);
 assert.equal(next.chunks,layout.chunks);
 assert.deepEqual(next.nodes.slice(0,2),layout.nodes);
 assert.deepEqual(next.edges.slice(0,1),layout.edges);
 assert.deepEqual(next.destinations,[...layout.destinations,SOUTH_LANE_WALK]);
 assert.equal(new Set(next.nodes.map(n=>n.id)).size,next.nodes.length);
 assert.equal(southLaneLoop(next),next);
});
test('no new road offered on legacy asset packs, duplicate nodes, or a measured corridor now blocked',()=>{
 const layout=fixture();
 for(const invalid of [
  {...layout,chunks:[]},
  {...layout,terrain:{}},
  {...layout,nodes:[{...layout.nodes[0],x:157.06},layout.nodes[1]]},
  {...layout,terrain:{...layout.terrain,obstacles:[[156.91,157.55,70,71]]}},
  {...layout,nodes:[...layout.nodes,{id:SOUTH_LANE_WALK.id}]},
 ])assert.equal(southLaneLoop(invalid),invalid);
});
test('walk the real route graph both ways, cold-load a rear street checkpoint and retain the other actor',()=>{
 const layout=southLaneLoop(fixture()), w=createWanderWorld(layout);
 w.command('companion',{type:'wait'});
 const go=(world,id)=>{
  assert.equal(world.command('player',{type:'move',node:id,requireClear:true}),true);
  for(let i=0;i<2200&&world.snapshot().player.node!==id;i++)world.tick(.05);
  assert.equal(world.snapshot().player.node,id);
  assert.equal(world.snapshot().player.target,null);
  for(let i=0;i<6;i++)world.tick(.05);
 };
 go(w,SOUTH_LANE_WALK.id);
 const saved=w.checkpoint();
 const resumed=createWanderWorld(layout,{savedCheckpoint:saved});
 assert.deepEqual(resumed.checkpoint(),saved);
 go(resumed,'south_rear_turn');
 go(resumed,'south_rear_east_5');
 go(resumed,'south_lane_6');
 assert.deepEqual(resumed.checkpoint().companion,saved.companion);
});
