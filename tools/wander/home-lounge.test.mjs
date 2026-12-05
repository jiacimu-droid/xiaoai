import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {HOME,homeLayout} from './home-room.mjs';
import {BEDROOM,HOME_LOUNGE as L,bedroomLayout,readBedroom,cabinFurnitureBlocks,inHomeLounge} from './home-bedroom.mjs';
import {WINDOW} from './bedroom-window.mjs';
import {buildBedroom} from './home-bedroom-scene.mjs';
import {createWalkSurface,createWanderWorld} from './world-core.mjs';

function floorplan(){
 const x=-51.25,z=7,width=51,depth=145,step=.25;
 const cm=Array.from({length:width*depth},(_,i)=>{
  const a=x+i%width*step,b=z+Math.floor(i/width)*step;
  return (a>=-47.23&&a<=-44.73&&b>=7.25&&b<=13.25||a>=-50.75&&a<=-42.25&&b>=13.25&&b<=32)?5:null;
 });
 const landing={id:'river_landing',x:-45.98,y:.05,z:12},path={id:'river_path_1',x:-46.7,y:.05,z:16};
 return homeLayout({riverWalk:true,nodes:[landing,path],edges:[[landing.id,path.id]],spawn:{player:landing.id,companion:path.id},chunks:[],
  terrain:{walkable:[[-48,-44,8,14]],riverSurvey:{x,z,width,depth,step,cm}}});
}
const center=r=>({x:(r[0]+r[1])/2,y:L.floor,z:(r[2]+r[3])/2});

test('the widened bedroom retains its two beds, and the large lounge opens on actual collision floor',()=>{
 const old=floorplan(),l=bedroomLayout(old);
 assert.equal(l.riverHomeLounge,true);assert.equal(bedroomLayout(l),l);
 assert(L.east-L.west>6&&L.north-L.south>4.5);
 assert.equal(old.nodes.some(n=>n.id===L.points.rug.id),false);
 assert.equal(l.destinations.at(-1).id,L.points.rug.id);
 assert.equal(BEDROOM.points.furnish.id,'bedroom_furnish');
 assert.notEqual(WINDOW.stand.id,BEDROOM.points.furnish.id);
 for(const slot of ['south','north']){
  const g=createWalkSurface(l.terrain,(x,z)=>!cabinFurnitureBlocks(slot,x,z));
  assert(g.clearLine(BEDROOM.points.mid,BEDROOM.points.cross));
  assert(g.clearLine(BEDROOM.points.cross,L.points.door));
  assert(g.clearLine(L.points.door,L.points.entry));
  assert(g.clearLine(L.points.entry,L.points.rug));
  assert(g.clearLine(L.points.rug,L.points.player));
  for(const r of [BEDROOM.footSouth,BEDROOM.footNorth,L.sofa,L.table,L.bookcase]){
   const {x,z}=center(r);assert(!g.allowed(x,z),'furniture leaks its footprint');
  }
  assert(!g.allowed(-36.2,L.south),'partition should not turn into a doorway');
  assert(!g.allowed(L.east-.06,15.1),'not a new route into the water');
  assert(!g.allowed(L.west-.40,15.1),'not a shortcut in the embankment gap');
 }
});

test('two distinct avatars can actually enter, stand together and restore the original or new checkpoint',()=>{
 const l=bedroomLayout(floorplan()),opts={extraPermit:(x,z)=>!cabinFurnitureBlocks('north',x,z)};
 const w=createWanderWorld(l,opts);
 w.command('companion',{type:'wait'});
 const move=(role,node)=>{
  assert.equal(w.command(role,{type:'move',node:node.id}),true);
  for(let n=0;n<700;n++){
   w.tick(.037);const a=w.snapshot()[role];if(a.node===node.id&&!a.moving&&a.target===null)return;
  }
  assert.fail('move never reached '+node.id);
 };
 move('player',HOME.points.lamp);
 const oldSave=w.checkpoint();
 assert.equal(createWanderWorld(l,{...opts,savedCheckpoint:oldSave}).snapshot().player.node,HOME.points.lamp.id);
 move('companion',L.points.companion);move('player',L.points.player);
 const both=w.snapshot();
 assert(inHomeLounge(both.player)&&inHomeLounge(both.companion));
 assert(Math.hypot(both.player.x-both.companion.x,both.player.z-both.companion.z)>1.5);
 const restored=createWanderWorld(l,{...opts,savedCheckpoint:w.checkpoint()}).snapshot();
 assert.equal(restored.player.node,L.points.player.id);
 assert.equal(restored.companion.node,L.points.companion.id);
 assert.deepEqual(readBedroom('{"version":1,"cabinet":"north","rested":3,"ornament":true,"curtain":true}'),
  {version:1,cabinet:'north',rested:3,ornament:true,curtain:true});
 move('player',HOME.points.porch);
 assert(!inHomeLounge(w.snapshot().player));
});

test('real batched lounge meshes and cutaway are mounted, lit only inside, and disposed',()=>{
 const house=buildBedroom(T),root=new T.Scene();root.add(house.group);
 const g=root.getObjectByName('RiverHomeLounge'),r=g.getObjectByName('LoungeRoof'),u=g.getObjectByName('LoungeUpperShell');
 assert(g&&r&&u);
 const batches=[];let light;
 g.traverse(o=>{if(o.isInstancedMesh)batches.push(o);if(o.isPointLight)light=o;});
 assert(batches.length>8&&batches.length<30&&batches.some(x=>x.count>4));
 assert(light);house.frame(HOME.points.porch);
 assert(r.visible&&u.visible&&!light.visible);
 house.frame(L.points.rug);
 assert(!r.visible&&!u.visible&&light.visible);
 house.frame({x:80,z:80,y:.05});
 assert(!g.visible&&!light.visible);
 const disposed=new Set();
 for(const b of batches)b.geometry.addEventListener('dispose',()=>disposed.add(b.geometry));
 house.dispose();assert.equal(root.children.length,0);assert.equal(disposed.size,3);
});
