const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const floating=fs.readFileSync(require.resolve('../app/src/main/assets/floating-window.js'),'utf8');
const chat=fs.readFileSync(require.resolve('../app/src/main/web-src/core/18-chat-window.js'),'utf8');
const auto=fs.readFileSync(require.resolve('../app/src/main/web-src/core/20-send-message.js'),'utf8');
const perception=fs.readFileSync(require.resolve('../app/src/main/assets/companion-perception.js'),'utf8');
function panel(msgs){
 const states=[];
 const ctx={mode:'panel',lastState:'',conversation:()=>({character:{id:'a',msgs},key:'chat:a',call:false}),thumbnail:()=>'',emit:(_,s)=>states.push(s)};
 vm.runInNewContext(floating.slice(floating.indexOf('function updatePanel()'),floating.indexOf('function refresh()'))+'\nupdatePanel();',ctx);
 return states[0];
}
test('floating panel displays all bubbles in the latest reply, not earlier batches',()=>{
 const msgs=[{role:'a',replyBatch:'old',time:'12:00',content:'旧消息'},
 {role:'a',replyBatch:'new',time:'12:00',content:'第一句'},
 {role:'a',replyBatch:'new',time:'12:00',content:'第二句'},
 {role:'a',replyBatch:'new',time:'12:00',content:'第三句'}];
 assert.equal(panel(msgs).text,'第一句\n\n第二句\n\n第三句');
});
test('legacy bubbles still group by time and stop at the user message',()=>{
 assert.equal(panel([{role:'a',time:'12:00',content:'旧消息'},{role:'u',time:'12:00',content:'你好'},
 {role:'a',time:'12:00',content:'第一句'},{role:'a',time:'12:00',content:'第二句'}]).text,'第一句\n\n第二句');
 assert.equal(panel([]).text,'还没有回复');
});
test('returning to a stale open conversation renders persisted messages once and clears unread',()=>{
 const cur={msgs:[{role:'a',content:'回复'}],unread:1,_typing:false};
 let renders=0,saves=0;
 const document={hidden:true,getElementById:()=>({classList:{contains:()=>true}})};
 const ctx={window:{},cur,document,save:()=>saves++,renderChars:()=>{},renderContacts:()=>{},
 renderMsgs:()=>{renders++;vm.runInContext('xaRenderedChat={c:cur,count:cur.msgs.length,last:cur.msgs[cur.msgs.length-1],typing:!!cur._typing}',context);}};
 const context=vm.createContext(ctx);
 vm.runInContext(chat.slice(chat.indexOf('let xaRenderedChat='),chat.indexOf('function renderMsgs()')),context);
 ctx.window.xaRefreshChatOnResume();assert.equal(renders,0);
 document.hidden=false;ctx.window.xaRefreshChatOnResume();ctx.window.xaRefreshChatOnResume();
 assert.equal(renders,1);assert.equal(cur.unread,0);assert.equal(saves,1);
});
test('both reply paths preserve bubble batch IDs and teach optional proactive contact',()=>{
 assert.match(auto,/\.\.\.p,replyBatch/);
 assert.match(perception,/content,time,replyBatch/);
 assert.match(auto,/不必等用户先发消息/);
 assert.match(perception,/不必每次感知都发/);
});

test('floating panel strips the old review status without the workbench runtime',()=>{
 assert.equal(panel([{role:'a',type:'text',content:'（查看了指定会话的 3 页可读记录）\n真实评价'}]).text,'真实评价');
});
