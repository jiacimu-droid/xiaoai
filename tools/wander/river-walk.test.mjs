import assert from 'node:assert/strict';
import test from 'node:test';
import {riverLayout,riverReflectionPoint,riverLampReflectance,riverBankVerge} from './river-walk.mjs';
import {createWalkSurface,createWanderWorld} from './world-core.mjs';

const point=(id,x,z)=>({id,x,y:.05,z});
const base={
 nodes:[point('tea_street',-45.98,6.87),point('west_start',-48,6.87)],
 edges:[['west_start','tea_street']],
 chunks:[{id:'tea_outside',url:'models/tea-outside.glb',minX:-60,maxX:-30,minZ:-4,maxZ:9}],
 spawn:{player:'tea_street',companion:'west_start'},
 terrain:{walkable:[[-51,-42,5,8.4]],obstacles:[]},
};
const step=(world,n)=>{for(let i=0;i<n;i++)world.tick(.1);};

test('older tea maps keep their layout, and the surveyed promenade attaches only at the matching opening',()=>{
 const old={...base,nodes:[point('tea_street',-45,6.87),base.nodes[1]]};
 assert.equal(riverLayout(old),old);
 const layout=riverLayout(base);
 assert.equal(riverLayout(layout),layout);
 assert.deepEqual(layout.destinations,[{id:'river_view',label:'河畔步道'}]);
 const ground=createWalkSurface(layout.terrain),points=new Map(layout.nodes.map(n=>[n.id,n]));
 for(const [a,b] of layout.edges)assert(ground.clearLine(points.get(a),points.get(b)),a+' → '+b);
 assert.equal(ground.heightAt(-45.98,26),.05);
 assert(!ground.allowed(-38,36),'water has no walk surface');
 assert(riverBankVerge.every(([west,east])=>east<=-39||west>=-23),
  'solid scenery must not cover the visible channel');
 assert(!ground.allowed(-45,42.08),'construction fence blocks the full width');
});

test('both bodies can walk the route, restore their checkpoint and keep out of the closed end at run speed',()=>{
 const layout=riverLayout(base),world=createWanderWorld(layout);
 assert(world.command('companion',{type:'wait'}));
 assert(world.command('player',{type:'move',node:'river_view'}));
 step(world,260);
 assert.equal(world.snapshot().player.node,'river_view');
 assert(world.command('companion',{type:'move',node:'river_west_4'}));
 step(world,260);
 assert.equal(world.snapshot().companion.node,'river_west_4');
 const restored=createWanderWorld(layout,{savedCheckpoint:world.checkpoint()});
 assert.equal(restored.snapshot().player.node,'river_view');
 assert.equal(restored.snapshot().companion.node,'river_west_4');
 assert(restored.command('player',{type:'run'}));
 assert(restored.command('player',{type:'drive',x:0,z:1}));
 step(restored,60);
 assert(restored.snapshot().player.z>41.5&&restored.snapshot().player.z<42);
});

import * as T from '../live2d/node_modules/three/build/three.module.js';
import {attachAuthoredStreetscape,isStreetscapeSource,riverLamps,riverBankEmitters} from './authored-streetscape.mjs';
test('Tokyo verge props keep the authored transparent leaves and release only their own resources',()=>{
 const root=new T.Group(),walk=new T.Group(),verge=new T.Group(),materials={};
 const tex=new T.Texture(),g=new T.BoxGeometry(2,5,2);
 function source(name,parts){
  const group=new T.Group();group.name=name;group.position.set(9,-.04,-8);group.scale.setScalar(.1);root.add(group);
  for(const n of parts){
   const leaves=n.endsWith('leaves_tree'),m=new T.MeshStandardMaterial({map:leaves||n.endsWith('_streetlamp')||n.startsWith('Street_M_walls')?tex:null,alphaTest:leaves?.38:0});
   m.name=n;materials[n]=m;group.add(new T.Mesh(g,m));
  }
 }
 source('Line178',['Street_M_tree_base','Street_M_leaves_tree']);
 source('Cylinder014',['Street_M_streetlamp','Street_M_glass_specular','Street_M_emissive_01']);
 source('Object1284833',['Street_M_walls_02','Street_M_beams_metal','Street_M_rooftiles','Street_M_walls_01',
  'Street_M_storefronts_japan_01','Street_M_glass_specular_dark 1','Street_M_storefront_traditional','Street_M_windows_residental']);
 assert(isStreetscapeSource('center','models/district_center.glb'));
 assert(!isStreetscapeSource('east','models/district_center.glb'));
 assert.equal(attachAuthoredStreetscape(T,new T.Group(),walk,verge),null);
 const art=attachAuthoredStreetscape(T,root,walk,verge,{mall:true});
 assert(art);
 const buildings=walk.children.filter(o=>o.name.startsWith('AuthoredTokyo_House'));
 assert.equal(buildings.length,8);
 assert(buildings.every(o=>o.count===2&&o.isInstancedMesh));
 const wall=buildings.find(o=>o.material.name==='Street_M_walls_02');
 assert.equal(wall.material.map.source,tex.source);
 assert.equal(wall.material.color.getHex(),materials['Street_M_walls_02'].color.getHex());
 assert(!verge.children.some(o=>o.name.startsWith('AuthoredTokyo_House1_')),'no placeholder for a missing donor');
 const lamp=walk.children.find(o=>o.material.name==='Street_M_streetlamp');
 assert.equal(lamp.count,riverLamps.length-1+riverBankEmitters.length);
 const transform=new T.Matrix4();
 for(const [i,e] of riverBankEmitters.entries()){
  lamp.getMatrixAt(riverLamps.length-1+i,transform);
  assert(Math.abs(new T.Vector3().setFromMatrixPosition(transform).z-e.z)<.00001);
  assert(!createWalkSurface(riverLayout(base).terrain).allowed(e.x,e.z));
 }
 const crowns=verge.children.filter(o=>o.material.name==='Street_M_leaves_tree');
 assert.deepEqual(crowns.map(o=>o.count),[7,7]);
 const leaf=crowns[0].material;
 assert.equal(leaf.alphaTest,.38);
 assert.notEqual(leaf.map,tex);assert.equal(leaf.map.source,tex.source);
 assert.notEqual(crowns[0].geometry,g);
 let disposed=0;tex.addEventListener('dispose',()=>disposed++);g.addEventListener('dispose',()=>disposed++);
 const bulb=walk.children.find(o=>o.material.name==='Street_M_emissive_01').material;
 art.frame(.15);const night=bulb.emissiveIntensity;art.frame(.9);assert(bulb.emissiveIntensity<night);
 assert.equal(materials['Street_M_emissive_01'].emissiveIntensity,1);
 art.dispose();assert.equal(walk.children.length+verge.children.length,0);assert.equal(disposed,0);
});


test('bank light reflects between an actual lamp and the camera, only from original fittings in dusk or night',()=>{
 const lamp=riverBankEmitters[1],eye={x:-44,y:2.9,z:31};
 const at=new T.Vector4();
 riverReflectionPoint(eye,lamp,at);
 assert(at.x>-39&&at.x<-23);
 const f=(2.9+.88)/(2.9+.88+lamp.y+.88);
 assert(Math.abs(at.y-(eye.z+(lamp.z-eye.z)*f))<1e-8);
 assert(Math.abs(Math.hypot(at.z,at.w)-1)<1e-8);
 const first=at.clone();riverReflectionPoint({...eye,z:34},lamp,at);
 assert(at.y>first.y);
 assert.equal(riverLampReflectance(null,.27),0);
 assert.equal(riverLampReflectance({hasBankLamps:true},.95),0);
 assert(riverLampReflectance({hasBankLamps:true},.27)>riverLampReflectance({hasBankLamps:true},.57));
});
