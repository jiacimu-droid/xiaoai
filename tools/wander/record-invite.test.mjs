import test from 'node:test';
import assert from 'node:assert/strict';
import {RECORD,RECORD_KEY} from './record-shop.mjs';
import {RECORD_INVITATION,canInviteRecord,currentRecordInvitation,recordInvitationProgress} from './record-invite.mjs';
import {mountRecordShop} from './record-shop-ui.mjs';
const q=RECORD.points,here=(n,rest={})=>({...n,node:n.id,target:null,moving:false,...rest});
const scene=(p=q.deck,c=q.porch)=>({player:here(p),companion:here(c)});
test('record invitation uses native semantic choices and a short same-level walk',()=>{
 assert.deepEqual(RECORD_INVITATION.map(x=>x.id),['wait','follow','roam0']);
 for(const m of [null,undefined,NaN,Infinity,-1,13.1])assert.equal(canInviteRecord(scene(),m),false);
 assert.equal(canInviteRecord(scene(),7),true);
 assert.equal(canInviteRecord(scene(q.deck,q.guest),0),true);
 assert.equal(canInviteRecord({player:here(q.deck),companion:here(q.guest,{y:2})},0),false);
 assert.equal(canInviteRecord(scene(q.door,q.guest),1),false);
 assert.equal(currentRecordInvitation(scene(),scene()),true);
 assert.equal(currentRecordInvitation(scene(),{player:here(q.deck,{x:q.deck.x+.13}),companion:here(q.porch)}),false);
});
test('real path, settling frame, arrival and timeout are separate',()=>{
 let trip={last:here(q.porch),progress:1},v=scene();
 v.companion.target=q.guest.id;
 assert.equal(recordInvitationProgress(trip,v,30),'walking');
 assert.equal(recordInvitationProgress(trip,v,8010),'blocked');
 v.companion=here(q.guest,{moving:true});
 assert.equal(recordInvitationProgress(trip,v,8020),'settling');
 v.companion.moving=false;
 assert.equal(recordInvitationProgress(trip,v,8030),'arrived');
 v.player=here(q.foyer);
 assert.equal(recordInvitationProgress(trip,v,8040),'cancel');
});
function harness() {
 let role='one',world=scene(),sound={},pending=[],writes=[],notes=[],moves=[],trackStarts=[],routeReads=0;
 const storage={key:null,getItem:()=>storage.key,setItem(key,value){assert.equal(key,RECORD_KEY);writes.push(value);storage.key=value;}};
 const buttons=new Map();
 const runtime={
  status:()=>({recordShopReady:true,recordSound:sound}),setLastRecord(){},snapshot:()=>world,
  routeMeters:()=>{routeReads++;return 7;},
  command(actor,cmd){moves.push([actor,cmd.type,cmd.node]);world={...world,[actor]:{...world[actor],target:cmd.node??null}};return true;},
  startRecord(track){trackStarts.push(track);sound={busy:true,track};return true;},
  stopRecord(){sound={};}
 };
 const doc={defaultView:{addEventListener(){}},body:{dataset:{}},hidden:false,
  createElement:()=>({hidden:true}),querySelector:()=>({append:b=>buttons.set(b.id,b),prepend(){}})};
 const rolePort={role:()=>role,available:()=>true,ask:(r,w,o)=>new Promise(resolve=>pending.push({r,w,o,resolve}))};
 const ui=mountRecordShop(doc,{runtime,notice:m=>notes.push(m),rolePort,storage,pauseOthers(){},walk:(actor,id)=>runtime.command(actor,{type:'move',node:id})});
 const refresh=extra=>ui.refresh({view:world,visible:true,chapter:4,status:runtime.status(),...extra});
 const press=s=>buttons.get(s).onclick();
 const shown=s=>!buttons.get(s).hidden;
 refresh();
 return {press,shown,refresh,ui,doc,pending,writes,moves,notes,trackStarts,changeRole:r=>{role=r;},
  setWorld:v=>{world=v;},receipt:()=>{sound={receipt:{track:'glow'}};},reads:()=>routeReads};
}
test('explicit role request: wait, follow, invalid answer; none moves or plays',async()=>{
 const h=harness();
 for(let i=0;i<40;i++)h.refresh();
 assert.equal(h.reads(),1);
 for(const actionId of ['wait','follow','roam1']){
  const first=h.press('recordGuest');await h.press('recordGuest');h.refresh();
  assert.equal(h.shown('recordInviteStop'),true);
  assert.equal(h.shown('recordGlow'),false);
  const turn=h.pending.at(-1);assert.equal(turn.r,'one');assert.equal(turn.o,RECORD_INVITATION);
  turn.resolve({actionId});await first;h.refresh();assert.deepEqual(h.moves,[]);
 }
 assert.equal(h.pending.length,3);assert.equal(h.writes.length,0);
});
test('only valid real arrival unlocks the player choice; only played receipt saves',async()=>{
 const h=harness(),p=h.press('recordGuest');
 h.pending[0].resolve({actionId:'roam0'});await p;
 h.refresh();assert.deepEqual(h.moves,[['companion','move',q.guest.id]]);
 assert.equal(h.shown('recordGlow'),false);
 h.setWorld({player:here(q.deck),companion:here(q.guest,{moving:true})});
 h.refresh();assert.equal(h.shown('recordGlow'),false);
 h.setWorld(scene(q.deck,q.guest));h.refresh();assert.equal(h.shown('recordGlow'),true);
 assert.equal(h.writes.length,0);
 await h.press('recordGlow');assert.deepEqual(h.trackStarts,['glow']);
 h.receipt();h.refresh();assert.deepEqual(JSON.parse(h.writes[0]),{version:1,last:'glow',heard:1});
 h.refresh();await h.press('recordLeave');
 assert.deepEqual(h.moves.at(-1),['player','move',q.porch.id]);
});
test('late role replies cannot override hide, a new persona, walking away, or user cancellation',async()=>{
 for(const interrupt of [
  h=>{h.doc.hidden=true;h.refresh();},
  h=>{h.changeRole('two');h.refresh();},
  h=>{h.setWorld(scene(q.foyer));h.refresh();},
  h=>{h.refresh();h.press('recordInviteStop');},
  h=>h.refresh({blocked:true}),
  h=>h.refresh({status:{recordShopReady:true,recovering:true}}),
 ]){
  const h=harness(),p=h.press('recordGuest');interrupt(h);
  h.pending[0].resolve({actionId:'roam0'});await p;assert.deepEqual(h.moves,[]);assert.deepEqual(h.writes,[]);
 }
});
test('cancel cuts only the issued walk and role swap discards a waiting receipt',async()=>{
 const h=harness(),p=h.press('recordGuest');h.pending[0].resolve({actionId:'roam0'});await p;
 h.refresh();h.press('recordInviteStop');
 assert.deepEqual(h.moves.at(-1),['companion','halt',undefined]);
 const next=h.press('recordGuest'); // hidden until refreshed; refresh to request again
 await next;h.refresh();
 const again=h.press('recordGuest');h.pending.at(-1).resolve({actionId:'roam0'});await again;
 h.setWorld(scene(q.deck,q.guest));h.refresh();
 h.receipt();h.changeRole('');h.refresh();
 assert.deepEqual(h.writes,[]);
});
test('offline body guidance remains available without a role request',async()=>{
 const h=harness();h.changeRole('');h.refresh();await h.press('recordGuest');h.refresh();
 assert.deepEqual(h.moves,[['companion','move',q.guest.id]]);
 assert.deepEqual(h.pending,[]);
});
