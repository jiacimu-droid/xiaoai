import test from 'node:test';
import assert from 'node:assert/strict';
import {POSTCARDS,postcardAt,postcardFrame,postcardLayout,postcardPlan,savePostcard,readPostcard} from './postcards.mjs';
import {wallPhotoRecord,readWallPhoto,wallPhotoTitle} from './home-wall-photo.mjs';
import {atlasPlaces} from './route-atlas.mjs';
const a=POSTCARDS[0],b=POSTCARDS[1];
const original={chunks:[{id:'center',url:'models/district_center.glb'}],
 terrain:{obstacles:[],walkable:[[-9,-1,-3,-2]]},nodes:[
 {id:'north_6',x:-3,y:.155,z:-2.34},{id:b.node,x:-7,y:.155,z:-2.34}],edges:[['north_6',b.node]]};
const layout=postcardLayout(original);
test('the two original storefront waypoints appear only on the matching map',()=>{
 const [p,q]=postcardPlan(layout);
 assert.equal(layout.terrain,original.terrain);
 assert.deepEqual(layout.edges[0],original.edges[0]);
 assert.equal(postcardPlan(original),null);
 assert.deepEqual(atlasPlaces(layout).map(p=>p.name),[a.label,b.label]);
 assert.equal(postcardPlan({...layout,chunks:[]}),null);
 assert.deepEqual(atlasPlaces({...layout,chunks:[]}),[]);
 assert(postcardAt({...p.point,target:null,moving:false},p));
 assert(!postcardAt({...p.point,target:null,moving:false},q));
 assert(!postcardAt({...p.point,target:null,moving:true},p));
 assert(!postcardAt({...p.point,target:null,moving:false,y:2},p));
});
test('a missing, moved or untextured original poster cannot supply a camera shot',()=>{
 const T={Vector3:class{}};
 const part={isMesh:true,visible:true,material:{name:'Street_M_posters_wall',map:{}},getWorldPosition:()=>a};
 const chunk={status:'loaded',url:'models/district_center.glb',root:{getObjectByName:name=>name===a.mesh?part:null}};
 const good=postcardFrame(T,chunk,a.id);
 assert.deepEqual(good.aim,{x:a.x,y:a.y,z:a.z});assert.equal(good.stillLife,true);
 assert.equal(postcardFrame(T,chunk,b.id),null);
 const sanitized={...part,userData:{name:b.mesh},getWorldPosition:()=>b};
 const imported={...chunk,root:{getObjectByName:()=>null,traverse:fn=>fn(sanitized)}};
 assert.deepEqual(postcardFrame(T,imported,b.id)?.aim,{x:b.x,y:b.y,z:b.z});
 assert.equal(postcardFrame(T,{...chunk,status:'loading'},a.id),null);
 part.getWorldPosition=()=>({...a,z:0});assert.equal(postcardFrame(T,chunk,a.id),null);
 part.getWorldPosition=()=>a;part.material.map=null;assert.equal(postcardFrame(T,chunk,a.id),null);
});
test('real local snapshots are independent, preserve old pictures on failure, and fit the same wall frame',()=>{
 const bucket=new Map(),storage={getItem:k=>bucket.get(k),setItem:(k,v)=>bucket.set(k,v)};
 const jpg='data:image/jpeg;base64,/9j/RkAA',second='data:image/jpeg;base64,/9j/QwAA';
 const orig=savePostcard(storage,a.id,jpg,true);
 assert.equal(savePostcard(storage,b.id,jpg,false),null);
 assert.equal(savePostcard(storage,a.id,'https://example.net',true),null);
 const hung=JSON.stringify(wallPhotoRecord(a.id,orig));
 assert.deepEqual(readWallPhoto(hung),{...orig,kind:a.id});
 assert.equal(wallPhotoTitle(a.id),a.label);
 assert.deepEqual(readPostcard(storage,a.id),orig);
 savePostcard(storage,a.id,second,true);
 assert.notEqual(readPostcard(storage,a.id).jpeg,readWallPhoto(hung).jpeg);
 const denied={...storage,setItem(){throw Error('quota');}};
 assert.throws(()=>savePostcard(denied,a.id,jpg,true));
 assert.notEqual(readPostcard(storage,a.id).jpeg,orig.jpeg);
 assert.equal(readPostcard(storage,b.id),null);
});
