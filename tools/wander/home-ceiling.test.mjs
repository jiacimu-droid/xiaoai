import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {HOME} from './home-room.mjs';
import {DESK_RECIPES} from './neighborhood-economy.mjs';
import {BEDROOM,HOME_LOUNGE} from './home-bedroom.mjs';
import {buildHomeRoom} from './home-room-scene.mjs';
import {buildBedroom} from './home-bedroom-scene.mjs';
import {buildRiverTheatre} from './river-theatre-scene.mjs';
import {buildHomeMeal} from './home-meal-scene.mjs';
import {buildCornerShop} from './corner-shop-scene.mjs';
const center=b=>new T.Vector3((b.east+b.west)/2,1.6,(b.north+b.south)/2);
test('home roof stays solid outside; interior cameras see ceilings from below, not an empty sky',()=>{
 const h=buildHomeRoom(T,true),b=buildBedroom(T);
 const up=new T.Vector3(0,1,0),down=new T.Vector3(0,-1,0);
 for(const [builder,extent,roof] of [[h,HOME,'HutRoof'],[b,BEDROOM,'BedroomRoof'],[b,HOME_LOUNGE,'LoungeRoof']]){
  const g=builder.group.getObjectByName(roof);
  const indoors=center(extent);indoors.y=HOME.floor;
  const inspect=player=>builder===h?builder.frame({player}):builder.frame(player);
  inspect(indoors);assert.equal(g.visible,false);
  builder.group.updateMatrixWorld(true);
  const origin=center(extent);
  const ceilings=[];builder.group.traverse(o=>{if(o.name==='InteriorCeiling')ceilings.push(o);});
  assert.equal(new T.Raycaster(origin,up).intersectObjects(ceilings).length,1);
  origin.y=4;assert.equal(new T.Raycaster(origin,down).intersectObjects(ceilings).length,0);
  inspect({x:-45.2,y:HOME.floor,z:10.4});assert.equal(g.visible,true);
 }
 h.dispose();b.dispose();
});

test('the cabin chase inset stays clear of all four actual timber posts, including the old clip corner',()=>{
 const room=buildHomeRoom(T,true);
 const matrix=new T.Matrix4(),pos=new T.Vector3(),scale=new T.Vector3(),rotation=new T.Quaternion();
 const posts=[];
 room.group.traverse(mesh=>{
  if(!mesh.isInstancedMesh)return;
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,matrix);matrix.decompose(pos,rotation,scale);
   if(Math.abs(scale.x-.18)<1e-5&&Math.abs(scale.y-2.49)<1e-5&&Math.abs(scale.z-.18)<1e-5)
    posts.push({x:pos.x,z:pos.z,w:scale.x,d:scale.z});
  }
 });
 const gap=(p,x,z)=>Math.max(Math.abs(x-p.x)-p.w/2,Math.abs(z-p.z)-p.d/2);
 assert.equal(posts.length,4);
 assert.ok(posts.some(p=>gap(p,HOME.west+.20,HOME.north-.20)<0));
 for(const x of [HOME.west+HOME.cameraInset,HOME.east-HOME.cameraInset])
  for(const z of [HOME.south+HOME.cameraInset,HOME.north-HOME.cameraInset])
   assert.ok(Math.min(...posts.map(p=>gap(p,x,z)))>.09);
 room.dispose();
});


test('the north camera limit stays on the room side of the real closed paper theatre',()=>{
 const room=buildHomeRoom(T,true);
 const theatre=buildRiverTheatre(T,room.group);
 const p=center(HOME);p.y=HOME.floor;
 theatre.frame(p,{active:false,mask:0,ratio:0,complete:false},0);
 const stage=room.group.getObjectByName('RiverPaperTheatre').children.find(o=>o.isGroup);
 assert.ok(stage?.getObjectByName('PaperShutter0'));
 room.group.updateMatrixWorld(true);
 const front=new T.Box3().setFromObject(stage).min.z;
 assert.ok(HOME.north-.20>front);
 assert.ok(front-(HOME.north-HOME.cameraNorthInset)>.04);
 theatre.dispose();room.dispose();
});


test('two ornaments can stay on the real desk while a takeaway or two plated portions are displayed',()=>{
 const house=buildHomeRoom(T,true),meal=buildHomeMeal(T),shop=buildCornerShop(T);
 const theatre=buildRiverTheatre(T,house.group);
 const at=center(HOME);at.y=HOME.floor;
 house.frame({player:at});meal.set({stage:'plated',choice:'kelp',bites:0});meal.frame(at);
 shop.set({stage:'home',choice:'kelp'});shop.frame(at);
 theatre.frame(at,{active:false,mask:0,ratio:0,complete:false},0);
 const mesh=(o)=>new T.Box3().setFromObject(o.updateWorldMatrix(true,true)||o,true);
 const tabletop=mesh(meal.group);
 const takeaway=mesh(shop.homeSnack);
 const stage=mesh(house.group.getObjectByName('RiverPaperTheatre').children.find(o=>o.isGroup));
 const ticket=mesh(house.group.getObjectByName('WestExitTicket'));
 for(const item of ['vase','lantern','ribbon','brooch','lilac','cream']){
  const model=house.group.getObjectByName('WanderDeskItem-'+item);
  assert.ok(model,item);
  for(const side of ['left','right']){
   house.setKeepsake({[side]:item});
   const b=mesh(model);
   assert.ok(b.min.z>tabletop.max.z+.019,item+' '+side+' should clear the trays');
   assert.ok(!b.intersectsBox(takeaway)&&!b.intersectsBox(ticket),item+' '+side+' should clear the snack and ticket');
   assert.ok(!b.intersectsBox(stage),item+' '+side+' should clear the theatre case');
  }
 }
 theatre.dispose();shop.dispose();meal.dispose();house.dispose();
});

test('the placed cookbook is a physical tap target and each real page has a visible bookmark',()=>{
 const room=buildHomeRoom(T,true);
 const player=center(HOME);player.y=HOME.floor;
 room.frame({player});
 for(const slot of ['left','right']){
  const {x,y,z}=HOME.displaySpots[slot],camera=new T.PerspectiveCamera(50,1,.01,10);
  camera.position.set(x,y+.7,z+.32);camera.lookAt(x,y+.07,z);camera.updateMatrixWorld();
  for(let page=0;page<DESK_RECIPES.length;page++){
   room.setKeepsake({[slot]:'cookbook',recipePage:page});
   assert.equal(room.pickDeskControl(slot,'cookbook',camera,0,0),true);
   assert.equal(room.pickDeskControl(slot,'cookbook',camera,1,1),false);
   for(let i=0;i<DESK_RECIPES.length;i++)
    assert.equal(room.group.getObjectByName('DeskRecipeBookmark'+i)?.visible,i===page);
  }
  room.setKeepsake({});
  assert.equal(room.pickDeskControl(slot,'cookbook',camera,0,0),false);
 }
 room.dispose();
});
