import test from 'node:test';
import assert from 'node:assert/strict';
import {createRecipeKeepsake,RECIPE_KEEPSAKE_KEY} from './recipe-keepsake.mjs';
import {SHOP_KEY} from './corner-shop.mjs';
const game=()=>{
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 return {data,storage,story:createRecipeKeepsake(storage),meal:row=>storage.setItem(SHOP_KEY,JSON.stringify(row))};
};
const oldMeal={version:1,stage:'eaten',choice:'kelp',garnish:'wrapped',bites:3,shared:true};
test('only an actual prepared shared meal can be discussed near the real shopkeeper',()=>{
 const g=game();
 g.meal({...oldMeal,garnish:undefined});assert.deepEqual(g.story.choices('xiaoyan'),[]);
 g.meal({...oldMeal,shared:false});assert.deepEqual(g.story.choices('xiaoyan'),[]);
 g.meal({...oldMeal,stage:'plated',bites:1,shared:false});assert.deepEqual(g.story.choices('xiaoyan'),[]);
 g.meal(oldMeal);
 assert.equal(g.story.talk('ximen','keepsake-kelp',true),null);
 assert.equal(g.story.talk('xiaoyan','keepsake-kelp',false),null);
 assert.equal(g.story.talk('xiaoyan','keepsake-salmon',true),null);
 assert.equal(g.data.has(RECIPE_KEEPSAKE_KEY),false);
 const before=g.storage.getItem(SHOP_KEY);
 assert.match(g.story.talk('xiaoyan','keepsake-kelp',true),/海苔最后/);
 assert.equal(g.story.talk('xiaoyan','keepsake-kelp',true),null);
 assert.equal(g.storage.getItem(SHOP_KEY),before);
 assert.equal(createRecipeKeepsake(g.storage).cards()[0].title,'芝麻昆布饭团');
});
test('older cooked counters unlock cards after later meals and keep original save on failure',()=>{
 const g=game();
 g.meal({version:2,stage:'bag',choice:'salmon',visits:3,brought:2,first:'kelp',sharedMeals:2,
  firstShared:'kelp',lastShared:'salmon',cookedSharedMeals:1,citrusSharedMeals:1});
 assert.equal(g.story.choices('xiaoyan').length,2);
 const set=g.storage.setItem;g.storage.setItem=()=>{throw new Error('storage full');};
 assert.throws(()=>g.story.talk('xiaoyan','keepsake-salmon',true),/storage full/);
 assert.deepEqual(g.story.cards(),[]);
 g.storage.setItem=set;
 assert.match(g.story.talk('xiaoyan','keepsake-salmon',true),/柚子酱油/);
 assert.match(g.story.talk('xiaoyan','keepsake-kelp',true),/抄给你/);
 assert.match(g.story.talk('xiaoyan','keepsake-again',true),/油渍/);
 assert.equal(createRecipeKeepsake(g.storage).cards().length,2);
 g.data.set(RECIPE_KEEPSAKE_KEY,'broken');assert.equal(g.story.talk('xiaoyan','keepsake-kelp',true),null);
 assert.equal(g.data.get(RECIPE_KEEPSAKE_KEY),'broken');
});
