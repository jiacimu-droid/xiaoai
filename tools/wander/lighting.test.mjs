import test from 'node:test';
import assert from 'node:assert/strict';
import {lightLabels,lightNames,lightKey,validLight,savedLight,lightStudy,nextLight,lightBlend,advanceLight,lightForMinute,phoneLight,readLightClock} from './lighting.mjs';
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

import {HOME} from './home-room.mjs';
import {BEDROOM,HOME_LOUNGE} from './home-bedroom.mjs';
import {cottageShelter,cottageDeskLight} from './lighting.mjs';
test('cottage entrance fades only on its actual door path and is reversible by position',()=>{
 const p=(x,z=10.41,y=HOME.floor)=>({x,y,z});
 const testAt=(q,inside=false)=>cottageShelter(q,HOME,BEDROOM,HOME_LOUNGE,inside);
 const samples=Array.from({length:74},(_,i)=>testAt(p(HOME.west-.70+i*.02),i>=44));
 assert.equal(samples[0],0);assert.equal(samples.at(-1),1);
 assert(samples.every((v,i)=>i===0||v>=samples[i-1]&&v-samples[i-1]<.024));
 assert(samples[34]>.43&&samples[34]<.53);
 assert.equal(testAt(p(HOME.west,9)),0);
 assert.equal(testAt(p(HOME.west,10.41,3)),0);
 assert.equal(cottageShelter(p(HOME.west),null,null,null,false),0);
 assert.equal(testAt(p(BEDROOM.west,10.42)),1);
 assert.equal(testAt(p(-33.67,HOME_LOUNGE.south)),1);
});

test('phone lighting follows local sun phases across sunrise, sunset and midnight',()=>{
 const windows=[0,329,330,419,420,1019,1020,1169,1170,1439];
 assert.deepEqual(windows.map(lightForMinute),['evening','evening','amber','amber','daylight','daylight','amber','amber','evening','evening']);
 for(const m of [-1,1440,NaN,7.1])assert.equal(lightForMinute(m),'amber');
 assert.equal(phoneLight(new Date(2026,11,6,12,30)),'daylight');
 assert.equal(phoneLight(new Date(2026,11,7,1,25)),'evening');
 assert(!readLightClock(null));assert(!readLightClock('true'));assert(readLightClock('phone'));
});

test('local desk lights fade both ways through real doors, not solid walls',()=>{
 const sample=(x,z,y=HOME.floor,bed=BEDROOM)=>cottageDeskLight({x,z,y},HOME,bed,x>=HOME.west+.07&&x<=HOME.east-.07);
 const sweep=(wall,sign,z)=>Array.from({length:110},(_,i)=>sample(wall+sign*(-.69+.01*i),z));
 for(const samples of [sweep(HOME.west,1,10.41),sweep(HOME.east,-1,10.42)]){
  assert.equal(samples[0],0);assert.equal(samples.at(-1),1);
  assert(samples.every((v,i)=>i===0||v>=samples[i-1]&&v-samples[i-1]<.015));
 }
 assert.equal(sample(HOME.west-.08,9.2),0);
 assert.equal(sample(HOME.west+.08,9.2),1);
 assert.equal(sample(HOME.east+.08,11.8),0);
 assert.equal(sample(HOME.east+.08,10.42,HOME.floor,null),0);
 assert.equal(sample(HOME.west+.05,10.41,3),0);
 assert.equal(sample(HOME.points.lamp.x,HOME.points.lamp.z),1);
});

import * as T from '../live2d/node_modules/three/build/three.module.js';
import {buildHomeRoom} from './home-room-scene.mjs';
test('actual desk and shelf fixtures use aperture without touching selection or room state',()=>{
 const room=buildHomeRoom(T,true);
 const reading=room.group.getObjectByName('WanderReadingLamp'),shelf=room.group.getObjectByName('WanderDeskNightLight');
 const frame=(x,z)=>room.frame({player:{x,y:HOME.floor,z}});
 room.set(true);room.setKeepsake({left:'lantern',lanternOn:true});
 frame(HOME.west-.25,10.41);
 assert(reading.visible&&reading.intensity>0&&reading.intensity<4.2);
 assert(shelf.visible&&Math.abs(shelf.intensity/1.2-reading.intensity/4.2)<1e-9);
 frame(HOME.west-.25,9.1);assert(!reading.visible&&!shelf.visible);
 frame(HOME.points.lamp.x,HOME.points.lamp.z);assert.equal(reading.intensity,4.2);assert.equal(shelf.intensity,1.2);
 room.set(false);frame(HOME.points.lamp.x,HOME.points.lamp.z);
 assert(!reading.visible&&shelf.visible&&room.showsKeepsake('left','lantern'));
 room.setKeepsake({left:'lantern',lanternOn:false});frame(HOME.west-.25,10.41);
 assert(!reading.visible&&!shelf.visible&&room.showsKeepsake('left','lantern'));
 room.dispose();
});

import {MALL,inMall,mallShelter} from './mall.mjs';
import {SHOP,inShop,cornerShopShelter} from './corner-shop.mjs';
import {RECORD,inRecordShop,recordShopShelter} from './record-shop.mjs';
test('real shop doors ramp light without leaking across the wall or to other floors',()=>{
 const locations=[
  [mallShelter,inMall,(depth,side=0,y=.05)=>({x:MALL.east-depth,z:23+side,y}),MALL.doorNorth-23],
  [cornerShopShelter,inShop,(depth,side=0,y=SHOP.floor)=>({x:(SHOP.doorWest+SHOP.doorEast)/2+side,z:SHOP.south+depth,y}),(SHOP.doorEast-SHOP.doorWest)/2],
  [recordShopShelter,inRecordShop,(depth,side=0,y=RECORD.floor)=>({x:(RECORD.doorWest+RECORD.doorEast)/2+side,z:RECORD.south+depth,y}),(RECORD.doorEast-RECORD.doorWest)/2],
 ];
 for(const [shelter,inside,at,width] of locations){
  const points=Array.from({length:101},(_,i)=>at(i*.02-1));
  const baseline=points.map(p=>Number(Boolean(inside(p)))),actual=points.map(p=>shelter(p));
  assert(baseline.some((v,i)=>i&&v-baseline[i-1]===1),'old indoor flag had a full jump');
  assert.equal(actual[0],0);assert.equal(actual.at(-1),1);
  assert(actual.every((v,i)=>!i||v>=actual[i-1]&&v-actual[i-1]<.019));
  assert(shelter(at(0))>.40&&shelter(at(0))<.52);
  assert.equal(shelter(at(-.10,width+.13)),0); // same facade, solid timber or glass
  assert.equal(shelter(at(0,0,2)),0);
  assert(shelter(at(-.10,width-.10))<shelter(at(-.10)));
  const retraced=[...points].reverse().map(p=>shelter(p));
  assert.deepEqual(retraced,[...actual].reverse(),'exit sees the same light at each point');
 }
});
