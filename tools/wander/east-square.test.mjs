import test from 'node:test';
import assert from 'node:assert/strict';
import {eastInvite,eastPartnerArrived,eastPairLens,eastPlan,eastReplyMatches,eastState,parseEast,saveEast} from './east-square.mjs';
const p=(id,x,z)=>({id,x,y:.17,z});
const points=[p('doorland',154,24),p('moon',167,39),p('leaf',170,42)];
const make=()=>({layout:{chunks:[{id:'east'}],nodes:points},appearance:{eastSquare:{chunk:'east',entrance:'doorland',player:'moon',companion:'leaf',boards:{player:[167.7,1.10,39],companion:[170.7,1.09,42]}}}});
const parked=(n)=>({...n,node:n.id,moving:false,target:null});
const v={player:parked(points[1]),companion:parked(points[2])};
const ctx={chapter:4,boardNames:['WanderEastMoon','WanderEastLeaf']};
test('only both physical boards and independently parked characters let each one read',()=>{
 const pl=eastPlan(make());assert.ok(pl);
 assert.equal(eastPlan({...make(),appearance:{}}),null);
 assert.equal(eastState(pl,v,{...ctx,chapter:3}),null);
 assert.equal(eastState(pl,v,{...ctx,boardNames:['WanderEastMoon']}).playerAt,false);
 assert.ok(eastState(pl,v,{...ctx,focused:'player'}).playerRead);
 assert.equal(eastState(pl,v,{...ctx,focused:'player'}).partnerRead,false);
 assert.equal(eastState(pl,{...v,companion:{...v.companion,target:'leaf'}},{...ctx,focused:'companion'}).partnerRead,false);
});
test('one original invitation and exact same actual scene check',()=>{
 const pl=eastPlan(make()),view={...v,companion:parked(points[0])},o=eastInvite(pl,view,ctx);
 assert.equal(o.node,'leaf');
 assert(eastReplyMatches(o,pl,view,ctx));
 assert.equal(eastReplyMatches(o,pl,{...view,player:{...v.player,x:v.player.x+.43}},ctx),false);
 assert.equal(eastReplyMatches(o,pl,{...view,companion:v.companion},ctx),false);
});
test('failed and incorrect answers do not corrupt notebook; success restores with both marks',()=>{
 const pl=eastPlan(make());let kept,writes=0;const store={setItem(_k,v){writes++;kept=v;}};
 assert.equal(saveEast(store,'moon-ginkgo',pl,v,ctx),null);
 let record=saveEast(store,'player',pl,v,{...ctx,focused:'player'});
 assert.equal(record.clues,1);
 record=saveEast(store,'companion',pl,v,{...ctx,record,focused:'companion'});
 assert.equal(record.clues,3);
 assert.equal(saveEast(store,'fox-bridge',pl,v,{...ctx,record}),null);
 assert.equal(writes,2);
 assert.equal(saveEast(store,'moon-ginkgo',pl,v,{...ctx,record}).done,true);
 assert.equal(parseEast(kept).done,true);
 assert.equal(parseEast({version:1,clues:1,done:true}).done,false);
});

test('true last animation frame has arrived, while moving toward the marks does not',()=>{
 const plan=eastPlan(make()),event={type:'arrived',role:'companion',node:'leaf'};
 const there={...v,companion:{...v.companion,moving:true}};
 assert(eastPartnerArrived(plan,there,ctx,event));
 assert.equal(eastPartnerArrived(plan,{...there,companion:{...there.companion,x:170.06}},ctx,event),false);
 assert.equal(eastPartnerArrived(plan,there,ctx,{...event,node:'doorland'}),false);
 assert.equal(eastPartnerArrived(plan,there,{...ctx,boardNames:[]},event),false);
});

test('the cooperative street camera frames two physically separated actors side by side',()=>{
 const lens=eastPairLens(v.player,v.companion);assert.ok(lens);
 const [x,,z]=lens.eye, [tx,,tz]=lens.aim;
 const {x:a,z:b}=v.player,{x:c,z:d}=v.companion;
 assert(Math.abs((x-tx)*(c-a)+(z-tz)*(d-b))<.000001);
 assert.equal(eastPairLens(v.player,v.player),null);
});
