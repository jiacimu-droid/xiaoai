/* ============================================================
   ===== v1217：運行日誌 =====
   這一台自己記的賬。腳本報錯、接口叫不通、圖片音檔載入失敗、
   辦事辦到一半卡住、存檔存不進去——全部寫進一份環形清單，
   設定頁按「打開運行日誌」就是一份看得見的報告。
   最早的錯誤（載入階段的）由檔頭那段 shim 先收著，這邊再撈回來。
   ============================================================ */
(function () {
'use strict';
if (window.__xaLogInstalled || typeof DB === 'undefined') return;
window.__xaLogInstalled = true;

var XAL={list:null,last:{},timer:0,f:'problems',fold:new Set(),shown:0,stat:null,frames:0,refreshQueued:false,native:[],view:[]};
var XA_LOG_CAP=400,XA_LOG_KEEP=220,XA_LOG_SHOWN=140;

/* v1221：報告頭與開機行的版本由首頁膠囊讀，不要再寫死。
   之前這裡硬寫 v1217，害匯出的報告一直報舊版本，
   看不出手機上跑的到底是哪一份，排查全被帶偏。 */
function xaVerNow(){
  try{
    var v=((document.getElementById('verPill')||{}).textContent||'').trim().split(/\s|[·]/)[0];
    return /^v\d{3,}$/.test(v)?v:'當前版本';
  }catch(e){return '當前版本'}
}

function xaLogLoad(){
  if(XAL.list)return XAL.list;
  var a=[];
  try{var old=DB.get('xaLog',[]);if(Array.isArray(old))a=old.filter(function(x){return x&&x.t})}catch(e){}
  XAL.list=a;return a;
}
function xaLogStatLoad(){
  if(XAL.stat)return XAL.stat;
  var s={api:0,apiErr:0,xa:0,xaFail:0,err:0,boots:0,ovf:0,since:Date.now()};
  try{var o=DB.get('xaLogStat',null);if(o&&typeof o==='object'){for(var k in s){if(typeof o[k]==='number'&&isFinite(o[k]))s[k]=o[k]}}}catch(e){}
  XAL.stat=s;return s;
}
function xaLogTick(){
  if(XAL.timer)return;
  try{XAL.timer=setTimeout(xaLogFlush,1500)}catch(e){}
}
function xaLogFlush(){
  XAL.timer=0;
  try{
    var L=xaLogLoad();
    var cut=L.slice(-XA_LOG_KEEP).map(function(e){return {t:e.t,k:e.k,m:String(e.m||'').slice(0,300),d:String(e.d||'').slice(0,260),n:e.n||1,l:e.l||0}});
    DB.set('xaLog',cut);
    DB.set('xaLogStat',xaLogStatLoad());
  }catch(e){}
}
/* 同一種錯 4 秒內只記一條，後面重來的只加次數，不會把清單刷爆 */
function xaLogSink(t,k,m,d){
  try{
    var L=xaLogLoad(),st=xaLogStatLoad();
    m=String(m==null?'':m).replace(/\s+$/,'').slice(0,300)||'（空訊息）';
    d=String(d==null?'':d).slice(0,800);
    var key=k+'\u0001'+m;
    if(k==='err'||k==='cerr'||k==='promise'||k==='iframe')st.err++;
    var last=XAL.last[key];
    if(last&&t-last.t<4000){last.l=t;last.n=(last.n||1)+1;if(d&&!last.d)last.d=d;xaLogTick();xaLogQueueRefresh();return 0}
    var e={t:t,k:k,m:m,d:d,n:1};
    L.push(e);XAL.last[key]=e;
    if(L.length>XA_LOG_CAP)L.splice(0,L.length-XA_LOG_CAP);
    if(Object.keys(XAL.last).length>600)XAL.last={};
    xaLogTick();
    xaLogQueueRefresh();
    return 1;
  }catch(_){return 0}
}
function xaLog(k,m,d){try{return xaLogSink(Date.now(),k,m,d)}catch(e){return 0}}

/* ---- 計數用的三個小鉤子（插在 sendChatRaw / xaEnd 裡面） ---- */
function xaLogApiOK(){try{xaLogStatLoad().api++;xaLogTick()}catch(e){}}
function xaLogApiErr(error){
  try{
    var st=xaLogStatLoad();st.apiErr++;
    var cause=window.xaLogError(error);
    xaLog('api','接口呼叫失敗：'+cause,/HTTP 503$/.test(cause)?'模型服務暫時不可用，請稍後再試或切換接口。':'');
    xaLogTick();
  }catch(e){}
}
function xaLogXa(state,t){
  try{
    var st=xaLogStatLoad();
    if(state==='done'){st.xa++;xaLogTick();return}
    if(state!=='fail'&&state!=='stop'){return}
    st.xaFail++;
    var tr=(t.steps||[]).map(function(step,i){
      var action=String(step.a||'').match(/^[a-z_]{1,35}$/i);
      return (i+1)+'. '+(action?action[0]:'未知動作')+(step.ok?' · 成功':' · 未完成');
    });
    xaLog('xa','辦事'+(state==='fail'?'沒辦成':'中途叫停'),tr.join('\n'));
    xaLogTick();
  }catch(e){}
}
/* ---- iframe 裡（小電腦、擬真系統）的錯也想辦法收 ---- */
function xaLogFrame(w){
  try{
    if(!w||w.__xaLogHooked)return;
    w.__xaLogHooked=1;
    w.addEventListener('error',function(e){
      var tag=e.target&&e.target.tagName;
      if(tag){
        var key=w.frameElement?.getAttribute('data-cmpkey');
        var widget=key&&typeof CMP_WIDGETS!=='undefined'&&CMP_WIDGETS.find(item=>item.key===key);
        var src=e.target.currentSrc||e.target.getAttribute?.('src')||'';
        var kind=!src?'空白來源':/^data:/i.test(src)?'內嵌資料':/^https?:/i.test(src)?'網路資源':'本機資源';
        xaLog('res',(widget?widget.name:'組件')+'內 '+tag+' 載入失敗',kind);
      }
      else xaLog('iframe',window.xaLogError(e.error),window.xaLogLocation(e.filename,e.lineno));
    },true);
    w.addEventListener('unhandledrejection',function(e){
      xaLog('iframe',window.xaLogError(e.reason),'');
    });
  }catch(_){}
}
/* ---- 開機：把 shim 收的早期錯誤撈回來，標一筆本次開機 ---- */
function xaLogBoot(){
  try{
    var st=xaLogStatLoad();
    st.boots++;
    xaLogLoad();
    var buf=window.__xaLogBuf||[];
    for(var i=0;i<buf.length;i++){
      var b=buf[i];
      xaLogSink(b[0],b[1],b[2],b[3]);
    }
    window.__xaLogBuf=[];
    window.__xaLogSink=function(t,k,m,d){return xaLogSink(t,k,m,d)};
    var n=buf.length;
    xaLog('boot','開機完成 · '+xaVerNow()+'（Android 注入端）'+(n?('（載入階段先收到 '+n+' 條）'):''),
      (navigator.userAgent||'')+'\n螢幕 '+window.innerWidth+'×'+window.innerHeight+' · dpr '+(window.devicePixelRatio||1));
    xaLogFlush();
    document.querySelectorAll('iframe').forEach(function(frame){xaLogFrame(frame.contentWindow)});
    document.addEventListener('load',function(ev){
      try{var t=ev&&ev.target;if(t&&t.tagName==='IFRAME')xaLogFrame(t.contentWindow)}catch(e){}
    },true);
    window.addEventListener('pagehide',function(){try{xaLogFlush()}catch(e){}});
    xaLogStat();
  }catch(e){}
}
/* ---- 設定頁那行小字 ---- */
function xaLogStat(){
  try{
    var el=document.getElementById('xaLogStat');if(!el)return;
    xaLogLoad();
    var st=xaLogStatLoad();
    var bad=0;
    for(var i=0;i<XAL.list.length;i++){var k=XAL.list[i].k;if(k==='err'||k==='cerr'||k==='promise'||k==='iframe')bad+=XAL.list[i].n||1}
    el.innerHTML='目前收了 <b>'+XAL.list.length+'</b> 條，清單裡腳本報錯 <b>'+bad+'</b> 次。'
      +'累計 AI 呼叫 '+st.api+' 次成功、'+st.apiErr+' 次失敗；辦事完成 '+st.xa+' 單、卡住 '+st.xaFail+' 單。';
  }catch(e){}
}
var XA_LOG_KINDS={err:'腳本報錯',cerr:'console.error',promise:'Promise',iframe:'組件內',res:'資源載入',api:'接口',store:'存檔',xa:'辦事',warn:'提醒',boot:'開機',info:'記錄',native:'Android',screen:'屏幕共享'};
function xaLogKind(k){return XA_LOG_KINDS[k]||k}
function xaLogGroup(k){
  if(k==='err'||k==='cerr'||k==='promise'||k==='iframe'||k==='native'||k==='screen')return 'err';
  if(k==='api'||k==='res')return 'net';
  if(k==='xa')return 'xa';
  return 'other';
}
var XA_LOG_FILTERS=[['problems','報錯'],['native','Android'],['net','網路'],['xa','辦事'],['all','全部']];
function xaLogMatch(e){
  var f=XAL.f||'all';
  if(f==='all')return 1;
  if(f==='problems')return xaLogGroup(e.k)!=='other'||e.k==='store';
  if(f==='native')return e.k==='native';
  if(f==='net')return e.k==='api'||e.k==='res';
  if(f==='xa')return e.k==='xa';
  return !(e.k==='err'||e.k==='cerr'||e.k==='promise'||e.k==='iframe'||e.k==='api'||e.k==='res'||e.k==='xa');
}
function xaLogTime(t){
  try{
    var d=new Date(t),p=function(n){return (n<10?'0':'')+n};
    return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes())+':'+p(d.getSeconds());
  }catch(e){return '--:--'}
}
function xaLogRows(){
  var out=[];
  try{
    out=xaLogLoad().concat(XAL.native).filter(xaLogMatch)
      .sort(function(a,b){return (b.l||b.t)-(a.l||a.t)})
      .slice(0,XA_LOG_SHOWN);
  }catch(e){}
  return out;
}
function xaLogBody(){
  var items=XAL.view=xaLogRows(),h='';
  XAL.shown=items.length;
  if(!items.length){
    return '<div class="xal-empty">這一類目前沒有報錯記錄。</div>';
  }
  for(var i=0;i<items.length;i++){
    var e=items[i];
    if(!e)continue;
    var g=xaLogGroup(e.k);
    var det=String(e.d||'');
    var open=XAL.fold.has(e);
    h+='<div class="xal-row xal-'+g+(e.n>1?' xal-multi':'')+'" id="xalr'+i+'">'
      +'<div class="xal-hd">'
      +'<span class="xal-badge xal-b-'+g+'">'+esc(xaLogKind(e.k))+'</span>'
      +'<span class="xal-time">'+xaLogTime(e.t)+'</span>'
      +(e.n>1?('<span class="xal-n">×'+(e.n>99?'99+':e.n)+(e.l?(' 最近 '+xaLogTime(e.l)):'')+'</span>'):'')
      +'</div>'
      +'<div class="xal-msg" onclick="xaLogFold('+i+')">'+esc(e.m)+(det?'<span class="xal-more">'+(open?'收起':'展開')+'</span>':'')+'</div>'
      +(det?('<div class="xal-det'+(open?' on':'')+'" id="xald'+i+'">'+esc(det)+'</div>'):'')
      +'</div>';
  }
  return h;
}
function xaLogFold(i){
  try{
    var item=XAL.view[i];if(!item)return;
    var open=!XAL.fold.has(item);
    if(open)XAL.fold.add(item);else XAL.fold.delete(item);
    var d=document.getElementById('xald'+i),r=document.getElementById('xalr'+i);
    if(d)d.classList.toggle('on',open);
    if(r){var mo=r.querySelector('.xal-more');if(mo)mo.textContent=open?'收起':'展開'}
  }catch(e){}
}
function xaLogSetFilter(f){XAL.f=f;xaLogRerender()}
function xaLogRerender(){
  try{
    if(!xaLogPageOpen())return;
    var b=document.getElementById('xalBody');if(b)b.innerHTML=xaLogBody();
    var c=document.getElementById('xalChips');
    if(c)c.innerHTML=XA_LOG_FILTERS.map(function(x){return '<button class="xal-chip'+(XAL.f===x[0]?' on':'')+'" onclick="xaLogSetFilter(\''+x[0]+'\')">'+x[1]+'</button>'}).join('');
    var s=document.getElementById('xalSum');
    if(s){var st=xaLogStatLoad();s.innerHTML='共 '+xaLogLoad().length+' 條（這頁顯示 '+XAL.shown+' 條）· 腳本報錯累計 '+st.err+' 次 · AI 呼叫 '+st.api+' 成／'+st.apiErr+' 敗 · 辦事 '+st.xa+' 成／'+st.xaFail+' 卡'}
  }catch(e){}
}
function xaLogPageOpen(){
  return !!document.getElementById('xaErrorPage')?.classList?.contains('on');
}
function xaLogQueueRefresh(){
  if(XAL.refreshQueued||!xaLogPageOpen())return;
  XAL.refreshQueued=true;
  requestAnimationFrame(function(){XAL.refreshQueued=false;xaLogRerender()});
}
async function xaLogRefresh(){
  xaLogRerender();
  if(!xaLogPageOpen()||typeof window.xaPerceptionRpc!=='function'||XAL.nativePending)return;
  XAL.nativePending=true;
  try{
    var result=await window.xaPerceptionRpc('runtime_exit_history',{});
    if(!result?.ok||!Array.isArray(result.records))return;
    XAL.native=result.records.slice(0,12).filter(function(e){return Number.isFinite(e?.t)&&typeof e.m==='string'})
      .map(function(e){return {k:'native',t:e.t,m:e.m.slice(0,100),d:''}});
    xaLogRerender();
  }catch(_){}
  finally{XAL.nativePending=false;}
}
function xaLogOpen(){
  XAL.f='problems';XAL.fold.clear();XAL.armClear=0;
  go('xaErrorPage');return xaLogRefresh();
}
function xaLogText(){
  var L=[],push=function(s){L.push(s)};
  try{
    var st=xaLogStatLoad();
    push('小愛機 運行報告（'+xaVerNow()+'）');
    push('產生時間：'+new Date().toLocaleString());
    push('開機次數：累計 '+st.boots+' 次 · 本份記錄 '+xaLogLoad().length+' 條');
    push('AI 呼叫：成功 '+st.api+' 次／失敗 '+st.apiErr+' 次');
    push('辦事：完成 '+st.xa+' 單／卡住 '+st.xaFail+' 單');
    push('腳本報錯：累計 '+st.err+' 次');
    push('裝置：'+String(navigator.userAgent||'').slice(0,160));
    push('視窗：'+window.innerWidth+'×'+window.innerHeight+' · dpr '+(window.devicePixelRatio||1)+' · 語言 '+(navigator.language||''));
    try{
      var kb=0,n=0;
      for(var i=0;i<localStorage.length;i++){var kk=localStorage.key(i);var vv=localStorage.getItem(kk)||'';kb+=kk.length+vv.length;n++}
      push('本機存檔：'+n+' 個鍵 · 約 '+Math.round(kb/1024)+' KB（上限大約 5 MB）');
    }catch(e){push('本機存檔：讀不到')}
    push('超大資料改放 IndexedDB：'+(st.ovf||0)+' 次'+((st.ovf||0)?'':'（本機存檔還放得下）'));
    push('');
    push('—— 記錄（新的在前）——');
    for(var j=XAL.list.length-1;j>=0;j--){
      var e=XAL.list[j];
      push('['+new Date(e.t).toLocaleString()+'] '+(e.k==='boot'?'【開機】':'【'+xaLogKind(e.k)+'】')+e.m+(e.n>1?('（同一種 '+e.n+' 次'+(e.l?('，最近 '+new Date(e.l).toLocaleTimeString()):'')+'）'):''));
      if(e.d)e.d.split('\n').forEach(function(x){push('    '+x)});
    }
  }catch(err){push('（組報告時出錯：'+window.xaLogError(err)+'）')}
  return L.join('\n');
}
async function xaFullLogText(){
  var text=xaLogText();
  if(typeof window.xaPhoneDiagnostics!=='function')return text+'\n\n原生無障礙：未取得橋接回覆';
  var native=await window.xaPhoneDiagnostics();
  return text+'\n\n'+(native.ok?native.report:'原生無障礙：未取得橋接回覆');
}
async function xaLogCopy(){
  try{
    var t=await xaFullLogText();
    var done=function(){toast('報告已複製 ('+t.length+' 字)')};
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(done,function(){xaLogCopyFall(t,done)})}
    else xaLogCopyFall(t,done);
  }catch(e){try{toast('複製不成，改用匯出')}catch(_){}}
}
function xaLogCopyFall(t,done){
  try{
    var ta=document.createElement('textarea');ta.value=t;ta.style.cssText='position:fixed;left:-9999px;top:0';
    document.body.appendChild(ta);ta.select();
    var copied=document.execCommand('copy');document.body.removeChild(ta);
    if(copied)done();else toast('複製不成，改用匯出');
  }catch(e){try{toast('複製不成，改用匯出')}catch(_){}}
}
async function xaLogExport(){
  try{
    var t=await xaFullLogText();
    var d=new Date(),p=function(n){return (n<10?'0':'')+n};
    var nm='xaiji_log_'+d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+'-'+p(d.getHours())+p(d.getMinutes())+'.txt';
    if(typeof window.xaSaveDiagnosticReport==='function'){
      await window.xaSaveDiagnosticReport(nm,t);return;
    }
    var bl=new Blob([t],{type:'text/plain;charset=utf-8'});
    var a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download=nm;
    document.body.appendChild(a);a.click();
    setTimeout(function(){try{URL.revokeObjectURL(a.href);document.body.removeChild(a)}catch(e){}},800);
    toast('已匯出 '+nm);
  }catch(e){try{toast('匯出不成：'+((e&&e.message)||''))}catch(_){}}
}
function xaLogClear(){
  try{
    var b=document.getElementById('xalClr');
    if(!XAL.armClear){XAL.armClear=1;if(b)b.textContent='再按一次確定清空';toast('再按一次才會真的清空');return}
    XAL.armClear=0;
    XAL.list=[];XAL.last={};XAL.fold={};
    XAL.fold.clear();
    try{DB.set('xaLog',[])}catch(e){}
    xaLog('info','日誌已被機主清空','');
    xaLogFlush();xaLogRerender();xaLogStat();
  }catch(e){}
}
/* ---- 體檢裡面那一欄 ---- */
function v1217PeekRows(){
  try{
    var L=xaLogLoad(),st=xaLogStatLoad();
    var bad=0,i;
    for(i=0;i<L.length;i++){var k=L[i].k;if(k==='err'||k==='cerr'||k==='promise'||k==='iframe')bad+=L[i].n||1}
    var lastErr=null;
    for(i=L.length-1;i>=0;i--){var kk=L[i].k;if(kk==='err'||kk==='cerr'||kk==='promise'||kk==='iframe'){lastErr=L[i];break}}
    var out='<div class="pc-row'+(bad?' warn':'')+'"><div class="pc-t">運行日誌</div><div class="pc-s">'
      +esc('共 '+L.length+' 條 · 腳本報錯 '+bad+' 次 · 接口失敗 '+st.apiErr+' 次 · 辦事卡住 '+st.xaFail+' 單')
      +(lastErr?esc(' · 最近一次：'+xaCut(lastErr.m,44)):'')
      +'</div>'
      +'<span class="pc-a" onclick="closeModal();xaLogOpen()">打開</span>'
      +'</div>';
    if(lastErr){
      var ago=Math.max(0,Math.round((Date.now()-lastErr.t)/60000));
      out+='<div class="pc-row'+(ago>60?'':' warn')+'"><div class="pc-t">最近報錯</div><div class="pc-s">'
        +esc(xaLogKind(lastErr.k)+' · '+(ago<1?'剛剛':(ago<60?(ago+' 分鐘前'):Math.round(ago/60)+' 小時前'))+' · '+lastErr.m+(lastErr.d?('｜'+xaCut(String(lastErr.d).replace(/\n/g,' '),60)):''))
        +'</div></div>';
    }
    return out;
  }catch(e){return ''}
}
/* ---- 樣式自己插一個，不動原本的 ---- */
function xaLogCss(){
  try{
    if(document.getElementById('xaLogCss'))return;
    var s=document.createElement('style');s.id='xaLogCss';
    s.textContent=[
      '#xaErrorPage .hd button{border:0;background:transparent;min-width:44px;height:44px;font:inherit;font-size:14px;white-space:nowrap}',
      '#xaErrorPage .body{padding:0 14px 16px}',
      '.xal-chips{display:flex;flex-wrap:wrap;gap:6px;position:sticky;top:-18px;padding:16px 0 6px;margin-top:-10px;background:var(--paper);z-index:2}',
      '.xal-chip{border:1px solid var(--line);background:none;border-radius:999px;padding:5px 12px;font-size:11.5px;color:var(--ink-soft);font-family:inherit}',
      '.xal-chip.on{background:#2a251f;color:#f6f1e8;border-color:#2a251f}',
      '.xal-sum{font-size:11px;color:var(--ink-soft);line-height:1.6;margin:8px 0 4px}',
      '.xal-list{display:flex;flex-direction:column}',
      '.xal-options{margin:16px 0;font-size:12px;color:var(--ink-soft)}',
      '.xal-row{border-bottom:1px solid var(--line);padding:8px 0}',
      '.xal-hd{display:flex;align-items:center;gap:6px;margin-bottom:3px}',
      '.xal-badge{font-size:10px;padding:1.5px 7px;border-radius:999px;color:#fff;background:#8a8a8a;flex:none}',
      '.xal-b-err{background:#b8605b}.xal-b-net{background:#5b8db8}.xal-b-xa{background:#c98a3d}.xal-b-other{background:#8a8a8a}',
      '.xal-time{font-size:10.5px;color:var(--ink-soft);font-variant-numeric:tabular-nums}',
      '.xal-n{font-size:10.5px;color:#b8605b;font-weight:700}',
      '.xal-msg{font-size:12px;line-height:1.55;word-break:break-word}',
      '.xal-more{margin-left:6px;font-size:10.5px;color:#07c160;font-weight:700}',
      '.xal-det{display:none;margin-top:5px;background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:8px 9px;font-size:10.5px;line-height:1.6;color:var(--ink-soft);white-space:pre-wrap;word-break:break-all;max-height:180px;overflow:auto}',
      '.xal-det.on{display:block}',
      '.xal-multi .xal-msg{color:#b8605b}',
      '.xal-empty{font-size:11.5px;color:var(--ink-soft);line-height:1.7;padding:14px 2px}'
    ].join('');
    document.head.appendChild(s);
  }catch(e){}
}
// Keep the original storage methods private to this installation.
if (typeof IDBX !== 'undefined') {
  const overflow = IDBX.overflow;
  IDBX.overflow = function (key) {
    xaLogStatLoad().ovf++;
    let result;
    try {
      result = overflow.apply(this, arguments);
    } catch (error) {
      xaLog('store', '超大資料改放 IndexedDB 直接炸（'+String(key)+'）：'+window.xaLogError(error), '');
      throw error;
    }
    result.catch(error => {
      xaLog('store', '超大資料改放 IndexedDB 沒成功（'+String(key)+'）：'+window.xaLogError(error), '');
    });
    return result;
  };
}
const set = DB.set;
DB.set = function (key) {
  const saved = set.apply(this, arguments);
  if (!saved && key !== 'xaLog' && key !== 'xaLogStat') {
    const now = Date.now();
    if (!XAL.storeAt || now - XAL.storeAt > 15000) {
      XAL.storeAt = now;
      xaLog('store', '有一個東西存不進去（'+String(key)+'），重新整理就會不見', '');
    }
  }
  return saved;
};

Object.assign(window, {
  xaLog, xaLogApiOK, xaLogApiErr, xaLogXa, xaLogStat, xaLogOpen,
  xaFullLogText, xaLogCopy, xaLogExport, xaLogClear, xaLogFold, xaLogRefresh,
  xaLogSetFilter, v1217PeekRows
});
xaLogCss();
xaLogBoot();
})();

// ===== Component delivery and moment publishing reliability =====
(function installComponentMomentFix(){
  'use strict';
  if(typeof cxGate!=='function'||typeof DB==='undefined'||typeof IDBX==='undefined')return;
  CX_RE=/[\[［【]\s*(?:組件|组件|小組件|小组件)\s*[:：]\s*(letter|iphone|qq)\s*[\]］】]([\s\S]*?)[\[［【]\s*\/\s*(?:組件|组件|小組件|小组件)\s*[\]］】]/gi;
  cxGate=function(c,parts){
    if(!Array.isArray(parts))return parts;
    var allowed=cxKinds(c),kept=false;
    return parts.filter(function(p){
      if(!p||p.type!=='card')return true;
      var k=String(p.kind||'').toLowerCase();
      if(kept||allowed.indexOf(k)<0)return false;
      p.kind=k;kept=true;return true;
    });
  };
  var oldPrompt=cxPrompt;
  cxPrompt=function(c){
    var p=oldPrompt(c);
    if(!p)return p;
    var at=p.indexOf('\n\n【發不發·硬性·先讀這條】');
    if(at>=0)p=p.slice(0,at);
    return p+'\n\n【主動分享】已允許的組件由你自主決定是否發送，不必等對方開口。想分享日常、寫信、展示QQ造型或回應請求時，均可自然附一個組件；不要為了湊數發送，不要無意義重複。一次最多一個。正文自然說話，不要重複 JSON。iPhone 是你自己的手機，其他角色的動態由系統補充。';
  };
  var queues=Object.create(null),publishing=false,pmToken=0,pmReading=false,gzToken=0,gzReading=false;
  // Store even small images outside the WebView's ~5 MB localStorage quota.
  // Keep the existing @@idb@@ format so existing startup hydration can read them.
  var mediaDb;
  function openMediaDb(){
    if(!mediaDb){
      mediaDb=new Promise(function(resolve,reject){
        var r=indexedDB.open('xa_overflow_v1',1);
        r.onupgradeneeded=function(){if(!r.result.objectStoreNames.contains('b'))r.result.createObjectStore('b');};
        r.onsuccess=function(){resolve(r.result);};r.onerror=function(){reject(r.error||Error('media database open failed'));};
        r.onblocked=function(){reject(Error('media database blocked'));};
      });
      mediaDb.catch(function(){mediaDb=null;});
    }
    return mediaDb;
  }
  async function compactMedia(snapshot){
    var items=[],refs=new Map();
    IDBX.walk(snapshot,function(p,k,v){if(/^data:image\//i.test(v))items.push({p:p,k:k,v:v});});
    if(!items.length)return snapshot;
    for(var item of items){
      if(!refs.has(item.v)){
        var digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(item.v));
        refs.set(item.v,'media_'+Array.from(new Uint8Array(digest),function(n){return n.toString(16).padStart(2,'0');}).join(''));
      }
      item.p[item.k]=(IDBX.REF||'@@idb@@')+refs.get(item.v);
    }
    var db=await openMediaDb();
    await new Promise(function(resolve,reject){
      var tx=db.transaction('b','readwrite'),store=tx.objectStore('b');
      tx.oncomplete=resolve;tx.onerror=tx.onabort=function(){reject(tx.error||Error('media save failed'));};
      refs.forEach(function(key,value){store.put(value,key);});
    });
    return snapshot;
  }
  function persist(value,key){
    key=key||'moments';
    var snapshot=JSON.parse(JSON.stringify(value));
    window.__IDBM[key]=value;
    var job=(queues[key]||Promise.resolve()).catch(function(){}).then(async function(){
      var big=false;IDBX.walk(snapshot,function(p,k,v){if(IDBX.big(v))big=true;});
      var media=false;IDBX.walk(snapshot,function(p,k,v){if(/^data:image\//i.test(v))media=true;});
      if(media&&typeof indexedDB!=='undefined'&&typeof crypto!=='undefined'&&crypto.subtle&&typeof TextEncoder!=='undefined'){
        var packed=await compactMedia(JSON.parse(JSON.stringify(snapshot)));
        // If even reference metadata hits the quota, move existing inline
        // media from known stores without deleting or overwriting newer data.
        try{localStorage.setItem(key,JSON.stringify(packed));}
        catch(error){
          if(!error||!(error.name==='QuotaExceededError'||error.code===22||error.code===1014))throw error;
          for(var other of ['moments','stickers','xappData','chars','favorites','userProfile']){
            if(other===key)continue;
            try{
              var raw=localStorage.getItem(other);
              if(!raw||raw.indexOf('data:image/')<0)continue;
              var small=JSON.stringify(await compactMedia(JSON.parse(raw)));
              if(small.length<raw.length&&localStorage.getItem(other)===raw)localStorage.setItem(other,small);
            }catch(e){console.warn('[media] could not compact '+other,e);}
          }
          localStorage.setItem(key,JSON.stringify(packed));
        }
      }else if(big){
        try{await IDBX.overflow(key,snapshot);}
        catch(error){try{localStorage.setItem(key,JSON.stringify(snapshot));}catch(_){throw error;}}
      }else localStorage.setItem(key,JSON.stringify(snapshot));
      // The overflow helper caches its snapshot; keep the live object, never a stale copy.
      window.__IDBM[key]=key==='moments'?moments:key==='stickers'?stickers:(XD||value);
    });
    queues[key]=job;return job;
  }
  var originalSet=DB.set;
  DB.set=function(key,value){
    if(key!=='moments'&&key!=='xappData'&&key!=='stickers')return originalSet.apply(this,arguments);
    try{persist(value,key).catch(function(e){console.warn('[social] '+key+' save failed',e);});return true;}
    catch(e){console.warn('[social] '+key+' save failed',e);return false;}
  };
  function readImage(file,keepSticker){
    return new Promise(function(resolve,reject){
      var reader=new FileReader(),timer=setTimeout(function(){reject(new Error('圖片讀取逾時'));},20000);
      var accept=resolve,fail=reject;
      resolve=function(data){clearTimeout(timer);accept(data);};
      reject=function(error){clearTimeout(timer);fail(error);};
      reader.onerror=reader.onabort=function(){reject(new Error('圖片讀取失敗'));};
      reader.onload=function(){
        var im=new Image();
        im.onerror=function(){reject(new Error('圖片格式無法讀取'));};
        im.onload=function(){try{
          // Preserve normal transparent/animated sticker files without flattening.
          if(keepSticker&&/^data:image\/(?:png|gif|webp|jpeg);base64,/i.test(reader.result)&&reader.result.length<=2800000){resolve(reader.result);return;}
          var scale=Math.min(1,(keepSticker?720:960)/Math.max(im.width,im.height));
          if(!Number.isFinite(scale)||!im.width||!im.height)throw new Error('圖片尺寸無效');
          var cv=document.createElement('canvas');
          cv.width=Math.max(1,Math.round(im.width*scale));cv.height=Math.max(1,Math.round(im.height*scale));
          var ctx=cv.getContext('2d');
          if(!keepSticker){ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);}
          ctx.drawImage(im,0,0,cv.width,cv.height);
          var data=keepSticker?cv.toDataURL('image/webp',0.85):cv.toDataURL('image/jpeg',0.8);
          if(!/^data:image\//.test(data))throw new Error('圖片壓縮失敗');
          resolve(data);
        }catch(e){reject(e);}};
        im.src=reader.result;
      };
      try{reader.readAsDataURL(file);}catch(e){reject(e);}
    });
  }
  // Import each selected image independently, await durable storage before success.
  var stickerImporting=false;
  if(typeof importStk==='function'&&typeof stickers!=='undefined'){
    importStk=async function(inp){
      if(stickerImporting)return toast('表情包正在導入，請稍後');
      var files=Array.from((inp&&inp.files)||[]);if(inp)inp.value='';
      if(!files.length)return;
      stickerImporting=true;
      var added=[],failed=0;
      try{
        for(var f of files){
          try{
            var data=await readImage(f,true);
            var base=String(f.name||'表情').replace(/\.[^.]+$/,'')||'表情',name=base,n=2;
            while(stickers.some(function(x){return x.name===name;}))name=base+' '+n++;
            var entry={name:name,url:data,isGlobal:true,emo:typeof guessEmoFromName==='function'?guessEmoFromName(base):''};
            stickers.push(entry);added.push(entry);
          }catch(e){failed++;console.warn('[stickers] image read failed',e);}
        }
        if(!added.length)return toast('表情包導入失敗：沒有可讀取的圖片');
        try{await persist(stickers,'stickers');}
        catch(e){
          added.forEach(function(entry){var i=stickers.indexOf(entry);if(i>=0)stickers.splice(i,1);});
          console.warn('[stickers] save failed',e);return toast('表情包未保存：儲存失敗，請重試');
        }
        if(document.getElementById('stkMng')&&typeof mngStk==='function')mngStk();
        toast('已導入 '+added.length+' 張表情'+(failed?'，'+failed+' 張讀取失敗':''));
      }finally{stickerImporting=false;}
    };
  }
  async function commitPost(post){
    if(publishing)return false;publishing=true;
    moments.unshift(post);
    try{await persist(moments);return true;}
    catch(e){
      var i=moments.indexOf(post);if(i>=0)moments.splice(i,1);
      persist(moments).catch(function(){});
      console.warn('[moments] publish failed',e);
      toast('動態未保存：圖片存檔或儲存空間不足，草稿已保留，請重試');return false;
    }finally{publishing=false;}
  }
  var oldOpenSingle=openNewMomentModal;
  openNewMomentModal=function(){
    if(publishing)return;
    pmToken++;pmReading=false;tmpMomentImg=null;return oldOpenSingle.apply(this,arguments);
  };
  loadMomentImg=async function(inp){
    if(publishing)return;
    var f=inp.files&&inp.files[0];if(!f)return;
    var token=++pmToken;pmReading=true;inp.value='';
    try{
      var data=await readImage(f);
      if(token!==pmToken)return;
      var prev=document.getElementById('pmImgPrev');if(!prev)return;
      tmpMomentImg=data;prev.innerHTML='<img src="'+data+'" style="max-height:80px;border-radius:8px">';
    }catch(e){if(token===pmToken)toast('圖片讀取失敗，請重選');}
    finally{if(token===pmToken)pmReading=false;}
  };
  submitNewMoment=async function(){
    if(pmReading)return toast('圖片正在讀取，請稍後再發表');
    if(publishing)return;
    var field=document.getElementById('pmText');if(!field)return;
    var content=field.value.trim();
    if(!content&&!tmpMomentImg)return toast('請輸入動態文字或選擇圖片');
    var now=Date.now(),token=pmToken;
    var post={id:'m_'+now,ts:now,authorName:userProfile.name||'用戶',authorAv:userProfile.avatar||'',time:clockOf(now),content:content,img:tmpMomentImg||'',likes:[],comments:[]};
    if(!await commitPost(post))return;
    if(token===pmToken){tmpMomentImg=null;closeModal();}
    renderMoments();toast('動態發布成功');
  };
  var oldOpenMulti=openMomentComposer,oldCloseMulti=closeMomentComposer;
  openMomentComposer=function(){
    if(publishing)return;
    gzToken++;gzReading=false;return oldOpenMulti.apply(this,arguments);
  };
  closeMomentComposer=function(){
    if(publishing)return;
    gzToken++;gzReading=false;return oldCloseMulti.apply(this,arguments);
  };
  momentComposerPick=async function(inp){
    if(gzReading||publishing)return toast('圖片正在處理，請稍後再選');
    var files=Array.from((inp&&inp.files)||[]).slice(0,Math.max(0,9-gzPending.length));
    if(inp)inp.value='';if(!files.length)return;
    var token=gzToken;gzReading=true;
    try{
      var results=await Promise.allSettled(files.map(function(f){return readImage(f,false);}));
      if(token!==gzToken)return;
      results.forEach(function(r){if(r.status==='fulfilled'&&gzPending.length<9)gzPending.push(r.value);});
      gzRenderPreviews();
      if(results.some(function(r){return r.status==='rejected';}))toast('部分圖片讀取失敗，請重選');
    }finally{if(token===gzToken)gzReading=false;}
  };
  momentComposerPublish=async function(){
    if(gzReading)return toast('圖片正在讀取，請稍後再發表');
    if(publishing)return;
    var field=document.getElementById('gzPostText'),content=((field&&field.value)||'').trim();
    if(!content&&!gzPending.length)return toast('請輸入動態文字或選擇圖片');
    var now=Date.now(),token=gzToken;
    var post={id:'m_'+now,ts:now,authorName:gzMeName(),authorAv:userProfile.avatar||'',time:clockOf(now),content:content,img:gzPending[0]||'',imgs:gzPending.slice(),likes:[],comments:[]};
    if(!await commitPost(post))return;
    if(token===gzToken)closeMomentComposer();
    renderMoments();toast('動態發布成功');
  };

  // The monolithic HTML declares xaCompose twice. The late task declaration
  // shadows the X UI declaration. Dispatch explicitly, retaining task behavior.
  var taskCompose=xaCompose, xPublishing=false,xReading=false,xToken=0;
  function openXComposer(editId,opts){
    if(xPublishing)return;
    var el=document.getElementById('xAppBody');if(!el||!XD)return;
    var previous=document.getElementById('xCmp');if(previous)previous.remove();
    xToken++;xReading=false;XCOMP=true;XEDIT=editId||null;XQUOTE=(opts&&opts.quote)||null;XCMPIMG='';
    var old=XEDIT?XD.posts.find(function(p){return p.id===XEDIT;}):null;
    if(old&&old.img)XCMPIMG=old.img;
    el.insertAdjacentHTML('beforeend','<div class="x-compose" id="xCmp">'
      +'<div class="ch"><div class="cl" onclick="xaCloseCompose()">取消</div><div class="ct">'+(old?'編輯貼文':'新貼文')+'</div><div class="cl" style="color:#1d9bf0;font-weight:700" onclick="xaSubmitPost()">'+(old?'儲存':'發佈')+'</div></div>'
      +'<textarea id="xCmpTxt" placeholder="有什麼新鮮事？" oninput="xaCnt()"></textarea>'
      +'<div id="xCmpImgBox" style="padding:0 16px"></div><div id="xCmpQuote" style="padding:0 16px"></div>'
      +'<div class="cf"><span onclick="xaPickPostImg()" style="color:#1d9bf0;font-size:18px;cursor:pointer">▣</span><span onclick="xaAiAskPost()" style="color:#71767b;font-size:12px">✨ 讓 AI 寫一條</span><span style="color:#71767b;font-size:12px">所有人可見 ⌄</span><span style="color:#71767b;font-size:12px" id="xCmpCnt">0/280</span></div></div>');
    var field=document.getElementById('xCmpTxt');
    if(field)field.value=old?String(old.text||''):'';
    paintXImage();if(XQUOTE)xaPaintQuote();
    var token=xToken;
    setTimeout(function(){if(token!==xToken||!field)return;field.focus();field.setSelectionRange(field.value.length,field.value.length);xaCnt();},60);
  }
  xaCompose=function(editId,opts){
    // Task caller passes a character object and a message brief.
    // X UI uses no arguments, a post id, or null plus a quote options object.
    if(editId&&typeof editId==='object')return taskCompose.apply(this,arguments);
    return openXComposer(editId,opts);
  };
  function paintXImage(){
    var box=document.getElementById('xCmpImgBox');if(!box)return;
    box.textContent='';
    if(!XCMPIMG)return;
    var wrap=document.createElement('div');wrap.className='pimg';
    var im=document.createElement('img');im.src=XCMPIMG;wrap.appendChild(im);
    var del=document.createElement('button');del.type='button';del.textContent='移除圖片';
    del.onclick=function(){if(!xPublishing&&!xReading){XCMPIMG='';paintXImage();}};
    wrap.appendChild(del);box.appendChild(wrap);
  }
  var oldCloseX=xaCloseCompose;
  xaCloseCompose=function(){if(xPublishing)return;xToken++;xReading=false;return oldCloseX.apply(this,arguments);};
  xaPickPostImg=function(){
    if(xReading||xPublishing)return;
    var host=document.getElementById('xCmp');if(!host)return;
    var inp=document.createElement('input');inp.type='file';inp.accept='image/*';inp.style.display='none';host.appendChild(inp);
    var token=xToken;
    inp.onchange=async function(){
      var f=inp.files&&inp.files[0];inp.remove();if(!f||token!==xToken)return;
      xReading=true;
      try{var data=await readImage(f);if(token!==xToken)return;XCMPIMG=data;paintXImage();}
      catch(e){if(token===xToken){console.warn('[X] image failed',e);toast('圖片讀取失敗，請重選');}}
      finally{if(token===xToken)xReading=false;}
    };
    inp.addEventListener('cancel',function(){inp.remove();},{once:true});inp.click();
  };
  xaSubmitPost=async function(){
    if(xPublishing)return;
    if(xReading)return toast('圖片正在讀取，請稍後再發佈');
    var field=document.getElementById('xCmpTxt');if(!field||!XD||!Array.isArray(XD.posts))return;
    var txt=field.value.trim();
    if(!txt&&!XCMPIMG&&!XQUOTE)return toast('請輸入文字或選擇圖片');
    if(txt.length>280)return toast('超過 280 字了');
    var post,old,quoted,quoteOld,isNew=false;
    xPublishing=true;
    try{
      if(XEDIT){
        post=XD.posts.find(function(p){return p.id===XEDIT;});
        if(!post)throw new Error('找不到原貼文');
        old=Object.assign({},post);post.text=txt;post.edited=true;post.img=XCMPIMG||'';
      }else{
        var now=Date.now();
        post={id:'u'+now+'_'+Math.random().toString(36).slice(2,8),uid:'me',ts:now,time:clockOf(now),text:txt,likes:0,reposts:0,replies:0,views:xaRnd(txt+'v',900)+60,liked:false,reposted:false,img:XCMPIMG||'',replyList:[]};
        if(XQUOTE){
          quoted=XD.posts.find(function(p){return p.id===XQUOTE;});
          if(quoted){quoteOld={reposts:quoted.reposts,reposted:quoted.reposted};post.quote=XQUOTE;quoted.reposts=(quoted.reposts||0)+1;quoted.reposted=quoted.reposted||false;}
        }
        XD.posts.unshift(post);isNew=true;
      }
      await persist(XD,'xappData');
    }catch(e){
      if(isNew){var i=XD.posts.indexOf(post);if(i>=0)XD.posts.splice(i,1);}
      else if(old&&post){Object.keys(post).forEach(function(k){if(!(k in old))delete post[k];});Object.assign(post,old);}
      if(quoted&&quoteOld)Object.assign(quoted,quoteOld);
      persist(XD,'xappData').catch(function(){});
      console.warn('[X] publish failed',e);toast('發佈失敗，草稿已保留，請重試');return;
    }finally{xPublishing=false;}
    __xuCache=null;XQUOTE=null;xaCloseCompose();XV='home';XTAB='for';xdRender();toast(isNew?'已發佈':'已更新');
  };
})();
