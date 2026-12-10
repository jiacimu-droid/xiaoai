import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {bindPlayerHair} from './player-hair.mjs';
const names=['hair_bang_1_1','hair_bang_1_2','hair_bang_2_1_R','hair_bang_2_1_L','hair_side_1_1_R',
 'hair_side_1_2_R','hair_side_2_1_R','hair_side_1_2_L','hair_side_2_2_R','hair_side_2_2_L','hair_side_1_1_L','hair_side_2_1_L'];
function fixture(count=216){
 const r=new T.Group(),hair=new T.Group(),skin=new T.Group();hair.name='Hair';r.add(hair);hair.add(skin);
 const named=names.map(n=>{const b=new T.Bone();b.name=n;r.add(b);return b;});
 skin.isSkinnedMesh=true;skin.skeleton={bones:[...named,...Array.from({length:count-names.length},()=>new T.Bone())]};
 return {r,named};
}
const cfg={url:'models/player.glb'};
test('swept fringe modifies real rig slots, is reversible and does not accumulate over original motion',()=>{
 const {r,named}=fixture(),hair=bindPlayerHair(T,r,cfg);assert(hair);
 const forehead=named[0];
 forehead.rotation.y=.29;const original=forehead.quaternion.clone();
 assert(hair.select('swept'));assert(forehead.quaternion.angleTo(original)>.8);assert.equal(forehead.scale.y,.82);
 const styled=forehead.quaternion.clone();hair.apply();assert(forehead.quaternion.angleTo(styled)<.0001);
 hair.clear();assert(forehead.quaternion.angleTo(original)<.0001);assert.equal(forehead.scale.y,1);
 forehead.rotation.y=.63;const later=forehead.quaternion.clone();hair.apply();
 assert(forehead.quaternion.angleTo(later)>.8);
 assert(hair.select('original'));assert(forehead.quaternion.angleTo(later)<.0001);
 assert.equal(forehead.scale.y,1);assert.equal(hair.select('invented'),false);
});
test('unsupported and imported avatars get no stock haircut',()=>{
 assert.equal(bindPlayerHair(T,fixture(210).r,cfg),null);
 assert.equal(bindPlayerHair(T,fixture().r,{...cfg,customAvatar:true}),null);
 assert.equal(bindPlayerHair(T,fixture().r,{url:'models/other.glb'}),null);
});

test('tucked changes both side chains, preserves animated pose, and degrades when a required bone is missing',()=>{
 const {r,named}=fixture(),hair=bindPlayerHair(T,r,cfg);
 const sides=['hair_side_1_1_L','hair_side_1_1_R'].map(k=>r.getObjectByName(k));
 const pose=sides.map((b,i)=>{b.rotation.z=(i===0?1:-1)*.22;return b.quaternion.clone();});
 assert.deepEqual(hair.options(),['original','swept','tucked']);
 assert(hair.select('tucked'));
 assert(sides.every((b,i)=>b.quaternion.angleTo(pose[i])>.64));
 for(let i=0;i<10;i++){hair.clear();hair.apply();}
 assert(hair.select('swept'));assert(hair.select('original'));
 assert(sides.every((b,i)=>b.quaternion.angleTo(pose[i])<1e-6));
 assert(named.every(b=>b.scale.y===1));
 const partial=fixture().r;partial.getObjectByName('hair_side_1_1_L').name='variant';
 const a=bindPlayerHair(T,partial,cfg);
 assert.deepEqual(a.options(),['original','swept']);assert.equal(a.select('tucked'),false);
 assert(a.select('swept'));
});
