const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('app/src/main/web-src/core/58-card-theatre.js','utf8');
const ctx=vm.createContext({document:{addEventListener(){}},console});
vm.runInContext(src,ctx);
const run=s=>vm.runInContext(s,ctx);
test('both prose and HTML retained, HTML not split at blank lines',()=>{
 ctx.msg='前文\n'+String.fromCharCode(96).repeat(3)+'html\n<div>内容\n\n第二段</div>\n'+String.fromCharCode(96).repeat(3)+'\n后文';
 assert.equal(run('stgParts(msg).length'),3);
 assert.equal(run('stgSplit({mode:"online"},msg).length'),1);
 assert.match(run('stgMessageHTML(msg)'),/前文.*data-stg-preview.*后文/s);
});
test('plain text escaped and state parsed',()=>{
 ctx.msg='a < b';
 assert.equal(run('stgMessageHTML(msg)'),'a &lt; b');
 ctx.msg=String.fromCharCode(96).repeat(3)+'theatre-state\n{"mood":"开心"}\n'+String.fromCharCode(96).repeat(3);
 assert.equal(run('stgStateOf(msg).mood'),'开心');
 assert.equal(run('stgStripState(msg)'),'');
 assert.equal(run('stgTemplate("{{mood}}",{mood:"<script>"})'),'&lt;script&gt;');
});
test('only the isolated frame height reporter can run',()=>{
 assert.match(src,/setAttribute\('sandbox','allow-scripts'\)/);
 assert.match(src,/default-src 'none'/);
 assert.match(src,/script-src 'nonce-/);
 assert.match(src,/frame\.contentWindow!==event\.source/);
 assert.match(src,/querySelectorAll\('script,iframe/);
 assert.doesNotMatch(src,/allow-same-origin|allow-forms|allow-top-navigation/);
});

test('legacy and new theatre are separate apps and data stores',()=>{
 const legacy=fs.readFileSync('app/src/main/web-src/core/04-theatre.js','utf8');
 const index=fs.readFileSync('app/src/main/assets/index.html','utf8');
 const desktop=fs.readFileSync('app/src/main/web-src/core/09-desktop.js','utf8');
 assert.match(legacy,/xjcTheaters/);assert.match(legacy,/xjcRecords/);
 assert.doesNotMatch(legacy,/stageCardsV1|stageSessionsV1/);
 assert.doesNotMatch(src,/xjcTheaters|xjcRecords|xjcMasks|userProfile|buildSys\(/);
 assert.match(src,/stageCardsV1/);assert.match(src,/stageSessionsV1/);assert.match(src,/stageMasksV1/);
 assert.match(index,/id="xiaojuchang"/);assert.match(index,/id="cardtheatre"/);
 assert.match(desktop,/xiaojuchang:\{name:'小劇場'/);assert.match(desktop,/cardtheatre:\{name:'爱爱猫'/);
});

test('component HTML accepts fenced snippets and displays missing state without blank slots',()=>{
 ctx.markup="```html\n<details><summary>状态</summary><p>{{mood}}</p><p>{{outfit}}</p></details>\n```";
 assert.match(run('stgComponentMarkup(markup,{mood:"平静"})'),/<summary>状态<\/summary><p>平静<\/p><p>待更新<\/p>/);
 assert.deepEqual(Array.from(run('stgComponentKeys(markup)')),['mood','outfit']);
 assert.match(run('stgComponentMarkup("<style>.a{color:white}</style>",{})'),/只有 CSS 样式/);
 assert.match(run('stgComponentMarkup(".a{color:white}",{})'),/只有 CSS 样式/);
});
test('enabled components keep their position and queued user-authored preview identity',()=>{
 ctx.card={components:[{html:'<details><summary>状态</summary>{{mood}}</details>',position:'bottom',enabled:true,height:240},{html:'<p>隐藏</p>',position:'bottom',enabled:false}]};
 run('stgPreviewQueue=[]');
 assert.match(run('stgComponents(card,"bottom","",{mood:"平静"})'),/data-stg-preview="0"/);
 assert.equal(run('stgPreviewQueue.length'),1);
 assert.equal(run('stgPreviewQueue[0].component'),true);
 assert.match(run('stgPreviewQueue[0].html'),/平静/);
 assert.equal(run('stgComponents(card,"top","",{})'),'');
});
test('component fields requested even without a separate instruction and current card wins',()=>{
 ctx.card={components:[{html:'<p>{{outfit}}</p>',name:'状态',enabled:true}]};
 assert.match(run('stgCardPrompt({card})'),/字段：outfit/);
 assert.match(src,/p\.component&&stgActiveTheme\.remoteTheme===true/);
 assert.match(src,/if\(e\.closest\('\.stg-fixed-components'\)\)mount\(e\)/);
});

test('abandoned theatre replies cannot lock or overwrite a new scene',async()=>{
 const local=vm.createContext({document:{addEventListener(){},getElementById(){return null;}},console,setTimeout,clearTimeout});
 vm.runInContext(src,local);
 const exec=s=>vm.runInContext(s,local);
 const pending=[];
 local.window={sendChat:()=>new Promise((resolve,reject)=>pending.push({resolve,reject}))};
 local.activeApi=()=>({});
 exec('stgSafeRender=()=>{};stgPersistSession=()=>{};stgCurT={id:"card",name:"card",card:{}};stgSess={id:"old",msgs:[]};stgAsk()');
 assert.equal(exec('stgIsBusy()'),true);
 exec('stgCancelRequest();stgSess={id:"new",msgs:[]};stgAsk()');
 assert.equal(pending.length,2);
 pending[0].resolve('old response');
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(exec('stgIsBusy()'),true);
 assert.equal(exec('stgSess.msgs.length'),0);
 pending[1].reject(new Error('network error'));
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(exec('stgIsBusy()'),false);
 assert.equal(exec('stgSess.msgs[0].err'),1);
 exec('stgAsk()');
 pending[2].resolve('new response');
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(exec('stgIsBusy()'),false);
 assert.equal(exec('stgSess.msgs.at(-1).text'),'new response');
});

test('legacy output instructions become a structured field request without asking the model to reprint HTML',()=>{
 ctx.markup='$每轮正文之后必须输出以下代码状态栏:\n<div class="status">{{mood}}</div>';
 assert.equal(run('stgComponentMarkup(markup,{mood:"平静"})'),'<div class="status">平静</div>');
 ctx.card={components:[{html:ctx.markup,name:'状态',enabled:true}]};
 assert.match(run('stgCardPrompt({card})'),/正文后必须附一个独立的 theatre-state.*字段：mood/s);
 assert.doesNotMatch(run('stgCardPrompt({card})'),/必须输出以下代码状态栏/);
 assert.equal(run('stgComponentMarkup("<p>正文</p>",{})'),'<p>正文</p>');
});
test('frames keep authored backgrounds and use content height without an outside expand button',()=>{
 assert.match(src,/body\{margin:0;[^}]+background:transparent/);
 assert.doesNotMatch(src,/stgComponentSurface|展开 \/ 收起/);
 assert.match(src,/ResizeObserver\(report\)\.observe\(body\)/);
 assert.match(src,/root\.style\.backgroundImage=wallpaper/);
 assert.match(src,/box\.style\.setProperty\('background-image','none','important'\)/);
});

test('region CSS can select a bubble itself or its descendants, without crossing the role boundary',()=>{
 const ai=run("stgScope('.mufy_ai_message_bubble::before','#sample',STG_ZONE.ai)");
 assert.equal(ai,
  '#sample .stg-m:not(.me) .stg-mb:is(.mufy_ai_message_bubble)::before,'+
  '#sample .stg-m:not(.me) .stg-mb :is(.mufy_ai_message_bubble)::before');
 const me=run("stgScope('body .caption','#sample',STG_ZONE.me)");
 assert.match(me,/#sample \.stg-m\.me \.stg-mb :is\(\.caption\)/);
 assert.equal(run("stgScope('body','#sample',STG_ZONE.ai)"),'#sample .stg-m:not(.me) .stg-mb');
});

test('bubble templates preserve plain messages and encode the text before HTML preview',()=>{
 assert.equal(run('stgBubbleMarkup("<b>{{message}}</b>",{message:"<img> & text"})'),'<b>&lt;img&gt; &amp; text</b>');
 assert.equal(run('stgBubbleMarkup("<b>{{name}}</b>",{name:"角色",message:"\u003cx>"})'),'<b>角色</b><div style="white-space:pre-wrap">&lt;x&gt;</div>');
});

test('world book keeps always-on entries and matches only the recent scene turns',()=>{
 ctx.entries=[
  {name:'地理',mode:'always',content:'海岸线'},
  {name:'灯塔',mode:'keyword',keywords:'灯塔、灯笼',content:'暗门'},
  {name:'旧话题',mode:'keyword',keywords:'乌云',content:'气象'},
 ];
 ctx.history=[{role:'me',text:'有乌云'},...Array.from({length:7},()=>({role:'ai',text:'天气晴朗'})),{role:'me',text:'看到灯笼'}];
 assert.deepEqual(Array.from(run('stgWorldEntries(entries,history).map(x=>x.name)')),['地理','灯塔']);
 assert.deepEqual(Array.from(run('stgWorldEntries(entries,[],"有灯塔").map(x=>x.name)')),['地理','灯塔']);
});

test('Unicode fields and AI prefixes use the same keys in prompts and rendering',()=>{
 ctx.html='<section><p>{{AI填写动作姿势}}</p><meter style="width: {{ai填充好感百分比}}%;"></meter><span>{{ 中 文 }}</span></section>';
 assert.deepEqual(Array.from(run('stgComponentKeys(html)')),['ai填充动作姿势','ai填充好感百分比','中 文']);
 const pending=run('stgComponentMarkup(html,{})');
 assert.match(pending,/<p>—<\/p>/);
 assert.match(pending,/width: 0%;/);
 assert.doesNotMatch(pending,/\{\{/);
 assert.match(run('stgComponentMarkup(html,{"动作姿势":"抬起右手 <动作>","AI填充好感百分比":"28%","中 文":"正常"})'),
  /抬起右手 &lt;动作&gt;.*width: 28%;.*正常/);
 ctx.card={components:[{name:'状态',html:ctx.html}],bubbles:{ai:'<span>{{用户称呼}}</span>{{message}}'}};
 assert.match(run('stgCardPrompt({card})'),/字段：ai填充动作姿势、ai填充好感百分比、中 文.*字段：用户称呼/s);
 assert.equal(run('stgBubbleMarkup("{{message}}",{message:"保留原文 {{示例}}"})'),'保留原文 {{示例}}');
});

test('AI-prefixed components can fill a literal opening without replacing the saved opener',async()=>{
 const mock=vm.createContext({document:{addEventListener(){},getElementById(){return null;}},console,setTimeout,clearTimeout});
 vm.runInContext(src,mock);
 mock.window={sendChat:async(api,messages)=>{
  assert.match(messages.at(-1).content,/只返回.*ai填充动作姿势/);
  return '```theatre-state\n{"AI填充动作姿势":"在窗边坐下"}\n```';
 }};
 mock.activeApi=()=>({});
 const exec=s=>vm.runInContext(s,mock);
 exec('stgSafeRender=()=>{};stgPersistSession=()=>{};stgCurT={id:"card",name:"卡",literalOpening:true,opening:"开场原文",card:{components:[{html:"<p>{{ai填充动作姿势}}</p>"}]}};stgSess={id:"one",msgs:[{role:"ai",text:"开场原文",literalOpening:true}]};stgAsk()');
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(exec('stgSess.msgs.length'),1);
 assert.equal(exec('stgSess.msgs[0].text'),'开场原文');
 assert.equal(exec('stgMessageState(stgSess.msgs[0])["ai填充动作姿势"]'),'在窗边坐下');
});

function messageFixture(){
 const data={stageCardsV1:[{id:'one',name:'一',opening:'开场',literalOpening:true,card:{}},
  {id:'other',name:'二',card:{}}],stageSessionsV1:{other:[{id:'other-scene',msgs:[{role:'me',text:'别的场'}]}]}};
 const writes=[],calls=[],notices=[],fields={stgEditMessageText:{value:'新文本'}};
 const local=vm.createContext({console,setTimeout,clearTimeout,document:{addEventListener(){},getElementById:id=>fields[id]??null},
  window:{addEventListener(){},sendChat:(cfg,messages)=>new Promise((resolve,reject)=>calls.push({messages,resolve,reject}))},
  toast:x=>notices.push(x),closeModal(){},modal(){},activeApi:()=>({}),
  DB:{get:(k,d)=>data[k]??d,set:(k,v)=>{writes.push({k,v});if(local.refuse)return false;data[k]=v;return true;}}});
 vm.runInContext(src,local);
 const exec=s=>vm.runInContext(s,local);
 exec(`stgSafeRender=()=>{};stgCurT=stgFind('one');stgSess={id:'s_old',tid:'one',startedAt:1,msgs:[
  {role:'ai',text:'开场',literalOpening:true},{role:'me',text:'旧文字',ts:1},
  {role:'ai',text:'旧回复',ts:2,templateState:{mood:'冷静'}}]};`);
 const select=index=>exec('stgMsgTarget={session:stgSess,index:'+index+',message:stgSess.msgs['+index+']}');
 return {local,data,writes,exec,select,fields,calls,notices};
}
test('edit and delete affect only the selected turn, preserve HTML component state and save the empty scene',async()=>{
 const t=messageFixture(),{exec,select,data,fields}=t;
 select(2);fields.stgEditMessageText.value='前文\n<!DOCTYPE html>\n<html><body>卡片</body></html>';
 await exec('stgApplyMessage("edit")');
 assert.match(exec('stgSess.msgs[2].text'),/卡片/);
 assert.equal(exec('stgSess.msgs[2].templateState.mood'),'冷静');
 assert.equal(exec('stgCurT.opening'),'开场');
 select(1);await exec('stgApplyMessage("delete")');
 assert.deepEqual(Array.from(exec('stgSess.msgs'),x=>x.role),['ai','ai']);
 select(1);await exec('stgApplyMessage("delete")');select(0);await exec('stgApplyMessage("delete")');
 assert.equal(data.stageSessionsV1.one[0].msgs.length,0);
 assert.equal(data.stageSessionsV1.other[0].msgs[0].text,'别的场');
});
test('failed saves and stale or read-only actions keep the live and stored transcript intact',async()=>{
 const {local,data,exec,select}=messageFixture();
 assert.equal(await exec('stgPersistSession(stgSess)'),true);
 local.refuse=true;select(1);await exec('stgApplyMessage("delete")');
 assert.equal(exec('stgSess.msgs.length'),3);
 assert.equal(data.stageSessionsV1.one[0].msgs.length,3);
 local.refuse=false;exec('stgRO=true');await exec('stgApplyMessage("delete")');
 exec('stgRO=false;stgSess={...stgSess,id:"another",msgs:stgSess.msgs.slice()}');
 await exec('stgApplyMessage("delete")');
 assert.equal(exec('stgSess.msgs.length'),3);
});
test('rewind creates an independent scene prefix and atomically archives the complete original',async()=>{
 const {data,exec,select,calls}=messageFixture();
 select(1);await exec('stgApplyMessage("rewind")');
 assert.equal(calls.length,0);
 assert.equal(exec('stgSess.msgs.length'),2);
 assert.notEqual(exec('stgSess.id'),'s_old');
 assert.equal(data.stageSessionsV1.one.find(s=>s.id==='s_old').msgs.length,3);
 assert.equal(data.stageSessionsV1.one[0].fromSession,'s_old');
 assert.equal(data.stageSessionsV1.other[0].id,'other-scene');
});
test('retry sends only corrected prefix; cancel, network loss and failed storage retain the old reply',async()=>{
 const {data,exec,local,select,calls}=messageFixture();
 await exec('stgPersistSession(stgSess)');
 select(1);await exec('stgApplyMessage("edit")');
 exec('stgRetry()');
 assert(calls[0].messages.some(m=>m.role==='user'&&m.content==='新文本'));
 assert(!calls[0].messages.some(m=>m.content.includes('旧回复')));
 assert.equal(exec('stgSess.msgs.at(-1).text'),'旧回复');
 exec('stgRetry()');calls[0].resolve('cancelled stale');await new Promise(r=>setImmediate(r));
 assert.equal(exec('stgSess.msgs.at(-1).text'),'旧回复');
 exec('stgRetry()');calls[1].reject(new Error('offline'));await new Promise(r=>setImmediate(r));
 assert.equal(exec('stgSess.msgs.at(-1).text'),'旧回复');
 local.refuse=true;exec('stgRetry()');calls[2].resolve('未保存回复');await new Promise(r=>setImmediate(r));
 assert.equal(exec('stgSess.msgs.at(-1).text'),'旧回复');
 assert.equal(data.stageSessionsV1.one[0].msgs.at(-1).text,'旧回复');
 local.refuse=false;exec('stgRetry()');calls[3].resolve('最终回复');await new Promise(r=>setImmediate(r));
 assert.equal(exec('stgSess.msgs.at(-1).text'),'最终回复');
 assert.equal(data.stageSessionsV1.one[0].msgs.at(-1).text,'最终回复');
});

test('theatre state compatibility accepts known JSON variants without consuming prose or HTML',()=>{
 ctx.keys=['ai填充心情','进度百分比'];
 ctx.msg='正文\n'+String.fromCharCode(96).repeat(3)+'json\n{"心情":"安静","进度百分比":0}\n'+String.fromCharCode(96).repeat(3);
 assert.equal(run('stgCompatibleState(msg,keys).text'),'正文');
 assert.equal(run('stgCompatibleState(msg,keys).state["ai填充心情"]'),'安静');
 assert.equal(run('stgCompatibleState(msg,keys).state["进度百分比"]'),0);
 ctx.msg='正文\n{"心情":"开心"}';
 assert.equal(run('stgCompatibleState(msg,keys).state["ai填充心情"]'),'开心');
 ctx.msg='正文\n~~~state\n{"心情":"平静"}\n~~~';
 assert.equal(run('stgCompatibleState(msg,keys).state["ai填充心情"]'),'平静');
 ctx.msg='正文\n'+String.fromCharCode(96).repeat(3)+'json\n{"unrelated":"keep"}\n'+String.fromCharCode(96).repeat(3);
 assert.equal(run('stgCompatibleState(msg,keys).text'),ctx.msg);
 ctx.msg='正文\n'+String.fromCharCode(96).repeat(3)+'html\n<div>{"心情":"保留"}</div>\n'+String.fromCharCode(96).repeat(3);
 assert.equal(run('stgCompatibleState(msg,keys).text'),ctx.msg);
});
test('missing beauty fields receive one same-model repair without replacing the story',async()=>{
 const local=vm.createContext({document:{addEventListener(){},getElementById(){return null;}},console,setTimeout,clearTimeout});
 vm.runInContext(src,local);
 const exec=s=>vm.runInContext(s,local);
 const requests=[];
 local.window={sendChat:async(cfg,mm)=>{requests.push(mm);return requests.length===1?'正文保持原样':'{"mood":"平静"}';}};
 local.activeApi=()=>({model:'3.1'});
 exec('stgSafeRender=()=>{};stgPersistSession=()=>{};stgCurT={id:"card",name:"卡",card:{components:[{html:"<p>{{mood}}</p>"}]}};stgSess={id:"one",msgs:[{role:"me",text:"继续"}]};stgAsk()');
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(requests.length,2);
 assert.equal(exec('stgSess.msgs.at(-1).text'),'正文保持原样');
 assert.equal(exec('stgSess.msgs.at(-1).templateState.mood'),'平静');
});
test('offscreen theatre iframe is evicted without deleting saved message or collapsing layout',()=>{
 assert.match(src,/getBoundingClientRect\(\)\.height/);
 assert.match(src,/if\(height>0\)e\.style\.minHeight=height\+'px';\s*e\.replaceChildren\(\)/);
 assert.doesNotMatch(src,/stgObserver\?\.unobserve\(entry\.target\)/);
});

test('theatre accepts alternative HTML fences and textual API content arrays',()=>{
 ctx.msg='前文\n~~~html\n<section>内容</section>\n~~~\n后文';
 assert.equal(run('stgParts(msg)[1].html'),'<section>内容</section>\n');
 ctx.msg='前文\n'+String.fromCharCode(96).repeat(3)+'\n<div>内容</div>\n'+String.fromCharCode(96).repeat(3);
 assert.equal(run('stgHasHTML(msg)'),true);
 assert.equal(run('stgReplyText([{type:"reasoning",text:"hidden"},{type:"text",text:"正文"}])'),'正文');
});
test('theatre bypasses unrelated global writing rules and sends a final field example',async()=>{
 const local=vm.createContext({document:{addEventListener(){},getElementById(){return null;}},console,setTimeout,clearTimeout});
 vm.runInContext(src,local);
 const exec=s=>vm.runInContext(s,local);
 const calls=[];
 local.window={sendChat:async(cfg,mm,opts)=>{calls.push({mm,opts});return '正文\n{"mood":"开心"}';}};
 local.activeApi=()=>({model:'3.8'});
 exec('stgSafeRender=()=>{};stgPersistSession=()=>{};stgCurT={id:"card",name:"卡",card:{components:[{html:"<p>{{mood}}</p>"}]}};stgSess={id:"one",msgs:[{role:"me",text:"继续"}]};stgAsk()');
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(calls.length,1);
 assert.equal(calls[0].opts.auxiliary,true);
 assert.equal(calls[0].opts.maxTokens,8192);
 assert.match(calls[0].mm.at(-1).content,/本轮输出格式.*mood/s);
 assert.equal(exec('stgSess.msgs.at(-1).templateState.mood'),'开心');
});
test('send has a single initial theatre render; preview height updates are coalesced',()=>{
 const send=src.slice(src.indexOf('function stgSend(){'),src.indexOf('function stgSplit'));
 assert.doesNotMatch(send,/stgSafeRender/);
 assert.match(src,/stgPendingScroll=new WeakSet/);
 assert.match(src,/Math\.abs\(\(parseFloat\(frame\.style\.height\)\|\|0\)-height\)<=2/);
});

test('a send tap claims the draft before async save, prevents duplicate sends and retains draft on failure',async()=>{
 const {local,exec,fields,calls,data}=messageFixture();
 fields.stgInput={value:'新的消息',style:{}};
 fields.stgSendBtn={disabled:false,setAttribute(){}};
 local.refuse=true;
 const failed=exec('stgSend()');
 assert.equal(fields.stgSendBtn.disabled,true);
 await exec('stgSend()');
 await failed;
 assert.equal(fields.stgInput.value,'新的消息');
 assert.equal(exec('stgSess.msgs.length'),3);
 assert.equal(calls.length,0);
 assert.equal(fields.stgSendBtn.disabled,false);
 local.refuse=false;
 const sent=exec('stgSend()');
 await exec('stgSend()');
 await sent;
 assert.equal(fields.stgInput.value,'');
 assert.equal(exec('stgSess.msgs.length'),4);
 assert.equal(data.stageSessionsV1.one[0].msgs.at(-1).text,'新的消息');
 assert.equal(calls.length,1);
 exec('stgCancelRequest()');
});
test('the pending bubble shows before the save starts and disappears when the save finishes',async()=>{
 const {local,exec,fields,writes,calls}=messageFixture();
 fields.stgInput={value:'点发送',style:{}};
 let pendingText,removed=false,paint;
 local.showPending=text=>{pendingText=text;return {remove(){removed=true;}};};
 local.requestAnimationFrame=callback=>{paint=callback;};
 exec('stgPendingBubble=showPending');
 const send=exec('stgSend()');
 assert.equal(pendingText,'点发送');
 assert.equal(writes.length,0);
 assert.equal(calls.length,0);
 assert.equal(removed,false);
 paint();
 await send;
 assert.equal(writes.length,1);
 assert.equal(calls.length,1);
 assert.equal(removed,true);
 exec('stgCancelRequest()');
});
test('a direct edit action is visible even when viewing a historical scene',()=>{
 const {exec,fields}=messageFixture();
 fields.stgEditMessageText.focus=()=>{};
 assert.match(exec('stgMessageTools(1,true)'),/stgStartEdit\(1\).*编辑/);
 exec('stgRO=true');
 assert.match(exec('stgMessageTools(1,true)'),/编辑/);
 exec('stgStartEdit(1);stgConfirmStartEdit()');
 assert.equal(exec('stgRO'),false);
 assert.equal(fields.stgEditMessageText.value,'旧文字');
});

async function longScene(handler){
 const calls=[];
 const local=vm.createContext({document:{addEventListener(){},getElementById(){return null;}},console,setTimeout,clearTimeout,
  activeApi:()=>({model:'mock'}),window:{addEventListener(){},sendChat:async(cfg,mm,opts)=>{
   calls.push({mm,opts});
   return handler(calls.length,opts);
  }}});
 vm.runInContext(src,local);
 vm.runInContext(`stgSafeRender=()=>{};stgPersistSession=()=>{};
  stgCurT={id:"card",name:"角色",card:{persona:"角色设定"}};
  stgSess={id:"one",msgs:Array.from({length:2000},(_,i)=>i%2?
   {role:"me",text:"用户"+i}:{role:"ai",text:"剧情"+i,templateState:{details:"长".repeat(900)}})};
  stgAsk()`,local);
 await new Promise(resolve=>setImmediate(resolve));
 return {calls,rows:vm.runInContext('stgSess.msgs',local)};
}
test('long scenes keep saved rows, cap serialized state and shrink on context overflow',async()=>{
 const {calls,rows}=await longScene(n=>{
  if(n===1)throw Error('API 400: context_length_exceeded');
  return '新剧情';
 });
 assert.equal(calls.length,2);
 assert.ok(calls[0].mm.reduce((a,m)=>a+m.content.length,0)<=24000);
 assert.ok(calls[1].mm.length<calls[0].mm.length);
 for(const {mm} of calls){
  assert.match(mm[0].content,/角色设定/);
  assert.equal(mm.at(-1).content,'用户1999');
 }
 assert.equal(rows.length,2001);
 assert.equal(rows[0].text,'剧情0');
 assert.equal(rows.at(-1).text,'新剧情');
});
test('length continuation joins a single reply and stops after one extra call',async()=>{
 const {calls,rows}=await longScene((n,opts)=>{
  opts.onResponse({finishReason:'length'});
  return n===1?'前半':'后半';
 });
 assert.equal(calls.length,2);
 assert.equal(calls[1].mm.at(-2).content,'前半');
 assert.equal(rows.length,2001);
 assert.equal(rows.at(-1).text,'前半后半');
});
test('theatre does not retry rate limits or discard a partial reply when continuation fails',async()=>{
 const limited=await longScene(()=>{throw Error('API 429: too many tokens');});
 assert.equal(limited.calls.length,1);
 const {rows}=await longScene((n,opts)=>{
  if(n===2)throw Error('offline');
  opts.onResponse({finishReason:'length'});
  return '保留正文';
 });
 assert.equal(rows.at(-1).text,'保留正文');
});

test('four progressively smaller context attempts recover from real repeated HTTP rejections without erasing history',async()=>{
 const bodies=[];
 const local=vm.createContext({document:{addEventListener(){},getElementById(){return null;}},console,setTimeout,clearTimeout,
  activeApi:()=>({model:'mock',url:'https://example.test',key:'synthetic'}),
  window:{addEventListener(){}},fetch:async(url,request)=>{
   const body=JSON.parse(request.body);bodies.push(body);
   if(bodies.length<4)return {ok:false,status:400,text:async()=>'maximum context length exceeded'};
   return {ok:true,json:async()=>({choices:[{message:{content:'仍然可以继续'},finish_reason:'stop'}]})};
  }});
 const api=fs.readFileSync('app/src/main/web-src/core/06-api-and-prompts.js','utf8');
 vm.runInContext(api.slice(api.indexOf('const normUrl=')),local);
 vm.runInContext(src,local);
 vm.runInContext(`window.sendChat=sendChatRaw;stgSafeRender=()=>{};stgPersistSession=()=>{};
  stgCurT={id:"card",name:"角色",card:{persona:"不得丢掉的人设"}};
  stgSess={id:"one",msgs:Array.from({length:2000},(_,i)=>i%2?
   {role:"me",text:"用户"+i}:{role:"ai",text:"历史剧情"+i+"旧".repeat(700),templateState:{details:"长".repeat(900)}})};
  stgAsk()`,local);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(bodies.length,4);
 assert.deepEqual(bodies.map(b=>b.max_tokens),[8192,4096,2048,1024]);
 assert.ok(bodies.every(b=>b.max_completion_tokens===undefined));
 const lengths=bodies.map(b=>JSON.stringify(b.messages).length);
 assert.ok(lengths[0]>lengths[1]&&lengths[1]>lengths[2]&&lengths[2]>=lengths[3],String(lengths));
 for(const b of bodies){
  assert.match(b.messages[0].content,/不得丢掉的人设/);
  assert.equal(b.messages.at(-1).content,'用户1999');
 }
 assert.equal(bodies.at(-1).messages.length,2);
 const rows=vm.runInContext('stgSess.msgs',local);
 assert.equal(rows.length,2001);
 assert.match(rows[0].text,/历史剧情0/);
 assert.equal(rows.at(-1).text,'仍然可以继续');
 // Subsequent messages in the same scene start at the last successful budget.
 vm.runInContext('stgSess.msgs.push({role:"me",text:"下一轮"});stgAsk()',local);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(bodies.length,5);
 assert.equal(bodies[4].max_tokens,1024);
 assert.equal(bodies[4].messages.at(-1).content,'下一轮');
 assert.equal(bodies[4].messages.length,2);
 assert.match(bodies[4].messages[0].content,/本场前情摘录/);
 assert.equal(rows.length,2003);
});

test('oversized historical assistant text cannot evict the current user turn in a continuation',()=>{
 const rows=[{role:'me',text:'必须保留的用户指示'},{role:'ai',text:'旧'.repeat(50000)}];
 ctx.windowRows=rows;
 const mm=run('stgPromptWindow("角色人设",windowRows,4000)');
 assert.deepEqual(JSON.parse(JSON.stringify(mm)),[{role:'system',content:'角色人设'},{role:'user',content:'必须保留的用户指示'}]);
 assert.equal(rows[1].text.length,50000);
});

test('after exhausting the bounded context ladder the full local history remains recoverable',async()=>{
 const {calls,rows}=await longScene(()=>{throw Error('API 413: payload too large');});
 assert.equal(calls.length,4);
 assert.equal(rows.length,2001);
 assert.equal(rows[0].text,'剧情0');
 assert.equal(rows.at(-2).text,'用户1999');
 assert.match(rows.at(-1).text,/历史记录未删除/);
});

test('old saves resume by scene ID after reordering and send only their own compressed history',async()=>{
 const calls=[];
 const old={id:'old',tid:'card',msgs:[{role:'me',text:'我叫小舟，约好周六看海'},
  ...Array.from({length:90},(_,i)=>({role:i%2?'me':'ai',text:'聊天'+i})),
  {role:'me',text:'我们周六要做什么？'}]};
 const other={id:'other',tid:'card',msgs:[{role:'me',text:'另一个窗口的秘密'}]};
 const snapshot=JSON.stringify(old);
 const local=vm.createContext({document:{addEventListener(){},getElementById(){return null;}},console,setTimeout,clearTimeout,
  DB:{get:(k,d)=>k==='stageSessionsV1'?{card:[other,old]}:d},
  activeApi:()=>({model:'mock'}),window:{addEventListener(){},sendChat:async(cfg,mm)=>{calls.push(mm);return '收到';}}});
 vm.runInContext(src,local);
 const start=id=>vm.runInContext(`stgSafeRender=()=>{};stgShow=()=>{};stgPersistSession=()=>{};
  stgCurT={id:"card",name:"角色",card:{persona:"角色设定"}};
  stgReadHist(0,"${id}");stgResume();stgAsk()`,local);
 start('old');await new Promise(resolve=>setImmediate(resolve));
 assert.equal(calls.length,1);
 assert.match(calls[0][0].content,/本场前情摘录.*小舟，约好周六看海/s);
 assert.doesNotMatch(JSON.stringify(calls[0]),/另一个窗口/);
 assert.equal(calls[0].at(-1).content,'我们周六要做什么？');
 assert.equal(JSON.stringify(old),snapshot);
 start('other');await new Promise(resolve=>setImmediate(resolve));
 assert.equal(calls[1].at(-1).content,'另一个窗口的秘密');
 assert.doesNotMatch(JSON.stringify(calls[1]),/小舟|前情摘录/);
});
test('minimum budget uses current rows after edits, deletion and rewind, ignoring hidden state',()=>{
 const rows=[{role:'me',text:'我叫旧名'},{role:'ai',text:'欢迎',templateState:{secret:'隐藏状态'}},
  {role:'sys',text:'错误信息'},{role:'me',text:'约好明天出发'},{role:'me',text:'继续'}];
 const prompt=()=>{ctx.digestRows=rows;return run('stgPromptWindow("卡",digestRows,0,true)')[0].content;};
 assert.match(prompt(),/旧名.*明天出发/);
 assert.doesNotMatch(prompt(),/隐藏状态|错误信息/);
 rows[0].text='我叫新名';assert.doesNotMatch(prompt(),/旧名/);
 rows.splice(1,1);assert.doesNotMatch(prompt(),/欢迎/);
 rows.splice(2,1);assert.match(prompt(),/新名/);assert.doesNotMatch(prompt(),/明天出发/);
});
test('a short scene retains dialogue even when a display field alone exceeds the budget',()=>{
 ctx.shortRows=[{role:'me',text:'第一句'},{role:'ai',text:'第二句',templateState:{details:'长'.repeat(20000)}},{role:'me',text:'第三句'}];
 const mm=run('stgPromptWindow("卡",shortRows,1000,true)');
 assert.deepEqual(Array.from(mm,m=>m.content),['卡','第一句','第二句','第三句']);
 assert.equal(ctx.shortRows[1].templateState.details.length,20000);
});
