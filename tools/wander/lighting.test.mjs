import test from 'node:test';
import assert from 'node:assert/strict';
import {lightLabels,lightNames,lightKey,validLight,savedLight,lightStudy,nextLight,lightBlend,advanceLight} from './lighting.mjs';
test('keep existing dusk unless a supported local lighting choice was saved',()=>{
 for(const bad of [undefined,null,'rain','__proto__',{},'']) {
  assert(!validLight(bad));assert.equal(savedLight(bad),'amber');assert.equal(lightStudy(bad),lightStudy('amber'));
 }
 assert.equal(lightStudy('amber').background,0x9faaca);
 assert.deepEqual(lightNames.map(nextLight),['amber','evening','daylight']);
 assert.equal(lightLabels.evening,'夜灯');assert.match(lightKey,/^wander-/);
 assert(lightStudy('daylight').lampI<lightStudy('amber').lampI&&lightStudy('amber').lampI<lightStudy('evening').lampI);
});
test('smooth and bounded visible-frame transition never jumps after pause',()=>{
 assert.deepEqual([-1,0,.5,1,8].map(lightBlend),[0,0,.5,1,1]);
 assert(advanceLight(0,200)<.05);
 assert.equal(advanceLight(.44,-10),.44);
 assert.equal(advanceLight(.44,NaN),.44);
 let p=0;for(let i=0;i<65;i++)p=advanceLight(p,1/30);
 assert.equal(p,1);
});
