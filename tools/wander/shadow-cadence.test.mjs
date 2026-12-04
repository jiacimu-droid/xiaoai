import assert from 'node:assert/strict';
import test from 'node:test';
import {createShadowCadence} from './shadow-cadence.mjs';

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
