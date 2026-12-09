import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {bindSanemiFace} from './sanemi-face.mjs';
import {companionPerformance,offeredCompanionVisual} from './companion-performance.mjs';
import {companionMoodDelta} from './companion-blink.mjs';

test('additional LLM visual IDs require an explicit offer; nod makes a finite arc and curiosity lifts brows',()=>{
 const options=['wave','smile','sad','nod','curious'];
 assert.equal(offeredCompanionVisual(options,'curious'),'curious');
 assert.equal(offeredCompanionVisual(options,'nod'),'nod');
 assert.equal(offeredCompanionVisual(['smile'],'nod'),null);
 assert.equal(offeredCompanionVisual(options,'pout'),null);
 assert(companionPerformance('nod',.55).nod>.21);
 assert.equal(companionPerformance('nod',1.2),null);
 assert(companionMoodDelta('curious',.029,1.486,.120)>companionMoodDelta('sad',.029,1.486,.120));
});

test('Sanemi curious pose shapes opposite brow sides without moving lips, then restores',()=>{
 const root=new T.Group(),neck=new T.Bone(),head=new T.Bone();
 neck.name='C_Neck_1';head.name='C_Head_1';root.add(neck);neck.add(head);
 const names=['L','R'].flatMap(s=>['LipCorner','UpperLipE_1','LowerLipD_1','BrowSkinA_1','BrowSkinB_1','BrowSkinC_1'].map(x=>s+'_'+x));
 const bones=names.map(name=>{const b=new T.Bone();b.name=name;head.add(b);return b;});
 const g=new T.BufferGeometry(),m=new T.MeshBasicMaterial();m.name='T_P0016_V00_C00_0_Face_Di.png';
 const nj=new Uint16Array(3215*4),nw=new Float32Array(3215*4);
 for(let i=0;i<3215;i++){nj[i*4]=i<names.length*15?Math.floor(i/15):bones.length;nw[i*4]=1;}
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(3215*3),3));
 g.setAttribute('skinIndex',new T.BufferAttribute(nj,4));g.setAttribute('skinWeight',new T.BufferAttribute(nw,4));
 const face=new T.SkinnedMesh(g,m);root.add(face);face.bind(new T.Skeleton([...bones,head,neck]));
 const stage=bindSanemiFace(T,root);assert(stage);
 assert(stage.apply('curious',1));
 assert.equal(bones[0].position.y,0);
 assert(bones[3].position.y>.009);
 assert(bones[9].position.y<0);
 stage.neutral();
 assert(bones.every(x=>x.position.lengthSq()===0));
});
