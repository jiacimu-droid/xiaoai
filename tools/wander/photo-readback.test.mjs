import test from 'node:test';
import assert from 'node:assert/strict';
import {photoCrop,photoLens,samePhotoPositions} from './photo-readback.mjs';
import {createWanderWorld} from './world-core.mjs';

test('crop keeps a centered 16:9 landscape without stretching',()=>{
 assert.deepEqual(photoCrop(800,400),{x:44,y:0,w:711,h:400});
 assert.deepEqual(photoCrop(400,800),{x:0,y:287,w:400,h:225});
 assert.equal(photoCrop(0,10),null);
});
test('camera streaming avoids far companion chunks without disabling pathfinding',()=>{
 const w=createWanderWorld({
  nodes:[{id:'west',x:0,y:0,z:0},{id:'middle',x:50,y:0,z:0},{id:'east',x:100,y:0,z:0}],
  edges:[['west','middle'],['middle','east']],spawn:{player:'east',companion:'west'},
  chunks:[{id:'west',url:'west.glb',minX:-2,maxX:2,minZ:-4,maxZ:4},
   {id:'east',url:'east.glb',minX:96,maxX:104,minZ:-4,maxZ:4}],
 });
 const start=w.snapshot();
 assert.deepEqual(w.visibleChunks(30).map(x=>x.id),['west','east']);
 assert.deepEqual(w.visibleChunksFrom([start.player,{x:98,z:4}],30).map(x=>x.id),['east']);
 assert.equal(w.command('companion',{type:'move',node:'middle'}),true);
 for(let i=0;i<400;i++)w.tick(.1);
 assert.equal(w.snapshot().companion.node,'middle');
});

test('narrow and wide WebViews preserve the vertical field of view of the saved landscape crop',()=>{
 const tangent=angle=>Math.tan(angle*Math.PI/360);
 for(const aspect of [.5,1,4/3,16/9,20/9]){
  const croppedTangent=tangent(photoLens(aspect))*Math.min(1,aspect/(16/9));
  assert.ok(Math.abs(croppedTangent-tangent(36))<1e-9);
 }
});

test('compatibility photo retry only accepts the original stationary pair',()=>{
 const p={node:'left',x:1,y:2,z:3,target:null,moving:false};
 const c={...p,node:'right',x:2};
 const shot={player:p,companion:c};
 assert.equal(samePhotoPositions(shot,structuredClone(shot)),true);
 for(const change of [{x:1.01},{moving:true},{target:'next'},{node:'other'}])
  assert.equal(samePhotoPositions(shot,{player:{...p,...change},companion:c}),false);
 assert.equal(samePhotoPositions(shot,{player:p,companion:{...c,z:4}}),false);
 assert.equal(samePhotoPositions(shot,{player:p}),false);
});
