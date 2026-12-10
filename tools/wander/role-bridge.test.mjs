import test from 'node:test';
import {createWanderConversationHistory,createWanderDrafts,mountGameConversations,wanderConversationText} from './game-conversations.mjs';
import assert from 'node:assert/strict';
import {roleOptions,enactRoleChoice,makeRoleRequests} from './role-bridge.mjs';
test('only actual stage destinations are offered and old model outputs are ignored',()=>{
 const nodes=['n9','s5','s12','new','end'].map(id=>({id}));
 const options=roleOptions(1,nodes,[{id:'new'},{id:'end'}]);
 assert.deepEqual(options.map(x=>x.id),['wait','follow','gate']);
 let accepted=[];const sim={command:(role,cmd)=>{accepted.push([role,cmd]);return cmd.node==='s12';}};
 assert.equal(enactRoleChoice(sim,{actionId:'west'},options),null);
 assert.equal(enactRoleChoice(sim,{actionId:'arbitrary_network_action'},options),null);
 assert.equal(enactRoleChoice(sim,{actionId:'gate'},options).node,'s12');
 assert.deepEqual(accepted,[['companion',{type:'move',node:'s12'}]]);
});
test('responses correlate with one request; errors and late replies do not become actions',async()=>{
 let sent;const t={postMessage:v=>sent=JSON.parse(v)};const p=makeRoleRequests(t,50);
 const promise=p.call({type:'choose'});
 t.onmessage({data:JSON.stringify({id:sent.id+1,actionId:'wait'})});
 t.onmessage({data:JSON.stringify({id:sent.id,error:'No role'})});
 await assert.rejects(promise,/No role/);
 const next=p.call({type:'roster'});t.onmessage({data:JSON.stringify({id:sent.id,roles:[]})});
 assert.deepEqual((await next).roles,[]);p.close();
});

test('the real role sees the cooperative stop rather than the occupied player clue spot',()=>{
 const nodes=['n12','s12','newstreet_0','newstreet_22','newstreet_24'].map(id=>({id}));
 const options=roleOptions(2,nodes,[{id:'newstreet_0'},{id:'newstreet_24'}],2);
 assert.equal(options.find(x=>x.id==='end').node,'newstreet_22');
 assert.equal(roleOptions(2,nodes,[],3).find(x=>x.id==='gate').node,'s12');
});

test('a closed Wander draft stays with its exact speaker, not their visible name or other drafts',()=>{
 const d=createWanderDrafts(),a='companion:a',b='companion:b',resident='resident:a';
 d.park(a,'  下一句话  ');
 assert.equal(d.take(b),'');assert.equal(d.take(resident),'');
 assert.equal(d.take(a),'  下一句话  ');assert.equal(d.take(a),'');
});
test('closing an in-flight turn does not restore the submitted text, but preserves newly typed words',()=>{
 const d=createWanderDrafts(),key='companion:a';
 d.park(key,' 已经发送 ','已经发送');
 assert.equal(d.take(key),'');
 d.park(key,'接下来想说','已经发送');
 assert.equal(d.take(key),'接下来想说');
 d.park(key,'将被清掉');d.park(key,'  ');
 assert.equal(d.take(key),'');
});


test('resident transcripts keep real exchanges and distinguish pending messages from scripted scene context',()=>{
 const seed=[{reply:'街坊介绍'},{ask:'剧本选项',reply:'剧本台词'}];
 const turn={speaker:'resident',name:'小花',openingLines:[{role:'user',text:'剧本选项'}],seed,lines:[]};
 assert.equal(wanderConversationText(turn),'剧本台词');
 const pending={...turn,sending:'晚上好'};
 assert.equal(wanderConversationText(pending),'你（发送中）：晚上好');
 const landed={...turn,lines:[{role:'user',text:'晚上好'},{role:'assistant',text:'晚上好呀'}]};
 assert.equal(wanderConversationText(landed),'你：晚上好\n小花：晚上好呀');
 assert.equal(wanderConversationText({...landed,lines:Array.from({length:10},(_,i)=>({role:'user',text:String(i)}))})
  .split('\n').length,8);
 assert.equal(wanderConversationText({...landed,speaker:'companion',sending:'走吧'}),'你：剧本选项\n你：晚上好\n小花：晚上好呀\n你：走吧');
});

test('failed game dialogue writes keep the exchange for this role and retry without resending',()=>{
 const a='resident:xiaohua:roleA', b='resident:xiaohua:roleB';
 const old=[{role:'assistant',text:'上次说过的话'}];
 const records=new Map([[a,JSON.stringify(old)]]);let full=true;
 const storage={getItem:k=>records.get(k),setItem(k,v){if(full)throw Error('QuotaExceededError');records.set(k,v);}};
 const history=createWanderConversationHistory(storage);
 const actual=[...old,{role:'user',text:'晚上好'},{role:'assistant',text:'去看灯吧'}];
 assert.equal(history.save(a,actual),false);
 assert.deepEqual(JSON.parse(records.get(a)),old);
 assert.deepEqual(history.open(a),{lines:actual,saved:false});
 assert.deepEqual(history.open(b),{lines:[],saved:true});
 full=false;
 assert.deepEqual(history.open(a),{lines:actual,saved:true});
 assert.deepEqual(createWanderConversationHistory(storage).open(a),{lines:actual,saved:true});
});


test('an empty first chat identifies its recipient without adding model context or history',async()=>{
 const attrs=new Map(),lookup=new Map();let focused=null;
 const make=tag=>({tag,open:false,hidden:false,textContent:'',value:'',children:[],
  append(el){this.children.push(el);el.parentElement=this;},
  setAttribute(k,v){attrs.set(this.id+':'+k,v);},addEventListener(){},
  toggleAttribute(){},focus(){focused=this.id;},show(){this.open=true;},close(){this.open=false;},
  classList:{add(){},toggle(){}},set id(v){this.nameId=v;lookup.set(v,this);},get id(){return this.nameId;},
 });
 const doc={createElement:make,head:make('head'),body:make('body'),hidden:false,addEventListener(){},getElementById:id=>lookup.get(id)};
 for(const id of ['chromeContent','follow','messageComposer','gameChatInput','gameChatSubmit','talkPartner','gameChatClose']){
  const x=make('div');x.id=id;doc.body.append(x);
 }
 const store=new Map(),storage={getItem:key=>store.get(key)??null,setItem:(k,v)=>store.set(k,v)};
 const calls=[];
 const chat=mountGameConversations(doc,{storage,session:'scene',stopDrive(){},roleSelect:make('select'),
  native:{call:async p=>{calls.push(p);return {speech:'马上打烊。'};}},});
 const open=()=>chat.open({speaker:'resident',person:'ximen',role:'r',name:'西门 · 店长',scene:()=>'',current:()=>true});
 assert.equal(open(),true);
 assert.equal(lookup.get('wanderGameChat').hidden,false);
 assert.equal(lookup.get('gameChatEmpty').hidden,false);
 assert.equal(focused,'gameChatTitle');
 assert.equal(attrs.get('gameChatInput:aria-label'),'发给西门 · 店长');
 assert.equal(store.size,0);assert.equal(calls.length,0);
 lookup.get('gameChatInput').value='几点打烊？';
 await lookup.get('messageComposer').onsubmit({preventDefault(){}});
 assert.deepEqual(calls[0].recent,[]);
 assert.equal(lookup.get('gameChatEmpty').hidden,true);
 chat.close();assert.equal(open(),true);
 assert.equal(lookup.get('gameChatEmpty').hidden,true);
 assert.match(lookup.get('gameChatLines').textContent,/马上打烊/);
});

test('interrupted chat warns only its original recipient and does not resend or save a late response',async()=>{
 const elements=new Map();
 const make=()=>({open:false,hidden:false,textContent:'',value:'',children:[],
  append(el){this.children.push(el);el.parentElement=this;},
  setAttribute(){},addEventListener(){},toggleAttribute(){},focus(){},
  show(){this.open=true;},close(){this.open=false;},classList:{add(){},toggle(){}},
  set id(v){this.domId=v;elements.set(v,this);},get id(){return this.domId;},
 });
 const doc={createElement:make,head:make(),body:make(),hidden:false,addEventListener(){},getElementById:id=>elements.get(id)};
 for(const id of ['chromeContent','follow','messageComposer','gameChatInput','gameChatSubmit','talkPartner','gameChatClose']){
  const el=make();el.id=id;doc.body.append(el);
 }
 const disk=new Map(),outbound=[];
 const api=mountGameConversations(doc,{session:'scene',stopDrive(){},roleSelect:make(),
  storage:{getItem:k=>disk.get(k),setItem:(k,v)=>disk.set(k,v)},
  native:{call:request=>new Promise(resolve=>outbound.push({request,resolve}))},
 });
 const open=role=>api.open({speaker:'resident',person:'ximen',role,name:'同名店员',scene:()=>'',current:()=>true});
 const input=elements.get('gameChatInput'),form=elements.get('messageComposer');
 const status=()=>elements.get('wanderGameChat').children.find(e=>e.className==='talkPanel').children.find(e=>e.className==='talkStatus');
 open('r1');input.value='已提交';const first=form.onsubmit({preventDefault(){}});
 input.value='新草稿';api.close();open('r2');
 assert.equal(status().textContent,'');assert.equal(input.value,'');
 outbound[0].resolve({speech:'迟到的话'});await first;
 assert.equal(disk.size,0);api.close();open('r1');
 assert.match(status().textContent,/没能确认上一句/);assert.equal(input.value,'新草稿');
 assert.equal(outbound.length,1);api.close();open('r1');assert.equal(status().textContent,'');
 const next=form.onsubmit({preventDefault(){}});assert.equal(outbound[1].request.message,'新草稿');
 outbound[1].resolve({speech:'这一句已回复'});await next;
 assert.deepEqual(JSON.parse(disk.get('wander-game-chat-v1:resident:ximen:r1')),[
  {role:'user',text:'新草稿'},{role:'assistant',text:'这一句已回复'},
 ]);

 const openCompanion=(role,arrival)=>api.open({speaker:'companion',role,name:'同名同伴',arrival,scene:()=>'',current:()=>true});
 api.close();openCompanion('a',{id:'newstreet',current:()=>true});
 assert.equal(outbound[2].request.arrival,'newstreet');
 api.close();openCompanion('b');assert.equal(status().textContent,'');
 api.close();openCompanion('a');assert.match(status().textContent,/开场没能确认/);
 outbound[2].resolve({speech:'迟到的开场'});await Promise.resolve();
 assert.equal(disk.has('wander-game-chat-v1:companion:a'),false);
 assert.equal(outbound.length,3);api.close();openCompanion('a');
 assert.equal(status().textContent,'');
});

test('progress never resolves the current voice request or affects a non-voice request',async()=>{
 const calls=[],levels=[];
 const t={postMessage(s){calls.push(JSON.parse(s));}};
 const port=makeRoleRequests(t,5000);
 const request=port.call({type:'listen',mouthSync:true},5000,x=>levels.push(x));
 const id=calls[0].id;
 function sample(o){t.onmessage({data:JSON.stringify({kind:'voiceLevel',id,...o})});}
 sample({ms:83,level:.45});sample({ms:81,level:1});sample({ms:100,level:35});sample({id:id+1,ms:110,level:1});
 assert.deepEqual(levels,[.45]);
 t.onmessage({data:JSON.stringify({id,played:true})});
 assert.equal((await request).played,true);
 sample({ms:160,level:.58});assert.deepEqual(levels,[.45]);
 const unrelated=port.call({type:'gameChat',mouthSync:true},5000,x=>levels.push(x));
 sample({id:calls[1].id,ms:200,level:1});assert.deepEqual(levels,[.45]);
 t.onmessage({data:JSON.stringify({id:calls[1].id,speech:'原台词'})});
 assert.equal((await unrelated).speech,'原台词');port.close();
});
