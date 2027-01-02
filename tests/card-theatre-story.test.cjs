const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('app/src/main/web-src/core/58-card-theatre.js','utf8');
function setup(){
 const requests=[],storage={},ctx=vm.createContext({
  console,setTimeout,clearTimeout,AbortController,activeApi:()=>({model:'mock'}),
  document:{addEventListener(){},getElementById(){return null}},
  DB:{get:(k,d)=>storage[k]??d,set:(k,v)=>{storage[k]=JSON.parse(JSON.stringify(v));return true}},
  window:{addEventListener(){},sendChat:async(cfg,mm,opts)=>{
   requests.push({mm,opts});return ctx.answer();
  }}
 });
 const run=s=>vm.runInContext(s,ctx);
 run(source);
 ctx.answer=()=> '["早期约定"]';
 storage.stageCardsV1=[{id:'cat',name:'猫',card:{persona:'角色'}}];
 const scene=run(`stgSafeRender=()=>{};stgShow=()=>{};globalThis.queueStory=stgQueueStory;stgQueueStory=()=>{};
  stgCurT=stgAll()[0];stgSess={id:'one',tid:'cat',msgs:Array.from({length:40},(_,i)=>({role:i%2?'me':'ai',text:'原文'+i}))}`);
 return {ctx,run,scene,requests,summary:()=>run('stgSummarizeStory(stgSess)')};
}
test('rolling summary survives reopening and coexists with verbatim recent messages',async()=>{
 const h=setup(),original=JSON.stringify(h.scene.msgs);
 await h.summary();
 assert.equal(h.scene.storyMemory.end,28);
 assert.equal(JSON.stringify(h.scene.msgs),original);
 assert.equal(h.requests[0].opts.auxiliary,true);
 h.scene.msgs.push(...Array.from({length:28},(_,i)=>({role:'me',text:'新增'+i})));
 h.ctx.answer=()=>'["早期约定","新的进展"]';
 await h.summary();
 const input=JSON.parse(h.requests[1].mm[1].content);
 assert.deepEqual(input.旧摘要,['早期约定']);
 assert.equal(input.新增片段[0][1],'原文28');
 h.ctx.answer=()=>'新回复';
 h.run('stgReadHist(0,"one");stgResume();stgAsk()');
 await new Promise(r=>setImmediate(r));
 const mm=h.requests[2].mm;
 assert.match(mm[0].content,/早期约定.*新的进展/);
 assert.equal(mm.at(-1).content,'新增27');
 assert.doesNotMatch(JSON.stringify(mm),/原文0/);
});
test('automatic context still sends all five long exchanges after a summary and reopening',async()=>{
 const h=setup(),input={value:'接下来呢？',style:{}};
 h.ctx.document.getElementById=id=>id==='stgInput'?input:null;
 const rows=Array.from({length:5},(_,i)=>[
  {role:'me',text:'第'+i+'轮的暗号是青石'},
  {role:'ai',text:'第'+i+'轮'+'雨'.repeat(1550),templateState:{detail:'长'.repeat(1300)}}
 ]).flat();
 h.scene.msgs=rows;
 await h.summary();
 assert.ok(h.scene.storyMemory.end>0);
 h.ctx.answer=()=>'收到';
 await h.run('stgReadHist(0,"one");stgResume();stgSend()');
 await new Promise(r=>setImmediate(r));
 const mm=h.requests[1].mm;
 assert.match(mm[0].content,/早期约定/);
 assert.equal(mm.at(-1).content,'接下来呢？');
 assert.equal(mm.length,12);
 rows.forEach((m,i)=>assert.equal(mm[i+1].content.split('\n\n')[0],m.text));
});
test('sending after a settings change restores 20, 30 or 40 complete rounds across the summary cursor',async()=>{
 for(const n of [20,30,40]){
  const h=setup(),fields={stgRounds:{value:String(n)},stgInput:{value:'这次行动',style:{}}};
  h.ctx.document.getElementById=id=>fields[id]||null;
  const rows=Array.from({length:50},(_,i)=>[
   {role:'me',text:'用户原话'+i},{role:'ai',text:'角色原话'+i,templateState:{detail:'长'.repeat(900)}}
  ]).flat();
  h.scene.msgs=[{role:'ai',text:'开场白'},...rows,{role:'sys',text:'系统通知'}];
  h.scene.storyMemory={end:91,offset:0,lines:['早期约定']};
  h.ctx.answer=()=>'本轮回复';
  await h.run('stgSaveRounds({})');
  await h.run('stgSend()');
  await new Promise(r=>setImmediate(r));
  const mm=h.requests[0].mm;
  assert.match(mm[0].content,/早期约定/);
  assert.deepEqual(Array.from(mm.slice(1,-1),m=>[m.role,m.content.split('\n\n')[0]]),
   rows.slice(-2*n).map(m=>[m.role==='me'?'user':'assistant',m.text]));
  assert.equal(mm.at(-1).content,'这次行动');
  assert.equal(h.scene.msgs.length,104);
  assert.equal(h.scene.msgs.at(-1).text,'本轮回复');
 }
});
test('failed saves and invalid AI output leave cursor unchanged',async()=>{
 const h=setup();
 h.ctx.answer=()=>'[]';await h.summary();assert.ok(!h.scene.storyMemory);
 h.ctx.answer=()=>'["摘要"]';h.run('DB.set=()=>false');await h.summary();assert.ok(!h.scene.storyMemory);
});
test('append while summarizing is preserved, edits and rewind invalidate affected memory only',async()=>{
 const h=setup();
 let finish;h.ctx.answer=()=>new Promise(r=>finish=r);
 const p=h.summary();await h.summary();assert.equal(h.requests.length,1);
 h.scene.msgs=[...h.scene.msgs,{role:'me',text:'新消息'}];
 finish('["约定"]');await p;
 assert.equal(h.scene.storyMemory.end,28);assert.equal(h.scene.msgs.at(-1).text,'新消息');
 for(const action of ['edit','delete','rewind']){
  assert.ok(!h.run(`stgChangedSession({session:stgSess,index:2,message:stgSess.msgs[2]},"${action}","改").storyMemory`));
 }
 assert.ok(h.run('stgChangedSession({session:stgSess,index:35,message:stgSess.msgs[35]},"delete").storyMemory'));
});
test('in-flight summary cannot revive a deleted event',async()=>{
 const h=setup();let finish;h.ctx.answer=()=>new Promise(r=>finish=r);
 const p=h.summary();h.scene.msgs=h.scene.msgs.slice(1);finish('["过时"]');await p;
 assert.ok(!h.scene.storyMemory);
});
test('oversized chapter is read incrementally through its ending',async()=>{
 const h=setup();h.scene.msgs[0].text='长'.repeat(6000)+'结尾';
 await h.summary();assert.equal(h.scene.storyMemory.offset,5400);
 await h.summary();assert.match(h.requests[1].mm[1].content,/结尾/);
 assert.ok(h.scene.storyMemory.end>0);
});
test('background scheduling skips short scenes and stops after two backfill batches',async()=>{
 const h=setup(),pending=[];h.run("stgQueueStory=queueStory");
 h.ctx.setTimeout=(fn,ms)=>{if(ms===1200)pending.push(fn);};
 const drain=async()=>{while(pending.length)await pending.shift()();};
 const rows=h.scene.msgs;
 h.scene.msgs=rows.slice(0,8);h.ctx.queueStory(h.scene);await drain();
 assert.equal(h.requests.length,0);
 h.scene.msgs=Array.from({length:200},(_,i)=>rows[i%40]);
 h.ctx.queueStory(h.scene);assert.equal(h.requests.length,0);await drain();
 assert.equal(h.requests.length,2);assert.equal(h.scene.storyMemory.end,96);
});
