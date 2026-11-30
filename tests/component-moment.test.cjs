const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const raw=fs.readFileSync('app/src/main/assets/runtime-log.js','utf8');
const patch=raw.slice(raw.indexOf('// ===== Component delivery and moment publishing reliability ====='));
function setup(){
 const notices=[],writes=[],records=[];
 const state={notices,writes,records,fail:false,readers:[]};
 const c={console:{warn(){}},CX_RE:null,cxGate(){},cxKinds(c){return c.allowed;},cxPrompt(){return 'schema\n\n【發不發·硬性·先讀這條】no';},
 DB:{set(){return true;}},IDBX:{walk(v,fn){for(const x of v)for(const [k,val] of Object.entries(x))if(typeof val==='string')fn(x,k,val);},big(s){return s.length>20000;},async overflow(k,v){if(state.fail)throw Error('quota');writes.push(v);}},
 window:{__IDBM:{}},localStorage:{setItem(k,v){if(state.fail)throw Error('quota');writes.push(JSON.parse(v));}},moments:records,
 openNewMomentModal(){},loadMomentImg(){},submitNewMoment(){},openMomentComposer(){},closeMomentComposer(){c.gzPending=[];},
 momentComposerPick(){},momentComposerPublish(){},tmpMomentImg:null,gzPending:[],gzRenderPreviews(){},gzMeName(){return 'me';},
 userProfile:{name:'me'},clockOf(){return '12:00';},toast(x){notices.push(x);},closeModal(){},renderMoments(){},
 FileReader:class{readAsDataURL(){state.readers.push(this);}},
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
