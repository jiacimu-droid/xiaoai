const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const src=fs.readFileSync('app/src/main/assets/phone-bridge.js','utf8');
const marker='/* X posting regression compatibility:';
const patch=src.slice(src.indexOf(marker));
function env(){
 let composer={};const input={value:'my draft'};const saves=[],notes=[];
 let resolve;const role={uid:'role1',name:'Role'};
 const ctx={XD:{posts:[{id:'old-ai',uid:'role1'},{id:'mine',uid:'me',quote:'old-ai',text:'old post'},{id:'discard',uid:'role1'}],notifs:[],dms:[]},
 XCOMP:true,XCMPIMG:'',XEDIT:null,XQUOTE:null,XV:'home',XTAB:'for',XBUSY:false,
 document:{getElementById(id){return id==='xCmp'?composer:id==='xCmpTxt'&&composer?input:null;}},
 xaGen(){},xaSubmitPost(){},xaCompose(){},xdRender(){composer=null;},
 xaCloseCompose(){composer=null;ctx.XCOMP=false;},xaSave(){saves.push(JSON.parse(JSON.stringify(ctx.XD.posts)));},
 xaUsers:()=>[{uid:'me',name:'Me'},role],xaMe:()=>({uid:'me',name:'Me'}),
 activeApi:()=>({}),sendChat:()=>new Promise(r=>{resolve=r;}),parseJsonLoose:JSON.parse,
 clockOf:()=> '12:00',xaRnd:()=>1,toast:s=>notes.push(s)};
 vm.runInNewContext(patch,ctx);
 return {ctx,saves,notes,input,composer:()=>composer,reply:x=>resolve(JSON.stringify(x))};
}
test('manual post survives an in-flight AI timeline refresh including quoted post',async()=>{
 const e=env();const pending=e.ctx.xaGen(true);
 e.ctx.xaSubmitPost();
 assert.equal(e.saves[0][0].uid,'me');
 e.reply({posts:[{name:'Role',text:'fresh'}]});await pending;
 const ids=e.ctx.XD.posts.map(p=>p.id);
 assert.ok(ids.includes('mine'));assert.ok(ids.includes('old-ai'));assert.ok(!ids.includes('discard'));
 assert.ok(e.ctx.XD.posts.some(p=>p.uid==='me'&&p.text==='my draft'));
 assert.ok(e.ctx.XD.posts.some(p=>p.uid==='role1'&&p.text==='fresh'));
 assert.ok(e.saves.at(-1).some(p=>p.text==='my draft'));
});
test('timeline refresh does not destroy a composer or its unsent draft',async()=>{
 const e=env();const before=e.composer();
 const pending=e.ctx.xaGen(true);e.reply({posts:[{name:'Role',text:'fresh'}]});await pending;
 assert.equal(e.composer(),before);assert.equal(e.input.value,'my draft');
});
test('a standalone image post is saved with the selected image',()=>{
 const e=env();e.input.value='';e.ctx.XCMPIMG='data:image/jpeg;base64,abc';e.ctx.xaSubmitPost();
 assert.equal(e.ctx.XD.posts[0].img,'data:image/jpeg;base64,abc');
 assert.equal(e.ctx.XD.posts[0].uid,'me');
 assert.equal(e.saves.length,1);
});
test('an empty AI refresh leaves existing posts untouched',async()=>{
 const e=env();const before=e.ctx.XD.posts;const pending=e.ctx.xaGen(true);
 e.reply({posts:[]});await pending;assert.equal(e.ctx.XD.posts,before);assert.equal(e.saves.length,0);
});
