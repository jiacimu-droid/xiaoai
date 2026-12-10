import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {homeSceneFacts,createHomeSight,createCottageSpeechBarrier} from './home-scene-facts.mjs';
import {buildHomeRoom} from './home-room-scene.mjs';
import {buildBedroom} from './home-bedroom-scene.mjs';
import {HOME} from './home-room.mjs';
import {buildRecordDeck} from "./record-deck-scene.mjs";
import {HOME_VINYL_LOUNGE} from "./home-vinyl.mjs";
const ready={study:true,bedroom:true,lounge:true};
const point=(x,z)=>({x,y:HOME.floor,z});

test('actual cottage geometry reveals real bed details in that room and framed art in the separate study',()=>{
 const study=buildHomeRoom(T,true),bedroom=buildBedroom(T),g=[study.group,bedroom.group];
 try{
  let view={player:point(-41,10.3),companion:point(-40.6,10.9)};
  study.frame(view);bedroom.frame(view.player);
  const a=homeSceneFacts({view,ready,clearRay:createHomeSight(T,g)});
  assert.match(a,/书房.*玩家也在这间房.*北墙挂着木相框，里面是叶子画/);
  assert.doesNotMatch(a,/木床|沙发|挂着一张照片/);
  const b=homeSceneFacts({view,ready,photo:true,clearRay:createHomeSight(T,g)});
  assert.match(b,/相框里挂着一张照片/);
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

test('cottage speech cannot cross the real walls or glass, but passes each doorway in either direction',()=>{
 const closed=createCottageSpeechBarrier({riverHome:true,bedroom:true,riverHomeLounge:true});
 const pairs=[
  [-44.14,11.89,-42.44,11.83,true], // old porch side against the study wall
  [-44.08,10.41,-42.83,10.41,false], // exterior doorway
  [-39.69,11.54,-37.80,10.96,true], // close across the study/bedroom partition
  [-40.69,10.24,-38.45,10.53,false], // actual open connector
  [-37.80,10.96,-37.45,13.45,true], // north bedroom wall
  [-33.67,10.97,-33.67,13.79,false], // actual lounge opening
  [-37.68,14.60,-39.92,14.60,true], // glass beside the sofa
  [-39.03,14.90,-38.5,15,true], // either side of wall thickness
  [-38.11,14.10,-35.95,16.58,false], // same room
  [-45.4,13,-43.68,12.73,false], // do not block street outside
 ];
 for(const [x,z,xx,zz,hit] of pairs){
  const p=point(x,z),q=point(xx,zz);
  assert.equal(closed({player:p,companion:q}),hit,[x,z,xx,zz].join(','));
  assert.equal(closed({player:q,companion:p}),hit,'reverse direction');
 }
 const old=createCottageSpeechBarrier({riverHome:true});
 assert(old({player:point(-40,10.4),companion:point(-38.3,10.4)}),'old house still had a closed east wall');
 assert(!createCottageSpeechBarrier()({player:point(-40,10.4),companion:point(-38.3,10.4)}));
});

test('companion sees current lamp and curtain state through actual cottage meshes, not unseen or unpainted props',()=>{
 const study=buildHomeRoom(T,true),bedroom=buildBedroom(T);
 const opaque=new T.Mesh(new T.BoxGeometry(3,2.4,.17),new T.MeshBasicMaterial());
 let view={player:point(-41.44,11.49),companion:point(-40.44,10.39)};
 const roomMeshes=[study.group,bedroom.group];
 const facts=(mounts=ready,meshes=roomMeshes)=>homeSceneFacts({view,ready:mounts,
  deskLamp:study.deskLampObservation(),window:bedroom.windowObservation(),clearRay:createHomeSight(T,meshes)});
 try{
  study.frame(view);
  assert.equal(bedroom.windowObservation(),null,'no rendered curtain yet');
  assert.match(facts(),/书桌上的台灯没开/);
  study.set(true);
  assert.match(facts(),/书桌上的台灯亮着/);
  opaque.position.set(-40.8,1.2,11.37);
  assert.doesNotMatch(facts(ready,[...roomMeshes,opaque]),/台灯/);
  view={player:point(-36.7,10.4),companion:point(-35.85,10.6)};
  study.frame(view);bedroom.frame(view.player);
  assert.match(facts(),/东侧窗帘拉着/);
  assert.doesNotMatch(facts(),/台灯/);
  bedroom.frame(view.player,false,null,.5);
  assert.match(facts(),/东侧窗帘半开着/);
  bedroom.frame(view.player,false,null,1);
  assert.match(facts(),/东侧窗帘拉开了/);
  opaque.position.set(-34,1.2,10.6);opaque.rotation.y=Math.PI/2;
  assert.doesNotMatch(facts(ready,[...roomMeshes,opaque]),/窗帘/);
  assert.equal(facts({study:true}),'','an older pack has no bedroom observation');
 }finally{opaque.geometry.dispose();opaque.material.dispose();study.dispose();bedroom.dispose();}
});

test('the West Exit ticket is seen only while it is physically displayed in the study',()=>{
 const study=buildHomeRoom(T,true),screen=new T.Mesh(new T.BoxGeometry(1.8,2,.04),new T.MeshBasicMaterial());
 let view={player:point(-41.44,11.49),companion:point(-40.44,10.39)};
 const report=(rooms=[study.group])=>homeSceneFacts({view,ready,stationTicket:study.ticketObservation(),clearRay:createHomeSight(T,rooms)});
 try{
  study.frame(view);
  assert.equal(study.ticketObservation(),null);
  assert.doesNotMatch(report(),/双人车票/);
  study.setTicket(true);
  assert.match(report(),/书桌右侧摆着西口站的双人车票/);
  screen.position.set(-40.75,1.13,11.78);
  assert.doesNotMatch(report([study.group,screen]),/双人车票/);
  view={...view,companion:point(-38.50,10.62)};
  assert.doesNotMatch(report(),/双人车票/);
  view={...view,companion:point(-40.44,10.39)};
  study.setTicket(false);
  assert.doesNotMatch(report(),/双人车票/);
 }finally{study.dispose();screen.geometry.dispose();screen.material.dispose();}
});


test('one ticket is observable through the lived-in lounge only while actually displayed there',()=>{
 const home=buildHomeRoom(T,true),bed=buildBedroom(T);
 let view={player:point(-37.16,16.6),companion:point(-36.82,16.34)};
 const report=()=>{
  home.frame(view);bed.frame(view.player);
  return homeSceneFacts({view,ready,stationTicket:home.ticketObservation(),shelfTicket:home.ticketObservation('lounge'),
   clearRay:createHomeSight(T,[home.group,bed.group])});
 };
 try{
  assert.doesNotMatch(report(),/车票/);
  home.setTicket('lounge');
  assert.match(report(),/客厅书架上摆着西口站的双人车票/);
  view={player:point(-41.44,11.49),companion:point(-40.44,10.39)};
  assert.doesNotMatch(report(),/车票/);
  home.setTicket('desk');assert.match(report(),/书桌右侧摆着西口站的双人车票/);
 }finally{home.dispose();bed.dispose();}
});

test('mounted lounge frame and turntable are visible facts, not stored inventory, media or overheard dialogue',()=>{
 const home=buildHomeRoom(T,true),bed=buildBedroom(T),
  deck=buildRecordDeck(T),occluder=new T.Mesh(new T.BoxGeometry(7,2.8,.14),new T.MeshBasicMaterial());
 let view={player:point(-36.98,14.46),companion:point(-36.5,16.6)};
 const p=HOME_VINYL_LOUNGE;
 deck.group.position.set(p.x,p.y,p.z);deck.group.scale.setScalar(p.scale);
 home.group.add(deck.group);
 const actual=[home.group,bed.group];
 const report=(vinyl,loungePhoto=false,rooms=actual)=>homeSceneFacts({view,ready,vinyl,loungePhoto,clearRay:createHomeSight(T,rooms)});
 const atDeck={room:'lounge',point:[p.x,p.y+.07,p.z],spinning:false};
 try{
  home.frame(view);bed.frame(view.player);
  assert.doesNotMatch(report(null),/唱机|照片/);
  assert.match(report(atDeck,true),/客厅书架的相框里摆着一张照片.*客厅茶几上摆着一台唱机/);
  assert.match(report({...atDeck,spinning:true}),/客厅茶几上的唱机转盘正在转动/);
  assert.doesNotMatch(report(atDeck,'unrendered'),/照片/);
  assert.doesNotMatch(report({...atDeck,point:[NaN,p.y,p.z]}),/唱机/);
  occluder.position.set(-36.5,1.1,16.05);
  assert.doesNotMatch(report(atDeck,true,[...actual,occluder]),/唱机/);
  occluder.position.z=16.92;
  assert.doesNotMatch(report(atDeck,true,[...actual,occluder]),/照片/);
  view={player:view.player,companion:point(-40.44,10.39)};
  assert.doesNotMatch(report(atDeck,true),/客厅茶几|客厅书架/);
  view={player:view.player,companion:point(-35.85,10.6)};
  assert.doesNotMatch(report(atDeck,true),/唱机|照片/);
 }finally{deck.dispose();home.dispose();bed.dispose();occluder.geometry.dispose();occluder.material.dispose();}
});
