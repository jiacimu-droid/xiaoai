import test from 'node:test';
import assert from 'node:assert/strict';
import {indoorDirections} from './route-atlas.mjs';
const names={mall_lobby:'百货',record_foyer:'唱片铺',corner_shop_inside:'饭团店'};
const places=Object.entries(names).map(([id,name])=>({id,name}));
const p={x:-60,y:.05,z:20};
const path=length=>[{x:0,y:0,z:0},{x:length,y:0,z:0}];
test('street tip uses actual navigable length and excludes the shop you are standing in',()=>{
 const looked=[];
 const d=indoorDirections([...places,{id:'private_home'}],p,id=>{
  looked.push(id);return path(id==='record_foyer'?20:65);
 });
 assert.deepEqual(looked,['record_foyer','corner_shop_inside']);
 assert.equal(d.id,'record_foyer');
 assert.equal(d.length,20);
});
test('never promise a blocked or nonexistent interior or a zero-length walk',()=>{
 const street={x:80,y:.05,z:19};
 assert.equal(indoorDirections(places,street,id=>id==='mall_lobby'?path(0):null),null);
 assert.equal(indoorDirections(places,street,id=>id==='corner_shop_inside'?path(30):null).id,'corner_shop_inside');
});
