const test=require('node:test'),fs=require('node:fs');
const src=fs.readFileSync('app/src/main/web-src/core/01-storage.js','utf8').split('let apis=DB.get')[0];
const compile=new Function('window','localStorage','indexedDB','toast','console',src+'\nreturn {DB,IDBX};');

function fixture(){
 const values=new Map(),blobs=new Map(),warn=[];
 let failPut=false,failPointer=false;
 const localStorage={
  getItem:k=>values.has(k)?values.get(k):null,
  setItem(k,v){
   v=String(v);
   const size=[...values].filter(([key])=>key!==k).reduce((n,[key,val])=>n+key.length+val.length,0)+k.length+v.length;
   if(size>1200||(failPointer&&k==='stageSessionsV1'&&v.includes('__xaStageSessionsSnapshot'))){const e=new Error('quota');e.name='QuotaExceededError';throw e;}
   values.set(k,v);
  }
 };
 const indexedDB={open(){
  const req={};
  Promise.resolve().then(()=>{req.onsuccess({target:{result:{
   transaction(){const tx={objectStore(){return {
    put(value,key){Promise.resolve().then(()=>{if(failPut){tx.error=new Error('disk');tx.onabort();}else{blobs.set(key,value);tx.oncomplete();}});},
    get(key){const q={};Promise.resolve().then(()=>{q.result=blobs.get(key);q.onsuccess();});return q;}
   };}};return tx;}
  }}});});
  return req;
 }};
 function boot(){const window={};const api=compile(window,localStorage,indexedDB,x=>warn.push(x),{error(){}});return {...api,window};}
 return {boot,values,blobs,localStorage,setFailPut:v=>failPut=v,setFailPointer:v=>failPointer=v};
}
const key='stageSessionsV1';
function rec(n){return {cat:[{id:'s_1',tid:'cat',msgs:Array.from({length:n},(_,i)=>({role:i%2?'ai':'me',text:'普通长度聊天 '+i+' x'.repeat(24)}))}]};}
async function check(){
 const fx=fixture(),a=fx.boot();
 if(await a.DB.set(key,rec(2),true)!==true)throw Error('small write');
 if(await a.DB.set(key,rec(80),true)!==true)throw Error('overflow');
 const raw=fx.values.get(key);
 if(!raw.includes('__xaStageSessionsSnapshot'))throw Error('missing pointer');
 const b=fx.boot();
 if(!b.IDBX.stageNeedsLoad())throw Error('not pending');
 if(await b.DB.set(key,rec(1),true)!==false)throw Error('overwrote unhydrated history');
 if(!await b.IDBX.stageReady()||JSON.stringify(b.DB.get(key,{}))!==JSON.stringify(rec(80)))throw Error('restart');
 const exportValue=JSON.parse(raw);
 await b.IDBX.resolve(exportValue);
 if(JSON.stringify(exportValue)!==JSON.stringify(rec(80)))throw Error('backup export');
 if(await b.DB.set(key,rec(81),true)!==true)throw Error('second write');
 const old=fx.values.get(key);
 fx.setFailPut(true);
 if(await b.DB.set(key,rec(82),true)!==false||fx.values.get(key)!==old)throw Error('failed disk');
 fx.setFailPut(false);fx.setFailPointer(true);
 if(await b.DB.set(key,rec(82),true)!==false||fx.values.get(key)!==old)throw Error('failed pointer');
 fx.setFailPointer(false);
 const c=fx.boot();
 if(!await c.IDBX.stageReady()||JSON.stringify(c.DB.get(key,{}))!==JSON.stringify(rec(81)))throw Error('lost old history');
 for(let i=82;i<90;i++)if(!await c.DB.set(key,rec(i),true))throw Error('continued write');
 if(fx.blobs.size!==2)throw Error('unbounded snapshots');
 const d=fx.boot();if(!await d.IDBX.stageReady()||JSON.stringify(d.DB.get(key,{}))!==JSON.stringify(rec(89)))throw Error('latest restart');
 // If the committed blob is unavailable, fail closed instead of clearing records.
 const marker=JSON.parse(fx.values.get(key)).__xaStageSessionsSnapshot;
 fx.blobs.delete(marker.slice('@@idb@@'.length));
 const broken=fx.boot();
 if(await broken.IDBX.stageReady()!==false||await broken.DB.set(key,rec(1),true)!==false)throw Error('missing blob accepted');
 return 'PASS: small writes, short-message quota overflow, reboot, unhydrated write guard, backup resolution, disk failure, pointer failure, bounded two-slot snapshots, missing blob guard';
}

test('long theatre history survives quota, restart and failed writes without data loss',check);
