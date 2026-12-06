import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../live2d/node_modules/three/build/three.module.js';
import {createWanderWorld} from './world-core.mjs';
import {createWanderRenderer} from './render-core.mjs';

const chunk=(id,x,z)=>({id,url:id+'.glb',minX:x-2,maxX:x+2,minZ:z-2,maxZ:z+2});
const actor=url=>({url,clips:{idle:'Idle',walk:'Walk',run:'Run'}});
const flush=()=>new Promise(resolve=>setImmediate(resolve));

function fixture(chunks,{position=[0,0,0],maxConcurrent=1,makeImage=null,districtDecor=null}={}){
  const layout={
    nodes:[{id:'start',x:0,y:0,z:0},{id:'end',x:100,y:0,z:0}],
    edges:[['start','end']],chunks,spawn:{player:'start',companion:'start'},
  };
  const world=createWanderWorld(layout), scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera();
  camera.position.set(...position);
  const pending=new Map(),started=[],released=[],images=new Map();
  function glb(url){
    const scene=new THREE.Group(),geometry=new THREE.BoxGeometry(),material=new THREE.MeshBasicMaterial();
    geometry.addEventListener('dispose',()=>released.push(url));
    scene.add(new THREE.Mesh(geometry,material));
    if(makeImage&&!['hero.glb','companion.glb'].includes(url)){
      const image=makeImage(url);images.set(url,image);
      material.map=new THREE.Texture(image);
      material.emissiveMap=material.map.clone();
    }
    return {scene,parser:{textureLoader:{isImageBitmapLoader:true}},animations:['Idle','Walk','Run'].map(name=>new THREE.AnimationClip(name,1,[]))};
  }
  const loader={loadAsync(url){
    if(url==='hero.glb'||url==='companion.glb')return Promise.resolve(glb(url));
    started.push(url);
    return new Promise(resolve=>pending.set(url,()=>resolve(glb(url))));
  }};
  const view=createWanderRenderer({THREE,scene,camera,loader,world,maxConcurrent,unloadDelay:.5,districtDecor,
    renderer:{render(){},shadowMap:{}},manifest:{layout,actors:{player:actor('hero.glb'),companion:actor('companion.glb')}}});
  return {view,world,started,released,images,complete:async url=>{assert.ok(pending.has(url),url);pending.get(url)();pending.delete(url);await flush();}};
}

test('nearby ground gets the scarce decode slot even when backdrop is listed first',async()=>{
  const {view,started,complete}=fixture([chunk('background',23,0),chunk('ground',0,0),chunk('canopy',0,0),chunk('left',-7,0),chunk('right',7,0)],{position:[11,0,0],maxConcurrent:2});
  await view.start(); await flush();
  assert.deepEqual(started,['ground.glb','canopy.glb']);
  await complete('canopy.glb');
  assert.deepEqual(started,['ground.glb','canopy.glb','right.glb'],'camera breaks equal player distances');
  await complete('ground.glb');
  assert.equal(started.at(-1),'left.glb');
  await complete('left.glb');
  assert.equal(started.at(-1),'background.glb','backdrop still streams once the nearby pieces have slots');
  await complete('right.glb');await complete('background.glb');
  view.dispose();
});

test('after the player moves, a pending obsolete decode does not install or block the new area',async()=>{
  const {view,world,started,released,complete}=fixture([chunk('farBack',34,0),chunk('startTile',0,0),chunk('newBackground',113,0),chunk('newTile',100,0)]);
  await view.start();await flush();
  assert.deepEqual(started,['startTile.glb']);
  world.command('player',{type:'run'});
  assert.ok(world.command('player',{type:'move',node:'end'}));
  for(let n=0;n<400;n++)view.frame(.1);
  assert.equal(world.snapshot().player.node,'end');
  assert.deepEqual(started,['startTile.glb'],'cannot oversubscribe the active decode');
  await complete('startTile.glb');
  assert.deepEqual(started,['startTile.glb','newTile.glb']);
  assert.equal(released.filter(x=>x==='startTile.glb').length,1);
  assert.deepEqual(view.status().loaded,[]);
  await complete('newTile.glb');await complete('newBackground.glb');
  assert.ok(view.status().loaded.includes('newTile'));
  view.dispose();
});

test('a view interruption freezes routes in place and discards prior arrival receipts',()=>{
 const {world}=fixture([chunk('street',0,0)]);
 assert.ok(world.command('player',{type:'move',node:'end'}));
 assert.ok(world.command('companion',{type:'follow'}));
 for(let i=0;i<10;i++)world.tick(.1);
 const stopped=world.snapshot();
 assert.ok(stopped.player.x>0&&stopped.player.target==='end');
 world.interruptMotion();
 for(let i=0;i<30;i++)world.tick(.1);
 const after=world.snapshot();
 for(const role of ['player','companion']){
  assert.equal(after[role].x,stopped[role].x);
  assert.equal(after[role].target,null);
  assert.equal(after[role].moving,false);
 }
 assert.equal(after.companionMode,'wait');
 assert.deepEqual(world.drainEvents(),[]);
 assert.ok(world.command('player',{type:'move',node:'end'}));
 for(let i=0;i<650;i++)world.tick(.1);
 assert.equal(world.snapshot().player.node,'end');
 world.interruptMotion();
 assert.deepEqual(world.drainEvents(),[],'stale arrivals must not resume as fresh successes');
});


test('unloading releases a real loader-owned bitmap once, but not the shared scenery donor or a live chunk',async t=>{
  class Bitmap {count=0;close(){this.count++;}}
  const old=globalThis.ImageBitmap;globalThis.ImageBitmap=Bitmap;
  t.after(()=>{if(old)globalThis.ImageBitmap=old;else delete globalThis.ImageBitmap;});
  const donor={...chunk('center',0,0),url:'models/district_center.glb'};
  const {view,world,images,complete}=fixture([donor,chunk('ground',0,0),chunk('destination',100,0)],
    {maxConcurrent:2,makeImage:()=>new Bitmap(),districtDecor:{bindSource(){},needsSource:()=>false}});
  await view.start();await flush();await complete('models/district_center.glb');await complete('ground.glb');
  const ground=images.get('ground.glb'), center=images.get('models/district_center.glb');
  assert.equal(ground.count,0);
  assert.ok(world.command('player',{type:'move',node:'end'}));
  for(let i=0;i<650;i++)view.frame(.1);
  assert.equal(world.snapshot().player.node,'end');
  assert.equal(ground.count,1,'two textures referring to one image release it once');
  assert.equal(center.count,0,'the donor texture source survives in cottage scenery');
  await flush();
  view.dispose();
  await complete('destination.glb');
  assert.equal(images.get('destination.glb').count,1,'late decode after shutdown is released');
  assert.equal(ground.count,1);
});
