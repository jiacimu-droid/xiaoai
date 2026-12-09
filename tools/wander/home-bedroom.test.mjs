import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {createWalkSurface,createWanderWorld} from './world-core.mjs';
import {HOME,homeLayout} from './home-room.mjs';
import {BEDROOM as B,bedroomLayout,cabinFurnitureBlocks,changeBedroom,createBedroomRest,readBedroom} from './home-bedroom.mjs';
import {buildBedroom} from './home-bedroom-scene.mjs';
import {fitBedroomAvatar,poseBedroomRest} from './home-bed-pose.mjs';

function floorplan(){
 const x=-51.25,z=7,width=51,depth=145,step=.25;
 const cm=Array.from({length:width*depth},(_,n)=>{
  const px=x+n%width*step,pz=z+Math.floor(n/width)*step;
  return (px>=-47.23&&px<=-44.73&&pz>=7.25&&pz<=13.25||px>=-50.75&&px<=-42.25&&pz>=13.25&&pz<=32)?5:null;
 });
 return homeLayout({riverWalk:true,nodes:[{id:'river_landing',x:-45.98,y:.05,z:12},{id:'river_path_1',x:-46.7,y:.05,z:16}],
   edges:[['river_landing','river_path_1']],spawn:{player:'river_landing',companion:'river_path_1'},chunks:[],
   terrain:{walkable:[[-48,-44,8,14]],riverSurvey:{x,z,width,depth,step,cm}}});
}
const stand=p=>({...p,moving:false,target:null});
test('the annex opens only the new connecting door and adds navigable bedroom floor beside two solid beds',()=>{
 const old=floorplan(),home=bedroomLayout(old);
 assert(home.bedroom);assert(!old.bedroom);assert.equal(bedroomLayout({...old,riverHome:false}).bedroom,undefined);
 const g=createWalkSurface(home.terrain);
 assert(g.clearLine(B.points.hall,B.points.door));
 assert(!createWalkSurface(old.terrain).allowed(B.west,10.4));
 assert(!g.allowed(B.west,9.0));
 assert(!g.allowed(-37,9.0));assert(!g.allowed(-37,11.7));
 assert(g.allowed(B.points.player.x,B.points.player.z));
 assert(g.allowed(B.points.companion.x,B.points.companion.z));
});
test('a single actual cabinet changes collision only after a legal write; failure and occupied slots do not move it',()=>{
 let raw=null,deny=false;
 const storage={getItem:()=>raw,setItem(_k,v){if(deny)throw Error('denied');raw=v;}};
 const v={player:stand(B.points.furnish),companion:stand(B.points.companion)};
 const [a,b,c,d]=B.slots.north;
 assert.equal(changeBedroom(storage,{slot:'north',view:{...v,companion:stand({x:(a+b)/2,z:(c+d)/2,y:.05})}}),null);
 deny=true;assert.throws(()=>changeBedroom(storage,{slot:'north',view:v}),/denied/);
 assert.equal(readBedroom(raw).cabinet,'south');
 deny=false;assert.equal(changeBedroom(storage,{slot:'north',view:v}).cabinet,'north');
 assert(cabinFurnitureBlocks(readBedroom(raw).cabinet,(a+b)/2,(c+d)/2));
 assert(!cabinFurnitureBlocks('south',(a+b)/2,(c+d)/2));
 const art=buildBedroom(T),furniture=art.group.getObjectByName('MoveableBedsideCabinet');
 const prior=furniture.position.z;art.set(readBedroom(raw).cabinet);
 assert.notEqual(furniture.position.z,prior);
 assert.equal(art.group.children.filter(o=>o.name==='MoveableBedsideCabinet').length,1);art.dispose();
});
test('rest is a reversible physical state at two distinct released standing waypoints',()=>{
 const rest=createBedroomRest(),v={player:stand(B.points.player),companion:stand(B.points.companion)};
 assert(!rest.toggle('player',{...v,player:v.companion}));
 assert(rest.toggle('player',v));assert(rest.toggle('companion',v));
 for(let i=0;i<7;i++)rest.step(v,.1);
 assert(!rest.complete());
 for(let i=0;i<5;i++)rest.step(v,.1);
 assert.equal(rest.complete(),3);assert(rest.stand('player'));
 for(let i=0;i<10;i++)rest.step(v,.1);
 assert.equal(rest.complete(),2);assert(!rest.busy('player'));
 rest.stand('companion',true);assert.equal(rest.complete(),0);
});
test('an appropriately sized avatar fits above the mattress and is not eligible if unusually tall',()=>{
 const root=new T.Group(),body=new T.Mesh(new T.BoxGeometry(.5,1.7,.42),new T.MeshBasicMaterial());
 root.add(body);body.position.y=.85;
 const fit=fitBedroomAvatar(T,root,0,'player');assert(fit);
 poseBedroomRest(T,{root,bedFit:fit},B.points.player,1);root.updateMatrixWorld(true);
 const q=new T.Box3().setFromObject(root,true);
 assert(q.min.y>B.bedTop);assert(q.min.x>B.footSouth[0]);assert(q.max.x<B.footSouth[1]);
 root.scale.setScalar(4);assert.equal(fitBedroomAvatar(T,root,0,'player'),null);
});

test('two avatars can clear the bedside bottleneck, and either cabinet placement keeps a real route',()=>{
 for(const slot of ['north','south']){
  const layout=bedroomLayout(floorplan()),surface=createWalkSurface(layout.terrain,(x,z)=>!cabinFurnitureBlocks(slot,x,z));
  // Along the bed edges, both widened lanes are physical wood, not wall/bed holes.
  for(const z of [9.83,11.05])assert(surface.clearLine({x:-38.65,z},{x:-36.1,z}));
  assert(!surface.allowed(-37,9.16));
  assert(!surface.allowed(-37,11.95));
  assert(surface.clearLine({x:-39.6,z:9.80},{x:-38.68,z:9.80}));
  const world=createWanderWorld({...layout,spawn:{player:B.points.mid.id,companion:B.points.companion.id}},
   {extraPermit:(x,z)=>!cabinFurnitureBlocks(slot,x,z)});
  assert(world.command('companion',{type:'wait'}));
  assert(world.command('companion',{type:'move',node:B.points.pulloutNorth.id,requireClear:true}));
  for(let i=0;i<80;i++){
   world.tick(.05);
   const {player,companion}=world.snapshot();
   assert(surface.allowed(companion.x,companion.z),'path stays on actual free floor');
   assert(Math.hypot(player.x-companion.x,player.z-companion.z)>=.7999,'does not phase through the other body');
  }
  assert.equal(world.snapshot().companion.node,B.points.pulloutNorth.id);
  assert(world.command('player',{type:'move',node:B.points.window.id,requireClear:true}));
  for(let i=0;i<100;i++)world.tick(.05);
  assert.equal(world.snapshot().player.node,B.points.window.id);
 }
});

test('companion can rejoin the authored route around a corner after taking the joystick',()=>{
 const layout=bedroomLayout(floorplan()),permit=(x,z)=>!cabinFurnitureBlocks('south',x,z);
 const surface=createWalkSurface(layout.terrain,permit);
 const world=createWanderWorld({...layout,spawn:{player:B.points.entryFar.id,companion:B.points.hall.id}},{extraPermit:permit});
 const player=world.snapshot().player;
 assert(world.command('companion',{type:'drive',x:0,z:1}));
 for(let i=0;i<8;i++)world.tick(.05);
 world.command('companion',{type:'drive',x:0,z:0});
 world.tick(.05);
 assert(world.snapshot().companion.z>B.points.hall.z+.5);
 assert(world.command('companion',{type:'move',node:B.points.pulloutNorth.id,requireClear:true}));
 for(let i=0;i<150;i++){
  world.tick(.05);
  const {companion}=world.snapshot();
  assert(surface.allowed(companion.x,companion.z));
  assert(Math.hypot(player.x-companion.x,player.z-companion.z)>=.7999);
 }
 assert.equal(world.snapshot().companion.node,B.points.pulloutNorth.id);
 assert.deepEqual(world.snapshot().player,player);
});
