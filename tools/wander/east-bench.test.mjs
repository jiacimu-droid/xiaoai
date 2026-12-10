import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {eastAvenueLayout} from './east-avenue.mjs';
import {EAST_BENCH as b,eastBenchLayout,eastBenchSlots,eastBenchOption,placeEastBench} from './east-bench.mjs';
import {createWanderWorld,createWalkSurface} from './world-core.mjs';
import {readTeaSeats} from './tea-seat-motion.mjs';

function layout(){
 const a={id:'east_test_1_16',x:165.425,y:.17,z:35.575},c={id:'east_test_1_17',x:167.175,y:.17,z:37.325};
 const mate={id:'another',x:166.125,y:.17,z:33.825};
 const cmRuns=[...Array.from({length:677},()=>[1,17]).flat(),94*112-677,17];
 return eastAvenueLayout({terrain:{walkable:[[0,2,0,2]],farEastSurvey:{x:159.3,z:20,step:.35,width:94,depth:112,cmRuns}},
  chunks:[{id:'east_candidate',url:'models/arcade-east.glb',minX:146,maxX:201,minZ:18,maxZ:64}],
  nodes:[a,c,mate],edges:[[a.id,c.id],[a.id,mate.id]],spawn:{player:a.id,companion:mate.id},destinations:[]});
}
test('only the checked original avenue gets off-route sitting pads; no old path or seat spacing changes',()=>{
 const a=layout(),l=eastBenchLayout(a),slots=eastBenchSlots(l);assert.ok(slots);
 assert.equal(eastBenchLayout(l),l);
 assert.deepEqual(l.edges.slice(0,a.edges.length),a.edges);
 assert.deepEqual(l.nodes.slice(0,a.nodes.length),a.nodes);
 assert.equal(readTeaSeats(l,l.eastBenchSeats),null,'old seats do not inherit narrower clearance');
 const safe=createWalkSurface(l.terrain);
 assert.equal(safe.allowed(b.x,b.z),false);assert.ok(safe.allowed(b.x,36.72));
 const mismatch={...a,chunks:[]};assert.equal(eastBenchLayout(mismatch),mismatch);
});
test('inspect all three original bench meshes before moving any, keeping material references',()=>{
 const group=new T.Group(),center=new T.Vector3();
 const add=(name,material,x,y,s)=>{const mat=new T.MeshStandardMaterial();mat.name=material;
  const m=new T.Mesh(new T.BoxGeometry(...s),mat);m.name=name;m.position.set(x,y,b.oldZ);group.add(m);return m;};
 const seat=add('Cedar_resting_bench','Red cedar seat slat',b.oldX,.49,[1.48,.12,.50]);
 const leg=add('Seat_footing','Inky blue wayfinding enamel',b.oldX-.55,.27,[.16,.38,.38]);
 assert.equal(placeEastBench(T,group),false);assert.equal(seat.position.x,b.oldX);
 const last=add('Seat_footing001','Inky blue wayfinding enamel',b.oldX+.55,.27,[.16,.38,.38]);
 const mats=group.children.map(o=>o.material);
 assert.ok(placeEastBench(T,group));assert.equal(placeEastBench(T,group),false);
 assert.deepEqual(group.children.map(o=>o.material),mats);
 assert.ok(Math.abs(seat.getWorldPosition(center).x-b.x)<.001);
 assert.ok(Math.abs(last.position.x-leg.position.x-1.1)<.001);
});
test('east rest requires separate surveyed standing pads and restores ordinary walking on departure',()=>{
 const l=eastBenchLayout(layout()),slots=eastBenchSlots(l);
 const p=l.nodes.find(n=>n.id==='east_avenue_s0'),c=l.nodes.find(n=>n.id==='east_avenue_s2');
 l.spawn={player:p.id,companion:c.id};
 const w=createWanderWorld(l);w.command('companion',{type:'wait'});
 const option=live=>eastBenchOption(slots,w.snapshot(),w.teaSeatStatus(),live);
 assert.equal(option(false),null);
 assert.equal(w.beginTeaSeats('eastBench'),false);
 function go(role,id){
  assert.ok(w.command(role,{type:'move',node:id,requireClear:true}));
  for(let i=0;i<220;i++)w.tick(.035);
  assert.equal(w.snapshot()[role].node,id);assert.equal(w.snapshot()[role].target,null);
 }
 go('player',slots.player.ready.id);assert.equal(option(true).kind,'companion');
 assert.equal(w.beginTeaSeats('eastBench'),false);
 go('companion',slots.companion.ready.id);assert.equal(option(true).kind,'sit');
 assert.ok(w.beginTeaSeats('eastBench'));
 for(let i=0;i<80;i++)w.tick(.035);
 assert.equal(w.teaSeatStatus().site,'eastBench');assert.equal(option(true),null,'the ordinary stand control is the only seat button');
 assert.ok(Math.abs(w.snapshot().player.z-b.z)<.02);
 assert.ok(w.leaveTeaSeats());for(let i=0;i<80;i++)w.tick(.035);
 assert.equal(w.teaSeatStatus().kind,'idle');
 assert.equal(w.snapshot().player.z,slots.player.ready.z);
 go('player',p.id);
});
