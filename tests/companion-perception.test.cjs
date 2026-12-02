const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../app/src/main/assets/companion-perception.js'),'utf8');
function run(){
 const c={id:'a',name:'A',msgs:[]},other={id:'b',name:'B',msgs:[]};
 let state={ok:true,enabled:true,role:'a',sharing:false,session:'',revision:1,awake:true,fast:false,sleep:120};
 let response='{"thought":"在想事情","message":""}',calls=[],adjustments=[];
 const window={xaPerceptionRpc:async(action,args)=>{if(action==='perception_adjust'){adjustments.push(args);state={...state,awake:args.mode!=='sleep',fast:args.mode==='fast'};}return {...state}},addEventListener(){}};
 const context={window,chars:[c,other],document:{readyState:'loading',addEventListener(){},getElementById(){return null}},activeApi:()=>({}),buildChatHist:()=>[],buildSys:x=>'role '+x.name,sendChatRaw:async(cfg,msgs)=>{calls.push(msgs);return response},AbortController,setTimeout,clearTimeout,xaSanitize:s=>s,save(){},chatVisible:()=>false,renderChars(){},renderContacts(){},console,Date};
 vm.runInNewContext(source,context);
 return {c,other,calls,adjustments,api:window.XaPerception,setState:x=>state={...state,...x},setResponse:x=>response=x};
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

test('five-minute and one-minute continuation are role choices without duration limits',async()=>{
 const {api,adjustments,setResponse}=run();
 for(const mode of ['fast','fast','normal','sleep']){
  setResponse(JSON.stringify({thought:'根据情况选择',message:'',schedule:{mode}}));
  await api.pulse({role:'a',source:'background',at:1});
 }
 assert.deepEqual(adjustments.map(a=>a.mode),['fast','fast','normal','sleep']);
 assert.ok(adjustments.every(a=>a.role==='a'&&a.revision===1&&!('durationMinutes' in a)));
});
test('ordinary chat shares the same schedule and strips internal markers',async()=>{
 const {api,c,adjustments}=run();
 await api.sync();
 const ctx=await api.chatContext(c);
 assert.ok(ctx);
 const reply=await api.chatResult(c,'我陪着你\n[XA_PERCEPTION:fast]',ctx);
 assert.equal(reply,'我陪着你');
 assert.equal(adjustments[0].mode,'fast');
 assert.ok(!('durationMinutes' in adjustments[0]));
});
test('native timer prompts again rather than automatically ending an awake or high-frequency session',()=>{
 const java=fs.readFileSync(require.resolve('../app/src/main/java/com/xiaoai/phone/CompanionPulseService.java'),'utf8');
 assert.match(java,/FAST_PULSE=60000L/);
 assert.match(java,/PULSE=300000L/);
 assert.doesNotMatch(java,/awakeUntil|fastUntil|DEFAULT_AWAKE|durationMinutes/);
 assert.match(java,/if\(awake&&t>=nextPulse\)\{roleDue=true;nextPulse=t\+\(fast\?FAST_PULSE:PULSE\);\}/);
});
