import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {bindTeaCup,teaCupDuration,teaCupObjects} from './tea-cup-pose.mjs';
const T=createRequire(new URL('../live2d/package.json',import.meta.url))('three');
const seats={player:{spot:{x:-45.27,z:-1.44}},companion:{spot:{x:-43.31,z:-1.45}}};
function setup(){
 const room=new T.Group(),root=new T.Group();
 for(const [name,x] of [['Tea_cup',-44.64],['Tea_cup001',-43.96]]){
  const o=new T.Mesh(new T.CylinderGeometry(.044,.039,.072));o.name=name;o.position.set(x,.692,-1.33);room.add(o);
 }
 room.updateMatrixWorld(true);
 const build=(a,x,y,z)=>{const b=new T.Bone();b.position.set(x,y,z);a.add(b);return b;};
 const u=build(root,-45.279,.858,-1.321),e=build(u,.063,-.19,.035),w=build(e,.145,-.079,-.044);
 const f=build(w,-.003,-.054,.036);
 root.updateMatrixWorld(true);
 const actor={role:'player',root,arms:[null,{joints:[u,e,w],knuckle:f,flat:false}]};
 return {room,actor,u,e,w};
}
test('tea cups require both separate meshes and the measured seated map',()=>{
 const {room}=setup();
 assert.equal(teaCupObjects(T,room,{}),null);
 assert.equal(teaCupObjects(T,room,{...seats,player:{spot:{x:-43.31,z:-1.45}}}),null);
 room.getObjectByName('Tea_cup001').position.y=.3;
 assert.equal(teaCupObjects(T,room,seats),null);
 assert.equal(room.getObjectByName('Tea_cup').position.x,-44.64,'broken asset does not move the other cup');
});
test('only the selected genuine cup rises, the two bone segments retain length and all transforms can be reset',()=>{
 const {room,actor,u,e,w}=setup();
 const cups=teaCupObjects(T,room,seats), layer=bindTeaCup(T,actor,cups.player);
 assert.ok(layer);
 const rest=[u,e,w,cups.player.o,cups.companion.o].map(j=>[j.position.toArray(),j.quaternion.toArray()]);
 const point=n=>n.getWorldPosition(new T.Vector3());
 const len=[point(u).distanceTo(point(e)),point(e).distanceTo(point(w))];
 for(let i=0;i<=140;i++){
  const at=i/140*teaCupDuration;
  assert(layer.at(at));
  assert(Math.abs(point(u).distanceTo(point(e))-len[0])<1e-6);
  assert(Math.abs(point(e).distanceTo(point(w))-len[1])<1e-6);
  assert.equal(cups.companion.o.position.y,.692);
  if(at>1.7&&at<2.4)assert(cups.player.o.position.y>.83);
  assert(cups.player.o.position.y>=.691);
 }
 assert(layer.at(1.7));
 layer.reset();
 assert.deepEqual([u,e,w,cups.player.o,cups.companion.o].map(j=>[j.position.toArray(),j.quaternion.toArray()]),rest);
});
