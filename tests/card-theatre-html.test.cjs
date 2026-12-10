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
