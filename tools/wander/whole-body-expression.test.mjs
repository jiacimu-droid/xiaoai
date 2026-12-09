import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {expressionElbow} from './whole-body-expression.mjs';
import {gesturePhase,greetingEligible} from './greeting.mjs';
import {companionPerformance,offeredCompanionVisual} from './companion-performance.mjs';
import {companionMoodDelta} from './companion-blink.mjs';

const v=(x,y,z)=>new T.Vector3(x,y,z);
test('body performance solves a reachable elbow without stretching either bone',()=>{
 const shoulder=v(-.16,1.34,0);
 for(const dist of [.08,.28,.62]){
  const target=v(-.08,1.34+dist,.20);
  const p=expressionElbow(T,shoulder,target,.25,.21,v(-.8,-.6,.3));
  assert(p);
  assert(Math.abs(p.elbow.distanceTo(shoulder)-.25)<1e-9);
  assert(Math.abs(p.wrist.distanceTo(p.elbow)-.21)<1e-9);
  const outward=p.elbow.x-shoulder.x;assert(outward<.07);
 }
 assert.equal(expressionElbow(T,shoulder,shoulder,.25,.21,v(-.8,-.6,.3)),null);
});
test('cover laugh needs safe spacing; expressions are timed, visually distinct and opt-in',()=>{
 const p={player:{x:0,y:0,z:0},companion:{x:1,y:0,z:0}};
 assert(!greetingEligible(p,'player','coverLaugh',()=>true));
 p.companion.x=1.5;
 assert(greetingEligible(p,'player','coverLaugh',()=>true));
 assert(!greetingEligible(p,'player','coverLaugh',()=>false));
 assert(!greetingEligible(p,'companion','coverLaugh',()=>true));
 assert(gesturePhase('surprise',.19).weight>.9);
 assert.equal(companionPerformance('coverLaugh',2.75),null);
 assert(companionMoodDelta('surprise',.018,1.395,.128)<0);
 assert(companionMoodDelta('happy',.018,1.395,.128)>0);
 assert.equal(offeredCompanionVisual(['happy'],'coverLaugh'),null);
 assert.equal(offeredCompanionVisual(['coverLaugh'],'coverLaugh'),'coverLaugh');
});
