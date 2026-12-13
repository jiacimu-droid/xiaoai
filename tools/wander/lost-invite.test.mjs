import test from 'node:test';
import assert from 'node:assert/strict';
import {LOST,LOST_KEY,LOST_HELP,createLostRoom} from './lost-room.mjs';
import {mountLostRoom} from './lost-room-ui.mjs';

const p=LOST.points,stop=pad=>({...pad,node:pad.id,moving:false,target:null});
const turn=()=>new Promise(resolve=>setImmediate(resolve));
const voice='70c5e9d0-2ac0-4a68-adee-02603975b7dd';
function mount(){
 const buttons={},calls=[],lines=[],voices=[],offers=[],keys=new Map();
 const doc={hidden:false,body:{dataset:{}},head:{append(){}},addEventListener(){},
  querySelector:s=>s==='dialog[open]'?null:{prepend(){},append(b){b.parentElement=this;}},
  createElement:()=>({style:{},setAttribute(){},after(){},set id(k){buttons[k]=this;}})};
 const storage={getItem:k=>keys.get(k)??null,setItem:(k,v)=>keys.set(k,v)};
 const view={player:stop(p.player),companion:stop(p.exitCompanion)};
 const room=createLostRoom(),state={role:'r',allowed:true,ready:true,clear:true};
 let answer;
 const rolePort={role:()=>state.role,available:()=>state.allowed,
  ask:(r,v,options)=>{offers.push(options);return new Promise(ok=>{answer=ok;});},
  offerVoice:(r,token)=>voices.push([r,token])};
 const runtime={status:()=>({lostRoom:true,lostReady:state.ready,lostState:room.status()}),
  snapshot:()=>({player:{...view.player},companion:{...view.companion}}),lostCount:room.set,lostAction:(a,i)=>room.room(a,i,view,state.ready),
  routeMeters:()=>4,routeBlockedSeconds:()=>0,setLostNotice(){},lostNoticeFocused:()=>false,
  lostNoticeVisible:()=>false,showLostNotice(){},umbrellaShareStatus:()=>({seconds:0}),
  command:(actor,c)=>{
   assert.equal(actor,'companion');calls.push(c);
   if(!state.clear)return false;
   if(c.type==='move')view.companion={...view.companion,target:c.node,moving:true};
   return true;
  }};
 const ui=mountLostRoom(doc,{runtime,rolePort,storage,walk:()=>assert.fail('no manual override'),
  pauseOthers(){},closeRoutes(){},notice:line=>lines.push(line)});
 const refresh=()=>ui.refresh({chapter:4,ticket:true,visible:true});
 const press=k=>buttons[k].onclick();
 refresh();press('lostRoute');press('lostStep');assert(room.status().inspected);
 return {buttons,calls,lines,voices,offers,keys,doc,state,room,view,press,refresh,
  async answer(actionId,speech='你看挂牌，我扶门。'){answer({actionId,speech,voiceReceipt:voice});await turn();refresh();}};
}
test('west cabinet sends legal native roam choices, arrival before role speech, manual lever before storage',async()=>{
 const h=mount();h.press('lostStep');
 assert.deepEqual(h.offers,[LOST_HELP]);
 assert.deepEqual(LOST_HELP.map(o=>o.id),['wait','follow','roam0']);
 assert(!h.calls.length);await h.answer('roam0');
 assert.deepEqual(h.calls,[{type:'move',node:p.companion.id,requireClear:true}]);
 assert(!h.lines.length&&!h.voices.length&&!h.room.status().open);
 h.view.companion={...stop(p.companion),moving:true};h.refresh();
 assert(!h.voices.length&&!h.room.status().open);
 h.view.companion=stop(p.companion);h.refresh();h.refresh();
 assert.deepEqual(h.voices,[['r',voice]]);assert.equal(h.lines.length,1);assert.match(h.lines[0],/你看挂牌/);
 assert(!h.room.status().open&&!h.keys.has(LOST_KEY));h.press('lostStep');assert(h.room.status().open);
 h.press('lostLabelMode');h.press('lostSlot0');assert(!h.keys.has(LOST_KEY));
 h.press('lostSlot2');for(let i=0;i<13;i++){h.room.tick(h.view,true,.1);h.refresh();}
 assert.equal(h.keys.get(LOST_KEY),'{"version":1,"returned":1}');
});
test('wait and follow are real companion commands, not permission to step on the pedal',async()=>{
 for(const choice of ['wait','follow']){
  const h=mount();h.press('lostStep');await h.answer(choice,'');
  assert.deepEqual(h.calls,[{type:choice}]);assert(!h.voices.length&&!h.room.status().inspected);
  assert(!h.room.status().open&&!h.keys.size);
  h.view.companion=stop(p.companion);h.refresh();h.press('lostStep');
  assert.equal(h.buttons.lostStep.textContent,'问同伴要不要帮忙');assert(!h.room.status().open);
 }
});
test('disabled port, invalid reply, stale role, moved body, changed tray or hidden page never initiate travel',async()=>{
 const blocked=mount();blocked.state.allowed=false;blocked.refresh();blocked.press('lostStep');
 assert(!blocked.offers.length&&!blocked.calls.length);
 for(const kind of ['unknown','moved','cancel','role','inspection','tray','hidden']){
  const h=mount();h.press('lostStep');
  if(kind==='moved')h.view.companion=stop(p.door);
  if(kind==='cancel')h.press('lostHelpCancel');
  if(kind==='role')h.state.role='r2';
  if(kind==='inspection')h.room.room('cancel');
  if(kind==='tray')h.state.ready=false;
  if(kind==='hidden')h.doc.hidden=true;
  await h.answer(kind==='unknown'?null:'roam0');
  assert(!h.calls.length&&!h.voices.length&&!h.keys.size,kind);
 }
});
test('abandoned move, blocked door or absent speech do not offer an unearned voice receipt',async()=>{
 for(const kind of ['blocked','left','silent']){
  const h=mount();h.press('lostStep');
  if(kind==='blocked')h.state.clear=false;
  await h.answer('roam0',kind==='silent'?'':'我来了');
  h.view.companion=stop(kind==='left'?p.entry:p.companion);h.refresh();
  assert(!h.voices.length&&!h.keys.size&&!h.room.status().open);
  assert(!h.lines.some(l=>l.includes('我来了')));
 }
});
