import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reactionPhase,isWideReaction} from './reaction-poses.mjs';
import {companionPerformance,offeredCompanionVisual} from './companion-performance.mjs';
import {greetingEligible,gesturePhase} from './greeting.mjs';

test('new motions ramp from and return to neutral, with separately timed celebration pulses',()=>{
 for(const [id,end] of [['shy',2.60],['shrug',2.25],['cheer',2.55]]){
  assert.equal(reactionPhase(id,0).weight,0);
  assert.equal(reactionPhase(id,end).weight,0);
  assert.equal(gesturePhase(id,end-.06).weight<.06,true);
  assert.deepEqual(companionPerformance(id,.74),gesturePhase(id,.74));
  assert.equal(companionPerformance(id,end),null);
 }
 assert(reactionPhase('shy',.72).nod>0);
 assert(reactionPhase('cheer',.72).nod<0);
 assert(reactionPhase('shrug',.72).tilt>.12);
 assert(reactionPhase('cheer',.47).pulse>.35);
 assert.equal(reactionPhase('cheer',1.5).pulse,0);
 assert.equal(reactionPhase('wave',.05),null);
});
test('large gestures require space and own optional choice; nearby subtle gestures remain available',()=>{
 const view={player:{x:0,y:0,z:0},companion:{x:1,y:0,z:0}};
 assert(!greetingEligible(view,'player','cheer',()=>true));
 assert(!greetingEligible(view,'player','shrug',()=>true));
 assert(greetingEligible(view,'player','shy',()=>true));
 view.companion.x=1.6;
 assert(greetingEligible(view,'player','cheer',()=>true));
 assert(!greetingEligible(view,'player','cheer',()=>false));
 assert(!greetingEligible(view,'companion','cheer',()=>true));
 assert(isWideReaction('shrug'));assert(!isWideReaction('shy'));
 assert.equal(offeredCompanionVisual(['cheer'],'shy'),null);
 assert.equal(offeredCompanionVisual(['cheer'],'cheer'),'cheer');
});
