const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('app/src/main/assets/index.html','utf8');
const source=fs.readFileSync('app/src/main/assets/js/workbench.js','utf8');

function setup(){
 const nodes={},events={},store=new Map(),calls=[];
 function element(){
  return {value:'',textContent:'',children:[],attrs:{},contentWindow:{},
   append(...el){this.children.push(...el);},prepend(el){this.children.unshift(el);},
   setAttribute(k,v){this.attrs[k]=v;},replaceChildren(){this.children=[];},
   querySelectorAll(){return [];},focus(){},scrollIntoView(){},remove(){this.removed=true;}
  };
 }
 for(const [,id] of html.matchAll(/id="(workbench|bench\w+)"/g))nodes[id]=element();
 const document={getElementById:id=>nodes[id],createElement:element,addEventListener(){}};
 const window={addEventListener(k,fn){events[k]=fn;}};
 const env={window,document,Blob,AbortController,confirm:()=>true,toast(){},setTimeout,clearTimeout,
  DB:{get:(k,d)=>store.get(k)??d,set(k,v,wait){assert.equal(wait,true);store.set(k,v);return true;}},
  activeApi:()=>({model:'test',key:'private'}),sendChatRaw:async(_,messages,opts)=>{
   calls.push({messages,opts});return env.result;
  }};
 vm.runInNewContext(source,env);
 window.XaWorkbench.open();
 const $=id=>nodes['bench'+id];
 const click=id=>$(id).onclick();
 function message(el,data,origin='null'){
  let stopped=false;
  events.message({source:el.contentWindow,data,origin,stopImmediatePropagation(){stopped=true;}});
  return stopped;
 }
 return {env,window,store,calls,$,click,message,latest:()=>$('Stage').children.at(-1)};
}

test('the workbench intercepts its sandbox messages before the legacy widget handlers',()=>{
 assert.ok(html.indexOf('src="js/workbench.js"')<html.indexOf('src="js/core.js"'));
 const {click,$,latest,message,window}=setup();
 click('New');$('Code').value='<p>demo</p>';click('Preview');
 const el=latest();
 assert.equal(el.attrs.sandbox,'allow-scripts');
 assert.match(el.srcdoc,/default-src 'none'/);
 assert.match(el.srcdoc,/connect-src 'none'/);
 assert.match(el.srcdoc,/frame-src 'none'/);
 assert.equal(message(el,{type:'wyPut'}),true);
 assert.equal(message({contentWindow:{}},{type:'wyPut'}),false);
 window.XaWorkbench.leave();
 assert.ok(el.removed);
 assert.equal(message(el,{type:'cmp'}),true);
});

test('manual apps persist private data only in run mode and keep it on edits',async()=>{
 const {calls,$,store,click,latest,message}=setup();
 const read=()=>store.get('workbenchApps');
 const run=()=>$('List').children[0].children[0].onclick();
 click('New');$('Name').value='計數';$('Code').value='<p>demo</p>';
 click('Preview');
 const encoded=JSON.stringify([['n','</script><p id="unsafe">']]);
 const saveData={type:'bench-store',encoded};
 message(latest(),saveData);
 await click('Action');
 assert.equal(read()[0].storage,'[]');
 const id=read()[0].id;
 run();message(latest(),saveData,'https://example.test');
 message(latest(),{...saveData,encoded:'[[1,2]]'});
 await click('Back');
 assert.equal(read()[0].storage,'[]');
 run();message(latest(),saveData);
 await click('Action');
 $('Name').value='更新';await click('Save');
 assert.equal(read().length,1);assert.equal(read()[0].id,id);assert.equal(read()[0].storage,encoded);
 run();assert.ok(!latest().srcdoc.includes('<p id="unsafe">'));
 await click('Action');await click('Delete');
 assert.equal(read().length,0);
 assert.equal(calls.length,0);
});

test('generation uses only the requested source, never auto-runs, and preserves the draft after incomplete output',async()=>{
 const {env,calls,$,click,latest,store}=setup();
 const code='<html><title>記錄</title><p>hello</p></html>';
 env.result='\x60\x60\x60html\n'+code+'\n\x60\x60\x60';
 $('Prompt').value='做個記錄本';await click('Generate');
 assert.equal(calls.length,1);
 assert.equal(calls[0].opts.auxiliary,true);
 assert.ok(calls[0].opts.signal);
 assert.equal(calls[0].messages[1].content,'做個記錄本');
 assert.doesNotMatch(JSON.stringify(calls[0].messages),/private/);
 assert.equal($('Name').value,'記錄');assert.equal($('Code').value,code);
 assert.equal(latest(),undefined);assert.equal(store.size,0);
 $('Change').value='加個按鈕';env.result='<html><div>truncated';
 await click('Improve');
 assert.equal($('Code').value,code);assert.match($('Notice').textContent,/完整 HTML/);
 env.result='<html><button>go</button></html>';await click('Improve');
 assert.equal($('Code').value,env.result);
 click('Undo');assert.equal($('Code').value,code);
 assert.equal(store.size,0);
});

test('failed writes, oversized imports, cancellation and lack of an API do not replace the draft or run code',async()=>{
 const {env,$,click,latest,store}=setup();
 $('Prompt').value='create';
 env.activeApi=()=>null;await click('Generate');
 assert.match($('Notice').textContent,/接口/);
 await $('File').onchange({target:{files:[{size:300000}]}});
 assert.match($('Notice').textContent,/256 KB/);
 env.activeApi=()=>({model:'demo'});
 let done;env.sendChatRaw=()=>new Promise(resolve=>{done=resolve;});
 const active=click('Generate');await click('Back');done('<html>late</html>');await active;
 assert.equal($('Library').hidden,false);assert.equal(latest(),undefined);
 await $('File').onchange({target:{files:[{name:'note.html',size:20,text:async()=>'<b>draft</b>'}]}});
 assert.equal($('Name').value,'note');
 env.DB.set=async()=>false;await click('Save');
 assert.equal(store.size,0);assert.equal($('Code').value,'<b>draft</b>');
 assert.equal($('Editor').hidden,false);assert.match($('Notice').textContent,/失敗/);
});

test('the example has a functional isolated localStorage and no access to the host DB',()=>{
 const {click,latest}=setup();click('Example');click('Preview');
 const scripts=[...latest().srcdoc.matchAll(/<script>([\s\S]*?)<\/script>/g)];
 const nodes={},messages=[];
 const context={addEventListener(){},DOMException,parent:{postMessage:m=>messages.push(m)},
  document:{addEventListener(){},getElementById(id){return nodes[id]??={style:{}};}}};
 context.window=context;
 vm.createContext(context);
 for(const [,script] of scripts)vm.runInContext(script,context);
 assert.equal(nodes.count.textContent,0);
 nodes.more.onclick();assert.equal(nodes.count.textContent,1);
 assert.equal(messages.length,1);
 assert.equal(messages[0].type,'bench-store');
 assert.throws(()=>context.localStorage.setItem('x','a'.repeat(66000)),/儲存|保存/);
 assert.equal(context.localStorage.getItem('x'),null);
 assert.equal(context.localStorage.getItem('apis'),null);
});

test('same-length edits outside the media sample survive workbench storage overflow',async()=>{
 const src=fs.readFileSync('app/src/main/web-src/core/01-storage.js','utf8');
 const values=new Map(),records=new Map();
 const disk={setItem:(k,v)=>records.set(k,v)};
 const indexedDB={open(){
  const req={result:{transaction(){
   const tx={objectStore:()=>({
    put(v,k){values.set(k,v);queueMicrotask(()=>tx.oncomplete());},
    get(k){const q={result:values.get(k)};queueMicrotask(()=>q.onsuccess({target:q}));return q;}
   })};return tx;
  }}};
  queueMicrotask(()=>req.onsuccess({target:req}));return req;
 }};
 const idb=vm.runInNewContext(src.slice(0,src.indexOf('const DB='))+';IDBX',{window:{},indexedDB,localStorage:disk});
 const key='workbenchApps';
 for(const ch of ['x','y']){
  const html='<div>'+'a'.repeat(4500)+ch+'a'.repeat(18000)+'</div>';
  await idb.overflow(key,[{html}]);
  const saved=JSON.parse(records.get(key));
  assert.match(saved[0].html,/^@@idb@@/);
  await idb.resolve(saved);
  assert.equal(saved[0].html,html);
 }
});
