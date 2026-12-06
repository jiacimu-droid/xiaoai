import test from 'node:test';
import assert from 'node:assert/strict';
import {teaRoomPlan,teaRoomState,teaLocalConversationAllowed,teaConversationFacts,installTeaPhoto,parseTeaPhoto,TEA_ROOM_KEY} from './tea-room.mjs';
import {createWalkSurface,createWanderWorld} from './world-core.mjs';

const entry=(id,x,z)=>({id,x,y:.14,z});
const nodes=[entry('street',4,6),entry('p',1,-2),entry('c',4,-1),entry('xp',0,5),entry('xc',5,5)];
const frame={chunk:'room',frame:'Picture_01',interior:[0,5,-3,0],street:'street',player:'p',partner:'c',exit:'xp',partnerExit:'xc'};
const survey=(x,z,cm)=>({x,z,step:.5,width:3,depth:2,cm});
const config={appearance:{teaRoom:frame},layout:{nodes,chunks:[{id:'room'}],terrain:{westSurvey:survey(0,-2,[14,14,14,14,14,14])}}};
function still(n){return {...n,moving:false,target:null};}
test('a tea room requires distinct valid stops within an actual pack',()=>{
 assert.equal(teaRoomPlan({}),null);
 const plan=teaRoomPlan(config);
 assert.equal(plan.player.id,'p');
 assert.equal(teaRoomPlan({...config,appearance:{teaRoom:{...frame,partner:'p'}}}),null);
 assert.equal(teaRoomPlan({...config,appearance:{teaRoom:{...frame,frame:'bad.png'}}}),null);
 assert.equal(teaRoomPlan({...config,appearance:{teaRoom:{...frame,exit:'c'}}}),null);
 assert.equal(teaRoomState(plan,{player:still(nodes[1])},{chapter:3}),null);
});
test('only both stopped positions and a loaded physical frame allow an independent JPEG save',()=>{
 const album={version:1,jpeg:'/9j/AAAA'},state={plan:teaRoomPlan(config),album,
  frameReady:true,view:{player:still(nodes[1]),companion:still(nodes[2])},chapter:4,loaded:['room']};
 const saved=new Map(),storage={setItem(k,v){saved.set(k,v)}};
 for(const patch of [{frameReady:false},{loaded:[]},{album:null},{album:{jpeg:'bad'}},{view:{...state.view,companion:{...state.view.companion,moving:true}}}]){
  assert.equal(installTeaPhoto({...state,storage,...patch}),null);assert.equal(saved.size,0);
 }
 assert.deepEqual(installTeaPhoto({...state,storage}),album);
 const prior=saved.get(TEA_ROOM_KEY);
 assert.throws(()=>installTeaPhoto({...state,album:{version:1,jpeg:'/9j/BBBB'},storage:{setItem(){throw new Error('quota')}}}),/quota/);
 assert.equal(saved.get(TEA_ROOM_KEY),prior);
 state.album={version:1,jpeg:'/9j/CCCC'};
 assert.deepEqual(parseTeaPhoto(prior),album);
});
test('second surveyed ground does not overwrite station heights, bridge gaps, or accept corrupt tables',()=>{
 const west=survey(-12,-3,[14,14,null,14,14,null]),station=survey(4,5,[31,31,31,31,31,31]);
 const surface=createWalkSurface({sampled:station,westSurvey:west});
 assert.equal(surface.heightAt(-11.8,-2.7),.14);
 assert.equal(surface.heightAt(-11.2,-2.7),null);
 assert.equal(surface.allowed(-11.2,-2.7),false);
 assert.equal(surface.heightAt(4.1,5.2),.31);
 assert.equal(createWalkSurface({westSurvey:{...west,width:9}}).allowed(-11.8,-2.7),false);
});
test('follow leaves the measured doorway clear until asked to enter',()=>{
 const world=createWanderWorld({
  nodes:[entry('outside',0,5),entry('gate',0,2),entry('inside',-1.6,-2),entry('hall',0,-1),entry('offAxis',3,4),entry('seat',3,-2)],
  edges:[['outside','gate'],['gate','hall'],['hall','inside'],['hall','seat'],['outside','offAxis']],
  spawn:{player:'outside',companion:'offAxis'},
  terrain:{walkable:[[-3,5,-5,7]]},
  teaTraffic:{zone:[-2,4,-4,6],room:[-2,4,-3,0],waitAt:'offAxis'},
 });
 const settled=()=>{for(let i=0;i<150;i++)world.tick(.1);return world.snapshot();};
 assert(world.command('player',{type:'move',node:'inside'}));
 let state=settled();
 assert.equal(state.player.node,'inside');assert.equal(state.companion.node,'offAxis');
 assert(world.command('player',{type:'move',node:'outside'}));
 state=settled();assert.equal(state.player.node,'outside');
 assert(world.command('player',{type:'move',node:'inside'}));settled();
 assert(world.command('companion',{type:'move',node:'seat'}));
 state=settled();assert.equal(state.companion.node,'seat');assert.equal(state.companionMode,'independent');
});

test('compact height runs retain floor and holes under the native manifest limit',()=>{
 const meta=survey(-12,-3,[14,14,null,14,14,null]);delete meta.cm;
 const valid=createWalkSurface({westSurvey:{...meta,cmRuns:[2,14,1,null,2,14,1,null]}});
 assert.equal(valid.heightAt(-11.8,-2.7),.14);
 assert.equal(valid.heightAt(-11.2,-2.7),null);
 for(const cmRuns of [[5,14],[7,14],[6,600],[0,0,6,14],[6],['6',14]]){
  assert.equal(createWalkSurface({westSurvey:{...meta,cmRuns}}).heightAt(-11.8,-2.7),null);
 }
});

test('fast ground lookup keeps the original exact survey edge, holes, and fallback ordering',()=>{
 const valid={x:0,z:0,step:.35,width:3,depth:2,cm:[14,15,32767,16,18,19]};
 const backup={x:0,z:0,step:.35,width:3,depth:2,cmRuns:[6,20]};
 const d={x:0,z:0,dx:.35,dz:.35,width:3,depth:2,cm:[35,35,35,35,35,35]};
 const hit=createWalkSurface({sampled:valid,westSurvey:backup,deck:d,
  walkable:[[1,3,1,3]],obstacles:[[1.6,1.9,1.9,2.1]]},x=>x!==2.6);
 assert.equal(hit.heightAt(0,0),.14);
 assert.equal(hit.heightAt(.175,.175),.1575);
 assert.equal(hit.heightAt(.35,0),.20);
 assert.equal(hit.heightAt(.6999999999,.2),.20);
 assert.equal(hit.heightAt(.7,.2),null);
 assert.equal(hit.heightAt(-.000001,.1),null);
 assert.equal(hit.heightAt(NaN,0),null);
 assert.equal(hit.heightAt(.2,Infinity),null);
 const isolated=createWalkSurface({sampled:valid,deck:d});
 assert.equal(isolated.heightAt(.4,.1),.35);
 assert(!isolated.allowed(.4,.1),'display-only deck fallback is not walkability');
 assert(hit.allowed(2.55,2.55));assert(!hit.allowed(2.6,2.55));assert(!hit.allowed(1.58,2));
 const steep={...valid,cm:[14,40,16,16,14,14]};
 assert.equal(createWalkSurface({sampled:steep}).heightAt(.01,.01),null);
});

test('local tea dialogue never crosses the door or talks about a room that has not loaded',()=>{
 const plan=teaRoomPlan(config),room={loaded:['room']},outside={player:still(nodes[3]),companion:still(nodes[4])};
 const inside={player:still(nodes[1]),companion:still(nodes[2])};
 assert(teaLocalConversationAllowed(plan,outside,room));
 assert.equal(teaConversationFacts(plan,outside,room),'');
 for(const view of [{...inside,player:outside.player},{...inside,companion:outside.companion}]){
  assert(!teaLocalConversationAllowed(plan,view,room));
  assert.equal(teaConversationFacts(plan,view,room),'');
 }
 assert(!teaLocalConversationAllowed(plan,inside,{loaded:[]}));
 assert.equal(teaConversationFacts(plan,inside,{loaded:[]}), '');
 assert.match(teaConversationFacts(plan,inside,room),/西边茶间室内/);
});

test('room dialogue only describes displayed props and the current pose',()=>{
 const plan=teaRoomPlan(config),view={player:still(nodes[1]),companion:still(nodes[2])};
 const live={loaded:['room'],teaSeatOK:true,teaFrameReady:true};
 assert.match(teaConversationFacts(plan,view,live),/目前没摆入合影/);
 assert.doesNotMatch(teaConversationFacts(plan,view,{...live,teaFrameReady:false,teaPhotoVisible:true}),/相框/);
 const seated=teaConversationFacts(plan,view,{...live,teaPhotoVisible:true,teaSeat:{site:'tea',kind:'seated'},teaCupBusy:true});
 assert.match(seated,/已分别坐在茶桌两侧/);
 assert.match(seated,/相框里摆着合影/);
 assert.match(seated,/还在进行/);
 assert.doesNotMatch(teaConversationFacts(plan,view,{...live,teaSeat:{site:'tea',kind:'lowering'}}),/已分别坐/);
});
