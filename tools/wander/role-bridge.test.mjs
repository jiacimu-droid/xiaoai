import test from 'node:test';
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
