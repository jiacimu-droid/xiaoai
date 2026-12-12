import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {SHOP,readShop,shopHistory} from './corner-shop.mjs';
import {MEAL,mealAt,beginMealRecord,finishMealRecord,prepareKelpRecipe,prepareMealRecipe,pendingHomeMeal} from './home-meal.mjs';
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
 const doc={hidden:false,body:{dataset:{},append(){}},addEventListener(){},querySelector:()=>({append(){},prepend(){}}),
  createElement:()=>({append(){},setAttribute(){},set id(v){buttons.set(v,this)}})};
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

test('the kelp recipe persists only correct steps at the actual desk and uses the paid meal once',()=>{
 const legacy={version:1,choice:'kelp',stage:'home'},st=storage(legacy);
 assert.equal(prepareKelpRecipe(st,meal,'sesame',true),null);
 assert.equal(prepareKelpRecipe(st,pickup,'sesame',false),null);
 assert.equal(prepareKelpRecipe(st,pickup,'nori',true),null);
 assert.equal(prepareKelpRecipe(st,pickup,'sauce',true),null);
 assert.deepEqual(readShop(st.getItem()),legacy);
 assert.equal(prepareKelpRecipe(st,pickup,'sesame',true).garnish,'mixed');
 assert.equal(readShop(st.getItem()).version,2);
 assert.equal(shopHistory(readShop(st.getItem())).visits,1);
 assert.equal(beginMealRecord(st,pickup,true),null);
 assert.equal(prepareKelpRecipe(st,pickup,'sesame',true),null);
 assert.throws(()=>prepareKelpRecipe({...st,setItem(){throw Error('disk');}},pickup,'nori',true),/disk/);
 assert.equal(readShop(st.getItem()).garnish,'mixed');
 assert.equal(prepareKelpRecipe(st,pickup,'nori',true).garnish,'wrapped');
 assert.equal(prepareKelpRecipe(st,pickup,'nori',true),null);
 assert.equal(beginMealRecord(st,pickup,true).garnish,'wrapped');
 const art=buildHomeMeal(T);art.set(readShop(st.getItem()));
 for(const part of Object.values(art.parts))assert(part.getObjectByName('SesameOnPortion').visible);
 assert.equal(finishMealRecord(st,meal,3,{...token(3),mealId:1},false),null);
 assert.equal(shopHistory(readShop(st.getItem())).cookedSharedMeals,undefined);
 const eaten=finishMealRecord(st,meal,3,{...token(3),mealId:1},true);
 assert.equal(eaten.cookedSharedMeals,1);assert.equal(eaten.sharedMeals,1);
 assert.equal(finishMealRecord(st,meal,3,{...token(3),mealId:1},true),null);
 assert.equal(shopHistory(readShop(st.getItem())).cookedSharedMeals,1);
 art.set(eaten);assert(!art.parts.player.visible&&!art.parts.companion.visible);art.dispose();
 assert.equal(prepareKelpRecipe(storage({...legacy,choice:'salmon'}),pickup,'sesame',true),null);
});

test('salmon kitchen route survives interruption, renders its own garnish and only counts a finished shared meal',()=>{
 const ready={version:2,choice:'salmon',stage:'home',visits:2,brought:2,first:'kelp',sharedMeals:1,
  firstShared:'kelp',lastShared:'kelp',cookedSharedMeals:1};
 const st=storage(ready);
 const season=(id,view=pickup)=>prepareMealRecipe(st,view,'salmon',id,true);
 assert.equal(season('chive'),null);
 assert.equal(season('yuzu',meal),null);
 assert.equal(season('sesame'),null);
 assert.deepEqual(readShop(st.getItem()),ready);
 assert.equal(season('yuzu').garnish,'brushed');
 assert.equal(beginMealRecord(st,pickup,true),null);
 assert.throws(()=>prepareMealRecipe({...st,setItem(){throw Error('quota');}},pickup,'salmon','chive',true),/quota/);
 assert.equal(readShop(st.getItem()).garnish,'brushed');
 assert.equal(season('chive').garnish,'citrus');
 const plate=beginMealRecord(st,pickup,true),art=buildHomeMeal(T);art.set(plate);
 assert(Object.values(art.parts).every(p=>p.getObjectByName('YuzuAndChiveOnPortion').visible&&
  !p.getObjectByName('SesameOnPortion').visible));
 const wrong={...token(3,'salmon'),mealId:2,garnish:null};
 assert.equal(finishMealRecord(st,meal,3,wrong,true),null);
 const proof={...wrong,garnish:'citrus'};
 assert.equal(finishMealRecord(st,meal,3,{...proof,rendered:false},true),null);
 assert.equal(finishMealRecord(st,meal,3,proof,true).citrusSharedMeals,1);
 assert.equal(finishMealRecord(st,meal,3,proof,true),null);
 const history=shopHistory(readShop(st.getItem()));
 assert.deepEqual([history.visits,history.sharedMeals,history.cookedSharedMeals,history.citrusSharedMeals],[2,2,1,1]);
 assert.equal(readShop(JSON.stringify({...readShop(st.getItem()),citrusSharedMeals:2})).stage,'empty');
 art.dispose();
});
test('a saved unfinished dish resumes at its actual cooking or plate position without changing storage',()=>{
 const plans=[['home',0,null,'whole',SHOP.points.home.id],['home',0,'mixed','recipe',SHOP.points.home.id],
  ['plated',0,null,'shared',MEAL.player.id],['plated',1,null,'guest',MEAL.player.id],
  ['plated',2,null,'player',MEAL.player.id]];
 const ids=new Set();
 for(const [stage,bites,garnish,step,node] of plans){
  const record={...readShop('{"version":1,"choice":"kelp","stage":"home"}'),stage,bites,garnish};
  Object.freeze(record);
  const plan=pendingHomeMeal(record);ids.add(plan.id);
  assert.equal(plan.name,'昆布饭团');assert.equal(plan.node,node);assert.equal(plan.step,step);
 }
 assert.equal(ids.size,plans.length);
 for(const stage of ['empty','selected','bag','eaten']){
  assert.equal(pendingHomeMeal({stage,choice:'kelp'}),null);
 }
 assert.equal(pendingHomeMeal({stage:'plated',bites:3,choice:'kelp'}),null);
});

test('ray picks only available physical plates and never an already eaten portion',()=>{
 const art=buildHomeMeal(T),camera=new T.PerspectiveCamera(46,1,.05,10);
 const aim=owner=>{
  const p=MEAL.plates[owner];
  camera.position.set(p.x+.13,p.y+.46,p.z-.28);camera.lookAt(p.x,p.y-.02,p.z+.027);
  camera.updateMatrixWorld();art.group.updateMatrixWorld(true);
 };
 art.set({stage:'plated',bites:0});art.frame(meal.player);
 aim('player');assert.equal(art.pick(camera,0,0),'player');assert.equal(art.pick(camera,-.8,-.8),null);
 aim('companion');assert.equal(art.pick(camera,0,0),'companion');
 art.set({stage:'plated',bites:1});aim('player');assert.equal(art.pick(camera,0,0),null);
 art.frame({x:0,z:0});aim('companion');assert.equal(art.pick(camera,0,0),null);
 art.dispose();
});
test('either empty serving can remain on the table until the finished meal is explicitly cleared',async()=>{
 const {clearMealDishes}=await import('./home-meal.mjs');
 const old={version:1,choice:'kelp',stage:'eaten',bites:3,shared:true};
 const st=storage(old),art=buildHomeMeal(T);
 assert.equal(clearMealDishes(st,{...meal,player:pickup.player},old,true),null);
 assert.equal(clearMealDishes(st,meal,{...old,choice:'salmon'},true),null);
 assert.equal(clearMealDishes(st,meal,old,false),null);
 assert.throws(()=>clearMealDishes({...st,setItem(){throw new Error('denied');}},meal,old,true),/denied/);
 assert.deepEqual(readShop(st.getItem()),old);
 const {x,y,z}=MEAL.plates.player,camera=new T.PerspectiveCamera(44,1,.01,20);
 camera.position.set(x+.13,y+.46,z-.28);camera.lookAt(x,y-.02,z+.027);camera.updateMatrixWorld();
 art.set(old);art.frame(meal.player);art.group.updateMatrixWorld(true);
 assert.equal(art.pick(camera,0,0,true),'player');
 assert.equal(art.pick(camera,0,0),null);
 const cleared=clearMealDishes(st,meal,old,true);
 assert.deepEqual(readShop(st.getItem()),{...old,cleared:true});
 assert.deepEqual(shopHistory(cleared),shopHistory(old));
 assert.equal(clearMealDishes(st,meal,old,true),null);
 art.set(readShop(st.getItem()));
 assert.equal(art.pick(camera,0,0,true),null);
 art.dispose();
 const partial={...old,stage:'plated',bites:1,shared:false};
 assert.equal(clearMealDishes(storage(partial),meal,old,true),null);
});
