import test from 'node:test';
import {createWanderConversationHistory,createWanderDrafts,wanderConversationText} from './game-conversations.mjs';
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
