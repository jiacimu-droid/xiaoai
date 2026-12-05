const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path='../app/src/main/web-src/core/';
const read=n=>fs.readFileSync(require.resolve(path+n),'utf8');
const payment=read('25-payments.js'),sleep=read('56-sleep-plan.js'),calls=read('21-calls.js');
function sandbox(){
 const c=vm.createContext({});
 vm.runInContext(payment.slice(payment.indexOf('function replyPartsOf('),payment.indexOf('/* 依句末標點切句')),c);
 return c;
}
test('legacy limits migrate, independent role min and max are respected',()=>{
 const c=sandbox();
 assert.equal(vm.runInContext('replyRangeOf({replyParts:3}).max',c),3);
 assert.equal(vm.runInContext('replyRangeOf({replyParts:8}).max',c),0);
 assert.equal(vm.runInContext('applyReplyRange([{type:"text",content:"我到家了，你吃饭了吗，等会来找你"}],{replyRange:{min:3,max:4}}).length',c),3);
 assert.equal(vm.runInContext('applyReplyRange([{type:"text",content:"甲\\n乙\\n丙\\n丁"}],{replyRange:{min:1,max:2}}).length',c),2);
 assert.equal(vm.runInContext('applyReplyRange([{type:"text",content:"嗯"}],{replyRange:{min:3,max:4}})[0].content',c),'嗯');
 assert.equal(vm.runInContext('applyReplyRange([{type:"text",content:"甲"},{type:"card",content:{x:1}},{type:"text",content:"乙"}],{replyRange:{min:1,max:1}}).filter(p=>p.type==="card").length',c),1);
});
test('sleep state crosses midnight and is awake at noon',()=>{
 const c=vm.createContext({Date});
 vm.runInContext(sleep.slice(sleep.indexOf('const SLEEP_DEF_FROM'),sleep.indexOf('/* Sleep state is injected')),c);
 const role={sleepPlan:{on:true,from:'23:30',to:'07:00'}};
 assert.equal(c.charSleeping(role,new Date(2026,11,5,1,0)),true);
 assert.equal(c.charSleeping(role,new Date(2026,11,5,7,0)),false);
 assert.equal(c.charSleeping(role,new Date(2026,11,5,12,0)),false);
 assert.match(read('24-ai-response.js'),/if\(typeof sleepPromptOf==='function'\)p\+=sleepPromptOf\(c\)/);
});
test('hangup persists wall-clock seconds and renders zero or longer durations',()=>{
 assert.match(calls,/durationSeconds:duration/);
 assert.match(read('18-chat-window.js'),/fmtDur\(m.durationSeconds\)/);
 const c=vm.createContext({});
 vm.runInContext(calls.slice(calls.indexOf('function fmtDur('),calls.indexOf('/* v1222：一律')),c);
 assert.equal(c.fmtDur(0),'00:00');assert.equal(c.fmtDur(3661),'1:01:01');
});
