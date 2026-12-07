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

import {mountHomeMeal} from './home-meal-ui.mjs';
test('the frame does not read storage; actual shop events show the meal and invalidate a pending invitation',async()=>{
 const buttons=new Map(),st=storage({version:1,choice:'kelp',stage:'bag'});
 const doc={hidden:false,body:{dataset:{}},querySelector:()=>({append(){},prepend(){}}),
  createElement:()=>({set id(v){buttons.set(v,this)}})};
 let reads=0,started=0,finish;
 const raw=st.getItem;st.getItem=()=>{reads++;return raw()};
 const status={mealReady:true};
 const runtime={snapshot:()=>meal,status:()=>status,setHomeMeal(){},cancelHomeMeal(){},
  beginHomeMeal(){started++;return true;},routeMeters:()=>0};
 const ui=mountHomeMeal(doc,{runtime,storage:st,walk:()=>true,notice:()=>{},available:()=>true,
  selection:()=>({id:'role',name:'角色'}),recordChanged(){},
  request:()=>new Promise(r=>{finish=r})});
 const refresh=view=>ui.refresh({view,status,chapter:4,visible:true});
 for(let i=0;i<60;i++)refresh(meal);
 assert.equal(reads,1);
 const home={version:1,choice:'kelp',stage:'home'};
 ui.sync(home);
 refresh(pickup);
 assert.equal(buttons.get('homeMealMain').hidden,false);
 const plated={...home,stage:'plated',bites:0,shared:false};
 st.setItem(null,JSON.stringify(plated));ui.sync(plated);refresh(meal);
 const invitation=buttons.get('homeMealInvite').onclick();
 assert.ok(finish);
 const replaced={...plated,choice:'salmon'};
 st.setItem(null,JSON.stringify(replaced));ui.sync(replaced);
 finish({actionId:'homeMeal'});
 await invitation;
 assert.equal(started,0,'the old invitation does not apply to a replaced meal');
 assert.equal(ui.active(),false);
 assert.equal(reads,2);
});
