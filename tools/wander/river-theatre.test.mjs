import test from 'node:test';
import assert from 'node:assert/strict';
import {createRiverTheatre,theatreMask,theatreReceipt,THEATRE_POINTS as P} from './river-theatre.mjs';
const stand=(role)=>({...P[role],moving:false,target:null});
const pair=()=>({player:stand('player'),companion:stand('companion')});
const several=(t,v,count,dt=.125)=>{for(let n=0;n<count;n++)t.tick(v,dt);};

test('one body, swapped footprints, another floor and a transit target cannot open the paper theatre',()=>{
 const v=pair(),t=createRiverTheatre();t.arm(true);
 several(t,{player:v.player,companion:v.player},40);
 assert.equal(t.status().ratio,0);
 assert.equal(theatreMask({player:v.companion,companion:v.player}),0);
 assert.equal(theatreMask({...v,player:{...v.player,y:v.player.y+.18}}),2);
 assert.equal(theatreMask({...v,companion:{...v.companion,target:P.player.id}}),1);
});
test('the shutters open only after three continuous seconds and close on release',()=>{
 const v=pair(),t=createRiverTheatre();t.arm(true);
 several(t,v,16);assert.equal(t.status().ratio,2/3);
 t.tick({...v,player:{...v.player,moving:true}},.125);
 assert.deepEqual(t.status(),{active:true,mask:2,broken:true,ratio:0,complete:false});
 several(t,v,23);assert.equal(t.status().complete,false);
 t.tick(v,.125);assert.equal(t.status().complete,true);
 t.tick(v,1.6);assert.equal(t.status().complete,true);
 t.tick({...v,companion:{...v.companion,x:v.companion.x+.31}},.125);
 assert.equal(t.status().complete,false);assert.equal(t.status().ratio,0);
});
test('pausing or an unobserved interval never fast forwards into a reward',()=>{
 const v=pair(),t=createRiverTheatre();t.arm(true);
 several(t,v,21);
 t.tick(v,.8);assert.equal(t.status().complete,false);
 t.tick(v,5);
 assert.equal(t.status().ratio,0);
 several(t,v,20);t.arm(false);several(t,v,30);
 assert.deepEqual(t.status(),{active:false,mask:0,broken:false,ratio:0,complete:false});
 assert.equal(theatreReceipt('{"riverTheatre":1}'),true);
 for(const invalid of [null,'','{"riverTheatre":true}','{"ratio":1}','[1]'])assert.equal(theatreReceipt(invalid),false);
});

import * as T from '../live2d/node_modules/three/build/three.module.js';
import {HOME} from './home-room.mjs';
import {buildRiverTheatre} from './river-theatre-scene.mjs';
test('actual 3D shutters open towards the room without clipping the back wall, then close on release',()=>{
 const room=new T.Group(),art=buildRiverTheatre(T,room),player=stand('player');
 const root=room.getObjectByName('RiverPaperTheatre');
 const stage=root.children[0],boat=stage.getObjectByName('PaperBoat'),doors=stage.children.filter(m=>m.name.startsWith('PaperShutter'));
 assert.equal(doors.length,2);
 const z=door=>new T.Box3().setFromObject(door);
 for(let i=0;i<=10;i++){
  art.frame(player,{active:true,mask:3,ratio:i/10},.1);
  room.updateMatrixWorld(true);
  for(const door of doors){
   const limits=z(door);
   assert(limits.max.z<HOME.north-HOME.wall);
   assert(limits.min.z>10.95+0.45);
   assert(limits.min.y>HOME.floor+.786);
  }
 }
 assert(doors[0].rotation.y>1&&doors[1].rotation.y< -1);
 assert(boat.position.x>.30);
 assert(root.children.slice(1).some(m=>m.isMesh));
 art.frame(player,{active:true,mask:1,ratio:0},.1);
 assert(doors.every(d=>d.rotation.y===0));
 assert(boat.position.x<-.3);
 art.frame({...player,x:-48},{active:false,mask:0,ratio:0},.1);
 assert(!root.visible);
 art.dispose();assert.equal(room.children.length,0);
});
