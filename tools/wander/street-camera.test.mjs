import test from 'node:test';
import assert from 'node:assert/strict';
import {readStreetCamera,streetFrameChoices,storeStreetFrame,removeStreetFrame,sameStreetFrame,streetPhotoPins,STREET_CAMERA_KEY} from './street-camera.mjs';
import {wallPhotoRecord,readWallPhoto} from "./home-wall-photo.mjs";
const jpg=(mark='8')=>'data:image/jpeg;base64,/9j/'+mark+'A==';
const disk=()=>({map:new Map(),fails:false,getItem(k){return this.map.get(k)??null;},setItem(k,v){if(this.fails)throw Error('quota');this.map.set(k,v);}});
test('street photos store only valid JPEGs; a full album never replaces old photos',()=>{
 const s=disk();assert.deepEqual(readStreetCamera(s.getItem(STREET_CAMERA_KEY)),[]);
 assert.equal(storeStreetFrame(s,'data:image/svg+xml,abc'),null);
 assert.deepEqual(s.map.size,0);
 for(const id of ['1','2','3'])assert(storeStreetFrame(s,jpg(id)));
 const before=s.getItem(STREET_CAMERA_KEY);
 assert.deepEqual(readStreetCamera(before).map(x=>x.jpeg[4]),['3','2','1']);
 assert.equal(storeStreetFrame(s,jpg('4')),null);
 assert.equal(s.getItem(STREET_CAMERA_KEY),before);
});
test('stale selected photo, bad storage and failed writes do not delete an unrelated picture',()=>{
 const s=disk();storeStreetFrame(s,jpg('1'));const old=storeStreetFrame(s,jpg('2'));
 storeStreetFrame(s,jpg('3'));const raw=s.getItem(STREET_CAMERA_KEY);
 assert.equal(removeStreetFrame(s,old,0),null);
 assert.equal(s.getItem(STREET_CAMERA_KEY),raw);
 s.fails=true;assert.throws(()=>removeStreetFrame(s,readStreetCamera(raw),1));assert.equal(s.getItem(STREET_CAMERA_KEY),raw);
 s.fails=false;assert.deepEqual(removeStreetFrame(s,readStreetCamera(raw),1).map(x=>x.jpeg[4]),['3','1']);
 s.setItem(STREET_CAMERA_KEY,'bad cached data');
 assert.equal(storeStreetFrame(s,jpg('4')),null);assert.equal(s.getItem(STREET_CAMERA_KEY),'bad cached data');
});
test('frame choices are ordered, keep their selected JPEG, and reject a removed or unreadable source',()=>{
 const s=disk();storeStreetFrame(s,jpg('1'));const album=storeStreetFrame(s,jpg('2'));
 const choices=streetFrameChoices(album,s);
 assert.deepEqual(choices.map(x=>[x.key,x.kind,x.record.jpeg]),[
  ['street-snapshot-1','street-snapshot',album[0].jpeg],['street-snapshot-2','street-snapshot',album[1].jpeg],
 ]);
 const displayed=wallPhotoRecord(choices[1].kind,choices[1].record);
 storeStreetFrame(s,jpg('3'));assert(choices.every(x=>x.available()));
 removeStreetFrame(s,readStreetCamera(s.getItem(STREET_CAMERA_KEY)),2);
 assert(choices[0].available());assert(!choices[1].available());
 assert.deepEqual(readWallPhoto(JSON.stringify(displayed)),displayed,'physical frame saves its own selected copy');
 s.setItem(STREET_CAMERA_KEY,'bad cached data');assert(!choices[0].available());
 assert.deepEqual(streetFrameChoices(null,s),[]);
});

test('only a nearby connected map pin on the same floor with a clear approach is saved',()=>{
 const a={id:'lane_a',x:2,y:0,z:1},b={id:'lane_b',x:4,y:0,z:1},
  isolated={id:'not_a_walk_node',x:6,y:0,z:1};
 const layout={nodes:[a,b,isolated],edges:[[a.id,b.id]],terrain:{walkable:[[0,8,0,4]],obstacles:[]}};
 const pins=streetPhotoPins(layout);
 const still={...a,x:2.4,target:null,moving:false};
 assert.deepEqual(pins.at(still),a);
 assert.deepEqual(pins.resolve(a),a);
 for(const unsuitable of [{...still,target:b.id},{...still,moving:true},{...still,y:.4},{...still,x:3},{...still,x:6}])
  assert.equal(pins.at(unsuitable),null);
 assert.equal(pins.resolve(isolated),null);
 assert.equal(streetPhotoPins({...layout,nodes:[{...a,x:2.3},b]}).resolve(a),null);
 const wall=streetPhotoPins({...layout,terrain:{...layout.terrain,obstacles:[[2.33,2.38,.8,1.2]]}});
 assert.equal(wall.at({...still,x:2.75}),null);
});

test('old pictures still display; unknown pin metadata never corrupts JPEG; equal shots keep distinct pins',()=>{
 const s=disk(),pin={id:'lane_1',x:2,y:0,z:3},other={...pin,id:'lane_2',x:2.4};
 storeStreetFrame(s,jpg('1'));storeStreetFrame(s,jpg('2'),pin);
 const before=readStreetCamera(s.getItem(STREET_CAMERA_KEY));
 assert.deepEqual(before[0].pin,pin);assert.equal(before[1].pin,undefined);
 assert.deepEqual(readStreetCamera(JSON.stringify({version:1,photos:[{...before[0],pin:{...pin,id:'<bad>'}}]})),
  [{version:1,jpeg:before[0].jpeg}]);
 const after=storeStreetFrame(s,jpg('2'),other);
 assert.equal(sameStreetFrame(after[0],before[0]),false);
 assert.equal(sameStreetFrame(after[1],before[0]),true);
 assert.equal(removeStreetFrame(s,[after[1],after[0],after[2]],0),null);
});
