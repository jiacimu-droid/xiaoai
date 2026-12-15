/* 工作台：單文件小應用。只有宿主能呼叫模型或寫入小愛機的存檔。 */
(function(){
'use strict';
const KEY='workbenchApps';
const MAX_BYTES=256*1024, MAX_DATA=65536;
const $=name=>document.getElementById('bench'+name);
const root=document.getElementById('workbench');
let page='',draft=null,previous=null,request=null,saving=false,frame=null;
const writeFailure='保存失敗，請檢查本地空間及備份，再試一次。';
const children=new WeakSet();

function unpack(source){
 const raw=String(source||'').trim();
 const block=raw.match(/^\x60{3}(?:html?)?\s*\n([\s\S]*?)\n?\x60{3}$/i);
 return block?block[1].trim():raw;
}
function titleOf(code){
 return (code.match(/<title\b[^>]*>([^<]+)<\/title>/i)?.[1]||'').trim().slice(0,40);
}
function validCode(code){
 return !!code && !code.startsWith('@@idb@@') && /<[a-z][^>]*>/i.test(code) && new Blob([code]).size<=MAX_BYTES;
}
function notice(text=''){
 $('Notice').textContent=text;
 $('Notice').hidden=!text;
}
function button(label,action){
 const b=document.createElement('button');
 b.type='button';b.textContent=label;b.onclick=action;
 return b;
}
function apps(){
 const list=DB.get(KEY,[]);
 if(!Array.isArray(list)||list.some(a=>!a||typeof a.id!=='string'||typeof a.name!=='string'||typeof a.html!=='string')){
  throw new Error('Invalid workbench data');
 }
 return list;
}
// Serialize edits and state changes, including slow IndexedDB overflow writes.
let writes=Promise.resolve();
function update(change){
 writes=writes.then(async()=>{
  const next=change(apps());
  if(!next||!await DB.set(KEY,next,true))throw new Error('Write failed');
  return true;
 }).catch(()=>{
  notice(writeFailure);
  return false;
 });
 return writes;
}
function show(view,title,action='',fn=null){
 page=view;notice();
 $('Title').textContent=title;
 $('Action').hidden=!action;$('Action').textContent=action;$('Action').onclick=fn;
 $('Library').hidden=view!=='library';
 $('Editor').hidden=$('Footer').hidden=view!=='edit';
 $('Stage').hidden=view!=='run'&&view!=='preview';
}
function library(){
 draft=previous=null;
 show('library','工作台');
 const cfg=activeApi();
 $('Model').textContent=cfg?'僅傳送需求 · '+(cfg.model||'當前模型'):'請先在設定配置 AI 接口';
 const list=$('List');
 list.replaceChildren();
 let saved;
 try{saved=apps();}catch(_){notice('工作台數據格式異常，已保留原數據，請檢查備份。');return;}
 $('Count').textContent=String(saved.length);
 if(!saved.length){
  const empty=document.createElement('div');
  empty.className='bench-empty';
  empty.innerHTML='<svg viewBox="0 0 32 32"><rect x="3" y="9" width="26" height="20" rx="4"/><path d="M11 9V6a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v3M3 16h26M10 15v4m12-4v4"/></svg><b>保存後，從這裡打開</b><small>先試試「喝水記錄」示例，不用 AI 額度。</small>';
  list.append(empty);
 }
 for(const app of saved){
  const row=document.createElement('div');row.className='bench-item';
  const launch=button(app.name,()=>run(app,false));
  const icon=document.createElement('span');icon.className='bench-icon';icon.setAttribute('aria-hidden','true');
  icon.textContent=Array.from(app.name)[0]||'✧';launch.prepend(icon);
  const edit=button('編輯',()=>editor(app));edit.setAttribute('aria-label','編輯 '+app.name);
  row.append(launch,edit);list.append(row);
 }
}
function editor(app,generated=false){
 draft=app||{id:'',name:'',html:'',storage:'[]'};
 previous=null;
 $('Name').value=draft.name;
 $('Code').value=draft.html;
 $('Change').value='';
 $('AI').open=false;
 $('Delete').hidden=!draft.id;
 $('Undo').hidden=true;
 resumeEdit();
 $('Editor').scrollTop=0;
 if(generated)notice('草稿已生成，請檢查代碼，預覽後再保存。');
}
function resumeEdit(){
 show('edit',draft.id?'編輯應用':'新應用');
}
function source(){
 const code=unpack($('Code').value);
 if(validCode(code))return code;
 notice('請輸入有效的單文件 HTML，上限為 256 KB。');
 return '';
}
async function save(){
 if(saving||request)return;
 const html=source();if(!html)return;
 const name=($('Name').value.trim()||titleOf(html)).slice(0,40);
 if(!name){notice('請給應用起個名字。');$('Name').focus();return;}
 const id=draft.id||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
 const saved={id,name,html,storage:draft.storage||'[]'};
 saving=true;
 const ok=await update(list=>[saved,...list.filter(a=>a.id!==id)]);
 saving=false;
 if(ok&&page){
  stopFrame();library();$('Prompt').value='';
  $('List').scrollIntoView({block:'nearest'});
  toast('已保存到工作台');
 }
}
async function remove(){
 if(saving||request||!draft.id||!confirm('刪除「'+draft.name+'」和它的本地數據？此操作無法復原。'))return;
 const id=draft.id;
 saving=true;
 const ok=await update(list=>list.filter(a=>a.id!==id));
 saving=false;
 if(ok&&page)library();
}
function busy(ctrl,editing){
 request=ctrl;
 for(const el of root.querySelectorAll('button,input,textarea')){
  el.disabled=!!ctrl&&el!==$('Back')&&el!==(editing?$('Improve'):$('Generate'));
 }
 $('Generate').textContent=ctrl&&!editing?'停止生成':'生成草稿';
 $('Improve').textContent=ctrl&&editing?'停止修改':'修改草稿';
}
async function generate(editing){
 if(request){request.abort();return;}
 const input=editing?$('Change'):$('Prompt');
 const prompt=input.value.trim(),code=editing?$('Code').value.trim():'';
 if(!prompt){notice('請先寫下你的需求。');input.focus();return;}
 const cfg=activeApi();
 if(!cfg){notice('尚未設定 AI 接口，可先手寫、導入或試用示例。');return;}
 if(code.length>24000){notice('代碼超過 24,000 字，為節省額度，請縮短後再讓 AI 修改。');return;}
 const ctrl=new AbortController();
 busy(ctrl,editing);notice('正在製作草稿，點停止可取消。');
 const timer=setTimeout(()=>ctrl.abort(),120000);
 let finish='';
 try{
  const raw=await sendChatRaw(cfg,[
   {role:'system',content:'按需求製作可直接使用、適合手機的離線單文件網頁小應用。只輸出一份完整 HTML，從 <!doctype html> 到 </html>，含簡短 title、內嵌 CSS 與 JS。不用 Markdown、外部資源、網路、iframe、父頁面、彈窗或原生接口。用 localStorage.getItem/setItem 保存數據（最多 64K 字元）。介面沿用使用者語言，控制篇幅，優先保證功能完整。修改時保留原功能和存檔格式。'},
   {role:'user',content:prompt+(code?'\n\n現有 HTML 源碼：\n'+code:'')}
  ],{auxiliary:true,noDigest:true,noReplay:true,signal:ctrl.signal,maxTokens:4096,onResponse:m=>{finish=m.finishReason;}});
  if(ctrl.signal.aborted||request!==ctrl)return;
  const html=unpack(raw);
  if(finish==='length'||!validCode(html)||!/^(?:<!doctype\s+html[^>]*>\s*)?<html\b[\s\S]*<\/html>$/i.test(html)){
   notice('模型沒有回傳完整 HTML，原稿已保留。可以簡化需求後再試。');return;
  }
  if(editing){
   previous=$('Code').value;$('Code').value=html;
   $('Undo').hidden=false;$('AI').open=false;$('Change').value='';
   notice('草稿已修改，保存前可以撤銷。');
  }else editor({name:titleOf(html),html,id:'',storage:'[]'},true);
 }catch(e){
  if(request===ctrl){
   const status=/^API (\d{3})\b/.exec(String(e.message||''))?.[1];
   notice('生成失敗'+(status?'（HTTP '+status+'）':'')+'，請檢查接口或稍後再試。原稿已保留。');
  }
 }finally{
  clearTimeout(timer);
  if(request===ctrl){
   if(ctrl.signal.aborted)notice('已停止生成，原稿已保留。');
   busy(null,editing);
  }
 }
}

// Runs only inside the opaque-origin sandbox. Never pass host objects, account
// data or model credentials here. Each program sees just its own storage.
function bootstrap(entries,limit){
 const data=new Map(entries);
 function commit(next){
  const encoded=JSON.stringify([...next]);
  if(encoded.length>limit)throw new DOMException('保存空間已滿','QuotaExceededError');
  data.clear();
  next.forEach((v,k)=>data.set(k,v));
  parent.postMessage({type:'bench-store',encoded},'*');
 }
 const storage={
  get length(){return data.size;},
  key(i){return Array.from(data.keys())[i]??null;},
  getItem(k){return data.get(String(k))??null;},
  setItem(k,v){commit(new Map(data).set(String(k),String(v)));},
  removeItem(k){const next=new Map(data);if(next.delete(String(k)))commit(next);},
  clear(){commit(new Map());}
 };
 Object.defineProperty(window,'localStorage',{value:storage});
 addEventListener('error',()=>parent.postMessage({type:'bench-error'},'*'));
 addEventListener('unhandledrejection',()=>parent.postMessage({type:'bench-error'},'*'));
 addEventListener('securitypolicyviolation',()=>parent.postMessage({type:'bench-blocked'},'*'));
 document.addEventListener('click',e=>{
  const link=e.target.closest?.('a[href],area[href]');
  if(link&&!link.getAttribute('href').startsWith('#'))e.preventDefault();
 },true);
}
function readData(str){
 if(typeof str!=='string'||str.length>MAX_DATA)return null;
 try{
  const rows=JSON.parse(str);
  if(Array.isArray(rows)&&rows.every(r=>Array.isArray(r)&&r.length===2&&r.every(s=>typeof s==='string')))return rows;
 }catch(_){}
 return null;
}
function frameDocument(html,data){
 const policy="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none'; frame-src 'none'; worker-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
 const seed=JSON.stringify(data).replace(/</g,'\\u003c');
 return '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+policy+'">'+
  '<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer">'+
  '<script>('+bootstrap.toString()+')('+seed+','+MAX_DATA+');<\/script>'+
  html.replace(/^\s*<!doctype\s+html[^>]*>/i,'');
}
function flush(){
 if(!frame||!frame.pending)return;
 clearTimeout(frame.timer);
 const {id,pending}=frame;
 frame.pending=null;frame.timer=0;
 update(list=>list.map(app=>app.id===id?{...app,storage:pending}:app));
}
// Capture before any of the existing music, widget, or phone message handlers.
// Keep closed windows in the WeakSet too, in case a message was already queued.
window.addEventListener('message',event=>{
 if(!children.has(event.source))return;
 event.stopImmediatePropagation();
 if(!frame||event.source!==frame.el.contentWindow||event.origin!=='null')return;
 const msg=event.data;
 if(msg?.type==='bench-error')notice('應用運行出錯，請檢查代碼。');
 if(msg?.type==='bench-blocked')notice('已攔截不支援的資源，請使用內嵌樣式、腳本和圖片。');
 if(msg?.type!=='bench-store'||!frame.id||!readData(msg.encoded))return;
 frame.pending=msg.encoded;
 if(!frame.timer)frame.timer=setTimeout(flush,250);
},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();});
window.addEventListener('pagehide',flush);
function stopFrame(){
 if(!frame)return;
 flush();frame.el.remove();frame=null;
}
function run(app,preview){
 if(saving||request)return;
 if(!validCode(app.html)){notice('無法開啟，請檢查 HTML 代碼。');return;}
 const data=readData(app.storage||'[]');
 if(!data){notice('應用存檔讀取失敗，原有數據已保留。');return;}
 stopFrame();
 show(preview?'preview':'run',preview?'預覽 · '+app.name:app.name,preview?'保存':'編輯',preview?save:async()=>{
  stopFrame();const ok=await writes;
  if(page==='run'){
   editor(apps().find(a=>a.id===app.id));
   if(ok===false)notice(writeFailure);
  }
 });
 const el=document.createElement('iframe');
 el.title=app.name;
 el.setAttribute('sandbox','allow-scripts');
 el.setAttribute('allow',"camera 'none'; microphone 'none'; geolocation 'none'; clipboard-read 'none'; clipboard-write 'none'; payment 'none'");
 el.referrerPolicy='no-referrer';
 frame={el,id:preview?null:app.id};
 $('Stage').append(el);
 children.add(el.contentWindow);
 el.srcdoc=frameDocument(app.html,data);
}
function cancel(){
 if(!request)return;
 request.abort();busy(null,page==='edit');
}
function leave(){
 if(!page)return;
 cancel();stopFrame();page='';
}
async function back(){
 if(saving)return;
 if(request){cancel();notice('已停止生成。');return;}
 if(page==='library'){home();return;}
 if(page==='preview'){stopFrame();resumeEdit();return;}
 if(page==='edit'&&($('Code').value!==draft.html||$('Name').value!==draft.name||(!draft.id&&draft.html))
  &&!confirm('放棄這份未保存的草稿？'))return;
 stopFrame();const ok=await writes;
 if(page){library();if(ok===false)notice(writeFailure);}
}
$('Back').onclick=back;
$('Generate').onclick=()=>generate(false);
$('Improve').onclick=()=>generate(true);
$('New').onclick=()=>editor();
$('Undo').onclick=()=>{
 if(previous===null)return;
 $('Code').value=previous;previous=null;$('Undo').hidden=true;notice();
};
$('Preview').onclick=()=>{
 const html=source();
 if(html)run({...draft,html,name:$('Name').value.trim()||titleOf(html)||'未命名'},true);
};
$('Save').onclick=save;
$('Delete').onclick=remove;
$('Copy').onclick=async()=>{
 const value=$('Code').value;
 if(!value)return notice('先貼入或寫一些代碼。');
 try{await navigator.clipboard.writeText(value);toast('代碼已複製');}
 catch(_){
  $('Code').focus();$('Code').select();
  if(document.execCommand?.('copy'))toast('代碼已複製');
  else notice('已選取代碼，請長按複製。');
 }
};
$('Import').onclick=()=>$('File').click();
$('File').onchange=async e=>{
 const file=e.target.files?.[0];e.target.value='';
 if(!file)return;
 if(file.size>MAX_BYTES)return notice('文件超過 256 KB，請選擇較小的單文件 HTML。');
 try{
  const html=unpack(await file.text());
  if(page!=='library'||request)return;
  if(!validCode(html))return notice('沒有讀到 HTML，請檢查文件內容。');
  editor({id:'',name:titleOf(html)||file.name.replace(/\.(html?|txt)$/i,'').slice(0,40),html,storage:'[]'});
 }catch(_){notice('無法讀取，請選擇本地 UTF-8 格式的 HTML 文件。');}
};
$('Example').onclick=()=>editor({id:'',name:'喝水記錄',storage:'[]',html:example});
window.XaWorkbench={open(){if(!page)library();},leave};

const example=`<!doctype html>
<html lang="zh">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>喝水記錄</title>
<style>
body{font:16px system-ui,sans-serif;background:#f1f8fa;color:#214658;text-align:center;margin:0;padding:12vh 20px 24px}
h1{font-size:21px}p{color:#456b7b}
output{font-size:64px;font-weight:600;display:block;margin:16px 0}
.cup{border:3px solid #4988a6;border-top:0;border-radius:4px 4px 32px 32px;width:120px;height:146px;position:relative;margin:32px auto;overflow:hidden}
#water{background:#77c5e3;position:absolute;inset:auto 0 0;transition:height .3s}
button{border:none;background:#216483;color:white;border-radius:14px;padding:14px 22px;font:inherit}
button:disabled{opacity:.45}
#less{color:#24546d;background:#d5e8f0}
</style>
</head>
<body>
<h1>今天喝了幾杯水？</h1>
<div class="cup"><div id="water"></div></div>
<output id="count" aria-live="polite"></output>
<p id="date"></p>
<button id="less">減一杯</button>
<button id="more">喝了一杯</button>
<script>
function record(change){
  const now = new Date();
  const today = [now.getFullYear(),now.getMonth()+1,now.getDate()].join('/');
  const prev = JSON.parse(localStorage.getItem('today') || '{}');
  const before = prev.date === today ? prev.cups : 0;
  const cups = Math.max(0,before + change);
  if(change) localStorage.setItem('today',JSON.stringify({date:today,cups}));
  document.getElementById('date').textContent = today;
  document.getElementById('count').textContent = cups;
  document.getElementById('less').disabled = !cups;
  document.getElementById('water').style.height = Math.min(cups*12.5,100)+'%';
}
document.getElementById('more').onclick = ()=>record(1);
document.getElementById('less').onclick = ()=>record(-1);
document.addEventListener('visibilitychange',()=>record(0));
record(0);
<\/script>
</body>
</html>`;
})();
