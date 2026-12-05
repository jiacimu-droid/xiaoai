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
  prepend(){}
 }
 const doc={hidden:false,body:{dataset:{}},createElement:()=>new El(),querySelector:()=>new El()};
 const data={player:standing(B.points.cross),companion:standing(HOME_LOUNGE.points.companion)};
 const status={bedroomReady:true,restBusy:{player:false,companion:false},resting:0};
 const calls=[];
 const rt={snapshot:()=>data,status:()=>status,setBedroom(){},bedroomToggle(role){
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
 b.refresh();b.press('bedroomCompanion');b.refresh();assert.deepEqual(b.calls.at(-1),'walk:companion:bedroom_partner');
 b.data.companion=standing(B.points.companion);b.refresh();assert.equal(b.calls.at(-1),'rest:companion');
 b.refresh();b.press('bedroomPlayer');assert.equal(b.calls.at(-1),'rest:player');assert.equal(b.status.restBusy.player,false);
});
test('diversion or hidden page cancels the pending action before arriving later',()=>{
 const b=make();b.refresh();b.press('bedroomPlayer');b.data.player.target=B.points.window.id;b.refresh();
 b.data.player=standing(B.points.player);b.refresh();assert.equal(b.calls.length,1);
 b.data.player=standing(B.points.cross);b.refresh();b.press('bedroomPlayer');b.doc.hidden=true;b.refresh();
 b.data.player=standing(B.points.player);b.doc.hidden=false;b.refresh();assert.equal(b.calls.length,2);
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
