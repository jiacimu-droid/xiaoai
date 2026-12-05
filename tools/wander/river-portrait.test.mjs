import test from 'node:test';
import assert from 'node:assert/strict';
import {RIVER_BENCH} from './river-bench.mjs';
import {RIVER_PHOTO_KEY,SOFA_PHOTO_KEY,riverPortraitFrame,sofaPortraitFrame} from './river-portrait.mjs';
import {PHOTO_KEY} from './street-photo.mjs';

const seated={ready:true,teaSeat:{site:'river',kind:'seated',fold:1}};
const actor=role=>({...RIVER_BENCH.focus[role],target:null,moving:false});
const pair={player:actor('player'),companion:actor('companion')};
test('the riverside portrait keeps an independent photo slot and a camera in front of both seats',()=>{
 assert.notEqual(RIVER_PHOTO_KEY,PHOTO_KEY);
 const shot=riverPortraitFrame(pair,seated);
 assert.equal(shot.riverSeated,true);assert(shot.eye.x>pair.player.x+3);
 assert(shot.aim.z>pair.player.z&&shot.aim.z<pair.companion.z);
});
test('standing, rising, a model still travelling, wrong seat or renderer recovery cannot create a river portrait',()=>{
 for(const s of [{...seated,recovering:true},{...seated,ready:false},
  ...['idle','rising','lowering'].map(kind=>({...seated,teaSeat:{...seated.teaSeat,kind}})),
  {...seated,teaSeat:{...seated.teaSeat,site:'tea'}},
 ])assert.equal(riverPortraitFrame(pair,s),null);
 for(const actor of [{...pair.companion,moving:true},{...pair.companion,target:'river_bench_mate'},
  {...pair.companion,x:pair.player.x,z:pair.player.z},null])
  assert.equal(riverPortraitFrame({...pair,companion:actor},seated),null);
});

test('sofa photo has its own slot and requires two actual settled sofa positions',()=>{
 const plan={version:1,player:{spot:{x:-38.02,y:.05,z:14.58}},companion:{spot:{x:-38.02,y:.05,z:16.02}}};
 const a={player:{...plan.player.spot,moving:false,target:null},companion:{...plan.companion.spot,moving:false,target:null}};
 const state={ready:true,teaSeat:{site:'sofa',kind:'seated',fold:1}};
 const frame=sofaPortraitFrame(a,state,{homeSofaSeats:plan});
 assert.equal(frame.seatSite,'sofa');
 assert(frame.eye.x>a.player.x+3&&frame.aim.z>a.player.z&&frame.aim.z<a.companion.z);
 assert.equal(new Set([PHOTO_KEY,RIVER_PHOTO_KEY,SOFA_PHOTO_KEY]).size,3);
 assert.equal(sofaPortraitFrame(a,state,{}),null);
 assert.equal(sofaPortraitFrame(a,{...state,recovering:true},{homeSofaSeats:plan}),null);
 for(const teaSeat of [{site:'river',kind:'seated',fold:1},{site:'sofa',kind:'rising',fold:1},{site:'sofa',kind:'seated',fold:.8}])
  assert.equal(sofaPortraitFrame(a,{...state,teaSeat},{homeSofaSeats:plan}),null);
 assert.equal(sofaPortraitFrame({...a,companion:{...a.companion,x:NaN}},state,{homeSofaSeats:plan}),null);
 assert.equal(sofaPortraitFrame({...a,companion:{...a.player}},state,{homeSofaSeats:plan}),null);
});
