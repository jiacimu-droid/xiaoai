import test from 'node:test';
import assert from 'node:assert/strict';
import {BEDROOM_KEY,readBedroom} from './home-bedroom.mjs';
import {WINDOW,bedroomWindowShot,windowReady,createWindowCurtain,curtainShape,windowLight,saveCurtain} from './bedroom-window.mjs';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {buildWindowRain} from './bedroom-window-rain.mjs';
import {lightStudy} from './lighting.mjs';

const initial={version:1,cabinet:'north',rested:3,ornament:true};
const party={player:{...WINDOW.stand,target:null,moving:false}};
function memory(r=initial){
 let data=JSON.stringify(r),denied=false;
 return {getItem(k){assert.equal(k,BEDROOM_KEY);return data;},setItem(k,v){assert.equal(k,BEDROOM_KEY);if(denied)throw Error('storage denied');data=v;},deny(){denied=true;}};
}
function complete(controller,rec=initial){
 assert.equal(controller.start(rec,party,true),true);
 for(let i=0;i<14;i++)controller.step(rec,party,true,.1);
 return controller.state();
}
test('old bedroom defaults to closed; open and close preserve vase and rest',()=>{
 const m=memory(),c=createWindowCurtain();
 assert.deepEqual(readBedroom(m.getItem(BEDROOM_KEY)),initial);
 const a=complete(c);
 assert.equal(a.receipt,null);
 c.draw(a.id+1);assert.equal(c.state().receipt,null);
 c.draw(a.id);
 const opened=saveCurtain(m,c.state().receipt,party,true);
 assert.deepEqual(opened,{...initial,curtain:true});
 assert.equal(saveCurtain(m,c.state().receipt,party,true),null);
 c.cancel();const b=complete(c,opened);
 assert.equal(b.ratio,0);c.draw(b.id);
 assert.deepEqual(saveCurtain(m,c.state().receipt,party,true),initial);
});
test('movement, background, and write failure leave the previous curtain intact',()=>{
 const d=createWindowCurtain(),db=memory(),moving={player:{...party.player,moving:true}};
 assert.equal(windowReady(moving),false);
 assert.equal(d.start(initial,moving,true),false);
 d.start(initial,party,true);d.step(initial,moving,true,.1);assert.equal(d.state(),null);
 d.start(initial,party,true);d.step(initial,party,false,.1);assert.equal(d.state(),null);
 const a=complete(d);d.draw(a.id);const r=d.state().receipt;
 assert.equal(saveCurtain(db,r,moving,true),null);assert.equal(saveCurtain(db,r,party,false),null);
 db.deny();assert.throws(()=>saveCurtain(db,r,party,true),/storage denied/);
 assert.deepEqual(readBedroom(db.getItem(BEDROOM_KEY)),initial);
});
test('folds stay on the rail without covering the opening once gathered',()=>{
 const [left,right]=[1,-1];const a=curtainShape(0,left,1,.5),b=curtainShape(0,right,1,.5);
 assert.ok(Math.abs(a[2]-b[2])<1e-12);
 for(let i=0;i<=30;i++)for(const side of [left,right])for(let j=0;j<=36;j++)for(const y of [0,1]){
  const [x,h,z]=curtainShape(i/30,side,j/36,y);
  assert.ok(x>WINDOW.east-.23&&x<WINDOW.east-.08);
  assert.ok(h>=WINDOW.bottom&&h<=WINDOW.top);
  assert.ok(z>=WINDOW.left&&z<=WINDOW.right);
 }
 assert.ok(curtainShape(1,right,1,.5)[2]-curtainShape(1,left,1,.5)[2]>2.4);
});
test('the same city palette carries daylight, dusk and weak night light through only an open window',()=>{
 const [day,amber,night]=['daylight','amber','evening'].map(k=>lightStudy(k).keyI);
 assert.equal(windowLight(0,day).strength,0);
 assert.ok(windowLight(1,day).strength>windowLight(1,amber).strength);
 assert.ok(windowLight(1,amber).strength>windowLight(1,night).strength*4);
 assert.ok(windowLight(.5,day).strength<windowLight(1,day).strength);
});

test('rain stays on the outside of the existing pane and advances downward',()=>{
 const rain=buildWindowRain(T),attr=rain.mesh.geometry.getAttribute('position');
 const active={wet:true,inside:true,opening:1};
 rain.frame(active);
 const first=attr.array.slice();
 rain.frame({...active,dt:.05});
 assert.ok(attr.getY(0)<first[1]);
 for(let i=0;i<attr.count;i++){
  assert.ok(attr.getX(i)>WINDOW.east-.08&&attr.getX(i)<WINDOW.east);
  assert.ok(attr.getY(i)>WINDOW.bottom&&attr.getY(i)<WINDOW.top);
  assert.ok(attr.getZ(i)>WINDOW.left&&attr.getZ(i)<WINDOW.right);
 }
 assert.equal(rain.mesh.geometry.index.count,480);
 assert.equal(rain.mesh.material.depthWrite,false);
 rain.dispose();
});

test('weather, room and opaque curtains suppress the whole draw and writes; returning resumes',()=>{
 const rain=buildWindowRain(T),attr=rain.mesh.geometry.getAttribute('position');
 const active={wet:true,inside:true,opening:1,dt:.05};
 rain.frame(active);
 const version=attr.version;
 for(const gate of [{wet:false},{inside:false},{opening:0}]){
  rain.frame({...active,...gate});assert.equal(rain.mesh.visible,false);assert.equal(attr.version,version);
 }
 rain.frame(active);assert.equal(rain.mesh.visible,true);assert.ok(attr.version>version);
 const parent=new T.Group();parent.add(rain.mesh);
 let disposed=0;
 rain.mesh.geometry.addEventListener('dispose',()=>disposed++);
 rain.mesh.material.addEventListener('dispose',()=>disposed++);
 rain.dispose();
 assert.equal(rain.mesh.parent,null);assert.equal(disposed,2);
});


test('curtain camera uses the unobstructed side without moving either character',()=>{
 const south=bedroomWindowShot(party);
 assert.equal(south.side,-1);
 const other={x:-34.28,y:WINDOW.stand.y,z:9.12};
 const crowded={...party,companion:other};
 const north=bedroomWindowShot(crowded);
 assert.equal(north.side,1);
 assert.equal(bedroomWindowShot(crowded,-1),null,'an active preview never jumps to the other side');
 assert.equal(bedroomWindowShot(crowded,1),north);
 assert.equal(bedroomWindowShot({...crowded,player:{...party.player,target:'elsewhere'}}),null);
 const deepFreeze=Object.freeze({...crowded,player:Object.freeze({...party.player}),companion:Object.freeze(other)});
 assert.equal(bedroomWindowShot(deepFreeze),north,'selection does not move or hide either person');
});

test('a blocked window preview does not stop the curtains moving or write anything early',()=>{
 const other={x:WINDOW.east-1.20,y:WINDOW.stand.y,z:WINDOW.middle+.95};
 const v={player:{...party.player,z:WINDOW.stand.z-.27},companion:other};
 assert.equal(windowReady(v),true);
 assert.equal(bedroomWindowShot(v),null);
 const c=createWindowCurtain();
 assert.equal(c.start(initial,v,true),true);
 for(let i=0;i<14;i++)c.step(initial,v,true,.1);
 assert.equal(c.state().receipt,null);
 c.draw(c.state().id);assert.ok(c.state().receipt);
});
