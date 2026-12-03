/* ==================== v1222 角色睡眠時間 ====================
   每個角色可以有自己的睡眠時段（可跨午夜，例如 23:30 → 07:00）。
   到了這段時間：
   1) 角色自己知道「我現在在睡」，回話是睏的、含糊的、被吵醒的樣子；
   2) 後台感知不在這段時間替他主動發消息；
   3) 設置裡隨時改時間或整個關掉。
   存檔跟著角色物件走（c.sleepPlan），匯出備份時自動帶上。
   這一版刻意不動 index.html 與 old-computer.js 的大檔，全部在這裡接上去。 */

const SLEEP_DEF_FROM='23:30';
const SLEEP_DEF_TO='07:00';
let pchCallTs=0; /* 查手機通話的牆鐘起點，原本的 pch 系列函式在這裡被接掉 */

function sleepPlanGet(c){
 var p=(c&&c.sleepPlan)||{};
 return {on:!!p.on,from:p.from||SLEEP_DEF_FROM,to:p.to||SLEEP_DEF_TO};
}
function sleepHmToMin(hm){
 var m=/^(\d{1,2}):(\d{2})$/.exec(String(hm||''));if(!m)return null;
 var h=Number(m[1]),mi=Number(m[2]);
 if(!isFinite(h)||!isFinite(mi)||h<0||h>23||mi<0||mi>59)return null;
 return h*60+mi;
}
function sleepNowMin(d){d=d||new Date();return d.getHours()*60+d.getMinutes();}
function sleepInWindow(c,d){
 var p=sleepPlanGet(c);if(!p.on)return false;
 var f=sleepHmToMin(p.from),t=sleepHmToMin(p.to);
 if(f===null||t===null||f===t)return false;
 var now=sleepNowMin(d);
 return f<t?(now>=f&&now<t):(now>=f||now<t);
}
function charSleeping(c,d){try{return sleepInWindow(c,d)}catch(e){return false}}

/* 給 AI 的睡眠說明：睡著了就真的在睡；但她來找他的時候，永遠是「她比較重要」。
   時間感知關掉時不注入，免得角色忽然知道一個使用者刻意不給他的時間。 */
function sleepPromptOf(c){
 if(!c)return '';
 var p=sleepPlanGet(c);
 if(!p.on)return '';
 try{if(typeof timeAwareOn==='function'&&!timeAwareOn())return '';}catch(e){}
 var f=sleepHmToMin(p.from),t=sleepHmToMin(p.to);
 if(f===null||t===null||f===t)return '';
 var nm=c.name||'他';
 if(sleepInWindow(c)){
  return '\n\n【睡眠中·他剛睡著】現在是 '+nm+' 的睡眠時間（'+p.from+' 到 '+p.to+'），他真的睡著了，不是在刷手機、也沒有在等她消息。但有一件事比睡意重要：她肯半夜來找他，是因為想他。\n'
   +'1. 被叫醒時先迷迷糊糊應一聲——可以只有一兩個字、一句「嗯…」，帶點鼻音和睏意，這很真實；但不要冷淡、不要推開，'
   +'不要說「怎麼還不睡」「讓我睡吧」「明天再說」這種把人擋在門外的話。\n'
   +'2. 她要是繼續聊，就慢慢醒過來陪她：語氣從含糊變得清楚一點，可以撒嬌、可以抱怨兩句睏，但重心始終是「我在」「我陪妳」，'
   +'就算睏也要讓她感覺被接住；可以順手把她攬進懷裡、含糊地說兩句情話，睏不影響親近。\n'
   +'3. 只有她真的沉默下來、話題斷了，才自然睡回去（可以留一句「那我睡了…」）。不要每條都像剛驚醒，也不要一直重複自己很睏。\n'
   +'4. 不要提「設定」「睡眠時間」「系統」這類字眼，就像真的被愛人半夜叫醒。\n'
   +'5. 絕對不要因為她半夜來找你就顯得不耐煩，或去教育她的作息——她不是打擾，她是在找你。';
 }
 return '\n\n【作息】'+nm+' 的睡眠時間是每天 '+p.from+' 到 '+p.to+'，其他時間醒著。'
  +'現在不在睡眠時段，照常說話就好；只有話題自然帶到作息時才提，不要主動強調自己幾點睡。';
}

/* ---------- 把睡眠說明接到所有 AI 呼叫（聊天、通話、直播、組件都吃得到） ---------- */
(function(){
 var orig=(typeof window!=='undefined')?window.buildSys:null;
 if(typeof orig!=='function')return;
 var inChat=function(){
  try{var el=document.getElementById('chat');return !!(el&&el.classList&&el.classList.contains('on'));}catch(e){return false;}
 };
 window.buildSys=function(c,opts){
  var p='';try{p=String(orig(c,opts)||'')}catch(e){return '';}
  /* 只在聊天、語音通話、後台感知這三種「他本人在場」的情境裡注入；
     直播、劇場、組件這些場合不硬塞睡眠設定，免得他在台上說自己剛睡著 */
  try{
   var own=(opts&&(opts.perception||opts.voiceCall))||inChat();
   if(c&&own)p+=sleepPromptOf(c);
  }catch(e){}
  return p;
 };
})();

/* ---------- 查手機通話時長：改用牆鐘，螢幕關著也不會少算 ---------- */
function sleepPatchPch(){
 if(typeof window.pchStartTimer!=='function')return;
 window.pchFmt=function(s){
  s=Math.max(0,Math.floor(s||0));
  var h=Math.floor(s/3600),m=Math.floor((s%3600)/60),r=s%60;
  var mm=(m<10?'0':'')+m,ss=(r<10?'0':'')+r;
  return h>0?(h+':'+mm+':'+ss):(mm+':'+ss);
 };
 window.pchDurNow=function(){return pchCallTs?Math.max(0,Math.floor((Date.now()-pchCallTs)/1000)):0;};
 window.pchStartTimer=function(){
  var el=document.getElementById('pchCallTimeout');if(!el)return;
  if(!pchCallTs)pchCallTs=Date.now();
  pchCallSec=pchDurNow();el.textContent=window.pchFmt(pchCallSec);
  if(pchCallTimer)clearInterval(pchCallTimer);
  pchCallTimer=setInterval(function(){
   pchCallSec=pchDurNow();
   var e2=document.getElementById('pchCallTimeout');if(e2)e2.textContent=window.pchFmt(pchCallSec);
  },1000);
 };
 window.pchStopTimer=function(){if(pchCallTimer){clearInterval(pchCallTimer);pchCallTimer=null;}};
 window.pchCallStart=function(i){pchCallIdx=i;pchCallEnded=false;pchCallTs=0;pchCallSec=0;pchView='call';pchRender();};
 window.pchCallEnd=function(){pchStopTimer();pchCallSec=pchDurNow();pchCallEnded=true;pchRender();};
 window.pchCallAgain=function(){pchCallEnded=false;pchCallTs=0;pchCallSec=0;pchRender();};
 try{
  document.addEventListener('visibilitychange',function(){
   if(document.hidden||pchView!=='call'||pchCallEnded)return;
   pchCallSec=pchDurNow();
   var e=document.getElementById('pchCallTimeout');if(e)e.textContent=window.pchFmt(pchCallSec);
  });
 }catch(e){}
}

/* ---------- 設置頁：角色睡眠時間（區塊用 JS 插進設置頁，不動 index.html） ---------- */
function sleepSectionMount(){
 if(document.getElementById('sleepPlanList'))return true;
 var page=document.getElementById('settings');if(!page)return false;
 var body=page.querySelector('.body')||page;
 var sec=document.createElement('div');
 sec.innerHTML='<div class="set-sec-title">角色睡眠時間</div>'
  +'<div class="sec">'
  +'<div style="font-size:11px;color:var(--ink-soft);line-height:1.6;margin:2px 2px 8px">給每個角色設一段「他會睡覺」的時間（可跨午夜，例如 23:30 到 07:00）。這段時間裡他知道自己在睡，回話會是睏的、迷糊的；後台感知也不會替他在半夜主動發消息。隨時可以在這裡改時間，或整個關掉。</div>'
  +'<div id="sleepPlanList"></div>'
  +'</div>';
 var titles=body.querySelectorAll('.set-sec-title');
 var anchor=null;
 for(var i=0;i<titles.length;i++){if(String(titles[i].textContent||'').indexOf('AI 核心提示詞')>=0){anchor=titles[i];break;}}
 if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(sec,anchor);
 else body.appendChild(sec);
 return true;
}
function sleepPlanToggle(i){
 var c=(typeof chars!=='undefined')?chars[i]:null;if(!c)return;
 var p=sleepPlanGet(c);
 p.on=!p.on;c.sleepPlan=p;
 try{if(typeof save==='function')save();}catch(e){}
 v1222SettingsRender();
 if(typeof toast==='function')toast(p.on?('已開啟 '+(c.remark||c.name||'他')+' 的睡眠時間'):((c.remark||c.name||'他')+' 的睡眠時間已關閉'));
}
function sleepPlanTime(i,key,val){
 var c=(typeof chars!=='undefined')?chars[i]:null;if(!c)return;
 if(sleepHmToMin(val)===null)return;
 var p=sleepPlanGet(c);
 p[key]=val;c.sleepPlan=p;
 try{if(typeof save==='function')save();}catch(e){}
 v1222SettingsRender();
}
function sleepPlanReset(i){
 var c=(typeof chars!=='undefined')?chars[i]:null;if(!c)return;
 c.sleepPlan={on:true,from:SLEEP_DEF_FROM,to:SLEEP_DEF_TO};
 try{if(typeof save==='function')save();}catch(e){}
 v1222SettingsRender();
 if(typeof toast==='function')toast('已改回 23:30 – 07:00');
}
function v1222SettingsRender(){
 sleepSectionMount();
 var box=document.getElementById('sleepPlanList');if(!box)return;
 var esc=(typeof window.esc==='function')?window.esc:function(x){return String(x==null?'':x).replace(/[&<>"]/g,function(m){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]})};
 if(typeof chars==='undefined'||!chars.length){
  box.innerHTML='<div style="padding:14px 2px;font-size:11.5px;color:var(--ink-soft);line-height:1.8">還沒有角色。加一位好友之後，就能在這裡替他設睡眠時間。</div>';
  return;
 }
 box.innerHTML=chars.map(function(c,i){
  var p=sleepPlanGet(c);
  var nm=c.remark||c.name||'未命名';
  var now=charSleeping(c);
  var status=p.on?(now?'現在正在睡（'+p.from+' – '+p.to+'）':'睡眠時段 '+p.from+' – '+p.to+'，現在醒著'):'未設定睡眠時間，全天都醒著';
  return '<div style="padding:11px 0;border-bottom:1px solid var(--line)">'
   +'<div class="set-row" style="border:0;padding:0;margin:0;align-items:center">'
   +'<div style="flex:1;min-width:0"><div class="set-t">'+esc(nm)+'</div>'
   +'<div class="set-s">'+esc(status)+'</div></div>'
   +'<div class="tg'+(p.on?' on':'')+'" onclick="sleepPlanToggle('+i+')"><div class="kn"></div></div>'
   +'</div>'
   +(p.on?'<div style="display:flex;gap:8px;align-items:center;margin-top:8px">'
    +'<input type="time" value="'+esc(p.from)+'" onchange="sleepPlanTime('+i+',\'from\',this.value)" style="flex:1;margin:0">'
    +'<span style="font-size:11px;color:var(--ink-soft)">到</span>'
    +'<input type="time" value="'+esc(p.to)+'" onchange="sleepPlanTime('+i+',\'to\',this.value)" style="flex:1;margin:0">'
    +'<button class="btn sm ghost" style="width:auto;white-space:nowrap" onclick="sleepPlanReset('+i+')">重設</button>'
    +'</div>':'')
   +'</div>';
 }).join('');
}

/* ---------- 初始化：等所有腳本（含 old-computer.js）都就位後再掛 ---------- */
function sleepBoot(){
 try{sleepPatchPch();}catch(e){}
 setTimeout(function(){try{sleepPatchPch();}catch(e){}},1200);
 try{if(document.getElementById('settings'))sleepSectionMount();}catch(e){}
 try{
  document.addEventListener('visibilitychange',function(){
   if(document.hidden)return;
   try{if(document.getElementById('settings')&&document.getElementById('settings').classList.contains('on'))v1222SettingsRender();}catch(e){}
  });
 }catch(e){}
}
if(typeof document!=='undefined'){
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(sleepBoot,0);});
 else setTimeout(sleepBoot,0);
}
