import test from 'node:test';
import assert from 'node:assert/strict';
import {memoirFrameGate} from './memoir-frame.mjs';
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
