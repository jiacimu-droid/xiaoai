import test from 'node:test';
import assert from 'node:assert/strict';
import {lookPhotos,wardrobeLookPhotoChoices,wardrobeLooks} from "./wardrobe-looks.mjs";
import {PROGRAMME_KEY,PROGRAMME_CHANGED,observeProgrammeFrame,PROGRAMME_FRAME_KIND} from './poster-programme.mjs';
import {postcardKey} from './postcards.mjs';
import {HOME} from './home-room.mjs';
import {PerspectiveCamera,Vector3} from '../live2d/node_modules/three/build/three.module.js';
import * as THREE from "../live2d/node_modules/three/build/three.module.js";
import {atWallPhoto,wallPhotoRecord,readWallPhoto,chooseWallPhoto,wallPhotoChoices,buildWallPhoto,HOME_FRAME_POINT,WALL_PHOTO_LENS,LOUNGE_FRAME_POINT,LOUNGE_PHOTO_LENS,atPhotoDisplay,PHOTO_DISPLAY,wallPhotoTitle,wallPhotoURL} from './home-wall-photo.mjs';

const sofa={kind:'sofa',version:1,jpeg:'/9j/UVAA'};
const river={...sofa,kind:'river',jpeg:'/9j/RkAA'};

test('only real local album record formats, no external URLs or broken pictures in saved state',()=>{
 assert.deepEqual(readWallPhoto(JSON.stringify(sofa)),sofa);
 assert.deepEqual(wallPhotoRecord('river',river),river);
 assert.equal(wallPhotoRecord('https://elsewhere',river),null);
 assert.equal(wallPhotoRecord('river',{...river,jpeg:'http://elsewhere'}),null);
 assert.equal(readWallPhoto(JSON.stringify({...sofa,version:2})),null);
 assert.equal(readWallPhoto('{no'),null);
 assert.equal(chooseWallPhoto(sofa,river,null).kind,'sofa');
 assert.equal(chooseWallPhoto(null,river,null).kind,'river');
 assert.equal(chooseWallPhoto(null,null,null),null);
});
test('all existing album pages remain independently selectable',()=>{
 const street={version:1,jpeg:'/9j/QwAA'};
 assert.deepEqual(wallPhotoChoices(sofa,river,street).map(({kind,record})=>[kind,record.jpeg]),
  [['sofa',sofa.jpeg],['river',river.jpeg],['street',street.jpeg]]);
 assert.deepEqual(wallPhotoChoices(null,river,null),[{kind:'river',record:river}]);
 assert.deepEqual(wallPhotoChoices(null,null,null),[]);
});
test('changing the image requires the actual player to stand at the existing desk mark',()=>{
 const p={...HOME.points.lamp,moving:false,target:null};
 assert(atWallPhoto({player:p}));
 for(const q of [{...p,moving:true},{...p,target:'new'},{...p,y:2},{...p,z:0},HOME.points.companion])assert(!atWallPhoto({player:q}));
});
test('physical album frame stays wholly above bottom touch controls at landscape ratios',()=>{
 for(const aspect of [1.5,16/9,2.25]){
  const camera=new PerspectiveCamera(49,aspect,.10,135);
  camera.position.fromArray(WALL_PHOTO_LENS.eye);
  camera.lookAt(...WALL_PHOTO_LENS.aim);
  camera.updateMatrixWorld();
  const [x,y,z]=HOME_FRAME_POINT;
  // Approximate the solid frame border a little beyond the largest photo.
  const corners=[-.343,.343].flatMap(dx=>[-.221,.221].map(dy=>new Vector3(x+dx,y+dy,z).project(camera)));
  assert(corners.every(p=>Math.abs(p.x)<.58&&p.y>-.26&&p.y<.70&&p.z<1));
  assert(Math.max(...corners.map(p=>p.y))-Math.min(...corners.map(p=>p.y))>.70);
 }
});
test('decoded snapshots apply once, fit the physical frame and release on remove',async()=>{
 let pending=null;
 const spare={};
 const T={SRGBColorSpace:'srgb',LinearFilter:'linear',
  PlaneGeometry:class{dispose(){spare.geo=true;}},
  MeshStandardMaterial:class{dispose(){spare.mat=true;}},
  Mesh:class{constructor(geometry,material){this.material=material;this.position={set(){}};this.rotation={};this.scale={set:(...a)=>this.size=a};}removeFromParent(){}},
  TextureLoader:class{load(url,ok,progress,fail){assert.match(url,/^blob:/);pending={ok,fail};}}
 };
 let face;const leaf={visible:true},parent={add(x){face=x;}};
 const art=buildWallPhoto(T,parent,leaf,[0,1,2]);
 const ready=art.prepare(sofa);assert(leaf.visible&&!face.visible);
 let released=0,writes=0;
 pending.ok({image:{width:568,height:320},dispose(){released++;}});
 const proof=await ready;assert(leaf.visible&&!face.visible);
 assert(proof.apply(()=>writes++));assert(!proof.apply(()=>writes++));proof.discard();assert.equal(writes,1);
 assert(face.visible&&!leaf.visible);assert.equal(face.size[0],.604);
 assert(Math.abs(face.size[0]/face.size[1]-568/320)<1e-8);assert.equal(released,0);
 const oldTexture=face.material?.map;
 const replacement=art.prepare(river);
 pending.ok({image:{width:720,height:480},dispose(){released++;}});
 const pendingSwap=await replacement;
 assert.throws(()=>pendingSwap.apply(()=>{throw Error('no space');}),/no space/);
 assert(face.visible&&!leaf.visible);
 assert.equal(face.material?.map,oldTexture);assert.equal(released,0);
 pendingSwap.discard();assert.equal(released,1);
 art.clear();assert(leaf.visible&&!face.visible);assert.equal(released,2);

 const invalid=art.prepare(river);pending.ok({image:{width:4000,height:320},dispose(){released++;}});assert.equal(await invalid,null);
 const late=art.prepare(river);pending.ok({image:{width:568,height:320},dispose(){released++;}});
 const closedSwap=await late;
 art.dispose();assert(!closedSwap.apply(()=>writes++));assert.equal(writes,1);
 assert.equal(released,4);assert.deepEqual(spare,{mat:true,geo:true});
});

test('the shelf is a separate saved frame at the real lounge bookcase',()=>{
 const at={x:-35.95,y:.05,z:16.58,moving:false,target:null};
 const home={...HOME.points.lamp,moving:false,target:null};
 assert.notEqual(PHOTO_DISPLAY.study.key,PHOTO_DISPLAY.lounge.key);
 assert(atPhotoDisplay({player:at},'lounge'));
 assert(!atPhotoDisplay({player:at},'study'));
 assert(!atPhotoDisplay({player:home},'lounge'));
 assert(!atPhotoDisplay({player:{...at,target:'route'}},'lounge'));
 assert(!atPhotoDisplay({player:{...at,x:-36,z:15.6}},'lounge'));
 for(const aspect of [1.5,16/9,2.25]){
  const camera=new PerspectiveCamera(49,aspect,.10,135);
  camera.position.fromArray(LOUNGE_PHOTO_LENS.eye);camera.lookAt(...LOUNGE_PHOTO_LENS.aim);camera.updateMatrixWorld();
  const [x,y,z]=LOUNGE_FRAME_POINT;
  const bounds=[-.334,.334].flatMap(dx=>[-.225,.225].map(dy=>new Vector3(x+dx,y+dy,z).project(camera)));
  assert(bounds.every(p=>Math.abs(p.x)<.75&&p.y>-.47&&p.y<.86&&p.z<1));
 }
});

test('only approved programme cover is frameable, even after the postcard is retaken',()=>{
 const values=new Map([[PROGRAMME_KEY,'{"version":1,"stage":"asked","poster":null,"photo":null}']]);
 let reads=0;
 const storage={getItem:k=>{reads++;return values.get(k)??null;}};
 const events=new EventTarget();
 const choice=observeProgrammeFrame(events,storage);
 assert.equal(choice(),null);
 const photo={version:1,jpeg:'/9j/UVAA'};
 values.set(PROGRAMME_KEY,JSON.stringify({version:1,stage:'done',poster:'posterEast',photo}));
 values.set(postcardKey('posterEast'),JSON.stringify({...photo,jpeg:'/9j/RkAA'}));
 events.dispatchEvent(new Event(PROGRAMME_CHANGED));
 const selected=choice();
 assert.equal(selected.label,'节目单封面 · 循着箭头来');
 assert.deepEqual(selected.record,photo);
 assert.equal(selected.kind,PROGRAMME_FRAME_KIND);
 assert.equal(choice(),selected);assert.equal(reads,2);
 assert.deepEqual(readWallPhoto(JSON.stringify(wallPhotoRecord(selected.kind,selected.record))),
  {...photo,kind:PROGRAMME_FRAME_KIND});
 assert.deepEqual(observeProgrammeFrame(new EventTarget(),storage)(),selected);
 values.set(PROGRAMME_KEY,'broken');events.dispatchEvent(new Event(PROGRAMME_CHANGED));
 assert.equal(choice(),null);
});

test('wardrobe snapshots from both slots can be displayed independently without tracking live closet changes',()=>{
 const values=new Map(),storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
 const closet=wardrobeLooks(storage),photos=lookPhotos(storage);
 const uniform={style:'uniform',hair:'original',color:'tea',accessories:{}};
 const casual={...uniform,style:'casual',casualColor:'rose'};
 assert(closet.save(0,uniform));assert(closet.save(1,casual));
 assert(photos.save(0,uniform,wallPhotoURL({jpeg:'/9j/AAAA'})));
 assert(photos.save(1,casual,wallPhotoURL({jpeg:'/9j/AAAB'})));
 const [a,b]=wardrobeLookPhotoChoices(storage);
 assert.notEqual(a.kind,b.kind);
 const mounted=wallPhotoRecord(a.kind,a.record);
 assert.equal(wallPhotoTitle(a.kind),'搭配一的留影');
 assert.equal(wallPhotoTitle(b.kind),'搭配二的留影');
 assert(a.available());assert(b.available());
 assert(closet.save(0,{...uniform,color:'navy'}));
 assert(!a.available());assert(b.available());
 assert.deepEqual(wardrobeLookPhotoChoices(storage).map(x=>x.kind),[b.kind]);
 assert.deepEqual(readWallPhoto(JSON.stringify(mounted)),mounted);
});

test('the real photo face only picks from the front, within its visible bounds',async()=>{
 const scene=new THREE.Scene(),room=new THREE.Group();scene.add(room);
 const T={...THREE,TextureLoader:class{load(_url,done){
  done(new THREE.Texture({width:568,height:320}));
 }}};
 const frame=buildWallPhoto(T,room,{visible:true},[0,1,2]);
 const camera=new PerspectiveCamera(40,568/320,.1,20);
 camera.position.set(0,1,0);camera.lookAt(0,1,2);
 assert.equal(frame.pick(camera,0,0),false);
 assert((await frame.prepare(river)).apply());
 assert.equal(frame.pick(camera,0,0),true);
 assert.equal(frame.pick(camera,.45,.4),false);
 assert.equal(frame.pick(camera,NaN,0),false);
 room.visible=false;
 assert.equal(frame.pick(camera,0,0),false);
 room.visible=true;camera.position.z=4;camera.lookAt(0,1,2);
 assert.equal(frame.pick(camera,0,0),false);
 frame.dispose();
 assert.equal(frame.pick(camera,0,0),false);
});
