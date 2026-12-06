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
