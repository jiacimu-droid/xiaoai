import {test} from 'node:test';
import assert from 'node:assert/strict';
import {RIVER_BENCH} from './river-bench.mjs';
import {RIVER_STARS_KEY,STAR_RAYS,riverStarPick,riverStarStep,riverStarWindow,readRiverStars,saveRiverStars} from './river-stars.mjs';

const view=Object.fromEntries(Object.entries(RIVER_BENCH.focus).map(([role,p])=>[role,{...p,target:null,moving:false}]));
const seated={ready:true,teaSeat:{site:'river',kind:'seated',fold:1}};
test('only both bodies really seated on the river bench on a clear night can see the star puzzle',()=>{
 assert(riverStarWindow(view,seated,'evening','dry'));
 assert(!riverStarWindow(view,seated,'amber','dry'));
 assert(!riverStarWindow(view,seated,'evening','cloudy'));
 assert(!riverStarWindow(view,{...seated,recovering:true},'evening','dry'));
 assert(!riverStarWindow(view,{...seated,teaSeat:{...seated.teaSeat,fold:.85}},'evening','dry'));
 assert(!riverStarWindow({...view,companion:{...view.companion,x:view.companion.x+.5}},seated,'evening','dry'));
});
test('touch uses the nearest drawn star and ignores duplicate taps, air and hidden points',()=>{
 assert(riverStarPick([{x:20,y:20,visible:false},{x:23,y:20,visible:true}],20,20)===1);
 assert(riverStarPick([{x:20,y:20,visible:true}],50,20)===-1);
 assert.equal(riverStarStep(0,3),0);
 assert.equal(riverStarStep(1,2),0);
 assert.equal(riverStarStep(2,0),2);
 assert.deepEqual([0,1,2].map((x,i)=>riverStarStep(i,x)),[1,2,3]);
 assert(STAR_RAYS[0][1]<STAR_RAYS[1][1]&&STAR_RAYS[1][1]<STAR_RAYS[2][1]);
});
test('only a finished, valid sky view writes a discovery; failed or repeated writes never duplicate it',()=>{
 let raw=null,writes=0;
 const storage={getItem:key=>{assert.equal(key,RIVER_STARS_KEY);return raw;},setItem:(key,v)=>{assert.equal(key,RIVER_STARS_KEY);raw=v;writes++;}};
 assert(!saveRiverStars(storage,2,true));assert(!saveRiverStars(storage,3,false));
 assert.throws(()=>saveRiverStars({...storage,setItem(){throw Error('quota');}},3,true),/quota/);
 assert(!readRiverStars(raw));
 assert(saveRiverStars(storage,3,true));assert(saveRiverStars(storage,3,true));
 assert(readRiverStars(raw));assert.equal(writes,1);
});
