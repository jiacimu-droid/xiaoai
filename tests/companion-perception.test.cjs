const installReplyRange=require('./fixtures/reply-range.cjs');
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../app/src/main/assets/companion-perception.js'),'utf8');
function run(overrides={}){
 const c={id:'a',name:'A',msgs:[]},other={id:'b',name:'B',msgs:[]};
 let state={ok:true,enabled:true,role:'a',sharing:false,session:'',revision:1,awake:true,fast:false,sleep:120};
 let response='{"thought":"在想事情","message":""}',calls=[],adjustments=[],acks=[];
 const window={xaPerceptionRpc:async(action,args)=>{if(action==='perception_ack')acks.push(args);if(action==='perception_adjust'){adjustments.push(args);if(['wake','sleep','normal','fast'].includes(args.mode))state={...state,awake:args.mode!=='sleep',fast:args.mode==='fast'};}return {...state}},addEventListener(){}};
 const context={window,chars:[c,other],document:{readyState:'loading',addEventListener(){},getElementById(){return null}},activeApi:()=>({}),buildChatHist:()=>[],buildSys:x=>'role '+x.name,sendChatRaw:async(cfg,msgs,opts)=>{calls.push(msgs);return typeof response==='function'?response(opts):response},AbortController,setTimeout,clearTimeout,xaSanitize:s=>s,save(){},chatVisible:()=>false,renderChars(){},renderContacts(){},console,Date};
 Object.assign(context,overrides);
 vm.createContext(context);
 installReplyRange(context);
 vm.runInContext(source,context);
 return {context,c,other,calls,adjustments,acks,api:window.XaPerception,setState:x=>state={...state,...x},setResponse:x=>response=x};
}
test('native background stimulus may remain silent and never adds a fake user message',async()=>{
 const {api,c,calls}=run();
 await api.pulse({role:'a',source:'background',at:1});
 assert.equal(calls.length,1);assert.equal(c.msgs.length,0);assert.equal(c.lastPerceptionThought,'在想事情');
});
test('a role can choose a message without changing another role history',async()=>{
 const {api,c,other,setResponse}=run();
 setResponse('{"thought":"想问候","message":"在吗"}');
 await api.pulse({role:'a',source:'background',at:1});
 assert.equal(c.msgs[0].role,'a');assert.equal(c.msgs[0].content,'在吗');assert.equal(other.msgs.length,0);
});
test('screen stimulus requires a matching live session and recipient',async()=>{
 const {api,calls,setState}=run();
 setState({sharing:true,shareRole:'a',session:'new'});
 await api.pulse({role:'a',source:'screen',session:'old',screen:'old',at:1});
 await api.pulse({role:'b',source:'screen',session:'new',screen:'other',at:1});
 assert.equal(calls.length,0);
 await api.pulse({role:'a',source:'screen',session:'new',screen:'text only',at:1});
 assert.equal(calls.length,0);
 const image='data:image/jpeg;base64,/9j/2Q==';
 await api.pulse({role:'a',source:'screen',session:'old',image,at:1});
 await api.pulse({role:'b',source:'screen',session:'new',image,at:1});
 assert.equal(calls.length,0);
 await api.pulse({role:'a',source:'screen',session:'new',image,at:1});
 assert.equal(calls.length,1);
 assert.equal(calls[0].at(-1).content[1].type,'image_url');
 assert.equal(calls[0].at(-1).content[1].image_url.url,image);
 assert.equal(calls[0].at(-1).content[0].type,'text');
});

test('the role can change frequency or choose its next wake',async()=>{
 const {api,adjustments,setResponse}=run();
 for(const mode of ['fast','fast','normal','sleep']){
  setResponse(JSON.stringify({thought:'根据情况选择',message:'',schedule:{mode,wakeMinutes:mode==='sleep'?23:undefined}}));
  await api.pulse({role:'a',source:'background',at:1});
 }
 assert.deepEqual(adjustments.map(a=>a.mode),['fast','fast','normal','sleep']);
 assert.ok(adjustments.every(a=>a.role==='a'&&a.revision===1));
 assert.equal(adjustments.at(-1).wakeMinutes,23);
});
test('ordinary chat shares the same schedule and strips internal markers',async()=>{
 const {api,c,adjustments}=run();
 await api.sync();
 const ctx=await api.chatContext(c);
 assert.ok(ctx);
 const reply=await api.chatResult(c,'我陪着你\n[XA_PERCEPTION:fast]',ctx);
 assert.equal(reply,'我陪着你');
 assert.deepEqual(adjustments.map(a=>a.mode),['wake','fast']);
});
test('an unavailable shared frame falls back to the due ordinary appraisal',async()=>{
 const {api,calls,setState}=run();
 setState({sharing:true,shareRole:'a',session:'new'});
 await api.pulse({role:'a',source:'screen',session:'new',perceptionDue:true,revision:1,at:1});
 assert.equal(calls.length,1);
 assert.equal(typeof calls[0].at(-1).content,'string');
 await api.pulse({role:'a',source:'background',revision:0,at:1});
 assert.equal(calls.length,1);
});

test('user chat can interrupt a slow pulse without a stale proactive message',async()=>{
 const {api,c,setResponse}=run();
 let finish,started;
 const running=new Promise(resolve=>{started=resolve;});
 setResponse(({signal})=>new Promise(resolve=>{finish=resolve;started(signal);}));
 const pulse=api.pulse({role:'a',source:'background',at:1});
 const signal=await running;
 assert.equal(c._replying,undefined);
 c.msgs.push({role:'u',type:'text',content:'现在和你说件事'});
 api.interrupt(c);
 assert.equal(signal.aborted,true);
 const ctx=await api.chatContext(c);
 assert.ok(ctx);
 finish('{"message":"一条已过时的话","schedule":{"mode":"sleep"}}');
 await pulse;
 assert.equal(c.msgs.length,1);
});

test('explicit future message is stored, armed independently, and fulfilled only after a sent message',async()=>{
 const {api,c,adjustments,setResponse,calls}=run();
 const ctx=await api.chatContext(c);
 const reply=await api.chatResult(c,'好，五分钟后找你\n[XA_MESSAGE_IN:5:五分钟后发消息测试]\n[XA_PERCEPTION:sleep]',ctx);
 assert.equal(reply,'好，五分钟后找你');
 assert.equal(c.perceptionReminders.length,1);
 assert.ok(c.perceptionReminders[0].at>Date.now());
 assert.ok(adjustments.some(a=>a.mode==='deadline'&&a.times.includes(c.perceptionReminders[0].at)));
 assert.ok(adjustments.some(a=>a.mode==='sleep'));
 c.perceptionReminders[0].at=Date.now()-1;
 setResponse('{"thought":"还没发","message":""}');
 await api.pulse({role:'a',source:'background',at:Date.now()});
 assert.equal(c.perceptionReminders.length,1);
 assert.match(calls.at(-1).at(-1).content,/五分钟后发消息测试/);
 setResponse(JSON.stringify({thought:'想继续关心她',message:'我来啦',fulfilledTaskIds:[c.perceptionReminders[0].id]}));
 await api.pulse({role:'a',source:'background',at:Date.now()});
 assert.equal(c.msgs[0].content,'我来啦');
 assert.equal(c.perceptionReminders.length,0);
 assert.ok(adjustments.some(a=>a.mode==='deadline'&&a.times.length===0));
});
test('saved character state never serializes transient reply locks',()=>{
 const src=fs.readFileSync(require.resolve('../app/src/main/web-src/core/01-storage.js'),'utf8');
 const helper=src.match(/function xaPersistJSON\(k,v\)\{[^\n]+\}/)[0];
 const persist=vm.runInNewContext(helper+';xaPersistJSON');
 const c={id:'a',_replying:true,_typing:true,_q:3,replyMode:'auto',msgs:[{content:'hi'}]};
 assert.deepEqual(JSON.parse(persist('chars',[c])),[{id:'a',replyMode:'auto',msgs:[{content:'hi'}]}]);
 assert.equal(c._replying,true);
 assert.match(src,/delete c\._replying;delete c\._typing;delete c\._q/);
});

test('both manual lightning and automatic replies use the role-bound queue and capability context',()=>{
 const manual=fs.readFileSync(require.resolve('../app/src/main/web-src/core/28-memory.js'),'utf8');
 const send=fs.readFileSync(require.resolve('../app/src/main/web-src/core/20-send-message.js'),'utf8');
 assert.match(manual,/function respond\(\)\{[\s\S]*?scheduleAutoReply\(cur\)/);
 assert.match(send,/XaPerception\?\.chatContext\(c\)/);
 assert.match(send,/buildSys\(c\)\+capability/);
 assert.match(source,/应用真实能力：主动消息/);
});

test('normal pulse is an internal appraisal, not a five-minute notification, and shares life guide with private chat',async()=>{
 const {api,c,calls,setResponse}=run();
 c.lastPerceptionThought='想问她今天复习得怎样';
 const ctx=await api.chatContext(c);
 assert.match(ctx.prompt,/连续生活/);
 assert.match(ctx.prompt,/想问她今天复习得怎样/);
 setResponse('{"thought":"想和她说句话","message":"今天复习得怎么样","schedule":{"mode":"keep"}}');
 await api.pulse({role:'a',source:'background',at:Date.now()});
 assert.match(calls[0][0].content,/连续生活/);
 assert.match(calls[0][0].content,/提到时间要有实际的谈话理由/);
 assert.doesNotMatch(calls[0].at(-1).content,/intervalMinutes|defaultWakeMinutes|后台醒来/);
 assert.equal(c.msgs[0].content,'今天复习得怎么样');
});
test('unrelated spontaneous message does not complete a due commitment',async()=>{
 const {api,c,setResponse}=run();
 c.perceptionReminders=[{id:'p',note:'问候复习进度',at:Date.now()-1}];
 setResponse('{"thought":"想分享趣事","message":"刚看到个好玩的","fulfilledTaskIds":[]}');
 await api.pulse({role:'a',source:'background',at:Date.now()});
 assert.equal(c.msgs.length,1);
 assert.equal(c.perceptionReminders.length,1);
});


test('the perception prompt uses private-chat identity and memory without its forced speech format',()=>{
 const source=fs.readFileSync(require.resolve('../app/src/main/web-src/core/24-ai-response.js'),'utf8');
 const prompt=vm.runInNewContext('('+source.slice(source.indexOf('function buildSys('),source.indexOf('\nreturn p;\n}',source.indexOf('function buildSys('))+'\nreturn p;\n}'.length)+')',{wbActive:()=>[],wbBlock:()=> '世界书事实'});
 const result=prompt({name:'A',setting:'自己的人设',memories:[{text:'以前发生的事'}]},{perception:true});
 assert.match(result,/自己的人设/);
 assert.match(result,/以前发生的事/);
 assert.match(result,/世界书事实/);
 assert.doesNotMatch(result,/每次回覆|硬性|紅包|只輸出角色會實際說出口/);
});

test('background message paragraphs are stored as separate bubbles before the conversation is opened',async()=>{
 const {api,c,setResponse}=run();
 c.replyRange={min:1,max:0};
 setResponse(JSON.stringify({thought:'',message:'忙完了没？\n\n歇会儿吧\n晚上想吃什么'}));
 await api.pulse({role:'a',source:'background',at:1});
 assert.deepEqual(Array.from(c.msgs,m=>m.content),['忙完了没？','歇会儿吧','晚上想吃什么']);
 assert.equal(c.unread,3);
});
test('an explicit single-bubble preference still applies to proactive messages',async()=>{
 const {api,c,setResponse}=run();
 c.replyParts=1;
 setResponse(JSON.stringify({message:'第一句\n第二句'}));
 await api.pulse({role:'a',source:'background',at:1});
 assert.equal(c.msgs.length,1);
 assert.equal(c.msgs[0].content,'第一句\n第二句');
});
test('a proactive message uses the same default count and per-role range as private chat',async()=>{
 const {api,c,setResponse}=run();
 setResponse(JSON.stringify({message:'第一句\n第二句\n第三句'}));
 await api.pulse({role:'a',source:'background',at:1});
 assert.equal(c.msgs.length,2);
 assert.equal(c.msgs.map(m=>m.content).join('\n'),'第一句\n第二句\n第三句');
 c.replyRange={min:3,max:4};
 setResponse(JSON.stringify({message:'已经到家了，你吃饭了吗，晚些再去找你'}));
 await api.pulse({role:'a',source:'background',at:2});
 assert.equal(c.msgs.length,5);
 assert.equal(c.unread,5);
});
test('native background delivery retry does not consume a second model request',async()=>{
 const {api,c,calls,setResponse}=run();
 setResponse(JSON.stringify({message:'我来啦'}));
 const event={role:'a',source:'background',at:1,revision:1,delivery:23};
 await api.pulse(event);
 await api.pulse(event);
 assert.equal(calls.length,1);
 assert.equal(c.msgs.length,1);
});

test('busy chat defers a native token; only a completed appraisal acknowledges it',async()=>{
 const {api,c,calls,acks,setResponse}=run();
 const event={role:'a',source:'background',at:1,revision:1,delivery:24};
 c._replying=true;
 await api.pulse(event);
 assert.equal(acks.length,0);assert.equal(calls.length,0);
 c._replying=false;
 let resolve;setResponse(()=>new Promise(r=>{resolve=r;}));
 const work=api.pulse(event);
 while(!resolve)await new Promise(r=>setImmediate(r));
 await api.pulse(event);
 assert.equal(calls.length,1);assert.equal(acks.length,0);
 resolve(JSON.stringify({message:'我来了'}));await work;
 assert.equal(acks.length,1);assert.equal(c.msgs.length,1);
 await api.pulse(event);assert.equal(calls.length,1);assert.equal(acks.length,2);
});

test('perception accepts one complete JSON with surrounding prose and literal newlines',async()=>{
 const {api,c,setResponse}=run();
 setResponse('结果如下：\n{"thought":"想问候","message":"第一句\n第二句","schedule":{"mode":"keep"}}\n完成。');
 await api.pulse({role:'a',source:'background',at:1});
 assert.equal(c.lastPerceptionThought,'想问候');
 assert.deepEqual(c.msgs.map(m=>m.content),['第一句','第二句']);
});
test('perception never executes truncated or ambiguous model output',async()=>{
 const {api,c,adjustments,setResponse}=run();
 c.lastPerceptionThought='原状态';
 for(const bad of ['{"message":"未完成','{"message":"不应发送"}{"message":"第二个对象"}','[{"message":"不应发送"}]']){
  setResponse(bad);
  await api.pulse({role:'a',source:'background',at:1});
 }
 assert.equal(c.msgs.length,0);
 assert.equal(c.lastPerceptionThought,'原状态');
 assert.equal(adjustments.length,0);
});

function timedChat(on=true){
 const old=fs.readFileSync('app/src/main/assets/js/old-computer.js','utf8');
 let current=new Date(2026,11,15,19,49).getTime();
 class Clock extends Date{
  constructor(...args){super(...(args.length?args:[current]));}
  static now(){return current;}
 }
 const log=[];
 const chat=run({Date:Clock,DB:{get:()=>on},xaLog:(...args)=>log.push(args)});
 vm.runInContext(old.slice(old.indexOf('function timeAwareOn('),old.indexOf('function renderSettings()')),chat.context);
 return {...chat,log,now:current,advance:ms=>current+=ms};
}

test('a queued afternoon pulse uses the current local evening, including local reminders and message ages',async()=>{
 const {c,api,calls,now,setResponse}=timedChat();
 c.lastPerceptionThought='两点多了';
 c.lastPerceptionAt=now-5*3600000;
 c.msgs=[{role:'u',sentAt:now-10*3600000},{role:'a',sentAt:now-300000},{role:'u',type:'recalled',sentAt:now}];
 c.perceptionReminders=[{id:'tea',at:now+15*60000,note:'喝水'}];
 setResponse('{"message":"晚饭吃了吗","thought":"准备休息"}');
 await api.pulse({role:'a',source:'background',at:now-5*3600000});
 const request=calls[0];
 assert.match(request[0].content,/14:49/);
 assert.match(request[0].content,/20:04/);
 assert.doesNotMatch(request[0].content,/T\d\d:\d\d:.*Z/);
 assert.match(request.at(-1).content,/19:49（晚上7点49分）/);
 assert.match(request.at(-1).content,/10小时/);
 assert.match(request.at(-1).content,/5分钟前/);
 assert.doesNotMatch(request.at(-1).content,/14:49/);
 assert.equal(c.lastPerceptionAt,now);
 assert.equal(c.msgs.at(-1).sentAt,now);
});

test('time awareness off hides clock, stored thought dates and reminder timestamps without disabling reminders',async()=>{
 const {c,api,calls,now}=timedChat(false);
 c.lastPerceptionThought='想起了之前的约定';c.lastPerceptionAt=now-60000;
 c.perceptionReminders=[{id:'tea',at:now,note:'喝水'}];
 await api.pulse({role:'a',source:'background',at:now});
 assert.doesNotMatch(JSON.stringify(calls),/19:49|2026|thoughtAt|dueAt|手机当地时间/);
 assert.match(calls[0].at(-1).content,/喝水/);
});

test('a frozen WebView cannot deliver a stale plan, mark a promise done, or replay its request',async()=>{
 const {c,api,advance,now,setResponse,calls,acks,adjustments}=timedChat();
 c.perceptionReminders=[{id:'x',at:now,note:'吃晚饭'}];
 c.lastPerceptionThought='旧心声';
 setResponse(()=>{advance(5*3600000);return '{"message":"快八点了","thought":"新心声","fulfilledTaskIds":["x"],"schedule":{"mode":"fast"}}';});
 const event={role:'a',source:'background',revision:1,delivery:51,at:now};
 await api.pulse(event);await api.pulse(event);
 assert.equal(c.msgs.length,0);assert.equal(calls.length,1);assert.equal(acks.length,2);
 assert.equal(c.perceptionReminders.length,1);assert.equal(c.lastPerceptionThought,'旧心声');
 assert.ok(adjustments.every(a=>a.mode==='deadline'));
});

test('truncated model JSON is diagnosed without storing private output or duplicating the HTTP log',async()=>{
 const {api,log,c,setResponse}=timedChat();
 setResponse(opts=>{opts.onResponse({finishReason:'length'});return '{"message":"私人文字';});
 await api.pulse({role:'a',source:'background'});
 assert.equal(c.msgs.length,0);
 assert.equal(log.length,1);assert.equal(log[0][0],'api');
 assert.match(log[0][1],/截断/);assert.match(log[0][2],/finish_reason=length/);
 assert.doesNotMatch(JSON.stringify(log),/私人文字/);
 setResponse(()=>{throw new Error('API 503: private-token');});
 await api.pulse({role:'a',source:'background'});
 assert.equal(log.length,1);
});

test('perception never persists an echoed sticker filename as chat text',async()=>{
 const {api,c,setResponse}=run();
 setResponse(JSON.stringify({thought:'想打招呼',message:'你好[表情:missing_screenshot.jpg]'}));
 await api.pulse({role:'a',source:'background',at:1});
 assert.equal(c.msgs[0].content,'你好');
});
