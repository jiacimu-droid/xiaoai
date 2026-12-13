import test from 'node:test';
import assert from 'node:assert/strict';
import {SHOP} from './corner-shop.mjs';
import {CHECKOUT_INVITATION,checkoutCanAsk,checkoutReachable,checkoutChoice,checkoutProgress} from './checkout-invite.mjs';

const at=(p,change={})=>({...p,node:p.id,moving:false,target:null,...change});
const inside=()=>({player:at(SHOP.points.till),companion:at(SHOP.points.porch)});

test('checkout invites only offer waiting or a reachable destination and ignore changed snapshots',()=>{
 const v=inside();
 assert.deepEqual(CHECKOUT_INVITATION.map(o=>o.id),['wait','roam0']);
 assert.equal(checkoutCanAsk(v),true);
 for(const m of [undefined,NaN,Infinity,-1,14.01])assert.equal(checkoutReachable(m),false);
 assert.equal(checkoutChoice(v,v,{actionId:'wait'},10),'declined');
 assert.equal(checkoutChoice(v,v,{actionId:'roam0'},10),'accept');
 assert.equal(checkoutChoice(v,v,{actionId:'follow'},10),'unknown');
 assert.equal(checkoutChoice(v,v,{actionId:'roam0'},18),'stale');
 assert.equal(checkoutChoice(v,{...v,companion:{...v.companion,x:v.companion.x+.22}}, {actionId:'roam0'},9),'stale');
 assert.equal(checkoutCanAsk({...v,player:at(SHOP.points.aisle)}),false);
 assert.equal(checkoutCanAsk({...v,companion:at(SHOP.points.guest)}),false);
});
test('the companion must actually arrive rather than claiming to, and only the checkout route counts',()=>{
 const v=inside(),guest=SHOP.points.guest;
 const turn={last:v.companion,progress:0};
 const walking={...v,companion:{...v.companion,moving:true,target:guest.id}};
 assert.equal(checkoutProgress(turn,walking,7500),'walking');
 assert.equal(checkoutProgress(turn,walking,8000),'blocked');
 walking.companion.z+=.10;
 assert.equal(checkoutProgress(turn,walking,8100),'walking');
 assert.equal(checkoutProgress(turn,{...v,companion:at(guest,{moving:true})},8200),'settling');
 assert.equal(checkoutProgress(turn,{...v,companion:at(guest)},8300),'arrived');
 assert.equal(checkoutProgress(turn,{...walking,player:at(SHOP.points.porch)},8350),'left');
 assert.equal(checkoutProgress(turn,v,8400),'left');
});

test('work invitations describe the actual task, not a purchase or inferred agreement',async()=>{
 const {shopWorkInvitation}=await import('./checkout-invite.mjs');
 for(const [kind,work,description] of [['shift',null,/整理两格/],['order',{day:'2026-12-09'},/核对便利店订单/]]){
  const choices=shopWorkInvitation(kind,work);
  assert.deepEqual(choices.map(x=>x.id),['wait','roam0']);
  assert.match(choices[1].label,description);
  assert.doesNotMatch(choices[1].label,/结账/);
 }
 assert.equal(shopWorkInvitation('order',null),null);
 assert.equal(shopWorkInvitation('unknown',null),null);
});

test('shift and daily order move a bound role only after a current explicit acceptance',async()=>{
 const {mountCornerShop}=await import('./corner-shop-ui.mjs');
 const {SHIFT_KEY,ORDER_KEY,shopBalance}=await import('./corner-shop.mjs');
 for(const isOrder of [false,true]){
  const elements=new Map(),snapshot=inside(),moves=[],asks=[],notices=[],keys=new Map();
  if(isOrder)keys.set(SHIFT_KEY,JSON.stringify({version:1,stage:'done',stock:3}));
  const doc={
   hidden:false,body:{dataset:{}},querySelector:s=>s==='dialog[open]'?null:{append(){},prepend(){}},
   addEventListener(){},defaultView:{addEventListener(){}},
   createElement(){return {set id(id){elements.set(id,this);},addEventListener(){},append(){}};},
  };
  const storage={getItem:k=>keys.get(k)??null,setItem:(k,v)=>keys.set(k,v)};
  const status={cornerShopReady:true,loaded:['new_street_facades']};
  const rolePort={role:()=> 'role-a',available:()=>true,ask(role,world,options){
   return new Promise(resolve=>asks.push({role,world,options,resolve}));
  }};
  const ui=mountCornerShop(doc,{runtime:{status:()=>status,snapshot:()=>snapshot,routeMeters:()=>5,
   sampleShelfOpen:()=>false,
   setCornerOrder(){},setCornerShift(){},setCornerShop(){},command:(...a)=>{moves.push(a);return true;}},
   walk:(...a)=>{moves.push(a);return true;},pauseOthers(){},notice:m=>notices.push(m),rolePort,storage});
  const refresh=()=>ui.refresh({chapter:4,visible:true,status,view:snapshot});
  const press=id=>{const b=elements.get(id);assert.equal(b.hidden,false,id);assert(!b.disabled,id);return b.onclick();};
  const work=isOrder?'cornerDailyOrder':'cornerShopShift',pause=isOrder?'cornerDailyOrderPause':'cornerShopShiftStop';
  refresh();press(work);refresh();
  assert.equal(elements.get(work).hidden,true);
  const original=new Map(keys), balance=shopBalance(storage);
  assert.equal(keys.has(isOrder?ORDER_KEY:SHIFT_KEY),true);
  const invite='cornerShopWorkInvite';
  const resolve=async (id)=>{asks.at(-1).resolve({actionId:id});await Promise.resolve();refresh();};
  press(invite);await resolve('wait');assert.deepEqual(moves,[]);
  press(invite);refresh();press(pause);await resolve('roam0');assert.deepEqual(moves,[]);
  press(work);refresh();press(invite);await resolve('roam0');
  assert.deepEqual(moves,[['companion',{type:'move',node:SHOP.points.guest.id,requireClear:true}]]);
  assert.deepEqual(keys,original);assert.equal(shopBalance(storage),balance);
  assert.equal(asks.length,3);
 }
});
