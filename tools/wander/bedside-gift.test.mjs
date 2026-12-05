import test from 'node:test';
import assert from 'node:assert/strict';
import {GIFT_KEY,canEarnGift,changeGift,readGift} from './bedside-gift.mjs';
import {SHOP,SHOP_KEY,shopBalance} from './corner-shop.mjs';
import {BEDROOM,BEDROOM_KEY} from './home-bedroom.mjs';
const dinner='{"version":1,"choice":"salmon","stage":"home"}',bed='{"version":1,"cabinet":"north","rested":3,"ornament":true}';
const still=n=>({...n,moving:false,target:null});
const p={chapter:4,ready:true,loaded:['new_street_facades'],view:{player:still(SHOP.points.till)}};
const b={...p,loaded:[],view:{player:still(BEDROOM.points.furnish)}};
function state(finished=true){
 const d=new Map([[SHOP_KEY,finished?dinner:'{"version":1,"choice":"kelp","stage":"bag"}'],[BEDROOM_KEY,bed]]);
 const storage={getItem:k=>d.get(k)??null,setItem:(k,v)=>d.set(k,v)};
 const run=(action,over={},original=p)=>changeGift(storage,{...original,action,...over});
 return {d,storage,run};
}
test('return a real shopping trip before claiming a single reward at the actual counter',()=>{
 const s=state(false);
 assert.equal(canEarnGift(s.storage),false);assert.equal(s.run('claim',{style:'honey'}),null);
 s.d.set(SHOP_KEY,dinner);assert(canEarnGift(s.storage));
 for(const guard of [{view:{player:still(SHOP.points.aisle)}},{ready:false},{chapter:3},{loaded:[]},
   {view:{player:{...still(SHOP.points.till),y:1.2}}},{view:{player:{...still(SHOP.points.till),moving:true}}}]){
  assert.equal(s.run('claim',{style:'honey',...guard}),null);
 }
 const balance=shopBalance(s.storage);
 assert.deepEqual(s.run('claim',{style:'moss'}),{version:1,style:'moss',spot:'bag',lit:false});
 assert.equal(s.run('claim',{style:'honey'}),null);
 assert.equal(shopBalance(s.storage),balance);assert.equal(s.d.get(SHOP_KEY),dinner);assert.equal(s.d.get(BEDROOM_KEY),bed);
});
test('place, use, stow and place again as the same single object; only at the cabinet',()=>{
 const s=state();s.run('claim',{style:'honey'});
 assert.equal(s.run('place'),null);
 assert.equal(s.run('place',{view:{player:{...b.view.player,target:'bedroom_you'}}},b),null);
 assert.equal(s.run('toggle',{},b),null);
 const installed={version:1,style:'honey',spot:'cabinet',lit:true};
 assert.deepEqual(s.run('place',{},b),installed);
 assert.deepEqual(s.run('toggle',{},b),{...installed,lit:false});
 assert.deepEqual(readGift(s.storage.getItem(GIFT_KEY)),{...installed,lit:false});
 assert.deepEqual(s.run('stow',{},b),{...installed,spot:'bag',lit:false});
 assert.equal(s.run('claim',{style:'moss'}),null);
 assert.deepEqual(s.run('place',{},b),installed);
 assert.equal(s.d.get(BEDROOM_KEY),bed);
});
test('failed writes never change previous furniture, cookery or gift state',()=>{
 const s=state();s.run('claim',{style:'honey'});s.run('place',{},b);
 const previous=s.storage.getItem(GIFT_KEY);
 assert.throws(()=>changeGift({...s.storage,setItem(){throw Error('quota');}},{...b,action:'toggle'}),/quota/);
 assert.equal(s.storage.getItem(GIFT_KEY),previous);assert.equal(s.storage.getItem(BEDROOM_KEY),bed);
 s.d.set(GIFT_KEY,'damaged');
 assert.equal(s.run('claim',{style:'honey'}),null);assert.equal(s.d.get(GIFT_KEY),'damaged');
});
