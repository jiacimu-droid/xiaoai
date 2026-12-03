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
