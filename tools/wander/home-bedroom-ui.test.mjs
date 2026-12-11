import test from 'node:test';
import assert from 'node:assert/strict';
import {BEDROOM as B,HOME_LOUNGE} from './home-bedroom.mjs';
import {mountBedroom} from './home-bedroom-ui.mjs';
const standing=p=>({...p,node:p.id,moving:false,target:null});
function make(){
 const knobs=new Map();
 class El{
  set id(v){knobs.set(v,this);}
  append(){}
  setAttribute(k,v){this[k]=v;}
  prepend(){}
 }
 const doc={hidden:false,body:{dataset:{}},createElement:()=>new El(),querySelector:()=>new El()};
 const data={player:standing(B.points.cross),companion:standing(HOME_LOUNGE.points.companion)};
 const status={bedroomReady:true,restBusy:{player:false,companion:false},resting:0};
 const calls=[];
 const rt={snapshot:()=>data,status:()=>status,setBedroom(){},command(role,{type}){
  calls.push(type+':'+role);
  data[role]={...data[role],target:null,moving:false};
  return true;
 },bedroomToggle(role){
  calls.push('rest:'+role);status.restBusy[role]=!status.restBusy[role];return true;
 }};
 const i=mountBedroom(doc,{runtime:rt,walk(role,id){calls.push('walk:'+role+':'+id);data[role].target=id;return true;},
  notice:line=>calls.push(line),storage:{getItem:()=>null,setItem(){}}});
 const refresh=(chapter=0,visible=true)=>i.refresh({view:data,status,chapter,visible});
 return {doc,knobs,data,status,calls,refresh,press:id=>knobs.get(id).onclick()};
}
test('the bed works before the story, and pressing once queues the real bedside action',()=>{
 const b=make();b.refresh();
 assert.equal(b.knobs.get('bedroomPlayer').hidden,false);
 assert.equal(b.knobs.get('bedroomCurtain').hidden,false);
 assert.equal(b.knobs.get('bedroomFurniture').hidden,false);
 assert.equal(b.knobs.get('bedroomOrnament').hidden,false);
 b.press('bedroomPlayer');b.refresh();
 assert.deepEqual(b.calls,['walk:player:bedroom_you']);
 b.data.player={...standing(B.points.player),moving:true};b.refresh();
 assert.deepEqual(b.calls,['walk:player:bedroom_you']);
 b.data.player=standing(B.points.player);b.refresh();assert.deepEqual(b.calls,['walk:player:bedroom_you','rest:player']);
 b.refresh();b.press('bedroomOptions');b.press('bedroomCompanion');b.refresh();assert.deepEqual(b.calls.at(-1),'walk:companion:bedroom_partner');
 b.data.companion=standing(B.points.companion);b.refresh();assert.equal(b.calls.at(-1),'rest:companion');
 b.refresh();b.press('bedroomPlayer');assert.equal(b.calls.at(-1),'rest:player');assert.equal(b.status.restBusy.player,false);
});
test('diversion or hidden page cancels the pending action before arriving later',()=>{
 const b=make();b.refresh();b.press('bedroomPlayer');b.data.player.target=B.points.window.id;b.refresh();
 b.data.player=standing(B.points.player);b.refresh();assert.equal(b.calls.length,1);
 b.data.player=standing(B.points.cross);b.refresh();b.press('bedroomPlayer');b.doc.hidden=true;b.refresh();
 b.data.player=standing(B.points.player);b.doc.hidden=false;b.refresh();assert.equal(b.calls.length,2);
});

test('canceling a bedside approach halts just that route and allows a later rest',()=>{
 const b=make();b.refresh();
 b.press('bedroomPlayer');b.refresh();
 assert.equal(b.knobs.get('bedroomPlayer').textContent,'取消去床边');
 b.press('bedroomPlayer');assert.equal(b.calls.at(-2),'halt:player');
 b.data.player=standing(B.points.player);b.refresh();
 assert(!b.calls.includes('rest:player'));
 b.press('bedroomPlayer');assert.equal(b.calls.at(-1),'rest:player');
});
test('canceling a stale approach never halts a replacement destination',()=>{
 const b=make();b.refresh();
 b.press('bedroomOptions');b.press('bedroomCompanion');b.refresh();
 assert.equal(b.knobs.get('bedroomCompanion').textContent,'取消同伴去床边');
 b.data.companion.target=B.points.door.id;
 b.press('bedroomCompanion');assert(!b.calls.includes('halt:companion'));
 assert.equal(b.data.companion.target,B.points.door.id);
 b.data.companion=standing(B.points.companion);b.refresh();
 assert(!b.calls.includes('rest:companion'));
});

test('housekeeping stays hidden outside the bedroom and while the page is hidden',()=>{
 const b=make();
 b.refresh();
 assert.equal(b.knobs.get('bedroomCurtain').hidden,false);
 b.doc.hidden=true;b.refresh();
 assert.equal(b.knobs.get('bedroomFurniture').hidden,true);
 assert.equal(b.knobs.get('bedroomOrnament').hidden,true);
 b.doc.hidden=false;b.data.player=standing(HOME_LOUNGE.points.companion);b.refresh();
 assert.equal(b.knobs.get('bedroomCurtain').hidden,true);
 assert.equal(b.knobs.get('bedroomEnter').hidden,false);
});

test('tapping the bed follows the same confirmed bedside path and never bypasses hidden UI',()=>{
 const b=make();
 assert.equal(b.knobs.get('bedroomPlayer').onclick(),false);
 b.refresh();
 assert.equal(b.knobs.get('bedroomPlayer').onclick(),true);
 assert.deepEqual(b.calls,['walk:player:bedroom_you']);
 b.refresh();assert.equal(b.knobs.get('bedroomPlayer').disabled,false);
 b.data.player=standing(B.points.player);b.refresh();
 assert.deepEqual(b.calls,['walk:player:bedroom_you','rest:player']);
 b.refresh();assert.equal(b.knobs.get('bedroomPlayer').onclick(),true);
 assert.deepEqual(b.calls,['walk:player:bedroom_you','rest:player','rest:player']);
});

import * as T from '../live2d/node_modules/three/build/three.module.js';
import {buildBedroom} from './home-bedroom-scene.mjs';
test('bed picking uses real room surfaces and cannot see through an obstruction',()=>{
 const room=buildBedroom(T);
 room.frame(B.points.cross);
 const camera=new T.PerspectiveCamera(55,1,.01,30);
 camera.position.set(-37,2.20,10.45);
 const aim=(x,y,z)=>{
  camera.lookAt(x,y,z);camera.updateMatrixWorld(true);room.group.updateMatrixWorld(true);
  return room.pickOwnBed(camera,0,0);
 };
 assert(aim(-37,.49,9.15));
 assert(!aim(-37,.49,11.85),'the companion bed cannot be used by a scene tap');
 assert(!aim(-36.8,.05,10.4),'floor is not a bed');
 const material=new T.MeshBasicMaterial(),shape=new T.BoxGeometry(.6,.6,.6);
 const block=new T.Mesh(shape,material);block.position.set(-37,1.32,9.84);room.group.add(block);
 assert(!aim(-37,.49,9.15),'an opaque obstacle intercepts the tap');
 block.visible=false;assert(aim(-37,.49,9.15),'hidden meshes do not intercept');
 material.dispose();shape.dispose();room.dispose();
});

test('explicitly clearing the bedroom aisle works from either side and never moves the player',()=>{
 const b=make();
 b.data.player=standing({id:'hall',x:-40.6,y:B.floor,z:10.23});
 b.data.companion=standing(B.points.companion);
 b.refresh();
 const control=b.knobs.get('bedroomClearAisle');
 assert.equal(control.hidden,false);
 b.press('bedroomClearAisle');
 assert.equal(b.calls.at(-1),'walk:companion:bedroom_pullout_south');
 b.refresh();
 assert.equal(control.textContent,'停止让路');
 b.press('bedroomClearAisle');
 assert.equal(b.calls.at(-1),'halt:companion');
 assert.equal(b.data.player.node,'hall');
 b.doc.hidden=true;b.refresh();const calls=b.calls.length;
 b.press('bedroomClearAisle');assert.equal(b.calls.length,calls);
});


test('room options are folded by default, close outside, and preserve direct bed and window access',()=>{
 const b=make();b.refresh();
 const controls=b.knobs,option=controls.get('bedroomOptions'),panel=controls.get('bedroomOptionsPanel');
 assert.equal(option.hidden,false);assert.equal(panel.hidden,true);
 assert.equal(controls.get('bedroomPlayer').hidden,false);
 assert.equal(controls.get('bedroomCurtain').hidden,false);
 b.press('bedroomFurniture');assert.deepEqual(b.calls,[],'folded control cannot start a route');
 b.press('bedroomOptions');assert.equal(panel.hidden,false);assert.equal(option['aria-expanded'],'true');
 b.press('bedroomFurniture');assert.equal(b.calls.at(-1),'walk:player:'+B.points.furnish.id);
 b.data.player=standing(HOME_LOUNGE.points.companion);b.refresh();
 assert.equal(panel.hidden,true);assert.equal(option['aria-expanded'],'false');
 b.data.player=standing(B.points.cross);b.refresh();assert.equal(panel.hidden,true);
});

test('return to living room walks through the actual lounge doorway, not to the study',()=>{
 const b=make();b.refresh();
 b.press('bedroomBack');
 assert.deepEqual(b.calls,['walk:player:'+HOME_LOUNGE.points.rug.id]);
});
