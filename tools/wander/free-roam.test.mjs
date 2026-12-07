import assert from 'node:assert/strict';
import test from 'node:test';
import {roamLandmarks,roamOptions,roamReplyFits,enactRoamChoice} from './free-roam.mjs';
import {createWanderWorld,indexWanderWaypoints} from './world-core.mjs';

const point=(id,x,z=1)=>({id,x,y:0,z});
const layout={
 nodes:[point('you',2,3),point('start',0),point('s5',9),point('n9',2,3.5),
  point('s12',20),point('closed',27),point('lost',5,5)],
 edges:[['start','s5'],['s5','s12'],['s12','closed'],['s5','n9']],
 destinations:[{id:'closed',label:'关闭的入口'},{id:'lost',label:'无路的地标'},{id:'unknown',label:'旧地图无此处'}],
 spawn:{player:'you',companion:'start'},
 arcadeGate:[22,23,0,2],
 terrain:{walkable:[[-1,29,0,6]]},
};
const step=(world,n)=>{for(let i=0;i<n;i++)world.tick(.1);};

test('the companion can only pick an offered, currently accessible destination and only arrives after walking',()=>{
 const runtime=createWanderWorld(layout);
 runtime.command('companion',{type:'wait'});
 const options=roamOptions(roamLandmarks({layout}),runtime.routeMeters);
 assert.deepEqual(options.map(o=>o.node??o.id),['wait','follow','s5','s12']);
 assert.equal(runtime.routeMeters('companion','closed'),null);
 assert.equal(enactRoamChoice(runtime,options,'roam2'),null);
 assert.equal(enactRoamChoice(runtime,options,'roam0').node,'s5');
 assert.equal(runtime.snapshot().companion.target,'s5');
 assert.deepEqual(runtime.drainEvents(),[]);
 step(runtime,70);
 assert.deepEqual(runtime.drainEvents(),[{type:'arrived',role:'companion',node:'s5'}]);
 assert.equal(runtime.snapshot().companion.x,9);
});

test('a newly occupied destination invalidates the choice and stop keeps the avatar on the safe part of the route',()=>{
 const world=createWanderWorld(layout);
 world.command('companion',{type:'wait'});
 const spot=world.snapshot().companion;
 const options=roamOptions(roamLandmarks({layout}),world.routeMeters);
 assert(roamReplyFits(spot,world.snapshot().companion));
 enactRoamChoice(world,options,'roam0');
 step(world,10);
 const before=world.snapshot().companion;
 assert(!roamReplyFits(spot,before));
 assert(world.command('companion',{type:'halt'}));
 step(world,40);
 const after=world.snapshot().companion;
 assert.equal(after.x,before.x);
 assert.equal(after.target,null);
 assert.deepEqual(world.drainEvents(),[]);
 assert(world.command('companion',{type:'move',node:'s12'}));
 step(world,150);
 assert.equal(world.snapshot().companion.node,'s12');

 const occupied={...layout,spawn:{player:'s5',companion:'start'}};
 const changed=createWanderWorld(occupied);
 assert.equal(enactRoamChoice(changed,options,'roam0'),null);
 assert.equal(changed.snapshot().companion.target,null);
});

test('one jog setting can still creep and walk, with hysteresis before switching to run',()=>{
 const world=createWanderWorld(layout);
 world.command('companion',{type:'wait'});
 world.command('player',{type:'run'});
 world.command('player',{type:'drive',x:0,z:.4});
 step(world,1);
 assert.equal(world.snapshot().player.animation,'walk');
 assert(Math.abs(world.snapshot().player.gaitRate-(.4*3.1/1.65))<1e-9);
 function drive(z){
  world.command('player',{type:'drive',x:0,z});
  step(world,1);
  return world.snapshot().player;
 }
 assert.equal(drive(.65).animation,'walk');
 assert.equal(drive(.75).animation,'run');
 assert.equal(drive(.65).animation,'run');
 assert.equal(drive(.55).animation,'walk');
 assert.equal(drive(.04).animation,'walk');
 assert(drive(.04).gaitRate<.08);
 const sprint=drive(1);
 assert.equal(sprint.animation,'run');
 assert(Math.abs(sprint.gaitRate-1)<1e-9);
});


test('player map guidance joins a farther connected road after free movement',()=>{
 const map={nodes:[point('start',1,1),point('dead',2,2),point('road',5,2),point('home',9,2),point('friend',1,5)],
  edges:[['road','home']],spawn:{player:'start',companion:'friend'},terrain:{walkable:[[0,12,0,7]]}};
 const world=createWanderWorld(map);
 world.command('companion',{type:'wait'});
 world.command('player',{type:'drive',x:1,z:0});
 step(world,6);world.command('player',{type:'drive',x:0,z:0});
 assert(world.routePreview('player','home'));
 assert(world.command('player',{type:'move',node:'home',requireClear:true}));
 step(world,90);
 assert.equal(world.snapshot().player.node,'home');
 assert(world.drainEvents().some(e=>e.type==='arrived'&&e.role==='player'&&e.node==='home'));
});

test('a following companion in the road does not disable player navigation',()=>{
 const map={nodes:[point('start',1,3),point('friend',4,3),point('home',9,3)],
  edges:[['start','friend'],['friend','home']],spawn:{player:'start',companion:'friend'},terrain:{walkable:[[0,12,0,7]]}};
 const world=createWanderWorld(map);
 assert(world.routePreview('player','home'));
 assert(world.command('player',{type:'move',node:'home',requireClear:true}));
 step(world,150);
 assert.equal(world.snapshot().player.node,'home');
 assert.equal(world.snapshot().player.target,null);
});

test('player halt cancels map guidance and allows a new destination',()=>{
 const map={nodes:[point('start',1,1),point('home',9,1),point('friend',1,5)],
  edges:[['start','home']],spawn:{player:'start',companion:'friend'},terrain:{walkable:[[0,12,0,7]]}};
 const world=createWanderWorld(map);
 world.command('companion',{type:'wait'});
 assert(world.command('player',{type:'move',node:'home',requireClear:true}));
 step(world,10);
 const before=world.snapshot().player;
 assert(world.command('player',{type:'halt'}));
 step(world,30);
 assert.equal(world.snapshot().player.x,before.x);
 assert.equal(world.snapshot().player.target,null);
 assert(world.command('player',{type:'move',node:'home',requireClear:true}));
 step(world,100);
 assert.equal(world.snapshot().player.node,'home');
});

test('guidance turns a walkable corner before rejoining the surveyed map network',()=>{
 const map={nodes:[point('start',1,1),point('bend',6,4),point('home',9,4),point('friend',9,6)],
  edges:[['bend','home']],spawn:{player:'start',companion:'friend'},
  terrain:{walkable:[[0,5,0,2],[3.4,5,1.3,5],[3.4,10,3.2,7]]}};
 const world=createWanderWorld(map);
 world.command('companion',{type:'wait'});
 world.command('player',{type:'drive',x:1,z:0});step(world,5);world.command('player',{type:'drive',x:0,z:0});
 const from=world.snapshot().player;
 if(world.routePreview){
  const line=world.routePreview('player','home');
  assert(line?.length>=4);assert.deepEqual(line[0],{x:from.x,y:from.y,z:from.z});
 }
 assert(world.routeMeters('player','home')>8);
 assert(world.command('player',{type:'move',node:'home',requireClear:true}));
 step(world,15);assert.equal(world.snapshot().player.target,'home');
 assert(world.command('player',{type:'halt'}));const paused=world.snapshot().player;
 step(world,8);assert.deepEqual(world.snapshot().player,paused);
 assert(world.command('player',{type:'move',node:'home',requireClear:true}));
 for(let i=0;i<145&&world.snapshot().player.target;i++){
  world.tick(.1);const p=world.snapshot().player;
  assert(p.x>=3.65||p.z<1.76,'must use the real bend rather than cut across the wall');
 }
 assert.equal(world.snapshot().player.node,'home');
 assert.deepEqual(world.drainEvents().filter(e=>e.role==='player'),[{type:'arrived',role:'player',node:'home'}]);
});

test('a real floor break or gate is not bypassed by local map guidance',()=>{
 const base={nodes:[point('start',1,1),point('road',5,1),point('home',8,1),point('friend',8,3)],
  edges:[['road','home']],spawn:{player:'start',companion:'friend'}};
 for(const law of [
  {terrain:{walkable:[[0,3,0,4],[4,9,0,4]]}},
  {terrain:{walkable:[[0,9,0,4]]},arcadeGate:[3,4,0,4]},
  {terrain:{walkable:[[0,9,0,4]],obstacles:[[3,4,0,4]]}},
 ]){
  const w=createWanderWorld({...base,...law});
  w.command('companion',{type:'wait'});w.command('player',{type:'drive',x:1,z:0});
  step(w,4);w.command('player',{type:'drive',x:0,z:0});
  assert.equal(w.routeMeters('player','home'),null);
  assert.equal(w.command('player',{type:'move',node:'home',requireClear:true}),false);
 }
});

test('ordinary walking makes the same safe progress at 5 FPS without catching up a suspended gap',()=>{
 const setup=()=>{
  const w=createWanderWorld(layout);
  assert(w.command('companion',{type:'move',node:'s5'}));
  return w;
 };
 const fast=setup(),slow=setup(),busy=setup(),paused=setup();
 for(let i=0;i<60;i++)fast.tickRoamFrame(1/30);
 for(let i=0;i<10;i++){
  assert.equal(slow.tickRoamFrame(.20),.20);
  assert.equal(busy.tickRoamFrame(.20,false),.10,'scripted motion must not be advanced by several frames');
 }
 assert(Math.abs(fast.snapshot().companion.x-slow.snapshot().companion.x)<1e-6);
 assert(slow.snapshot().companion.x>busy.snapshot().companion.x*1.9);
 assert.equal(paused.tickRoamFrame(180),.10);
 assert(paused.snapshot().companion.x<.2);
 for(let i=0;i<50;i++)slow.tickRoamFrame(.20);
 assert.deepEqual(slow.drainEvents(),[{type:'arrived',role:'companion',node:'s5'}]);
});

test('changing the map goal mid-street can turn back from where you stand',()=>{
 const map={nodes:[point('start',1,1),point('far',13,1),point('home',1,5),point('friend',13,5)],
  edges:[['start','far'],['start','home'],['far','friend']],
  spawn:{player:'start',companion:'friend'},terrain:{walkable:[[0,15,0,7]]}};
 const w=createWanderWorld(map);
 w.command('companion',{type:'wait'});
 assert(w.command('player',{type:'move',node:'far',requireClear:true}));
 step(w,20);
 const start=w.snapshot().player;
 assert(start.x>4&&start.x<5);
 const preview=w.routePreview('player','home');
 assert.deepEqual(preview.map(q=>[q.x,q.z]),[[start.x,1],[1,1],[1,5]]);
 assert(w.routeMeters('player','home')<8);
 assert(w.command('player',{type:'move',node:'home',requireClear:true}));
 step(w,1);
 assert(w.snapshot().player.x<start.x,'first step should be back toward home');
 step(w,55);
 assert.deepEqual(w.drainEvents(),[{type:'arrived',role:'player',node:'home'}]);
});

test('turning on a street does not bypass a stationary person or cut the corner',()=>{
 const map={nodes:[point('start',1,1),point('far',13,1),point('home',1,5),point('friend',4,1),point('bend',13,5)],
  edges:[['start','far'],['start','home'],['far','bend']],
  spawn:{player:'start',companion:'friend'},terrain:{walkable:[[0,15,0,2],[0,2,0,7],[12,15,0,7],[0,15,4,7]]}};
 const w=createWanderWorld(map);
 w.command('companion',{type:'wait'});
 // A model-directed route can queue a walk even if a waiting avatar blocks the junction.
 assert(w.command('player',{type:'move',node:'far'}));
 step(w,9);
 const p=w.snapshot().player;assert(p.x>2&&p.x<3);
 assert.deepEqual(w.routePreview('player','home').map(q=>[q.x,q.z]),[[p.x,1],[1,1],[1,5]]);
 assert(w.command('player',{type:'move',node:'home',requireClear:true}));
 for(let i=0;i<45;i++){w.tick(.1);const p=w.snapshot().player;assert(p.x<=2||p.z===1);}
 assert.deepEqual(w.drainEvents(),[{type:'arrived',role:'player',node:'home'}]);
});


test('the route jam clock advances only in physics time against a real obstruction',()=>{
 const map={nodes:[point('start',1,1),point('end',12,1),point('friend',5,1),point('side',5,5)],
  edges:[['start','end'],['friend','side']],
  spawn:{player:'start',companion:'friend'},terrain:{walkable:[[0,13,0,7]]}};
 const w=createWanderWorld(map);
 w.command('companion',{type:'wait'});
 assert(w.command('player',{type:'move',node:'end'}));
 w.tickRoamFrame(8); // A long renderer gap advances just one ordinary physics step.
 assert.equal(w.routeBlockedSeconds('player'),0);
 step(w,28);
 assert(w.routeBlockedSeconds('player')>0&&w.routeBlockedSeconds('player')<2);
 const contact=w.snapshot().player;
 assert(Math.abs(contact.x-4.2)<.005);
 const before=w.routeBlockedSeconds('player');
 w.tickRoamFrame(8);
 assert(w.routeBlockedSeconds('player')-before<.101);
 step(w,70);
 assert(w.routeBlockedSeconds('player')>6.2);
 assert(w.command('companion',{type:'move',node:'side'}));
 step(w,16);
 assert.equal(w.routeBlockedSeconds('player'),0);
 assert(w.snapshot().player.x>contact.x);
 step(w,100);
 assert.equal(w.snapshot().player.node,'end');
 assert.equal(w.routeBlockedSeconds('player'),0);
});

test('when sliding along a wall, face actual motion without disabling collision',()=>{
 const map={nodes:[point('start',1.73,1),point('friend',-1,5),point('far',1,5)],
  edges:[['start','far']],spawn:{player:'start',companion:'friend'},
  terrain:{walkable:[[-2,7,0,7]],obstacles:[[2,2.5,0,4]]}};
 const world=createWanderWorld(map);
 world.command('companion',{type:'wait'});
 world.command('player',{type:'run'});
 world.command('player',{type:'drive',x:1,z:.38});
 step(world,5);
 const p=world.snapshot().player;
 assert(Math.abs(p.x-1.73)<1e-9&&p.z>1.4);
 assert.equal(p.yaw,0);
 assert.equal(p.animation,'walk');
 assert(p.gaitRate>.5&&p.gaitRate<.8);
});

test('indexed waypoints are identical to 3-D scan, including cross-floor and author-order ties',()=>{
 const nodes=Array.from({length:900},(_,i)=>({id:i,x:i%35,z:(i/35|0),y:i%3*.5}));
 nodes.unshift({id:'first',x:0,y:1,z:0},{id:'second',x:0,y:1,z:0});
 const nearest=indexWanderWaypoints(nodes);
 assert.equal(nearest({x:0,y:1,z:0}).id,'first');
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
 for(let i=0;i<500;i++){
  const origin={x:i*1.391%40-3,y:i*.133%2,z:i*3.57%31-3};
  const expected=nodes.reduce((best,n)=>distance(origin,n)<distance(origin,best)?n:best);
  assert.equal(nearest(origin),expected);
 }
});
test('ordinary motion does not revisit distant waypoint coordinates',()=>{
 let read=0;
 const nodes=Array.from({length:1024},(_,i)=>({id:i,get x(){read++;return (i%32)*2;},z:(i/32|0)*2,y:0}));
 const index=indexWanderWaypoints(nodes);read=0;
 for(let i=0;i<20;i++)assert(index({x:i+2.05,z:i+2.05,y:0}));
 assert(read<900,'must not read all 1024 waypoints for every motion tick');
});

test('local following search returns the full distance-filtered set on all floors',()=>{
 const nodes=Array.from({length:500},(_,i)=>({id:i,x:(i%26)*.45,y:i%5,z:(i/26|0)*1.2}));
 const search=indexWanderWaypoints(nodes);
 for(const p of [{x:4,y:1,z:6},{x:-1,y:2,z:8},{x:11,y:0,z:15}]){
  const want=nodes.filter(n=>Math.hypot(n.x-p.x,n.z-p.z)<=4.25).map(n=>n.id);
  const got=[];search.within(p,4.25,(n,order)=>got.push(order));
  assert.deepEqual(got.sort((a,b)=>a-b),want);
 }
});

test('guide around a waiting body on wide ground, but not through a narrow doorway',()=>{
 const map={nodes:[point('start',1,3),point('friend',2.5,3),point('join',4,3),point('home',8,3)],
  edges:[['start','friend'],['friend','join'],['join','home']],
  spawn:{player:'start',companion:'friend'},terrain:{walkable:[[0,10,0,6]]}};
 const world=createWanderWorld(map);
 world.command('companion',{type:'wait'});
 const friend=world.snapshot().companion;
 const route=world.routePreview('player','home');
 assert(route?.some(n=>Math.abs(n.z-3)>.90),'there is a real sideways bypass');
 assert.equal(world.routePreview('player','friend'),null,'cannot end on the other body');
 assert(world.command('player',{type:'move',node:'home',requireClear:true}));
 assert.deepEqual(world.routePreview('player','home'),route,'atlas and movement share the route');
 let min=Infinity;
 for(let swap=0;swap<180&&world.snapshot().player.target;swap++){
  world.tick(.05);
  const {player,companion}=world.snapshot();
  min=Math.min(min,Math.hypot(player.x-companion.x,player.z-companion.z));
 }
 assert(min>=.8);
 assert.deepEqual(world.snapshot().companion,friend,'a waiting companion never gets moved by the guide');
 assert.equal(world.snapshot().player.node,'home');
 assert.deepEqual(world.drainEvents(),[{type:'arrived',role:'player',node:'home'}]);

 const narrow=createWanderWorld({...map,terrain:{walkable:[[0,10,2.4,3.6]]}});
 narrow.command('companion',{type:'wait'});
 assert.equal(narrow.routePreview('player','home'),null);
 assert.equal(narrow.command('player',{type:'move',node:'home',requireClear:true}),false);
 const locked=createWanderWorld({...map,arcadeGate:[4.8,5.3,.4,5.6]});
 locked.command('companion',{type:'wait'});
 assert.equal(locked.routePreview('player','home'),null,'never bypass a locked map gate');
});
