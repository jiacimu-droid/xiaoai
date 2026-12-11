import test from 'node:test';
import assert from 'node:assert/strict';
import {roomBoom,westCameraApproach} from './room-camera.mjs';
import {MALL_ATELIER,atelierChaseEye,atelierEyeClear} from "./mall.mjs";

const box=(x,z,X,Z)=>[x,0,z,X,2.4,Z];
const boom=roomBoom([box(-2,0,-.76,.13),box(.76,0,2,.13),box(-2,2,2,2.12)]);

test('chase passes through the real door gap but clips on either jamb',()=>{
 assert.equal(boom(0,1.5,1,0,1.65,-2),1);
 for(const x of [-.9,.9]){
  const k=boom(x,1.5,1,x,1.65,-2);
  assert.ok(.13<1-3*k&&1-3*k<.32);
  assert.equal(boom(x,1.5,1,x,1.6,.5),1);
 }
});
test('nearest part wins with a fixed clearance, independent of render ordering',()=>{
 const a=box(-1,1,1,1.1), b=box(-1,3,1,3.1);
 for(const obs of [[a,b],[b,a]]){
  const k=roomBoom(obs)(0,1.5,0,0,1.5,4);
  assert.ok(Math.abs(k-.83/4)<1e-9);
 }
});
test('a safe desired view does not make the old-camera interpolation safe',()=>{
 assert.equal(boom(0,1.5,.5,0,1.5,-1.3),1);
 assert.ok(boom(0,1.5,.5,1.8,1.5,-.25)<1);
});
test('tangent, parallel, tiny and invalid segments leave the camera stable',()=>{
 assert.equal(boom(0,3,1,0,3,6),1);
 assert.equal(boom(0,1,1,0,1,1),1);
 assert.equal(boom(0,1,1,0,NaN,2),1);
 assert.equal(boom(0,1,1,0,1,1.5),1);
});

test('West Exit camera protects both sides of the validated doorway, not other packs or levels',()=>{
 const sign={id:'metro_mouth',x:122.625,y:.19,z:12.775};
 const hall={id:'metro_hall',url:'models/metro-hall.glb'};
 for(const p of [sign,{x:124.375,y:.25,z:11.725},{x:127.875,y:.28,z:13.475}])
  assert.equal(westCameraApproach(p,hall,sign),true);
 for(const p of [{x:114,y:.21,z:12.8},{x:125,y:1.02,z:12.8},{x:125,y:.31,z:18.23}])
  assert.equal(westCameraApproach(p,hall,sign),false);
 assert.equal(westCameraApproach(sign,{...hall,url:'models/other.glb'},sign),false);
 assert.equal(westCameraApproach(sign,hall,{...sign,x:128}),false);
});

test('atelier exit keeps the eye off the actor at the exact dividing-wall approach',()=>{
 const a=MALL_ATELIER,h=1.28;
 for(const x of [-75.65,-75.1,-74.72,-74.43,-74.05]){
  const p={x,y:.05,z:28.90};
  const q=atelierChaseEye(p,h,Math.PI/2,.25,2.55,{x:a.east-.69,z:p.z});
  assert.ok(atelierEyeClear(p,h,q.x,q.y,q.z),JSON.stringify({p,q}));
  assert.ok(Math.atan2(q.y-h,q.d)<=.251);
 }
});

test('atelier retains an unblocked orbit and keeps its shelf out of the low chase shot',()=>{
 const p={x:-78.2,y:.05,z:28.39},h=1.28;
 const clear=atelierChaseEye(p,h,Math.PI/2,.25,2.55);
 assert.ok(Math.abs(clear.x-(p.x+2.55*Math.cos(.25)))<1e-9);
 assert.equal(clear.z,p.z);
 assert.equal(atelierEyeClear(p,h,-79.31,1.55,28.5),false);
 const tight=atelierChaseEye(p,h,-Math.PI/2,.25,2.55,clear);
 assert.ok(atelierEyeClear(p,h,tight.x,tight.y,tight.z));
});
