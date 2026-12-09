import {test} from 'node:test';
import assert from 'node:assert/strict';
import {closeKissPhase,closeKissPlacement,acceptedCloseKiss} from './close-kiss.mjs';
import {createGreeting} from './greeting.mjs';
import {offeredCompanionVisual} from './companion-performance.mjs';
test('only an explicit valid invitation can signal acceptance, never a line of text or the fair-weather visual menu',()=>{
 for(const reply of [{speech:'可以'},null,{visual:'blowKiss'},{visual:''},{quiet:true}])assert(!acceptedCloseKiss(reply));
 assert(acceptedCloseKiss({visual:'closeKiss'}));
 assert.equal(offeredCompanionVisual(['closeKiss'],'closeKiss'),null);
});
test('both actors move into verified approach space before contact and return before releasing input ownership',()=>{
 const player={x:0,y:0,z:0},companion={x:1.7,y:0,z:0},ground={clearLine:()=>true,heightAt:()=>0};
 const plan=closeKissPlacement(player,companion,ground);
 assert(plan&&plan.advance>.5&&plan.advance<.54);
 assert(!closeKissPlacement(player,{...companion,moving:true},ground));
 assert(!closeKissPlacement(player,companion,{...ground,clearLine:()=>false}));
 assert(!closeKissPlacement(player,companion,{...ground,heightAt:()=>.16}));
 assert(closeKissPhase(.60).walk>.5&&!closeKissPhase(.60).contact);
 assert(closeKissPhase(1.82).contact&&closeKissPhase(1.82).lean>.99);
 assert.equal(closeKissPhase(3.65),null);
 const g=createGreeting();assert(g.begin('player','closeKiss',{player,companion},()=>true));
 assert.equal(g.step({player:{...player,moving:true},companion},true,.03),null);
});
