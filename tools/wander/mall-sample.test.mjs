import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {buildHomeRoom} from './home-room-scene.mjs';
import {HOME} from './home-room.mjs';
import {MALL} from './mall.mjs';
import {buildMall} from './mall-scene.mjs';

function scene(t){
 const old=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})};
 t.after(()=>{if(old===undefined)delete globalThis.document;else globalThis.document=old;});
 const room=buildHomeRoom(T),mall=buildMall(T,room.group,HOME.displaySpots.left);
 t.after(()=>{mall.dispose();room.dispose();});
 const lamp=mall.group.children.find(o=>o.isPointLight&&o.position.x===-62);
 mall.frame(MALL.home);
 assert.ok(mall.sample&&lamp?.visible);
 return {mall,room,trial:mall.sample,lamp};
}

const lightState=o=>[o.visible,o.color.getHex(),o.distance,o.intensity,...o.position.toArray()];

test('counter requires a stop at home goods, never a path to it or another department',t=>{
 const {mall,trial,lamp}=scene(t);
 const idle=lightState(lamp);
 for(const p of [MALL.entry,MALL.lobby,MALL.jewelry,{...MALL.home,moving:true},{...MALL.home,target:MALL.lobby.id}]){
  assert.equal(trial.set(p,true),false);assert.equal(trial.power,null);
  assert.equal(trial.set(MALL.home,true),true);
  trial.frame(p,idle[3]);
  assert.equal(trial.power,null);assert.deepEqual(lightState(lamp),idle);
 }
 assert.equal(trial.set(MALL.home,1),false);
 mall.group.visible=false;
 assert.equal(trial.set(MALL.home,true),false);
});

test('counter samples use the same stock without moving the real lamp, picking up a bookmark or changing desk state',t=>{
 const {mall,trial,room,lamp}=scene(t);
 room.setKeepsake({left:'cookbook',right:'lantern',recipePage:3,lanternOn:false});
 const source=room.group.getObjectByName('WanderDeskItem-lantern');
 const realShade=source.children.find(o=>o.material?.emissive?.getHex()===0xffaa52);
 const sourceLoc=source.position.clone();
 const before=lightState(lamp);
 const visible=()=>mall.group.children.filter(o=>o.isMesh&&o.visible).length;
 const base=visible();
 assert.equal(trial.set(MALL.home,true),true);mall.frame(MALL.home);
 const tray=mall.group.getObjectByName('MallReadingTray');
 assert.ok(tray);assert.equal(visible(),base-10);
 const stock=tray.children.flatMap(o=>o.children);
 assert.equal(stock.length,7);assert(stock.every(o=>o.isInstancedMesh));
 const shade=stock.find(o=>o.material?.emissive?.getHex()===0xffaa52);
 assert.equal(shade.geometry,realShade.geometry);assert.notEqual(shade.material,realShade.material);
 assert.notEqual(shade.instanceMatrix,realShade.instanceMatrix);
 assert.equal(realShade.material.emissiveIntensity,.035);
 assert.equal(shade.material.emissiveIntensity,.68);
 assert.equal(mall.group.children.filter(o=>o.isLight&&o.visible).length,1);
 assert.equal(lamp.distance,1.5);
 const lens=new T.PerspectiveCamera(46,16/9,.02,70);
 trial.focus(lens);lens.updateMatrixWorld();tray.updateMatrixWorld(true);
 for(const item of tray.children){
  const bounds=new T.Box3().setFromObject(item);
  assert.ok(bounds.min.x>=-73.2&&bounds.max.x<=-69.2&&bounds.min.z>=22.36&&bounds.max.z<=23.64);
  assert.ok(bounds.min.y>1.022&&bounds.min.y<1.025);
  for(const point of [bounds.min,bounds.max]){
   const v=point.clone().project(lens);
   assert.ok(Math.abs(v.x)<1&&Math.abs(v.y)<1&&Math.abs(v.z)<1);
  }
 }
 assert.equal(trial.set(MALL.home,false),true);mall.frame(MALL.home);
 assert.equal(trial.power,false);assert.equal(shade.material.emissiveIntensity,.035);
 assert.deepEqual(lightState(lamp),before);assert.equal(mall.group.getObjectByName('MallReadingTray'),tray);
 trial.close();trial.close();
 assert.equal(visible(),base);assert.deepEqual(lightState(lamp),before);
 assert.equal(trial.power,null);assert.equal(tray.parent,null);
 assert.equal(trial.set(MALL.home,true),true);assert.equal(tray.parent,mall.group);
 assert.deepEqual(source.position,sourceLoc);assert(room.showsKeepsake('right','lantern'));
 assert(room.showsKeepsake('left','cookbook'));
 assert.equal(room.group.getObjectByName('DeskRecipeBookmark3').visible,true);
 assert.equal(realShade.material.emissiveIntensity,.035);
 let releases=0;
 for(const o of [...stock,shade.material])o.addEventListener('dispose',()=>releases++);
 for(const o of [realShade,realShade.material,realShade.geometry])o.addEventListener('dispose',()=>releases+=99);
 trial.dispose();assert.equal(releases,8);assert.equal(tray.parent,null);
});

test('mall with missing or incompatible furniture still opens without a broken trial',t=>{
 const {room}=scene(t);
 const stock=room.group.getObjectByName('WanderDeskItem-cookbook');
 stock.visible=true;
 stock.children.find(o=>o.isInstancedMesh).visible=false;
 for(const r of [null,room.group]){
  const mall=buildMall(T,r,HOME.displaySpots.left);
  assert.equal(mall.sample,null);mall.frame(MALL.home);
  assert(mall.group.visible);mall.dispose();
 }
});
