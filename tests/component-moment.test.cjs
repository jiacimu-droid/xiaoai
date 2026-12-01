const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const raw=fs.readFileSync('app/src/main/assets/runtime-log.js','utf8');
const patch=raw.slice(raw.indexOf('// ===== Component delivery and moment publishing reliability ====='));
function setup(){
 const notices=[],writes=[],records=[];
 const state={notices,writes,records,fail:false,readers:[],taskCalls:[]};
 const c={console:{warn(){}},CX_RE:null,cxGate(){},cxKinds(c){return c.allowed;},cxPrompt(){return 'schema\n\n【發不發·硬性·先讀這條】no';},
 DB:{set(){return true;}},IDBX:{walk(v,fn){if(!v||typeof v!=='object')return;for(const [k,val] of Object.entries(v)){if(typeof val==='string')fn(v,k,val);else if(val&&typeof val==='object')this.walk(val,fn);}},big(s){return s.length>20000;},async overflow(k,v){if(state.fail)throw Error('quota');writes.push(v);}},
 stickers:[],importStk(){},guessEmoFromName(){return '';},mngStk(){},
 window:{__IDBM:{}},localStorage:{setItem(k,v){if(state.fail)throw Error('quota');writes.push(JSON.parse(v));}},moments:records,
 openNewMomentModal(){},loadMomentImg(){},submitNewMoment(){},openMomentComposer(){},closeMomentComposer(){c.gzPending=[];},
 momentComposerPick(){},momentComposerPublish(){},tmpMomentImg:null,gzPending:[],gzRenderPreviews(){},gzMeName(){return 'me';},
 userProfile:{name:'me'},clockOf(){return '12:00';},toast(x){notices.push(x);},closeModal(){},renderMoments(){},
 setTimeout,clearTimeout,
 XD:{posts:[]},XEDIT:null,XQUOTE:null,XCMPIMG:'',__xuCache:null,XV:'home',XTAB:'for',
 xaCompose(...args){state.taskCalls.push(args);return 'task';},xaCloseCompose(){c.XEDIT=null;c.XQUOTE=null;c.XCMPIMG='';},
 xaRnd(){return 0;},xdRender(){},
 FileReader:class{readAsDataURL(){state.readers.push(this);}},
 Image:class{constructor(){this.width=32;this.height=32;}set src(v){this.onload();}},
 document:{getElementById(){return {value:''};}}
 };
 vm.createContext(c);vm.runInContext(patch,c);return {c,state};
}
test('all allowed components can send voluntarily, disabled cards rejected',()=>{
 const {c}=setup();for(const kind of ['letter','iphone','qq'])assert.equal(c.cxGate({allowed:[kind]},[{type:'card',kind}]).length,1);
 assert.equal(c.cxGate({allowed:[]},[{type:'card',kind:'qq'}]).length,0);
 assert.equal(c.cxGate({allowed:['qq']},[{type:'card',kind:'qq'},{type:'card',kind:'qq'}]).length,1);
 assert.match(c.cxPrompt({}),/不必等對方開口/);assert.doesNotMatch(c.cxPrompt({}),/先讀這條/);
 assert.equal('[组件:qq]{}[/组件]'.match(c.CX_RE).length,1);
});
test('image post commits once before reporting success and retains draft on failure',async()=>{
 const {c,state}=setup();c.gzPending=['data:image/jpeg;base64,'+'a'.repeat(25000)];
 state.fail=true;await c.momentComposerPublish();assert.equal(state.records.length,0);assert.equal(c.gzPending.length,1);assert.match(state.notices.at(-1),/未保存/);
 state.fail=false;await c.momentComposerPublish();assert.equal(state.records.length,1);assert.equal(c.gzPending.length,0);assert.match(state.notices.at(-1),/發布成功/);
});
test('publish while selected image is still reading is blocked',async()=>{
 const {c,state}=setup();const pending=c.momentComposerPick({files:[{}],value:'x'});
 await c.momentComposerPublish();assert.equal(state.records.length,0);assert.match(state.notices.at(-1),/正在讀取/);
 state.readers[0].onerror();await pending;assert.match(state.notices.at(-1),/讀取失敗/);
});

test('task composer remains callable after installing the X composer dispatch',()=>{
 const {c,state}=setup();const character={id:'c1'};
 assert.equal(c.xaCompose(character,'brief'),'task');
 assert.equal(state.taskCalls.length,1);assert.equal(state.taskCalls[0][0],character);
});
test('X image publishing rolls back failed writes, retains draft and retries once',async()=>{
 const {c,state}=setup();c.XCMPIMG='data:image/jpeg;base64,'+'a'.repeat(25000);
 state.fail=true;await c.xaSubmitPost();
 assert.equal(c.XD.posts.length,0);assert.match(state.notices.at(-1),/草稿已保留/);
 assert.ok(c.XCMPIMG.length>25000);
 state.fail=false;await c.xaSubmitPost();
 assert.equal(c.XD.posts.length,1);assert.match(state.notices.at(-1),/已發佈/);
 assert.equal(c.XCMPIMG,'');assert.equal(c.window.__IDBM.xappData,c.XD);
 assert.equal(state.writes.at(-1).posts.length,1);
});

test('sticker import continues after one invalid image and waits for the save',async()=>{
 const {c,state}=setup();const pending=c.importStk({files:[{name:'bad.png'},{name:'happy.png'}],value:'x'});
 state.readers[0].onerror();await Promise.resolve();await Promise.resolve();
 assert.equal(state.readers.length,2);state.readers[1].result='data:image/png;base64,'+'a'.repeat(24000);state.readers[1].onload();
 await pending;assert.equal(c.stickers.length,1);assert.equal(c.stickers[0].name,'happy');
 assert.match(state.notices.at(-1),/已導入 1 張表情，1 張讀取失敗/);assert.equal(state.writes.at(-1).length,1);
});
test('failed sticker storage leaves previous stickers intact and does not claim success',async()=>{
 const {c,state}=setup();c.stickers.push({name:'old',url:'old'});state.fail=true;
 const pending=c.importStk({files:[{name:'new.png'}],value:'x'});
 state.readers[0].result='data:image/png;base64,'+'a'.repeat(24000);state.readers[0].onload();await pending;
 assert.equal(c.stickers.length,1);assert.equal(c.stickers[0].name,'old');assert.match(state.notices.at(-1),/未保存/);
});
test('small images use compatible IndexedDB references before localStorage write',async()=>{
 const {c,state}=setup();const stored=new Map();let written;
 c.crypto=require('node:crypto').webcrypto;c.TextEncoder=TextEncoder;
 c.indexedDB={open(){const request={};queueMicrotask(()=>{request.result={transaction(){const tx={objectStore(){return {put(v,k){stored.set(k,v);}};}};queueMicrotask(()=>tx.oncomplete());return tx;}};request.onsuccess();});return request;}};
 c.localStorage.setItem=(k,v)=>{if(v.includes('data:image/'))throw Error('quota');written=JSON.parse(v);};
 c.gzPending=['data:image/png;base64,abc'];await c.momentComposerPublish();
 assert.equal(state.records.length,1);assert.match(written[0].img,/^@@idb@@media_/);
 assert.equal(stored.get(written[0].img.slice('@@idb@@'.length)),c.moments[0].img);
 assert.match(state.notices.at(-1),/發布成功/);
});
