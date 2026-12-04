import assert from 'node:assert/strict';import test from 'node:test';
import {makeTofuCard,readTofuCard,tofuPlan,tofuState,tofuVisible,tofuWindow} from './tofu-postcard.mjs';
const nodes=[{id:'tofu_player9',x:103.325,y:.135,z:53.575},{id:'tofu_companion12',x:100.575,y:.135,z:53.575}];
const layout={nodes,chunks:[{id:'tofu',url:'models/tofu-game-space.glb'}],terrain:{tofuSurvey:{}}};
const config={layout,appearance:{tofu:{chunk:'tofu',display:'TofuSignOriginal',playerNode:nodes[0].id,companionNode:nodes[1].id}}};
const body=n=>({...n,node:n.id,moving:false,target:null});
test('legacy v20 maps never show the new destination; known original landmarks are required',()=>{
 assert.equal(tofuPlan({layout}),null);const p=tofuPlan(config);assert.ok(p);
 assert.equal(tofuPlan({...config,layout:{...layout,chunks:[]}}),null);
 assert.equal(tofuPlan({...config,layout:{...layout,terrain:{}}}),null);
});
test('only the loaded real landmark and both truly parked characters can print',()=>{
 const p=tofuPlan(config),v={player:body(nodes[0]),companion:body(nodes[1])},s={chapter:4,unlocked:true,loaded:['tofu'],sign:true};
 assert.ok(tofuState(p,v,s).canPrint);
 assert.equal(tofuState(p,v,{...s,sign:false}).canPrint,false);
 assert.equal(tofuState(p,v,{...s,unlocked:false}),null);
 assert.equal(tofuState(p,{...v,companion:{...v.companion,target:'walk'}},s).canPrint,false);
 assert.equal(tofuState(p,{...v,player:{...v.player,y:2}},s).canPrint,false);
});
test('bound only the new district, with hysteresis when walking back and without mutating other requests',()=>{
 const chunks=['lobby','tofu','south_street','metro'].map(id=>({id}));
 assert.deepEqual(tofuVisible(chunks,true).map(x=>x.id),['tofu','south_street']);
 assert.equal(tofuVisible(chunks,false),chunks);
 assert.ok(tofuWindow({x:124,z:64}));assert.equal(tofuWindow({x:128,z:64}),false);
 assert.ok(tofuWindow({x:128,z:64},true));assert.equal(tofuWindow({x:130,z:64},true),false);
});
test('postcard entries are bounded JPEG records and never consume the original photo key',()=>{
 assert.equal(makeTofuCard('data:text/html,not-a-picture'),null);
 const value=makeTofuCard('data:image/jpeg;base64,/9j/AAAA');
 assert.deepEqual(readTofuCard(JSON.stringify(value)),value);
 assert.equal(readTofuCard('{"jpeg":"skip"}'),null);
});
