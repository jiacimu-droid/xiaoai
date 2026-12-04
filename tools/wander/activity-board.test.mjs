import assert from 'node:assert/strict';
import test from 'node:test';
import {activityChoices} from './activity-board.mjs';
const routes=['photoRoute','teaRoute','metroRoute','eastRoute','arcadeRoute','southRoute','stopRoute','mailRoute'];
const available=Object.fromEntries(routes.map(r=>[r,true]));
const lookup=(choices,route)=>choices.find(c=>c.route===route);
test('early chapter reveals no launch shortcut past story',()=>{
 assert.deepEqual(activityChoices({chapter:2,available}),[]);
 assert.deepEqual(activityChoices({chapter:undefined,available}),[]);
});
test('old worlds only list usable destinations',()=>{
 const list=activityChoices({chapter:4,available:{photoRoute:true,teaRoute:false,arcadeRoute:1}});
 assert.deepEqual(list.map(c=>c.route),['photoRoute']);
});
test('links locked outings to their real prerequisites instead of entering them',()=>{
 const list=activityChoices({chapter:4,available});
 assert.equal(lookup(list,'arcadeRoute').go,'eastRoute');
 assert.equal(lookup(list,'southRoute').go,'eastRoute');
 assert.equal(lookup(list,'stopRoute').go,'photoRoute');
 assert.equal(lookup(list,'mailRoute').go,'photoRoute');
 assert.equal(lookup(activityChoices({chapter:4,available:{stopRoute:true}}),'stopRoute').go,null);
});
test('records unlock routes independently and replay never awards a receipt',()=>{
 const before=activityChoices({chapter:4,available,earned:{east:true,arcade:true}});
 assert.equal(lookup(before,'arcadeRoute').go,'arcadeRoute');
 assert.equal(lookup(before,'arcadeRoute').status,'已留票 · 可以再玩');
 assert.equal(lookup(before,'stopRoute').go,'photoRoute');
 const after=activityChoices({chapter:4,available,earned:{photo:true,mail:true}});
 assert.equal(lookup(after,'stopRoute').go,'stopRoute');
 assert.equal(lookup(after,'mailRoute').status,'已有记录');
});
