const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('app/src/main/assets/js/workbench.js','utf8');
function generator(responses){
 const calls=[];
 const context={Blob,MAX_BYTES:256*1024,unpack:s=>s.trim(),validCode:s=>new Blob([s]).size<=256*1024,
  sendChatRaw:async(cfg,messages,opts)=>{calls.push({messages:JSON.parse(JSON.stringify(messages)),maxTokens:opts.maxTokens});const [s,reason]=responses.shift();opts.onResponse({finishReason:reason});return s;}};
 vm.createContext(context);vm.runInContext(source.slice(source.indexOf('async function makeHtml('),source.indexOf('async function generateWithDeadline('))+';this.makeHtml=makeHtml;',context);
 return {calls,makeHtml:context.makeHtml};
}
test('truncated workbench response continues without regenerating prefix',async()=>{
 const {calls,makeHtml}=generator([['<!doctype html><html><title>app</title><body>','length'],['hello</body></html>','stop']]);
 assert.equal(await makeHtml({},'app','',new AbortController().signal),'<!doctype html><html><title>app</title><body>hello</body></html>');
 assert.equal(calls.length,2);assert.equal(calls[0].maxTokens,12288);assert.equal(calls[1].messages[2].role,'assistant');
});
test('incomplete response is never accepted as an application',async()=>{
 const {makeHtml,calls}=generator([['<html><body>','stop']]);
 await assert.rejects(makeHtml({},'app','',new AbortController().signal),/完整 HTML/);assert.equal(calls.length,1);
});
test('cancelled request does not call provider',async()=>{
 const {makeHtml,calls}=generator([]);const ctrl=new AbortController();ctrl.abort();
 await assert.rejects(makeHtml({},'app','',ctrl.signal),/停止/);assert.equal(calls.length,0);
});

function roleTools(){
 const role={id:'r',name:'小机',msgs:[]};
 const generated=[],notified=[];
 const window={XaWorkbench:{createForChat:async prompt=>{generated.push(prompt);return {id:'app',name:'工具'};}},XaFloating:{refresh(){},showChatReply(c,text){notified.push(text);}}};
 const sandbox={window,document:{readyState:'loading',addEventListener(){},hidden:false},chars:[role],xaNow:()=>'',save(){},chatVisible:()=>false,renderChars(){},renderContacts(){}};
 vm.runInNewContext(source.slice(source.indexOf('/* Role tool dispatch.')),sandbox);
 return {role,tools:window.XaChatTools,generated,notified};
}
test('explicit natural-language requests launch workbench without clicking a menu',async()=>{
 const {role,tools,generated}=roleTools();
 assert.equal(tools.handleUser(role,'你给我做一个专注计时器'),true);
 await new Promise(setImmediate);
 assert.deepEqual(generated,['你给我做一个专注计时器']);
 assert.equal(role.msgs[0].type,'workbench');
 assert.equal(tools.handleUser(role,'帮我打开QQ'),false);
 assert.equal(tools.handleUser(role,'我想自己做一个工具'),false);
});
test('role can autonomously invoke the generator and private chat receives the app card',async()=>{
 const {role,tools,generated}=roleTools();
 assert.equal(tools.consume(role,'[XA_BENCH:学习打卡工具]',{silent:true}),'');
 await new Promise(setImmediate);
 assert.equal(role.msgs[0].content.name,'工具');
 assert.equal(tools.consume(role,'我还做了个东西 [XA_BENCH:计算器]',{silent:true}),'我还做了个东西');
 await new Promise(setImmediate);
 assert.deepEqual(generated,['学习打卡工具','计算器']);
});
test('chat review uses chronological rows and preserves uncertain senders',()=>{
 const {tools}=roleTools();
 const row=(speaker,text)=>({speaker,text});
 const result=tools.mergeReviewPages([
  [row('owner','第二句'),row('other','第三句'),row('unexpected','新消息')],
  [row('other','第一句'),row('owner','第二句'),row('other','第三句')]
 ]);
 assert.deepEqual(JSON.parse(JSON.stringify(result)),[row('other','第一句'),row('owner','第二句'),row('other','第三句'),row('unknown','新消息')]);
 assert.equal(tools.stripReviewPrefix('（查看了指定会话的 3 页可读记录）\n这句话'), '这句话');
});
test('phone review sends labeled chronological messages to model and only final speech to float',async()=>{
 const role={id:'r',name:'小机',msgs:[],phoneCheck:{enabled:true,app:'QQ',recipient:'好友'}};
 const calls=[],captions=[];
 const rows=[{speaker:'owner',text:'我说的'},{speaker:'other',text:'朋友说的'}];
 const window={PhoneNative:{},xaPerceptionRpc:async()=>({ok:true}),xaNativeCancel:async()=>{},
  __xaAct:async(action)=>action==='open_app'?{ok:true}:{ok:true,messages:rows},
  XaFloating:{refresh(){},showChatReply(c,text){captions.push(text);}}};
 const sandbox={window,document:{readyState:'loading',addEventListener(){},hidden:false},chars:[role],
  XA_LIVE:{},xaTaskOn:()=>true,xaNow:()=>'',save(){},chatVisible:()=>false,renderChars(){},renderContacts(){},
  activeApi:()=>({}),AbortController,setTimeout,clearTimeout,
  sendChatRaw:async(_,msgs)=>{calls.push(JSON.parse(msgs[1].content));return '（查看了指定会话的 1 页可读记录）\n你们聊得挺有意思。';}};
 vm.runInNewContext(source.slice(source.indexOf('/* Role tool dispatch.')),sandbox);
 assert.equal(window.XaChatTools.run(role,{type:'check',manual:true}),true);
 await new Promise(setImmediate);
 assert.deepEqual(calls[0].messages,rows);
 assert.equal(role.msgs[0].content,'你们聊得挺有意思。');
 assert.deepEqual(captions,['你们聊得挺有意思。']);
});

test('role can use the portrait description from chat to deliver a single drawing',async()=>{
 const {role,tools,generated}=roleTools();
 for(const text of ['你发给我吧。','你给我发一个你调用工具画的自相画啊']){
  assert.equal(tools.handleUser(role,text),false);
 }
 assert.match(tools.prompt(role),/自画像.*SVG/);
 assert.equal(tools.consume(role,'[XA_BENCH:用 SVG 画一幅黑发蓝眼的自画像]',{silent:true}),'');
 await new Promise(setImmediate);
 assert.deepEqual(generated,['用 SVG 画一幅黑发蓝眼的自画像']);
 assert.deepEqual(role.msgs.map(m=>m.type),['workbench']);
});
