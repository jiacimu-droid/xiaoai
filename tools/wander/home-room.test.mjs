import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {HOME_KEY,HOME,readHome,inHome,homeAction,homeLayout,homeStationTicket,placeHomeTicket} from './home-room.mjs';
import {createWalkSurface,createWanderWorld} from './world-core.mjs';
import {buildHomeRoom} from './home-room-scene.mjs';
import {SHELF_TICKET,shelfTicketLook} from './shelf-ticket.mjs';
import {HOME_LOUNGE} from './home-bedroom.mjs';
import {LOUNGE_FRAME_POINT} from './home-wall-photo.mjs';
import {STATION_KEY,saveStation} from "./station.mjs";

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
 assert.equal(homeAction({storage,view:a,chapter:4,ready:false}),null);
 assert.equal(homeAction({storage,view:{...a,player:stand(p.porch)},chapter:4,ready:true}),null);
 const lost={getItem:storage.getItem,setItem(){throw Error('denied');}};
 assert.throws(()=>homeAction({storage:lost,view:a,chapter:4,ready:true}),/denied/);assert.equal(raw,null);
 assert.deepEqual(homeAction({storage,view:{...a,companion:stand(p.porch)},ready:true}),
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

test('only a real west-exit completion grants the same transferable ticket',()=>{
 const p=HOME.points,park=q=>({...q,moving:false,target:null});
 const view={player:park(p.lamp),companion:park(p.porch)},values=new Map();
 const storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
 const place=displayed=>placeHomeTicket({storage,view,chapter:4,ready:true,displayed});
 assert.equal(place(true),null);
 values.set(STATION_KEY,'{"version":1,"clues":3,"done":false}');
 assert.equal(place(true),null);
 values.set(STATION_KEY,'{"version":1,"clues":2,"done":true}');
 assert.equal(place(true),null);
 const nodes={chunk:'station',player:{x:0,y:0,z:0},partner:{x:4,y:0,z:0},exitPlayer:{x:0,y:0,z:4},exitPartner:{x:4,y:0,z:4},entrance:{x:2,y:0,z:4}};
 const play={chapter:4,loaded:['station'],record:null};
 const advance=(step,player,companion)=>play.record=saveStation(storage,step,nodes,{player:park(player),companion:park(companion)},play);
 advance('player',nodes.player,nodes.partner);advance('partner',nodes.player,nodes.partner);
 assert.equal(place(true),null);
 advance('finish',nodes.exitPlayer,nodes.exitPartner);
 const original=values.get(STATION_KEY);
 assert.deepEqual(homeStationTicket(storage,readHome(null)),{earned:true,displayed:false});
 assert.equal(placeHomeTicket({storage,view:{...view,player:park(p.porch)},chapter:4,ready:true,displayed:true}),null);
 assert.equal(placeHomeTicket({storage,view:{...view,player:{...park(p.lamp),moving:true}},chapter:4,ready:true,displayed:true}),null);
 assert.equal(placeHomeTicket({storage,view,chapter:3,ready:true,displayed:true}),null);
 assert.equal(placeHomeTicket({storage,view,chapter:4,ready:false,displayed:true}),null);
 const losingStorage={getItem:storage.getItem,setItem(){throw Error('quota');}};
 assert.throws(()=>placeHomeTicket({storage:losingStorage,view,chapter:4,ready:true,displayed:true}),/quota/);
 assert.equal(values.has(HOME_KEY),false);
 assert.equal(place(true).stationTicket,'desk');
 assert.equal(place(true),null);
 assert.equal(homeAction({storage,view,chapter:4,ready:true}).record.stationTicket,'desk');
 assert.deepEqual(homeStationTicket(storage,readHome(values.get(HOME_KEY))),{earned:true,displayed:true});
 assert.throws(()=>placeHomeTicket({storage:losingStorage,view,chapter:4,ready:true,displayed:false}),/quota/);
 assert.equal(readHome(values.get(HOME_KEY)).stationTicket,'desk');
 const shelfView={player:park({x:-37.075,y:.05,z:16.58}),companion:park(p.porch)};
 const shelf=(displayed,overrides={})=>placeHomeTicket({storage,view:shelfView,chapter:4,ready:true,
  site:'lounge',loungeReady:true,displayed,...overrides});
 assert.equal(shelf(true),null,'retrieve the original first, rather than duplicate it');
 assert.deepEqual(place(false),{version:1,lit:true,shared:false});
 assert.equal(shelf(true,{loungeReady:false}),null);
 assert.equal(shelf(true,{view}),null);
 assert.equal(shelf(true,{view:{...shelfView,player:{...shelfView.player,target:'room'}}}),null);
 assert.throws(()=>shelf(true,{storage:losingStorage}),/quota/);
 assert.equal(shelf(true).stationTicket,'lounge');
 assert.equal(readHome(values.get(HOME_KEY)).stationTicket,'lounge');
 assert.equal(place(true),null);
 assert.equal(homeAction({storage,view,ready:true}).record.stationTicket,'lounge');
 assert.equal(shelf(false).stationTicket,undefined);
 assert.equal(place(true).stationTicket,'desk');
 assert.equal(place(false).stationTicket,undefined);
 assert.equal(place(false),null);
 assert.equal(values.get(STATION_KEY),original);
 values.delete(STATION_KEY);
 assert.deepEqual(homeStationTicket(storage,{stationTicket:'desk'}),{earned:false,displayed:false});
});

test('one displayed 3-D ticket fits completely on the actual desktop, separate from lamp',()=>{
 const house=buildHomeRoom(T),t=HOME.ticket,group=house.group.getObjectByName('WestExitTicket');
 assert.equal(group.visible,false);
 assert.equal(house.group.children.filter(o=>o.getObjectByName('WestExitTicket')).length,1);
 house.setTicket(true);house.group.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(group);
 const [x0,x1,z0,z1]=HOME.desk;
 assert.ok(bounds.min.x>x0&&bounds.max.x<x1&&bounds.min.z>z0&&bounds.max.z<z1);
 assert.ok(Math.abs(bounds.min.y-HOME.floor-.786)<.001);
 assert.ok(bounds.max.y-bounds.min.y>.21);
 assert.ok(bounds.min.x>HOME.points.lamp.x+.25);
 assert.equal(group.visible,true);
 house.setTicket(false);assert.equal(group.visible,false);house.dispose();
});


test('lounge placement moves the existing physical ticket onto the top shelf without crossing the frame or pot',()=>{
 const scene=buildHomeRoom(T,true),oldRoom=buildHomeRoom(T,false);
 try{
  const ticket=scene.group.getObjectByName('WestExitTicket');
  scene.setTicket('lounge');scene.group.updateMatrixWorld(true);
  assert.equal(scene.showsTicket('desk'),false);assert.equal(scene.showsTicket('lounge'),true);
  assert.equal(scene.ticketObservation(),null);
  assert.equal(scene.ticketObservation('lounge')[0],SHELF_TICKET.x);
  const [west,east,front,back]=HOME_LOUNGE.bookcase;
  const box=new T.Box3().setFromObject(ticket);
  assert.ok(box.min.x>west&&box.max.x<east&&box.min.z>front&&box.max.z<back);
  assert.ok(Math.abs(box.min.y-SHELF_TICKET.y)<.001);
  assert.ok(box.min.x>LOUNGE_FRAME_POINT[0]+.333&&box.max.x<east-.54-.12);
  oldRoom.setTicket('lounge');assert.equal(oldRoom.showsTicket(),false);
  const player={x:SHELF_TICKET.x,y:.05,z:16.58,target:null,moving:false};
  assert.ok(shelfTicketLook({player}));
  assert.equal(shelfTicketLook({player:{...player,z:16.2}}),null);
  const blocked={x:SHELF_TICKET.x,y:.05,z:16.70};
  assert.equal(shelfTicketLook({player,companion:blocked}),null);
  scene.setTicket('desk');scene.group.updateMatrixWorld(true);
  assert.equal(scene.showsTicket('lounge'),false);
  assert.equal(ticket.position.length(),0);
 }finally{scene.dispose();oldRoom.dispose();}
});
