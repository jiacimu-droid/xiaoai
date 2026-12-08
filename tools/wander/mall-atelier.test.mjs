import test from 'node:test';
import assert from 'node:assert/strict';
import {riverLayout} from './river-walk.mjs';
import {createWalkSurface,createWanderWorld} from './world-core.mjs';
import {MALL,MALL_ATELIER as A,mallLayout,mallRoomAt,inMall,mallCounter} from './mall.mjs';
import {atlasPlaces} from './route-atlas.mjs';
import {miniMapLocation} from './minimap.mjs';

const pt=(x,z)=>({x,y:.05,z});
const tea={id:'tea_street',...pt(-45.98,6.87)},out={id:'side',...pt(-48,6.87)};
const plain={nodes:[tea,out],edges:[[tea.id,out.id]],spawn:{player:tea.id,companion:out.id},
 chunks:[{id:'tea_outside',url:'models/tea-outside.glb',minX:-60,maxX:-30,minZ:-4,maxZ:9}],
 terrain:{walkable:[[-51,-42,5,8.4]],obstacles:[]}};
const layout=mallLayout(riverLayout(plain));

test('workshop has an actual adjoining opening and solid walls and fixtures',()=>{
 assert.equal(layout.mallAtelier,true);assert.equal(mallLayout(layout),layout);assert.equal(mallLayout(plain),plain);
 const surface=createWalkSurface(layout.terrain);
 for(const p of [MALL.jewelry,pt(-63.5,28.9),pt(-72.5,28.9),A.entry,pt(-77,28.9),A.bench]){
  assert(surface.allowed(p.x,p.z));assert.equal(surface.heightAt(p.x,p.z),.05);
 }
 assert(surface.clearLine(pt(-72.5,28.9),A.entry));assert(surface.clearLine(A.entry,pt(-72.5,28.9)));
 assert(!surface.clearLine(pt(-73.45,26.8),pt(-74.55,26.8)));assert(!surface.clearLine(pt(-73.45,30.65),pt(-74.55,30.65)));
 assert(!surface.allowed(-78.2,27.2));assert(!surface.allowed(-79.50,29.2));assert(!surface.allowed(-81,29));
 assert.equal(mallRoomAt(A.bench),A);assert.equal(mallRoomAt(MALL.jewelry),MALL);assert(!inMall(pt(-78,23)));
 assert(!mallCounter({...A.bench,target:null,moving:false}));
});

test('map destination corresponds to the new room and old fronts are still reachable',()=>{
 const places=atlasPlaces(layout),pin=places.find(p=>p.id===A.bench.id);
 assert(pin);assert.equal(pin.indoorParent,MALL.lobby.id);
 assert.equal(miniMapLocation(A.entry,places).place,pin);
 assert.equal(miniMapLocation(A.bench,places).place,pin);
 assert.notEqual(miniMapLocation(MALL.jewelry,places).place,pin);
 assert(!atlasPlaces(plain).some(p=>p.id===A.bench.id));
 const w=createWanderWorld({...layout,spawn:{player:MALL.lobby.id,companion:MALL.fashion.id}});
 w.command('companion',{type:'wait'});
 for(const goal of [A.bench,MALL.lobby]){
  assert(w.command('player',{type:'move',node:goal.id,requireClear:true}));
  for(let i=0;i<1200&&w.snapshot().player.target!==null;i++)w.tick(1/30);
  assert.equal(w.snapshot().player.node,goal.id);
  assert(Math.hypot(w.snapshot().player.x-goal.x,w.snapshot().player.z-goal.z)<.09);
 }
});
