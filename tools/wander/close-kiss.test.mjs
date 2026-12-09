import {test} from 'node:test';
import assert from 'node:assert/strict';
import {closeKissEnd,closeKissPhase,closeKissPlacement,acceptedCloseKiss,kissClearance} from './close-kiss.mjs';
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
 assert(plan&&plan.advance>.46&&plan.advance<.50&&Math.abs(plan.stagger)>.08);
 assert(!closeKissPlacement(player,{...companion,moving:true},ground));
 assert(!closeKissPlacement(player,companion,{...ground,clearLine:()=>false}));
 assert(!closeKissPlacement(player,companion,{...ground,heightAt:()=>.16}));
 assert(closeKissPhase(.60).walk>.5&&!closeKissPhase(.60).contact);
 assert(closeKissPhase(1.82).contact&&closeKissPhase(1.82).lean>.99);
 assert(closeKissPhase(2.38).contact&&closeKissPhase(2.38).meet>.99);
 assert.equal(closeKissPhase(closeKissEnd),null);
 const g=createGreeting();assert(g.begin('player','closeKiss',{player,companion},()=>true));
 assert.equal(g.step({player:{...player,moving:true},companion},true,.03),null);
});

test('a near lip anchor cannot certify a kiss if noses, heads, or bodies interpenetrate',()=>{
 const v=(x,y,z)=>({clone:()=>v(x,y,z),sub:o=>v(x-o.x,y-o.y,z-o.z),dot:o=>x*o.x+y*o.y+z*o.z,
  distanceTo:o=>Math.hypot(x-o.x,y-o.y,z-o.z),x,y,z});
 const a={lip:v(0,1.46,0),nose:v(.02,1.51,.03),skull:v(-.09,1.55,.03),shoulder:v(-.18,1.18,0),forward:v(1,0,0)};
 const b={lip:v(.028,1.46,0),nose:v(.022,1.51,-.024),skull:v(.13,1.55,-.03),shoulder:v(.16,1.22,0)};
 assert(kissClearance(a,b).clear);assert(kissClearance(a,b).near);
 for(const [key,bad] of [['nose',a.nose],['skull',a.skull],['shoulder',v(.05,1.22,0)],['lip',v(-.02,1.46,0)]]){
  const result=kissClearance(a,{...b,[key]:bad});
  assert(result.near,key);assert.equal(result.clear,false,key);
 }
 assert.equal(kissClearance(a,{...b,lip:v(.12,1.46,0)}).near,false);
});

test('both staggered approach paths must have a walkable surface and room from the walls',()=>{
 const a={x:0,y:0,z:0},b={x:1.65,y:0,z:0},ground={clearLine:()=>true,heightAt:()=>0};
 const plan=closeKissPlacement(a,b,ground);
 assert(plan&&Math.abs(plan.stagger)>=.08);
 assert.equal(closeKissPlacement(a,b,{...ground,clearLine:(_,end)=>Math.abs(end.z)<.07}),null);
});
