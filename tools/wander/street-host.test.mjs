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
