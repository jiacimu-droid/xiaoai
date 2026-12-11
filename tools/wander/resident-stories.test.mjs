import test from 'node:test';
import {mountResidents} from './residents-ui.mjs';
import {REHEARSAL_KEY,DEBRIEF_KEY} from './street-rehearsal.mjs';
import assert from 'node:assert/strict';
import {neighbors,readNeighbors,changeNeighbors,residentConversation,nightMapNext,nightMapNotes,heardResidentOpening,NEIGHBOR_KEY,WRAP_UP_KEY,readWrapUp,advanceWrapUp,wrapUpNext,wrapUpMemo} from './resident-stories.mjs';

const roundtrip=record=>readNeighbors(JSON.stringify(record));

test('each resident has a distinct introduction and something to talk about before the first chapter ends',()=>{
 const empty=readNeighbors(null);
 const ids=['xiaohua','xiaoyan','ximen','yeyan'];
 assert.equal(new Set(ids.map(id=>residentConversation(empty,id,false).intro)).size,4);
 let met=empty;
 for(const id of ids){
  const first=residentConversation(met,id,false);
  assert.deepEqual(first.choices.map(c=>c.id),['everyday','line-0','line-1','line-2']);
  met=roundtrip(changeNeighbors(met,id,'hello',false));
  const repeat=residentConversation(met,id,false);
  assert(repeat.known);
  assert.notEqual(repeat.intro,first.intro);
 }
 assert.equal(met.met,15);
 assert.equal(met.started,false);
});

test('the night map supports different visit orders, resumes and records exactly one chosen ending',()=>{
 let record=readNeighbors(null);
 const act=(person,id)=>roundtrip(changeNeighbors(record,person,id,true));
 assert.equal(nightMapNext(record),'xiaohua');
 assert.equal(changeNeighbors(record,'xihua','start',true),null);
 assert.equal(changeNeighbors(record,'xiaohua','start',false),null);
 assert.equal(changeNeighbors(record,'yeyan','clue',true),null);
 record=act('xiaohua','start');
 assert.equal(nightMapNext(record),'xiaoyan');
 record=act('yeyan','clue');
 assert.equal(nightMapNotes(record).length,1);
 assert.deepEqual(act('yeyan','clue'),record);
 assert.equal(changeNeighbors(record,'xiaohua','lit',true),null);
 record=act('xiaoyan','clue');
 assert.equal(nightMapNext(record),'ximen');
 record=act('ximen','clue');
 assert.equal(nightMapNext(record),'xiaohua');
 assert.equal(nightMapNotes(record).length,3);
 for(const ending of ['lit','wait']){
  const completed=act('xiaohua',ending);
  assert.equal(completed.ending,ending);
  assert.equal(nightMapNext(completed),null);
  assert.equal(nightMapNotes(completed).length,3);
  assert.equal(changeNeighbors(completed,'xiaohua','wait',true),null);
  assert.match(residentConversation(completed,'yeyan',true).intro,/小花/);
 }
});

test('malformed saves cannot skip an introduction or create a finished map',()=>{
 for(const bad of ['{',JSON.stringify({version:1,met:15,found:7,started:true,ending:'unknown'}),
  JSON.stringify({version:1,met:1,found:7,started:true,ending:'lit'}),
  JSON.stringify({version:1,met:14,found:7,started:true,ending:'wait'}),
  JSON.stringify({version:1,met:15,found:3,started:true,ending:'wait'})]){
  assert.equal(nightMapNext(readNeighbors(bad)),'xiaohua');
  assert.equal(nightMapNotes(readNeighbors(bad)).length,0);
 }
});

test('free chat can be unlocked only by hearing five distinct local opening lines for that resident',()=>{
 let state=readNeighbors(null);
 assert.equal(heardResidentOpening(state,'xiaohua').length,0);
 for(const action of ['hello','everyday','everyday','line-2','line-0','line-1']){
  state=roundtrip(changeNeighbors(state,'xiaohua',action,false));
 }
 assert.equal(heardResidentOpening(state,'xiaohua').length,5);
 assert.equal(heardResidentOpening(state,'ximen').length,0);
 assert.equal(state.started,false);
});

test('jobs and the two street voices changed without changing the story cast IDs',()=>{
 assert.match(neighbors.ximen.persona,/成年男性.+雾汀百货衣饰柜台/);
 assert.match(neighbors.xiaohua.persona,/自己接舞台服和旧衣改造/);
 assert.match(neighbors.yeyan.persona,/接短场演出.+地铁西口/);
 assert.match(neighbors.xiaoyan.role,/店员/);
 assert(!neighbors.xiaohua.offer.reply.includes('要回百货上班'));
});

test('epilogue has two distinct routes, neither can skip the in-person confirmation or replace the other',()=>{
 for(const [branch,id,other,term] of [['credit','xiaoyan','yeyan','服装调整'],['return','yeyan','xiaoyan','肩章']]){
  let state=readWrapUp(null);
  assert.equal(advanceWrapUp(state,'xiaohua','wrap-'+branch,false),null);
  state=readWrapUp(JSON.stringify(advanceWrapUp(state,'xiaohua','wrap-'+branch,true)));
  assert.equal(wrapUpNext(state,true),id);
  assert.equal(advanceWrapUp(state,other,'wrap-confirm',true),null);
  assert.equal(advanceWrapUp(state,'xiaohua','wrap-finish',true),null);
  assert.equal(advanceWrapUp(state,'xiaohua','wrap-'+(branch==='credit'?'return':'credit'),true),null);
  state=readWrapUp(JSON.stringify(advanceWrapUp(state,id,'wrap-confirm',true)));
  assert.equal(wrapUpNext(state,true),'xiaohua');
  assert.equal(wrapUpMemo(state),null);
  state=readWrapUp(JSON.stringify(advanceWrapUp(state,'xiaohua','wrap-finish',true)));
  assert.match(wrapUpMemo(state),new RegExp(term));
  assert.equal(wrapUpNext(state,true),null);
  assert.equal(advanceWrapUp(state,'xiaohua','wrap-finish',true),null);
 }
 for(const bad of ['','{}','{"version":1,"branch":"__proto__","stage":3}',
  '{"version":1,"branch":"credit","stage":4}']){
  assert.equal(wrapUpMemo(readWrapUp(bad)),null);
 }
});

function residentUIFixture(blob){
 class Node{
  constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.handlers={};this.classList={add(){},toggle(){}};this.scrollTop=0;this.style={};}
  setAttribute(){}
  removeAttribute(){}
  addEventListener(kind,cb){(this.handlers[kind]??=[]).push(cb);}
  append(n){n.parentElement=this;this.children.push(n);}
  prepend(n){n.parentElement=this;this.children.unshift(n);}
  replaceChildren(){this.children=[];}
  show(){this.open=true;}
  close(){this.open=false;for(const cb of this.handlers.close??[])cb();}
  focus(){}
  all(){return [this,...this.children.flatMap(n=>n.all())];}
  querySelector(q){return this.all().find(n=>q==='[data-wrap-next]'&&n.dataset.wrapNext);}
 }
 let fail=false;
 const storage={getItem:k=>blob.get(k)??null,setItem(k,v){if(fail&&k===WRAP_UP_KEY)throw Error('full');blob.set(k,v);}};
 const plan=['xiaohua','xiaoyan','ximen','yeyan'].map(id=>({id,name:id,area:'街道',meet:{id:id+'-meet'}}));
 let here='xiaohua',focus,walks=[],rehearsalStarts=0,bookOpens=0,hasRehearsal=true;
 const mount=()=>{
  const body=new Node('body'),deck=new Node('div'),chrome=new Node('div');
  body.append(deck);body.append(chrome);
  const chapter=new Node('div'),memo=new Node('div'),routes=new Node('div');
  body.append(chapter);body.append(memo);body.append(routes);
  const doc={body,head:new Node('head'),addEventListener(){},hidden:false,getElementById:()=>chrome,createElement:t=>new Node(t),dispatchEvent(){},
   querySelector(s){return ({'.routeButtons':deck,'.chapterControls':chapter,'#bookStory':memo,'#routes':routes,
    'dialog[open]':body.all().find(n=>n.tag==='dialog'&&n.open)})[s];}};
  const runtime={snapshot:()=>({player:{x:1}}),focusResident:id=>{focus=id;},focusedResident:()=>focus,
   nearbyResident:(_player,id)=>!id||id===here?plan.find(p=>p.id===here):null,
   residentLocations:()=>[],followingResident:()=>null};
  const ui=mountResidents(doc,{plan,runtime,walk:id=>(walks.push(id),true),notice(){},
   openBook(){bookOpens++;},pauseMovement(){},closeRoutes(){},storage,
   rehearsal:{available:()=>hasRehearsal,start(){rehearsalStarts++;return true;}}});
  const refresh=()=>ui.refresh({view:{player:{x:1}},status:{residents:[]},chapter:4,visible:true});
  refresh();
  return {ui,doc,refresh,act:key=>ui.dialog.all().find(n=>n.dataset.residentAction===key),
   byId:id=>body.all().find(n=>n.id===id)};
 };
 return {mount,walks,person(id){here=id;},failWrite(on){fail=on;},
  counts:()=>[rehearsalStarts,bookOpens],rehearsalAvailable(value){hasRehearsal=value;}};
}

test('film objectives stay on top and only a currently open nearby conversation can start travel',()=>{
 const blob=new Map(),fixture=residentUIFixture(blob);
 const actions=v=>v.ui.dialog.all().find(n=>n.tag==='div'&&n.children.some(c=>c.dataset.residentAction));
 let v=fixture.mount();
 assert(v.ui.greet('xiaohua'));
 assert.equal(actions(v).children[0].dataset.residentAction,'start');
 assert(v.act('everyday'),'ordinary topics still exist');
 actions(v).scrollTop=95;
 v.act('start').onclick();
 const next=actions(v).children[0];
 assert.equal(next.dataset.residentNext,'xiaoyan');
 assert.equal(actions(v).scrollTop,0);
 v.doc.hidden=true;next.onclick();
 assert.deepEqual(fixture.walks,[]);
 v.doc.hidden=false;next.onclick();
 assert.deepEqual(fixture.walks,['xiaoyan-meet']);
 next.onclick();
 assert.deepEqual(fixture.walks,['xiaoyan-meet'],'a detached action cannot restart travel');
 fixture.person('xiaoyan');v=fixture.mount();assert(v.ui.greet('xiaoyan'));
 assert.equal(actions(v).children[0].dataset.residentAction,'clue');
 v.act('clue').onclick();
 assert.equal(actions(v).children[0].dataset.residentNext,'ximen');
 assert(v.act('clue'),'a completed clue remains readable');
 assert.equal(readNeighbors(blob.get(NEIGHBOR_KEY)).found,1);
});

test('resident UI leads to the next physical encounter and safely resumes after reload or failed storage',()=>{
 const blob=new Map([[NEIGHBOR_KEY,JSON.stringify({version:1,met:15,found:7,started:true,ending:'lit',heard:[31,31,31,31]})],
  [REHEARSAL_KEY,'{"version":1,"mask":1,"last":"lit"}']]);
 const {mount,walks,person,failWrite,counts,rehearsalAvailable}=residentUIFixture(blob);
 // Saving the film agreement does not play the rehearsal or file
 // the result. Its task and the nearby tailor can lead to real A/B marks.
 const savedMarks=blob.get(REHEARSAL_KEY);
 blob.delete(REHEARSAL_KEY);
 let v=mount();
 assert(v.ui.greet('xiaohua'));
 const cta=v.act('rehearsal-start');
 assert.equal(cta.parentElement.children[0],cta);
 assert.equal(v.act('rehearsal-debrief'),undefined);
 assert.deepEqual(counts(),[0,0]);
 v.doc.hidden=true;cta.onclick();
 v.doc.hidden=false;person('yeyan');cta.onclick();
 assert.deepEqual(counts(),[0,0]);
 person('xiaohua');cta.onclick();
 assert.deepEqual(counts(),[1,0]);
 cta.onclick();
 assert.deepEqual(counts(),[1,0]);
 assert.equal(blob.has(DEBRIEF_KEY),false);
 v.byId('nightMapRoute').onclick();
 assert.deepEqual(counts(),[2,0]);
 rehearsalAvailable(false);v=mount();v.byId('nightMapRoute').onclick();
 assert.deepEqual(counts(),[2,1]);
 assert(v.ui.greet('xiaohua'));assert.equal(v.act('rehearsal-start'),undefined);
 rehearsalAvailable(true);blob.set(REHEARSAL_KEY,savedMarks);v=mount();
 assert(v.ui.greet('xiaohua'));
 assert.equal(v.act('rehearsal-start'),undefined);
 assert.equal(v.act('rehearsal-debrief').parentElement.children[0],v.act('rehearsal-debrief'));
 assert(!v.act('wrap-return'),'rehearsal alone does not unlock the epilogue');
 v.act('rehearsal-debrief').onclick();
 assert.equal(blob.get(DEBRIEF_KEY),'lit');
 assert(v.act('wrap-return'));
 failWrite(true);v.act('wrap-return').onclick();assert.equal(blob.has(WRAP_UP_KEY),false);
 failWrite(false);v.act('wrap-return').onclick();
 assert.equal(readWrapUp(blob.get(WRAP_UP_KEY)).stage,1);
 v.ui.dialog.querySelector('[data-wrap-next]').onclick();
 assert.deepEqual(walks,['yeyan-meet']);
 assert(!v.ui.greet('yeyan'),'cannot reply from the other side of the map');
 person('yeyan');v=mount();assert(v.ui.greet('yeyan'));
 const meet=v.act('wrap-confirm');
 v.doc.hidden=true;meet.onclick();
 assert.equal(readWrapUp(blob.get(WRAP_UP_KEY)).stage,1);
 v.doc.hidden=false;meet.onclick();
 assert.equal(readWrapUp(blob.get(WRAP_UP_KEY)).stage,2);
 assert(!v.byId('residentWrapUpMemo').textContent);
 v.ui.dialog.close();person('xiaohua');v=mount();assert(v.ui.greet('xiaohua'));
 v.act('wrap-finish').onclick();
 assert.match(v.byId('residentWrapUpMemo').textContent,/叶言自己归还/);
 assert.equal(readWrapUp(blob.get(WRAP_UP_KEY)).stage,3);
 v=mount();assert.match(v.byId('residentWrapUpMemo').textContent,/不加拍/);
 assert.equal(readNeighbors(blob.get(NEIGHBOR_KEY)).ending,'lit');
});

test('the scout shot note is optional, witnessed at the lookout and durably saved only once',async()=>{
 const {SCOUT_NOTE_KEY,readScoutNote,saveScoutNote}=await import('./resident-stories.mjs');
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 const here={id:'xiaohua',atLookout:true,moving:false};
 for(const p of [null,{...here,id:'yeyan'},{...here,atLookout:false},{...here,moving:true}])
  assert.equal(saveScoutNote(storage,p,'seam'),null);
 assert.equal(saveScoutNote(storage,here,'__proto__'),null);
 assert.throws(()=>saveScoutNote({...storage,setItem(){throw Error('quota');}},here,'seam'),/quota/);
 assert.equal(readScoutNote(storage.getItem(SCOUT_NOTE_KEY)),null);
 assert.match(saveScoutNote(storage,here,'walk').note,/衣摆/);
 assert.equal(storage.getItem(SCOUT_NOTE_KEY),'walk');assert.equal(saveScoutNote(storage,here,'seam'),null);
 assert.match(readScoutNote(storage.getItem(SCOUT_NOTE_KEY)).note,/不拍路人的脸/);
});

import {readScoutFrame,saveScoutFrame,scoutComposition,SCOUT_FRAME_KEY} from './scout-frame.mjs';
test('scout photos need the real loaded tailor, lookout and stopped adjacent player; lens is below her face',()=>{
 const resident={id:'xiaohua',url:'models/resident-xiaohua.glb',p:{x:7,y:.055,z:0},atLookout:true,moving:false};
 const player={x:7,y:.05,z:1.35,target:null,moving:false};
 const a=scoutComposition(resident,player,'seam'),b=scoutComposition(resident,player,'walk');
 assert(a?.stillLife&&b?.stillLife&&a.aim.y>b.aim.y);
 for(const c of [a,b]){
  assert(c.eye.y+Math.hypot(c.aim.z-c.eye.z,c.aim.x-c.eye.x)*Math.tan(Math.PI/10)<1.36);
  assert(c.eye.z<1.35);
 }
 assert.equal(scoutComposition(resident,{...player,z:-1.35},'seam'),null);
 assert.equal(scoutComposition(resident,{...player,target:'s9'},'seam'),null);
 assert.equal(scoutComposition({...resident,atLookout:false},player,'seam'),null);
 assert.equal(scoutComposition({...resident,id:'ximen'},player,'seam'),null);
 assert.equal(scoutComposition(resident,player,'random'),null);
});
test('old written scout note remains intact and never invents a photo; capture writes once only for the selected note',()=>{
 const key='wander-tailor-scout-v1',data=new Map([[key,'walk']]);
 const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 assert.equal(readScoutFrame(storage),null);
 const jpeg='data:image/jpeg;base64,/9j/AAAA';
 assert.equal(saveScoutFrame(storage,'seam',jpeg),null);
 assert.equal(saveScoutFrame(storage,'walk','bad'),null);
 const shot=saveScoutFrame(storage,'walk',jpeg);
 assert.equal(shot?.kind,'tailor-scout-photo');assert(shot.available());
 const raw=data.get(SCOUT_FRAME_KEY);
 assert.equal(saveScoutFrame(storage,'walk','data:image/jpeg;base64,/9j/BBBB'),null);
 assert.equal(data.get(SCOUT_FRAME_KEY),raw);
 assert.equal(data.get(key),'walk');
 data.set(key,'seam');assert.equal(shot.available(),false);assert.equal(readScoutFrame(storage),null);
});

test('resident caption reveals its reader only when long and resets it on a different reply',()=>{
 const {ui,act,byId}=residentUIFixture(new Map()).mount();
 const line=byId('residentTalkLine'),fold=ui.dialog.all().find(n=>n.className==='talkFold');
 assert(fold.hidden);
 Object.assign(line,{clientHeight:75,scrollHeight:75});
 assert(ui.greet('xiaohua'));assert(fold.hidden);
 Object.assign(line,{clientHeight:75,scrollHeight:150});
 act('start').onclick();assert.equal(fold.hidden,false);
 fold.onclick();assert(Object.hasOwn(ui.dialog.dataset,'expanded'));assert.equal(fold.textContent,'收起对白');
 fold.onclick();assert(!Object.hasOwn(ui.dialog.dataset,'expanded'));assert.equal(fold.textContent,'展开对白');
 fold.onclick();ui.dialog.close();
 Object.assign(line,{clientHeight:44,scrollHeight:44});
 assert(ui.greet('xiaohua'));assert(fold.hidden);assert(!Object.hasOwn(ui.dialog.dataset,'expanded'));
});

test('the umbrella message follows actual returns and three distinct in-person steps',async()=>{
 const {createUmbrellaStory,UMBRELLA_STORY_KEY}=await import('./umbrella-neighbors.mjs');
 const {LOST_KEY}=await import('./lost-room.mjs');
 const items=new Map(),storage={getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,v)};
 const game=createUmbrellaStory(storage);
 const say=(id,person,scope={})=>game.talk(id,{person,nearby:true,foreground:true,insideFoodShop:true,...scope});
 storage.setItem(LOST_KEY,'{"version":1,"returned":2}');
 assert.equal(game.choice('yeyan'),null);assert.equal(say('umbrella-ask','yeyan'),null);
 const returns='{"version":1,"returned":3}';storage.setItem(LOST_KEY,returns);
 assert.equal(say('umbrella-ask','yeyan',{nearby:false}),null);
 assert.equal(say('umbrella-deliver','xiaoyan'),null);
 assert.match(say('umbrella-ask','yeyan'),/岑灯借我的/);
 assert.equal(game.next(),'xiaoyan');assert.equal(game.memo(),null);
 assert.equal(say('umbrella-deliver','xiaoyan',{insideFoodShop:false}),null);
 assert.equal(say('umbrella-deliver','xiaoyan',{foreground:false}),null);
 assert.match(say('umbrella-deliver','xiaoyan'),/直接跟我说/);
 assert.equal(createUmbrellaStory(storage).next(),'yeyan');assert.equal(game.memo(),null);
 assert.match(say('umbrella-reply','yeyan'),/不在她快收摊的时候堵门/);
 assert.match(createUmbrellaStory(storage).memo(),/银杏伞/);
 assert.equal(say('umbrella-reply','yeyan'),null);
 assert.equal(storage.getItem(LOST_KEY),returns);
 storage.setItem(UMBRELLA_STORY_KEY,'{"version":2,"step":3}');
 assert.equal(game.memo(),null);assert.equal(say('umbrella-ask','yeyan'),null);
});
