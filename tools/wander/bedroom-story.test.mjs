import assert from 'node:assert/strict';
import {test} from 'node:test';
import {BEDROOM,canOpenBedroomScene} from './home-bedroom.mjs';
const standing=p=>({...p,target:null,moving:false});
test('bedroom opening needs both people settled in the actual same room, not story progress',()=>{
 const good={player:standing(BEDROOM.points.player),companion:standing(BEDROOM.points.companion)};
 const room={ready:true,bedroomReady:true};
 assert.equal(canOpenBedroomScene(good,room),true);
 for(const companion of [BEDROOM.points.hall,BEDROOM.points.loungeNorth,
   {...good.companion,y:1.2}, {...good.companion,x:Infinity}, {...good.companion,x:BEDROOM.east-.10}]){
  assert.equal(canOpenBedroomScene({...good,companion:standing(companion)},room),false);
 }
 assert.equal(canOpenBedroomScene({...good,companion:{...good.companion,target:'other'}},room),false);
 assert.equal(canOpenBedroomScene({...good,player:{...good.player,moving:true}},room),false);
 for(const override of [{ready:false},{bedroomReady:false},{recovering:true},{restBusy:{player:true}},
  {handStatus:'walking'},{decoration:{}},{curtain:{}}]){
  assert.equal(canOpenBedroomScene(good,{...room,...override}),false);
 }
});
