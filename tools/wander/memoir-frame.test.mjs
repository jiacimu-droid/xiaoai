import test from 'node:test';
import assert from 'node:assert/strict';
import {coveredStreetScene,memoirFrameGate} from './memoir-frame.mjs';
test('the memoir draws only 20 background frames per second with 60, 90 and 120 Hz displays',()=>{
 for(const hz of [60,90,120]){
  const meter=memoirFrameGate();let changed=0,draws=0;const times=[];
  for(let i=0;i<hz*3;i++){
   const t=i*1000/hz,res=meter.frame(t,true);
   changed+=Number(res.changed);draws+=Number(res.draw);if(res.draw)times.push(t);
  }
  assert.equal(changed,1);assert(draws>=59&&draws<=61,{hz,draws});
  assert(Math.max(...times.slice(1).map((t,i)=>t-times[i]))<73);
  const next=meter.frame(3001,false);
  assert.deepEqual(next,{reading:false,changed:true,draw:true});
  assert.deepEqual(meter.frame(3015,false),{reading:false,changed:false,draw:true});
 }
});
test('a suspend, invalid clock or long stall never queues catch-up background frames',()=>{
 const meter=memoirFrameGate();
 assert(meter.frame(16,true).draw);
 assert(!meter.frame(32,true).draw);
 assert(meter.frame(899000,true).draw);
 assert(!meter.frame(899010,true).draw);
 assert.deepEqual(meter.frame(NaN,true),{reading:false,changed:true,draw:true});
 meter.reset();assert.deepEqual(meter.frame(899011,true),{reading:true,changed:true,draw:true});
});

import {createWanderWorld} from './world-core.mjs';
import {frameBudget} from './frame-budget.mjs';
test('idle atlas draws less without spending the normal render budget or slowing a queued route',()=>{
 const a={id:'a',x:0,y:0,z:0},b={id:'b',x:9,y:0,z:0},c={id:'c',x:0,y:0,z:3};
 const w=createWanderWorld({nodes:[a,b,c],edges:[['a','b'],['a','c']],spawn:{player:'a',companion:'c'},chunks:[]});
 w.command('companion',{type:'wait'});
 const gate=memoirFrameGate(),quality=frameBudget();
 const atlas={open:false};
 let idleReads=0;
 const idle=()=>{idleReads++;return !w.activeMovement();};
 let reduced=0,normal=0;
 const run=t=>{
  const step=gate.frame(t,coveredStreetScene(null,atlas,idle));if(step.changed)quality.reset();
  const frame=step.reading?step:quality.frame(t);
  if(step.reading&&frame.draw)reduced++;
  if(!step.reading&&frame.draw)normal++;
  return frame.draw;
 };
 assert(run(0));assert.equal(idleReads,0,'the normal street never probes slower overlay state');
 atlas.open=true;
 for(let i=1;i<=120;i++)run(i*1000/60);
 assert(reduced>=39&&reduced<=41);assert.equal(normal,1);
 const p=w.snapshot().player;
 assert(w.command('player',{type:'move',node:'b',requireClear:true}));
 assert.equal(w.snapshot().player.x,p.x);
 assert(w.activeMovement());assert(run(2020),'resume before the very first physical walking frame');
 for(let i=1;i<200;i++)w.tick(.05);
 assert.equal(w.snapshot().player.node,'b');assert.equal(w.snapshot().companion.node,'c');assert(!w.activeMovement());
 assert(run(12010)); // back to the idle map
 atlas.open=false;assert(run(12012),'closing the map renders on the next callback');
 assert.equal(quality.frame(12030).goal,60,'map draw intervals do not degrade normal quality settings');
});
