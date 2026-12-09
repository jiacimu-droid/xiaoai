import test from 'node:test';
import assert from 'node:assert/strict';
import {readStreetCamera,storeStreetFrame,removeStreetFrame,STREET_CAMERA_KEY} from './street-camera.mjs';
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
