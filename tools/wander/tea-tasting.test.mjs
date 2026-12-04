import {TASTING_ACTIONS,teaOrderResult} from './tea-tasting.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../live2d/node_modules/three/build/three.module.js';
import {TEA_BOOK,TEAS,parseTeaBook,writeTeaTasting,teaPair,teaPairKey} from './tea-tasting.mjs';
import {colorTeaCups,teaCupObjects} from './tea-cup-pose.mjs';
const pair={player:'matcha',companion:'blossom'};
const evt={id:15,shared:true,completed:true};
function fakeStore(){
 const data=new Map();let writes=0;
 return {getItem:k=>data.get(k),setItem(k,v){data.set(k,v);writes++;},count:()=>writes};
}
test('only the matching completed shared gesture unlocks a tea recipe',()=>{
 const storage=fakeStore();const p={id:15,shared:true,tasting:pair};
 for(const bad of [{id:16},{completed:false},{shared:false}])
  assert.equal(writeTeaTasting(storage,p,{...evt,...bad}),null);
 assert.equal(writeTeaTasting(storage,{...p,shared:false},evt),null);
 assert.equal(writeTeaTasting(storage,{...p,tasting:{...pair,player:'__proto__'}},evt),null);
 assert.equal(storage.count(),0);
 assert.deepEqual(writeTeaTasting(storage,p,evt),{added:true,book:{version:1,recipes:['blossom+matcha'],last:pair}});
 assert.equal(writeTeaTasting(storage,p,evt).added,false);
 assert.equal(storage.count(),1);
 assert.equal(writeTeaTasting(storage,{...p,tasting:{player:'blossom',companion:'matcha'}},evt).added,false);
 assert.equal(storage.count(),2,'same combination, but tabletop still follows which person drank which tea');
 assert.deepEqual(parseTeaBook(storage.getItem(TEA_BOOK)).recipes,['blossom+matcha']);
});
test('all six unordered pairs are collected once, corrupted entries are ignored, failed saves are not acknowledged',()=>{
 const storage=fakeStore(),ids=Object.keys(TEAS);let count=0;
 for(const player of ids)for(const companion of ids)
  if(writeTeaTasting(storage,{id:15,shared:true,tasting:{player,companion}},evt).added)count++;
 assert.equal(count,6);
 assert.equal(parseTeaBook(storage.getItem(TEA_BOOK)).recipes.length,6);
 assert.equal(teaPair({player:'toString',companion:'matcha'}),null);
 assert.equal(teaPairKey(pair),'blossom+matcha');
 assert.deepEqual(parseTeaBook('{"version":1,"recipes":["fake"],"last":null}').recipes,[]);
 assert.throws(()=>writeTeaTasting({getItem:()=>null,setItem(){throw Error('full');}},
     {id:15,shared:true,tasting:pair},evt),/full/);
});
test('distinct tea surfaces are attached inside their own physical cups and can be restored',()=>{
 const scene=new THREE.Group();
 for(const [name,x] of [['Tea_cup',-44.64],['Tea_cup001',-43.96]]){
  const obj=new THREE.Mesh(new THREE.CylinderGeometry(.044,.028,.072,24).translate(0,.036,0),new THREE.MeshStandardMaterial());
  obj.name=name;obj.position.set(x,.692,-1.33);scene.add(obj);
 }
 const spots={player:{spot:{x:-45.27,z:-1.44}},companion:{spot:{x:-43.31,z:-1.45}}};
 const res=teaCupObjects(THREE,scene,spots);
 assert.ok(res);
 assert.ok(!res.player.surface.visible);
 colorTeaCups(res,pair);
 assert.equal(res.player.surface.parent,res.player.o);
 assert.equal(res.companion.surface.parent,res.companion.o);
 assert.equal(res.player.surface.material.color.getHex(),TEAS.matcha.color);
 assert.equal(res.companion.surface.material.color.getHex(),TEAS.blossom.color);
 assert.ok(res.player.surface.position.y<.072);
 colorTeaCups(res,null);assert.ok(!res.player.surface.visible);
});



test('the role picks a bounded tea or declines without changing the player cup',()=>{
 assert.deepEqual(TASTING_ACTIONS.map(a=>a.id),['wait','tea_hojicha','tea_matcha','tea_blossom']);
 for(const tea of ['hojicha','matcha','blossom']){
  assert.deepEqual(teaOrderResult('hojicha',{actionId:'tea_'+tea}),{kind:'drink',pair:{player:'hojicha',companion:tea}});
 }
 assert.deepEqual(teaOrderResult('hojicha',{actionId:'wait'}),{kind:'declined'});
 for(const actionId of ['teacup','tea_water','constructor','__proto__',null,{},'wait '])assert.equal(teaOrderResult('hojicha',{actionId}),null);
 assert.equal(teaOrderResult('water',{actionId:'tea_hojicha'}),null);
});


test('after a refusal the player can use their own chosen tea without pretending the other drank',()=>{
 const cup=()=>({surface:new THREE.Mesh(new THREE.CircleGeometry(.04),new THREE.MeshStandardMaterial())});
 const cups={player:cup(),companion:cup()};
 colorTeaCups(cups,{solo:true,player:'matcha'});
 assert.equal(cups.player.surface.material.color.getHex(),TEAS.matcha.color);
 assert.equal(cups.player.surface.visible,true);assert.equal(cups.companion.surface.visible,false);
 colorTeaCups(cups,{solo:true,player:'constructor'});
 assert.equal(cups.player.surface.visible,false);assert.equal(cups.companion.surface.visible,false);
});
