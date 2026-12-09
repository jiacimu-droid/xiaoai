import {test} from 'node:test';
import assert from 'node:assert/strict';
import {RIVER_BENCH} from './river-bench.mjs';
import {canInviteBench,resolveBenchInvite,benchInviteTravel} from './river-bench-invite.mjs';

const pad=RIVER_BENCH.ready;
const at=p=>({...p,node:p.id,target:null,moving:false});
const still={player:at(pad.player),companion:at({id:'river_west_3',x:-49.1,y:.05,z:30})};
test('a bound role must answer the current invitation, even if already at the bench',()=>{
 assert(canInviteBench(still,5));
 assert(!canInviteBench(still,Infinity));
 assert(!canInviteBench({...still,player:{...still.player,x:still.player.x+.2}},5));
 assert.equal(resolveBenchInvite(still,still,{actionId:'wait'},5),'decline');
 assert.equal(resolveBenchInvite(still,still,{speech:'可以'},5),'unknown');
 assert.equal(resolveBenchInvite(still,still,{actionId:'roam0'},5),'accept');
 assert.equal(resolveBenchInvite(still,{...still,companion:{...still.companion,z:29.8}},{actionId:'roam0'},5),'stale');
 const there={...still,companion:at(pad.companion)};
 assert.equal(resolveBenchInvite(there,there,{actionId:'wait'},0),'decline');
 assert.equal(resolveBenchInvite(there,there,{actionId:'roam0'},0),'accept');
});
test('verified seat marks are required; an interrupted or redirected approach cannot seat anyone',()=>{
 const onWay={...still,companion:{...still.companion,target:pad.companion.id,moving:true}};
 assert.equal(benchInviteTravel(onWay),'travel');
 assert.equal(benchInviteTravel({...onWay,player:{...still.player,moving:true}}),'left');
 assert.equal(benchInviteTravel({...onWay,companion:{...onWay.companion,target:'unrelated'}}),'left');
 assert.equal(benchInviteTravel({...still,companion:{...at(pad.companion),moving:true}}),'settling');
 assert.equal(benchInviteTravel({...still,companion:at(pad.companion)}),'arrived');
});
