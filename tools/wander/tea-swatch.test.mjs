import test from 'node:test';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {buildSwatch} from './tea-swatch-scene.mjs';
import assert from 'node:assert/strict';
import {NEIGHBOR_KEY} from './resident-stories.mjs';
import {SWATCH_KEY,SWATCH_LAYBY,swatchLayout,swatchUnlocked,swatchView,storeSwatch,readSwatch,readSwatchPair} from './tea-swatch.mjs';
const jpeg='data:image/jpeg;base64,/9j/2Q==';
const tea={interior:[-3,3,-3,3],street:{x:8,z:0},chunk:'tea_room',player:{x:-1,z:-1},partner:{x:1,z:1}};
const positions={player:{...tea.player,moving:false,target:null},companion:{...tea.partner,moving:false,target:null}};
const ready={loaded:['tea_room'],swatchReady:true,teaSeat:{kind:'idle'},handStatus:'idle'};

test('an actual completed resident ending unlocks the follow-up, not an incomplete or forged story',()=>{
 const s=end=>({getItem:k=>k===NEIGHBOR_KEY?JSON.stringify({version:1,met:15,started:true,found:7,ending:end}):null});
 assert.equal(swatchUnlocked(s(null)),false);
 assert.equal(swatchUnlocked(s('forged')),false);
 for(const e of ['wait','lit'])assert.equal(swatchUnlocked(s(e)),true);
 assert.equal(swatchUnlocked({getItem(){throw Error('storage blocked');}}),false);
});
test('both people must stop at their separate tea positions with real art loaded',()=>{
 assert.equal(swatchView(tea,positions,4,ready).canShoot,true);
 for(const [world,chapter,status] of [
  [positions,3,ready],
  [positions,4,{...ready,loaded:[]}],
  [positions,4,{...ready,swatchReady:false}],
  [positions,4,{...ready,teaSeat:{kind:'seated'}}],
  [positions,4,{...ready,handStatus:'held'}],
  [{...positions,companion:{...positions.player}},4,ready],
  [{...positions,companion:{...positions.companion,target:'arriving'}},4,ready],
  [{...positions,player:{...positions.player,moving:true}},4,ready]
 ])assert.ok(!swatchView(tea,world,chapter,status)?.canShoot);
});
test('a legacy warm photo is kept when adding or retaking the cool photo, atomically',()=>{
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 const orig={version:1,side:'left',jpeg:'/9j/2Q=='};
 const alt='data:image/jpeg;base64,/9j/AP/Z';
 data.set(SWATCH_KEY,JSON.stringify(orig));
 assert.equal(storeSwatch(storage,'unknown',jpeg),null);
 assert.equal(storeSwatch(storage,'right','data:image/png;base64,/9j/2Q=='),null);
 assert.deepEqual(readSwatchPair(data.get(SWATCH_KEY)),{left:orig,right:null});
 assert.throws(()=>storeSwatch({...storage,setItem(){throw Error('quota');}},'right',alt),/quota/);
 assert.deepEqual(JSON.parse(data.get(SWATCH_KEY)),orig);
 const two=storeSwatch(storage,'right',alt);
 assert.equal(two.right.jpeg,'/9j/AP/Z');
 assert.deepEqual(two.left,orig);
 assert.deepEqual(readSwatchPair(data.get(SWATCH_KEY)),two);
 assert.equal(storeSwatch(storage,'right',jpeg).left.jpeg,orig.jpeg);
 assert.equal(readSwatch(JSON.stringify({version:2,side:'right',jpeg:'/9j/2Q=='})),null);
 assert.equal(readSwatchPair(JSON.stringify({version:2,left:'/9j/2Q==',right:'corrupt'})),null);
 data.set(SWATCH_KEY,'invalid');
 assert.equal(storeSwatch(storage,'left',jpeg),null);
 assert.equal(data.get(SWATCH_KEY),'invalid');
});

test('the stage requires all real support samples and vanishes cleanly on unload',()=>{
 const room=new T.Group(),table=new T.Mesh(new T.BoxGeometry(1,.10,.22),new T.MeshStandardMaterial());
 table.position.set(-44.33,.6426,-1.736);table.name='Fixture_Warm_walnut';room.add(table);
 const stage=buildSwatch(T,room);
 assert.ok(stage);
 const tray=room.getObjectByName('WanderCostumeSwatches');
 assert.equal(tray.visible,false);
 stage.set('left',true);assert.equal(tray.visible,true);
 const lamp=tray.children.find(o=>o.isGroup),light=lamp.children.find(o=>o.isPointLight);
 const warm=light.color.getHex(),x=lamp.scale.x;
 stage.set('right',true);assert.notEqual(light.color.getHex(),warm);assert.equal(lamp.scale.x,-x);
 assert.notDeepEqual(stage.frame('left').eye,stage.frame('right').eye);
 stage.set(null,true);assert.equal(tray.visible,false);
 stage.dispose();assert.equal(room.children.length,1);
 table.position.y-=.1;assert.equal(buildSwatch(T,room),null);
});
test('the measured lay-by is additive, not a route into unsupported scenery',()=>{
 const exit={id:'tea_partner_exit',x:-43.44,y:.05,z:6.85};
 const sample={x:-44,z:6.5,step:.25,width:12,depth:8,cm:Array(96).fill(5)};
 const config={residentPlan:[1,2,3,4],appearance:{teaRoom:{partnerExit:exit.id}},layout:{
  nodes:[exit],edges:[],terrain:{walkable:[[-44,-41,6.5,8]],westSurvey:sample}
 }};
 const prepared=swatchLayout(config);
 assert.equal(prepared.swatchLayby,SWATCH_LAYBY);assert.deepEqual(prepared.layout.edges,[[exit.id,SWATCH_LAYBY.id]]);
 assert.equal(swatchLayout(prepared),prepared);
 const unsafe={...config,layout:{...config.layout,terrain:{...config.layout.terrain,obstacles:[[-42.85,-42.7,6.9,7.35]]}}};
 assert.equal(swatchLayout(unsafe),unsafe);
});
