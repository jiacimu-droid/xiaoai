import test from 'node:test';
import assert from 'node:assert/strict';
import {PHOTO,photoPlan,photoLayout,photoState,photoFrame,photoRecord,parsePhoto} from './street-photo.mjs';
import {createWanderWorld} from './world-core.mjs';
import {roleOptions} from './role-bridge.mjs';
const chunks=PHOTO.chunks.map(id=>({id}));
const layout={chunks,nodes:[{id:PHOTO.player,x:61.6,y:.17,z:13.44},{id:PHOTO.partner,x:61.6,y:.17,z:11.34}]};
const plan=photoPlan(layout);
const still=point=>({...point,target:null,moving:false});
const done={player:still(plan.player),companion:still(plan.partner)};
test('both distinct positions and loaded scenery are required, old packs stay playable',()=>{
 assert.equal(photoPlan({...layout,chunks:[]}),null);
 assert.equal(photoPlan({...layout,nodes:[plan.player,{...plan.player,id:PHOTO.partner}]}),null);
 assert.equal(photoState(plan,done,3,PHOTO.chunks),null);
 assert.equal(photoState(plan,done,4,PHOTO.chunks.slice(1)).canShoot,false);
 assert.equal(photoState(plan,done,4,PHOTO.chunks).canShoot,true);
 for(const bad of [done.player,{...done.companion,moving:true},{...done.companion,target:'somewhere'}])
  assert.equal(photoState(plan,{...done,companion:bad},4,PHOTO.chunks).canShoot,false);
 const offer=roleOptions(2,layout.nodes,[],4);
 assert.equal(offer.find(o=>o.id==='street').node,PHOTO.partner);
});

test('a fixed shot frame has a distinct camera and safe, bounded local photo records',()=>{
 const f=photoFrame(plan.player,plan.partner);
 assert.ok(f.eye.x>f.aim.x+3);
 assert.equal(photoFrame(plan.player,plan.player),null);
 assert.equal(photoFrame({x:2,y:NaN,z:6},plan.partner),null);
 const record=photoRecord('data:image/jpeg;base64,/9j/AA==');
 assert.deepEqual(parsePhoto(JSON.stringify(record)),record);
 for(const bad of ['data:text/html;base64,/9j/a','data:image/jpeg;base64,xyz','data:image/jpeg;base64,/9j/'+('a'.repeat(300000))])
  assert.equal(photoRecord(bad),null);
 assert.equal(parsePhoto(JSON.stringify({...record,version:2})),null);
 assert.equal(parsePhoto('{bad'),null);
});

test('each street approach reaches the companion slot after the player is already standing',()=>{
 const layout={
  nodes:[...planPoints(),{id:'newstreet_19',x:59.08,y:.17,z:13.44},{id:'newstreet_21',x:64.12,y:.17,z:13.44}],
  edges:[['newstreet_19',PHOTO.player],['newstreet_21',PHOTO.player],[PHOTO.player,PHOTO.partner]],
  chunks:PHOTO.chunks.map(id=>({id,url:id+'.glb',minX:52,maxX:72,minZ:9,maxZ:15})),
  terrain:{walkable:[[52,72,9,15]],obstacles:[]}
 };
 for(const start of ['newstreet_19','newstreet_21']){
  const world=createWanderWorld(photoLayout({...layout,spawn:{player:PHOTO.player,companion:start}}));
  assert.equal(world.command('companion',{type:'move',node:PHOTO.partner}),true);
  for(let i=0;i<80;i++)world.tick(.05);
  assert.equal(photoState(photoPlan(layout),world.snapshot(),4,PHOTO.chunks).canShoot,true);
 }
 const blocked={...layout,terrain:{...layout.terrain,obstacles:[[59.9,60.9,12.1,13.2]]}};
 assert.ok(!photoLayout(blocked).edges.some(e=>e.includes('newstreet_19')&&e.includes(PHOTO.partner)));
});
function planPoints(){return [plan.player,plan.partner];}
