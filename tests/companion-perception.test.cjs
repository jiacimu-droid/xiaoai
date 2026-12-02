const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../app/src/main/assets/companion-perception.js'),'utf8');
function run(){
 const c={id:'a',name:'A',msgs:[]},other={id:'b',name:'B',msgs:[]};
 let state={ok:true,enabled:true,role:'a',sharing:false,session:''};
 let response='{"thought":"在想事情","message":""}',calls=[];
 const window={xaPerceptionRpc:async()=>({...state}),addEventListener(){}};
 const context={window,chars:[c,other],document:{readyState:'loading',addEventListener(){},getElementById(){return null}},activeApi:()=>({}),buildChatHist:()=>[],buildSys:x=>'role '+x.name,sendChatRaw:async(cfg,msgs)=>{calls.push(msgs);return response},AbortController,setTimeout,clearTimeout,xaSanitize:s=>s,save(){},chatVisible:()=>false,renderChars(){},renderContacts(){},console,Date};
 vm.runInNewContext(source,context);
 return {c,other,calls,api:window.XaPerception,setState:x=>state={...state,...x},setResponse:x=>response=x};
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
