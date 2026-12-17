
// ===== STORAGE =====
// ===== STORAGE OVERFLOW (IndexedDB) =====
window.__IDBM=window.__IDBM||{};
// These flags describe only work in the current WebView, never durable character state.
function xaPersistJSON(k,v){return JSON.stringify(v,k==='chars'?((key,value)=>['_replying','_typing','_q','__memBusy'].includes(key)?undefined:value):undefined);}
const IDBX=(function(){
 const REF='@@idb@@';
 let dbp=null; const done={};
 const STAGE='stageSessionsV1', STAGE_ROOT='__xaStageSessionsSnapshot';
 let stageLoad=null;
 function db(){ if(dbp)return dbp; dbp=new Promise((res,rej)=>{ try{ const r=indexedDB.open('xa_overflow_v1',1); r.onupgradeneeded=ev=>{ try{ev.target.result.createObjectStore('b');}catch(e){} }; r.onsuccess=ev=>res(ev.target.result); r.onerror=()=>rej(r.error||new Error('idb')); }catch(e){ rej(e); } }); return dbp; }
 // App code and state may have a one-character edit anywhere. Sampling only
 // three slices would restore the old version after a same-length edit.
 function h(s,full){
  let x=2166136261>>>0;
  const starts=full?[0]:[0,Math.max(0,(s.length>>1)-500),Math.max(0,s.length-1000)];
  for(const st of starts){
   const en=full?s.length:Math.min(s.length,st+1000);
   for(let i=st;i<en;i++){x^=s.charCodeAt(i);x=Math.imul(x,16777619);}
  }
  return (full?'wb':'')+(x>>>0).toString(36)+'_'+s.length;
 }
 function put(key,val,replace=false){ if(!replace&&done[key])return done[key]; const p=db().then(d=>new Promise((res,rej)=>{ try{ const t=d.transaction('b','readwrite'); t.objectStore('b').put(val,key); t.oncomplete=()=>res(true); t.onerror=()=>rej(t.error||new Error('put')); t.onabort=()=>rej(t.error||new Error('put')); }catch(e){ rej(e); } })); if(!replace){done[key]=p; p.catch(()=>{ delete done[key]; });} return p; }
 function get(key){ return db().then(d=>new Promise((res,rej)=>{ try{ const rq=d.transaction('b').objectStore('b').get(key); rq.onsuccess=()=>res(rq.result); rq.onerror=()=>rej(rq.error||new Error('get')); }catch(e){ rej(e); } })); }
 function walk(v,cb){ if(Array.isArray(v)){ for(let i=0;i<v.length;i++){ const x=v[i]; if(typeof x==='string')cb(v,i,x); else if(x&&typeof x==='object')walk(x,cb); } } else if(v&&typeof v==='object'){ for(const k of Object.keys(v)){ const x=v[k]; if(typeof x==='string')cb(v,k,x); else if(x&&typeof x==='object')walk(x,cb); } } }
 function big(s){ return s.length>20000&&s.indexOf(REF)!==0; }
 function isRef(s){ return typeof s==='string'&&s.length>REF.length&&s.indexOf(REF)===0; }
 function stageRef(v){
  const ref=v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===1?v[STAGE_ROOT]:null;
  return ref===REF+STAGE+'_0'||ref===REF+STAGE+'_1'?ref:null;
 }
 function stagePointer(){try{return stageRef(JSON.parse(localStorage.getItem(STAGE)));}catch(_){return null;}}
 function stageNeedsLoad(){
  if(Object.prototype.hasOwnProperty.call(window.__IDBM,STAGE))return false;
  const raw=localStorage.getItem(STAGE);
  return !!raw&&raw.includes(REF);
 }
 async function resolve(v,strict=false){
  const root=stageRef(v);
  if(root){
   const value=await get(root.slice(REF.length));
   if(typeof value!=='string')throw new Error('剧场历史存档不可读取');
   const restored=JSON.parse(value);
   if(!restored||typeof restored!=='object'||Array.isArray(restored)||stageRef(restored))throw new Error('剧场历史存档格式错误');
   await resolve(restored,true);
   delete v[STAGE_ROOT];
   Object.assign(v,restored);
   return true;
  }
  const refs=[]; walk(v,(p,k,s)=>{ if(isRef(s))refs.push({p,k,key:s.slice(REF.length)}); });
  if(!refs.length)return false;
  const vals=await Promise.all(refs.map(r=>strict?get(r.key):get(r.key).catch(()=>null)));
  if(strict&&vals.some(val=>typeof val!=='string'))throw new Error('剧场历史引用不可读取');
  refs.forEach((r,i)=>{const val=vals[i];r.p[r.k]=(typeof val==='string')?val:'';});
  return true;
 }
 function stageReady(){
  if(!stageNeedsLoad())return Promise.resolve(true);
  if(stageLoad)return stageLoad;
  const raw=localStorage.getItem(STAGE);
  stageLoad=Promise.resolve().then(async()=>{
   const value=JSON.parse(raw);
   if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('剧场历史格式错误');
   await resolve(value,true);
   // Never publish an outdated hydration result over a newer saved snapshot.
   if(localStorage.getItem(STAGE)!==raw)return false;
   window.__IDBM[STAGE]=value;
   return true;
  }).catch(e=>{console.error('[剧场历史读取]',e);return false;}).finally(()=>{stageLoad=null;});
  return stageLoad;
 }
 async function overflowStage(orig){
  // The WebView quota is shared with other features. A transcript made of
  // thousands of ordinary short messages needs a whole-value spill, not
  // only the existing per-string (>20k characters) image/text spill.
  const json=xaPersistJSON(STAGE,orig);
  const previous=stagePointer();
  const key=STAGE+(previous===REF+STAGE+'_0'?'_1':'_0');
  // Alternate two reusable slots: the committed pointer remains readable if
  // IndexedDB or localStorage fails. No unbounded snapshot accumulation.
  await put(key,json,true);
  localStorage.setItem(STAGE,JSON.stringify({[STAGE_ROOT]:REF+key}));
  window.__IDBM[STAGE]=orig;
 }

 function overflow(k,orig){ if(k===STAGE)return overflowStage(orig); let clone; try{ clone=JSON.parse(xaPersistJSON(k,orig)); }catch(e){ return Promise.reject(e); } const items=[]; walk(clone,(p,key,s)=>{ if(big(s))items.push({p,key,s,h:h(s,k==='workbenchApps')}); }); if(!items.length)return Promise.reject(new Error('no-big')); return Promise.all(items.map(it=>put(it.h,it.s))).then(()=>{ items.forEach(it=>{ it.p[it.key]=REF+it.h; }); localStorage.setItem(k,JSON.stringify(clone)); window.__IDBM[k]=orig; }).catch(e=>{ throw e; }); }
 return {REF,resolve,overflow,big,isRef,walk,stagePointer,stageNeedsLoad,stageReady};
})();
const DB={
get:(k,d)=>{try{if(Object.prototype.hasOwnProperty.call(window.__IDBM,k))return window.__IDBM[k];const s=localStorage.getItem(k);if(s===null)return d;const v=JSON.parse(s);return v==null?d:v}catch(e){return d}},
set:(k,v,confirmOverflow=false)=>{try{if(k==='stageSessionsV1'){if(IDBX.stageNeedsLoad())return false;if(IDBX.stagePointer())return IDBX.overflow(k,v).then(()=>true,e=>{console.error('[剧场历史保存]',e);return false;});}localStorage.setItem(k,xaPersistJSON(k,v));window.__IDBM[k]=v;return true}catch(e){try{var q=e&&(e.name==='QuotaExceededError'||e.name==='NS_ERROR_DOM_QUOTA_REACHED'||e.code===22||e.code===1014);if(!q){try{stoWarn('本機存檔失敗：'+((e&&e.name)||'未知原因')+'——這台瀏覽器不讓網頁存資料，重新整理就會不見');}catch(_w){}return false;}if(!v||typeof v!=='object')throw e;const write=IDBX.overflow(k,v).then(()=>true,()=>{if(!window.__stoQWarn){window.__stoQWarn=1;toast('儲存空間已滿（約 5MB 上限），本次改動不會被保存。可清理舊聊天記錄、圖片、錄音後重試')}return false});return confirmOverflow?write:true}catch(_){if(!window.__stoQWarn){window.__stoQWarn=1;toast('儲存空間已滿（約 5MB 上限），本次改動不會被保存。可清理舊聊天記錄、圖片、錄音後重試')}return false}}}
};
let apis=DB.get('apis',[]),chars=DB.get('chars',[]),wbs=DB.get('wbs',[]),stickers=DB.get('stickers',[]);
// Recover installations that saved an in-flight reply during an app restart.
for(const c of chars){if(c){delete c._replying;delete c._typing;delete c._q;delete c.__memBusy;}}
let userProfile=DB.get('userProfile',{name:'用戶',wxid:'wxid_user',avatar:'',balance:'68820.00',region:'中國'});
let favorites=DB.get('favorites',[]);

// 朋友圈動態
let rawMoments=DB.get('moments',[]);
let moments=rawMoments.filter(m=>{
  if(!m)return false;
  if(m.authorName===(userProfile.name||'用戶'))return true;
  return chars.some(c=>(c.name===m.authorName||c.remark===m.authorName));
});

/* ---- 舊檔名字中性化：以前出廠叫「趙錦安」，現在一律叫「用戶」，之後自己改 ---- */
const XA_LEGACY_ME=['趙錦安','赵锦安'];
const XA_LEGACY_WXID='jin_an_1220';
(function xaMeMigrate(){
 try{
  if(DB.get('xaNameV2',''))return;
  const fix=n=>(XA_LEGACY_ME.indexOf(String(n==null?'':n))>=0)?'用戶':n;
  let chg=false;
  if(userProfile){
    if(XA_LEGACY_ME.indexOf(String(userProfile.name||''))>=0){userProfile.name='用戶';chg=true;}
    if(String(userProfile.wxid||'')===XA_LEGACY_WXID){userProfile.wxid='wxid_user';chg=true;}
    if(chg)DB.set('userProfile',userProfile);
  }
  let mc=0;
  (rawMoments||[]).forEach(m=>{
    if(!m)return;
    if(XA_LEGACY_ME.indexOf(String(m.authorName||''))>=0){m.authorName='用戶';mc++;}
    if(Array.isArray(m.likes)){const b=m.likes.map(fix);if(JSON.stringify(b)!==JSON.stringify(m.likes)){m.likes=b;mc++;}}
    if(Array.isArray(m.comments)){(m.comments||[]).forEach(cm=>{if(cm&&XA_LEGACY_ME.indexOf(String(cm.name||''))>=0){cm.name='用戶';mc++;}});}
  });
  if(mc)DB.set('moments',rawMoments);
  DB.set('xaNameV2',String(Date.now()));
 }catch(e){}
})();

// 桌面預設組件配置
let widgetConfig=DB.get('widgetConfig',{
  clock:true,
  memo:true,
  keyboard:false,
  weather:false,
  memoText:'記得把高三數學立體幾何錯題集改完！\n晚上乖乖喝熱水，不准熬夜。',
  weatherCity:'東京 · 櫻花町',
  weatherTemp:'18°C',
  weatherCondition:'晴朗微風',
  weatherMood:'今天也是想念某人的一天',
  memoTitle:'📌 實彌哥哥的小紙條',
  memoHint:'點擊修改',
  memoTone:'cream',
  clockTag:'Tokyo · Kyoto',
  clockTone:'paper',
  weatherTone:'paper'
});
(function(){const D={memoTitle:'📌 實彌哥哥的小紙條',memoHint:'點擊修改',memoTone:'cream',clockTag:'Tokyo · Kyoto',clockTone:'paper',weatherTone:'paper'};for(const k in D){if(typeof widgetConfig[k]!=='string'||widgetConfig[k]==='')widgetConfig[k]=D[k];}})();

// 自定義添加的組件 (支持圖片/HTML/自定義尺寸)
let customWidgets=DB.get('customWidgets',[]);

// 桌面統一佈局陣列 (包含組件與App，支持任意拖動排序)
let desktopItems=DB.get('desktopItems',[
  {type:'widget_clock',span:4,sz:'4x2'},
  {type:'widget_memo',span:4,sz:'4x2'},
  {type:'app',key:'wechat',span:1},
  {type:'app',key:'world',span:1},
  {type:'app',key:'beauty',span:1},
  {type:'app',key:'settings',span:1},
  {type:'app',key:'profile',span:1},
  {type:'app',key:'phonecheck',span:1}
]);

// App 自定義替換圖標
(function(){try{var rm=['widget_cmp_map','widget_cmp_fridge'];var need=desktopItems.some(function(x){return rm.indexOf(x.type)>=0;});if(need){desktopItems=desktopItems.filter(function(x){return rm.indexOf(x.type)<0;});DB.set('desktopItems',desktopItems);}rm.forEach(function(t){try{delete widgetConfig['cmp_'+t.replace('widget_cmp_','')];}catch(e){}});DB.set('widgetConfig',widgetConfig);}catch(e){}})();
(function(){try{var bad=desktopItems.filter(function(x){return x.type==='widget_cmp_twisted';});if(bad.length){desktopItems=desktopItems.filter(function(x){return x.type!=='widget_cmp_twisted';});DB.set('desktopItems',desktopItems);}try{delete widgetConfig['cmp_twisted'];DB.set('widgetConfig',widgetConfig);}catch(e){}}catch(e){}})();
if(!desktopItems.some(x=>x.type==='app'&&x.key==='mail')){desktopItems.splice(Math.min(desktopItems.length,3),0,{type:'app',key:'mail',span:1});DB.set('desktopItems',desktopItems);}
if(desktopItems.some(x=>x.type==='app'&&x.key==='chuan')){desktopItems=desktopItems.filter(x=>!(x.type==='app'&&x.key==='chuan'));DB.set('desktopItems',desktopItems);}
if(!desktopItems.some(x=>x.type==='app'&&x.key==='benti')){desktopItems.push({type:'app',key:'benti',span:1});DB.set('desktopItems',desktopItems);}
if(!desktopItems.some(x=>x.type==='app'&&x.key==='profile')){desktopItems.push({type:'app',key:'profile',span:1});DB.set('desktopItems',desktopItems);}
if(!desktopItems.some(x=>x.type==='app'&&x.key==='phonecheck')){desktopItems.push({type:'app',key:'phonecheck',span:1});DB.set('desktopItems',desktopItems);}
if(!desktopItems.some(x=>x.type==='app'&&x.key==='xapp')){desktopItems.splice(Math.max(0,desktopItems.findIndex(x=>x.type==='app'&&x.key==='phonecheck')),0,{type:'app',key:'xapp',span:1});DB.set('desktopItems',desktopItems);}
if(!desktopItems.some(x=>x.type==='app'&&x.key==='aigu')){desktopItems.splice(Math.min(desktopItems.length,5),0,{type:'app',key:'aigu',span:1});DB.set('desktopItems',desktopItems);}
if(!desktopItems.some(x=>x.type==='app'&&x.key==='gamehall')){
 desktopItems=desktopItems.filter(x=>!(x.type==='app'&&x.key==='gamehall'));
 const ai=desktopItems.findIndex(x=>x.type==='app'&&x.key==='aigu');
 desktopItems.splice(ai>=0?ai+1:desktopItems.length,0,{type:'app',key:'gamehall',span:1});
 DB.set('desktopItems',desktopItems);
}
if(!desktopItems.some(x=>x.type==='app'&&x.key==='netease')){
 desktopItems=desktopItems.filter(x=>!(x.type==='app'&&x.key==='netease'));
 const gh=desktopItems.findIndex(x=>x.type==='app'&&x.key==='gamehall');
 desktopItems.splice(gh>=0?gh+1:desktopItems.length,0,{type:'app',key:'netease',span:1});
 DB.set('desktopItems',desktopItems);
}
if(!desktopItems.some(x=>x.type==='app'&&x.key==='ayi')){
 desktopItems=desktopItems.filter(x=>!(x.type==='app'&&x.key==='ayi'));
 const ag=desktopItems.findIndex(x=>x.type==='app'&&x.key==='aigu');
 desktopItems.splice(ag>=0?ag+1:desktopItems.length,0,{type:'app',key:'ayi',span:1});
 DB.set('desktopItems',desktopItems);
}
if(!desktopItems.some(x=>x.type==='app'&&x.key==='xiaojuchang')){desktopItems.push({type:'app',key:'xiaojuchang',span:1});DB.set('desktopItems',desktopItems);}
if(!desktopItems.some(x=>x.type==='app'&&x.key==='cardtheatre')){desktopItems.push({type:'app',key:'cardtheatre',span:1});DB.set('desktopItems',desktopItems);}
if(!desktopItems.some(x=>x.type==='app'&&x.key==='live')){desktopItems.push({type:'app',key:'live',span:1});DB.set('desktopItems',desktopItems);}
function addWorkbenchIcon(){
 if(desktopItems.some(x=>x.type==='app'&&x.key==='workbench'))return false;
 desktopItems.push({type:'app',key:'workbench',span:1});
 return true;
}
if(addWorkbenchIcon())DB.set('desktopItems',desktopItems);
try{const _tlg=DB.get('togetherListen',{});if(_tlg.on&&!desktopItems.some(x=>x.type==='widget_together')){desktopItems.splice(Math.min(1,desktopItems.length),0,{type:'widget_together',span:4,sz:'4x2'});DB.set('desktopItems',desktopItems);}}catch(e){}
let customAppIcons=DB.get('customAppIcons',{});
let pchIcons=DB.get('pchIcons',{});
let wyStore=DB.get('wyStore',{});if(!wyStore||typeof wyStore!=='object')wyStore={};
function wyPut(k,v){try{if(!k)return;if(wyStore[k]===v)return;wyStore[k]=v;if(!DB.set('wyStore',wyStore))toast('儲存空間不足，這張圖沒能存進去');}catch(e){}}
function pchIcGet(cid,k){try{if(pchIcons[cid]&&pchIcons[cid][k])return pchIcons[cid][k];}catch(e){}const c=(chars||[]).find(x=>x.id===cid);return (c&&c.pcdIcons&&c.pcdIcons[k])||'';}
function pchIcSet(cid,k,v){if(!cid)return false;pchIcons[cid]=pchIcons[cid]||{};if(v==null)delete pchIcons[cid][k];else pchIcons[cid][k]=v;if(!DB.set('pchIcons',pchIcons)){toast('手機儲存空間不足，這張圖沒能存進去');return false;}return true;}
function pchIcCount(cid){let m=pchIcons[cid]||{};let n=Object.keys(m).length;const c=(chars||[]).find(x=>x.id===cid);if(c&&c.pcdIcons){for(const k in c.pcdIcons){if(!m[k])n++;}}return n;}
function pchIcClear(cid){pchIcons[cid]={};DB.set('pchIcons',pchIcons);}
function compressIcon(file,cb){const r=new FileReader();r.onload=()=>{const img=new Image();img.onload=()=>{const max=220;let{width:w,height:h}=img;if(w>h&&w>max){h=h*max/w;w=max}else if(h>max){w=w*max/h;h=max}const cv=document.createElement('canvas');cv.width=Math.round(w);cv.height=Math.round(h);const ct=cv.getContext('2d');ct.imageSmoothingQuality='high';ct.drawImage(img,0,0,cv.width,cv.height);cb(cv.toDataURL('image/jpeg',0.72))};img.onerror=()=>toast('這張圖片讀不出來，換一張試試');img.src=r.result};r.readAsDataURL(file);}

let cur=null;
let pendingQuote=null;
let activeMenuMsgIdx=-1;
let activeMenuMomentIdx=-1;
let callTimer=null;
let callPhase='idle',callDur=0,callTickN=0,callMuteOn=false,callVideoOn=false;
let activeTagFilter='全部';
let targetAppToChangeIcon=null;

const save=()=>{
  DB.set('apis',apis);DB.set('chars',chars);DB.set('wbs',wbs);
  DB.set('stickers',stickers);DB.set('userProfile',userProfile);
  DB.set('moments',moments);DB.set('favorites',favorites);
  DB.set('widgetConfig',widgetConfig);
  DB.set('customWidgets',customWidgets);
  DB.set('desktopItems',desktopItems);
  DB.set('customAppIcons',customAppIcons);
  window.XaFloating?.refresh();
};

