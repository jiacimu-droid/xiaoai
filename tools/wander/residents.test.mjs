import test from 'node:test';
import assert from 'node:assert/strict';
import * as three from '../live2d/node_modules/three/build/three.module.js';
import {withResidents,nearbyResident,residentDrawSelection,stageResidents,conversationLens,residentLanding,westResidentShelter} from './residents.mjs';
import {withHashiraResidents} from './hashira-residents.mjs';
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
 const group=scene.getObjectByName('TownResidents'),body=group.children[0];
 level.update({x:100,z:0,y:0},[],.1);
 assert.equal(group.children.length,0,'offscreen rig is not walked by Three');
 assert.equal(disposals.length,0,'detach is not disposal');
 level.update(ground,['center'],.1);
 assert.equal(group.children[0],body,'quick return reuses the same model');
 assert.equal(requests.length,1);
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

test('a patrol invitation begins at the visible resident and dismissal resumes the same patrol point',async()=>{
 const pt=(x,z)=>({x,y:.14,z,yaw:0,target:null,moving:false});
 const home=pt(0,0),mid=pt(0,3),far=pt(0,7);
 const site={id:'xiaohua',chunk:'center',url:'models/resident-xiaohua.glb',p:home,meet:{...mid,id:'meet'},yaw:0,patrol:[home,mid,far]};
 const terrain={walkable:[[-12,12,-4,17]],obstacles:[[-.34,.34,-.34,.34],[-1,-.85,6.5,7.5]]};
 const scene=new three.Scene(),body=new three.Group();
 const mesh=new three.Mesh(new three.BoxGeometry(.5,1.6,.4),new three.MeshBasicMaterial());mesh.position.y=.8;body.add(mesh);
 const idle=new three.AnimationClip('Idle',1,[new three.NumberKeyframeTrack('.rotation[x]',[0,1],[0,0])]);
 const level=stageResidents({THREE:three,scene,loader:{loadAsync:async()=>({scene:body,animations:[idle]})},plan:[site],terrain});
 const visible=['center'],step=(player,dt=.1)=>level.update(player,visible,dt,null);
 const n={...pt(1.4,7),id:'safe-leaf'}, nodes=[n], path=id=>id===n.id?[n]:null;
 step(pt(8,6));assert.equal(level.guide('xiaohua',nodes,path),null,'no claim before model is visible');
 await new Promise(setImmediate);
 for(let i=0;i<160;i++)step(pt(8,6));
 let player=pt(1.4,7);step(player);
 const anchor={...level.locations()[0].p};
 assert.ok(anchor.z>6.8);
 assert.equal(level.guide('xiaohua',[{...pt(-1.4,7),id:'wall'}],()=>[n]),null);
 assert.equal(level.guide('xiaohua',nodes,path)?.id,n.id,'use the current sidewalk, not the old stand');
 assert.equal(level.lead("xiaohua",pt(-1.4,7)),false,"proximity cannot start a walk through a physical barrier");
 assert.equal(level.lead('xiaohua',player),true);
 assert.equal(level.following(),'xiaohua');
 assert.equal(level.guide('xiaohua',nodes,path),null,'do not chase a resident already accompanying the player');
 assert.ok(Math.hypot(body.position.x-anchor.x,body.position.z-anchor.z)<.01,'no pop when inviting a resident on patrol');
 assert.deepEqual(level.locations()[0].p,anchor);
 step(player);assert.deepEqual(level.locations()[0].p,anchor);
 for(let i=1;i<=20;i++){player=pt(1.4,7+i*.2);step(player);}
 for(let i=0;i<46;i++)step(player);
 const walked=level.locations()[0].p;
 assert.ok(walked.z>8,'resident goes along the actual walk, not from the old spawn');
 level.dismiss();
 assert.equal(level.following(),null);
 for(let i=0;i<100&&level.locations()[0].walking;i++)step(player);
 assert.equal(level.locations()[0].walking,false);
 assert.deepEqual(level.locations()[0].p,anchor);
 for(let i=0;i<130;i++)step(pt(8,7));
 assert.ok(level.locations()[0].p.z<anchor.z,'original patrol continues after returning');
 level.dispose();
});

test('the active resident turns from a rear approach and releases the facing without changing places',async()=>{
 const pt=(x,z,y=.14)=>({x,y,z,target:null,moving:false});
 const home=pt(0,0),site={id:'yeyan',chunk:'center',url:'models/resident-yeyan.glb',p:home,
   meet:{...pt(0,1.2),id:'meet'},yaw:0,patrol:[home,pt(0,1.2),pt(0,4)]};
 const terrain={walkable:[[-8,8,-5,8]],obstacles:[[-.34,.34,-.34,.34],[.65,.76,-2,2]]};
 const scene=new three.Scene(),body=new three.Group();
 const mesh=new three.Mesh(new three.BoxGeometry(.5,1.6,.4),new three.MeshBasicMaterial());
 mesh.position.y=.8;body.add(mesh);
 const idle=new three.AnimationClip('Idle',1,[new three.NumberKeyframeTrack('.rotation[x]',[0,1],[0,0])]);
 const level=stageResidents({THREE:three,scene,loader:{loadAsync:async()=>({scene:body,animations:[idle]})},plan:[site],terrain});
 const behind=pt(0,-1.45),step=(p,id)=>level.update(p,['center'],1/60,null,id);
 const yaw=()=>body.rotation.y,face=()=>Math.cos(yaw());
 step(behind);await new Promise(setImmediate);
 const across=pt(1.45,0);
 assert.equal(nearbyResident([{...site,roaming:true}],across,['yeyan'])?.id,'yeyan','distance alone would select them');
 assert.equal(level.nearby(across),null,'no on-screen invitation from behind the real obstacle');
 assert.equal(level.dialogueTarget('yeyan',across),null,'do not aim the camera through the obstacle');
 assert.equal(level.lead('yeyan',across),false);
 assert.equal(level.nearby(behind)?.id,'yeyan','the normal route to the resident still works');
 assert.ok(level.dialogueTarget('yeyan',behind));
 for(let i=0;i<60;i++){step(across,'yeyan');assert.equal(yaw(),0,'a wall blocks facing');}
 for(const other of ['ximen',null]){step(behind,other);assert.equal(yaw(),0);}
 step(behind,'yeyan');assert(face()<1&&face()>0,'turns smoothly instead of popping');
 for(let i=0;i<50;i++)step(behind,'yeyan');
 assert(face()<-.999,'talking to someone behind the resident reveals their face');
 assert.deepEqual(body.position.toArray(),[home.x,home.y,home.z]);
 assert.deepEqual(level.locations()[0].p,{x:home.x,y:home.y,z:home.z},'no change to the patrol point');
 for(let i=0;i<60;i++)step(behind,null);
 assert(face()>.999,'releasing dialogue restores patrol facing');
 level.dispose();
});

test('dialogue keeps the chosen resident even when another is closer',()=>{
 const p={x:0,y:0,z:0,target:null,moving:false};
 const a={id:'a',p:{x:0,y:0,z:1.5},meet:p};
 const b={id:'b',p:{x:0,y:0,z:1},meet:p};
 assert.equal(nearbyResident([a,b],p,['a','b']).id,'b');
 assert.equal(nearbyResident([a,b],p,['a','b'],'a').id,'a');
 assert.equal(nearbyResident([a,b],p,['b'],'a'),null);
});
test('conversation lens tracks the actual speaker upper body and adapts to model size and distance',()=>{
 const player={x:0,y:0,z:0};
 const small=conversationLens(player,{x:0,y:0,z:1.5,height:1.5},2);
 const tall=conversationLens(player,{x:0,y:0,z:1.5,height:2},2);
 assert.ok(small.aim[1]>.75&&small.aim[1]<1.5);
 assert.ok(tall.aim[1]>small.aim[1]&&tall.fov>small.fov);
 assert.equal(tall.aim[2],1.5);
 assert.ok(conversationLens(player,{x:0,y:0,z:.65,height:2},2).fov>tall.fov);
 assert.ok(conversationLens(player,{x:0,y:0,z:1.5,height:2},.5).fov>tall.fov);
});

test('nine-pillar visitors can be greeted without disabling their collider or real walls',async()=>{
 const pt=(x,z)=>({x,y:.05,z,target:null,moving:false});
 const a={...pt(0,0),id:'n2'},b={...pt(8,0),id:'s12'};
 const make=(obstacles=[])=>withHashiraResidents({hashiraLocal:true,layout:{
  nodes:[a,b],edges:[[a.id,b.id]],terrain:{walkable:[[-6,14,-8,8]],obstacles},
 }});
 const original=make();
 assert.equal(original.residentPlan.length,2);
 async function exercise({layout},site,blocked){
  const scene=new three.Scene(),body=new three.Group();
  const mesh=new three.Mesh(new three.BoxGeometry(.5,1.6,.4),new three.MeshBasicMaterial());mesh.position.y=.8;body.add(mesh);
  const idle=new three.AnimationClip('idle',1,[new three.NumberKeyframeTrack('.rotation[x]',[0,1],[0,0])]);
  const level=stageResidents({THREE:three,scene,loader:{loadAsync:async()=>({scene:body,animations:[idle]})},plan:[site],terrain:layout.terrain});
  const player={...site.meet,moving:false,target:null};
  level.update(player,['center'],.02);await new Promise(setImmediate);
  assert.ok(level.loaded().includes(site.id));
  assert.equal(createWalkSurface(layout.terrain).allowed(site.p.x,site.p.z),false);
  assert.equal(createWalkSurface(layout.terrain).allowed(player.x,player.z),true);
  assert.equal(level.nearby(player,site.id)?.id,blocked?undefined:site.id);
  assert.equal(Boolean(level.dialogueTarget(site.id,player)),!blocked);
  level.dispose();
 }
 for(const site of original.residentPlan)await exercise(original,site,false);
 const site=original.residentPlan[0],mid=pt((site.p.x+site.meet.x)/2,(site.p.z+site.meet.z)/2);
 const wall=[mid.x-.04,mid.x+.04,mid.z-.04,mid.z+.04];
 await exercise({...original,layout:{...original.layout,terrain:{...original.layout.terrain,
  obstacles:[...original.layout.terrain.obstacles,wall]}}},site,true);
});

test('resident route uses real same-floor visible reach, checks network reachability, and avoids the patrol footprint',()=>{
 const p={id:'yeyan',roaming:true,p:{x:4,y:0,z:4}};
 const nodes=[
  {id:'old-meetpoint',x:0,y:0,z:0},
  {id:'other-floor',x:5.36,y:.6,z:4},
  {id:'overlap',x:4.25,y:0,z:4},
  {id:'across-wall',x:5.36,y:0,z:4},
  {id:'unreachable',x:4,y:0,z:5.36},
  {id:'reachable',x:2.5,y:0,z:4},
 ];
 const calls=[],path=[{x:1,y:0,z:4},nodes.at(-1)];
 const preview=id=>{calls.push(id);return id==='reachable'?path:null;};
 assert.deepEqual(residentLanding(p,nodes,preview,n=>n.id!=='across-wall'),{id:'reachable',path});
 assert.deepEqual(calls,['unreachable','reachable']);
 assert.equal(residentLanding({...p,walking:true},nodes,preview,()=>true),null);
 assert.equal(residentLanding({...p,roaming:false},nodes,preview,()=>true),null);
});

test('Xiaohua leads along actual segments, waits for the player behind and can be stopped without moving her',()=>{
 const pt=x=>({x,y:.12,z:0}),me=(x,z=1.45)=>({x,y:.12,z});
 const route=[0,2,5,7].map(pt),site={id:'xiaohua',p:route[0],yaw:0};
 const pass=residentPatrol(site,route,{clearLine:()=>true});
 assert.equal(pass.read().atLookout,false);
 assert.equal(pass.startGuide(),true);assert.equal(pass.startGuide(),false);
 for(let i=0;i<90;i++)pass.step(me(0),null,.1);
 assert(pass.read().position.x>3&&pass.read().position.x<4.2);
 assert.equal(pass.read().atLookout,false);
 const stopped=pass.read().position;
 pass.step(me(5),{...stopped,x:stopped.x+.9},.1);
 assert.deepEqual(pass.read().position,stopped);
 pass.stopGuide();
 assert.equal(pass.read().guiding,false);
 assert.deepEqual(pass.read().position,stopped);
 assert.equal(pass.startGuide(),true);
 for(let i=0;i<115;i++)pass.step(me(5.9),null,.1);
 assert.deepEqual(pass.read().position,pt(7));assert.equal(pass.read().atLookout,true);
 assert.equal(pass.read().guiding,false);assert.equal(pass.startGuide(),false);
 for(let i=0;i<300;i++)pass.step(me(12),null,.1);
 assert.equal(pass.read().atLookout,false);
 assert.equal(residentPatrol({...site,id:'yeyan'},route,{clearLine:()=>true}).startGuide(),false);
});

test('resident selection rechecks movement, asset changes and follow without altering stable tie or retain rules',()=>{
 const plan=[
  {p:{x:5,z:0},chunk:'a'},
  {p:{x:-5,z:0},chunk:'a'},
  {p:{x:21,z:0},zone:'mall'},
  {p:{x:-20,z:0},zone:'food'},
  {p:{x:0,z:10},visitor:true}
 ];
 const slots=plan.map(r=>({r,desired:false})),select=residentDrawSelection(slots);
 const old=slots.map(s=>({...s})),loaded=['a'],steps=[
  [0,0,loaded,-1],[0,0,['a'],-1],[10,0,['a'],-1],[0,0,['a'],-1],
  [-6,1,['new_street_surface'],-1],[0,0,['a'],3],[0,0,['a'],3],[0,0,['a'],-1],
  [0,0,[],-1],[0,0,loaded,-1],[0,0,loaded,2],[0,0,loaded,-1]
 ];
 for(const [x,z,assets,idx] of steps){
  const dist=s=>Math.hypot(x-s.r.p.x,z-s.r.p.z),out=old[idx];
  const wanted=old.filter(s=>s!==out&&((s.r.visitor||s.r.zone==='mall')?assets.length>0:
    s.r.zone==='food'?assets.includes('new_street_surface')||assets.includes('new_street_facades'):
    assets.includes(s.r.chunk))&&dist(s)<(s.desired?23:18))
    .sort((a,b)=>dist(a)-dist(b)).slice(0,out?1:2);
  for(const s of old)s.desired=s===out||wanted.includes(s);
  select({x,z},assets,slots[idx]);
  assert.deepEqual(slots.map(s=>s.desired),old.map(s=>s.desired));
 }
 const cached=residentDrawSelection(slots),here={x:0,z:0};
 cached(here,loaded);assert.deepEqual(slots.map(s=>s.desired),[true,true,false,false,false]);
 loaded[0]='other';cached(here,loaded);assert.deepEqual(slots.map(s=>s.desired),[false,false,false,false,true]);
});

test('Xiaohua goes around a stationary companion only when a clear approach still reaches her real mark',()=>{
 const pt=(x,z=0)=>({x,y:.055,z});
 const route=[-2.5,0,3,7].map(x=>pt(x));
 const player=pt(7,1.35),companion=pt(4.69,-.12);
 for(const blockedSide of [false,true]){
  const surface=createWalkSurface({walkable:[[-4,10,blockedSide?-.49:-2,blockedSide?.49:2]],obstacles:[]});
  const guide=residentPatrol({id:'xiaohua',p:route[0],yaw:0},route,surface);
  assert(guide.startGuide());
  let steppedAside=false;
  for(let i=0;i<850&&guide.read().guiding;i++){
   // Walk together to the area, then keep the actual player on the parallel footpath.
   const before=guide.read().position;
   const user=i<180?pt(Math.min(7,before.x+1.5),1.35):player;
   guide.step(user,companion,.04);
   const now=guide.read().position;
   steppedAside||=Math.abs(now.z)>.8;
   assert(surface.clearLine(before,now));
   assert(Math.hypot(companion.x-now.x,companion.z-now.z)>=1.05-1e-8);
  }
  assert.equal(steppedAside,!blockedSide);
  if(blockedSide){assert.equal(guide.read().atLookout,false);assert(guide.read().guiding);}
  else {assert.deepEqual(guide.read().position,route.at(-1));assert.equal(guide.read().atLookout,true);}
 }
});

test('a rest on the way to the scouting mark cannot open a dialogue that stops the tour',()=>{
 const p={x:7,y:.055,z:1.35,target:null,moving:false};
 const r={id:'xiaohua',p:{x:6.9,y:.055,z:.10},roaming:true,moving:false,guiding:true};
 assert.equal(nearbyResident([r],p,['xiaohua'],'xiaohua'),null);
 assert.equal(nearbyResident([{...r,guiding:false,atLookout:true}],p,['xiaohua'],'xiaohua')?.id,'xiaohua');
});

test('only the authored station walker takes the loaded rain route and resumes a dry patrol without jumping',()=>{
 const p=(x,z=0)=>({x,y:.19,z}),route=[p(0),p(1),p(2),p(3)],path=[p(2),p(2,1),p(2,2),p(3,2)];
 const shape={clearLine:()=>true},host={id:'yeyan',p:route[0],yaw:0,shelter:{chunk:'metro_hall',path}};
 const a=residentPatrol(host,route,shape),b=residentPatrol({...host,id:'xiaohua'},route,shape);
 function tick(n,rain,ready,block=null){
  for(let i=0;i<n;i++){
   const before=a.read().position;
   a.step(null,block,.1,rain,ready);b.step(null,null,.1,rain,ready);
   const after=a.read().position;
   assert(Math.hypot(before.x-after.x,before.z-after.z)<=.119);
  }
 }
 tick(120,true,false);
 assert.equal(a.read().position.z,0,'no movement into an unloaded hall');
 assert.equal(a.read().sheltered,false);
 tick(130,true,true);
 assert.deepEqual(a.read().position,path.at(-1));
 assert.equal(a.read().sheltered,true);
 assert.equal(b.read().sheltered,false);
 a.step(null,null,0,false,true);
 assert.equal(a.read().sheltered,true,'a speaking resident does not leave mid-line');
 tick(20,false,true,p(2,2));assert.deepEqual(a.read().position,path.at(-1));
 tick(80,false,true);assert.equal(a.read().position.z,0);
 assert.equal(a.read().sheltered,false);
});
test('rain shelter is disabled for an unroofed, invalid or blocked pack',()=>{
 const names=['metro_mouth','metro_tile_58_14','metro_exit_you','metro_tile_63_14','metro_tile_67_16','metro_separate','metro_tile_71_14','metro_tile_75_13'];
 const map=new Map(names.map((id,i)=>[id,{id,x:122+i,y:.31,z:11.725}]));
 const blocked=(a,b)=>!(a.x===128&&b.x===129);
 const layout={chunks:[{id:'metro_hall'}],edges:[['metro_tile_71_14','metro_tile_75_13']]};
 const config={chunk:'metro_hall',entrance:'metro_mouth',interior:[127.7,152,7.5,31.8]};
 const surface={allowed:()=>true,heightAt:()=>.31,clearLine:()=>true};
 assert(westResidentShelter(layout,config,map,surface));
 assert.equal(westResidentShelter(layout,{...config,interior:[127.7,152,11,31.8]},map,surface),null);
 assert.equal(westResidentShelter(layout,config,map,{...surface,clearLine:blocked}),null);
 assert.equal(westResidentShelter(layout,config,new Map(),surface),null);
});

test('a world tap hits the actual visible resident, never a miss, blocked ray or a moving player',async()=>{
 const p=(x,z,y=.14)=>({x,y,z,moving:false,target:null});
 const home=p(0,0),meet=p(0,1.32),site={id:'yeyan',chunk:'center',url:'models/resident-yeyan.glb',p:home,meet,yaw:0};
 const terrain={walkable:[[-8,8,-7,8]],obstacles:[[.65,.83,-2,2],[-.34,.34,-.34,.34]]};
 const scene=new three.Scene(),body=new three.Group();
 const mesh=new three.Mesh(new three.BoxGeometry(.5,1.6,.4),new three.MeshBasicMaterial());
 mesh.position.y=.8;body.add(mesh);
 const idle=new three.AnimationClip('Idle',1,[new three.NumberKeyframeTrack('.rotation[x]',[0,1],[0,0])]);
 const level=stageResidents({THREE:three,scene,loader:{loadAsync:async()=>({scene:body,animations:[idle]})},plan:[site],terrain});
 const lens=new three.PerspectiveCamera(42,1.7,.09,100);
 function eye(x,z){lens.position.set(x,1.42,z);lens.lookAt(0,1.12,0);}
 try{
  level.update(meet,['center'],.05); await new Promise(setImmediate);
  eye(-3,0);
  assert.equal(level.pick(meet,null,lens,0,0),'yeyan');
  assert.equal(level.pick(meet,null,lens,.95,.85),null);
  assert.equal(level.pick({...meet,moving:true},null,lens,0,0),null);
  assert.equal(level.pick(meet,p(-1.45,0),lens,0,0),null,'companion is optically in front');
  eye(3,0);assert.equal(level.pick(meet,null,lens,0,0),null,'wall blocks camera ray');
  eye(-3,0);mesh.visible=false;
  assert.equal(level.pick(meet,null,lens,0,0),null);
 }finally{level.dispose();}
});
