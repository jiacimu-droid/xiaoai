import test from 'node:test';
import assert from 'node:assert/strict';
import {neighbors,readNeighbors,changeNeighbors,residentConversation,nightMapNext,nightMapNotes,heardResidentOpening} from './resident-stories.mjs';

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
