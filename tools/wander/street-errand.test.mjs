import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {PLATES,ERRAND_KEY,readPlates,platesState,withStreetErrand,changePlates} from './street-errand.mjs';
import {makePlateProps} from './street-errand-props.mjs';
import {createWalkSurface,createWanderWorld} from './world-core.mjs';

const at=(id,x,z)=>({id,x,y:.1396,z});
function seed(){
 const nodes=[at('n5',-7,0),at('n6',-3,0),at('n7',0,0),at('n9',7,0),at('resident_meet',-1.339,-.536),at('north',0,-2.34)];
 return {residentPlan:[{id:'xiaohua',p:at('npc',-2.5,-1),meet:nodes[4]}],layout:{
  terrain:{walkable:[[-10,10,-4,4]],obstacles:[[-2.84,-2.16,-1.34,-.66]]},nodes,
  edges:[['n5','n6'],['n6','n7'],['n7','n9'],['n7','resident_meet'],['n7','north']],
  spawn:{player:'n7',companion:'north'},chunks:[{id:'center',url:'models/district_center.glb',minX:-10,maxX:10,minZ:-11,maxZ:11}],
 }};
}
const empty=()=>readPlates(null);
test('only the calibrated street adds the case board and three reversible routes',()=>{
 const old=seed();delete old.residentPlan;
 assert.equal(withStreetErrand(old),old);
 const unchanged=seed(),m=withStreetErrand(unchanged);
 assert.ok(m.streetErrand);
 assert.equal(withStreetErrand(m),m);
 assert.equal(unchanged.layout.nodes.length,6);
 const g=createWalkSurface(m.layout.terrain);
 assert.equal(g.allowed(PLATES.board.x,PLATES.board.z),false);
 assert.equal(g.allowed(PLATES.warm.x,PLATES.warm.z),true);
 const corrupt=seed();corrupt.layout.nodes.find(n=>n.id==='n5').x+=3;
 assert.equal(withStreetErrand(corrupt),corrupt);
});
test('each actor must really return with their own plate and the request, storage, and speaker must be valid',()=>{
 const m=withStreetErrand(seed()),plan=m.streetErrand,world=createWanderWorld(m.layout);
 const storage={v:null,getItem(k){assert.equal(k,ERRAND_KEY);return this.v;},setItem(k,v){assert.equal(k,ERRAND_KEY);this.v=v;}};
 const ctx={chapter:4,loaded:['center'],residents:['xiaohua']};
 const play=(action,c=ctx)=>changePlates(storage,action,plan,world.snapshot(),c);
 world.command('companion',{type:'wait'});
 const arrive=(role,n)=>{
  assert.equal(world.command(role,{type:'move',node:n.id}),true);
  for(let i=0;i<450;i++){world.tick(.035);const a=world.snapshot()[role];if(a.node===n.id&&!a.moving&&a.target===null)return;}
  assert.fail('could not reach '+n.id+': '+JSON.stringify(world.snapshot()));
 };
 assert.equal(play('start'),null);
 arrive('player',plan.playerReturn);
 assert.equal(play('start',{...ctx,residents:[]}),null);
 assert.equal(play('start',{...ctx,chapter:3}),null);
 assert.equal(play('start',{...ctx,loaded:[]}),null);
 assert.deepEqual(play('start'),{version:1,phase:'search',mask:0});
 assert.equal(play('finish'),null);
 assert.equal(play('take-player'),null);
 arrive('player',plan.playerPick);
 const denied={getItem:()=>storage.v,setItem(){throw Error('no room');}};
 assert.throws(()=>changePlates(denied,'take-player',plan,world.snapshot(),ctx),/no room/);
 assert.equal(readPlates(storage.v).mask,0);
 assert.deepEqual(play('take-player'),{version:1,phase:'search',mask:1});
 assert.equal(play('take-player'),null);
 assert.equal(play('take-companion'),null);
 assert.ok(!platesState(plan,readPlates(storage.v),world.snapshot(),ctx).canFinish);
 arrive('companion',plan.partnerPick);
 assert.deepEqual(play('take-companion'),{version:1,phase:'search',mask:3});
 assert.equal(play('finish'),null);
 const returnReady=()=>platesState(plan,readPlates(storage.v),world.snapshot(),ctx).canCallReturn;
 assert.equal(returnReady(),false,'keep the companion off the shared leg until the player parks');
 arrive('player',plan.playerReturn);
 assert.equal(returnReady(),true);
 assert.equal(play('finish'),null,'one person alone cannot claim the task');
 arrive('companion',plan.partnerReturn);
 assert.equal(returnReady(),false);
 assert.equal(play('finish',{...ctx,residents:['yeyan']}),null);
 assert.deepEqual(play('finish'),{version:1,phase:'done',mask:3});
 assert.equal(play('finish'),null);
 assert.equal(play('start'),null);
 assert.deepEqual(readPlates(storage.v),{version:1,phase:'done',mask:3});
});
test('only legitimately available physical plates are shown, and bad saves cannot complete a board',()=>{
 assert.deepEqual(readPlates('{"version":1,"phase":"done","mask":0}'),empty());
 assert.deepEqual(readPlates('{"version":1,"phase":"new","mask":3}'),empty());
 const m=withStreetErrand(seed()),scene=new T.Scene(),r=makePlateProps(T,scene,m.streetErrand);
 const warm=r.group.getObjectByName('DroppedWarmPlate'),blue=r.group.getObjectByName('DroppedBluePlate'),
  ws=r.group.getObjectByName('ReturnedWarmPlate'),bs=r.group.getObjectByName('ReturnedBluePlate');
 assert.equal(warm.visible,false);assert.equal(ws.visible,false);
 r.set({phase:'search',mask:0});assert.equal(warm.visible,true);assert.equal(blue.visible,true);
 r.set({phase:'search',mask:1});assert.equal(warm.visible,false);assert.equal(blue.visible,true);assert.equal(ws.visible,false);
 r.frame({x:0,z:0},.05);assert.equal(r.group.visible,true);
 const y=blue.position.y;r.frame({x:0,z:0},.2);assert.notEqual(blue.position.y,y);
 r.set({phase:'done',mask:3});assert.equal(blue.visible,false);assert.equal(ws.visible,true);assert.equal(bs.visible,true);
 r.frame({x:40,z:15},.05);assert.equal(r.group.visible,false);
 r.dispose();assert.equal(scene.children.length,0);
});

test('warm plate portrait follows the actual ground prop, not the center of the HUD',()=>{
 const m=withStreetErrand(seed()),scene=new T.Scene(),props=makePlateProps(T,scene,m.streetErrand);
 const lens=new T.PerspectiveCamera(49,568/320,.1,135);
 const target=()=>props.group.getObjectByName('DroppedWarmPlate').getWorldPosition(new T.Vector3()).project(lens);
 props.set({phase:'search',mask:0});props.frame({x:-7.14,z:-.95},.2);
 assert.ok(props.warmLens(lens));lens.updateMatrixWorld();
 const at=target();assert.ok(props.pickWarm(lens,at.x,at.y));
 assert.equal(props.pickWarm(lens,at.x+.55,at.y),false);
 assert.equal(props.pickWarm(lens,NaN,at.y),false);
 assert.equal(props.pickWarm(lens,1.1,at.y),false);
 props.frame({x:40,z:15},.1);
 assert.equal(props.pickWarm(lens,at.x,at.y),false);
 props.frame({x:-7.14,z:-.95},.1);props.set({phase:'search',mask:1});
 assert.equal(props.warmLens(lens),false);
 assert.equal(props.pickWarm(lens,at.x,at.y),false);
 props.dispose();
});
