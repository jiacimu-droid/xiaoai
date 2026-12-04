import test from 'node:test';
import assert from 'node:assert/strict';
import {BEDROOM as B,BEDROOM_KEY,readBedroom,changeBedroom} from './home-bedroom.mjs';
import {createBedroomDecor,cabinetCenter,decorReady,decorSpot,drawerPose,saveDecor} from './bedroom-decor.mjs';

const old={version:1,cabinet:'south',rested:3};
const p=location=>({...location, moving:false,target:null});
const v=(k='south')=>({player:p(decorSpot(k)),companion:p(B.points.north)});
function disk(initial=old){
 let data=JSON.stringify(initial),denied=false;
 return {getItem(k){assert.equal(k,BEDROOM_KEY);return data;},setItem(k,s){assert.equal(k,BEDROOM_KEY);if(denied)throw Error('not saved');data=s;},deny(x){denied=x;}};
}
function run(d,r=old,view=v(),paint=true){
 assert.equal(d.start(r,view,true),true);
 for(let i=0;i<18;i++)d.step(r,view,true,.1);
 const id=d.status().id; if(paint)d.draw(id);
 return d.status();
}
test('old bedroom layout and rest survive a real reversible placement',()=>{
 const d=createBedroomDecor(),db=disk();
 assert.deepEqual(readBedroom(db.getItem(BEDROOM_KEY)),old);
 const a=run(d),shown=saveDecor(db,a.receipt,v(),true);
 assert.deepEqual(shown,{...old,ornament:true});
 assert.equal(saveDecor(db,a.receipt,v(),true),null);
 const north=changeBedroom(db,{view:v(),slot:'north'});
 assert.equal(north.ornament,true);
 assert.equal(north.cabinet,'north');
 d.cancel();const b=run(d,north,v('north'));
 assert.deepEqual(saveDecor(db,b.receipt,v('north'),true),{...old,cabinet:'north'});
});
test('a full drawn final frame, matching next state and fresh safe position are required',()=>{
 const db=disk(),d=createBedroomDecor(),a=run(d,old,v(),false);
 d.draw(a.id+1);assert.equal(d.status().receipt,null);
 assert.equal(saveDecor(db,a.receipt,v(),true),null);
 d.draw(a.id);const receipt=d.status().receipt;
 assert.ok(receipt);
 assert.equal(saveDecor(db,receipt,{...v(),player:{...v().player,moving:true}},true),null);
 assert.equal(saveDecor(db,receipt,v(),false),null);
 db.deny(true);assert.throws(()=>saveDecor(db,receipt,v(),true),/not saved/);
 assert.deepEqual(readBedroom(db.getItem(BEDROOM_KEY)),old);
 d.cancel();assert.equal(d.status(),null);
});
test('the open drawer needs physical space, and walking away or background cancels',()=>{
 const d=createBedroomDecor(),s=v(),[x,z]=cabinetCenter('south');
 const intruder={...s,companion:p({x:x-.55,y:B.floor,z})};
 assert.equal(decorReady(old,intruder),false);
 assert.equal(d.start(old,intruder,true),false);
 assert.equal(d.start(old,s,true),true);
 assert.ok(d.blocks(x-.55,z));assert.ok(!d.blocks(s.player.x,s.player.z));
 d.step(old,intruder,true,.1);assert.equal(d.status(),null);
 d.start(old,s,true);d.step(old,s,false,.1);assert.equal(d.status(),null);
});
test('physical placement reverses exactly and crosses over the lamp, not through it',()=>{
 const a=drawerPose(false),b=drawerPose(true);
 assert.deepEqual(drawerPose(false,{to:true,ratio:0}),a);
 assert.deepEqual(drawerPose(false,{to:true,ratio:1}),b);
 for(let i=0;i<=100;i++){
  const t=i/100,u=drawerPose(false,{to:true,ratio:t}),v=drawerPose(true,{to:false,ratio:1-t});
  for(const k of ['pull','x','y','z'])assert.ok(Math.abs(u[k]-v[k])<1e-10);
  if(t>.28&&t<.47)assert.ok(u.x+.045<-.285);
  if(t>=.47&&t<=.67)assert.ok(u.y>.872);
  if(t>.67)assert.ok(u.z-.045>.108);
 }
});
test('ornament writes refuse a corrupt prior bedroom record',()=>{
 const d=createBedroomDecor(),a=run(d),db=disk({version:1,rested:'corrupt',cabinet:'south'});
 assert.equal(saveDecor(db,a.receipt,v(),true),null);
 assert.equal(JSON.parse(db.getItem(BEDROOM_KEY)).rested,'corrupt');
});
