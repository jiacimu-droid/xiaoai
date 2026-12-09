import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../live2d/node_modules/three/build/three.module.js';
import {companionBlinkDelta,companionMoodDelta} from './companion-blink.mjs';
import {companionPerformance,offeredCompanionVisual} from './companion-performance.mjs';
import {bindFaceAttention,createBlinkClock,gazeOffset} from './face-attention.mjs';

function make(role){
 const player=role==='player',head=new T.Bone(),root=new T.Group(),lids=[],eyes=[];
 head.name=player?'head':'Bip001 Head';root.add(head);head.position.y=1.36;
 for(const [i,side] of ['L','R'].entries()){
  const eye=new T.Bone();eye.name=player?'eye_'+side:'+EyeBone '+side+' A02';eyes.push(eye);
  if(player){
   const lid=new T.Bone();lid.name='eye_scale_'+side;
   lid.position.x=i===0?.043:-.043;
   // Eye-scale's local Z is vertical, as on the measured shipped rig.
   lid.rotation.x=-Math.PI/2;head.add(lid);lids.push(lid);lid.add(eye);
  }else{head.add(eye);eye.position.x=i===0?.043:-.043;}
 }
 const n=player?536:242, positions=new Float32Array(n*3),indices=new Uint16Array(n*4),weights=new Float32Array(n*4);
 for(let i=0;i<n;i++){indices[4*i]=(i<n/2?0:1);weights[4*i]=1;}
 const geom=new T.BufferGeometry();
 geom.setAttribute('position',new T.BufferAttribute(positions,3));
 geom.setAttribute('skinIndex',new T.BufferAttribute(indices,4));
 geom.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
 const m=new T.MeshBasicMaterial();m.name=player?'Mobile_M_Eye':'Mobile_Kazuha - Eyes';
 const skin=new T.SkinnedMesh(geom,m);root.add(skin);root.updateMatrixWorld(true);
 skin.bind(new T.Skeleton(eyes));
 return {root,head,lids,eyes};
}

test('blink has a soft onset and return, and hidden time cannot elapse into repeated blinking',()=>{
 const blink=createBlinkClock();let peak=0;
 assert.equal(blink.step(120000),0);
 for(let i=0;i<210;i++)peak=Math.max(peak,blink.step(.02));
 assert(peak>.99);
 blink.reset();
 for(let i=0;i<120;i++)assert.equal(blink.step(.02),0);
});

for(const role of ['player','companion'])test(role+' uses only reviewed eyes; the base pose is preserved exactly',()=>{
 const {root,head,lids,eyes}=make(role),face=bindFaceAttention(T,root,role);
 assert(face);assert.equal(face.blinking,role==='player');
 const initial=[...eyes,...lids].map(b=>({b,pos:b.position.clone(),q:b.quaternion.clone(),s:b.scale.clone()}));
 const headRotation=head.quaternion.clone(),v=new T.Vector3(),baseline=face.eyesAt(v).clone();
 let lowest=1,longest=0;
 for(let i=0;i<180;i++){
  face.restore();assert(face.apply(new T.Vector3(.24,1.44,1.35),.02));
  longest=Math.max(longest,face.eyesAt(v).x-baseline.x);
  if(lids.length)lowest=Math.min(lowest,lids[0].scale.z);
 }
 assert(longest>.001);
 assert(lids.length?lowest<.2:lowest===1);
 assert(headRotation.equals(head.quaternion));
 face.cancel();assert(initial.every(({b,pos,q,s})=>b.position.equals(pos)&&b.quaternion.equals(q)&&b.scale.equals(s)));
 assert.equal(face.apply(new T.Vector3(.1,1.44,-1.5),.03),false);
 eyes[0].name='unknown_eye';assert.equal(bindFaceAttention(T,root,role),null);
});

test('peripheral gaze is clamped and never aims at something behind the head',()=>{
 assert.deepEqual(gazeOffset(.9,-.8,.82),{x:1,y:-1});
 assert.deepEqual(gazeOffset(.3,.2,-.5),{x:0,y:0});
});

test('companion eyelid displacement closes the gap without moving brow, lips or depth of skin',()=>{
 const a=companionBlinkDelta(.043,1.47,.111,false);
 const b=companionBlinkDelta(-.043,1.47,.111,false);
 const under=companionBlinkDelta(.043,1.444,.113,false);
 assert.deepEqual(a,b);
 assert(a.up<-.017&&under.up>.005);
 assert.equal(a.depth,0);
 for(const p of [[.043,1.491,.112],[.012,1.40,.131],[.043,1.46,.085],[.086,1.46,.112]]){
  const d=companionBlinkDelta(...p,false);
  assert.equal(Math.abs(d.up),0);assert.equal(d.depth,0);
 }
 const hi=companionBlinkDelta(.043,1.474,.111,true),lo=companionBlinkDelta(.043,1.443,.111,true);
 assert((1.474+hi.up)-(1.443+lo.up)<.002);
 assert.equal(hi.depth,lo.depth);
});

test('expressions come from offered role choices, then ease and clear without touching the optical area',()=>{
 const choices=['wave','sad','smile'];
 assert.equal(offeredCompanionVisual(choices,undefined),null);
 assert.equal(offeredCompanionVisual(['wave'],'smile'),null);
 assert.equal(offeredCompanionVisual(choices,'sad'),'sad');
 assert.equal(companionPerformance('sad',0).weight,0);
 assert(companionPerformance('sad',1).nod>.15);
 assert(companionPerformance('smile',1).nod<0);
 assert(companionPerformance('wave',.9).weight>.99);
 assert.equal(companionPerformance('sad',3),null);
 assert(companionMoodDelta('smile',.018,1.398,.130)>.003);
 assert(companionMoodDelta('sad',.018,1.398,.130)<-.002);
 assert(companionMoodDelta('sad',.029,1.486,.115)>.006);
 assert.equal(companionMoodDelta('sad',.043,1.459,.113),0);
});

test('a seated side glance eases only the head, is bounded and restores exactly',()=>{
 for(const role of ['player','companion']){
  const {root,head}=make(role),face=bindFaceAttention(T,root,role),base=head.quaternion.clone();
  const target=new T.Vector3(role==='player'?1.45:-1.45,1.37,0);
  const position=root.position.clone(),orientation=root.quaternion.clone();
  assert.equal(face.apply(target,.02),false,'standing gaze outside its normal cone stays unchanged');
  assert(face.apply(target,.02,true));
  assert(head.quaternion.angleTo(base)>.03&&head.quaternion.angleTo(base)<.22,'eases in on the first frame');
  for(let i=0;i<90;i++){face.restore();assert(head.quaternion.equals(base));assert(face.apply(target,.02,true));}
  assert(head.quaternion.angleTo(base)>.85&&head.quaternion.angleTo(base)<=.901);
  assert(root.position.equals(position)&&root.quaternion.equals(orientation));
  face.cancel();assert(head.quaternion.equals(base));
  assert.equal(face.apply(new T.Vector3(.4,1.37,-1.4),.04,true),false,'do not crank back toward someone behind the seat');
  assert(head.quaternion.equals(base));
 }
});
