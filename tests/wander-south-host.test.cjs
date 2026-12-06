const assert=require('node:assert/strict'), vm=require('node:vm'),fs=require('node:fs'),test=require('node:test');
const source=fs.readFileSync('app/src/main/assets/wander/street-host.js','utf8');
const token='d0b4ec99-eca2-4aea-9cc5-0c6c011eb822',port='d0b4ec99-eca2-4aea-9cc5-0c6c011eb823';
const body=()=>({type:'choose',id:1,interaction:'southlights',role:'r',session:'1764530034111-abcdef',voiceForeground:true,portId:port,stage:2,chapter:4,
 player:{node:'south_view_a',x:145.09,z:65.08},companion:{node:'south_view_b',x:143.48,z:65.08},
 south:{step:1,mask:0,selected:1},options:['wait','south0','south1','south2'].map(id=>({id,label:'do not trust host label'}))});
function harness(callback){
 const out=[],inbound=[],world={
  APP_INFO_MAP:{},desktopItems:[],handleAppClick(){},renderDesktop(){},chars:[{id:'r',name:'角色',memories:[]}],memEnsure(){},
  DB:{async set(){return true;}},activeApi:()=>({}),setTimeout,clearTimeout,AbortController,
  sendChatRaw:async(_,messages)=>{inbound.push(messages);return callback(messages);},
  PhoneNative:{postMessage:d=>out.push(JSON.parse(d).result)}
 };
 world.window=world;vm.runInNewContext(source,world);
 return {out,inbound,world,call:q=>world.__wanderRoleTurn(token,JSON.stringify(q))};
}
test('existing Xiao host receives actual south fact set and types a permitted opt-out',async()=>{
 const h=harness(()=>JSON.stringify({actionId:'wait',speech:'我想等等。'}));await h.call(body());
 assert.equal(h.out[0].actionId,'wait');
 assert.equal(h.out[0].voiceReceipt,token);
 const q=JSON.parse(h.inbound[0][1].content);
 assert.equal(q.south.playerSelected,2);assert.equal(q.south.desiredLamp,2);
 assert.deepEqual(q.options.map(o=>o.label),['这次先不接','A 接三号灯','B 接一号灯','C 接二号灯']);
});
test('rejects bad location and bad mask without asking the model',async()=>{
 const h=harness(()=>{throw Error('should not ask')});
 const at=body();at.player.x+=2;await h.call(at);
 const stale=body();stale.south.mask=4;await h.call(stale);
 assert.equal(h.inbound.length,0);
 assert(h.out.every(q=>q.error));
});
test('wrong action and delayed reply after host background do not get applied',async()=>{
 const p=harness(()=>JSON.stringify({actionId:'follow'}));await p.call(body());
 assert(p.out[0].error);
 let reply;const h=harness(()=>new Promise(r=>reply=r));
 const pending=h.call(body());h.world.__wanderVoiceLeave(port);
 reply(JSON.stringify({actionId:'south2',speech:'过期决定'}));await pending;
 assert.match(h.out[0].error,/已取消/);
});

test('native memory receipt is event-specific and writes only once for the participating character',async()=>{
 const h=harness(()=>JSON.stringify({actionId:'south0',speech:'我来接第三盏。'}));
 const q=body();q.south={step:3,mask:3,selected:2};await h.call(q);
 const receipt=h.out[0].receipt;assert.equal(receipt,token);
 const mem={type:'remember',role:'r',session:q.session,portId:port,voiceForeground:true,receipt,event:'first-lantern'};
 await h.call(mem);assert(h.out[1].error);assert.equal(h.world.chars[0].memories.length,0);
 mem.event='south-lights';await h.call(mem);await h.call(mem);
 assert(h.out[2].saved);assert(h.out[3].saved);assert.equal(h.world.chars[0].memories.length,1);
 assert.equal(h.world.chars[0].memories[0].id,'wander-south-lights');
});
test('old lantern keeps saving the original event, not a south event',async()=>{
 const h=harness(()=>JSON.stringify({actionId:'gate',speech:'我想去会合。'}));
 const q=body();delete q.interaction;q.chapter=3;q.options=[{id:'gate',label:'回到鸟居'}];await h.call(q);
 assert.equal(h.out[0].receipt,token);
 await h.call({type:'remember',role:'r',session:q.session,portId:port,voiceForeground:true,receipt:token,event:'first-lantern'});
 assert(h.out[1].saved);assert.equal(h.world.chars[0].memories[0].id,'wander-first-lantern');
});

const gameTalk=()=>({type:'gameChat',speaker:'companion',role:'r',session:'1764530034111-abcdef',portId:port,
 voiceForeground:true,message:'你看见了什么？',scene:'两人已走到同一间房。',recent:[],options:[]});
test('ordinary companion reply is heard only after an explicit request for that same line',async()=>{
 const h=harness(()=> '我看见了一张相框。');
 let audioRequests=0;
 h.world.DB.get=k=>k==='ttsConfig'?{key:'test-key',group:'test-group',voice:'test-voice'}:null;
 h.world.minimaxSpeak=async(words)=>{audioRequests++;assert.equal(words,'我看见了一张相框。');return 'blob:local-test';};
 h.world.URL={revokeObjectURL(){}};
 h.world.Audio=class{async play(){queueMicrotask(()=>this.onended?.());}pause(){} removeAttribute(){} load(){}};
 await h.call(gameTalk());
 assert.equal(h.out[0].voiceReceipt,token);assert.equal(audioRequests,0);assert.equal(h.inbound.length,1);
 const play={...gameTalk(),type:'listen',voiceReceipt:token};
 await h.call({...play,session:'1764530034112-other'});
 assert(h.out[1].error);assert.equal(audioRequests,0);
 await h.call(play);
 assert.equal(h.out[2].played,true);assert.equal(audioRequests,1);assert.equal(h.inbound.length,1);
 h.world.__wanderVoiceLeave(port);
 await h.call(play);assert(h.out[3].error);assert.equal(audioRequests,1);
});
test('a late companion reply after leaving does not issue a voice receipt',async()=>{
 let resolve;const h=harness(()=>new Promise(r=>resolve=r));
 const call=h.call(gameTalk());h.world.__wanderVoiceLeave(port);resolve('迟到的回复。');await call;
 assert.match(h.out[0].error,/已离开/);assert.equal(h.out[0].voiceReceipt,undefined);
});

test('a real meetup opens from a program event, never a fabricated user message',async()=>{
 const h=harness(()=> '你来啦，我们一起看看灯吧。');
 const q=gameTalk();delete q.message;q.arrival='street';
 await h.call({...q,arrival:'nonexistent'});assert(h.out[0].error);assert.equal(h.inbound.length,0);
 await h.call({...q,message:'假的玩家原话'});assert(h.out[1].error);assert.equal(h.inbound.length,0);
 await h.call(q);assert.equal(h.out[2].voiceReceipt,token);assert.equal(h.inbound.length,1);
 assert.equal(h.inbound[0].length,2);
 assert.match(h.inbound[0][1].content,/游戏程序事件（不是玩家发言）：两人实际会合于老街暖灯下/);
 assert.equal(h.out[2].speech,'你来啦，我们一起看看灯吧。');
});
