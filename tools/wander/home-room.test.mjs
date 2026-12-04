import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {HOME_KEY,HOME,readHome,inHome,homeAction,homeLayout} from './home-room.mjs';
import {createWalkSurface,createWanderWorld} from './world-core.mjs';
import {buildHomeRoom} from './home-room-scene.mjs';

function plan(){
 const x=-51.25,z=7,width=51,depth=145,step=.25;
 const cm=Array.from({length:width*depth},(_,n)=>{
  const px=x+n%width*step,pz=z+Math.floor(n/width)*step;
  return (px>=-47.23&&px<=-44.73&&pz>=7.25&&pz<=13.25||
   px>=-50.75&&px<=-42.25&&pz>=13.25&&pz<=32)?5:null;
 });
 return {riverWalk:true,nodes:[{id:'river_landing',x:-45.98,y:.05,z:12},{id:'river_path_1',x:-46.7,y:.05,z:16}],
  edges:[['river_landing','river_path_1']],spawn:{player:'river_landing',companion:'river_path_1'},chunks:[],
  terrain:{walkable:[[-48,-44,8,14]],riverSurvey:{x,z,width,depth,step,cm}}};
}
test('home is an additive branch with a surveyed passing lane and solid walls',()=>{
 const map=plan(),next=homeLayout(map),p=HOME.points;
 assert.equal(next.riverHome,true);assert.ok(!map.riverHome);
 assert.equal(homeLayout(next),next);
 const other=plan();other.terrain.riverSurvey.step=.33;assert.equal(homeLayout(other),other);
 const g=createWalkSurface(next.terrain);
 assert.equal(g.allowed(HOME.east-.12,10.54),false);
 assert.equal(g.allowed(HOME.west+.06,8.70),false);
 assert.equal(g.allowed(p.threshold.x,p.threshold.z),true);
 assert.equal(g.clearLine(p.porch,p.threshold),true);
 const w=createWanderWorld(next);
 const walk=(role,n)=>{
  assert.equal(w.command(role,{type:'move',node:n.id}),true);
  for(let i=0;i<1000;i++){w.tick(.036);const a=w.snapshot()[role];if(a.node===n.id&&!a.moving&&a.target===null)return;}
  assert.fail('never arrived: '+JSON.stringify(w.snapshot()[role]));
 };
 walk('companion',p.companion);walk('player',p.lamp);
 assert.equal(inHome(w.snapshot().player),true);
 assert.equal(inHome(w.snapshot().companion),true);
 const nextWorld=createWanderWorld(next,{savedCheckpoint:w.checkpoint()});
 assert.equal(nextWorld.snapshot().player.node,p.lamp.id);
 walk('player',p.branch);walk('companion',p.side);
 assert.equal(inHome(w.snapshot().player),false);
 assert.equal(inHome(w.snapshot().companion),false);
});
test('persist a lamp only from the actual switch, remember together only with the other avatar safely present',()=>{
 const p=HOME.points,stand=n=>({...n,moving:false,target:null});
 const a={player:stand(p.lamp),companion:stand(p.companion)};
 let raw=null;const storage={getItem:()=>raw,setItem(k,v){assert.equal(k,HOME_KEY);raw=v;}};
 assert.equal(homeAction({storage,view:a,chapter:3,ready:true}),null);
 assert.equal(homeAction({storage,view:a,chapter:4,ready:false}),null);
 assert.equal(homeAction({storage,view:{...a,player:stand(p.porch)},chapter:4,ready:true}),null);
 const lost={getItem:storage.getItem,setItem(){throw Error('denied');}};
 assert.throws(()=>homeAction({storage:lost,view:a,chapter:4,ready:true}),/denied/);assert.equal(raw,null);
 assert.deepEqual(homeAction({storage,view:{...a,companion:stand(p.porch)},chapter:4,ready:true}),
  {record:{version:1,shared:false,lit:true},firstShared:false});
 assert.deepEqual(homeAction({storage,view:a,chapter:4,ready:true}),
  {record:{version:1,shared:true,lit:false},firstShared:true});
 assert.deepEqual(readHome(raw),{version:1,shared:true,lit:false});
 assert.deepEqual(readHome('{"version":1,"shared":true,"lit":"on"}'),{version:1,shared:false,lit:false});
});

test('the light is attached to a real desk fixture, with roof cutaway only while inside',()=>{
 const home=buildHomeRoom(T),shade=home.group.getObjectByName('HutRoof'),light=home.group.children.find(o=>o.isPointLight);
 const root=new T.Scene();root.add(home.group);
 home.set(true);home.frame({player:HOME.points.porch});assert.equal(shade.visible,true);assert.equal(light.visible,false);
 home.frame({player:HOME.points.lamp});assert.equal(shade.visible,false);assert.equal(light.visible,true);
 home.set(false);home.frame({player:HOME.points.lamp});assert.equal(light.intensity,0);
 home.frame({player:HOME.points.porch});assert.equal(shade.visible,true);
 home.dispose();assert.equal(root.children.length,0);
});
