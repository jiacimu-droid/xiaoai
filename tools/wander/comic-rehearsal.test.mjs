import test from 'node:test';
import assert from 'node:assert/strict';
import {comicChoices,comicCue,comicPhase,comicPlacement} from './comic-rehearsal.mjs';
import {createGreeting,greetingEligible} from './greeting.mjs';
import {offeredCompanionVisual} from './companion-performance.mjs';
const scene={player:{x:0,z:0,y:0,target:null},companion:{x:1.62,z:0,y:0,target:null}};
const floor={heightAt:()=>0,clearLine:()=>true};
test('the bodies approach before the contact window; a miss never launches a reaction',()=>{
 for(const [id] of comicChoices){
  const cue=comicCue(id),s=comicPlacement(scene.player,scene.companion,id,floor);
  assert(s);assert(s.advance>1.15&&s.advance<1.24);
  assert(comicPhase(id,.67).close>.98);assert(comicPhase(id,cue.impact).impactOpen);
  assert.equal(comicPhase(id,cue.impact+.25).reaction.weight,0);
  assert(comicPhase(id,cue.impact+.31,cue.impact).reaction.weight>.85);
  assert.equal(comicPhase(id,cue.end,cue.impact),null);
  assert.equal(offeredCompanionVisual([id],id),null);
 }
 const knee=comicPhase('comicTap',1.31,1.1);assert(knee.body.crouch>.4&&knee.tip===0);
 const tap=comicPhase('comicTap',2.05,1.1);assert(tap.tip>1.2&&tap.slide>.85);
 const recover=comicPhase('comicTap',3.92,1.1);assert(recover.tip<.001&&recover.body.crouch>.25);
 assert.equal(comicPhase('comicSweep',1.7,1.1).tip,0);
});
test('walls, drops, an active route, or selecting the companion stop the local presentation',()=>{
 for(const [id] of comicChoices){
  assert(!comicPlacement(scene.player,scene.companion,id,{...floor,clearLine:(_,b)=>b.x<1.63}));
  assert(!comicPlacement(scene.player,scene.companion,id,{...floor,heightAt:()=>.20}));
  assert(!greetingEligible({...scene,companion:{...scene.companion,x:.7}},'player',id,()=>true));
  assert(!greetingEligible({...scene,companion:{...scene.companion,x:2.18}},'player',id,()=>true));
  assert(!greetingEligible(scene,'companion',id,()=>true));
  const g=createGreeting();assert(g.begin('player',id,scene,()=>true));
  assert.equal(g.step({...scene,companion:{...scene.companion,target:'away'}},true,.03),null);
 }
});

test('only a naturally finished miss is reported, never cancellation, repeat frames or contact',()=>{
 const g=createGreeting(),step=()=>g.step(scene,true,.1);
 assert(g.begin('player','comicTap',scene,()=>true));
 for(let i=0;i<20;i++)step();
 g.cancel();assert.equal(g.missSerial(),0);
 assert(g.begin('player','comicSweep',scene,()=>true));
 for(let i=0;i<30;i++)step();
 assert.equal(g.missSerial(),1);assert.equal(step(),null);assert.equal(g.missSerial(),1);
 assert(g.begin('player','comicTap',scene,()=>true));
 g.current().hitAt=1.06;
 for(let i=0;i<50;i++)step();
 assert.equal(g.missSerial(),1);
 assert(g.begin('player','comicPush',scene,()=>true));
 g.step(scene,false,.1);assert.equal(g.missSerial(),1);
 assert(g.begin('player','wave',scene,()=>true));
 for(let i=0;i<30;i++)step();
 assert.equal(g.missSerial(),1);
});
