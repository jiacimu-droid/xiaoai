import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {createWalkSurface} from './world-core.mjs';
import {gazeTarget,makeResidentGaze,residentRig} from './resident-gaze.mjs';
const site={id:'xiaohua',p:{x:0,y:.1,z:0},yaw:0};
const point=(x,z,y=.1)=>({x,z,y});
test('only a nearby front approach on a clear same-floor street can become a gaze target',()=>{
 const open=createWalkSurface({walkable:[[-10,10,-10,10]],obstacles:[[-.34,.34,-.34,.34]]});
 const blocked=createWalkSurface({walkable:[[-10,10,-10,10]],obstacles:[[-.34,.34,-.34,.34],[-2,2,1.28,1.40]]});
 assert.equal(gazeTarget(site,point(0,2.1),blocked),null);
 assert(gazeTarget(site,point(0,2.1),open));
 assert.equal(gazeTarget(site,point(0,-2.1),open),null);
 assert.equal(gazeTarget(site,point(0,2.1,.5),open),null);
 assert.equal(gazeTarget(site,point(0,3.24),open),null);
 assert.equal(gazeTarget(site,point(.20,.20),open),null);
 const yaw=gazeTarget(site,point(1.6,1.38),open).yaw;
 assert.equal(yaw,residentRig('xiaohua').yaw);
 assert(gazeTarget(site,point(-.8,2.3),open).yaw<0);
 assert.equal(gazeTarget({...site,id:'no-such-model'},point(0,1.1),open),null);
});
function bodyOf(id){
 const d=residentRig(id),body=new T.Group(),torso=new T.Bone(),neck=new T.Bone(),head=new T.Bone();
 neck.name=d.neck;head.name=d.head;
 body.add(torso);torso.add(neck);neck.add(head);head.position.y=.17;
 neck.rotation.set(.35,.9,-.15);torso.rotation.set(-.16,.22,.34);
 body.rotation.set(.03,.15,-.03);neck.position.y=1.43;
 return {body,head,torso};
}
test('binds only a unique real head on its matching skeleton and never rotates the legs or body',()=>{
 const {body,head,torso}=bodyOf('xiaohua');
 const look=makeResidentGaze({THREE:T,body,site});
 const p=point(1.1,1.51),native=head.quaternion.clone(),trunk=torso.quaternion.clone();
 for(let i=0;i<45;i++){look.beforeIdle();look.afterIdle(p,1/30);}
 assert.equal(torso.quaternion.angleTo(trunk)<1e-7,true);
 assert(head.quaternion.angleTo(native)>.21&&head.quaternion.angleTo(native)<.38);
 look.beforeIdle();assert(head.quaternion.equals(native));
 const ambigu=new T.Bone();ambigu.name=head.name;head.parent.add(ambigu);
 assert.equal(makeResidentGaze({THREE:T,body,site}),null);
});
test('only in-range explicit greetings nod once; motion layers have no drift and can reset immediately',()=>{
 const s={...site,id:'yeyan'}, {body,head}=bodyOf(s.id),look=makeResidentGaze({THREE:T,body,site:s});
 const p=point(0,1.4),native=head.quaternion.clone();
 const step=(p,dt=1/60)=>{look.beforeIdle();look.afterIdle(p,dt);};
 assert(!look.greet(point(0,4)));assert(look.greet(p));assert(!look.greet(p));
 let peak=0;
 for(let i=0;i<58;i++){step(p);peak=Math.max(peak,head.quaternion.angleTo(native));}
 assert(peak>.20&&peak<.27);
 for(let i=0;i<250;i++)step(point(0,5));
 assert(head.quaternion.angleTo(native)<.0015);
 assert(look.greet(p));for(let i=0;i<13;i++)step(p);look.stop();
 assert(head.quaternion.equals(native));
});

test('a patrol gaze re-evaluates the real position and camera-facing body, not the original spawn',()=>{
 const {body,head}=bodyOf('xiaohua'),look=makeResidentGaze({THREE:T,body,site});
 const native=head.quaternion.clone(),player=point(10,1.4);
 const at={position:point(10,0),yaw:Math.PI,talking:true};
 assert(!look.greet(player));
 assert(look.greet(player,at));
 let max=0;
 for(let i=0;i<27;i++){
  look.beforeIdle();look.afterIdle(player,1/60,{...at,yaw:Math.PI*Math.exp(-i/8)});
  max=Math.max(max,head.quaternion.angleTo(native));
 }
 assert(max>.17);
 look.beforeIdle();look.afterIdle(player,1/60,{...at,position:point(10,4),yaw:0,talking:false});
 for(let i=0;i<120;i++){look.beforeIdle();look.afterIdle(player,1/60,{...at,position:point(10,6),yaw:0,talking:false});}
 assert(head.quaternion.angleTo(native)<.0015);
});
test('the actual local story cue varies by resident and no motion survives a closed dialogue',()=>{
 const peaks=[];
 for(const id of ['xiaohua','xiaoyan','ximen','yeyan']){
  const {body,head}=bodyOf(id),n=residentRig(id),look=makeResidentGaze({THREE:T,body,site:{...site,id}});
  const player=point(0,1.5,.1+n.eye-1.48),frame={position:site.p,yaw:0,talking:true};
  const base=head.quaternion.clone();assert(!look.greet(player,frame,'walk'));
  assert(look.greet(player,frame,'story'));assert(!look.greet(player,frame,'story'));
  let peak=0;
  for(let i=0;i<63;i++){look.beforeIdle();look.afterIdle(player,1/60,frame);peak=Math.max(peak,head.quaternion.angleTo(base));}
  assert(peak>.075&&peak<.18);peaks.push(Math.round(peak*100));
  assert(look.greet(player,frame,'story'));
  look.beforeIdle();look.afterIdle(player,1/60,{...frame,talking:false});
  assert(head.quaternion.angleTo(base)<.0015);
 }
 assert(new Set(peaks).size>=3);
});

test('each installed pillar can give a distinct immediate local greeting on its own rig',()=>{
 const profiles=['sanemi','obanai','tengen','giyu','gyomei','muichiro','kyojuro','mitsuri','shinobu'];
 const poses=new Set();
 for(const key of profiles){
  const id='hashira_'+key,{body,head}=bodyOf(id);
  const start=head.quaternion.clone();
  const target=point(0,1.4);
  const look=makeResidentGaze({THREE:T,body,site:{...site,id}});
  const frame={position:site.p,yaw:0,talking:true};
  assert(look.greet(target,frame));
  for(let i=0;i<7;i++){look.beforeIdle();look.afterIdle(target,1/60,frame);}
  assert(head.quaternion.angleTo(start)>.06,id+' acknowledges within 117ms (simulation time)');
  poses.add(head.quaternion.toArray().map(v=>v.toFixed(3)).join(','));
  look.beforeIdle();
  look.afterIdle(target,1/60,{...frame,talking:false});
  assert(head.quaternion.angleTo(start)<.10,id+' drops its local acknowledgment after leaving dialogue');
 }
 assert.equal(poses.size,profiles.length);
});
