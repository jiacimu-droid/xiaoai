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

import {LOOKS_KEY,lookPhotos,parseLooks,wardrobeLooks} from './wardrobe-looks.mjs';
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

import {createCasualColors,CASUAL_COLOR_KEY,CASUAL_COLORS} from './casual-colors.mjs';
test('all casual colorways change just the two skinned garment materials and preserve the authored colors',()=>{
 const part=(name,color)=>({isSkinnedMesh:true,userData:{wanderOutfit:'casual'},material:{name,color:new Color(color)}});
 const a=part('Wardrobe_shirt',0xf4ece4), b=part('Wardrobe_pants',0x305b81),skin=part('Mobile_M_Body',0xf0c1a2);
 const root={getObjectByName:n=>({Wardrobe_Shirt:a,Wardrobe_Trousers:b,Wardrobe_Body:skin})[n]};
 assert.equal(createCasualColors(root,{url:'models/player.glb',customAvatar:true}),null);
 const out=createCasualColors(root,{url:'models/player.glb'});
 for(const tone of CASUAL_COLORS.filter(x=>x.id!=='original')){
  assert(out(tone.id));
  assert.equal(a.material.color.getHex(),tone.shirt);
  assert.equal(b.material.color.getHex(),tone.pants);
  assert.equal(skin.material.color.getHex(),0xf0c1a2);
 }
 assert(!out('navy'));assert(out('original'));
 assert.equal(a.material.color.getHex(),0xf4ece4);
 assert.equal(b.material.color.getHex(),0x305b81);
 b.isSkinnedMesh=false;
 assert.equal(createCasualColors(root,{url:'models/player.glb'}),null);
});
test('casual choices persist independently, survive named outfit restore, and roll back a failed write',()=>{
 class Node {
  constructor(){this.children=[];this.dataset={};this.attrs={};this.listeners={};this.style={setProperty(){}};this.open=false;}
  append(n){this.children.push(n);}
  replaceChildren(){this.children=[];}
  setAttribute(k,v){this.attrs[k]=v;}
  addEventListener(k,v){this.listeners[k]=v;}
  showModal(){this.open=true;}
  walk(){return [this,...this.children.filter(n=>n instanceof Node).flatMap(n=>n.walk())];}
 }
 const makeDoc=()=>({body:new Node(),head:new Node(),createElement:()=>new Node(),querySelector:()=>null});
 const storage=fakeStorage();
 storage.setItem('wander-player-outfit-v1','casual');
 storage.setItem('wander-uniform-color-v1','tea');
 const shown={style:'uniform',casual:'original',uniform:'original'};
 const runtime={playerOutfits:()=>true,wardrobePreview:()=>true,setPlayerOutfit:id=>{shown.style=id;return true;},
  setCasualColor:id=>{shown.casual=id;return true;},setUniformColor:id=>{shown.uniform=id;return true;}};
 function mount(){const d=makeDoc(),ui=mountUniformColors(d,runtime,storage);ui.open();
  return id=>d.body.walk().find(n=>n.id===id);}
 let locate=mount();
 let row=locate('wanderUniformChoices');
 const chooseCasual=id=>row.listeners.click({target:{closest:()=>row.children.find(b=>b.dataset.casualColor===id)}});
 assert.equal(row.attrs['aria-label'],'便装配色');
 chooseCasual('rose');
 assert.deepEqual(shown,{style:'casual',casual:'rose',uniform:'tea'});
 assert.equal(storage.getItem(CASUAL_COLOR_KEY),'rose');
 locate('wanderLookSave0').onclick();
 assert.equal(wardrobeLooks(storage).read().slots[0].casualColor,'rose');
 locate=mount();row=locate('wanderUniformChoices');
 const styles=locate('wanderOutfitChoices');
 const switchTo=id=>styles.listeners.click({target:{closest:()=>({dataset:{outfit:id}})}});
 switchTo('uniform');
 assert.equal(row.attrs['aria-label'],'校服配色');
 assert(row.children.find(b=>b.dataset.uniform==='tea'&&b.attrs['aria-pressed']==='true'));
 switchTo('casual');assert(row.children.find(b=>b.dataset.casualColor==='rose'&&b.attrs['aria-pressed']==='true'));
 chooseCasual('moss');
 const durable=storage.getItem(LOOKS_KEY),n=storage.writes.length;
 locate('wanderLookWear0').onclick();assert.equal(shown.casual,'rose');
 assert.equal(storage.getItem(LOOKS_KEY),durable);
 locate('lookCompare').onclick();assert.equal(shown.casual,'moss');assert(locate('lookConfirm').disabled);
 locate('lookCompare').onclick();assert.equal(shown.casual,'rose');
 locate('lookCancel').onclick();assert.equal(shown.casual,'moss');
 assert.equal(storage.writes.length,n);
 locate('wanderLookWear0').onclick();locate('lookConfirm').onclick();
 assert.equal(shown.casual,'rose');
 assert.deepEqual(storage.writes.slice(n),[LOOKS_KEY]);
 storage.fail();chooseCasual('ink');assert.equal(shown.casual,'rose');
 assert.equal(wardrobeLooks(storage).read().active.casualColor,'rose');
});

test('commit refuses a preset edited after opening the 3D comparison',()=>{
 const storage=fakeStorage(),looks=wardrobeLooks(storage);
 assert(looks.save(0,lookA));
 const opened=looks.read().slots[0];
 assert(looks.save(0,{...lookA,color:'navy'}));
 let paints=0;const n=storage.writes.length;
 assert.equal(looks.wear(0,lookB,()=>true,()=>{paints++;return true;},opened),false);
 assert.equal(paints,0);assert.equal(storage.writes.length,n);assert.equal(looks.read().active,null);
});

import {WARDROBE_PHOTO_KEY,wardrobePortraitCrop,saveWardrobePortrait,wardrobePortraitChoice} from './wardrobe-portrait.mjs';
import {wallPhotoRecord,readWallPhoto,wallPhotoTitle} from './home-wall-photo.mjs';
test('portrait crop is centered and independent of screen shape',()=>{
 for(const [w,h] of [[568,320],[320,568],[703,327],[101,204]]){
  const c=wardrobePortraitCrop(w,h);
  assert.equal(c.w*5,c.h*4);
  assert(c.x>=0&&c.x+c.w<=w&&c.y>=0&&c.y+c.h<=h);
  assert(Math.abs(w-2*c.x-c.w)<=1&&Math.abs(h-2*c.y-c.h)<=1);
 }
 assert.equal(wardrobePortraitCrop(0,192),null);
});
test('wardrobe snapshots do not overwrite unconfirmed or corrupted entries, and framed copies remain valid',()=>{
 const storage=fakeStorage(),a='data:image/jpeg;base64,/9j/AAAA',b='data:image/jpeg;base64,/9j/BBBB';
 const first=saveWardrobePortrait(storage,null,a),saved=storage.getItem(WARDROBE_PHOTO_KEY);
 const original=wardrobePortraitChoice(storage);
 assert(first&&original.available());
 assert.equal(wallPhotoTitle(original.kind),'换装留影');
 const placed=wallPhotoRecord(original.kind,first);
 assert.deepEqual(readWallPhoto(JSON.stringify(placed)),placed);
 assert.equal(saveWardrobePortrait(storage,null,b),null);
 assert.equal(saveWardrobePortrait(storage,saved,'not-a-photo'),null);
 assert.deepEqual(saveWardrobePortrait(storage,saved,b),{version:1,jpeg:'/9j/BBBB'});
 assert.equal(original.available(),false);
 assert.deepEqual(readWallPhoto(JSON.stringify(placed)),placed);
 storage.setItem(WARDROBE_PHOTO_KEY,'bad');
 assert.equal(saveWardrobePortrait(storage,'bad',a),null);
 assert.equal(storage.getItem(WARDROBE_PHOTO_KEY),'bad');
});

test('a tucked haircut fits existing saved slots without dropping an older style',()=>{
 const storage=fakeStorage(),looks=wardrobeLooks(storage);
 const tucked={...lookB,hair:'tucked'};
 assert(looks.save(0,lookA));
 assert(looks.save(1,tucked));
 const paints=[];
 assert.equal(looks.wear(1,lookA,()=>false,v=>paints.push(v)),false);
 assert.deepEqual(paints,[]);
 assert.deepEqual(looks.wear(1,lookA,()=>true,v=>{paints.push(v);return true;}),tucked);
 assert.deepEqual(wardrobeLooks(storage).read(),{version:1,slots:[lookA,tucked],active:tucked});
});

test('the two look covers attach only to the exact saved outfit and stay out of the legacy record',()=>{
 const storage=fakeStorage(),looks=wardrobeLooks(storage),pictures=lookPhotos(storage);
 const a='data:image/jpeg;base64,/9j/AAAA',b='data:image/jpeg;base64,/9j/AAAB';
 assert.equal(pictures.save(0,lookA,a),false);
 assert(looks.save(0,lookA));assert(looks.save(1,lookB));
 const legacy=storage.getItem(LOOKS_KEY);
 assert(pictures.save(0,lookA,a));assert(pictures.save(1,lookB,b));
 assert.equal(storage.getItem(LOOKS_KEY),legacy);
 assert.deepEqual(pictures.read(0),{version:1,jpeg:'/9j/AAAA'});
 assert.deepEqual(pictures.read(1),{version:1,jpeg:'/9j/AAAB'});
 assert.equal(pictures.read(2),null);
 const newLook={...lookA,accessories:{earrings:false,hairpin:true}};
 assert(looks.save(0,newLook));
 assert.equal(pictures.read(0),null);
 assert.equal(pictures.save(0,lookA,a),false);
 assert.equal(pictures.save(0,newLook,'data:image/jpeg;base64,/9j/'+'X'.repeat(32_100)),false);
 assert.equal(pictures.save(0,newLook,'data:image/png;base64,/9j/AAAA'),false);
 storage.fail();
 assert.throws(()=>pictures.save(0,newLook,b),/quota/);
 assert.deepEqual(looks.read().slots,[newLook,lookB]);
 assert.equal(pictures.read(0),null);
 assert.equal(pictures.read(1).jpeg,'/9j/AAAB');
});
