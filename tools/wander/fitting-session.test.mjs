import test from 'node:test';
import assert from 'node:assert/strict';
import {createFittingSession} from './fitting-session.mjs';

function session(){
 let allowed=true,look='casual',coins=25,writes=0,fail=false;
 const f=createFittingSession({
  valid:()=>allowed,showSample:()=>{look='cream';return true;},
  restore:()=>{look='casual';return true;},
  checkout(){
   if(fail)throw Error('quota');
   if(coins<22)return null;
   coins-=22;writes++;look='casual';return {owned:true};
  },
 });
 return {f,state:()=>({look,coins,writes}),leave:()=>allowed=false,fail:()=>{fail=true;}};
}
test('try on, compare, and close do not spend or change the saved outfit',()=>{
 const {f,state}=session();
 assert(f.compare(true));assert.deepEqual(state(),{look:'cream',coins:25,writes:0});
 assert(f.compare(false));assert.equal(f.buy(),null);assert.equal(state().look,'casual');
 assert(f.compare(true));f.close();assert.deepEqual(state(),{look:'casual',coins:25,writes:0});
 assert.equal(f.compare(true),false);assert.equal(f.buy(),null);
});
test('checkout guards a stale counter and purchases only once',()=>{
 const stale=session();assert(stale.f.compare(true));stale.leave();
 assert.equal(stale.f.buy(),null);stale.f.close();
 assert.deepEqual(stale.state(),{look:'casual',coins:25,writes:0});
 const ok=session();assert(ok.f.compare(true));assert.deepEqual(ok.f.buy(),{owned:true});
 assert.equal(ok.f.buy(),null);ok.f.close();assert.deepEqual(ok.state(),{look:'casual',coins:3,writes:1});
});
test('failed checkout does not mutate balance or prevent returning to the original outfit',()=>{
 const {f,state,fail}=session();assert(f.compare(true));fail();
 assert.throws(()=>f.buy(),/quota/);assert.deepEqual(state(),{look:'cream',coins:25,writes:0});
 f.close();assert.deepEqual(state(),{look:'casual',coins:25,writes:0});
});

test('a temporary jewelry sample clears when leaving, and buy is an explicit action',()=>{
 let atCounter=true,worn=false,owned=false;
 const f=createFittingSession({
  valid:()=>atCounter,showSample(){worn=true;return true;},
  restore(){worn=false;return true;},
  checkout(){owned=true;worn=false;return {owned};}
 });
 assert(f.compare(true));assert(worn);assert(!owned);
 assert(f.compare(false));assert(!worn);assert.equal(f.buy(),null);
 assert(f.compare(true));atCounter=false;
 assert.equal(f.buy(),null);f.close();
 assert(!owned&&!worn);
});
