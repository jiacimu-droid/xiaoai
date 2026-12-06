import test from 'node:test';
import assert from 'node:assert/strict';
import {miniMapLocation} from './minimap.mjs';
import {RECORD} from './record-shop.mjs';
import {SHOP} from './corner-shop.mjs';
import {atlasPlaces,indoorDirections} from './route-atlas.mjs';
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

test('the active pack alone exposes interior destinations; street location does not name a hidden booth',()=>{
 const nodes=[RECORD.points.foyer,RECORD.points.deck,SHOP.points.inside,SHOP.points.aisle,SHOP.points.till];
 const base={nodes,destinations:[{id:RECORD.points.deck.id,label:'唱机'}]};
 const places=atlasPlaces({...base,recordShop:true,cornerShop:true});
 assert.deepEqual(places.map(({id,indoorParent})=>[id,indoorParent]),[
  [nodes[0].id,undefined],[nodes[1].id,nodes[0].id],[nodes[2].id,undefined],[nodes[3].id,nodes[2].id],[nodes[4].id,nodes[2].id],
 ]);
 assert.equal(miniMapLocation({x:57.7,y:.1696,z:22.2},places).place.id,SHOP.points.inside.id);
 const limited=atlasPlaces({nodes,recordShop:false,cornerShop:false});
 assert.equal(limited.some(p=>p.indoorParent),false);
 assert.equal(atlasPlaces({nodes:[nodes[1],nodes[3],nodes[4]],recordShop:true,cornerShop:true}).length,0);
});
