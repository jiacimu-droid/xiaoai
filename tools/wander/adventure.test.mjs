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
 world.tick(5);step(world,40);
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
