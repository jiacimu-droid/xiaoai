import test from 'node:test';
import assert from 'node:assert/strict';
import {createWanderMemory} from './street-memory.mjs';
const receipt='1bc0df29-1835-4ec2-a1cb-5fc16208459a';
const action={chapter:3,stage:2,role:'one',node:'s12',action:'gate',receipt};
const reached={type:'arrived',role:'companion',node:'s12'};
const finished={index:4,saved:true,view:{companion:{node:'s12',moving:false,target:null}},role:'one'};

test('the host receipt is offered only after real arrival and successful story save',()=>{
 const m=createWanderMemory('session');
 m.track(action);
 assert.equal(m.offer('one'),null);
 m.observe(reached);
 assert.equal(m.settle(finished),true);
 assert.deepEqual(m.offer('one'),{type:'remember',event:'first-lantern',role:'one',session:'session',receipt});
 assert.equal(m.offer('another'),null);
 m.clear();
 assert.equal(m.offer('one'),null);
});

test('manual substitution, wrong role, wrong node, chapter reload or failed save do not create a memory',()=>{
 for(const check of [
  m=>{m.track(action);m.observe(reached);m.cancelAction();},
  m=>{m.track(action);m.observe({...reached,role:'player'});},
  m=>{m.track(action);m.observe({...reached,node:'north_12'});},
  m=>{m.track({...action,chapter:2});m.observe(reached);},
  m=>{m.track({...action,receipt:undefined});m.observe(reached);},
  m=>{},
 ]){
  const m=createWanderMemory('session');check(m);
  assert.equal(m.settle(finished),false);assert.equal(m.offer('one'),null);
 }
 for(const incomplete of [{role:'another'},{index:3},{saved:false},{view:{companion:{node:'s12',moving:true,target:'n9'}}}]){
  const m=createWanderMemory('session');m.track(action);m.observe(reached);
  assert.equal(m.settle({...finished,...incomplete}),false);
  assert.equal(m.offer('one'),null);
 }
});
