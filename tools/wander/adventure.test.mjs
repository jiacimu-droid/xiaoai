import test from 'node:test';
import assert from 'node:assert/strict';
import {createWanderWorld} from './world-core.mjs';
import {createLanternWalk} from './puzzle.mjs';
const N=(id,x,z=0)=>({id,x,y:0,z});
const step=(world,n)=>{for(let i=0;i<n;i++)world.tick(.1);};
test('free movement cannot tunnel through a street blocker on a delayed frame',()=>{
 const world=createWanderWorld({
  nodes:[N('a',0),N('b',-1.5),N('c',-3),N('out',-1.5,1.5)],
  edges:[['a','b'],['b','c']],chunks:[],spawn:{player:'a',companion:'out'},
  terrain:{walkable:[[-4,4,-2,2]],obstacles:[[.55,.67,-1,1]]}
 });
 world.command('companion',{type:'wait'});
 assert(world.command('player',{type:'drive',x:1,z:0}));
 assert(world.command('player',{type:'run'}));
 world.tickRoamFrame(5);for(let i=0;i<20;i++)world.tickRoamFrame(.20);
 assert(world.snapshot().player.x>=.15&&world.snapshot().player.x<=.30);
 assert.equal(world.snapshot().player.moving,false);
 assert(world.command('player',{type:'drive',x:0,z:-1}));step(world,6);
 assert(world.snapshot().player.z<-1);
 assert(world.command('player',{type:'drive',x:0,z:0}));
 assert(world.command('player',{type:'move',node:'c'}));step(world,90);
 assert.equal(world.snapshot().player.node,'c');
 assert.equal(world.snapshot().player.x,-3);
});
const seen=(node,x,z=0)=>({node,x,z,moving:false,target:null});
test('requires both actual lamp arrivals, completes next step, and restores its earned state',()=>{
 const p=createLanternWalk();
 const west=seen('s5',-7,2.34),east=seen('n9',7),gate=seen('n12',19);
 assert.equal(p.step({player:east,companion:{...west,z:1}}),0);
 assert.equal(p.step({player:east,companion:west}),1);
 assert.equal(p.step({player:gate,companion:east}),1);
 assert.equal(p.step({player:gate,companion:gate}),1);
 assert.equal(p.step({player:gate,companion:seen('s12',19,2.34)}),2);
 assert.equal(createLanternWalk(2).step({player:east,companion:west}),2);
 assert.equal(createLanternWalk(9).step({player:gate,companion:gate}),0);
});

test('continuous passes and ordered routes do not clip through the other actor',()=>{
 const make=()=>createWanderWorld({
  nodes:[N('a',0),N('b',2),N('c',3),N('side',2,1.5),N('fork',0,1.5)],
  edges:[['a','b'],['b','c'],['b','side'],['a','fork'],['fork','side']],chunks:[],
  spawn:{player:'a',companion:'b'},terrain:{walkable:[[-1,4,-1,2.5]],obstacles:[]}
 });
 for(const command of [{type:'drive',x:1,z:0},{type:'move',node:'c'}]){
  const w=make();w.command('companion',{type:'wait'});w.command('player',{type:'run'});w.command('player',command);
  for(let i=0;i<40;i++){
   w.tick(.1);const {player:p,companion:c}=w.snapshot();
   assert(Math.hypot(p.x-c.x,p.z-c.z)>=.7999);
   assert(p.x<=1.201);
  }
 }
});

test('a following companion steps off a blocked return route without phasing through the player',()=>{
 const w=createWanderWorld({
  nodes:[N('a',0),N('b',3),N('c',6),N('side',3,2.0)],
  edges:[['a','b'],['b','c'],['b','side']],chunks:[],
  spawn:{player:'c',companion:'b'},terrain:{walkable:[[-1,7,-2.5,2.5]],obstacles:[]}
 });
 assert(w.command('player',{type:'move',node:'a'}));
 let separation=Infinity;
 for(let i=0;i<220;i++){
  w.tick(.1);const {player:p,companion:c}=w.snapshot();
  separation=Math.min(separation,Math.hypot(p.x-c.x,p.z-c.z));
 }
 assert.equal(w.snapshot().player.node,'a');
 assert.equal(w.snapshot().player.target,null);
 assert(separation>=.7998);
});

import {createStreetStory,LETTER} from './street-story.mjs';
test('the street letter requires real positions, two people, and deliberate interactions; the ending persists',()=>{
 const ids=Object.values(LETTER).flat();
 const nodes=ids.map((id,i)=>N(id,i*4));
 const pose=id=>{const n=nodes.find(n=>n.id===id);return seen(id,n.x,n.z);};
 const play=createStreetStory(nodes);
 const at=(a,b)=>({player:pose(a),companion:pose(b)});
 const gate=at(LETTER.gate,LETTER.partnerGates[0]);
 const clue=at(LETTER.playerClue,LETTER.partnerClue);
 assert.equal(createStreetStory(nodes.slice(1)).inspect(gate,2),null);
 assert.equal(play.advance(gate,1),null);
 assert.equal(play.advance(gate,2).index,1);
 assert.equal(play.advance(gate,2),null);
 assert.equal(play.advance({...clue,player:{...clue.player,target:LETTER.playerClue}},2),null);
 assert.equal(play.advance(clue,2).index,2);
 assert.equal(play.inspect(at(LETTER.playerClue,LETTER.gate),2).needsPartner,true);
 assert.equal(play.advance({...clue,companion:{...clue.companion,x:80}},2),null);
 const save=play.serialize(), restored=createStreetStory(nodes,save.progress);
 assert.equal(restored.advance(clue,2).index,3);
 assert.equal(restored.advance(at(LETTER.gate,LETTER.playerClue),2),null);
 assert.equal(restored.advance(gate,2).index,4);
 assert.equal(restored.advance(gate,2),null);
 const end=restored.serialize();
 assert.deepEqual(end,{progress:4});
 assert.equal(createStreetStory(nodes,end.progress).inspect(clue,2).verb,null);
});

import {stickVector,cameraDrive} from './touch-drive.mjs';
test('mobile analog dead zone, bounded diagonal and camera-relative drive',()=>{
 assert.deepEqual(stickVector(2,3,32),{x:0,z:0});
 const tip=stickVector(84,84,32);
 assert.ok(Math.abs(Math.hypot(tip.x,tip.z)-1)<1e-8);
 const slow=stickVector(16,0,32);
 assert.ok(slow.x>.25&&slow.x<.5);
 const left=cameraDrive(0,-1,Math.PI/2);
 assert.ok(Math.abs(left.x+1)<1e-8&&Math.abs(left.z)<1e-8);
 const diagon=cameraDrive(1,1,.38);
 assert.ok(Math.abs(Math.hypot(diagon.x,diagon.z)-1)<1e-8);
});

test('an authored bypass routes the companion around a parked player without moving either through the other',()=>{
 const make=()=>createWanderWorld({
  nodes:[N('start',0),N('park',3),N('goal',6),N('far',3,3.5),N('sideA',1,1.3),N('sideB',5,1.3)],
  edges:[['start','park'],['park','goal'],['far','park'],['start','sideA'],['sideA','sideB'],['sideB','goal']],
  chunks:[],spawn:{player:'park',companion:'start'},
  terrain:{walkable:[[-1,7,-1,4]],obstacles:[]}
 });
 const w=make();assert(w.command('companion',{type:'move',node:'goal'}));
 for(let i=0;i<160;i++){
  w.tick(.05);const {player:p,companion:c}=w.snapshot();
  assert.deepEqual([p.x,p.z],[3,0]);assert(Math.hypot(p.x-c.x,p.z-c.z)>=.7999);
 }
 assert.equal(w.snapshot().companion.node,'goal');
 assert.equal(w.drainEvents().filter(e=>e.role==='companion'&&e.node==='goal').length,1);
});

test('a moving blocker which parks after the route starts triggers a real backtrack, not a false arrival',()=>{
 const w=createWanderWorld({
  nodes:[N('start',0),N('park',4),N('goal',8),N('initial',4,2.5),N('north',0,1.4),N('far',8,1.4)],
  edges:[['start','park'],['park','goal'],['initial','park'],['start','north'],['north','far'],['far','goal']],
  chunks:[],spawn:{player:'initial',companion:'start'},
  terrain:{walkable:[[-1,9,-1,3.5]],obstacles:[]}
 });
 assert(w.command('player',{type:'move',node:'park'}));
 assert(w.command('companion',{type:'move',node:'goal'}));
 let closest=Infinity,turned=false,furthest=0;
 for(let i=0;i<230;i++){
  w.tick(.05);const {player:p,companion:c}=w.snapshot();
  closest=Math.min(closest,Math.hypot(p.x-c.x,p.z-c.z));
  if(furthest>2&&c.x<1.5)turned=true;furthest=Math.max(furthest,c.x);
 }
 assert.equal(w.snapshot().player.node,'park');
 assert.equal(w.snapshot().companion.node,'goal');
 assert(turned);assert(closest>=.7999);
 assert.equal(w.drainEvents().filter(e=>e.role==='companion'&&e.node==='goal').length,1);
});

test('manual walking follows a valid surveyed deck and keeps the last supported height at an unsurveyed edge',()=>{
 const w=createWanderWorld({nodes:[N('a',.10,.3),N('far',2,1.75)],edges:[['a','far']],chunks:[],
  spawn:{player:'a',companion:'far'},terrain:{walkable:[[-1,3,-.5,2]],obstacles:[],
   deck:{x:0,z:0,dx:.5,dz:.5,width:4,depth:2,cm:[0,10,15,20,0,10,15,20]}}});
 w.command('companion',{type:'wait'});w.command('player',{type:'drive',x:1,z:0});
 step(w,6);
 assert(w.snapshot().player.y>.14&&w.snapshot().player.y<.17);
 step(w,8);
 assert(w.snapshot().player.y>.18&&w.snapshot().player.y<=.20);
});

import {nextStreetPlan,nextStreetOpportunity} from './next-street.mjs';
import {roleOptions} from './role-bridge.mjs';
test('only the supported continuation offers the real, separate companion rendezvous after chapter one',()=>{
 const nodes=[N('entry',0),N('meet',24,2),N('lamp',26,0)];
 const layout={nodes,chunks:[
  {id:'next_street_join',url:'models/new_street_join.glb',minX:0,maxX:8,minZ:-3,maxZ:3},
  {id:'new_street_vista',url:'models/new_street_vista.glb',minX:8,maxX:30,minZ:-3,maxZ:3}
 ],terrain:{walkable:[[-1,28,-2,3]],obstacles:[]}};
 const assets={layout,appearance:{nextStreet:{chunk:'next_street_join',entry:'entry',meeting:'meet',landmark:'lamp'}}};
 const plan=nextStreetPlan(assets);assert(plan);
 assert.equal(nextStreetPlan({layout}),null);
 assert.equal(nextStreetPlan({...assets,layout:{...layout,chunks:layout.chunks.slice(1)}}),null);
 const snap={player:N('p',6,0),companion:N('c',0,0)};
 assert(nextStreetOpportunity(plan,snap,4));
 assert(!nextStreetOpportunity(plan,snap,3));
 assert(!nextStreetOpportunity(plan,{...snap,player:N('p',6,7)},4));
 assert(!nextStreetOpportunity(plan,{...snap,companion:nodes[1]},4));
 assert.deepEqual(roleOptions(2,nodes,[],4,null,null,'meet').at(-1),
  {id:'end',label:'去第二条街的灯下路口等你',node:'meet'});
});

test('detail chunks may wait for the nearby camera while the older physical street still preloads',()=>{
 const w=createWanderWorld({nodes:[N('p',0),N('c',1)],edges:[['p','c']],spawn:{player:'p',companion:'c'},
  chunks:[{id:'road',url:'models/road.glb',minX:30,maxX:35,minZ:-2,maxZ:3},
   {id:'detail',url:'models/detail.glb',minX:30,maxX:35,minZ:-2,maxZ:3,loadRadius:18},
   {id:'invalid',url:'models/invalid.glb',minX:30,maxX:35,minZ:-2,maxZ:3,loadRadius:0}]});
 assert.deepEqual(w.visibleChunksFrom([{x:0,z:0}],42).map(c=>c.id),['road','invalid']);
 assert.deepEqual(w.visibleChunksFrom([{x:0,z:0},{x:15,z:0}],42).map(c=>c.id),['road','detail','invalid']);
});

// Standing checkpoint restore is independent of task receipts and animation state.
const checkpointLayout=()=>({
 nodes:[N('a',0),N('b',0,2),N('c',3),N('d',3,2),N('e',6),N('f',6,2)],
 edges:[['a','c'],['b','d'],['c','d'],['c','e'],['d','f'],['e','f']],
 chunks:[],spawn:{player:'a',companion:'b'},
 terrain:{walkable:[[-1,7,-1,3]],obstacles:[]},
 arcadeGate:[4.5,6.8,-.8,2.8]
});
test('reopen at the last separate standing waypoints without an arrival event or a resumed route',()=>{
 const layout=checkpointLayout(),w=createWanderWorld(layout);
 w.command('companion',{type:'move',node:'d'});
 w.command('player',{type:'move',node:'c'});
 assert.equal(w.checkpoint(),null);
 step(w,55);
 const saved=w.checkpoint();assert(saved);
 assert.equal(saved.player.node,'c');assert.equal(saved.companion.node,'d');
 const reopened=createWanderWorld(layout,{savedCheckpoint:JSON.parse(JSON.stringify(saved))});
 const snap=reopened.snapshot();
 assert.equal(snap.player.node,'c');assert.equal(snap.companion.node,'d');
 assert.equal(snap.companionMode,'wait');
 assert.equal(snap.player.target,null);assert.equal(snap.companion.moving,false);
 assert.deepEqual(reopened.drainEvents(),[]);
});
test('locked room, moved waypoint, overlapping positions and malformed records fall back to original spawn',()=>{
 const layout=checkpointLayout(),w=createWanderWorld(layout,{arcadeUnlocked:true});
 w.command('player',{type:'move',node:'e'});w.command('companion',{type:'move',node:'f'});step(w,95);
 const saved=w.checkpoint();assert(saved);
 assert.equal(saved.player.node,'e');
 const spawn=()=>createWanderWorld(layout).snapshot();
 assert.deepEqual(createWanderWorld(layout,{savedCheckpoint:saved}).snapshot(),spawn());
 const overlapped={...saved,companion:{...saved.player}};
 const badCoords={...saved,player:{...saved.player,x:9999}};
 for(const rec of [overlapped,badCoords,{...saved,origin:'different map'},{version:1}]){
  assert.deepEqual(createWanderWorld(layout,{arcadeUnlocked:true,savedCheckpoint:rec}).snapshot(),createWanderWorld(layout,{arcadeUnlocked:true}).snapshot());
 }
});
test('free roaming can save a nearby reachable waypoint but not a route in progress',()=>{
 const w=createWanderWorld(checkpointLayout());
 w.command('companion',{type:'wait'});
 w.command('player',{type:'drive',x:1,z:0});step(w,6);
 assert.equal(w.checkpoint(),null);
 w.command('player',{type:'drive',x:0,z:0});step(w,1);
 const saved=w.checkpoint();assert(saved);
 assert.equal(saved.player.node,'a');assert.equal(saved.companion.node,'b');
});

test('standing checkpoint reachability updates when the real arcade gate unlocks',()=>{
 const w=createWanderWorld(checkpointLayout());
 assert(w.checkpoint());assert.equal(w.command('player',{type:'move',node:'e'}),false);
 assert(w.unlockArcade());
 assert(w.command('player',{type:'move',node:'e'}));assert(w.command('companion',{type:'move',node:'f'}));step(w,95);
 const saved=w.checkpoint();assert(saved);assert.equal(saved.player.node,'e');assert.equal(saved.companion.node,'f');
});

test('canceling a player map route stops at the real position without changing companion mode',()=>{
 const world=createWanderWorld({
  nodes:[N('a',0),N('b',3),N('c',6),N('guest',0,2.4)],edges:[['a','b'],['b','c'],['a','guest']],chunks:[],
  spawn:{player:'a',companion:'guest'},terrain:{walkable:[[-1,7,-1,3.4]],obstacles:[]},
 });
 world.command('companion',{type:'follow'});
 assert(world.command('player',{type:'move',node:'c',requireClear:true}));step(world,5);
 const before=world.snapshot();
 assert(before.player.x>0&&before.player.target==='c');
 assert(world.command('player',{type:'halt'}));step(world,30);
 const after=world.snapshot();
 assert.equal(after.player.x,before.player.x);assert.equal(after.player.target,null);
 assert.equal(after.companionMode,'follow');
 assert(world.command('player',{type:'move',node:'c',requireClear:true}));step(world,45);
 assert.equal(world.snapshot().player.node,'c');
});

test('a follower can clear a doorway when the first nominal shoulder is inward',()=>{
 for(const mirror of [1,-1]){
  const w=createWanderWorld({
   nodes:[N('inside',0,.79*mirror),N('outside',0,-2*mirror),N('follower',-.26,0)],
   edges:[['inside','outside'],['follower','outside']],chunks:[],
   spawn:{player:'inside',companion:'follower'},
   terrain:{walkable:[[-3,3,-3.5,3.5]],obstacles:[]},
  });
  assert(w.command('player',{type:'move',node:'outside'}));
  let separation=Infinity;
  for(let i=0;i<150;i++){
   w.tick(.04);const {player:p,companion:c}=w.snapshot();
   separation=Math.min(separation,Math.hypot(p.x-c.x,p.z-c.z));
  }
  assert.equal(w.snapshot().companionMode,'follow');
  assert.equal(w.snapshot().player.node,'outside');
  assert.equal(w.snapshot().player.target,null);
  assert(separation>=.7998);
 }
});


test('navigation counts the travelled itinerary, not straight-line distance or a new route',()=>{
 const w=createWanderWorld({
  nodes:[N('a',0),N('bend',4),N('goal',4,4),N('c',-4,4),N('side',-4,-4)],
  edges:[['a','bend'],['bend','goal'],['goal','c'],['a','side']],chunks:[],spawn:{player:'a',companion:'side'}
 });
 w.command('companion',{type:'wait'});
 assert.equal(w.followingMeters('player','goal'),null);
 assert(w.command('player',{type:'move',node:'goal'}));
 assert.equal(w.followingMeters('player','goal'),8);
 step(w,5);
 const remaining=w.followingMeters('player','goal');
 assert(remaining>4&&remaining<8);
 assert.equal(w.followingMeters('player','c'),null);
 assert(w.command('player',{type:'halt'}));
 assert.equal(w.followingMeters('player','goal'),null);
 assert(w.command('player',{type:'move',node:'goal'}));step(w,80);
 assert.equal(w.snapshot().player.node,'goal');
 assert.equal(w.followingMeters('player','goal'),null);
});

test('jog on a long guided route is temporary, slows at an interior and leaves the parked partner alone',()=>{
 const w=createWanderWorld({
  nodes:[N('p',0),N('door',9),N('end',20),N('friend',0,2)],
  edges:[['p','door'],['door','end'],['p','friend']],chunks:[],spawn:{player:'p',companion:'friend'},
  terrain:{walkable:[[-1,22,-2.4,3]]},
 },{routeJogOpen:p=>p.x<9});
 const walk=node=>w.command('player',{type:'move',node,requireClear:true});
 w.command('companion',{type:'wait'});const friend=w.snapshot().companion;
 assert.equal(w.setRoutePace('end','jog'),false);assert(walk('end'));
 assert.equal(w.setRoutePace('door','jog'),false);assert(w.setRoutePace('end','jog'));
 w.tick(.1);assert.equal(w.snapshot().player.animation,'run');assert(w.snapshot().player.x>.30);
 while(w.snapshot().player.x<8.2)w.tick(.1);
 assert.equal(w.snapshot().player.animation,'walk');
 while(w.snapshot().player.x<11)w.tick(.1);
 assert.equal(w.snapshot().player.animation,'walk');
 step(w,150);assert.equal(w.snapshot().player.node,'end');
 assert.deepEqual(w.snapshot().companion,friend);
 assert.equal(w.drainEvents().filter(x=>x.type==='arrived'&&x.node==='end').length,1);
 assert(walk('door'));w.tick(.1);assert.equal(w.snapshot().player.animation,'walk');
 assert(w.setRoutePace('door','jog'));assert(w.command('player',{type:'halt'}));
 assert.equal(w.setRoutePace('door','jog'),false);assert(walk('p'));step(w,80);
 const p=w.snapshot().player;assert.equal(p.target,'p');assert.equal(p.animation,'walk');
 assert(w.command('player',{type:'drive',x:-1,z:0}));w.tick(.1);
 assert.equal(w.snapshot().player.animation,'walk');
});

test('guided pace does not sprint in a narrow corridor; toggling back does not rebuild the path',()=>{
 const world=createWanderWorld({
  nodes:[N('a',0),N('b',13),N('other',0,3)],
  edges:[['a','b'],['a','other']],chunks:[],spawn:{player:'a',companion:'other'},
  terrain:{walkable:[[-1,14,-.64,.64],[-1,.7,-.64,4]]},
 },{routeJogOpen:()=>true});
 world.command('companion',{type:'wait'});assert(world.command('player',{type:'move',node:'b'}));
 assert(world.setRoutePace('b','jog'));step(world,8);
 const before=world.snapshot().player,path=world.routePreview('player','b');
 assert.equal(before.animation,'walk');assert(world.setRoutePace('b','walk'));
 assert.deepEqual(world.routePreview('player','b'),path);assert.deepEqual(world.snapshot().player,before);
 assert.equal(world.setRoutePace('b','fly'),false);
});
