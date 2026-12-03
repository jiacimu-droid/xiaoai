const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../app/src/main/web-src/core/28-memory.js'),'utf8');
function setup(reply){
 const requests=[];
 const context={activeApi:()=>({}),sendChat:(cfg,msgs,opts)=>{requests.push({msgs,opts});return reply();},save(){},document:{hidden:true},toast(){},console:{warn(){}},Date};
 vm.runInNewContext(source,context);
 const c={name:'A',memEvery:2,lastMemAt:0,memories:[],msgs:['一','二','三','四'].map(content=>({role:'u',type:'text',content}))};
 return {c,requests,run:()=>context.maybeSummarize(c)};
}
test('memory summarizes the exact pending range, even when new messages arrive in flight',async()=>{
 let finish;
 const h=setup(()=>new Promise(r=>{finish=r;}));
 const p=h.run();await Promise.resolve();
 h.c.msgs.push({role:'u',type:'text',content:'五'});
 finish('- 記住前兩條');await p;
 assert.equal(h.c.lastMemAt,2);
 assert.equal(h.c.memories.length,1);
 assert.match(h.requests[0].msgs[1].content,/我：一\n我：二/);
 assert.doesNotMatch(h.requests[0].msgs[1].content,/我：三/);
 assert.equal(h.requests[0].opts.auxiliary,true);
});
test('invalid or empty output never advances the summary cursor',async()=>{
 const h=setup(async()=> '');
 await h.run();
 assert.equal(h.c.lastMemAt,0);
 assert.equal(h.c.memories.length,0);
});
test('a legacy persisted busy flag cannot block memory forever',async()=>{
 const h=setup(async()=> '- 新記憶');
 h.c.__memBusy=true;
 await h.run();
 assert.equal(h.c.lastMemAt,2);
 assert.equal(h.c.__memBusy,undefined);
});
test('known facts are deduplicated; explicit NONE still completes the batch',async()=>{
 let answer='- 舊記憶\n- 新記憶';
 const h=setup(async()=>answer);
 h.c.memories.push({text:'舊記憶'});
 await h.run();
 assert.equal(h.c.memories.length,2);
 answer='NONE';await h.run();
 assert.equal(h.c.lastMemAt,4);
 assert.equal(h.c.memories.length,2);
});
