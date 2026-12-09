import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {bindFaceExpression} from './face-expression.mjs';
import {createGreeting,gesturePhase} from './greeting.mjs';

function make(){
 const root=new T.Group(),head=new T.Bone(),bones={head};
 head.name='head';head.position.y=1.4;root.add(head);
 function add(name,parent){const node=new T.Bone();node.name=name;parent.add(node);return bones[name]=node;}
 const mouth=add('mouth',head);mouth.rotation.x=-Math.PI/2;
 for(const s of ['L','R']){
  add('eyebrow_'+s,head);add('mouth_cheek_'+s,head);
  for(const key of ['mouth_','mouth_t_','mouth_b_'])add(key+s,mouth);
 }
 const list=Object.values(bones),n=3735;
 const p=new Float32Array(n*3),j=new Uint16Array(n*4),w=new Float32Array(n*4);
 let i=0;
 for(const [k,count] of Object.entries({eyebrow_L:22,eyebrow_R:22,mouth_cheek_L:36,mouth_cheek_R:36,mouth:263,mouth_L:3,mouth_R:3,mouth_t_L:3,mouth_t_R:3,mouth_b_L:3,mouth_b_R:3,head:3338})){
  for(let c=0;c<count;c++,i++){
   if(i>=n)break;
   j[4*i]=list.indexOf(bones[k]);w[4*i]=1;
  }
 }
 for(;i<n;i++)w[4*i]=1;
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(p,3));
 g.setAttribute('skinIndex',new T.BufferAttribute(j,4));
 g.setAttribute('skinWeight',new T.BufferAttribute(w,4));
 const m=new T.MeshBasicMaterial();m.name='Mobile_M_Face';
 const mesh=new T.SkinnedMesh(g,m);root.add(mesh);root.updateMatrixWorld(true);
 mesh.bind(new T.Skeleton(list));
 return {root,bones,g};
}

test('authored smile and asymmetric brow use only the verified bones, fade and restore',()=>{
 const {root,bones}=make(),face=bindFaceExpression(T,root,'player');
 assert(face);assert.equal(bindFaceExpression(T,root,'companion'),null);
 const rest=Object.values(bones).map(b=>[b,b.position.clone(),b.quaternion.clone(),b.scale.clone()]);
 const same=()=>rest.every(([b,p,q,s])=>p.equals(b.position)&&q.equals(b.quaternion)&&s.equals(b.scale));
 const pos=k=>bones[k].getWorldPosition(new T.Vector3());
 const before=pos('mouth_L');
 assert(!face.apply('invalid',1));assert(!face.apply('smile',NaN));assert(same());
 assert(face.apply('smile',1));assert(!face.apply('brow',1));
 assert(Math.abs(pos('mouth_L').y-before.y-.006)<1e-10);
 assert(Math.abs(pos('mouth_L').x-before.x-.005)<1e-10);
 face.restore();assert(same());
 const y=pos('eyebrow_L').y;assert(face.apply('brow',.5));
 assert(Math.abs(pos('eyebrow_L').y-y-.0055)<1e-10);
 face.restore();assert(same());
 root.rotation.y=Math.PI/2; const turned=pos('mouth_L');
 assert(face.apply('smile',1)); assert(Math.abs(pos('mouth_L').z-turned.z+.005)<1e-10);
 face.restore();assert(same());
});

test('unrecognized weights or ambiguous rig binding cannot offer this expression',()=>{
 const {root,g}=make();
 g.attributes.skinWeight.setX(0,0);
 assert.equal(bindFaceExpression(T,root,'player'),null);
 const other=make(),dup=new T.Bone();dup.name='eyebrow_L';other.root.add(dup);
 assert.equal(bindFaceExpression(T,other.root,'player'),null);
});

test('an explicit player expression never commands the companion and cancels with movement',()=>{
 const s={player:{x:0,y:0,z:0},companion:{x:1.5,y:0,z:0}};
 const turn=createGreeting(),clear=()=>true;
 assert(!turn.begin('companion','smile',s,clear));
 assert(!turn.begin('player','brow',s,()=>false));
 assert(turn.begin('player','brow',s,clear));
 assert.equal(gesturePhase('brow',0).weight,0);
 assert.equal(gesturePhase('brow',1).weight,1);
 assert.equal(gesturePhase('brow',2.6).weight,0);
 assert(turn.step(s,true,.03));
 assert.equal(turn.step({...s,player:{...s.player,moving:true}},true,.03),null);
 assert.equal(turn.current(),null);
});

test('pout and surprise use distinct weighted bones and restore after the player stops',()=>{
 const {root,bones}=make(),face=bindFaceExpression(T,root,'player');
 const pos=k=>bones[k].getWorldPosition(new T.Vector3()).y;
 const brow=pos('eyebrow_L'),lip=pos('mouth_L'),lower=pos('mouth_b_L');
 assert(face.apply('pout',1));assert(pos('eyebrow_L')<brow);assert(pos('mouth_L')<lip);
 face.restore();assert.equal(pos('eyebrow_L'),brow);assert.equal(pos('mouth_L'),lip);
 assert(face.apply('surprise',1));assert(pos('eyebrow_L')>brow);assert(pos('mouth_b_L')<lower);
 face.restore();assert.equal(pos('mouth_b_L'),lower);
 const turn=createGreeting(),both={player:{x:0,y:0,z:0},companion:{x:1.5,y:0,z:0}};
 assert(!turn.begin('companion','pout',both,()=>true));
 assert(turn.begin('player','surprise',both,()=>true));
 assert.equal(turn.step(both,false,.06),null);
});
