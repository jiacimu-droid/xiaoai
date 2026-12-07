import * as Three from '../live2d/node_modules/three/build/three.module.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createLanternWalk} from './puzzle.mjs';
import {firstWalk,openingPairDeparture} from './first-walk.mjs';
import {createStreetStory,LETTER,makeOpeningLetterProps,openingNotes,storyText} from './street-story.mjs';

const coords={start:[0,0],s5:[-7,2.34],n9:[7,0],n12:[19,0],s12:[19,2.34],north_12:[19,-2.34]};
Object.assign(coords,{[LETTER.entrance]:[25,0],[LETTER.playerClue]:[54,0],[LETTER.partnerClue]:[50,2]});
const nodes=new Map(Object.entries(coords).map(([id,[x,z]])=>[id,{id,x,z}]));
const at=(node,patch={})=>({...nodes.get(node),node,target:null,moving:false,...patch});
const pair=(p,c)=>({player:at(p),companion:at(c)});
const action=(v,stage,story)=>{const {role,node,kind}=firstWalk(v,stage,story,nodes);return [role,node,kind];};

test('the guide highlights a real open lamp, never advances a moving body, and respects either order',()=>{
 const rules=createLanternWalk();
 assert.deepEqual(action(pair('start','start'),0),['player','s5','walk']);
 assert.deepEqual(action(pair('start','s5'),0),['player','n9','walk']);
 const travelling={player:at('start',{target:'s5',moving:true}),companion:at('start')};
 assert.deepEqual(action(travelling,rules.step(travelling)),['player','s5','travelling']);
 assert.deepEqual(action(pair('s5','start'),0),['companion','n9','walk']);
 assert.equal(rules.step(pair('n9','s5')),1);
 assert.deepEqual(action(pair('s12','s5'),1),['companion','n12','walk']);
 assert.equal(rules.step(pair('s12','n12')),2);
});

test('story guide does not grant progress and only asks for the missing character',()=>{
 const story=createStreetStory([...nodes.values()]);
 let v=pair('start','start');
 assert.deepEqual(action(v,2,story.inspect(v,2)),['player','n12','walk']);
 assert.equal(story.advance(v,2),null);
 v=pair('n12','s12');assert.equal(firstWalk(v,2,story.inspect(v,2),nodes).kind,'story');
 assert.equal(story.advance(v,2).index,1);
 v=pair(LETTER.playerClue,'start');assert.ok(story.advance(v,2));
 assert.deepEqual(action(v,2,story.inspect(v,2)),['companion',LETTER.partnerClue,'walk']);
 assert.equal(story.advance(v,2),null);
 v=pair(LETTER.playerClue,LETTER.partnerClue);assert.equal(story.advance(v,2).index,3);
 assert.deepEqual(action(v,2,story.inspect(v,2)),['companion','s12','walk'],'front avatar must exit the shared corridor first');
 v=pair(LETTER.playerClue,'s12');
 assert.deepEqual(action(v,2,story.inspect(v,2)),['player','n12','walk']);
 v=pair('n12','s12');assert.equal(story.advance(v,2).index,4);
 assert.equal(firstWalk(v,2,story.inspect(v,2),nodes),null);
 assert.equal(firstWalk(v,0,null,new Map()),null);
});

test('physical pages appear on the real chapter beats and never reveal future or re-collected clues',()=>{
 const scene=new Three.Scene(),world=[...nodes.values()].map(n=>({...n,y:.14}));
 const props=makeOpeningLetterProps(Three,scene,world);
 assert.ok(props);
 const visible=()=>props.group.children.filter(c=>c.visible).map(c=>c.name);
 assert.deepEqual(visible(),[]);
 props.show(1,0);assert.deepEqual(visible(),[]);
 props.show(2,0);assert.deepEqual(visible(),['ToriGateNote']);
 props.frame({x:0,z:0});assert.equal(props.group.visible,true);
 props.show(2,1);assert.deepEqual(visible(),['NearHalfLetter','FarHalfLetter']);
 props.frame({x:0,z:0});assert.equal(props.group.visible,false);
 props.frame(nodes.get(LETTER.playerClue));assert.equal(props.group.visible,true);
 props.show(2,2);assert.deepEqual(visible(),['FarHalfLetter']);
 props.show(2,3);assert.deepEqual(visible(),['ToriGateJournal']);
 const journal=props.group.getObjectByName('ToriGateJournal'), seal=journal.children.at(-1);
 assert.equal(seal.visible,false);
 props.show(2,4);assert.deepEqual(visible(),['ToriGateJournal']);assert.equal(seal.visible,true);
 props.frame(nodes.get(LETTER.playerClue));assert.equal(props.group.visible,false);
 props.frame(nodes.get(LETTER.gate));assert.equal(props.group.visible,true);
 props.dispose();assert.equal(scene.children.length,0);
 assert.equal(makeOpeningLetterProps(Three,scene,[...nodes.values()].slice(0,5)),null);
});

test('a cold return can reread only clues actually earned in this opening',()=>{
 for(const stage of [undefined,0,4,5,-1,1.5,NaN])assert.deepEqual(openingNotes(stage),[]);
 for(let n=1;n<=3;n++){
  const story=createStreetStory([...nodes.values()],n);
  const old=openingNotes(story.inspect(pair('n12','s12'),2).index);
  assert.deepEqual(old,storyText.slice(0,n));
  assert(!old.includes(storyText[n]));
  assert.equal(old,openingNotes(n),'idle refresh must not rebuild the note reader');
 }
});

test('the shared departure is local, optional and uses separate reviewed clue sites',()=>{
 const story=createStreetStory([...nodes.values()],1);
 const v=pair('n12','s12'),side=story.inspect(v,2);
 const expect={player:LETTER.playerClue,companion:LETTER.partnerClue};
 assert.deepEqual(openingPairDeparture(v,2,side,nodes,false),expect);
 assert.deepEqual(openingPairDeparture(pair('n12','north_12'),2,side,nodes,false),expect);
 assert.equal(openingPairDeparture(v,2,side,nodes,true),null,'never replaces a real role invitation');
 assert.equal(openingPairDeparture(pair('n12','s5'),2,side,nodes,false),null);
 assert.equal(openingPairDeparture({...v,companion:{...v.companion,target:'s5',moving:true}},2,side,nodes,false),null);
 assert.equal(openingPairDeparture(v,1,side,nodes,false),null);
 assert.equal(openingPairDeparture(v,2,{index:2},nodes,false),null);
 assert.equal(story.serialize().progress,1);
});


test('every story beat is committed before changing clues or unlocking the memoir',()=>{
 const visits=[pair('n12','s12'),pair(LETTER.playerClue,'start'),
  pair(LETTER.playerClue,LETTER.partnerClue),pair('n12','s12')];
 const story=createStreetStory([...nodes.values()]);
 let saved={progress:0};
 for(let progress=0;progress<visits.length;progress++){
  const v=visits[progress];
  assert.throws(()=>story.advance(v,2,next=>{
   assert.deepEqual(next,{progress:progress+1});
   assert.equal(story.inspect(v,2).index,progress,'not visible during the write');
   throw new Error('storage full');
  }),/storage full/);
  assert.deepEqual(story.serialize(),saved);
  assert.equal(story.inspect(v,2).canAct,true,'the same action is still available');
  assert.equal(story.advance(v,2,next=>{saved=next;}).index,progress+1);
  assert.equal(createStreetStory([...nodes.values()],saved.progress).inspect(v,2).index,progress+1);
 }
 assert.equal(story.advance(visits[3],2,()=>assert.fail('must not commit twice')),null);
});
