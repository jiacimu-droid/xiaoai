import test from 'node:test';
import assert from 'node:assert/strict';
import {comicChoices,comicCue,comicPhase} from './comic-rehearsal.mjs';
import {createGreeting,greetingEligible} from './greeting.mjs';
import {offeredCompanionVisual} from './companion-performance.mjs';
const scene={player:{x:0,z:0,y:0,target:null},companion:{x:1.62,z:0,y:0,target:null}};
test('three synced cues delay the second actor, then cleanly release the paired scene',()=>{
 assert.equal(comicChoices.length,3);
 for(const [id] of comicChoices){
  const cue=comicCue(id),prepare=comicPhase(id,cue.tell),reaction=comicPhase(id,cue.impact+.21);
  assert(prepare.lead.weight>.9);assert.equal(prepare.reaction.weight,0);
  assert(reaction.reaction.weight>.80);assert.equal(comicPhase(id,cue.end),null);
  assert.equal(offeredCompanionVisual([id],id),null);
  const g=createGreeting();assert(g.begin('player',id,scene,()=>true));
  assert(g.step(scene,true,.10));assert.equal(g.step(scene,false,.08),null);
 }
 assert(comicPhase('comicTap',1.2).reaction.nod<0);
 assert(comicPhase('comicSweep',1.2).reaction.tilt>.25);
});
test('stopping, near distance, walls, target walks, or selecting the companion prevents a staged action',()=>{
 for(const [id] of comicChoices){
  assert(!greetingEligible(scene,'player',id,()=>false));
  assert(!greetingEligible({...scene,companion:{...scene.companion,x:1.30}},'player',id,()=>true));
  assert(!greetingEligible({...scene,companion:{...scene.companion,x:2.18}},'player',id,()=>true));
  assert(!greetingEligible(scene,'companion',id,()=>true));
  const g=createGreeting();assert(g.begin('player',id,scene,()=>true));
  assert.equal(g.step({...scene,companion:{...scene.companion,target:'away'}},true,.03),null);
 }
});
