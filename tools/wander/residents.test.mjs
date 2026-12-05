import test from 'node:test';
import assert from 'node:assert/strict';
import * as three from '../live2d/node_modules/three/build/three.module.js';
import {withResidents,nearbyResident,stageResidents} from './residents.mjs';
import {residentPatrol} from './resident-follow.mjs';
import {createWalkSurface,createWanderWorld} from './world-core.mjs';

function worldSeed(){
 const keys=['n7','n12','vending_wait','metro_mouth'],ids=['xiaohua','xiaoyan','ximen','yeyan'];
 const s=keys.map((id,i)=>({id,x:2+i*19,y:.14,z:0})),nodes=[...s,{id:'other',x:2,y:.14,z:-3}];
 const chunkIds=['center','east','new_street_surface','new_street_vista'];
 return {layout:{
  nodes,edges:[...s.slice(1).map((v,i)=>[s[i].id,v.id]),['n7','other']],
  spawn:{player:'n7',companion:'other'},chunks:chunkIds.map(id=>({id,url:'models/world.glb',minX:0,maxX:80,minZ:-8,maxZ:5})),
  terrain:{walkable:[[-3,80,-8,5]],obstacles:[]},
 },appearance:{residents:ids.map((id,i)=>({id,anchor:keys[i],url:'models/resident-'+id+'.glb',p:{x:s[i].x,y:.14,z:2.8},
  meet:{x:s[i].x,y:.14,z:1.5,yaw:Math.PI}}))}};
}
test('legacy packs stay unchanged; exact four residents stand outside existing routes',()=>{
 const original=worldSeed(),legacy={layout:original.layout,appearance:{}};
 assert.equal(withResidents(legacy),legacy);
 const changed=withResidents(original),r=changed.residentPlan[0];
 assert.equal(changed.residentPlan.length,4);
 assert.equal(original.layout.nodes.length,5);
 const g=createWalkSurface(changed.layout.terrain);
 assert.equal(g.allowed(r.p.x,r.p.z),false);
 assert.equal(g.allowed(r.meet.x,r.meet.z),true);
 const w=createWanderWorld(changed.layout);w.command('companion',{type:'wait'});
 assert.equal(nearbyResident(changed.residentPlan,w.snapshot().player,['xiaohua']),null);
 assert.equal(w.command('player',{type:'move',node:r.meet.id}),true);
 for(let i=0;i<250;i++)w.tick(.035);
 const parked=w.snapshot().player;
 assert.equal(parked.node,r.meet.id);
 assert.equal(nearbyResident(changed.residentPlan,parked,[])?.id,undefined);
 assert.equal(nearbyResident(changed.residentPlan,{...parked,moving:true},['xiaohua']),null);
 assert.equal(nearbyResident(changed.residentPlan,parked,['xiaohua']).id,'xiaohua');
 assert.equal(nearbyResident(changed.residentPlan,{...parked,z:4},['xiaohua']),null);
 assert.equal(w.command('player',{type:'move',node:'n12'}),true);
 for(let i=0;i<700;i++)w.tick(.035);
 assert.equal(w.snapshot().player.node,'n12','resident must not block the normal street');
});
test('resident attachments reject duplicate identity, wrong asset URL and occupied navigation',()=>{
 for(const edit of [
  r=>r[0].url='https://example.invalid/resident.glb',
  r=>r[1]=r[0],
  r=>r[0].p={x:4,y:.14,z:.05},
  r=>r[1].meet.z=8,
 ]){
  const draft=worldSeed();edit(draft.appearance.residents);assert.equal(withResidents(draft),draft);
 }
});
test('resident models lazy load, animate and release on leaving; a late load cannot resurrect them',async()=>{
 const p=withResidents(worldSeed()).residentPlan,scene=new three.Scene();
 const {VectorKeyframeTrack,AnimationClip,Group,Mesh,MeshBasicMaterial,BoxGeometry}=three;
 const requests=[],disposals=[];
 const make=()=>{const root=new Group(),box=new Mesh(new BoxGeometry(.4,1.65,.32),new MeshBasicMaterial());
  box.position.y=.825;box.geometry.addEventListener('dispose',()=>disposals.push(1));root.add(box);
  return {scene:root,animations:[new AnimationClip('Idle',1,[new VectorKeyframeTrack('.position',[0,1],[0,0,0,.01,0,0])])]};
 };
 const loader={loadAsync:url=>new Promise(resolve=>requests.push({url,resolve}))},level=stageResidents({THREE:three,scene,loader,plan:p});
 const ground=p[0].p;
 level.update(ground,[],.10);assert.equal(requests.length,0);
 level.update(ground,['center'],.1);assert.equal(requests.length,1);assert.deepEqual(level.loaded(),[]);
 requests[0].resolve(make());await new Promise(setImmediate);
 assert.deepEqual(level.loaded(),['xiaohua']);
 for(let i=0;i<80;i++)level.update({x:100,z:0,y:0},[],.1);
 assert.deepEqual(level.loaded(),[]);assert.equal(disposals.length,1);
 level.update(ground,['center'],.1);assert.equal(requests.length,2);
 level.dispose();requests[1].resolve(make());await new Promise(setImmediate);
 assert.equal(disposals.length,2);assert.equal(scene.children.length,0);
});

test('the two non-shop residents have checked paths and stop when a player approaches',()=>{
 const plan=withResidents(worldSeed()).residentPlan;
 assert.equal(plan[0].patrol,undefined);
 assert.equal(plan[1].patrol,undefined);
 for(const person of plan.slice(2)){
  assert.ok(person.patrol?.length>=3);
  const walk=residentPatrol(person,person.patrol,{clearLine:()=>true});
  for(let i=0;i<80;i++)walk.step({x:1000,z:1000},null,.1);
  const before=walk.read().position;
  assert.notDeepEqual(before,person.p);
  for(let i=0;i<30;i++)walk.step(before,null,.1);
  assert.deepEqual(walk.read().position,before);
  assert.equal(walk.read().moved,0);
 }
});

test('shop handover keeps the names and assets tied to people, and old navigation points tied to places',()=>{
 const m=worldSeed(),layout=m.layout;
 layout.mall=true;
 layout.nodes.push({id:'mall_fashion',x:-62,y:.05,z:18.1});
 layout.terrain.walkable.push([-74,-53,14,34]);
 const {residentPlan:cast,layout:map}=withResidents(m);
 const by=id=>cast.find(r=>r.id===id);
 const merchant=by('ximen'),wanderer=by('xiaohua');
 assert.equal(merchant.zone,'mall');assert.equal(merchant.url,'models/resident-ximen.glb');
 assert.equal(merchant.meet.id,'town_resident_xiaohua');
 assert.equal(merchant.patrol,undefined);assert.equal(merchant.name,'西门');
 assert.equal(wanderer.url,'models/resident-xiaohua.glb');assert(wanderer.patrol?.length>=3);
 assert.equal(wanderer.meet.id,'town_resident_xiaohua_street');
 assert.equal(by('xiaoyan').patrol,undefined);assert(by('yeyan').patrol?.length>=3);
 assert.deepEqual(map.nodes.find(n=>n.id==='town_resident_ximen'),{id:'town_resident_ximen',x:40,y:.14,z:1.5});
 assert.equal(map.nodes.filter(n=>n.id===merchant.meet.id).length,1);
});
