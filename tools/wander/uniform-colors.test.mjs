import test from 'node:test';
import assert from 'node:assert/strict';
import {Color} from '../live2d/node_modules/three/build/three.module.js';
import {createUniformColors,mountUniformColors} from './uniform-colors.mjs';

test('uniform previews affect only the stock uniform material and restore its original color',()=>{
 const cloth={name:'Mobile_M_School_Uniform',color:new Color(0xe7e4df)};
 const skin={name:'Mobile_M_Body',color:new Color(0xf6c2a6)};
 const skinOriginal=skin.color.getHex(),clothOriginal=cloth.color.getHex();
 const root={traverse(cb){cb({material:[cloth,skin]});cb({material:cloth});}};
 assert.equal(createUniformColors(root,{url:'avatars/sanemi.glb',customAvatar:true}),null);
 const wear=createUniformColors(root,{url:'models/player.glb'});
 assert(wear('navy'));assert.notEqual(cloth.color.getHex(),clothOriginal);
 assert.equal(skin.color.getHex(),skinOriginal);
 assert(!wear('other'));
 assert(wear('original'));assert.equal(cloth.color.getHex(),clothOriginal);
});

test('wardrobe restores both accessory preferences and rolls back failed saves',()=>{
 class Node {
  constructor(){this.children=[];this.dataset={};this.attrs={};this.listeners={};this.style={setProperty(){}};}
  append(n){this.children.push(n);}
  replaceChildren(){this.children=[];}
  setAttribute(k,v){this.attrs[k]=v;}
  addEventListener(k,v){this.listeners[k]=v;}
  walk(){return [this,...this.children.filter(n=>n instanceof Node).flatMap(n=>n.walk())];}
 }
 const doc={body:new Node(),head:new Node(),createElement:()=>new Node(),querySelector:()=>null};
 const key='wander-player-accessories-v1',data=new Map([[key,'{"earrings":false,"hairpin":true}']]);
 let fail=false;
 const storage={getItem:k=>data.get(k)??null,setItem(k,v){if(fail)throw Error('quota');data.set(k,v);}};
 let shown={earrings:true,hairpin:false};
 const runtime={playerAccessories:()=>({...shown}),setPlayerAccessory(id,on){shown[id]=on;return true;},setUniformColor:()=>true};
 mountUniformColors(doc,runtime,storage);
 assert.deepEqual(shown,{earrings:false,hairpin:true});
 const list=doc.body.walk().find(n=>n.id==='wanderAccessoryChoices'),[ear,hair]=list.children;
 const click=button=>list.listeners.click({target:{closest:()=>button}});
 click(ear);assert.equal(ear.attrs['aria-pressed'],'true');
 assert.deepEqual(JSON.parse(data.get(key)),{earrings:true,hairpin:true});
 fail=true;click(hair);assert.equal(hair.attrs['aria-pressed'],'true');
 assert.deepEqual(shown,{earrings:true,hairpin:true});
 assert.deepEqual(JSON.parse(data.get(key)),shown);
 shown={earrings:false,hairpin:false};
 mountUniformColors(doc,runtime,storage);
 assert.deepEqual(shown,{earrings:true,hairpin:true});
});

import {LOOKS_KEY,parseLooks,wardrobeLooks} from './wardrobe-looks.mjs';
const lookA={style:'uniform',color:'tea',hair:'swept',accessories:{earrings:true,hairpin:false}};
const lookB={style:'casual',color:'original',hair:'original',accessories:{earrings:false,hairpin:true}};
function fakeStorage(){
 let fail=false;const data=new Map(),writes=[];
 return {writes,fail(){fail=true;},getItem:k=>data.get(k)??null,
  setItem(k,v){if(fail)throw Error('quota');writes.push(k);data.set(k,v);}};
}
test('wardrobe slots freeze distinct rigs, hair and accessories without overwriting earlier settings',()=>{
 const storage=fakeStorage(),looks=wardrobeLooks(storage);
 storage.setItem('wander-player-hair-v1','swept');
 assert(looks.save(0,lookA));assert(looks.save(1,lookB));
 assert.equal(looks.read().active,null);
 let actual=lookB;
 const paint=v=>{actual=v;return true;};
 const count=storage.writes.length;
 assert.deepEqual(looks.wear(0,lookB,()=>true,paint),lookA);
 assert.deepEqual(storage.writes.slice(count),[LOOKS_KEY]);
 assert.deepEqual(actual,lookA);
 assert(looks.updateActive({...actual,hair:'original'}));
 const recovered=wardrobeLooks(storage).read();
 assert.deepEqual(recovered.slots,[lookA,lookB]);
 assert.equal(recovered.active.hair,'original');
 assert.equal(storage.getItem('wander-player-hair-v1'),'swept');
});
test('wardrobe rejects incompatible, malformed, partially rendered and quota-failed presets',()=>{
 const storage=fakeStorage(),looks=wardrobeLooks(storage);
 assert.equal(looks.save(8,lookA),false);
 assert.equal(parseLooks('{"version":1,"slots":[null,null],"active":{"style":"custom"}}'),null);
 assert(looks.save(0,lookA));
 const calls=[],given=v=>{calls.push(v);return v.style!=='uniform';};
 assert.equal(looks.wear(0,lookB,()=>false,given),false);
 assert.deepEqual(calls,[]);
 assert.equal(looks.wear(0,lookB,()=>true,given),false);
 assert.deepEqual(calls,[lookA,lookB]);
 storage.fail();const frames=[];
 assert.throws(()=>looks.wear(0,lookB,()=>true,v=>{frames.push(v);return true;}),/quota/);
 assert.deepEqual(frames,[lookA,lookB]);
 assert.equal(looks.read().active,null);
 assert.deepEqual(looks.read().slots,[lookA,null]);
});
