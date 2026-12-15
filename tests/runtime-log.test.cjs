const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const early=fs.readFileSync('app/src/main/assets/runtime-log-early.js','utf8');
const runtime=fs.readFileSync('app/src/main/assets/runtime-log.js','utf8');

test('the APK entry loads each diagnostics script once in startup order',()=>{
 const html=fs.readFileSync('app/src/main/assets/index.html','utf8');
 const scripts=Array.from(html.matchAll(/<script src="([^"<>]+)"><\/script>/g),match=>match[1]);
 assert.deepEqual(scripts.filter(name=>name.startsWith('runtime-log')||name==='phone-bridge.js'),[
  'runtime-log-early.js','phone-bridge.js','runtime-log.js',
 ]);
 assert.doesNotMatch(require('../tools/build-web.cjs').readSourceHtml(),/\bfunction\s+(?:xaLogBoot|xaLogSink)\s*\(|\bDB\.set\s*=/);
});

test('the report includes early script errors and native diagnostics without request or task contents',async()=>{
 const handlers=Object.create(null),saved=new Map(),writes=[];
 const overflowError=new Error('private IndexedDB details');
 const calls=[];
 const env={
  URL,location:{href:'https://appassets.androidplatform.net/assets/index.html',origin:'https://appassets.androidplatform.net'},
  navigator:{userAgent:'test'},localStorage:{length:0},
  DB:{get:(k,d)=>saved.get(k)??d,set:(k,v)=>{writes.push(k);saved.set(k,v);return true;}},
  IDBX:{overflow(key,value){calls.push([key,value]);return key==='failed'?Promise.reject(overflowError):Promise.resolve('ref');}},
  console:{error(){},warn(){}},document:{getElementById:()=>null,createElement:()=>({}),
   querySelectorAll:()=>[],head:{appendChild(){}},addEventListener(){}},
  esc:value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'),
  xaCut:(value,count)=>String(value).slice(0,count),
  addEventListener:(k,h)=>{handlers[k]=h;},setTimeout:()=>1,
  xaPhoneDiagnostics:async()=>({ok:true,report:'運行連接：已連接'}),
 };
 env.window=env;env.top=env;
 const c=vm.createContext(env);
 vm.runInContext(early,c);
 handlers.error({error:new TypeError('private message'),filename:'https://appassets.androidplatform.net/assets/index.html?secret=yes',lineno:43});
 env.console.error({apiKey:'my-secret-key'});
 vm.runInContext(runtime,c);
 const firstSetter=env.DB.set;
 const firstOverflow=env.IDBX.overflow;
 vm.runInContext(runtime,c);
 assert.equal(env.DB.set,firstSetter);
 assert.equal(env.IDBX.overflow,firstOverflow);
 assert.equal(saved.get('xaLogStat').boots,1);
 assert.equal(env.DB.set('npcReject',[1]),true);
 assert.deepEqual(writes.filter(key=>key==='npcReject'),['npcReject']);
 assert.deepEqual(saved.get('npcReject'),[1]);
 assert.equal(await env.IDBX.overflow('wbs','world book'), 'ref');
 await assert.rejects(env.IDBX.overflow('failed','world book'), error=>error===overflowError);
 assert.deepEqual(calls,[['wbs','world book'],['failed','world book']]);
 c.xaLogApiErr(new Error('API 401: bearer sample-key'));
 c.xaLogXa('fail',{goal:'private task',steps:[{a:'tap_text',why:'private recipient'}]});
 const report=await c.xaFullLogText();
 assert.match(report,/TypeError/);assert.match(report,/index\.html:43/);
 assert.match(report,/HTTP 401/);assert.match(report,/tap_text/);
 assert.match(report,/運行連接：已連接/);
 assert.doesNotMatch(report,/private message|secret=yes|my-secret-key|sample-key|private task|private recipient|private IndexedDB details/);
 c.xaLog('err','診斷 <測試> & 註記','');
 const summary=c.v1217PeekRows();
 assert.match(summary,/最近一次：診斷 &lt;測試&gt; &amp; 註記/);
 assert.doesNotMatch(summary,/<測試>/);
});

test('the error page updates live, sorts by latest occurrence, and never exports on open',async()=>{
 const handlers={},saved=new Map(),frames=[],pages=[],rpcs=[];
 const els={xaErrorPage:{classList:{contains:()=>pages.at(-1)==='xaErrorPage'}},xalBody:{},xalChips:{},xalSum:{}};
 const env={
  URL,location:{href:'https://appassets.androidplatform.net/assets/index.html',origin:'https://appassets.androidplatform.net'},
  localStorage:{length:0},DB:{get:(k,d)=>saved.get(k)??d,set:(k,v)=>{saved.set(k,v);return true;}},
  console:{error(){},warn(){}},document:{getElementById:id=>els[id],createElement:()=>({}),querySelectorAll:()=>[],head:{appendChild(){}},addEventListener(){}},
  esc:value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'),
  go:id=>pages.push(id), addEventListener:(k,h)=>handlers[k]=h,setTimeout:()=>1,
  requestAnimationFrame:fn=>frames.push(fn),
  xaPerceptionRpc:async(action)=>{rpcs.push(action);return {ok:true,records:[{t:Date.now()-2000,m:'Android 应用崩溃'}]};}
 };
 env.window=env;env.top=env;
 const c=vm.createContext(env);
 vm.runInContext(early,c);vm.runInContext(runtime,c);
 const t=Date.now()-1000;
 c.__xaLogSink(t-100,'api','接口网络错误','');
 assert.equal(frames.length,0);
 await c.xaLogOpen();
 assert.deepEqual(pages,['xaErrorPage']);
 assert.deepEqual(rpcs,['runtime_exit_history']);
 assert.match(els.xalBody.innerHTML,/Android 应用崩溃/);
 assert.match(els.xalBody.innerHTML,/接口网络错误/);
 assert.doesNotMatch(els.xalBody.innerHTML,/開機完成/);
 c.__xaLogSink(t,'err','新脚本报错','');
 c.__xaLogSink(t+10,'api','接口网络错误','');
 assert.equal(frames.length,1);
 frames.shift()();
 assert.ok(els.xalBody.innerHTML.indexOf('接口网络错误')<els.xalBody.innerHTML.indexOf('新脚本报错'));
 assert.match(els.xalBody.innerHTML,/×2/);
 c.xaLog('screen','窗口发生变化，已丢弃截图','本轮截图尝试 3 次');
 frames.shift()();
 assert.match(els.xalBody.innerHTML,/屏幕共享/);
 assert.match(els.xalBody.innerHTML,/本轮截图尝试 3 次/);
 c.xaLogSetFilter('native');
 assert.match(els.xalBody.innerHTML,/Android 应用崩溃/);
 assert.doesNotMatch(els.xalBody.innerHTML,/接口网络错误/);
 c.go('settings');
 c.xaLog('store','关闭页面后仍记录');
 assert.equal(frames.length,0);
});

test('an unavailable or rate-limited model is reported once and does not retry on a guessed /v1 URL',async()=>{
 const source=fs.readFileSync('app/src/main/web-src/core/06-api-and-prompts.js','utf8');
 const calls=[],failures=[];
 let status=503;
 const ctx=vm.createContext({xaLogApiErr:e=>failures.push(e),fetch:async url=>{
  calls.push(url);return {ok:false,status,text:async()=>'service unavailable'};
 }});
 vm.runInContext(source.slice(source.indexOf('const normUrl=')),ctx);
 for(status of [503,429]){
  await assert.rejects(ctx.sendChatRaw({url:'https://example.test'},[],{maxTokens:100}),new RegExp('API '+status));
 }
 assert.deepEqual(calls,Array(2).fill('https://example.test/chat/completions'));
 assert.equal(failures.length,2);assert.match(ctx.friendly(failures[0]),/503/);
});

test('auxiliary requests can negotiate unsupported options without replaying a completed or ambiguous request',async()=>{
 const source=fs.readFileSync('app/src/main/web-src/core/06-api-and-prompts.js','utf8');
 const bodies=[];
 const ctx=vm.createContext({fetch:async(url,req)=>{
  bodies.push(JSON.parse(req.body));
  if(bodies.length===1)return {ok:false,status:400,text:async()=>'use max_completion_tokens'};
  return {ok:true,json:async()=>{throw new Error('broken body');}};
 }});
 vm.runInContext(source.slice(source.indexOf('const normUrl=')),ctx);
 await assert.rejects(ctx.sendChatRaw({url:'https://example.test'},[],{maxTokens:300,auxiliary:true,noReplay:true}),/broken body/);
 assert.equal(bodies.length,2);assert.equal(bodies[0].max_tokens,300);assert.equal(bodies[1].max_completion_tokens,300);
});

test('empty widget image placeholders are not requested and real resources are preserved',()=>{
 const src=fs.readFileSync('app/src/main/web-src/core/40-widgets.js','utf8');
 const render=vm.runInNewContext(src.slice(src.indexOf('function cmpPerf(html)'),src.indexOf('function releaseCmpFrames'))+';cmpPerf');
 const out=render('<img data-cmpimg="char" src="" alt="人物"><img src="data:image/png;base64,abcd"><img src="photo.png">');
 assert.doesNotMatch(out,/src=""/);assert.match(out,/data-cmpimg="char"/);
 assert.match(out,/data:image\/png;base64,abcd/);assert.match(out,/photo.png/);
});
