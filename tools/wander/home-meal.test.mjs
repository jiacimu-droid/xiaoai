import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {SHOP,readShop} from './corner-shop.mjs';
import {MEAL,mealAt,beginMealRecord,finishMealRecord} from './home-meal.mjs';
import {buildHomeMeal} from './home-meal-scene.mjs';

const park=n=>({...n,target:null,moving:false,node:n.id});
const meal={player:park(MEAL.player),companion:park(MEAL.companion)};
const pickup={...meal,player:park(SHOP.points.home)};
const token=(mask,choice='kelp',before=0,rendered=true)=>({mask,choice,before,rendered});
function storage(initial){
 let raw=JSON.stringify(initial);
 return {getItem:()=>raw,setItem(_k,v){raw=v;}};
}
test('one purchased snack is split atomically only when the real desk is reached',()=>{
 const st=storage({version:1,choice:'kelp',stage:'home'});
 assert.equal(beginMealRecord(st,meal,true),null);
 assert.equal(beginMealRecord(st,pickup,false),null);
 const plate=beginMealRecord(st,pickup,true);
 assert.deepEqual(plate,{version:1,choice:'kelp',stage:'plated',bites:0,shared:false});
 assert.equal(beginMealRecord(st,pickup,true),null);
});
test('a bite is not recorded before the correctly located body finishes its actual render sequence',()=>{
 const st=storage({version:1,choice:'kelp',stage:'plated',bites:0,shared:false});
 assert.equal(mealAt({...meal,player:{...meal.player,moving:true}}),2);
 assert.equal(finishMealRecord(st,meal,3,token(3,'kelp',0,false),true),null);
 assert.equal(finishMealRecord(st,{...meal,companion:pickup.player},3,token(3),true),null);
 assert.equal(finishMealRecord(st,meal,3,token(3,'salmon'),true),null);
 const solo=finishMealRecord(st,meal,1,token(1),true);
 assert.equal(solo.bites,1);assert.equal(solo.shared,false);
 assert.equal(finishMealRecord(st,meal,2,token(2),true),null);
 const later=finishMealRecord(st,meal,2,token(2,'kelp',1),true);
 assert.equal(later.stage,'eaten');assert.equal(later.shared,false);
});
test('storage denial restores both halves; the legitimate shared rendering is persisted once',()=>{
 const st=storage({version:1,choice:'kelp',stage:'plated',bites:0,shared:false});
 assert.throws(()=>finishMealRecord({...st,setItem(){throw Error('denied');}},meal,3,token(3),true),/denied/);
 assert.equal(readShop(st.getItem()).bites,0);
 const ready=finishMealRecord(st,meal,3,token(3),true);
 assert(ready.shared);assert.equal(ready.bites,3);
 assert.equal(finishMealRecord(st,meal,3,token(3),true),null);
 const art=buildHomeMeal(T);art.set(ready);
 assert.equal(Object.values(art.parts).filter(x=>x.visible).length,0);
 art.set({...ready,stage:'plated',bites:1,shared:false});assert(!art.parts.player.visible&&art.parts.companion.visible);
 art.dispose();
});
