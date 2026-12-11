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

import {createPosterProgramme,programmeActivity,readProgramme,PROGRAMME_KEY} from './poster-programme.mjs';
import {postcardKey} from './postcards.mjs';
const photoA={version:1,jpeg:'/9j/VGVzdEE='},photoB={version:1,jpeg:'/9j/VGVzdEI='},retake={version:1,jpeg:'/9j/VGVzdEM='};
function programmeTestStore(){
 const data=new Map();let fail=false;
 return {fail(){fail=true;},getItem:id=>data.get(id)??null,setItem(id,value){if(fail)throw Error('quota');data.set(id,value);}};
}
test('a poster programme needs both independently reviewed original-site photos and a conversation with Yeyan',()=>{
 const storage=programmeTestStore(),p=createPosterProgramme(storage),a='posterEast',b='posterWest';
 assert.equal(p.begin('ximen'),false);
 assert(p.begin('yeyan'));assert.equal(p.begin('yeyan'),false);
 storage.setItem(postcardKey(a),JSON.stringify(photoA));
 const confirmed=[{id:a,jpeg:photoA.jpeg},{id:b,jpeg:photoB.jpeg}];
 assert.equal(p.choose('yeyan',a,confirmed),null);
 storage.setItem(postcardKey(b),JSON.stringify(photoA));
 assert.equal(p.choose('yeyan',a,[confirmed[0],{id:b,jpeg:photoA.jpeg}]),null);
 storage.setItem(postcardKey(b),JSON.stringify(photoB));
 assert.equal(p.choose('xiaohua',a,confirmed),null);
 assert.equal(p.choose('yeyan',b,confirmed.slice(0,1)),null);
 assert.equal(p.choose('yeyan',b,confirmed).poster,b);
 assert.equal(p.choose('yeyan',a,confirmed),null);
 assert.deepEqual(p.state().photo,photoB);
 storage.setItem(postcardKey(b),JSON.stringify(retake));
 assert.deepEqual(createPosterProgramme(storage).state().photo,photoB);
 assert.deepEqual(JSON.parse(storage.getItem(postcardKey(a))),photoA);
});
test('selection declines a photo retaken while reviewing and never records a false finish on disk failure',()=>{
 const storage=programmeTestStore(),p=createPosterProgramme(storage),a='posterEast',b='posterWest';
 assert(p.begin('yeyan'));
 storage.setItem(postcardKey(a),JSON.stringify(photoA));storage.setItem(postcardKey(b),JSON.stringify(photoB));
 const given=[{id:a,jpeg:photoA.jpeg},{id:b,jpeg:photoB.jpeg}];
 storage.setItem(postcardKey(a),JSON.stringify(retake));
 assert.equal(p.choose('yeyan',b,given),null);
 storage.fail();
 assert.throws(()=>p.choose('yeyan',b,[{id:a,jpeg:retake.jpeg},given[1]]),/quota/);
 assert.equal(readProgramme(storage.getItem(PROGRAMME_KEY)).stage,'asked');
 assert.equal(readProgramme('{"version":1,"stage":"done","poster":"unexpected"}'),null);
});

test('actual postcard saves change the programme destination without advancing the story',()=>{
 const storage=programmeTestStore(),p=createPosterProgramme(storage),meet='yeyan_boardwalk';
 const project=()=>programmeActivity(createPosterProgramme(storage),meet);
 assert.deepEqual(project(),{step:'meet',node:meet,count:0});
 assert.equal(storage.getItem(PROGRAMME_KEY),null);
 assert(p.begin('yeyan'));
 assert.deepEqual(project(),{step:a.id,node:a.node,count:0,retake:false});
 storage.setItem(postcardKey(b.id),JSON.stringify(photoB));
 assert.deepEqual(project(),{step:a.id,node:a.node,count:1,retake:false});
 storage.setItem(postcardKey(a.id),JSON.stringify(photoB));
 assert.deepEqual(project(),{step:b.id,node:b.node,count:1,retake:true});
 storage.setItem(postcardKey(b.id),JSON.stringify(photoA));
 assert.deepEqual(project(),{step:'compare',node:meet,count:2});
 assert.equal(p.state().stage,'asked');
 assert(p.choose('yeyan',b.id,[{id:a.id,jpeg:photoB.jpeg},{id:b.id,jpeg:photoA.jpeg}]));
 storage.setItem(postcardKey(b.id),JSON.stringify(retake));
 assert.deepEqual(project(),{step:'album',count:2});
 assert.deepEqual(p.state().photo,photoA);
 storage.setItem(PROGRAMME_KEY,'{"version":0}');
 assert.equal(project(),null);
});

test('the optional programme handoff preserves the exact old print and owns one tailor receipt',()=>{
 const storage=programmeTestStore(),p=createPosterProgramme(storage);
 storage.setItem(PROGRAMME_KEY,JSON.stringify({version:1,stage:'done',poster:'posterEast',photo:photoA}));
 assert.equal(p.carry('xiaohua'),null);
 assert.equal(p.showTailor('xiaohua',p.state()),null);
 const print=p.carry('yeyan');assert.equal(print.review,'carrying');assert.equal(p.carry('yeyan'),null);
 assert.deepEqual(programmeActivity(p,'west','tailor'),{step:'tailor',node:'tailor',count:2});
 storage.setItem(postcardKey('posterEast'),JSON.stringify(retake));
 assert.equal(p.showTailor('yeyan',print),null);
 assert.equal(p.showTailor('xiaohua',{...print,photo:retake}),null);
 const saved=p.showTailor('xiaohua',print);
 assert.deepEqual(saved,{...print,review:'shown'});
 assert.equal(p.showTailor('xiaohua',print),null);
 assert.deepEqual(programmeActivity(createPosterProgramme(storage),'west','tailor'),{step:'album',count:2,reviewed:true});
 assert.deepEqual(createPosterProgramme(storage).state().photo,photoA);
 assert.deepEqual(JSON.parse(storage.getItem(postcardKey('posterEast'))),retake);
});

test('a failed tailor receipt write does not use the player’s print or mark it shown',()=>{
 const storage=programmeTestStore(),p=createPosterProgramme(storage);
 storage.setItem(PROGRAMME_KEY,JSON.stringify({version:1,stage:'done',poster:'posterWest',photo:photoB}));
 const print=p.carry('yeyan');storage.fail();
 assert.throws(()=>p.showTailor('xiaohua',print),/quota/);
 assert.deepEqual(p.state(),print);
});
