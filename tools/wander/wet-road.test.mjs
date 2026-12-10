import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {createWetRoad,wetRoadFinish} from './wet-road.mjs';
const make=name=>new T.MeshStandardMaterial({name,map:new T.Texture(),color:0xf2e2c5,roughness:.73});
const flat=m=>{
 const mesh=new T.Mesh(new T.PlaneGeometry(8,4),m);mesh.rotation.x=-Math.PI/2;return mesh;
};
test('rain changes only known asphalt, retains geometry and map, restores exact dry settings',()=>{
 const mat=make('Street_M_asphalt_01'),room=make('Street_M_floor'),curb=make('Street_ground_tiles');
 const base=mat.color.clone(),root=new T.Group(),road=flat(mat),original=road.geometry,map=mat.map,version=mat.version;
 root.add(road,flat(room),flat(curb));
 const blend=createWetRoad(T);
 assert.equal(blend.bind('center','models/district_center.glb',root),1);
 assert(base.equals(mat.color));
 for(let i=0;i<20;i++)blend.frame(true,.10);
 assert(mat.roughness<.42&&mat.color.r<base.r&&mat.color.b>base.b*.86);
 assert.equal(room.roughness,.73);assert.equal(curb.roughness,.73);
 assert.equal(road.geometry,original);assert.equal(mat.map,map);assert.equal(mat.version,version);
 for(let i=0;i<25;i++)blend.frame(false,.10);
 assert(base.equals(mat.color));assert.equal(mat.roughness,.73);
});
test('a roof or other non-horizontal use sharing an asphalt material blocks the change',()=>{
 const mat=make('Street_M_asphalt_01'),root=new T.Group();
 root.add(flat(mat),new T.Mesh(new T.PlaneGeometry(4,3),mat));
 const blend=createWetRoad(T,true);
 assert.equal(blend.bind('tea_outside','models/tea-outside.glb',root),0);
 assert.equal(mat.roughness,.73);
 assert.equal(blend.bind('metro_hall','models/metro-hall.glb',new T.Group().add(flat(mat))),0);
 assert.equal(blend.bind('tea_outside','models/replacement.glb',new T.Group().add(flat(mat))),0);
});
test('fresh streamed tiles are wet immediately if the setting is already on; release cleans up',()=>{
 const blend=createWetRoad(T,true),m=make('Street_M_asphalt_02'),root=new T.Group().add(flat(m));
 assert.equal(blend.bind('new_street_surface','models/new_street_surface.glb',root),1);
 assert(m.roughness<.42);blend.release(root);assert.equal(m.roughness,.73);
 for(let i=0;i<50;i++)blend.frame(i%2===0,.1);
 assert.equal(m.roughness,.73);
 assert.deepEqual(wetRoadFinish(.25,1),{roughness:.25,r:.795,g:.831,b:.877});
});
