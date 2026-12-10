/* Independent role-card theatre. */
const STG_KEY='stageCardsV1',STG_REC='stageSessionsV1';
let stgCurT=null,stgSess=null,stgRequest=null,stgEditId=null,stgEditCast=[],stgEditMode='online',stgRO=false,stgOpFull=false;
function stgAll(){var a=(typeof DB!=='undefined')?DB.get(STG_KEY,[]):[];return Array.isArray(a)?a:[]}
function stgPutAll(a){DB.set(STG_KEY,a)}
function stgRecAll(){var o=(typeof DB!=='undefined')?DB.get(STG_REC,{}):{};return (o&&typeof o==='object'&&!Array.isArray(o))?o:{}}
function stgRecsOf(id){var a=stgRecAll()[id];return Array.isArray(a)?a:[]}
function stgShow(id){if(id!=='stgVPlay'){stgCancelRequest();stgDeactivate();}var ps=document.querySelectorAll('#cardtheatre .stg-v');for(var i=0;i<ps.length;i++){ps[i].classList.toggle('on',ps[i].id===id)}}
function stgChar(){return null;}
function stgCharList(){return [];}
function stgNM(c){return c?.name||'角色';}
function stgEsc(t){return stgAttr(t)}
function stgAva(c,cls){var inner=(c&&c.avatar)?'<img src="'+c.avatar+'" alt="">':stgEsc(String(stgNM(c)).slice(0,1));return '<div class="'+cls+'">'+inner+'</div>'}
function stgModeTxt(m){return m==='offline'?'線下':'線上'}
function stgTip(t){if(typeof toast==='function')toast(t)}
function stgBoot(){stgCancelRequest();stgCurT=null;stgSess=null;stgRO=false;stgShow('stgVList');stgRenderList()}
function stgFind(id){var a=stgAll();for(var i=0;i<a.length;i++){if(a[i]&&a[i].id===id)return a[i]}return null}
function stgFmt(ts){var d=new Date(ts||Date.now());var p=function(n){return (n<10?'0':'')+n};return (d.getMonth()+1)+'月'+d.getDate()+'日 '+p(d.getHours())+':'+p(d.getMinutes())}

function stgScript(){return null;}
function stgStripPre(t,txt){return String(txt??'');}
function stgIsRule(){return false;}
function stgNoBar(){return false;}
function stgModeLbl(m){return m==='offline'?'線下':(m==='online'?'線上':'未選')}
function stgMdCls(m){return m==='offline'?'mf':(m==='online'?'mo':'mn')}
function stgMinMsgs(t){return stgIsRule(t)?1:((t&&t.mode==='offline')?1:2)}
function stgPatch(id,fn){
 var a=stgAll(),hit=null;
 for(var i=0;i<a.length;i++){if(a[i]&&a[i].id===id){hit=a[i];break}}
 if(!hit)return false;
 try{fn(hit)}catch(e){return false}
 hit.updatedAt=Date.now();stgPutAll(a);
 if(stgCurT&&stgCurT.id===id)stgCurT=hit;
 return true;
}
function stgIsCurChar(){return false;}
function stgAutoChar(){return null;}
function stgCastArr(){return [];}
/* ---- 主列表 ---- */
function stgRenderList(){
 var a=stgAll(),box=document.getElementById('stgList'),ct=document.getElementById('stgCount');
 if(!box)return;
 if(ct)ct.textContent=a.length?('全部劇場 · '+a.length+' 部'):'全部劇場';
 if(!a.length){
  box.innerHTML='<div class="stg-empty">'
   +'<svg viewBox="0 0 24 24"><path d="M3 4.6h18"/><path d="M5.4 4.6c0 5.6 2.6 8.8 6.6 8.8s6.6-3.2 6.6-8.8"/><path d="M12 13.4V20"/><path d="M8 20h8"/><path d="M8.4 7.2c1 .9 2.2 1.4 3.6 1.4s2.6-.5 3.6-1.4"/></svg>'
   +'<b>还没有角色卡</b><p>新建单人卡或群卡，填写独立人设与世界观即可开启剧情。</p>'
   +'<button class="btn ghost sm" onclick="stgEditNew()">新建角色卡</button></div>';
  return;
 }
 box.innerHTML=a.map(function(t){
  var cast=(t.cast||[]).map(stgChar).filter(Boolean);
  var inner=stgCover(t)|| (cast.length?(cast[0].avatar?('<img src="'+cast[0].avatar+'" alt="">'):stgEsc(String(stgNM(cast[0])).slice(0,1))):stgEsc(String(t.name||'劇').slice(0,1)));
  var badge=t.card?.type==='group'?'<u>群</u>':'';
  var sub=(t.intro||'').trim()||((t.opening||'').trim()?String(t.opening).replace(/\s+/g,' ').slice(0,26):'還沒有寫簡介');
  return '<div class="stg-row" onclick="stgOpenIntro(\''+t.id+'\')">'
   +'<div class="stg-cov">'+inner+badge+'</div>'
   +'<div class="stg-mi"><div class="stg-nm">'+stgEsc(t.name||'未命名劇場')+'</div><div class="stg-sub">'+stgEsc(sub)+'</div></div>'
   +'<div class="stg-rt2"><span class="stg-md '+stgMdCls(t.mode)+'">'+stgModeLbl(t.mode)+'</span><span class="stg-ar"></span></div>'
   +'</div>';
 }).join('');
}

/* ---- 編輯 ---- */
function stgEditNew(){stgEditId=null;stgFillEdit({name:'',intro:'',opening:'',cast:[],mode:'offline'});var ti=document.getElementById('stgEditTi');if(ti)ti.textContent='新建劇場';stgShow('stgVEdit')}
function stgEditOf(t){if(!t)return;stgEditId=t.id;stgFillEdit(t);var ti=document.getElementById('stgEditTi');if(ti)ti.textContent='編輯劇場';stgShow('stgVEdit')}
function stgFillEdit(t){
 stgCardDraft=JSON.parse(JSON.stringify(t.card||{}));stgCardFields();
 stgEditCast=(t.cast||[]).slice();stgEditMode=(t.mode==='offline')?'offline':'online';
 var f=document.getElementById('stgFName');if(f)f.value=t.name||'';
 f=document.getElementById('stgFIntro');if(f)f.value=t.intro||'';
 f=document.getElementById('stgFOpen');if(f)f.value=t.opening||'';
 stgRenderOpenN();stgRenderMode();
}
function stgRenderMode(){
 var a=document.getElementById('stgSegOn'),b=document.getElementById('stgSegOff');
 if(a){a.classList.toggle('on',stgEditMode==='online');var ta=a.querySelector('.ptag');if(ta)ta.textContent=stgEditMode==='online'?'已選':'未選';}
 if(b){b.classList.toggle('on',stgEditMode==='offline');var tb=b.querySelector('.ptag');if(tb)tb.textContent=stgEditMode==='offline'?'已選':'未選';}
}
function stgSetMode(m){stgEditMode=m;stgRenderMode()}
async function stgSaveEdit(){
 if(stgSaving)return;
 var name=(document.getElementById('stgFName').value||'').trim();
 if(!name)return stgTip('先給劇場取個名字');
 var intro=(document.getElementById('stgFIntro').value||'').trim();
 var open=(document.getElementById('stgFOpen').value||'').trim();
 var card=stgReadCard();if(!card.persona)return stgTip('请填写独立角色卡人设');
 var a=stgAll().slice(),old=stgEditId?stgFind(stgEditId):null,obj=Object.assign({},old||{},{id:stgEditName(),name:name,intro:intro,opening:open,mode:stgEditMode,card:card,updatedAt:Date.now()});
 if(stgEditId){
  var hit=false;
  a=a.map(function(t){if(t&&t.id===stgEditId){hit=true;obj.createdAt=t.createdAt||obj.updatedAt;return obj}return t});
  if(!hit)a.unshift(obj);
 }else{obj.createdAt=Date.now();a.unshift(obj)}
 const theme=stgCompile(card.css,undefined,card.remoteTheme);if(theme.errors.length)stgTip('部分美化未应用：'+theme.errors.slice(0,2).join('；'));
 stgSaving=true;try{if(!await DB.set(STG_KEY,a,true))return stgTip('保存失败，请检查存储空间');}catch(e){console.error('[剧场保存]',e);return stgTip('保存失败：'+(e?.message||'未知错误'));}finally{stgSaving=false;}stgTip(stgEditId?'劇場已更新':'劇場已保存');
 var id=obj.id;stgEditId=null;
 stgOpenIntro(id);
}
function stgEditName(){return stgEditId||('t_'+Date.now()+'_'+Math.floor(Math.random()*900+100))}
function stgCloseEdit(){
 if(stgEditId){var t=stgFind(stgEditId);if(t){stgOpenIntro(t.id);return}}
 stgRenderList();stgShow('stgVList');
}
/* ---- 簡介頁 ---- */
function stgOpenIntro(id){
 var t=stgFind(id);if(!t)return stgShow('stgVList');
 stgCurT=t;
 var box=document.getElementById('stgIntroBody');if(!box)return;
 var cast=(t.cast||[]).map(stgChar).filter(Boolean);
 var cov=stgCover(t).replace('<video ','<video controls ')||(cast.length?(cast[0].avatar?'<img src="'+cast[0].avatar+'" alt="">':stgEsc(String(stgNM(cast[0])).slice(0,1))):stgEsc(String(t.name||'劇').slice(0,1)));
 var op=String(t.opening||'').trim();
 var recs=stgRecsOf(t.id);
 var rule=stgIsRule(t),nb=stgNoBar(t),full=stgOpFull;
 var mseg='<div class="stg-seg2" style="margin-bottom:0">'
  +'<div class="preset-row'+(t.mode==='online'?' on':'')+'" onclick="stgPickMode(\'online\')"><div class="pdot"></div><div><div class="pname">線上</div><div class="psub">聊天軟體裡的往來訊息 · 一條一條短句</div></div><span class="ptag">'+(t.mode==='online'?'已選':'未選')+'</span></div>'
  +'<div class="preset-row'+(t.mode==='offline'?' on':'')+'" onclick="stgPickMode(\'offline\')"><div class="pdot"></div><div><div class="pname">線下</div><div class="psub">面對面的一場戲 · 有動作、神態與環境</div></div><span class="ptag">'+(t.mode==='offline'?'已選':'未選')+'</span></div>'
  +'</div>';
 box.innerHTML='<div class="stg-hero">'
  +'<div class="stg-hc">'+cov+'</div>'
  +'<div class="stg-ht">'+stgEsc(t.name||'未命名劇場')+'</div>'
  +'<div class="stg-hi">'+(String(t.intro||'').trim()?stgEsc(t.intro):'還沒有寫簡介，點右上角筆的圖示補上。')+'</div>'
  +'<div class="stg-hmeta"><span class="stg-md '+stgMdCls(t.mode)+'">'+stgModeLbl(t.mode)+'互動</span>'
   +'<span style="font-size:11px;color:var(--ink-soft)">'+(recs.length?('演過 '+recs.length+' 場'):'還沒演過')+'</span></div>'
  +'<div class="stg-hmeta">'+(t.card?.type==='group'?'群卡 · 多人剧情':'单人角色卡')+'</div>'
  +'</div>'
  +'<div class="stg-sec"><h4>面具 / 本场身份</h4>'+stgMaskSelect(t)+'</div>'
  +'<div class="stg-sec"><h4>這一場怎麼演</h4>'+mseg+'</div>'
  +'<div class="stg-sec"><h4>'+(rule?'你親手寫的本場要求':'你寫好的開頭')+(op?('<u onclick="stgToggleOp()">'+(full?'收起全文':'展開全文（'+op.length+' 字）')+'</u>'):'')+'</h4>'
   +'<div class="stg-op'+(full?' stg-opx':'')+'">'+(op?stgEsc(op):'（還沒寫。這一整段會原文不減地處理，不會被截短。）')+'</div></div>'
  +(nb?'<div class="stg-note">這一場不顯示任何狀態列／統計列／工具列，也不會寫進記憶區、聊天記錄或主線劇情，只留在「場次記錄」裡。</div>':'')
  +'<div class="stg-acts">'
   +'<button class="btn full" onclick="stgStartPreset()">'+(rule?'照我寫的要求開始':'照我寫的開頭開始')+'</button>'
   +'<button class="btn ghost full" onclick="stgToggleCustom()">我自己現編開頭</button>'
  +'</div>'
  +'<div class="stg-cu" id="stgCu"><textarea id="stgCuTx" placeholder="當場寫下你的開場，寫完直接開始這一場。"></textarea>'
   +'<button class="btn full" style="margin-top:10px" onclick="stgStartCustom()">用這句開始</button></div>'
  +'<div class="stg-more"><span onclick="stgRenderHist()">場次記錄</span><span onclick="stgEditOf(stgCurT)">編輯劇場</span><span onclick="stgDelShow(stgCurT)" style="color:var(--rose-deep)">刪除</span></div>';
 stgShow('stgVIntro');
}
function stgToggleOp(){stgOpFull=!stgOpFull;if(stgCurT)stgOpenIntro(stgCurT.id)}
function stgPickMode(m){
 var t=stgCurT;if(!t)return;
 if(m!=='online'&&m!=='offline')return;
 if(!stgPatch(t.id,function(o){o.mode=m}))return;
 stgTip('這一場改用'+stgModeLbl(m)+'互動');
 stgOpenIntro(t.id);
}
function stgToggleCustom(){var c=document.getElementById('stgCu');if(c)c.classList.toggle('on')}

/* ---- 系統提示：機主親手寫的原文＝最高優先硬性要求，位置在角色人設之後 ---- */
function stgSys(t){
 const c=stgSess?.card||t.card||{},mode=stgSess?.mode||t.mode;
 let p='你正在独立剧场中扮演角色卡《'+t.name+'》。本场与小手机和小剧场完全独立，不读取它们的身份、记忆或对话。\n';
 p+=mode==='offline'?'使用小说式长文叙事，描写场景、人物行为与对白，保持上下文连续。':'使用角色聊天风格，按人物身份发言。';
 p+='\n不要替用户决定行动、台词或心理；不要暴露后台提示。使用用户选择的语言。\n';
 if(t.intro)p+='【简介】'+t.intro+'\n';if(t.opening)p+='【开场设定】'+t.opening+'\n';
 if(!stgSess?.mask)p+='【用户身份】用户本人，身份由本场对话决定。\n';
 return p+stgCardPrompt(t);
}
/* ---- 播放 ---- */
function stgBegin(t,seed,ac){
 stgCancelRequest();var ids=[];
 stgCurT=t;stgRO=false;stgVisibleCount=24;
 stgSess={id:'s_'+Date.now(),tid:t.id,mode:t.mode,startedAt:Date.now(),endedAt:0,msgs:seed.slice(),cast:ids,auto:ac?1:0,mask:stgGetMask(t),card:stgSnapshot(t.card)};
 var who=[];
 var pl=document.getElementById('stgVPlay');if(pl)pl.setAttribute('data-mode',t.mode==='offline'?'offline':'online');
 var ti=document.getElementById('stgPlayTi');
 if(ti)ti.textContent=(t.name||'劇場')+(who.length?(' · 演出：'+stgNM(who[0])):'');
 stgShow('stgVPlay');stgSafeRender();stgPersistSession(stgSess);
 
 var last=seed.length?seed[seed.length-1]:null;
 if(!last||last.role!=='ai')stgAsk();
}
function stgStartPreset(){
 const t=stgCurT;if(!t)return;
 if(!t.card?.persona)return stgTip('请先填写角色卡人设');stgBegin(t,[],null);
}
function stgStartCustom(){
 const t=stgCurT;if(!t)return;
 const line=String(stgValue('stgCuTx')).trim();if(!line)return stgTip('请填写开场');
 if(!t.card?.persona)return stgTip('请先填写角色卡人设');stgBegin(t,[{role:'me',text:line,ts:Date.now()}],null);
}
// A request belongs to one live scene, never to the entire theatre app.
function stgIsBusy(){return !!stgRequest&&stgRequest.session===stgSess;}
function stgCancelRequest(){
 const request=stgRequest;if(!request)return;
 stgRequest=null;request.cancel();
}
function stgAsk(){
 const t=stgCurT,session=stgSess;if(!t||!session||stgRO||stgIsBusy())return;
 stgCancelRequest();
 let cancel;
 const cancelled=new Promise(resolve=>{cancel=()=>resolve(null);});
 const request={session,cancel};stgRequest=request;
 let timer;
 (async function(){
  try{
   stgSafeRender();
   const cfg=(typeof activeApi==='function')?activeApi():null;
   if(!cfg)throw new Error('沒有可用的 API，請先到設置裡添加');
   const mm=[{role:'system',content:stgSys(t)}];
   session.msgs.forEach(function(m){
    if(!m||m.role==='sys')return;
    mm.push({role:m.role==='me'?'user':'assistant',content:String(m.text||'')});
   });
   if(!mm.some(m=>m.role==='user'))mm.push({role:'user',content:'请根据角色卡设定开始本场剧情。'});
   const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('本场回复等待超时，请重新生成')),300000);});
   const r=await Promise.race([window.sendChat(cfg,mm),cancelled,timeout]);
   if(stgRequest!==request||stgSess!==session)return;
   const txt=String(r==null?'':r).trim();
   if(!txt)throw new Error('TA 這一輪沒有回話');
   session.msgs.push({role:'ai',text:stgHasHTML(txt)?txt:stgStripPre(t,txt),ts:Date.now()});
   stgPersistSession(session);
  }catch(e){
   if(stgRequest!==request||stgSess!==session)return;
   session.msgs.push({role:'sys',err:1,text:(typeof friendly==='function')?friendly(e):((e&&e.message)||'請求失敗')});stgPersistSession(session);
  }finally{
   clearTimeout(timer);
   if(stgRequest===request){
    stgRequest=null;
    if(stgSess===session&&stgField('cardtheatre')?.classList.contains('on')&&stgField('stgVPlay')?.classList.contains('on'))stgSafeRender();
   }
  }
 })();
}
function stgSend(){
 var el=document.getElementById('stgInput');if(!el||stgRO)return;
 if(stgIsBusy())return stgTip('角色正在回复；可点重新生成按钮停止等待');
 var v=String(el.value||'').trim();if(!v)return stgTip('先打點什麼再發送');
 if(!stgSess)return;
 el.value='';el.style.height='';
 stgSess.msgs.push({role:'me',text:v,ts:Date.now()});stgPersistSession(stgSess);
 stgSafeRender();stgAsk();
}
function stgSplit(t,txt){
 if(t.mode!=='online'||stgHasHTML(txt)||stgStateOf(txt))return [String(txt||'')];
 return String(txt||'').split(/\n\s*\n/).map(function(s){return s.replace(/\s+$/,'')}).filter(function(s){return s.length});
}
function stgWho(part,cast){
 if(cast.length<2)return {who:'',text:part};
 var m=/^\s*【?\s*([^：:【】\n]{1,12})\s*】?\s*[：:]\s*/.exec(part);
 if(m){
  for(var i=0;i<cast.length;i++){var n=stgNM(cast[i]);if(n&&m[1]===n){return {who:n,text:part.slice(m[0].length)}}}
 }
 return {who:'',text:part};
}
function stgBody(s){
 return stgMessageHTML(s);
}
function stgRenderPlay(){
 var box=document.getElementById('stgMsgs');if(!box||!stgSess||!stgCurT)return;
 var t=Object.assign({},stgCurT,{mode:stgSess.mode||stgCurT.mode}),cast=[];
 var nb=stgNoBar(t);
 var av=(cast.length&&cast[0].avatar)?('<img src="'+cast[0].avatar+'" alt="">'):stgEsc(String(cast.length?stgNM(cast[0]):'劇').slice(0,1));
 stgDeactivate();var h='';stgPreviewQueue=[];
 var card=Object.assign({},stgSess.card||{},t.card||{});stgActiveTheme=card;
 const hidden=Math.max(0,stgSess.msgs.length-stgVisibleCount);
 if(hidden)h+='<button class="btn ghost sm stg-older" onclick="stgLoadOlder()">加载更早的 '+hidden+' 条消息</button>';
 const componentState=Object.create(null);
  stgSess.msgs.slice(0,hidden).forEach(m=>{if(m?.role==='ai')Object.assign(componentState,stgStateOf(m.text)||{});});
  stgSess.msgs.slice(hidden).forEach(function(m){
  if(!m)return;
  if(m.role==='sys'){if(nb&&!m.err)return;h+='<div class="stg-sys">'+stgEsc(m.text)+'</div>';return}
  if(m.role==='me'){h+='<div class="stg-m me'+(stgHasHTML(m.text)?' stg-rich':'')+'"><div class="stg-mb mufy_user_message_bubble">'+stgBody(m.text)+'</div></div>';return}
  Object.assign(componentState,stgStateOf(m.text)||{});
   const parts=stgSplit(t,m.text);parts.forEach(function(pt,partIndex){
   var w=stgWho(pt,cast);
   var who=(w.who||t.mode==='offline')?'<div class="stg-nm2">'+stgEsc(w.who||(cast[0]?stgNM(cast[0]):t.name||'角色'))+'</div>':'';
   h+='<div class="stg-m'+(stgHasHTML(w.text)?' stg-rich':'')+'"><div class="stg-mav">'+av+'</div>'
    +'<div class="stg-mb mufy_ai_message_bubble react-markdown">'+who+(nb||partIndex!==0?'':stgComponents(card,'before',m.text,componentState))+stgBody(w.text)+(nb||partIndex!==parts.length-1?'':stgComponents(card,'after',m.text,componentState))+'</div></div>';
  });
 });
 if(stgIsBusy())h+='<div class="stg-m"><div class="stg-mav">'+av+'</div><div class="stg-mb"><div class="stg-typing"><i></i><i></i><i></i></div></div></div>';
 box.innerHTML=h;
 stgDecoratePlay(card,nb);stgMountPreviews(document.getElementById('stgVPlay'));
 box.scrollTop=box.scrollHeight;
 var bar=document.querySelector('#cardtheatre .stg-bar2');if(bar)bar.style.display=stgRO?'none':'flex';
 var eb=document.getElementById('stgEndBtn');if(eb)eb.style.display=nb?'none':'';
 var cb=document.getElementById('stgResumeBtn');if(cb)cb.hidden=!stgRO;
}
function stgLeavePlay(){
 var t=stgCurT;
 if(!stgRO&&stgSess&&stgSess.msgs.filter(function(m){return m&&m.role!=='sys'}).length){stgStore();stgTip('本場已存進場次記錄')}
 stgSess=null;stgRO=false;
 if(stgCurT)stgOpenIntro(stgCurT.id);else{stgRenderList();stgShow('stgVList')}
}
function stgEndShow(){
 var t=stgCurT;
 if(!stgSess)return stgOpenIntro(t&&t.id);
 var live=stgSess.msgs.filter(function(m){return m&&m.role!=='sys'}).length;
 if(live<1){stgSess=null;stgTip('這一場還沒有內容，沒有保存');return stgOpenIntro(t&&t.id)}
 stgStore();stgSess=null;stgTip('已結束本場，存進場次記錄了');
 stgOpenIntro(t&&t.id);
}
function stgStore(){
 if(!stgSess)return;
 stgSess.endedAt=Date.now();stgPersistSession(stgSess);
}
function stgRenderHist(){
 var t=stgCurT;if(!t)return;
 var arr=stgRecsOf(t.id),box=document.getElementById('stgHistBody');
 if(!box)return;
 if(!arr.length)box.innerHTML='<div class="stg-empty" style="padding-top:74px"><svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/></svg><b>還沒有演過這一場</b><p>從簡介頁按開始，演完按「結束本場」，<br>記錄就會留在這裡可以回看。</p></div>';
 else box.innerHTML='<div class="stg-grp"><span>共 '+arr.length+' 場 · 點開可回看</span></div><div class="stg-list">'+arr.map(function(s,i){
  var n=s.msgs?s.msgs.filter(function(m){return m&&m.role!=='sys'}).length:0;
  var first='';
  for(var k=0;k<(s.msgs||[]).length;k++){if(s.msgs[k]&&s.msgs[k].role!=='sys'){first=String(s.msgs[k].text||'').replace(/\s+/g,' ');break}}
  return '<div class="stg-hrow" onclick="stgReadHist('+i+')"><div style="flex:1;min-width:0">'
   +'<div style="font-size:14px;color:var(--ink)">第 '+(arr.length-i)+' 場 · '+stgModeTxt(s.mode)+'</div>'
   +'<div class="stg-hd2">'+stgEsc(stgFmt(s.startedAt))+' · '+n+' 條 · '+stgEsc(first.slice(0,20))+(first.length>20?'…':'')+'</div></div><span class="stg-ar"></span></div>';
 }).join('')+'</div>';
 stgShow('stgVHist');
}
function stgReadHist(i){
 stgCancelRequest();var t=stgCurT;if(!t)return;
 var s=stgRecsOf(t.id)[i];if(!s)return;
 stgSess=JSON.parse(JSON.stringify(s));stgVisibleCount=24;stgRO=true;
 var pl=document.getElementById('stgVPlay');if(pl)pl.setAttribute('data-mode',s.mode||t.mode);
 var ti=document.getElementById('stgPlayTi');if(ti)ti.textContent=(t.name||'劇場')+' · 回看';
 stgShow('stgVPlay');stgSafeRender();
}
function stgDelShow(t){
 if(!t||typeof modal!=='function')return;
 modal('<h3>刪除這座劇場？</h3><div class="sub" style="color:var(--ink-soft);font-size:12px;line-height:1.8;margin-bottom:14px">《'+stgEsc(t.name)+'》連同它 '+stgRecsOf(t.id).length+' 場記錄會一起消失，不能復原。</div>'
  +'<div class="row" style="gap:8px"><button class="btn dg full" onclick="stgDel(\''+t.id+'\')">刪除</button><button class="btn ghost full" onclick="closeModal()">留著</button></div>');
}
function stgDel(id){
 if(typeof closeModal==='function')closeModal();
 var a=stgAll().filter(function(t){return t&&t.id!==id});
 stgPutAll(a);
 var o=stgRecAll();delete o[id];DB.set(STG_REC,o);
 stgCurT=null;stgTip('已刪除');stgRenderList();stgShow('stgVList');
}
document.addEventListener('input',function(e){
 var el=e.target;
 if(el&&el.id==='stgInput'){el.style.height='auto';el.style.height=Math.min(96,el.scrollHeight)+'px'}
 if(el&&el.id==='stgFOpen')stgRenderOpenN();
});
function stgRenderOpenN(){
 var f=document.getElementById('stgFOpen'),n=document.getElementById('stgOpenN');
 if(!f||!n)return;
 var L=String(f.value||'').length;
 n.textContent=L>0?(L+' 字 · 全文會原樣餵給 AI，不截斷'):'0 字';
}


/* Theatre card extensions. Raw HTML stays in the theatre transcript, never the host DOM. */
let stgCardDraft={},stgSaving=false,stgPreviewQueue=[],stgVisibleCount=24,stgObserver=null,stgActiveTheme={};
const STG_MASKS='stageMasksV1';
const STG_SLOTS={global:'全局 / 正文区',header:'顶部栏',footer:'底部输入栏',ai:'角色气泡',me:'用户气泡'};
const STG_CSS_PROPS=/^(?:color|background-color|border(?:-(?:color|style|width|radius|top|right|bottom|left)(?:-(?:color|style|width))?)?|box-shadow|text-shadow|font(?:-(?:family|size|weight|style))?|line-height|letter-spacing|text-align|padding(?:-(?:top|right|bottom|left))?|margin(?:-(?:top|right|bottom|left))?|opacity)$/;
function stgAttr(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function stgMedia(v,video){return (video?/^data:video\/(?:mp4|webm|ogg|quicktime);base64,[A-Za-z0-9+/=\s]+$/:/^data:image\/(?:png|jpeg|gif|webp|avif);base64,[A-Za-z0-9+/=\s]+$/i).test(String(v||''));}
function stgCover(t){const c=t.card||{};if(c.coverType==='video'&&stgMedia(c.cover,true))return '<video src="'+stgAttr(c.cover)+'" muted loop playsinline preload="none"></video>';if(stgMedia(c.cover,false))return '<img src="'+stgAttr(c.cover)+'" alt="">';return '';}
function stgField(id){return document.getElementById(id);}
function stgValue(id){return stgField(id)?.value||'';}
function stgCardFields(){
 const el=stgField('stgCardFields');if(!el)return;const c=stgCardDraft;
 el.innerHTML='<label class="stg-lb">角色卡类型</label><select class="stg-f" id="stgCardType"><option value="single">单人卡</option><option value="group">群卡 / 多人剧情</option></select>'
 +'<label class="stg-lb">独立人设 / 群卡设定</label><textarea class="stg-f" id="stgPersona" placeholder="可直接填写人物姓名、性格、背景、世界观及多人设定；不需要添加小手机好友"></textarea>'
 +'<label class="stg-lb">封面（图片 / 视频）</label><div id="stgCoverPreview" class="stg-cover-preview">'+stgCover({card:c})+'</div><input type="file" accept="image/png,image/jpeg,image/gif,image/webp,image/avif,video/mp4,video/webm,video/ogg,video/quicktime" id="stgCoverFile" onchange="stgReadMedia(this,\'cover\')"><button class="btn ghost sm" onclick="stgClearMedia(\'cover\')">清除封面</button>'
 +'<label class="stg-lb">剧场背景</label><input type="file" accept="image/png,image/jpeg,image/gif,image/webp,image/avif" onchange="stgReadMedia(this,\'background\')"><div id="stgBgStatus"></div><button class="btn ghost sm" onclick="stgClearMedia(\'background\')">清除背景</button>'
 +'<label class="stg-lb">美化工坊 · CSS 样式</label><label class="stg-help"><input type="checkbox" id="stgRemoteTheme"> 允许本卡美化加载 HTTPS 外部图片（会连接图片网站）</label><p class="stg-help">支持 CSS 声明、完整样式表、style 标签、选择器及 CSS 变量。第三方专用选择器需适配；授权后支持 HTTPS 图片，不支持外链脚本或样式表。</p>'
 +Object.keys(STG_SLOTS).map(k=>'<details><summary>'+STG_SLOTS[k]+'</summary><textarea class="stg-f stg-code" id="stgCSS_'+k+'" placeholder="color: #eee;"></textarea></details>').join('')
 +'<button class="btn ghost full" onclick="stgThemePreview()">预览整套美化</button><div id="stgThemeReport" class="stg-help"></div><label class="stg-lb">自定义 HTML 美化组件</label><p class="stg-help">支持多个组件、顶部/底部/正文前后；Mufy 的输出设定 HTML 放在这里，对应 CSS 放入全局美化。正文前后组件随角色回复显示；使用 {{mood}} 等变量获取 AI 的动态状态。组件内容中的 &lt;style&gt; 可定义完整视觉样式。</p><div id="stgComponentEditor"></div><button class="btn ghost full" onclick="stgAddComponent()">＋ 新增组件</button>';
 stgField('stgRemoteTheme').checked=c.remoteTheme===true;stgField('stgCardType').value=c.type==='group'?'group':'single';stgField('stgPersona').value=c.persona||'';
 Object.keys(STG_SLOTS).forEach(k=>stgField('stgCSS_'+k).value=(c.css||{})[k]||'');
 stgField('stgBgStatus').textContent=c.background?'已设置背景':'未设置背景';stgRenderComponentEditor();
}
async function stgReadMedia(input,key){const f=input.files?.[0],draft=stgCardDraft;if(!f)return;const video=key==='cover'&&f.type.startsWith('video/');if(f.size>12*1024*1024){input.value='';return stgTip('请选择 12 MB 以内的媒体');}const reader=new FileReader();reader.onload=()=>{if(draft!==stgCardDraft)return;const v=String(reader.result||'');if(!stgMedia(v,video))return stgTip('暂不支持该媒体格式');draft[key]=v;if(key==='cover'){draft.coverType=video?'video':'image';stgField('stgCoverPreview').innerHTML=stgCover({card:draft});}else stgField('stgBgStatus').textContent='已设置背景';};reader.onerror=()=>stgTip('媒体读取失败');reader.readAsDataURL(f);}
function stgClearMedia(key){delete stgCardDraft[key];if(key==='cover'){delete stgCardDraft.coverType;stgField('stgCoverPreview').textContent='';stgField('stgCoverFile').value='';}else stgField('stgBgStatus').textContent='未设置背景';}
function stgReadComponents(){return Array.from(document.querySelectorAll('#stgComponentEditor .stg-component-edit')).map(el=>({name:el.querySelector('.xc-name').value,position:el.querySelector('.xc-pos').value,html:el.querySelector('.xc-html').value,instruction:el.querySelector('.xc-instruction').value,enabled:el.querySelector('.xc-enabled').checked,height:Number(el.querySelector('.xc-height').value)||240}));}
function stgReadCard(){return Object.assign({},stgCardDraft,{remoteTheme:!!stgField('stgRemoteTheme')?.checked,type:stgValue('stgCardType'),persona:stgValue('stgPersona').trim(),css:Object.fromEntries(Object.keys(STG_SLOTS).map(k=>[k,stgValue('stgCSS_'+k)])),components:stgReadComponents()});}
function stgRenderComponentEditor(){const root=stgField('stgComponentEditor');if(!root)return;root.textContent='';(stgCardDraft.components||[]).forEach((c,i)=>{const d=document.createElement('details');d.className='stg-component-edit';d.innerHTML='<summary>组件 '+(i+1)+' · '+stgAttr(c.name||'未命名')+'</summary><input class="stg-f xc-name" placeholder="组件名称"><label><input type="checkbox" class="xc-enabled"> 启用</label><select class="stg-f xc-pos"><option value="top">固定顶部</option><option value="bottom">固定底部</option><option value="before">每轮正文前</option><option value="after">每轮正文后</option></select><textarea class="stg-f stg-code xc-html" placeholder="HTML / CSS"></textarea><textarea class="stg-f xc-instruction" placeholder="告诉 AI 应更新哪些字段及含义（如 mood：角色心情）"></textarea><label>预览高度 px <input class="xc-height" type="number" min="80" max="1200"></label><div class="stg-comp-actions"><button class="btn ghost sm" onclick="stgPreviewComponent('+i+')">预览</button><button class="btn ghost sm" onclick="stgMoveComponent('+i+',-1)">上移</button><button class="btn ghost sm" onclick="stgMoveComponent('+i+',1)">下移</button><button class="btn ghost sm" onclick="stgRemoveComponent('+i+')">删除</button></div><div class="xc-preview"></div>';d.querySelector('.xc-name').value=c.name||'';d.querySelector('.xc-pos').value=c.position||'after';d.querySelector('.xc-html').value=c.html||'';d.querySelector('.xc-instruction').value=c.instruction||'';d.querySelector('.xc-enabled').checked=c.enabled!==false;d.querySelector('.xc-height').value=c.height||240;root.append(d);});}
function stgAddComponent(){stgCardDraft.components=stgReadComponents();stgCardDraft.components.push({name:'人物状态栏',position:'after',html:'<section style="padding:16px;border:1px solid #85786a;border-radius:12px"><h3>人物手记</h3><p>心情：{{mood}}</p><p>心声：{{thought}}</p></section>',instruction:'mood: 当前心情；thought: 当前心声',height:180,enabled:true});stgRenderComponentEditor();stgField('stgComponentEditor').lastElementChild.open=true;}
function stgRemoveComponent(i){stgCardDraft.components=stgReadComponents();stgCardDraft.components.splice(i,1);stgRenderComponentEditor();}
function stgMoveComponent(i,delta){const a=stgReadComponents(),j=i+delta;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];stgCardDraft.components=a;stgRenderComponentEditor();}
function stgPreviewComponent(i){const c=stgReadComponents()[i],p=stgField('stgComponentEditor').children[i]?.querySelector('.xc-preview');if(!c||!p)return;const remote=stgField('stgRemoteTheme')?.checked===true;p.textContent='';p.append(stgFrame(stgComponentMarkup(c.html,{mood:'示例心情',thought:'示例心声'}),c.height,stgComponentCSS(stgValue('stgCSS_global'),remote),remote,true));}
function stgMasks(){const a=DB.get(STG_MASKS,[]);return Array.isArray(a)?a:[];}
function stgGetMask(t){return stgMasks().find(m=>m.id===t.maskId)||null;}
function stgMaskSelect(t){return '<select class="stg-f" onchange="stgChooseMask(this.value)"><option value="">使用默认身份</option>'+stgMasks().map(m=>'<option value="'+stgAttr(m.id)+'" '+(m.id===t.maskId?'selected':'')+'>'+stgAttr(m.name)+'</option>').join('')+'</select><button class="btn ghost sm" onclick="stgMaskEditor()">管理 / 新建面具</button>';}
function stgChooseMask(id){if(stgCurT)stgPatch(stgCurT.id,t=>t.maskId=id);}
function stgMaskEditor(id){const m=stgMasks().find(x=>x.id===id)||{};modal('<h3>我的面具</h3><div>'+stgMasks().map(x=>'<button class="btn ghost sm" data-mask="'+stgAttr(x.id)+'" onclick="stgMaskEditor(this.dataset.mask)">'+stgAttr(x.name)+'</button>').join('')+'</div><button class="btn ghost sm" onclick="stgMaskEditor()">＋ 新建面具</button><input id="stgMaskName" placeholder="姓名 / 身份名称"><textarea id="stgMaskSetting" placeholder="外貌、性格、身份、背景故事、关系等"></textarea><button class="btn full" data-mask="'+stgAttr(m.id||'')+'" onclick="stgSaveMask(this.dataset.mask)">保存并使用</button>'+(m.id?'<button class="btn ghost full" data-mask="'+stgAttr(m.id)+'" onclick="stgDeleteMask(this.dataset.mask)">删除此面具</button>':'')+'<button class="btn ghost full" onclick="closeModal()">取消</button>');stgField('stgMaskName').value=m.name||'';stgField('stgMaskSetting').value=m.setting||'';}
async function stgSaveMask(id){const name=stgValue('stgMaskName').trim();if(!name)return stgTip('请填写面具名称');const m={id:id||('mask_'+Date.now()+'_'+Math.random().toString(36).slice(2)),name,setting:stgValue('stgMaskSetting')};const a=stgMasks().filter(x=>x.id!==m.id);a.push(m);if(!await DB.set(STG_MASKS,a,true))return stgTip('面具保存失败');stgChooseMask(m.id);closeModal();if(stgCurT)stgOpenIntro(stgCurT.id);}
async function stgDeleteMask(id){if(!await DB.set(STG_MASKS,stgMasks().filter(m=>m.id!==id),true))return stgTip('删除失败');if(stgCurT&&stgCurT.maskId===id)stgChooseMask('');stgMaskEditor();}
function stgCardPrompt(t){const c=Object.assign({},stgSess?.card||{},t.card||{}),mask=stgSess&&stgSess.mask;let p='\n\n【剧场 HTML 消息】用户和角色都可发送普通文字、完整 HTML 或混排的 HTML 代码块。需要视觉内容时使用独立的 \x60\x60\x60html 围栏代码块，正文可写在围栏外；HTML 会直接预览，支持内嵌 CSS，不需要为普通回复强制生成 HTML，不使用脚本、外链或表单。';
 if(c.persona)p+='\n【角色卡人设 / 世界观】\n'+c.persona+'\n按'+(c.type==='group'?'群卡中的各角色分别演出':'单人角色设定演出')+'，不要替用户行动。';
 if(mask)p+='\n【用户本场面具】名称：'+mask.name+'\n'+mask.setting+'\n该身份取代其他用户身份设定，仅本场有效，不代替用户发言。';
 const comps=(c.components||[]).filter(x=>x.enabled!==false&&(x.instruction||stgComponentDirective(x.html).instruction||stgComponentKeys(x.html).length));
 if(comps.length&&!stgNoBar(t))p+='\n【动态组件】正常正文之后可附一个独立的 theatre-state 围栏 JSON 对象，只包含本轮更新字段，不要重发组件 HTML。字段说明：\n'+comps.map(x=>x.name+'：'+([x.instruction,stgComponentDirective(x.html).instruction].filter(Boolean).join('；')||'根据剧情更新字段')+'；字段：'+stgComponentKeys(x.html).join(', ')).join('\n');
 return p;
}
function stgStateOf(s){const m=/\x60{3}theatre-state[ \t]*\r?\n([\s\S]*?)\x60{3}/i.exec(String(s||''));if(!m)return null;try{const v=JSON.parse(m[1]);return v&&typeof v==='object'&&!Array.isArray(v)?v:null;}catch(_){return null;}}
function stgStripState(s){return String(s||'').replace(/\x60{3}theatre-state[ \t]*\r?\n([\s\S]*?)\x60{3}/gi,(all)=>stgStateOf(all)?'':all);}
function stgTemplate(h,values){return String(h||'').replace(/\{\{([\w.-]+)\}\}/g,(_,k)=>stgAttr(Object.hasOwn(values,k)?values[k]??'':'').replace(/\x60/g,'&#96;'));}
function stgParts(s){const a=[],raw=stgStripState(s),re=/\x60{3}html[ \t]*\r?\n([\s\S]*?)\x60{3}/gi;let end=0,m;while((m=re.exec(raw))){if(m.index>end)a.push({text:raw.slice(end,m.index)});a.push({html:m[1]});end=re.lastIndex;}if(end<raw.length){const v=raw.slice(end);if(!a.length&&/^\s*(?:<!doctype\s+html\b|<!--|<(?:html|head|body|style|div|section|article|main|aside|header|footer|p|h[1-6]|table|ul|ol|figure|details|span|img|svg)\b)/i.test(v))a.push({html:v});else a.push({text:v});}return a;}
function stgHasHTML(s){return stgParts(s).some(p=>p.html!==undefined);}
function stgQueuePreview(html,height,component=false){const id=stgPreviewQueue.push({html,height,component})-1;return '<div class="stg-html-slot mufy_code_block" data-stg-preview="'+id+'"></div>';}
function stgMessageHTML(s){return stgParts(s).map(p=>p.html!==undefined?stgQueuePreview(p.html,300):stgProse(p.text)).join('');}
function stgProse(text){const s=String(text||'').replace(/\[表情[:：]\s*([^\]]+)\]/g,'〔$1〕');return s.split(/(\*[^*\r\n]+\*)/g).map((v,i)=>i%2?'<span class="mufy_message_narration">'+stgAttr(v.slice(1,-1))+'</span>':stgAttr(v)).join('');}
// Inert template sanitization and a separate opaque-origin iframe. No scripts, bridges, network, forms or top navigation.
// Default surface for isolated components; author CSS is applied afterwards.
function stgComponentSurface(raw,css){const all=String(raw||'')+'\n'+String(css||'');return /(?:^|[;{\s])color\s*:\s*(?:white\b|#(?:fff(?:fff)?|eee(?:eee)?|f[0-9a-f]{5}|e[0-9a-f]{5})(?![0-9a-f])|rgba?\(\s*2[0-5]\d\s*,\s*2[0-5]\d\s*,\s*2[0-5]\d)/i.test(all)?'dark':'light';}
function stgPreviewDocument(raw,themeCSS='',remotePreview=false,surface=''){
 const t=document.createElement('template');t.innerHTML=String(raw||'').replace(/\u00a0/g,' ');
 t.content.querySelectorAll('script,iframe,frame,frameset,object,embed,applet,base,link,meta,form,input,textarea,select,button,portal,foreignObject,animate,set,animateTransform,animateMotion').forEach(e=>e.remove());
 t.content.querySelectorAll('*').forEach(e=>{for(const a of Array.from(e.attributes)){const n=a.name.toLowerCase();if(n.startsWith('on')||['href','xlink:href','srcdoc','srcset','action','formaction','ping','target','autofocus','download','background','poster'].includes(n)||(n==='src'&&!stgMedia(a.value,false)&&!(remotePreview&&e.tagName==='IMG'&&/^https:\/\/[a-z0-9.-]+(?::443)?\/[^\s<>]+$/i.test(a.value))))e.removeAttribute(a.name);}});
 return '<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:'+ (remotePreview?' https:':'') +'; font-src data:; base-uri \'none\'; form-action \'none\'"><meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width, initial-scale=1"><style>html{color-scheme:normal;background:transparent}body{margin:0;padding:6px;overflow-wrap:anywhere;font:15px/1.6 system-ui,sans-serif;'+(surface==='dark'?'color:#f4f5f7;background:rgba(20,25,32,.78);':surface==='light'?'color:#20242b;background:rgba(255,255,255,.90);':'color:#20242b;background:transparent;')+'}*{box-sizing:border-box}img,svg,video{max-width:100%}pre{white-space:pre-wrap}a{color:inherit}</style><style>'+themeCSS.replace(/<\/style/gi,'')+'</style></head><body>'+t.innerHTML+'</body></html>';
}
function stgFrame(raw,height,themeCSS='',remotePreview=false,component=false){const wrap=document.createElement('div');wrap.className='stg-html-preview';const frame=document.createElement('iframe');frame.setAttribute('sandbox','');frame.setAttribute('referrerpolicy','no-referrer');frame.title='剧场 HTML 预览';frame.style.height=Math.max(80,Math.min(1200,Number(height)||300))+'px';frame.srcdoc=stgPreviewDocument(raw,themeCSS,remotePreview,component?stgComponentSurface(raw,themeCSS):'');const tools=document.createElement('div');tools.className='stg-preview-tools';const expand=document.createElement('button');expand.type='button';expand.textContent='展开 / 收起';expand.onclick=()=>{frame.style.height=frame.style.height==='900px'?Math.max(80,Math.min(1200,Number(height)||300))+'px':'900px';};const source=document.createElement('button');source.type='button';source.textContent='源码';source.onclick=()=>{const pre=wrap.querySelector('pre');if(pre)pre.remove();else{const p=document.createElement('pre');p.textContent=raw;wrap.append(p);}};tools.append(expand,source);wrap.append(frame,tools);return wrap;}
function stgMountPreviews(root){
 const data=stgPreviewQueue.slice(),slots=Array.from(root?.querySelectorAll('[data-stg-preview]')||[]);
 function mount(e){const p=data[Number(e.dataset.stgPreview)];if(!p||e.querySelector('iframe'))return;try{const remote=p.component&&stgActiveTheme.remoteTheme===true;e.replaceChildren(stgFrame(p.html,p.height,stgComponentCSS(stgActiveTheme.css?.global,remote),remote,p.component));}catch(err){e.textContent='HTML 预览失败，原文仍保留';console.error('[剧场]',err);}}
 if(typeof IntersectionObserver!=='function'){slots.forEach((e,i)=>{if(data[Number(e.dataset.stgPreview)]?.component||i>=slots.length-6)mount(e);else{const b=document.createElement('button');b.textContent='显示 HTML';b.onclick=()=>mount(e);e.append(b);}});return;}
 stgObserver=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting)mount(x.target);else if(!x.target.closest('.stg-fixed-components')&&x.target.querySelector('iframe'))x.target.replaceChildren();}),{rootMargin:'100px'});
 slots.forEach(e=>{const p=data[Number(e.dataset.stgPreview)];e.style.minHeight=Math.max(80,Math.min(1200,Number(p?.height)||300))+'px';if(e.closest('.stg-fixed-components'))mount(e);else stgObserver.observe(e);});
}
function stgComponentKeys(html){return [...new Set(Array.from(String(html||'').matchAll(/\{\{([\w.-]+)\}\}/g),m=>m[1]))];}
function stgComponentDirective(html){const raw=String(html||'');const m=/^\s*(\$?\s*每(?:轮|次)正文(?:之后|后|之前|前)必须输出以下(?:代码)?状态栏\s*[:：])\s*(?=<|\x60{3}html)/i.exec(raw);return m?{instruction:m[1].replace(/^\s*\$/,'').trim(),html:raw.slice(m[0].length)}:{instruction:'',html:raw};}
function stgComponentMarkup(html,values={}){
 let raw=stgComponentDirective(html).html.trim().replace(/^\x60{3}(?:html|css)?[ \t]*\r?\n([\s\S]*?)\r?\n?\x60{3}$/i,'$1').trim();
 const body=raw.replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi,'').replace(/<!--[\s\S]*?-->/g,'').trim();
 if(!body||(!/<[a-z][^>]*>/i.test(body)&&/\{[^{}]*:[^{}]*\}/.test(body)))return '<p style="color:#777;background:#fff;padding:8px">此组件只有 CSS 样式，尚无 HTML 内容。请把 CSS 放入全局美化，并在组件中粘贴对应 HTML（输出设定）。</p>';
 const state=Object.assign(Object.create(null),values);
 for(const k of stgComponentKeys(raw))if(!Object.hasOwn(state,k)||state[k]==null)state[k]='待更新';
 return stgTemplate(raw,state);
}
function stgComponents(c,pos,txt,values){const state=values||stgStateOf(txt)||{};return (c.components||[]).filter(x=>x.enabled!==false&&x.position===pos&&String(x.html||'').trim()).map(x=>stgQueuePreview(stgComponentMarkup(x.html,state),x.height,true)).join('');}
function stgDecoratePlay(c,nb){const root=stgField('stgVPlay'),box=stgField('stgMsgs');if(!root||!box)return;
 const result=stgCompile(c.css,undefined,c.remoteTheme);let style=stgField('stgThemeStyle');if(!style){style=document.createElement('style');style.id='stgThemeStyle';document.head.append(style);}style.textContent=result.css;if(result.errors.length)console.warn('[剧场美化]',result.errors);
 // Move the resolved wallpaper onto the shared play surface, behind fixed components as well as prose.
 box.style.removeProperty('background-image');box.style.removeProperty('background-color');root.style.removeProperty('background-image');
 box.style.backgroundImage=stgMedia(c.background,false)?'url("'+c.background+'")':'';box.style.backgroundSize='cover';box.style.backgroundPosition='center';
 box.style.minHeight='0';const wallpaper=getComputedStyle(box).backgroundImage;if(wallpaper&&wallpaper!=='none'){
  root.style.backgroundImage=wallpaper;root.style.backgroundSize='cover';root.style.backgroundPosition='center';root.style.backgroundRepeat='no-repeat';
  box.style.setProperty('background-image','none','important');box.style.setProperty('background-color','transparent','important');
 }
 stgThemeAppearance(c,root,box);
 const values=Object.create(null);(stgSess.msgs||[]).filter(m=>m.role==='ai').forEach(m=>{const s=stgStateOf(m.text);if(s)Object.assign(values,s);});stgField('stgTopComponents').innerHTML=nb?'':stgComponents(c,'top','',values);stgField('stgBottomComponents').innerHTML=nb?'':stgComponents(c,'bottom','',values);
}
function stgPreviewInput(){const text=stgValue('stgInput');if(!stgHasHTML(text))return stgTip('请粘贴完整 HTML 或使用 html 围栏代码块');modal('<h3>HTML 消息预览</h3><div id="stgInputPreview"></div><button class="btn full" onclick="closeModal()">返回编辑</button>');const root=stgField('stgInputPreview');stgParts(text).forEach(p=>{if(p.html!==undefined)root.append(stgFrame(p.html,300,stgComponentCSS(stgActiveTheme.css?.global)));else{const d=document.createElement('p');d.textContent=p.text;root.append(d);}});}
function stgPersistSession(s){if(!s||!stgFind(s.tid)||!s.msgs.some(m=>m.role!=='sys'))return;const o=Object.assign({},stgRecAll()),a=(o[s.tid]||[]).filter(x=>x.id!==s.id);a.unshift(JSON.parse(JSON.stringify(s)));o[s.tid]=a;DB.set(STG_REC,o);}
function stgResume(){if(!stgSess||!stgRO||stgIsBusy())return;stgRO=false;stgSess.endedAt=0;stgSafeRender();}
function stgRetry(){if(!stgSess||stgRO)return;if(stgIsBusy()){stgCancelRequest();stgSafeRender();return stgTip('已停止等待，可再次点击重新生成');}const a=stgSess.msgs;if(a.at(-1)?.role==='sys'&&a.at(-1)?.err)a.pop();if(a.at(-1)?.role==='ai')a.pop();stgPersistSession(stgSess);stgAsk();}

function stgSnapshot(c){const d=Object.assign({},c||{});delete d.cover;delete d.coverType;delete d.background;return JSON.parse(JSON.stringify(d));}
function stgDeactivate(){stgThemeEpoch++;if(stgObserver){stgObserver.disconnect();stgObserver=null;}stgField('stgVPlay')?.querySelectorAll('[data-stg-preview]').forEach(e=>e.replaceChildren());stgField('cardtheatre')?.querySelectorAll('video').forEach(v=>v.pause());stgPreviewQueue=[];}
function stgSafeRender(){try{stgRenderPlay();}catch(e){console.error('[剧场渲染]',e);stgTip('剧场渲染失败，记录未删除');}}
function stgLoadOlder(){const box=stgField('stgMsgs');if(!box)return;const old=box.scrollHeight,top=box.scrollTop;stgVisibleCount+=24;stgSafeRender();box.scrollTop=Math.max(0,box.scrollHeight-old+top);}
const STG_ZONE={global:'',header:'.hd',footer:'.stg-bar2',ai:'.stg-m:not(.me) .stg-mb',me:'.stg-m.me .stg-mb'};
function stgSelectors(s){let out=[],n=0,start=0,q='';for(let i=0;i<s.length;i++){const c=s[i];if(c==='\\'){i++;continue;}if(q){if(q===c)q='';continue;}if(c==='"'||c==="'"){q=c;continue;}if(c==='('||c==='[')n++;else if(c===')'||c===']')n--;else if(c===','&&n===0){out.push(s.slice(start,i));start=i+1;}}out.push(s.slice(start));return out;}

function stgScope(s,base){
 s=s.trim();if(!s||/[{};<]/.test(s)||/:host|::slotted|:visited/i.test(s))return '';
 const maps=[
 [/^(?:div)?\[class\*\s*=\s*["']bg-cover["']\]\s*\[style\*\s*=\s*["']background-image["']\]$/i,'.stg-msgs'],
 [/^#mufy_chat_header\s*>\s*div:nth-child\(1\).*\.mufy-ellipsis$/i,'.ti'],
 [/^#mufy_chat_input_box\s+div\.flex\.h-7\.flex-1\.justify-end\s*>\s*button/i,'.stg-go'],
 [/^textarea\.flex\.rounded-xl\.border\.border-input\.resize-none/i,'.stg-bar2 textarea']
 ];
 for(const [re,to] of maps)if(re.test(s)){s=s.replace(re,to);break;}
 const alias={'.chat-container':'.stg-msgs','.chat-messages':'.stg-msgs','.messages':'.stg-msgs','.message':'.stg-mb','.message-bubble':'.stg-mb','.ai-message':'.stg-m:not(.me) .stg-mb','.user-message':'.stg-m.me .stg-mb','.chat-header':'.hd','.chat-footer':'.stg-bar2','.chat-input':'.stg-bar2 textarea','#mufy_background_image':'.stg-msgs','#mufy_chat_header':'.hd','#mufy_back_button':'.hd .bk','#mufy_chat_input_box':'.stg-bar2','#mufy_chat_input_replay_btn':'.stg-bar2 button[title="重新生成"]','#mufy_header_more_btn':'.stg-tx'};
 s=s.replace(/(^|[^\w-])([.#][a-z][\w-]*)/gi,(m,p,k)=>p+(alias[k]||k)).replace(/^(?:html\s+body|html|body|:root)(?=$|[\s.#:[>+~])/i,'').trim();
 if(!s)return base;if(/^[+~]/.test(s))return '';
 const pseudo=s.match(/(::(?:before|after|placeholder|first-letter|first-line|selection|marker|-webkit-scrollbar(?:-thumb|-track)?))$/i),suffix=pseudo?pseudo[0]:'';
 if(suffix)s=s.slice(0,-suffix.length).trim();
 if(!s)return base+suffix;if(s.startsWith('>'))return base+' '+s+suffix;
 return base+' :is('+s+')'+suffix;
}
function stgThemeRaw(raw){const s=String(raw||'').replace(/\u00a0/g,' ').replace(/&apos;/g,"'").replace(/&quot;/g,'"').replace(/&amp;/g,'&');const blocks=Array.from(s.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi),m=>m[1]);return (blocks.length?blocks.join('\n'):s.replace(/\x60{3}(?:css|html)?[ \t]*\r?\n([\s\S]*?)\x60{3}/gi,'$1')).trim();}
function stgThemeURL(v,remote){
 if(/(?:image-set|expression|attr)\s*\(|@import|[<>\\]/i.test(v))return false;
 let safe=true;
 const left=v.replace(/url\s*\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/gi,(_,a,b,c)=>{const u=(a??b??c??'').trim();if(!(/^data:image\/(?:png|jpeg|gif|webp|avif|svg\+xml)[;,]/i.test(u)&&u.length<=200000)&&!(remote&&/^https:\/\/[a-z0-9.-]+(?::443)?\/[^ \t\r\n]*$/i.test(u)))safe=false;return '';});
 return safe&&!/url\s*\(/i.test(left);
}
function stgDecl(style,errors,remote=false,frame=false,animNames={}){
 let out=[];for(const k of Array.from(style)){let v=style.getPropertyValue(k).trim();if(!v)continue;
 const allowed=STG_CSS_PROPS.test(k)||/^--[\w-]+$/.test(k)||/^(?:background(?:-image|-size|-position|-repeat|-attachment|-clip)?|(?:-webkit-)?backdrop-filter|filter|text-decoration(?:-line|-color|-style)?|text-transform|white-space|word-break|overflow-wrap|gap|row-gap|column-gap|outline(?:-color|-style|-width)?|(?:min-|max-)?(?:width|height)|transform(?:-origin)?|transition(?:-property|-duration|-delay|-timing-function)?|animation(?:-name|-duration|-delay|-timing-function|-iteration-count|-direction|-fill-mode|-play-state)?|content|mask(?:-image)?|-webkit-mask(?:-image)?|stroke(?:-width)?|fill|cursor|box-sizing|word-spacing|flex(?:-direction|-wrap|-grow|-shrink|-basis)?|align(?:-items|-self)?|justify-content|visibility|display|overflow(?:-x|-y)?|list-style(?:-type)?|position|top|left|right|bottom|inset|z-index|pointer-events|-webkit-text-fill-color|-webkit-background-clip|-webkit-text-stroke(?:-width|-color)?)$/.test(k);
 if(!allowed||!stgThemeURL(v,remote)||(!frame&&((k==='position'&&!/^(relative|static)$/.test(v))||/^(?:top|left|right|bottom|inset|z-index|pointer-events)$/.test(k)))){if(errors.length<32)errors.push('已过滤 '+k);continue;}
 if(!frame&&/^animation(?:-name)?$/.test(k))v=v.split(/(\s+|,)/).map(x=>Object.hasOwn(animNames,x)?animNames[x]:x).join('');
 out.push(k+':'+v+(style.getPropertyPriority(k)?' !important':'')+';');
 }return out.join('');
}
function stgCompile(css,scope='#cardtheatre #stgVPlay',remote=false,frame=false){
 let count=0,errors=[],out=[],selectors=[],sheets=[],names=Object.create(null);
 for(const k of Object.keys(STG_ZONE)){const raw=stgThemeRaw(css?.[k]);if(!raw)continue;if(raw.length>150000){errors.push(k+' 样式过长，原文已保留');continue;}try{const sheet=new CSSStyleSheet();const declarations=!raw.includes('{');sheet.replaceSync(declarations?'x{'+raw+'}':raw);sheets.push({k,sheet,declarations});for(const r of sheet.cssRules)if(r.type===7)names[r.name]=frame?r.name:'stg-theme-'+r.name;}catch(e){errors.push(k+' CSS 解析失败');}}
 function rules(rs,base){let a=[];for(const r of Array.from(rs)){if(count>=400){errors.push('样式规则过多');break;}if(r.type===1){const d=stgDecl(r.style,errors,remote,frame,names),ss=stgSelectors(r.selectorText).map(x=>frame?x.trim():stgScope(x,base)).filter(Boolean);if(d&&ss.length){a.push(ss.join(',')+'{'+d+'}');selectors.push(...ss);count++;}}else if(r.type===7){const n=names[r.name];if(n&&/^[\w-]+$/.test(n)){const steps=Array.from(r.cssRules).map(x=>x.keyText+'{'+stgDecl(x.style,errors,remote,frame,names)+'}');a.push('@keyframes '+n+'{'+steps.join('')+'}');count++;}}else if(r.type===4&&r.conditionText&&!/[{}<>\\]/.test(r.conditionText)){const inner=rules(r.cssRules,base);if(inner)a.push('@media '+r.conditionText+'{'+inner+'}');}else if(errors.length<32)errors.push('不支持的 CSS 规则');}return a.join('\n');}
 for(const {k,sheet,declarations} of sheets){const base=scope+(STG_ZONE[k]?' '+STG_ZONE[k]:'');if(declarations){const d=sheet.cssRules[0]&&stgDecl(sheet.cssRules[0].style,errors,remote,frame,names);if(d){out.push((frame?'body':k==='global'?base+' .stg-msgs':base)+'{'+d+'}');count++;}else errors.push(k+' 无有效属性');}else{const b=rules(sheet.cssRules,base);if(b)out.push(b);else errors.push(k+' 无有效样式规则');}}
 return {css:out.join('\n'),count,selectors,errors:[...new Set(errors)].slice(0,16)};
}
let stgLastComponentRaw=null,stgLastComponentRemote=false,stgLastComponentCSS='';
function stgComponentCSS(raw,remote=false){if(raw!==stgLastComponentRaw||remote!==stgLastComponentRemote){stgLastComponentRaw=raw;stgLastComponentRemote=remote;stgLastComponentCSS=stgCompile({global:raw},'body',remote,true).css;}return stgLastComponentCSS;}
function stgThemePreview(){const card=stgReadCard(),result=stgCompile(card.css,'#stg-sample',card.remoteTheme);stgField('stgThemeReport').textContent='有效规则 '+result.count+(result.errors.length?' · '+result.errors.join('；'):' · 可预览');modal('<h3>整套美化预览</h3><div id="stgThemePreview"></div><button class="btn full" onclick="closeModal()">返回编辑</button>');stgField('stgThemePreview')?.append(stgFrame('<style>.hd,.stg-bar2{padding:12px;background:#efefef;color:#333}.stg-msgs{padding:12px}.stg-mb{padding:10px;border:1px solid #ccc;border-radius:8px;margin:10px 0}'+result.css+'</style><div id="stg-sample"><div class="hd"><span class="bk">‹</span><span class="ti">剧场 · 示例</span></div><div class="stg-msgs"><div class="stg-m"><div class="stg-mb mufy_ai_message_bubble react-markdown">角色：窗外下雪了。</div></div><div class="stg-m me"><div class="stg-mb mufy_user_message_bubble">用户：一起看雪吧。</div></div></div><div class="stg-bar2"><button title="重新生成">↻</button><textarea placeholder="写下你的动作或话语…"></textarea><button class="stg-go">↑</button></div></div>',360,'',card.remoteTheme===true));const root=stgField('stgThemePreview');for(const c of card.components||[]){if(c.enabled===false||!String(c.html||'').trim())continue;const title=document.createElement('p');title.textContent=(c.name||'未命名组件')+' · '+({top:'固定顶部',bottom:'固定底部',before:'正文前',after:'正文后'}[c.position]||c.position);root?.append(title,stgFrame(stgComponentMarkup(c.html,{}),c.height,stgComponentCSS(card.css?.global,card.remoteTheme===true),card.remoteTheme===true,true));}}

/* A theme may supply light foregrounds before its wallpaper loads. Keep the source intact
   and give those foregrounds a readable underlay, independently of network permission. */
let stgThemeEpoch=0,stgThemeImageCache=new Map();
function stgColorParts(s){const m=/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/i.exec(String(s||''));return m?[+m[1],+m[2],+m[3],m[4]===undefined?1:+m[4]]:null;}
function stgOver(f,b){if(!f)return b;const a=f[3];return [0,1,2].map(i=>f[i]*a+b[i]*(1-a)).concat(1);}
function stgLum(c){return [0,1,2].reduce((v,i)=>{const x=c[i]/255;return v+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4));},0);}
function stgNeedsDark(f,b){if(!f||!b)return false;const a=stgLum(stgOver(f,b)),z=stgLum(b);return a>.44&&z>.3&&(Math.max(a,z)+.05)/(Math.min(a,z)+.05)<4.5;}
function stgEffectiveBg(e,stop){const chain=[];for(let n=e;n;n=n.parentElement){chain.unshift(stgColorParts(getComputedStyle(n).backgroundColor));if(n===stop)break;}return chain.reduce((b,f)=>stgOver(f,b),[240,242,245,1]);}
function stgThemeHasRemote(c){return Object.values(c?.css||{}).some(s=>/url\s*\(\s*['"]?https:\/\//i.test(String(s)));}
function stgThemeNotice(message,enable){const n=stgField('stgThemeNotice');if(!n)return;n.replaceChildren();n.hidden=!message;if(!message)return;const t=document.createElement('span');t.textContent=message;n.append(t);if(enable){const b=document.createElement('button');b.type='button';b.textContent='允许图片';b.onclick=stgAllowThemeImages;n.append(b);}}
async function stgAllowThemeImages(){const t=stgCurT;if(!t)return;const all=stgAll().map(x=>x.id===t.id?Object.assign({},x,{card:Object.assign({},x.card,{remoteTheme:true})}):x);if(!await DB.set(STG_KEY,all,true))return stgTip('设置保存失败');if(stgCurT?.id===t.id){stgCurT=stgFind(t.id);stgSafeRender();}}
function stgThemeAppearance(c,root,box){
 const epoch=++stgThemeEpoch;root.classList.remove('stg-dark-text-underlay','stg-dark-header-underlay','stg-dark-footer-underlay');
 const sample=box.querySelector('.mufy_ai_message_bubble,.mufy_user_message_bubble');
 if(sample&&stgNeedsDark(stgColorParts(getComputedStyle(sample).color),stgEffectiveBg(sample,root)))root.classList.add('stg-dark-text-underlay');
 for(const [el,cl] of [[root.querySelector('.hd .ti'),'stg-dark-header-underlay'],[root.querySelector('.stg-bar2 textarea'),'stg-dark-footer-underlay']])if(el&&stgNeedsDark(stgColorParts(getComputedStyle(el).color),stgEffectiveBg(el,root)))root.classList.add(cl);
 const wanted=stgThemeHasRemote(c);
 if(wanted&&c.remoteTheme!==true){stgThemeNotice('本卡网络美化图片尚未授权，已使用可读背景。',true);return;}
 stgThemeNotice('',false);if(!wanted)return;
 const image=getComputedStyle(root).backgroundImage,match=/url\(\s*["']?(https:\/\/[^"')]+)["']?\s*\)/i.exec(image);
 if(!match){if(!stgMedia(c.background,false))stgThemeNotice('网络背景规则未匹配，请检查美化选择器。',false);return;}
 const url=match[1],cached=stgThemeImageCache.get(url);if(cached===true)return;if(cached===false){stgThemeNotice('背景图加载失败，已使用可读背景。请检查图床或网络。',false);return;}
 stgThemeNotice('正在加载美化背景…',false);
 const img=new Image();img.referrerPolicy='no-referrer';img.onload=()=>{if(stgThemeImageCache.size>32)stgThemeImageCache.clear();stgThemeImageCache.set(url,true);if(epoch===stgThemeEpoch)stgThemeNotice('',false);};img.onerror=()=>{if(stgThemeImageCache.size>32)stgThemeImageCache.clear();stgThemeImageCache.set(url,false);if(epoch===stgThemeEpoch)stgThemeNotice('背景图加载失败，已使用可读背景。请检查图床或网络。',false);};img.src=url;
}
