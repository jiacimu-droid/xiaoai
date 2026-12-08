import test from 'node:test';
import assert from 'node:assert/strict';
import {canInviteTheatre,createRiverTheatre,theatreInvitationDecision,theatreMask,theatrePhotoFrame,theatreReceipt,THEATRE_POINTS as P,THEATRE_PHOTO_KEY} from './river-theatre.mjs';
import {mountRiverTheatre} from './river-theatre-ui.mjs';
const stand=(role)=>({...P[role],node:P[role].id,moving:false,target:null});
const pair=()=>({player:stand('player'),companion:stand('companion')});
const several=(t,v,count,dt=.125)=>{for(let n=0;n<count;n++)t.tick(v,dt);};

test('only a fresh, reachable invitation accepted by the same role permits the companion trip',()=>{
 const v={...pair(),companion:{...stand('companion'),node:'porch',x:-44}};
 assert(canInviteTheatre(v,6));
 assert(!canInviteTheatre(v,null));
 const ticket={role:'local-real-role',view:v},accept={actionId:'roam0'};
 const outcome=(v,role='local-real-role',reply=accept,meters=6)=>theatreInvitationDecision(ticket,v,role,reply,meters);
 assert.equal(outcome(v),'accept');
 assert.equal(outcome(v,'other-role'),'stale');
 assert.equal(outcome(v,ticket.role,{actionId:'wait'}),'declined');
 assert.equal(outcome(v,ticket.role,{actionId:'follow'}),'declined');
 assert.equal(outcome(v,ticket.role,{actionId:'roam1'}),'unknown');
 assert.equal(outcome(v,ticket.role,accept,null),'stale');
 assert.equal(outcome({...v,companion:{...v.companion,z:v.companion.z+.2}}),'stale');
 assert.equal(outcome({...v,player:{...v.player,moving:true}}),'stale');
});

test('the invitation UI neither forces a refusal nor awards a receipt before both physical arrivals',async()=>{
 const buttons=new Map(),written=new Map(),cmd=[],asking=[],notes=[];
 const doc={hidden:false,createElement(){return {style:{},append(){},setAttribute(){}};},addEventListener(){},
  querySelector(selector){
   if(selector==='dialog[open]')return null;
   return {append(n){buttons.set(n.id,n);},prepend(){}};
  },
 };
 const t=createRiverTheatre();
 const v={...pair(),companion:{...stand('companion'),node:'porch',x:-44}};
 let view=v,resolve,shot=null,storageFull=false;
 const runtime={snapshot:()=>view,status:()=>({ready:true,homeReady:true,theatre:t.status()}),armTheatre:t.arm,
  takePhoto:async()=>shot,
  routeMeters:()=>6,command(role,action){
   cmd.push([role,action]);
   if(action.type==='move')view={...view,companion:{...view.companion,target:action.node}};
   return true;
  }};
 const ui=mountRiverTheatre(doc,{runtime,walk:()=>{throw Error('no direct companion impersonation');},
  closeRoutes(){},pauseOthers(){},notice:x=>notes.push(x),
  rolePort:{role:()=>'actor',available:()=>true,ask(role,world,options){asking.push([role,world,options]);return new Promise(r=>resolve=r);}},
  storage:{getItem:k=>written.get(k),setItem(k,x){if(storageFull)throw Error('quota');written.set(k,x);}},
 });
 const refresh=()=>ui.refresh({view,status:runtime.status(),chapter:4,visible:true});
 const next=async()=>{await Promise.resolve();await Promise.resolve();};
 refresh();buttons.get('theatreRoute').onclick();refresh();
 const action=buttons.get('theatreStep');action.onclick();action.onclick();
 assert.equal(asking.length,1);
 resolve({actionId:'wait'});await next();
 assert.match(notes.at(-1),/不想参加/);assert.deepEqual(cmd,[]);assert.equal(written.size,0);
 action.onclick();resolve({actionId:'roam0'});await next();
 assert.deepEqual(cmd,[['companion',{type:'move',node:P.companion.id,requireClear:true}]]);
 several(t,view,30);refresh();assert.equal(written.size,0);assert.equal(cmd.length,1);
 view=pair();several(t,view,23);refresh();assert.equal(written.size,0);
 several(t,view,1);refresh();assert.equal(written.size,1);assert(ui.done());
 const shutter=buttons.get('theatrePhotoCapture');
 assert.equal(shutter.hidden,false);
 await shutter.onclick();assert(!written.has(THEATRE_PHOTO_KEY));
 shot={url:'data:image/jpeg;base64,/9j/VGVzdA=='};
 await shutter.onclick();const real=written.get(THEATRE_PHOTO_KEY);assert(real);
 storageFull=true;shot={url:'data:image/jpeg;base64,/9j/T3RoZXI='};
 await shutter.onclick();assert.equal(written.get(THEATRE_PHOTO_KEY),real);
});

test('only the open paper theatre with both actors still on their pads offers a real photo frame',()=>{
 const view=pair(),status={ready:true,homeReady:true,theatre:{complete:true}};
 assert.equal(theatrePhotoFrame(view,status).stillLife,true);
 assert.equal(theatrePhotoFrame(view,{...status,theatre:{complete:false}}),null);
 assert.equal(theatrePhotoFrame(view,{...status,recovering:true}),null);
 assert.equal(theatrePhotoFrame({...view,companion:{...view.companion,target:P.player.id}},status),null);
});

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

import {readTheatreWind,saveTheatreWind,THEATRE_WIND_KEY} from './river-theatre.mjs';
test('wind puzzle moves only after the right sail change in each of three sections',()=>{
 const v=pair(),t=createRiverTheatre();t.arm(true,'wind');several(t,v,40);
 assert.equal(t.status().ratio,0);assert.equal(t.status().mode,'wind');
 assert.equal(t.trim('high',v),true);assert.equal(t.trim('high',v),false);
 assert.equal(t.status().mistakes,1);assert.equal(t.status().warning,true);
 several(t,v,40);assert.equal(t.status().ratio,0);
 assert(t.trim('low',v));several(t,v,40);
 assert.equal(t.status().leg,1);assert.match(t.status().cue,/顺风/);
 assert(t.trim('high',v));several(t,v,40);assert.equal(t.status().leg,2);
 assert(t.trim('low',v));several(t,v,40);assert(t.status().complete);
 assert.equal(t.status().ratio,1);
 const data=new Map(),disk={getItem:k=>data.get(k)??null,setItem:(k,x)=>data.set(k,x)};
 assert.equal(saveTheatreWind(disk,t.status(),{...v,companion:null}),null);
 assert.deepEqual(saveTheatreWind(disk,t.status(),v),{version:1,mistakes:1});
 assert.equal(readTheatreWind(data.get(THEATRE_WIND_KEY)).mistakes,1);
 saveTheatreWind(disk,{...t.status(),mistakes:3},v);
 assert.equal(readTheatreWind(data.get(THEATRE_WIND_KEY)).mistakes,1);
 saveTheatreWind(disk,{...t.status(),mistakes:0},v);
 assert.equal(readTheatreWind(data.get(THEATRE_WIND_KEY)).mistakes,0);
});
test('releasing either physical pad resets sail, progress and uncommitted score',()=>{
 const v=pair(),t=createRiverTheatre();t.arm(true,'wind');t.tick(v,.1);assert(t.trim('low',v));several(t,v,40);
 const missing={...v,companion:{...v.companion,moving:true}};
 assert.equal(t.trim('high',missing),false);
 t.tick(missing,.1);several(t,v,40);
 assert.equal(t.status().sail,'none');assert.equal(t.status().leg,0);assert.equal(t.status().ratio,0);
 assert(t.status().broken);
 assert.equal(saveTheatreWind({getItem(){throw Error('no early read');}},t.status(),v),null);
});
test('the actual paper sail lowers on the real boat without changing the original theatre pose',()=>{
 const room=new T.Group(),art=buildRiverTheatre(T,room),player=stand('player');
 const boat=room.getObjectByName('PaperBoat'),canvas=boat.children[2];
 art.frame(player,{active:true,mask:3,ratio:.5,mode:'wind',sail:'low'},.1);
 assert.equal(canvas.scale.y,.36);
 art.frame(player,{active:true,mask:3,ratio:.5,mode:'wind',sail:'high',warning:true},.1);
 assert.equal(canvas.scale.y,.66);assert.equal(boat.rotation.z,-.22);
 art.frame(player,{active:true,mask:3,ratio:.5},.1);assert.equal(canvas.rotation.y,.12);
 art.dispose();
});
