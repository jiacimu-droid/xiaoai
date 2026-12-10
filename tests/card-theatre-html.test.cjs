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
test('preview security contract',()=>{
 assert.match(src,/setAttribute\('sandbox',''\)/);
 assert.match(src,/default-src \\'none\\'/);
 assert.doesNotMatch(src,/allow-scripts|allow-same-origin/);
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
 assert.match(desktop,/xiaojuchang:\{name:'小劇場'/);assert.match(desktop,/cardtheatre:\{name:'劇場'/);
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

test('status instructions are not rendered but remain in the model prompt',()=>{
 ctx.markup='$每轮正文之后必须输出以下代码状态栏:\n<div class="status">{{mood}}</div>';
 assert.equal(run('stgComponentMarkup(markup,{mood:"平静"})'),'<div class="status">平静</div>');
 ctx.card={components:[{html:ctx.markup,name:'状态',enabled:true}]};
 assert.match(run('stgCardPrompt({card})'),/每轮正文之后必须输出以下代码状态栏/);
 assert.equal(run('stgComponentMarkup("<p>正文</p>",{})'),'<p>正文</p>');
});
test('light component typography gets a dark default surface without changing authored CSS',()=>{
 assert.equal(run('stgComponentSurface("<p>状态</p>",".status{color:#ffffff;}")'),'dark');
 assert.equal(run('stgComponentSurface("<p>状态</p>",".status{color:#333;background-color:white;}")'),'light');
 assert.match(src,/component\?stgComponentSurface\(raw,themeCSS\)/);
 assert.match(src,/root\.style\.backgroundImage=wallpaper/);
 assert.match(src,/box\.style\.setProperty\('background-image','none','important'\)/);
});
