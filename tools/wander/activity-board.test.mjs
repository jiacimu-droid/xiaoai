import assert from 'node:assert/strict';
import test from 'node:test';
import {activityChoices,boardActivities} from './activity-board.mjs';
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
test('the tofu outing guides a fresh post-story save to East Square before the locked South route',()=>{
 const destinations={...available,tofuRoute:true};
 const item=(earned,override=destinations)=>lookup(activityChoices({chapter:4,available:override,earned}),'tofuRoute');
 assert.equal(item({}).go,'eastRoute');
 assert.equal(item({south:true}).go,'eastRoute');
 assert.match(item({}).status,/东广场.*南街/);
 assert.equal(item({east:true}).go,'southRoute');
 assert.equal(item({east:true,south:true}).go,'tofuRoute');
 assert.equal(item({},{...destinations,eastRoute:false}).go,null);
 assert.equal(item({},{...destinations,tofuRoute:false}),undefined);
});

test('the orbit uses actual game activities and preserves their prerequisite routes',()=>{
 const first=boardActivities({main:true,jobs:true,mall:true,chapter:1,available});
 assert.deepEqual(first.map(item=>[item.group,item.go]),[['故事','main'],['打工','jobs'],['散步','mall']]);
 const unlocked=boardActivities({chapter:4,available,earned:{east:true,arcade:true}});
 assert.equal(lookup(unlocked,'arcadeRoute').group,'小活动');
 assert.equal(lookup(unlocked,'arcadeRoute').visited,true);
 assert.equal(lookup(unlocked,'mailRoute').go,'photoRoute');
 assert.deepEqual(boardActivities({chapter:1}),[]);
});
