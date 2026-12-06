import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {homeSceneFacts,createHomeSight} from './home-scene-facts.mjs';
import {buildHomeRoom} from './home-room-scene.mjs';
import {buildBedroom} from './home-bedroom-scene.mjs';
import {HOME} from './home-room.mjs';
const ready={study:true,bedroom:true,lounge:true};
const point=(x,z)=>({x,y:HOME.floor,z});

test('actual cottage geometry reveals real bed details in that room and framed art in the separate study',()=>{
 const study=buildHomeRoom(T,true),bedroom=buildBedroom(T),g=[study.group,bedroom.group];
 try{
  let view={player:point(-41,10.3),companion:point(-40.6,10.9)};
  study.frame(view);bedroom.frame(view.player);
  const a=homeSceneFacts({view,ready,clearRay:createHomeSight(T,g)});
  assert.match(a,/书房.*玩家也在这间房.*北墙挂着木相框，里面是叶子画/);
  assert.doesNotMatch(a,/木床|沙发|挂着一张合影/);
  const b=homeSceneFacts({view,ready,photo:true,clearRay:createHomeSight(T,g)});
  assert.match(b,/相框里挂着一张合影/);
  view={player:point(-36.7,10.4),companion:point(-37.45,10.4)};
  study.frame(view);bedroom.frame(view.player);
  const c=homeSceneFacts({view,ready,clearRay:createHomeSight(T,g)});
  assert.match(c,/卧室.*靛蓝被子木床.*灰绿被子木床/);
  assert.doesNotMatch(c,/相框|书桌/);
 }finally{study.dispose();bedroom.dispose();}
});

test('wall occlusion, not just Euclidean proximity, removes facts; unmounted rooms and outdoor sight add nothing',()=>{
 const study=buildHomeRoom(T,true);
 const opaque=new T.Mesh(new T.BoxGeometry(3,2.4,.17),new T.MeshBasicMaterial());
 opaque.position.set(-40.8,1.2,11.37);
 const view={player:point(-44.05,10.31),companion:point(-40.6,10.91)};
 study.frame(view);
 try{
  const open=homeSceneFacts({view,ready,clearRay:createHomeSight(T,[study.group])});
  assert.match(open,/玩家在附近，但不在这间房。.*相框/);
  const blocked=homeSceneFacts({view,ready,clearRay:createHomeSight(T,[study.group,opaque])});
  assert.match(blocked,/在河畔小屋/);assert.doesNotMatch(blocked,/相框|书桌/);
  assert.equal(homeSceneFacts({view,ready:{},clearRay:()=>true}),'');
  assert.equal(homeSceneFacts({view:{player:view.companion,companion:view.player},ready,clearRay:()=>true}),'');
 }finally{opaque.geometry.dispose();opaque.material.dispose();study.dispose();}
});
