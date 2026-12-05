import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {HOME} from './home-room.mjs';
import {BEDROOM,HOME_LOUNGE} from './home-bedroom.mjs';
import {buildHomeRoom} from './home-room-scene.mjs';
import {buildBedroom} from './home-bedroom-scene.mjs';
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
