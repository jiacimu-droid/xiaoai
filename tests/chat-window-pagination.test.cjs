const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const installReplyRange=require('./fixtures/reply-range.cjs');
const chat=fs.readFileSync(require.resolve('../app/src/main/web-src/core/18-chat-window.js'),'utf8');
function setup(count){
 const payload='data:application/octet-stream;base64,'+'A'.repeat(100000);
 const msgs=Array.from({length:count},(_,i)=>({role:'u',type:'file',content:{name:'file-'+i,size:'100 KB',ext:'BIN',data:payload},time:'12:00'}));
 const M={innerHTML:'',scrollTop:0,scrollHeight:1000,clientHeight:300,insertAdjacentHTML(_,html){this.innerHTML+=html;}};
 const opened=[];
 let parses=0;
 const ctx={window:{},cur:{msgs},document:{getElementById:()=>M},userProfile:{name:'Me'},DB:{get:()=> 'normal'},
  parseReply:s=>{parses++;return [{type:'text',content:s}];},afClassOf:()=>'',esc:s=>String(s||''),cleanPunct:s=>s,
  getFileIcon:()=>'',cxScan:()=>{},downloadOrOpenFile:(...args)=>opened.push(args)};
 vm.createContext(ctx);
 installReplyRange(ctx); // Load the real message helpers used by the bundled chat renderer.
 vm.runInContext(chat.slice(chat.indexOf('let xaRenderedChat='),chat.indexOf('let __kbTimer=')),ctx);
 const render=()=>ctx.renderMsgs();
 const ids=()=>[...M.innerHTML.matchAll(/data-idx="(\d+)"/g)].map(m=>Number(m[1]));
 return {ctx,M,msgs,payload,opened,render,ids,parses:()=>parses};
}
test('file-heavy chats render only 80 rows and never inline the file payload',()=>{
 const x=setup(250);x.render();
 assert.deepEqual(x.ids(),Array.from({length:80},(_,i)=>i+170));
 assert.ok(!x.M.innerHTML.includes(x.payload));
 assert.ok(x.M.innerHTML.includes('xaOpenChatFile(170)'));
 x.ctx.xaOpenChatFile(170);
 assert.deepEqual(x.opened,[['file-170',x.payload]]);
 assert.equal(x.ctx.cur.msgs.length,250);
});
test('all history remains reachable without renumbering and latest restores the live tail',()=>{
 const x=setup(250);x.render();
 const pages=[x.ids()];
 for(let i=0;i<3;i++){x.ctx.xaChatHistoryPage('older');pages.push(x.ids());}
 assert.deepEqual(pages.flat().sort((a,b)=>a-b),Array.from({length:250},(_,i)=>i));
 assert.ok(pages.every(p=>p.length<=80));
 x.ctx.xaChatHistoryPage('newer');assert.equal(x.ids()[0],10);
 x.ctx.xaChatHistoryPage('latest');assert.equal(x.ids().at(-1),249);
});
test('new incoming messages do not pull a reader away from an older page; sending returns to latest',()=>{
 const x=setup(250);x.render();x.ctx.xaChatHistoryPage('older');
 const old=x.ids();
 x.msgs.push({role:'a',type:'text',content:'new reply'});x.ctx.cur._typing=true;x.render();
 assert.deepEqual(x.ids(),old);assert.ok(!x.M.innerHTML.includes('typing-bub'));
 const parsed=x.parses();x.render();assert.equal(x.parses(),parsed);
 x.msgs.push({role:'u',type:'text',content:'new message'});x.render();
 assert.equal(x.ids().at(-1),251);assert.ok(x.M.innerHTML.includes('typing-bub'));
});

test('historical assistant messages and translations hide sticker tokens without altering the stored transcript',()=>{
 const x=setup(0);
 const original='好啊[表情:Screenshot_20261125_170014.jpg]晚安';
 x.msgs.push({role:'a',type:'text',content:original,tr:'晚安[表情:missing.jpg]'});
 x.render();
 assert.ok(x.M.innerHTML.includes('好啊晚安'));
 assert.ok(!x.M.innerHTML.includes('Screenshot_20261125_170014.jpg'));
 assert.ok(!x.M.innerHTML.includes('missing.jpg'));
 assert.equal(x.msgs[0].content,original);
 assert.equal(x.msgs[0].tr,'晚安[表情:missing.jpg]');
});
