import test from 'node:test';
import assert from 'node:assert/strict';
import {meetupPlaces,meetupOptions,atMeetup,sameMeetupOrigin,meetupComplete,meetupTransit,meetupKey,readMeetups,saveMeetup} from './meetup.mjs';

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
