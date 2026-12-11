import {test} from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {createMapImagePool,embeddedMapImageKeys} from './shared-map-images.mjs';
import * as THREE from '../live2d/node_modules/three/build/three.module.js';
import {createWanderWorld} from './world-core.mjs';
import {createWanderRenderer} from './render-core.mjs';

const chunk=(id,x,z)=>({id,url:id+'.glb',minX:x-2,maxX:x+2,minZ:z-2,maxZ:z+2});
const actor=url=>({url,clips:{idle:'Idle',walk:'Walk',run:'Run'}});
const flush=()=>new Promise(resolve=>setImmediate(resolve));

function fixture(chunks,{position=[0,0,0],maxConcurrent=1,makeImage=null,districtDecor=null,holdActors=false}={}){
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
    if(!holdActors&&(url==='hero.glb'||url==='companion.glb'))return Promise.resolve(glb(url));
    started.push(url);
    return new Promise(resolve=>pending.set(url,()=>resolve(glb(url))));
  }};
  const view=createWanderRenderer({THREE,scene,camera,loader,world,maxConcurrent,unloadDelay:.5,districtDecor,
    renderer:{render(){},shadowMap:{}},manifest:{layout,actors:{player:actor('hero.glb'),companion:actor('companion.glb')}}});
  return {view,world,started,released,images,complete:async url=>{assert.ok(pending.has(url),url);pending.get(url)();pending.delete(url);await flush();}};
}

test('only the player neighborhood starts before both characters; a slow tile does not gate the view',async()=>{
 const {view,started,complete}=fixture([chunk('cameraOnly',100,0),chunk('nearby',0,0),chunk('next',5,0)],
  {position:[100,0,0],maxConcurrent:2,holdActors:true});
 const opening=view.start();await flush();
 assert.deepEqual(started,['hero.glb','companion.glb','nearby.glb']);
 assert.equal(view.viewReady(),false);
 await complete('hero.glb');
 assert.equal(started.length,3);
 await complete('companion.glb');await opening;
 assert.equal(view.viewReady(),true,'the first map request can still be pending');
 assert.deepEqual(started,['hero.glb','companion.glb','nearby.glb','next.glb']);
 await complete('nearby.glb');await complete('next.glb');await complete('cameraOnly.glb');
 view.dispose();
});

test('a finished first tile never opens extra decode slots while a character is still loading',async()=>{
 const {view,started,complete}=fixture([chunk('ground',0,0),chunk('next',6,0)],
  {maxConcurrent:2,holdActors:true});
 const opening=view.start();await flush();
 await complete('ground.glb');await complete('hero.glb');
 assert.deepEqual(started,['hero.glb','companion.glb','ground.glb']);
 assert.equal(view.chunkLoaded('ground'),true);
 await complete('companion.glb');await opening;
 assert.equal(started.at(-1),'next.glb');
 await complete('next.glb');view.dispose();
});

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

test('render-loop flags match the full HUD across chunk loading, unloading, and disposal',async()=>{
 const {view,world,complete}=fixture([chunk('oldTile',0,0),chunk('newTile',100,0)]);
 const same=()=>{
  const hud=view.status();
  assert.deepEqual(view.loadedChunks(),hud.loaded);
  for(const id of ['oldTile','newTile','missing'])assert.equal(view.chunkLoaded(id),hud.loaded.includes(id),id);
  assert.equal(view.viewReady(),hud.ready);
  assert.equal(view.cupBusy(),hud.teaCupBusy);
  assert.equal(view.handState(),hud.handStatus);
  assert.equal(view.jogRigReady(),hud.jogRigReady);
 };
 same();await view.start();await flush();same();
 assert(!view.chunkLoaded('oldTile'));
 await complete('oldTile.glb');same();assert(view.chunkLoaded('oldTile'));
 assert.ok(world.command('player',{type:'run'}));
 assert.ok(world.command('player',{type:'move',node:'end'}));
 for(let n=0;n<400;n++)view.frame(.1);
 assert.equal(world.snapshot().player.node,'end');
 same();assert(!view.chunkLoaded('oldTile'));assert(!view.chunkLoaded('newTile'));
 await flush();
 await complete('newTile.glb');same();assert(view.chunkLoaded('newTile'));
 const ids=view.loadedChunks();ids.length=0;assert(view.chunkLoaded('newTile'));
 view.dispose();same();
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
  assert.equal(center.count,1,'shutdown releases the scenery donor after its last render');
  await complete('destination.glb');
  assert.equal(images.get('destination.glb').count,1,'late decode after shutdown is released');
  assert.equal(ground.count,1);
});

function map(mark,num=1){
 const bitmap={mark,closed:0,close(){this.closed++;}};
 const source={data:bitmap},textures=Array.from({length:num},(_,i)=>({
   isTexture:true,source,wrapS:i+1,get image(){return this.source.data;},
 }));
 return [bitmap,textures];
}
function embedded(mark){
 const [image,ts]=map(mark,2), root={traverse(fn){fn({material:{map:ts[0],coat:ts[1]}});}};
 const associations=new Map(ts.map(t=>[t,{textures:0}]));
 const parser={
   associations,json:{textures:[{source:0}],images:[{mimeType:'image/png',bufferView:0,name:'same filename'}]},
   getDependency:(kind,idx)=>{
     assert.equal(kind,'bufferView');assert.equal(idx,0);
     return Uint8Array.of(mark,8,9).buffer;
   },
 };
 return {image,ts,root,parser};
}
test('embedded image identity uses exact bytes and keeps clone sampling state',async()=>{
 const a=embedded(41),b=embedded(41),c=embedded(42),pool=createMapImagePool();
 const leases=await Promise.all([a,b,c].map(async o=>{
   const set=new Set([o.image]);return [set,await embeddedMapImageKeys(o.root,o.parser,set,webcrypto.subtle)];
 }));
 const [aa,bb,cc]=leases.map(x=>pool.own(...x));
 assert.equal(b.image.closed,1);assert.equal(c.image.closed,0);
 assert.equal(b.ts[0].source,a.ts[0].source);
 assert.equal(b.ts[1].source,a.ts[0].source);
 assert.notEqual(b.ts[1].wrapS,b.ts[0].wrapS);
 assert.notEqual(a.ts[0].source,c.ts[0].source,'an equal name is not proof of identical image');
 pool.release(aa);assert.equal(a.image.closed,0,'the other chunk holds the image for reupload');
 pool.release(bb);assert.equal(a.image.closed,1);
 pool.release(bb);assert.equal(a.image.closed,1);
 pool.release(cc);assert.equal(c.image.closed,1);
 const reload=embedded(41),lease=new Set([reload.image]);
 pool.own(lease,await embeddedMapImageKeys(reload.root,reload.parser,lease,webcrypto.subtle));
 assert.equal(reload.ts[0].image.closed,0,'reloading the district uses a live image');
 pool.release(lease);assert.equal(reload.image.closed,1);
});
test('unknown texture associations and unsupported image sources are not shared',async()=>{
 const a=embedded(41),as=new Set([a.image]);
 a.parser.associations.delete(a.ts[1]);
 assert.deepEqual(await embeddedMapImageKeys(a.root,a.parser,as,webcrypto.subtle),[]);
 a.parser.associations.set(a.ts[1],{textures:0});
 a.parser.json.images[0].uri='photo.png';
 assert.deepEqual(await embeddedMapImageKeys(a.root,a.parser,as,webcrypto.subtle),[]);
 assert.equal(await embeddedMapImageKeys(a.root,a.parser,as,null),null);
 a.parser.json.images[0].uri=undefined;a.parser.getDependency=()=>Promise.reject(Error('no bytes'));
 assert.deepEqual(await embeddedMapImageKeys(a.root,a.parser,as,webcrypto.subtle),[]);
});
test('two identical distinct bitmaps in one chunk hold only one lease',()=>{
 const [a,at]=map(1),[b,bt]=map(1),pool=createMapImagePool(),lease=new Set([a,b]);
 pool.own(lease,[[a,at,'same'],[b,bt,'same']]);
 assert.equal(b.closed,1);assert.equal(a.closed,0);assert.equal(bt[0].image,a);
 pool.release(lease);assert.equal(a.closed,1);
});
