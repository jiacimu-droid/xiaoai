import test from 'node:test';
import assert from 'node:assert/strict';
import {MAIL_KEY,mailPlan,mailState,parseMail,fileMail} from './street-mail.mjs';
import {roleOptions} from './role-bridge.mjs';
const manifest={
 appearance:{mailbox:{id:'courtyard_mail',x:2,z:1,playerNode:'p',partnerNode:'q'}},
 layout:{nodes:[{id:'p',x:1,z:2},{id:'q',x:3,z:2}],
 chunks:[{id:'courtyard_mail',url:'models/courtyard-mail.glb',minX:1.5,maxX:2.5,minZ:.5,maxZ:1.5}],
 terrain:{walkable:[[0,5,0,4]],obstacles:[[1.5,2.5,.5,1.5]]}}
};
const plan=mailPlan(manifest), idle={target:null,moving:false};
const view={player:{x:1,z:2,...idle},companion:{x:3,z:2,...idle}};
const ready={plan,view,chapter:4,loaded:['courtyard_mail','new_street_facades'],album:{version:1,jpeg:'/9j/Aa=='}};
function storage(){
 const s=new Map();return {getItem:k=>s.get(k)??null,setItem:(k,v)=>s.set(k,v)};
}
test('mailbox route is only unlocked by supported real map and a chapter photo',()=>{
 assert.ok(plan);
 assert.equal(mailPlan({...manifest,appearance:{}}),null);
 assert.equal(mailPlan({...manifest,layout:{...manifest.layout,chunks:[]}}),null);
 assert.equal(mailState(plan,view,{...ready,album:null}),null);
 assert.equal(mailState(plan,view,{...ready,chapter:3}),null);
 const role=roleOptions(2,manifest.layout.nodes,[],4,null,plan.partner.id).find(x=>x.id==='street');
 assert.deepEqual(role,{id:'street',label:'走到老屋信箱旁的同伴位',node:'q'});
});
test('valid photo, actual wall chunk, and both actors stopped at separate marks are required',()=>{
 for(const edit of [{album:{version:1,jpeg:'fake'}},{loaded:['courtyard_mail']},{chapter:3},
  {view:{...view,companion:{...view.companion,moving:true}}},{view:{...view,player:view.companion}}]){
  const state=storage();
  assert.equal(fileMail({...ready,...edit,storage:state}).status,'blocked');
  assert.equal(state.getItem(MAIL_KEY),null);
 }
});
test('a sealed excerpt survives retakes and retry cannot overwrite it',()=>{
 const state=storage(),n='海风🙂'.repeat(100);
 const result=fileMail({...ready,storage:state,note:'  '+n+'\n'});
 assert.equal(result.status,'filed');
 assert.equal(Array.from(result.record.note).length,96);
 assert.deepEqual(parseMail(state.getItem(MAIL_KEY)),result.record);
 assert.deepEqual(fileMail({...ready,storage:state,note:'overwrite',album:{version:1,jpeg:'/9j/Qg=='}}),
  {status:'recorded',record:result.record});
 assert.equal(parseMail(JSON.stringify({...result.record,location:'internet'})),null);
});
test('a local write failure leaves no phantom sealed note and permits a retry',()=>{
 const state=storage(),fail={...state,setItem:()=>{throw Error('quota')}};
 assert.throws(()=>fileMail({...ready,storage:fail,note:'原照片保留'}),/quota/);
 assert.equal(state.getItem(MAIL_KEY),null);
 assert.equal(fileMail({...ready,storage:state,note:'原照片保留'}).record.note,'原照片保留');
});
