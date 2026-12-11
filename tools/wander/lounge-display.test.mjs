import test from 'node:test';
import assert from 'node:assert/strict';
import {ECONOMY_KEY,economyAction,readEconomy} from './neighborhood-economy.mjs';
import {HOME} from './home-room.mjs';
import {HOME_LOUNGE} from './home-bedroom.mjs';
import {buildHomeRoom} from './home-room-scene.mjs';
import * as THREE from '../live2d/node_modules/three/build/three.module.js';
import {LOUNGE_DISPLAY,atLoungeDisplay,loungeDisplayLook} from './lounge-display.mjs';

const idle=p=>({...p,target:null,moving:false});
const initial={version:1,coins:25,job:null,deliveries:2,owned:['lantern','windowPlant','vase'],display:'lantern',displayRight:'windowPlant',
 plantCare:{care:1,lastDay:20600}};
function storageWith(seed=initial){
 let data=JSON.stringify(seed);
 return {getItem:key=>key===ECONOMY_KEY?data:null,setItem(key,value){assert.equal(key,ECONOMY_KEY);data=value;}};
}
const player=idle(HOME_LOUNGE.points.aisle),desk=idle(HOME.points.lamp);
const put=(s,over={})=>economyAction(s,{action:'loungeDisplay',id:'windowPlant',player,loungeReady:true,homeReady:true,plantReady:true,today:20601,...over});

test('a single original flowerpot moves between the desk and lounge without resetting its growing history',()=>{
 const s=storageWith();
 assert.equal(put(s,{player:desk}),null);assert.equal(put(s,{player:{...player,moving:true}}),null);
 assert.equal(put(s,{loungeReady:false}),null);assert.equal(put(s,{plantReady:false}),null);
 assert.equal(put(s,{id:'brooch'}),null);assert.deepEqual(readEconomy(s),initial);
 const moved=put(s);
 assert.equal(moved.displayRight,undefined);assert.equal(moved.displayLounge,'windowPlant');
 assert.equal(moved.display,'lantern');assert.deepEqual(moved.plantCare,initial.plantCare);
 assert.equal(moved.coins,25);assert.equal(put(s,{id:'vase'}),null);
 assert.equal(put(s,{action:'waterPlant',player:desk}),null);
 assert.deepEqual(put(s,{action:'waterPlant'}).plantCare,{care:2,lastDay:20601});
 assert.equal(put(s,{action:'waterPlant'}),null);
 const back=put(s,{action:'display',slot:'right',player:desk});
 assert.equal(back.displayRight,'windowPlant');assert.equal(back.displayLounge,undefined);
 assert.deepEqual(back.plantCare,{care:2,lastDay:20601});assert.equal(back.display,'lantern');
});
test('vase shares a single position, refuses stale or unowned choices and preserves old data after a failed write',()=>{
 const s=storageWith({...initial,owned:['lantern','windowPlant']});
 assert.equal(put(s,{id:'vase'}),null);
 const t=storageWith(),before=t.getItem(ECONOMY_KEY);
 assert.throws(()=>put({...t,setItem(){throw Error('quota');}},{id:'vase'}),/quota/);
 assert.equal(t.getItem(ECONOMY_KEY),before);
 assert.equal(put(t,{id:'vase'}).displayLounge,'vase');
 assert.equal(put(t),null);
 assert.equal(put(t,{id:null}).displayLounge,undefined);
 assert.deepEqual(readEconomy(t),initial);
 const oldApk=storageWith({...initial,displayLounge:'windowPlant'}),oldBytes=oldApk.getItem(ECONOMY_KEY);
 assert.deepEqual(readEconomy(oldApk),initial);assert.equal(oldApk.getItem(ECONOMY_KEY),oldBytes);
});
test('table placement clears existing objects and the view avoids a partner blocking its line',()=>{
 assert(atLoungeDisplay(player));assert(!atLoungeDisplay({...player,y:2}));
 const [a,b,c,d]=HOME_LOUNGE.table,{x,y,z}=LOUNGE_DISPLAY;
 assert(x-.185>a&&x+.185<b&&z-.13>c&&z+.13<d);assert.equal(y,.58);
 for(const [cx,cz] of [[(a+b)/2-.30,(c+d)/2+.14],[(a+b)/2+.36,(c+d)/2-.14],[(a+b)/2-.055,(c+d)/2-.054]])
  assert(Math.hypot(x-cx,z-cz)>.30);
 const first=loungeDisplayLook({player,companion:desk});assert(first);assert(first.eye[0]>b);
 const midpoint=first.eye.map((n,i)=>(n+first.aim[i])/2);
 const companion=idle({x:midpoint[0],y:HOME_LOUNGE.floor,z:midpoint[2]});
 assert.equal(loungeDisplayLook({player,companion},first.side),null);
 assert.equal(loungeDisplayLook({player,companion}),null); // both close views shelter the object
 assert.equal(loungeDisplayLook({player:desk,companion}),null);
});

test('the one portable lamp can move with its saved power state, and can only be operated beside its actual slot',()=>{
 const s=storageWith(),power=(over={})=>put(s,{action:'lanternPower',id:'lantern',...over});
 assert.equal(power(),null);
 assert.equal(power({player:desk}).lanternOff,true);
 const table=put(s,{id:'lantern'});
 assert.equal(table.display,null);assert.equal(table.displayRight,'windowPlant');
 assert.equal(table.displayLounge,'lantern');assert.equal(table.coins,25);assert.equal(table.lanternOff,true);
 assert.equal(power({player:desk}),null);assert.equal(power({loungeReady:false}),null);
 assert.equal(power({player:{...player,moving:true}}),null);
 assert.equal(power({id:'vase'}),null);
 assert.equal(power().lanternOff,undefined);
 const moved=put(s,{action:'display',id:'lantern',slot:'left',player:desk});
 assert.equal(moved.display,'lantern');assert.equal(moved.displayLounge,undefined);
 assert.equal(moved.lanternOff,undefined);assert.deepEqual(readEconomy(s),moved);
});
test('the exact original light moves to the surveyed table and lights only the occupied room',()=>{
 const h=buildHomeRoom(THREE,true);
 try{
  const lamp=h.group.getObjectByName('WanderDeskNightLight'),stand=h.group.getObjectByName('WanderDeskItem-lantern');
  h.setKeepsake({left:'lantern'});h.frame({player:desk});
  assert(lamp.visible);assert(stand.visible);
  const original=lamp.getWorldPosition(new THREE.Vector3());
  h.setKeepsake({lounge:'lantern'});h.frame({player});
  assert(lamp.visible);assert(stand.visible);
  const x=lamp.getWorldPosition(new THREE.Vector3());
  assert(x.distanceTo(original)>1);
  assert(x.distanceTo(new THREE.Vector3(LOUNGE_DISPLAY.x,LOUNGE_DISPLAY.y+.18,LOUNGE_DISPLAY.z))<.00001);
  h.frame({player:desk});assert(!lamp.visible);
  h.setKeepsake({lounge:'lantern',lanternOn:false});h.frame({player});assert(!lamp.visible);assert(stand.visible);
  assert.equal(h.group.getObjectsByProperty('name','WanderDeskNightLight').length,1);
 }finally{h.dispose();}
});

test('furniture hit testing follows the visible original stand and rejects a miss or old slot',()=>{
 const room=buildHomeRoom(THREE,true),camera=new THREE.PerspectiveCamera(38,1.7,.10,100);
 function aim(point){
  camera.position.set(point.x+.8,point.y+.62,point.z+.42);
  camera.lookAt(point.x,point.y+.14,point.z);
 }
 try{
  const spot=HOME.displaySpots.left;
  room.setKeepsake({left:'lantern'});room.frame({player:desk});aim(spot);
  assert(room.pickDeskControl('left','lantern',camera,0,0));
  assert(!room.pickDeskControl('lounge','lantern',camera,0,0));
  assert(!room.pickDeskControl('left','lantern',camera,.98,.96));
  assert(!room.pickDeskControl('left','lantern',camera,2,0));
  room.setKeepsake({lounge:'lantern',lanternOn:false});room.frame({player});aim(LOUNGE_DISPLAY);
  assert(room.pickDeskControl('lounge','lantern',camera,0,0));
  assert(!room.pickDeskControl('left','lantern',camera,0,0));
  room.setKeepsake({lounge:'teaTray'});
  camera.lookAt(LOUNGE_DISPLAY.x,LOUNGE_DISPLAY.y+.037,LOUNGE_DISPLAY.z);
  assert(room.pickDeskControl('lounge','teaTray',camera,0,0));
  assert(!room.pickDeskControl('lounge','lantern',camera,0,0));
  room.frame({player:{x:0,y:.05,z:0}});
  assert(!room.pickDeskControl('lounge','teaTray',camera,0,0));
 }finally{room.dispose();}
});
