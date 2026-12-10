import test from 'node:test';
import assert from 'node:assert/strict';
import {HOME} from './home-room.mjs';
import {HOME_LOUNGE,inHomeLounge} from "./home-bedroom.mjs";
import {BOOK_POINT} from "./lounge-book.mjs";
import {LOUNGE_DISPLAY} from "./lounge-display.mjs";
import {deskLook} from "./desk-look.mjs";
import {RECORD,RECORD_KEY} from './record-shop.mjs';
import {HOME_VINYL_KEY,HOME_VINYL_DESK,HOME_VINYL_LOUNGE,atHomeVinyl,homeVinylTouch,canStartHomeVinyl,homeVinylAction,readHomeVinyl,homeListenInvitation,homeListenReady,homeListenSame,homeListenOptions,HOME_LISTEN_PAD,HOME_LISTEN_KEY,saveHomeListen,readHomeListen} from './home-vinyl.mjs';
const memory=(obj={})=>{
 const data=new Map(Object.entries(obj));
 return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
};
const pose=q=>({...q,target:null,moving:false});
const shop=pose(RECORD.points.deck),home=pose(HOME.points.lamp);
const heard=JSON.stringify({version:1,heard:3,last:'glow'});
const commit=(storage,player,action,track='glow',flags={})=>homeVinylAction({storage,view:{player},action,track,ready:true,active:true,...flags});

test('borrow requires a completed shop listen and physical reach, then uses the existing study desk',()=>{
 const storage=memory();
 assert.equal(commit(storage,shop,'take'),null);
 storage.setItem(RECORD_KEY,heard);
 assert.equal(commit(storage,home,'take'),null);
 assert.equal(commit(storage,{...shop,moving:true},'take'),null);
 assert.equal(commit(storage,shop,'take','glow',{active:false}),null);
 assert.equal(commit(storage,shop,'take','not-a-track'),null);
 assert.equal(commit(storage,shop,'take').place,'packed');
 assert.equal(commit(storage,shop,'take'),null);
 assert.equal(commit(storage,shop,'place'),null);
 assert.equal(commit(storage,home,'place').place,'desk');
 const loaded=readHomeVinyl(storage.getItem(HOME_VINYL_KEY));
 assert.equal(loaded.track,'glow');
 assert.equal(atHomeVinyl({player:{...home,target:'other'}}),false);
 assert.equal(canStartHomeVinyl('wrong',loaded,{player:home},true),false);
 assert.equal(canStartHomeVinyl('glow',loaded,{player:home},false),false);
 assert.equal(canStartHomeVinyl('glow',loaded,{player:home},true),true);
 assert.equal(commit(storage,home,'pack').place,'packed');
 assert.equal(storage.getItem(RECORD_KEY),heard);
});

test('a packed loan returns at the shop, then both tracks are available without changing playback history',()=>{
 const storage=memory({[RECORD_KEY]:heard});
 commit(storage,shop,'take');commit(storage,home,'place');
 assert.equal(commit(storage,shop,'take','train'),null);
 assert.equal(commit(storage,shop,'return'),null);
 assert.equal(commit(storage,home,'pack').place,'packed');
 assert.equal(commit(storage,home,'return'),null);
 assert.equal(commit(storage,shop,'return','train'),null);
 assert.equal(commit(storage,shop,'return','glow',{active:false}),null);
 assert.throws(()=>commit({...storage,setItem(){throw Error('storage full');}},shop,'return'),/storage full/);
 assert.equal(readHomeVinyl(storage.getItem(HOME_VINYL_KEY)).track,'glow');
 assert.deepEqual(commit(storage,shop,'return'),{version:1,track:null,place:null});
 assert.equal(readHomeVinyl(storage.getItem(HOME_VINYL_KEY)).track,null);
 assert.equal(commit(storage,shop,'return'),null);
 assert.deepEqual(commit(storage,shop,'take','train'),{version:1,track:'train',place:'packed'});
 assert.equal(storage.getItem(RECORD_KEY),heard);
 const corrupt='{"version":6,"track":"train","place":"desk"}';
 storage.setItem(HOME_VINYL_KEY,corrupt);
 assert.equal(readHomeVinyl(corrupt).track,null);
 assert.equal(commit(storage,shop,'take'),null);
 assert.equal(commit(storage,shop,'return','train'),null);
 assert.equal(storage.getItem(HOME_VINYL_KEY),corrupt);
});

test('borrower deck clears the existing display slot, ticket and desk edge',()=>{
 const p=HOME_VINYL_DESK;
 const [west,east,south,north]=HOME.desk;
 const w=1.02*p.scale/2,d=.62*p.scale/2;
 const intersects=(a,b,c,e)=>p.x+w>a&&p.x-w<b&&p.z+d>c&&p.z-d<e;
 const ticket=HOME.ticket;
 assert.ok(p.x-w>west&&p.x+w<east&&p.z-d>south&&p.z+d<north);
 assert.ok(!intersects(ticket.x-ticket.width/2,ticket.x+ticket.width/2,ticket.z-ticket.depth/2,ticket.z+ticket.depth/2));
 for(const spot of Object.values(HOME.displaySpots))assert.ok(!intersects(spot.x-.185,spot.x+.185,spot.z-.12,spot.z+.12));
 assert.ok(p.y>=HOME.floor+.786);
});

test('shared listening requires two genuine study positions and a matching completed play on the current loan',()=>{
 const view={player:home,companion:pose(HOME_LISTEN_PAD)};
 const st=memory({[RECORD_KEY]:heard});
 assert(homeListenInvitation(view)&&homeListenReady(view)&&homeListenSame(view,view));
 assert.deepEqual(homeListenOptions('train').map(x=>x.id),['wait','homeListen']);
 assert(!homeListenInvitation({...view,companion:shop}));
 assert(!homeListenSame(view,{...view,companion:{...view.companion,x:view.companion.x+.19}}));
 assert(!homeListenReady({...view,companion:{...view.companion,moving:true}}));
 commit(st,shop,'take');commit(st,home,'place');
 const proof={id:2,track:'glow'};
 assert.equal(saveHomeListen(st,view,null,2),null);
 assert.equal(saveHomeListen(st,view,proof,1),null);
 assert.equal(saveHomeListen(st,{...view,companion:shop},proof,2),null);
 assert.equal(saveHomeListen(st,view,{...proof,track:'train'},2),null);
 assert.equal(st.getItem(HOME_LISTEN_KEY),null);
 const written=saveHomeListen(st,view,proof,2);
 assert.deepEqual(written,{version:1,heard:1,last:'glow'});
 assert.deepEqual(readHomeListen(st.getItem(HOME_LISTEN_KEY)),written);
 commit(st,home,'pack');commit(st,shop,'return');
 assert.equal(saveHomeListen(st,view,proof,2),null);
 assert.equal(st.getItem(RECORD_KEY),heard);
 assert.deepEqual(readHomeListen(st.getItem(HOME_LISTEN_KEY)),written);
});

test('the in-scene disc only starts and the tonearm only stops at the reachable active deck',()=>{
 const view={player:home},record={track:'glow',place:'desk'};
 const touch=(part,busy,v=view,focus='home-vinyl',r=record)=>homeVinylTouch(part,v,focus,r,busy);
 assert.equal(touch('disc',false),'start');
 assert.equal(touch('arm',true),'stop');
 for(const [part,busy] of [['arm',false],['disc',true],['base',false],[null,true]])assert.equal(touch(part,busy),null);
 assert.equal(touch('disc',false,{player:{...home,moving:true}}),null);
 assert.equal(touch('disc',false,{player:shop}),null);
 assert.equal(touch('disc',false,view,'lantern'),null);
 assert.equal(touch('disc',false,view,'home-vinyl',{...record,place:'packed'}),null);
 assert.equal(touch('disc',false,view,'home-vinyl',{...record,track:'other'}),null);
});

test('the same loan can be carried to the living-room tea table, replayed, and returned without duplicating it',()=>{
 const storage=memory({[RECORD_KEY]:heard});
 const lounge=pose(HOME_LOUNGE.points.player),view={player:lounge};
 const room={room:'lounge',loungeReady:true};
 assert.ok(inHomeLounge(lounge)&&atHomeVinyl(view,'lounge'));
 assert.equal(commit(storage,shop,'take').place,'packed');
 assert.equal(commit(storage,lounge,'place'),null,'study slot is physically out of reach');
 assert.equal(commit(storage,lounge,'place','glow',{room:'lounge'}),null,'older map without room');
 assert.throws(()=>commit({...storage,setItem(){throw Error('storage full');}},lounge,'place','glow',room),/storage full/);
 assert.equal(readHomeVinyl(storage.getItem(HOME_VINYL_KEY)).place,'packed');
 const table=commit(storage,lounge,'place','glow',room);
 assert.deepEqual(table,{version:1,track:'glow',place:'desk',room:'lounge'});
 assert.deepEqual(readHomeVinyl(storage.getItem(HOME_VINYL_KEY)),table,'cold reload');
 assert.equal(commit(storage,home,'pack'),null,'no second copy in study');
 assert.equal(commit(storage,shop,'return'),null,'still on the table');
 assert.equal(canStartHomeVinyl('glow',table,view,true),true);
 assert.equal(canStartHomeVinyl('glow',table,{player:home},true),false);
 assert.equal(homeVinylTouch('disc',view,'home-vinyl',table,false),'start');
 assert.equal(homeVinylTouch('arm',view,'home-vinyl',table,true),'stop');
 assert.equal(saveHomeListen(storage,{player:home,companion:pose(HOME_LISTEN_PAD)},{id:1,track:'glow'},1),null);
 assert.deepEqual(commit(storage,lounge,'pack','glow',room),{version:1,track:'glow',place:'packed'});
 assert.equal(commit(storage,shop,'return').track,null);
 assert.equal(storage.getItem(RECORD_KEY),heard);
});

test('the living-room deck fits the existing table and its close camera cannot see across a companion',()=>{
 const p=HOME_VINYL_LOUNGE,[w,e,s,n]=HOME_LOUNGE.table,hx=1.02*p.scale/2,hz=.62*p.scale/2;
 const v={player:pose(HOME_LOUNGE.points.player)};
 assert(p.x-hx>w&&p.x+hx<e&&p.z-hz>s&&p.z+hz<n);
 for(const [x,z] of [[(w+e)/2-.30,(s+n)/2+.14],[(w+e)/2+.36,(s+n)/2-.14],[BOOK_POINT[0],BOOK_POINT[2]],[LOUNGE_DISPLAY.x,LOUNGE_DISPLAY.z]])
  assert(Math.abs(x-p.x)>hx+.17||Math.abs(z-p.z)>hz+.13);
 const shot=deskLook(v,'lounge-vinyl');
 assert(shot&&shot.aim[0]===p.x&&shot.aim[2]===p.z);
 assert.equal(deskLook({...v,player:{...v.player,moving:true}},'lounge-vinyl'),null);
 const blocked={...v,companion:{x:(shot.eye[0]+p.x)/2,y:.05,z:(shot.eye[2]+p.z)/2}};
 assert.equal(deskLook(blocked,'lounge-vinyl',shot.side),null);
});

test('living-room listening invites only the co-present body, and only a room-matched finish records it',()=>{
 const storage=memory({[RECORD_KEY]:heard});
 const study={player:home,companion:pose(HOME_LISTEN_PAD)},p=pose(HOME_LOUNGE.points.player),c=pose(HOME_LOUNGE.points.companion);
 const view={player:p,companion:c};
 assert.equal(commit(storage,shop,'take','train').place,'packed');
 assert.equal(commit(storage,p,'place','train',{room:'lounge',loungeReady:true}).room,'lounge');
 assert(homeListenReady(view,'lounge')&&homeListenSame(view,view,'lounge'));
 assert(!homeListenSame(view,{...view,companion:{...c,node:'wrong'}},'lounge'));
 assert(!homeListenInvitation({...view,companion:study.companion},'lounge'));
 assert(!homeListenReady({...view,companion:{...c,target:'leaving'}},'lounge'));
 assert(!homeListenReady({...view,player:{...p,target:'leaving'}},'lounge'));
 assert.deepEqual(homeListenOptions('train','lounge').map(o=>o.id),['wait','roam0']);
 assert.match(homeListenOptions('train','lounge')[1].label,/客厅茶几.*末班之前/);
 assert.equal(saveHomeListen(storage,study,{id:2,track:'train'},2),null);
 assert.equal(saveHomeListen(storage,view,{id:2,track:'train'},2),null);
 assert.equal(saveHomeListen(storage,view,{id:2,track:'train',room:'bedroom'},2),null);
 assert.equal(storage.getItem(HOME_LISTEN_KEY),null);
 assert.deepEqual(saveHomeListen(storage,view,{id:2,track:'train',room:'lounge'},2),{version:1,heard:2,last:'train'});
 commit(storage,p,'pack','train',{room:'lounge',loungeReady:true});
 assert.equal(saveHomeListen(storage,view,{id:2,track:'train',room:'lounge'},2),null);
});
