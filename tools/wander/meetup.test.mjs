import test from 'node:test';
import assert from 'node:assert/strict';
import {meetupPlaces,meetupOptions,meetupRoute,atMeetup,sameMeetupOrigin,meetupComplete,meetupTransit,meetupKey,readMeetups,saveMeetup} from './meetup.mjs';

const point=(id,x,z)=>({id,x,y:0,z});
const p=point('river_west_2',4,11),c=point('river_path_2',6,11),labels=['tea_outside','tea_room'];
const pack={layout:{nodes:[p,c],chunks:labels.map(id=>({id}))}};
const site=meetupPlaces(pack)[0];
const station=(p)=>({...p,target:null,moving:false});
test('the original role only receives geographies that both bodies can reach',()=>{
 assert(meetupOptions([site],()=>60).length===2);
 assert(meetupOptions([site],r=>r==='player'?null:5).length===2);
 const good=meetupOptions([site],r=>r==='player'?8:11);
 assert.equal(good[2].id,'roam0');assert.match(good[2].label,/河畔步道/);
 const v={player:station(p),companion:station(c)};
 assert(sameMeetupOrigin(v,v));assert(!sameMeetupOrigin(v,{...v,player:{...v.player,x:5}}));
 assert(!atMeetup({...v.companion,moving:true},c));
});
test('a real reunion requires both distinct parked bodies, local geometry, and correct role-specific saving',()=>{
 const make=()=>({player:station(p),companion:station(c)});
 assert(!meetupComplete(site,{...make(),player:station(c)},labels));
 assert(!meetupComplete(site,{...make(),companion:{...station(c),y:.6}},labels));
 assert(!meetupComplete(site,make(),[]));assert(meetupComplete(site,make(),labels));
 const db=new Map(),storage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)};
 assert.deepEqual(saveMeetup(storage,site,make(),labels,'person-a'),['river']);
 assert.deepEqual(readMeetups(db.get(meetupKey('person-b'))),[]);
 assert.deepEqual(saveMeetup(storage,site,make(),labels,'person-a'),['river']);
 assert.equal(db.size,1);
 assert.throws(()=>saveMeetup({...storage,setItem(){throw Error('denied');}},site,make(),labels,'person-b'),/denied/);
 assert.equal(db.size,1);
});

test('clearing the last path node before idle settles is not a failed trip',()=>{
 assert(meetupTransit({...station(c),moving:true},c));
 assert(!atMeetup({...station(c),moving:true},c));
 assert(!meetupTransit({...station(c),moving:true,x:c.x+1},c));
 assert(!meetupTransit({...station(c),target:'elsewhere'},c));
 assert(atMeetup(station(c),c));
});

test('the teahouse is an optional indoor meeting with two distinct anchors and an actual loaded room',()=>{
 const player=point('tea-p',1,1),partner=point('tea-c',3,1),street=point('street',4,7),
   exit=point('exit',1,7),partnerExit=point('exit-c',3,7);
 const teaRoom={player:player.id,partner:partner.id,street:street.id,exit:exit.id,partnerExit:partnerExit.id,
   chunk:'room',frame:'FramedPhoto',interior:[0,4,0,4]};
 const manifest={appearance:{teaRoom},layout:{terrain:{westSurvey:true},
   nodes:[player,partner,street,exit,partnerExit],chunks:[{id:'room'},{id:'outside'}]}};
 const site=meetupPlaces(manifest).find(x=>x.id==='teahouse');
 assert.equal(site?.name,'西边茶间');
 assert(meetupOptions([site],()=>3).some(x=>x.site?.id===site.id));
 const view={player:station(player),companion:station(partner)};
 assert(!meetupComplete(site,view,['outside']));
 assert(!meetupComplete(site,{...view,player:station(exit)},['room']));
 assert(meetupComplete(site,view,['room']));
 assert.deepEqual(meetupPlaces({...manifest,appearance:{}}),[]);
 assert.deepEqual(meetupPlaces({...manifest,layout:{...manifest.layout,chunks:[{id:'outside'}]}}),[]);
 assert.deepEqual(meetupPlaces({...manifest,appearance:{teaRoom:{...teaRoom,partner:player.id}}}),[]);
});

test('meetup can offer a reachable wait at the companion’s actual mark without claiming co-arrival',()=>{
 const player={id:'p',x:2,y:0,z:0},companion={id:'c',x:0,y:0,z:0};
 const site={id:'newstreet',name:'长街灯下',player,companion,required:['new_street_surface']};
 const at=node=>({...node,moving:false,target:null});
 const view={player:at({...player,x:9}),companion:at(companion)};
 const meters=(role)=>{assert.equal(role,'player');return 7;};
 const choice=meetupOptions([site],meters,view).at(-1);
 assert.equal(choice.label,'在长街灯下等玩家（玩家走约7米）');
 assert.equal(choice.site.meters,0);
 assert.equal(meetupComplete(site,view,['new_street_surface']),false);
 assert.equal(meetupRoute(site,()=>null,view),null);
 assert.equal(meetupRoute(site,()=>56,view),null);
 assert.equal(meetupRoute(site,()=>0,{...view,player:at(player)}),null);
 const wrongFloor={...view,companion:at({...companion,y:2})};
 assert.equal(meetupRoute(site,r=>r==='companion'?0:7,wrongFloor),null);
 assert.equal(meetupComplete(site,{...view,player:at(player)},['new_street_surface']),true);
});
