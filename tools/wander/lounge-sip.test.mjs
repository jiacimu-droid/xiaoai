import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {HOME_LOUNGE} from './home-bedroom.mjs';
import {buildHomeRoom} from './home-room-scene.mjs';
import {ECONOMY_KEY,readEconomy,economyAction,LOUNGE_TEAS} from './neighborhood-economy.mjs';
import {bindLoungeSip,ownLoungeTea} from './lounge-sip.mjs';

const idle=point=>({...point,moving:false,target:null});
const view={player:idle(HOME_LOUNGE.points.aisle),companion:idle(HOME_LOUNGE.points.companion)};
const xyz=o=>o.getWorldPosition(new T.Vector3());
// Minimal articulated fixture, no GLB or scene pack checked into source.
function rig(){
 const root=new T.Group();
 function bone(parent,name,x,y,z){
  const b=new T.Bone();b.name=name;b.position.set(x,y,z);parent.add(b);return b;
 }
 const upper=bone(root,'upper',-.1186,1.1802,-.0411),elbow=bone(upper,'elbow',-.052,-.1956,-.0114);
 const hand=bone(elbow,'hand',-.0699,-.156,-.0036);
 bone(root,'mouth',0,1.2969,.0513);
 for(const [i,f] of ['index','middle','ring','pinky','thumb'].entries()){
  const j=bone(hand,f+'_01_R',-.036,-.054,.016-i*.013);
  const k=bone(j,f+'_02_R',0,-.030,0);bone(k,f+'_03_R',0,-.021,0);
 }
 const {x,y,z}=view.player;root.position.set(x,y,z);root.rotation.y=Math.PI;root.updateMatrixWorld(true);
 return {root,role:'player',arms:[null,{joints:[upper,elbow,hand],knuckle:root.getObjectByName('middle_01_R')}]};
}
function fixture(t,cups=2){
 const seed={version:1,coins:13,job:null,deliveries:2,owned:['teaTray'],display:null,
  displayLounge:'teaTray',loungeTea:{kind:'sencha',cups},loungeTeaServed:1};
 const ledger=new Map([[ECONOMY_KEY,JSON.stringify(seed)],['meal','intact']]);
 let writes=0;
 const storage={getItem:key=>ledger.get(key)??null,setItem:(key,s)=>{assert.equal(key,ECONOMY_KEY);writes++;ledger.set(key,s);}};
 const action=(action,id,extra={})=>economyAction(storage,{action,id,loungeReady:true,...view,...extra});
 const sip=(id,extra)=>action('loungeTeaSip',id,extra),pour=id=>action('loungeTea',id);
 const read=()=>readEconomy(storage);
 const room=buildHomeRoom(T,true),camera=new T.PerspectiveCamera(49,1.8,.1,135),actor=rig();
 const set=()=>room.setKeepsake({lounge:'teaTray',loungeTea:{...read().loungeTea,color:LOUNGE_TEAS.sencha.color}});
 set();room.frame(view);
 const cup=room.loungeCup(),other=room.group.getObjectByName('WanderTeaSurface-1'),home=xyz(cup.node),seat=xyz(other);
 const begin=()=>bindLoungeSip(T,actor,room.loungeCup(),ownLoungeTea(read()),view);
 const run=begin();assert.ok(run);t.after(()=>{run.reset();room.dispose();});
 const step=(draw=true)=>{
  assert.ok(run.pose(.05,view));
  run.frame(camera);camera.updateMatrixWorld();
  // Synthetic draw acknowledgement only. Actual GL/WebView is a separate check.
  if(draw)cup.shell.onAfterRender(null,null,camera);
  assert.ok(xyz(other).distanceTo(seat)<1e-7);
  return run.rendered(camera);
 };
 function finish(){
  for(let i=0;i<74&&!run.status().receipt;i++)assert.ok(step());
  return run.status().receipt;
 }
 return {run,step,finish,sip,pour,read,seed,ledger,storage,room,actor,camera,cup,other,home,set,begin,writes:()=>writes};
}
test('only the first physical cup is a drink target; a rendered lift reaches the lip, then returns',t=>{
 const f=fixture(t);assert.ok(f.step());
 const hit=o=>{
  const n=xyz(o).project(f.camera);
  return f.room.pickDeskControl('lounge','teaTray',f.camera,n.x,n.y,true);
 };
 assert.ok(hit(f.cup.surface));assert.equal(hit(f.other),false);
 for(let i=0;i<34;i++)assert.ok(f.step());
 assert.equal(f.run.status().phase,'sipping');
 assert.ok(xyz(f.cup.node).distanceTo(f.home)>1);
 const nearRim=f.cup.node.localToWorld(new T.Vector3(0,.054,-.038));
 assert.ok(nearRim.distanceTo(xyz(f.actor.root.getObjectByName('mouth')))<.03);
 const contact=f.cup.node.worldToLocal(xyz(f.actor.arms[1].knuckle));
 assert.ok(Math.abs(Math.hypot(contact.x,contact.z)-.04)<.012);
 assert.equal(f.run.status().receipt,null);assert.equal(f.writes(),0);
 const receipt=f.finish();assert.ok(receipt.rendered);
 assert.ok(xyz(f.cup.node).distanceTo(f.home)<1e-7);
 assert.equal(f.sip({...receipt}),null);assert.equal(f.writes(),0);
 assert.ok(f.sip(receipt));assert.equal(f.sip(receipt),null);assert.equal(f.writes(),1);
 f.run.reset();f.set();
 assert.deepEqual(f.read(),{...f.seed,loungeTea:{kind:'sencha',cups:1,partnerOnly:true},loungeTeaRevision:1});
 assert.equal(f.cup.surface.visible,false);assert.equal(f.other.visible,true);
 assert.equal(f.begin(),null);assert.equal(f.ledger.get('meal'),'intact');
 assert.equal(f.pour('second').loungeTea.cups,2);
 assert.equal(f.sip(receipt),null);assert.equal(f.read().loungeTea.cups,2);
});
test('legacy one-cup pour, cancel, forged menu action, cleared and refilled identical blend',t=>{
 const f=fixture(t,1);
 assert.equal(f.sip({id:f.run.id,rendered:true,portion:ownLoungeTea(f.read())}),null);
 const receipt=f.finish();
 assert.equal(f.pour('clear').loungeTea,undefined);f.pour('sencha');
 assert.equal(f.sip(receipt),null);assert.equal(f.read().loungeTea.cups,1);
 assert.equal(f.read().loungeTeaServed,1);assert.equal(f.writes(),2);
});
test('one cup empties after a real receipt only, never when away or the room is missing',t=>{
 const f=fixture(t,1),receipt=f.finish();
 assert.equal(f.sip(receipt,{player:idle(HOME_LOUNGE.points.rug)}),null);
 assert.equal(f.sip(receipt,{loungeReady:false}),null);
 assert.equal(f.writes(),0);assert.equal(f.sip(receipt).loungeTea,undefined);
 assert.equal(f.writes(),1);assert.equal(f.read().loungeTeaServed,1);
});
test('walking, missing actual bowl draw, interrupted return and reset yield no usable receipt',t=>{
 const f=fixture(t);
 assert.equal(f.run.pose(.05,{...view,player:{...view.player,moving:true}}),false);
 assert.equal(f.step(false),false);assert.equal(f.run.status().receipt,null);
 const receipt=f.finish();f.run.reset();
 assert.equal(f.sip(receipt),null);assert.deepEqual(f.read(),f.seed);
 assert.ok(xyz(f.cup.node).distanceTo(f.home)<1e-7);assert.equal(f.cup.surface.position.y,.041);
});
test('failed save does not alter tea or make a stale completion reusable',t=>{
 const f=fixture(t),receipt=f.finish(),save=f.storage.setItem;
 f.storage.setItem=()=>{throw Error('quota');};
 assert.throws(()=>f.sip(receipt),/quota/);f.storage.setItem=save;
 assert.deepEqual(f.read(),f.seed);assert.equal(f.sip(receipt),null);
});
