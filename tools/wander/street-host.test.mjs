import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
const code=readFileSync(new URL('../../app/src/main/assets/wander/street-host.js',import.meta.url),'utf-8');
const ticket='1bc0df29-1835-4ec2-a1cb-5fc16208459a',portId='2bc0df29-1835-4ec2-a1cb-5fc16208459a',session='1700000000000-abcdef';
test('real XiaoAi host attributes only its issued receipt, awaits the existing store and does not call the model to remember',async()=>{
 const chars=[{id:'one',name:'A',memories:[]},{id:'two',name:'B',memories:[]}];
 let answer,turns=0,writes=0,writeAllowed=false;
 const ctx={
  APP_INFO_MAP:{},desktopItems:[{key:'wander_street'}],handleAppClick(){},renderDesktop(){},
  DB:{async set(key,roles,confirm){assert.equal(key,'chars');assert.equal(roles,chars);assert.equal(confirm,true);writes++;return writeAllowed;}},
  window:{PhoneNative:{postMessage(raw){answer=JSON.parse(raw).result;}}},
  chars,activeApi:()=>({}),memEnsure(){},buildSys:()=>'role',
  sendChatRaw:async()=>{turns++;return '{"actionId":"gate","speech":"去鸟居吧"}';},
  AbortController,setTimeout,clearTimeout,
 };
 vm.runInNewContext(code,ctx);
 const send=async data=>{answer=null;await ctx.window.__wanderRoleTurn(ticket,JSON.stringify({role:'one',session,portId,...data}));return answer;};
 const remember={type:'remember',event:'first-lantern',receipt:ticket};
 assert.match((await send(remember)).error,/回执/);
 assert.equal((await send({type:'choose',stage:2,chapter:3,options:[{id:'gate',label:'去鸟居'}]})).receipt,ticket);
 for(const wrong of [{role:'two'},{portId:ticket},{event:'other'},{receipt:portId},{session:'other'}]){
  assert.match((await send({...remember,...wrong})).error,/回执/);
 }
 assert.equal(writes,0);
 assert.match((await send(remember)).error,/没能保存/);
 assert.equal(chars[0].memories.length,0);
 writeAllowed=true;
 assert.equal((await send(remember)).saved,true);
 assert.equal((await send(remember)).saved,true);
 assert.equal(chars[0].memories.length,1);
 assert.equal(chars[1].memories.length,0);
 assert.equal(chars[0].memories[0].type,'game');
 assert.equal(turns,1);
});

test('voice uses the accepted line, selected original voice, explicit tap and lets a scene stop it',async()=>{
 const chars=[{id:'one',name:'A',voiceId:'own-voice'},{id:'two',name:'B',voiceId:'other-voice'}];
 const responses=[],released=[],samples=[],created=[];
 let turns=0,resolveSpeech;
 const fakeAudio=class {
  constructor(url){this.url=url;created.push(this);}
  async play(){this.started=true;}
  pause(){this.paused=true;}
  removeAttribute(){} load(){}
 };
 const ctx={
  APP_INFO_MAP:{},desktopItems:[{key:'wander_street'}],handleAppClick(){},renderDesktop(){},
  DB:{},chars,activeApi:()=>({}),buildSys:()=>'role',
  window:{PhoneNative:{postMessage(raw){responses.push(JSON.parse(raw));}},XaSpeechInput:{
   elevenConfig:()=>({voice:'global',model:'model'}),
   elevenSpeak:(words,profile)=>{samples.push({words,voice:profile.voice});return new Promise(r=>{resolveSpeech=r;});},
  }},
  sendChatRaw:async()=>{turns++;return '{"actionId":"gate","speech":"一起去鸟居吧"}';},
  AbortController,setTimeout,clearTimeout,Audio:fakeAudio,URL:{revokeObjectURL(url){released.push(url);}},
 };
 vm.runInNewContext(code,ctx);
 const send=(data,id=ticket)=>ctx.window.__wanderRoleTurn(id,JSON.stringify({role:'one',session,portId,voiceForeground:true,...data}));
 const choose={type:'choose',stage:2,chapter:3,options:[{id:'gate',label:'去鸟居'}]};
 await send(choose);
 const token=responses.at(-1).result.voiceReceipt;
 assert.equal(token,ticket);
 assert.equal(samples.length,0);
 const listen={type:'listen',voiceReceipt:token,text:'伪造文本'};
 for(const invalid of [{role:'two'},{portId:ticket},{session:'other'},{voiceReceipt:portId},{voiceForeground:false}]){
  await send({...listen,...invalid});
  assert.ok(responses.at(-1).result.error);
 }
 const pending=send(listen,portId);
 assert.deepEqual(samples,[{words:'一起去鸟居吧',voice:'own-voice'}]);
 resolveSpeech('blob:actual');
 await pending;assert.equal(created[0].started,true);
 assert.notEqual(responses.at(-1).result.played,true,'playing has not yet completed');
 created[0].onended();assert.equal(responses.at(-1).result.played,true);
 const second=send(listen,portId);
 ctx.window.__wanderVoiceLeave(portId);
 assert.equal(responses.at(-1).result.cancelled,true);
 resolveSpeech('blob:late');
 await second;
 assert.equal(created.length,1,'late response never starts playback');
 assert.deepEqual(released,['blob:actual','blob:late']);
 await send(listen);
 assert.ok(responses.at(-1).result.error,'background invalidates the old line');
 assert.equal(turns,1);
});

test('explicit handhold is one original role choice; invalid, stale or background invitations never call the model',async()=>{
 let last,modelTurns=0,choice='wait',defer=false,release,facts;
 const ctx={
  APP_INFO_MAP:{},desktopItems:[{key:'wander_street'}],handleAppClick(){},renderDesktop(){},
  DB:{},chars:[{id:'one',name:'A'}],activeApi:()=>({}),buildSys:()=>'role',
  window:{PhoneNative:{postMessage(raw){last=JSON.parse(raw).result;}}},
  sendChatRaw:async(cfg,turns)=>{modelTurns++;facts=JSON.parse(turns[1].content);assert(turns[0].content.includes('可拒绝'));if(defer)await new Promise(r=>{release=r;});return JSON.stringify({actionId:choice,speech:'自然回应'});},
  AbortController,setTimeout,clearTimeout,
 };
 vm.runInNewContext(code,ctx);
 const options=[{id:'holdhands',label:'愿意牵手'},{id:'wait',label:'暂时不牵手'}];
 const req={type:'choose',interaction:'handhold',role:'one',session,portId,stage:2,chapter:4,voiceForeground:true,options};
 const send=async(fields={})=>{last=null;await ctx.window.__wanderRoleTurn(ticket,JSON.stringify({...req,...fields}));return last;};
 for(const fields of [{session:'stale'},{voiceForeground:false},{chapter:3},{interaction:null},{options:[options[0],options[0]]}]){
  assert.match((await send(fields)).error,/牵手/);
 }
 assert.equal(modelTurns,0);
 assert.equal((await send()).actionId,'wait');
 choice='holdhands';
 const accepted=await send();assert.equal(accepted.actionId,'holdhands');
 assert.equal(accepted.receipt,undefined);
 assert.equal(modelTurns,2);
 choice='follow';assert.match((await send()).error,/可用的动作/);
 defer=true;choice='holdhands';const pending=send();
 await Promise.resolve();ctx.window.__wanderVoiceLeave(portId);release();
 assert.match((await pending).error,/已经取消/);
 defer=false;choice='walkhands';
 const strollOptions=[{id:'walkhands',label:'愿意牵手散步'},options[1]];
 const before=modelTurns;
 assert.match((await send({interaction:'handhold',options:strollOptions})).error,/牵手/);
 assert.match((await send({interaction:'handwalk',options})).error,/牵手/);
 assert.equal(modelTurns,before);
 assert.equal((await send({interaction:'handwalk',options:strollOptions})).actionId,'walkhands');
 assert.match(facts.interaction,/玩家带路/);
 assert.equal((await send({interaction:'handwalk',options:strollOptions,stage:0,chapter:-1,
  handLeader:'companion'})).actionId,'walkhands');
 assert.match(facts.interaction,/由你领着/);
 assert.match((await send({interaction:'handwalk',options:strollOptions,stage:0,chapter:-2})).error,/牵手/);
 assert.equal(modelTurns,before+2);
});

test('station choices reuse the original actor, keep scene facts fixed, and expire on leave',async()=>{
 let last,turns=0,facts,selected='wait',finishModel;
 const chars=[{id:'one',name:'A'},{id:'two',name:'B'}];
 const ctx={
  APP_INFO_MAP:{},desktopItems:[{key:'wander_street'}],handleAppClick(){},renderDesktop(){},
  DB:{async set(){throw Error('station must not write memories');}},chars,activeApi:()=>({}),buildSys:x=>'role:'+x.id,
  window:{PhoneNative:{postMessage(raw){last=JSON.parse(raw).result;}}},
  sendChatRaw:async(_cfg,msgs)=>{
   turns++;facts=JSON.parse(msgs[1].content);assert.match(msgs[0].content,/role:one/);
   if(selected==='defer')await new Promise(resolve=>{finishModel=resolve;});
   return JSON.stringify({actionId:selected==='defer'?'street':selected,speech:'我想先看看通道。'});
  },
  AbortController,setTimeout,clearTimeout,
 };
 vm.runInNewContext(code,ctx);
 const options=['wait','follow','street'].map(id=>({id,label:'不应传给模型的外来标签'}));
 const req={type:'choose',interaction:'station',stationPhase:'inspect',voiceForeground:true,
  role:'one',portId,session,stage:2,chapter:4,options};
 const send=async(fields={})=>{last=null;await ctx.window.__wanderRoleTurn(ticket,JSON.stringify({...req,...fields}));return last;};
 for(const bad of [{stage:1},{chapter:3},{voiceForeground:false},{session:'old'},{stationPhase:'open'},{options:[options[0],options[0],options[2]]}]){
   assert.match((await send(bad)).error,/站内路线/);
 }
 assert.equal(turns,0);
 assert.equal((await send()).actionId,'wait');
 assert.match(facts.interaction,/真正到达/);
 assert.ok(facts.options.every(o=>!o.label.includes('外来标签')));
 assert.equal(last.receipt,undefined);
 selected='street';
 const good=await send({stationPhase:'reunite'});
 assert.equal(good.actionId,'street');assert.match(facts.options[2].label,/西口外/);
 assert.equal(good.receipt,undefined);assert.equal(good.voiceReceipt,ticket);
 selected='gate';assert.match((await send()).error,/可用的动作/);
 selected='defer';
 const pending=send();await Promise.resolve();ctx.window.__wanderVoiceLeave(portId);finishModel();
 assert.match((await pending).error,/已取消/);assert.equal(turns,4);
});

test('tea choice is an explicit foreground invitation with fixed facts and no memory or extra model',async()=>{
 const chars=[{id:'one',name:'A'},{id:'two',name:'B'}];
 let last,facts,turns=0,selected='wait',resolve;
 const ctx={APP_INFO_MAP:{},desktopItems:[{key:'wander_street'}],handleAppClick(){},renderDesktop(){},
  window:{PhoneNative:{postMessage(raw){last=JSON.parse(raw).result;}}},DB:{},chars,
  activeApi:()=>({}),buildSys:r=>'original '+r.name+'.',
  sendChatRaw:async(_cfg,m)=>{turns++;assert.match(m[0].content,/original A/);
   facts=JSON.parse(m[1].content);if(selected==='defer')await new Promise(r=>{resolve=r;});
   return JSON.stringify({actionId:selected==='defer'?'teavisit':selected,speech:'等我走过来'});
  },
  AbortController,setTimeout,clearTimeout,
 };
 vm.runInNewContext(code,ctx);
 const options=[{id:'wait',label:'注入文字'},{id:'teavisit',label:'注入文字'}];
 const request={type:'choose',interaction:'tea',teaPhase:'visit',stage:2,chapter:4,voiceForeground:true,
  role:'one',session,portId,options,player:{node:'tea_player',x:-44,z:-2},companion:{node:'porch',x:-43,z:7}};
 const send=async patch=>{await ctx.window.__wanderRoleTurn(ticket,JSON.stringify({...request,...patch}));return last;};
 for(const bad of [{interaction:''},{teaPhase:'unknown'},{stage:0},{chapter:3},{voiceForeground:false},{session:'x'}, {player:{node:'h',x:501,z:0}},{options:[options[0],options[0]]}]){
  assert.match((await send(bad)).error,/茶间/);
 }
 assert.equal(turns,0);
 assert.equal((await send()).actionId,'wait');
 assert.match(facts.interaction,/相框旁/);
 assert.ok(facts.options.every(x=>!x.label.includes('注入文字')));
 assert.equal(last.receipt,undefined);
 selected='teavisit';
 assert.equal((await send()).actionId,'teavisit');assert.equal(last.voiceReceipt,ticket);
 selected='street';assert.match((await send()).error,/可用的动作/);
 selected='defer';
 const hold=send();await Promise.resolve();ctx.window.__wanderVoiceLeave(portId);resolve();
 assert.match((await hold).error,/取消/);
 assert.equal(turns,4);
});

test('a tea visit cannot authorize sitting; a separate foreground seat invitation can',async()=>{
 let outcome,calls=0,next='teaseat';
 const ctx={APP_INFO_MAP:{},desktopItems:[{key:'wander_street'}],handleAppClick(){},renderDesktop(){},
  window:{PhoneNative:{postMessage(m){outcome=JSON.parse(m).result;}}},DB:{},chars:[{id:'one',name:'A'}],
  activeApi:()=>({}),buildSys:()=>'same character',AbortController,setTimeout,clearTimeout,
  async sendChatRaw(_cfg,m){calls++;assert.match(m[0].content,/真实|实际/);return JSON.stringify({actionId:next,speech:'可以坐'});}};
 vm.runInNewContext(code,ctx);
 const location={node:'tea_player',x:-45,z:-2};
 const base={type:'choose',interaction:'tea',teaPhase:'seat',role:'one',session,portId,voiceForeground:true,stage:2,chapter:4,player:location,companion:location,options:[{id:'wait'},{id:'teaseat'}]};
 const send=async edits=>{await ctx.window.__wanderRoleTurn(ticket,JSON.stringify({...base,...edits}));return outcome;};
 assert.match((await send({teaPhase:'visit'})).error,/邀请/);
 assert.match((await send({voiceForeground:false})).error,/不合适/);
 assert.equal(calls,0);
 assert.equal((await send()).actionId,'teaseat');
 next='teavisit';assert.match((await send()).error,/可用/);
 next='wait';assert.equal((await send()).actionId,'wait');
 assert.equal(calls,3);
});

test('sharing tea requires distinct actual seat facts and a separate foreground role choice',async()=>{
 let result,calls=0,next='teacup',facts;
 const ctx={APP_INFO_MAP:{},desktopItems:[{key:'wander_street'}],handleAppClick(){},renderDesktop(){},
  window:{PhoneNative:{postMessage(m){result=JSON.parse(m).result;}}},DB:{},chars:[{id:'one',name:'A'}],
  activeApi:()=>({}),buildSys:()=>'same character',AbortController,setTimeout,clearTimeout,
  async sendChatRaw(_cfg,m){calls++;facts=JSON.parse(m[1].content);return JSON.stringify({actionId:next,speech:'可以喝茶'});}};
 vm.runInNewContext(code,ctx);
 const player={node:'tea_player_pad_ready',x:-45.27,z:-1.44},companion={node:'tea_companion_pad_ready',x:-43.31,z:-1.45};
 const req={type:'choose',interaction:'tea',teaPhase:'cup',role:'one',session,portId,voiceForeground:true,stage:2,chapter:4,player,companion,options:[{id:'wait'},{id:'teacup'}]};
 const send=async edits=>{await ctx.window.__wanderRoleTurn(ticket,JSON.stringify({...req,...edits}));return result;};
 for(const bad of [{player:companion},{teaPhase:'seat'},{companion:{...companion,x:-43.48}},{voiceForeground:false}]){
  assert.ok((await send(bad)).error);
 }
 assert.equal(calls,0);
 assert.equal((await send()).actionId,'teacup');
 assert.match(facts.interaction,/坐在茶桌两侧/);
 assert.equal(result.voiceReceipt,ticket);
 assert.equal(result.receipt,undefined);
 next='teaseat';assert.match((await send()).error,/可用/);
 next='wait';assert.equal((await send()).actionId,'wait');
 assert.equal(calls,3);
});

test('east square permits an original, foreground, context-bound role choice and does not return memory receipt',async()=>{
 let result,calls=0,batch,release,action='eastread';
 const ctx={APP_INFO_MAP:{},desktopItems:[{key:'wander_street'}],handleAppClick(){},renderDesktop(){},
  window:{PhoneNative:{postMessage(m){result=JSON.parse(m).result;}}},DB:{},chars:[{id:'one',name:'chosen'}],
  activeApi:()=>({}),buildSys:r=>'personality '+r.name,AbortController,setTimeout,clearTimeout,
  async sendChatRaw(_cfg,m){calls++;batch=m;if(action==='defer')await new Promise(r=>{release=r;});
   return JSON.stringify({actionId:action==='defer'?'eastread':action,speech:'那我往那边走。'});}};
 vm.runInNewContext(code,ctx);
 const req={type:'choose',interaction:'east',role:'one',session,portId,voiceForeground:true,stage:2,chapter:4,
  player:{node:'east_test_0_17',x:166.83,z:39.78},companion:{node:'metro_read_partner',x:135.93,z:16.98},
  options:[{id:'wait',label:'不应传给模型'},{id:'eastread',label:'不应传给模型'}]};
 const send=async edits=>{await ctx.window.__wanderRoleTurn(ticket,JSON.stringify({...req,...edits}));return result;};
 for(const bad of [{interaction:'station'},{voiceForeground:false},{stage:1},{companion:{...req.companion,x:2}},{options:[{id:'eastread'},{id:'eastread'}]}]){
  assert.match((await send(bad)).error,/东广场/);
 }
 assert.equal(calls,0);
 assert.equal((await send()).actionId,'eastread');assert.equal(calls,1);
 assert.match(batch[0].content,/personality chosen/);
 assert.match(JSON.parse(batch[1].content).interaction,/别提前说出记号/);
 assert.ok(JSON.parse(batch[1].content).options.every(x=>!x.label.includes('不应')));
 assert.equal(result.receipt,undefined);
 action='wait';assert.equal((await send()).actionId,'wait');
 action='street';assert.ok((await send()).error);
 action='defer';const busy=send();await Promise.resolve();ctx.window.__wanderVoiceLeave(portId);release();
 assert.match((await busy).error,/东广场选择已取消/);
});

test('real arcade role gets both visible rows, cannot press a missing key, and receives a finite choice',async()=>{
 let last,turns=0,facts,action='arc2';
 const ctx={APP_INFO_MAP:{},desktopItems:[{key:'wander_street'}],handleAppClick(){},renderDesktop(){},
  window:{PhoneNative:{postMessage(m){last=JSON.parse(m).result;}}},DB:{},chars:[{id:'one',name:'A'}],activeApi:()=>({}),buildSys:()=> 'same role',
  AbortController,setTimeout,clearTimeout,sendChatRaw:async(_cfg,m)=>{turns++;facts=JSON.parse(m[1].content);return JSON.stringify({actionId:action,speech:'按这一个。'});}};
 vm.runInNewContext(code,ctx);
 const req={type:'choose',interaction:'arcade',stage:2,chapter:4,voiceForeground:true,role:'one',portId,session,
  player:{node:'arcade_left_pad',x:176.72,z:44.04},companion:{node:'arcade_right_pad',x:176.75,z:46.13},
  arcade:{round:1,left:[0,1,2],right:[3,4,0],selected:0},
  options:['wait','arc0','arc1','arc2'].map(id=>({id,label:'外来标签'}))};
 const send=async defs=>{await ctx.window.__wanderRoleTurn(ticket,JSON.stringify({...req,...defs}));return last;};
 for(const defs of [{voiceForeground:false},{interaction:'east'},{companion:{...req.companion,x:175}},
  {arcade:{...req.arcade,right:[0,1,2]}},{arcade:{...req.arcade,selected:3}}])assert.ok((await send(defs)).error);
 assert.equal(turns,0);
 assert.equal((await send()).actionId,'arc2');assert.equal(facts.arcade.playerPressed,'月亮');
 assert.equal(facts.options[3].label,'月亮');assert.ok(facts.options.every(c=>c.label!=='外来标签'));assert.equal(last.receipt,undefined);
 action='arc9';assert.match((await send()).error,/当前可用/);
 action='wait';assert.equal((await send()).actionId,'wait');
});

test('free roaming asks the original role once, validates the listed routes and rejects a background reply',async()=>{
 let answer,calls=0,selected='roam0',finishTurn;
 const ctx={
  APP_INFO_MAP:{},desktopItems:[{key:'wander_street'}],handleAppClick(){},renderDesktop(){},
  DB:{},chars:[{id:'one',name:'A'}],activeApi:()=>({}),buildSys:()=>'existing character',
  window:{PhoneNative:{postMessage(raw){answer=JSON.parse(raw).result;}}},
  sendChatRaw:async(_cfg,messages)=>{
   calls++;
   assert.match(messages[0].content,/existing character.*[\s\S]*自由|existing character.*[\s\S]*由你自己决定/);
   const facts=JSON.parse(messages[1].content);
   assert.equal(facts.options[2].label,'走到鸟居（约12米）');
   assert.equal(facts.companion.node,'s7');
   if(finishTurn===null)await new Promise(resolve=>{finishTurn=resolve;});
   return JSON.stringify({actionId:selected,speech:'我去那边看看。'});
  },
  AbortController,setTimeout,clearTimeout,
 };
 vm.runInNewContext(code,ctx);
 const options=[{id:'wait',label:'歇一会儿'},{id:'follow',label:'同行'},{id:'roam0',label:'走到鸟居（约12米）'}];
 const data={type:'choose',interaction:'roam',role:'one',session,portId,stage:0,voiceForeground:true,
  player:{node:'n7',x:0,z:-2},companion:{node:'s7',x:0,z:2},options};
 const send=async changes=>{answer=null;await ctx.window.__wanderRoleTurn(ticket,JSON.stringify({...data,...changes}));return answer;};
 for(const invalid of [{voiceForeground:false},{options:[...options,options[2]]},{options:options.slice(1)},
  {player:{node:'n7',x:600,z:0}},{interaction:'station'}]){
  assert.ok((await send(invalid)).error);
 }
 assert.equal(calls,0);
 const result=await send();
 assert.equal(result.actionId,'roam0');assert.equal(result.voiceReceipt,ticket);assert.equal(result.receipt,undefined);
 selected='roam1';
 assert.match((await send()).error,/可用的动作/);
 selected='roam0';finishTurn=null;
 const pending=send();ctx.window.__wanderVoiceLeave(portId);finishTurn();
 assert.match((await pending).error,/已取消/);
 assert.equal(calls,3);
});

test('shared Wander API pick keeps provider credentials in the host and gives each speaker the right context',async()=>{
 let reply,stored,delay,hold=false;
 const configs=[{name:'Default',model:'default-model',url:'https://default.example',key:'default-secret'},
  {name:'Game',model:'game-model',url:'https://game.example',key:'game-secret'}];
 const calls=[];
 const ctx={
  APP_INFO_MAP:{},desktopItems:[{key:'wander_street'}],handleAppClick(){},renderDesktop(){},
  DB:{get:()=>stored??null,set(k,data){assert.equal(k,'wanderGameApi');stored=data;return true;}},
  window:{PhoneNative:{postMessage(raw){reply=JSON.parse(raw).result;}}},
  chars:[{id:'one',name:'不死川实弥'}],apis:configs,activeApi:()=>configs[0],buildSys:role=>'HOST ROLE '+role.name,
  async sendChatRaw(cfg,messages){
   calls.push({cfg,messages});
   if(hold)await new Promise(resolve=>{delay=resolve;});
   return {content:'这边聊。'}.content;
  },
  AbortController,setTimeout,clearTimeout,
 };
 vm.runInNewContext(code,ctx);
 const req={session,portId,voiceForeground:true};
 const send=async patch=>{reply=null;await ctx.window.__wanderRoleTurn(ticket,JSON.stringify({...req,...patch}));return reply;};
 const list=await send({type:'gameModels'});
 assert.equal(list.selected,'0');
 assert.equal(list.models[1].label,'Game · game-model');
 assert(!JSON.stringify(list).includes('secret'));
 assert.equal((await send({type:'setGameModel',model:'1'})).saved,true);
 assert.equal((await send({type:'gameModels'})).selected,'1');
 const chat={type:'gameChat',message:'你在忙吗？',scene:'老街',recent:[{role:'assistant',text:'等一下。'}]};
 assert.equal((await send({...chat,speaker:'resident',person:'xiaohua',persona:'服装科学生'})).speech,'这边聊。');
 assert.equal((await send({...chat,speaker:'companion',role:'one'})).speech,'这边聊。');
 assert(calls.every(c=>c.cfg===configs[1]));
 assert.match(calls[0].messages[0].content,/服装科/);
 assert(!calls[0].messages[0].content.includes('HOST ROLE'));
 assert.match(calls[1].messages[0].content,/不死川实弥/);
 assert.equal(calls[1].messages.at(-1).content,chat.message);
 assert.ok((await send({...chat,speaker:'resident',person:'xiaohua',persona:'服装科学生',voiceForeground:false})).error);
 hold=true;
 const stale=send({...chat,speaker:'companion',role:'one'});
 ctx.window.__wanderVoiceLeave(portId);delay();
 assert.match((await stale).error,/离开/);
 configs.pop();
 assert.ok((await send({...chat,speaker:'companion',role:'one'})).error);
 assert.equal(calls.length,3);
});

test('native-backed home meal uses a fixed offer and original role, and rejects stale foreground replies',async()=>{
 const chars=[{id:'cook',name:'Partner',memories:[]}];
 let result,answer={actionId:'homeMeal',speech:'我也想吃半份。'},resolve,hold=false,calls=0,last;
 const ctx={APP_INFO_MAP:{},desktopItems:[{key:'wander_street'}],handleAppClick(){},renderDesktop(){},DB:{},chars,
  window:{PhoneNative:{postMessage(raw){result=JSON.parse(raw).result;}}},
  buildSys:r=>{assert.equal(r,chars[0]);return 'CURRENT PERSON';},activeApi:()=>({}),
  sendChatRaw:async(_cfg,msgs)=>{calls++;last=msgs;
   if(hold)await new Promise(r=>{resolve=r;});
   return JSON.stringify(answer);},
  AbortController,setTimeout,clearTimeout};
 vm.runInNewContext(code,ctx);
 const req={type:'choose',interaction:'homeMeal',role:'cook',session,portId,voiceForeground:true,
  stage:2,chapter:4,mealChoice:'salmon',player:{node:'home_meal_you',x:-42.05,z:11.75},
  companion:{node:'river_hut_guest',x:-40.44,z:10.39},
  options:[{id:'wait',label:'untrusted label'},{id:'homeMeal',label:'untrusted label'}]};
 const send=async patch=>{await ctx.window.__wanderRoleTurn(ticket,JSON.stringify({...req,...patch}));return result;};
 for(const invalid of [
  {mealChoice:'invalid'},{voiceForeground:false},{chapter:3},{role:'missing'},
  {player:{node:'other',x:-42.05,z:11.75}},
  {companion:{node:'far',x:71,z:71}}, {interaction:'roam'}
 ])assert.ok((await send(invalid)).error,JSON.stringify(invalid));
 assert.equal(calls,0);
 assert.equal((await send({})).actionId,'homeMeal');
 assert.match(last[0].content,/CURRENT PERSON/);assert.match(last[1].content,/三文鱼饭团/);
 assert.doesNotMatch(last[1].content,/untrusted label/);assert.equal(chars[0].memories.length,0);
 answer={actionId:'wait',speech:'这次不吃。'};
 assert.equal((await send({})).actionId,'wait');
 hold=true;const late=send({});assert.equal(typeof resolve,'function');
 ctx.window.__wanderVoiceLeave(portId);resolve();
 assert.match((await late).error,/取消/);assert.equal(calls,3);
});

test('synced dialogue allows only offered navigation, preserves XiaoAi role identity and never trusts an old binding',async()=>{
 let answer,system,requests=0,reply='{"speech":"一起过去吧","actionId":"roam0"}';
 const chars=[{id:'one',name:'XiaoAi local role'}];
 const ctx={
  APP_INFO_MAP:{},desktopItems:[{key:'wander_street'}],handleAppClick(){},renderDesktop(){},
  DB:{},chars,activeApi:()=>({}),buildSys:role=>'local profile: '+role.name,
  window:{PhoneNative:{postMessage(raw){answer=JSON.parse(raw).result;}}},
  sendChatRaw:async(cfg,turns)=>{system=turns[0].content;requests++;return reply;},
  AbortController,setTimeout,clearTimeout,
 };
 vm.runInNewContext(code,ctx);
 const req={type:'gameChat',speaker:'companion',role:'one',message:'去哪',scene:'两人在街上',recent:[],session,portId,voiceForeground:true,
  options:[{id:'follow',label:'跟上玩家'},{id:'roam0',label:'走到茶间'}]};
 const send=async data=>{await ctx.window.__wanderRoleTurn(ticket,JSON.stringify({...req,...data}));return answer;};
 assert.deepEqual(await send(),{speech:'一起过去吧',actionId:'roam0',voiceReceipt:ticket});
 assert.match(system,/XiaoAi local role/);
 reply='{"speech":"先等等","actionId":"gate"}';
 assert.deepEqual(await send(),{speech:'先等等',voiceReceipt:ticket});
 const before=requests;
 assert.ok((await send({options:[{id:'gate',label:'旧动作'}]})).error);
 assert.ok((await send({speaker:'resident',person:'xiaoyan',persona:'旧街居民'})).error);
 assert.ok((await send({speaker:'resident',person:'xiaoyan',persona:'旧街居民',options:[],role:'deleted'})).error);
 assert.equal(requests,before);
 reply='你好。';
 assert.deepEqual(await send({speaker:'resident',person:'xiaoyan',persona:'旧街居民',options:[]}),{speech:'你好。'});
 assert.match(system,/XiaoAi local role/);
 assert.deepEqual(await send({speaker:'resident',person:'xiaoyan',persona:'旧街居民',role:null,options:[]}),{speech:'你好。'});
 assert.match(system,/旧街居民/);
});

test('each installed Hashira visitor and companion uses the matching profile; Sanemi uses the owner profile',async()=>{
 const profileCode=readFileSync(new URL('../../app/src/main/assets/wander/hashira-personas.js',import.meta.url),'utf8');
 const roster={
  obanai:['伊黑小芭内','鏑丸'],tengen:['宇髄天元','雏鹤'],giyu:['富冈义勇','锖兔'],
  gyomei:['悲鸣屿行冥','豆腐皮'],muichiro:['时透无一郎','有一郎'],
  kyojuro:['炼狱杏寿郎','瑠火'],mitsuri:['甘露寺蜜璃','伊黑小芭内'],shinobu:['蝴蝶忍','香奈惠'],
 };
 const chars=[{id:'mine',name:'不死川实弥',remark:'老公',setting:'USER SANEMI PROFILE'}];
 let answer,system,requests=0;
 const ctx={
  APP_INFO_MAP:{},desktopItems:[{key:'wander_street'}],handleAppClick(){},renderDesktop(){},
  DB:{},chars,activeApi:()=>({}),buildSys:role=>role.setting,
  window:{PhoneNative:{postMessage(raw){answer=JSON.parse(raw).result;}}},
  sendChatRaw:async(cfg,turns)=>{system=turns[0].content;requests++;return '你好。';},
  AbortController,setTimeout,clearTimeout,
 };
 vm.runInNewContext(profileCode,ctx);
 vm.runInNewContext(code,ctx);
 const send=async patch=>{
  answer=null;
  await ctx.window.__wanderRoleTurn(ticket,JSON.stringify({
   type:'gameChat',speaker:'visitor',message:'你好',scene:'老街',recent:[],
   session,portId,voiceForeground:true,hashiraAvailable:true,...patch,
  }));
  return answer;
 };
 assert.deepEqual(Object.keys(ctx.window.WanderHashiraProfiles).sort(),Object.keys(roster).sort());
 for(const [model,[name,detail]] of Object.entries(roster)){
  const id='hashira_'+model;
  assert.equal((await send({person:id,persona:'UNTRUSTED PROFILE'})).speech,'你好。');
  assert.ok(system.startsWith('你在扮演「'+name+'」'),id);
  assert.ok(system.includes(detail),id);
  assert.doesNotMatch(system,/UNTRUSTED PROFILE|USER SANEMI PROFILE/);
  assert.equal((await send({type:'roster',hashiraCompanion:model})).defaultRole,id);
  assert.equal((await send({speaker:'companion',hashiraCompanion:model,role:id})).speech,'你好。');
  assert.ok(system.startsWith('你在扮演「'+name+'」'),id);
  assert.ok((await send({speaker:'companion',hashiraCompanion:model,role:'mine'})).error);
 }
 assert.equal((await send({type:'roster',hashiraCompanion:'sanemi'})).suggestedRole,'mine');
 assert.equal((await send({person:'hashira_sanemi'})).speech,'你好。');
 assert.match(system,/USER SANEMI PROFILE/);
 const before=requests;
 assert.match((await send({person:'hashira_sanemi',role:'removed'})).error,/绑定/);
 assert.ok((await send({person:'hashira_giyu',hashiraAvailable:false})).error);
 assert.ok((await send({person:'hashira_missing'})).error);
 assert.equal(requests,before);
 assert.equal(chars.length,1);
});

test('all saved game APIs are listed, using the app default when no model was named, without exposing provider details',async()=>{
 let reply,stored=null,sent=null;
 const configs=[
  {name:'First',model:'named-model',url:'https://first.invalid',key:'first-secret'},
  {name:'Second',url:'https://second.invalid',key:'second-secret'},
  {name:'Third',model:'other-model',url:'https://third.invalid',key:'third-secret'},
  {name:'Needs key',model:'not-ready',url:'https://fourth.invalid',key:' '},
 ];
 const ctx={
  APP_INFO_MAP:{},desktopItems:[{key:'wander_street'}],handleAppClick(){},renderDesktop(){},
  DB:{get:()=>stored,set:(k,row)=>{stored=row;return true;}},
  window:{PhoneNative:{postMessage(raw){reply=JSON.parse(raw).result;}}},
  chars:[{id:'one',name:'本机角色'}],apis:configs,activeApi:()=>configs[0],buildSys:()=> 'original role',
  async sendChatRaw(cfg){sent=cfg;return '在街角等你。';},
  AbortController,setTimeout,clearTimeout,
 };
 vm.runInNewContext(code,ctx);
 const req={session,portId,voiceForeground:true};
 const send=async patch=>{reply=null;await ctx.window.__wanderRoleTurn(ticket,JSON.stringify({...req,...patch}));return reply;};
 const list=await send({type:'gameModels'});
 assert.deepEqual(list.models.map(m=>m.id),['0','1','2','3']);
 assert.match(list.models[1].label,/应用默认模型/);
 assert.equal(list.models[3].disabled,true);
 assert.doesNotMatch(JSON.stringify(list),/secret|https:/);
 assert.ok((await send({type:'setGameModel',model:'3'})).error);
 assert.equal(stored,null);
 assert.equal(sent,null);
 assert.equal((await send({type:'setGameModel',model:'1'})).saved,true);
 assert.equal((await send({type:'gameModels'})).selected,'1');
 assert.equal((await send({type:'gameChat',speaker:'companion',role:'one',message:'你在哪？',scene:'老街',recent:[]})).speech,'在街角等你。');
 assert.equal(sent,configs[1]);
 configs.splice(0,1);
 assert.equal((await send({type:'gameModels'})).selected,'0','reordering a uniquely named API keeps the correct credential source');
});

test('the original companion gets one real indoor-arrival opening, not an imagined player message',async()=>{
 let result, calls=[];
 const ctx={APP_INFO_MAP:{},desktopItems:[{key:'wander_street'}],handleAppClick(){},renderDesktop(){},
  window:{PhoneNative:{postMessage(raw){result=JSON.parse(raw).result;}}},DB:{},
  chars:[{id:'one',name:'A'},{id:'two',name:'B'}],activeApi:()=>({}),buildSys:r=>'role:'+r.id,
  sendChatRaw:async(_cfg,turns)=>{calls.push(turns);return '你进来啦。';},AbortController,setTimeout,clearTimeout};
 vm.runInNewContext(code,ctx);
 const send=async(fields={})=>{result=null;await ctx.window.__wanderRoleTurn(ticket,JSON.stringify({
  type:'gameChat',speaker:'companion',role:'one',session,portId,voiceForeground:true,
  arrival:'teahouse',scene:'室内，难得清静',recent:[],...fields}));return result;};
 for(const bad of [{arrival:'other-room'},{message:'伪造玩家的新话'},{voiceForeground:false},{role:'missing'}]){
  assert.ok((await send(bad)).error);
 }
 assert.equal(calls.length,0);
 const opening=await send();
 assert.equal(opening.speech,'你进来啦。');
 assert.equal(opening.voiceReceipt,ticket);
 assert.equal(calls.length,1);
 assert.match(calls[0][0].content,/role:one/);
 assert.match(calls[0][1].content,/两人实际会合于西边茶间/);
 assert.equal(calls[0].length,2);
});

test('leaving the same game window aborts outstanding text without affecting a different window',async()=>{
 const results=[],calls=[],timeouts=new Set();
 const ctx={
  APP_INFO_MAP:{},desktopItems:[{key:'wander_street'}],handleAppClick(){},renderDesktop(){},
  DB:{},chars:[{id:'one',name:'A'}],activeApi:()=>({url:'https://game.invalid',key:'stub',model:'stub'}),
  buildSys:()=>'same role',
  window:{PhoneNative:{postMessage(raw){results.push(JSON.parse(raw));}}},
  sendChatRaw:(_cfg,_prompt,{signal})=>new Promise((resolve,reject)=>{
   calls.push({signal,resolve});signal.addEventListener('abort',()=>reject(new Error('aborted')),{once:true});
  }),AbortController,setTimeout(fn){timeouts.add(fn);return fn;},clearTimeout(fn){timeouts.delete(fn);},
 };
 vm.runInNewContext(code,ctx);
 const send=(id=ticket,port=portId)=>ctx.window.__wanderRoleTurn(id,JSON.stringify({
  type:'gameChat',speaker:'companion',role:'one',session,portId:port,voiceForeground:true,
  message:'在吗',scene:'河畔',recent:[],
 }));
 const p=send();assert.equal(calls.length,1);
 ctx.window.__wanderVoiceLeave(ticket);assert.equal(calls[0].signal.aborted,false);
 calls[0].resolve('我在这里。');await p;
 assert.equal(results.at(-1).result.speech,'我在这里。');
 const abandoned=send(ticket);
 ctx.window.__wanderVoiceLeave(portId);
 const stopped=calls[1].signal.aborted;
 if(!stopped)calls[1].resolve('这句不该展示');
 await abandoned;assert.equal(stopped,true);
 assert.match(results.at(-1).result.error,/已离开/);
 assert.equal(results.at(-1).result.voiceReceipt,undefined);
 const current=send(portId,ticket);
 assert.equal(calls.length,3);
 calls[2].resolve('这边风挺凉。');await current;
 assert.equal(results.at(-1).result.speech,'这边风挺凉。');
 assert.equal(timeouts.size,0);
 const slow=send();
 assert.equal(calls.length,4);
 for(const timeOut of timeouts)timeOut();
 await slow;
 assert.equal(calls[3].signal.aborted,true);
 assert.match(results.at(-1).result.error,/超时/);
 assert.equal(timeouts.size,0);
});

test('native-backed cottage listening uses a fixed offer and original role, and rejects stale foreground replies',async()=>{
 const chars=[{id:'cook',name:'Partner',memories:[]}];
 let result,answer={actionId:'homeListen',speech:'这张我也想听。'},resolve,hold=false,calls=0,last;
 const ctx={APP_INFO_MAP:{},desktopItems:[{key:'wander_street'}],handleAppClick(){},renderDesktop(){},DB:{},chars,
  window:{PhoneNative:{postMessage(raw){result=JSON.parse(raw).result;}}},
  buildSys:r=>{assert.equal(r,chars[0]);return 'CURRENT PERSON';},activeApi:()=>({}),
  sendChatRaw:async(_cfg,msgs)=>{calls++;last=msgs;
   if(hold)await new Promise(r=>{resolve=r;});
   return JSON.stringify(answer);},
  AbortController,setTimeout,clearTimeout};
 vm.runInNewContext(code,ctx);
 const req={type:'choose',interaction:'homeListen',role:'cook',session,portId,voiceForeground:true,
  stage:2,chapter:4,track:'train',player:{node:'river_hut_switch',x:-41.44,y:.05,z:11.49},
  companion:{node:'river_hut_guest',x:-40.44,y:.05,z:10.39},
  options:[{id:'wait',label:'untrusted label'},{id:'homeListen',label:'untrusted label'}]};
 const send=async patch=>{await ctx.window.__wanderRoleTurn(ticket,JSON.stringify({...req,...patch}));return result;};
 for(const invalid of [
  {track:'invalid'},{voiceForeground:false},{chapter:3},{role:'missing'},
  {player:{node:'other',x:-41.44,y:1.0,z:11.49}},
  {companion:{node:'far',x:71,z:71}}, {interaction:'roam'}, {options:[{id:'wait'},{id:'follow'}]}, {companion:{node:'bedroom_door',x:-38.95,y:.05,z:10.40}}
 ])assert.ok((await send(invalid)).error,JSON.stringify(invalid));
 assert.equal(calls,0);
 assert.equal((await send({})).actionId,'homeListen');
 assert.match(last[0].content,/CURRENT PERSON/);assert.match(last[1].content,/末班之前/);
 assert.doesNotMatch(last[1].content,/untrusted label/);assert.equal(chars[0].memories.length,0);
 answer={actionId:'wait',speech:'这次先不听。'};
 assert.equal((await send({})).actionId,'wait');
 hold=true;const late=send({});assert.equal(typeof resolve,'function');
 ctx.window.__wanderVoiceLeave(portId);resolve();
 assert.match((await late).error,/取消/);assert.equal(calls,3);
});


test('bedroom scene opening is grounded in two in-room bodies, no invented user message',async()=>{
 let last,turns=0,transcript;
 const ctx={APP_INFO_MAP:{},desktopItems:[{key:'wander_street'}],handleAppClick(){},renderDesktop(){},
  DB:{},chars:[{id:'one',name:'A'}],activeApi:()=>({}),buildSys:()=>'role',
  window:{PhoneNative:{postMessage(raw){last=JSON.parse(raw).result;}}},
  sendChatRaw:async(_cfg,messages)=>{turns++;transcript=messages;return '窗边还留着一点光。';},
  AbortController,setTimeout,clearTimeout};
 vm.runInNewContext(code,ctx);
 const positions={player:{x:-37.45,y:.05,z:9.96},companion:{x:-36.31,y:.05,z:10.96}};
 const req={type:'gameChat',speaker:'companion',arrival:'bedroom',role:'one',session,portId,voiceForeground:true,positions,recent:[],scene:'窗帘合着。'};
 const send=async(extra)=>{await ctx.window.__wanderRoleTurn(ticket,JSON.stringify({...req,...extra}));return last;};
 for(const invalid of [{positions:{}},{positions:{...positions,companion:{x:-40,y:.05,z:9.96}}},
    {voiceForeground:false},{meetingInvitationId:ticket},{message:'伪造开场'}]){
  assert.ok((await send(invalid)).error);
 }
 assert.equal(turns,0);
 assert.equal((await send({})).speech,'窗边还留着一点光。');
 assert.equal(turns,1);
 assert.equal(transcript.length,2);
 assert.match(transcript[1].content,/不是玩家发言.*窗帘合着/);
});

test('河畔短舞只接受当前站位、明确邀请和本人的选择，不建立记忆回执',async()=>{
 const chars=[{id:'one',name:'A',memories:[]}];let result, turns=0, reply='wait', hold;
 const ctx={APP_INFO_MAP:{},desktopItems:[{key:'wander_street'}],handleAppClick(){},renderDesktop(){},DB:{},chars,
  activeApi:()=>({}),buildSys:()=>'原角色人设',AbortController,setTimeout,clearTimeout,
  window:{PhoneNative:{postMessage(raw){result=JSON.parse(raw).result;}}},
  async sendChatRaw(_,messages){
   turns++;assert.match(messages[0].content,/原角色人设/);
   const facts=JSON.parse(messages[1].content);
   assert.equal(facts.options[1].id,'riverduet');assert.match(facts.interaction,/河畔/);
   const choice=reply==='pending'?await new Promise(r=>{hold=r;}):reply;
   return JSON.stringify({actionId:choice,speech:'短舞试验'});
  }};
 vm.runInNewContext(code,ctx);
 const input={type:'choose',interaction:'riverduet',role:'one',session,portId,voiceForeground:true,stage:2,chapter:4,
  player:{node:'river_jog_you_finish',x:-45.76,y:.05,z:29.2},companion:{node:'river_path_3',x:-46.7,y:.05,z:30},
  options:[{id:'wait',label:'乱写的标签'},{id:'riverduet',label:'会被宿主替换'}]};
 const send=async data=>{result=null;await ctx.window.__wanderRoleTurn(ticket,JSON.stringify({...input,...data}));return result;};
 for(const wrong of [{voiceForeground:false},{interaction:'roam'},{chapter:3},{player:{...input.player,z:34}},
  {companion:{...input.companion,y:.9}},{options:[input.options[0],input.options[0]]}]){
  assert.equal(typeof (await send(wrong)).error,'string');
 }
 assert.equal(turns,0);
 assert.equal((await send({})).actionId,'wait');
 reply='riverduet';assert.equal((await send({})).receipt,undefined);assert.equal(result.actionId,'riverduet');
 reply='pending';const inflight=send({});assert(hold);ctx.window.__wanderVoiceLeave(portId);hold('riverduet');
 assert.match((await inflight).error,/取消/);assert.equal(chars[0].memories.length,0);
});

test('mouth tone reads actual audio time, emits silence without finishing, and stops on leave',async()=>{
 const outputs=[],timers=new Map();let count=0,playing;
 const voice=new Float32Array(3200);
 voice.fill(.22,640,1920);
 class Offline {async decodeAudioData(){return {length:voice.length,duration:.2,sampleRate:16000,getChannelData:()=>voice};}}
 class Audio{constructor(){playing=this;this.paused=true;this.ended=false;this.readyState=4;this.currentTime=0;}
  async play(){this.paused=false;}pause(){this.paused=true;}removeAttribute(){}load(){}
 }
 const chars=[{id:'one',name:'A',voiceId:'one-voice'}];
 const ctx={APP_INFO_MAP:{},desktopItems:[{key:'wander_street'}],handleAppClick(){},renderDesktop(){},
  chars,activeApi:()=>({}),buildSys:()=>'role',DB:{},sendChatRaw:async()=>'{"actionId":"gate","speech":"一起去吧"}',
  setTimeout(fn,ms){timers.set(++count,{fn,ms});return count;},clearTimeout(id){timers.delete(id);},
  fetch:async()=>({blob:async()=>({size:120,arrayBuffer:async()=>new ArrayBuffer(120)})}),
  AbortController,Audio,URL:{revokeObjectURL(){}},
  window:{OfflineAudioContext:Offline,PhoneNative:{postMessage(raw){outputs.push(JSON.parse(raw).result);}},
   XaSpeechInput:{elevenConfig:()=>({voice:'default'}),elevenSpeak:async()=>'blob:valid'}}};
 vm.runInNewContext(code,ctx);
 const send=(data,id=ticket)=>ctx.window.__wanderRoleTurn(id,JSON.stringify({role:'one',session,portId,voiceForeground:true,...data}));
 await send({type:'choose',stage:2,chapter:3,options:[{id:'gate',label:'去鸟居'}]});
 await send({type:'listen',voiceReceipt:outputs.at(-1).voiceReceipt,mouthSync:true},portId);
 for(let i=0;i<12;i++)await Promise.resolve();
 assert(!outputs.some(x=>x.kind==='voiceLevel'),'playing with unadvanced clock cannot animate');
 const tick=ms=>{playing.currentTime=ms*.001;const [k,v]=[...timers.entries()].find(([,v])=>v.ms===80);timers.delete(k);v.fn();};
 tick(70);assert(outputs.at(-1).level>.67);
 tick(168);assert.equal(outputs.at(-1).level,0);
 assert(!outputs.at(-1).played);
 ctx.window.__wanderVoiceLeave(portId);
 assert(outputs.at(-1).cancelled);assert.equal(timers.size,0);
});

test('same role turn can choose a visible gesture without speech or a new model invocation',async()=>{
 const chars=[{id:'one',name:'A'}];let response,choice={speech:'',visual:'wave'},calls=0,req;
 const ctx={APP_INFO_MAP:{},desktopItems:[{key:'wander_street'}],handleAppClick(){},renderDesktop(){},DB:{},chars,
  window:{PhoneNative:{postMessage(raw){response=JSON.parse(raw).result;}}},activeApi:()=>({}),
  buildSys:r=>{assert.equal(r,chars[0]);return 'CURRENT PERSON';},
  sendChatRaw:async(_,m)=>{calls++;req=m;return JSON.stringify(choice);},AbortController,setTimeout,clearTimeout};
 vm.runInNewContext(code,ctx);
 const chat={type:'gameChat',speaker:'companion',role:'one',session,portId,voiceForeground:true,scene:'河边',recent:[],message:'你好',visuals:['wave','sad']};
 const send=async()=>{await ctx.window.__wanderRoleTurn(ticket,JSON.stringify(chat));return response;};
 const silent=await send();
 assert.equal(silent.visual,'wave');assert.equal(silent.speech,'');assert(!silent.voiceReceipt);
 assert.match(req[1].content,/挥手招呼/);assert.doesNotMatch(req[1].content,/轻轻微笑/);
 choice={speech:'嗯',visual:'smile'};const noFake=await send();assert.equal(noFake.speech,'嗯');assert.equal(noFake.visual,undefined);
 choice={speech:'我先歇一会儿。',visual:'sad'};assert.equal((await send()).visual,'sad');
 choice={speech:'看看河面吧。'};assert.equal((await send()).visual,undefined);
 choice={speech:'',visual:null,actionId:null};const quiet=await send();assert.equal(quiet.quiet,true);assert(!quiet.voiceReceipt);
 assert.equal(calls,5);
 chat.visuals=['wave','smile','sad','nod','curious'];
 choice={speech:'',visual:'curious'};
 assert.equal((await send()).visual,'curious');
 assert.match(req[1].content,/扬眉、略偏头/);
 choice={speech:'',visual:'nod'};
 assert.equal((await send()).visual,'nod');
 assert.equal(calls,7);
});
