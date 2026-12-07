import assert from 'node:assert/strict';
import test from 'node:test';
import {createBedShadowMotion,createShadowCadence} from './shadow-cadence.mjs';

test('updates at motion edges, limits duplicate caster passes, settles without another frame',()=>{
 const next=createShadowCadence();
 const hits=Array.from({length:30},(_,i)=>next(1/30,{changing:true})?i:null).filter(x=>x!==null);
 assert.deepEqual(hits,[0,3,6,9,12,15,18,21,24,27]);
 assert.equal(next(1/30,{changing:false}),true);
 assert.equal(next(1/30,{changing:false}),false);
});
test('at low framerate still saves redundant passes and can immediately show a new chunk',()=>{
 const next=createShadowCadence();
 assert.equal(next(.1,{changing:true}),true);
 assert.equal(next(.1,{changing:true}),false);
 assert.equal(next(.1,{changing:true}),true);
 assert.equal(next(.025,{changing:true,urgent:true}),true);
 assert.equal(next(.1,{changing:true}),false);
 assert.equal(next(.025,{changing:false}),true);
 assert.equal(next(.025,{urgent:true}),true);
});
test('idle and invalid elapsed input cannot trigger unnecessary refreshes',()=>{
 const next=createShadowCadence();
 for(const dt of [0,-1,Infinity,NaN,.1,.5])assert.equal(next(dt),false);
 assert.equal(next(.033,{changing:true}),true);
 assert.equal(next(NaN,{changing:true}),false);
});

test('each bedside transition refreshes shadows, but resting still does not',()=>{
 const moved=createBedShadowMotion(),next=createShadowCadence(),dt=1/30;
 const frame=(p,c)=>next(dt,{changing:moved(p,c)});
 const settle=(p,c)=>{for(let n=0;n<30;n++)assert.equal(frame(p,c),false);};
 settle(0,0);
 let casts=0;
 for(let i=1;i<=26;i++)casts+=Number(frame(Math.min(1,i/25),0));
 assert(casts>=7&&casts<=10,'lie-down keeps the existing caster cadence');
 settle(1,0);
 assert.equal(frame(1,.04),true,'companion can begin while player remains still');
 // Reversing or abruptly clearing the bed pose also invalidates the map.
 frame(1,.08);
 assert.equal(moved(0,0),true);
 assert.equal(moved(0,0),false);
 assert.equal(frame(0,0),true,'capture the final standing pose');
 settle(0,0);
});
