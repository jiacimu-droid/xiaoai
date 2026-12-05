import test from 'node:test';
import assert from 'node:assert/strict';
import {riverLayout} from './river-walk.mjs';
import {atBenchReady,RIVER_BENCH,riverBenchLayout} from './river-bench.mjs';
import {createWanderWorld,createWalkSurface} from './world-core.mjs';

const west={id:'tea_street',x:-45.98,y:.05,z:6.87};
const other={id:'home',x:-44.65,y:.05,z:6.3};
const fixture=()=>riverLayout({nodes:[west,other],edges:[[west.id,other.id]],spawn:{player:west.id,companion:other.id},
 chunks:[{id:'tea_outside',url:'models/tea-outside.glb',minX:-49,maxX:-44,minZ:6,maxZ:8}],
 terrain:{walkable:[[-48,-44,5,9]]}});
const frame=(w,n=1,dt=.05)=>{for(let i=0;i<n;i++)w.tick(dt);};
test('the waterfront bench is solid, has two separate approaches, and retains old river edges',()=>{
 const prior=fixture(),l=riverBenchLayout(prior),surface=createWalkSurface(l.terrain);
 assert(l.riverBenchSeats);
 assert.equal(surface.allowed(RIVER_BENCH.x,RIVER_BENCH.z),false);
 for(const role of ['player','companion']){
  const p=RIVER_BENCH.ready[role];assert(surface.allowed(p.x,p.z));
  assert(Math.abs(p.z-RIVER_BENCH.z)<RIVER_BENCH.length/2);
 }
 assert.deepEqual(l.edges.slice(0,prior.edges.length),prior.edges);
 assert.equal(riverBenchLayout(l),l);
 const older={...prior,riverWalk:false};assert.equal(riverBenchLayout(older),older);
 const b={...prior,terrain:{...prior.terrain,obstacles:[[RIVER_BENCH.ready.player.x-.1,RIVER_BENCH.ready.player.x+.1,23.8,24.1]]}};
 assert.equal(riverBenchLayout(b),b);
});
test('a walkable spot nearby is not a seat; each person reaches their separate mark before sitting and stands before walking',()=>{
 const layout=riverBenchLayout(fixture());
 const w=createWanderWorld(layout);
 assert.equal(w.beginTeaSeats('river'),false);
 assert.equal(w.beginTeaSeats('unknown'),false);
 w.command('companion',{type:'wait'});
 assert(w.command('player',{type:'move',node:RIVER_BENCH.ready.player.id,requireClear:true}));
 frame(w,450);
 assert(atBenchReady(w.snapshot().player,'player'));
 assert.equal(w.beginTeaSeats('river'),false);
 assert(w.command('companion',{type:'move',node:RIVER_BENCH.ready.companion.id,requireClear:true}));
 frame(w,500);
 const ready=w.checkpoint();assert(ready);
 assert(atBenchReady(w.snapshot().companion,'companion'));
 assert.equal(w.beginTeaSeats(),false,'park must never enter tea room interaction');
 assert(w.beginTeaSeats('river'));
 for(let i=0;i<40;i++){
  frame(w);
  const {player,companion}=w.snapshot();assert(Math.abs(player.z-companion.z)>1.46);
 }
 assert.equal(w.teaSeatStatus().site,'river');assert.equal(w.teaSeatStatus().kind,'seated');
 assert.equal(w.checkpoint(),null,'never persist a body inside the bench collision');
 assert(w.command('player',{type:'drive',x:1,z:0}));frame(w,28);
 assert.equal(w.teaSeatStatus().kind,'idle');
 assert(w.snapshot().player.x>ready.player.x+.2);
 assert(atBenchReady(w.snapshot().companion,'companion'));
 // The last safe checkpoint is at the approach, not on the bench itself.
 const restored=createWanderWorld(layout,{savedCheckpoint:ready});
 assert(atBenchReady(restored.snapshot().player,'player'));
 assert(atBenchReady(restored.snapshot().companion,'companion'));
 assert.equal(restored.teaSeatStatus().kind,'idle');
 assert(restored.beginTeaSeats('river'));frame(restored,13);
 assert(restored.leaveTeaSeats(true));assert(atBenchReady(restored.snapshot().player,'player'));
 assert.equal(restored.teaSeatStatus().kind,'idle');
});
