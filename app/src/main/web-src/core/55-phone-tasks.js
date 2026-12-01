/* ================= v1215：辦事 —— 一邊演角色，一邊替機主操作手機（多輪） ================= */
/* 這一條車道跟原本的聊天車道完全分開：聊天照舊走 buildSys（內置詞、世界書一個不少），
   辦事走一套很小的執行提示詞，只給動作表、目標與走過的步子，不搬那三萬多字的完整 system。
   有原生橋接（window.__xaAct）就自己走；沒有就降成半自動：叫起 APP、把字複製好，剩下機主手動。 */

var XA_STEP_DEFAULT=8, XA_STEP_HARD=20, XA_STEP_MIN=3;
var XA_ACTS=['open_app','focus_input','tap_text','tap_xy','type_text','send_key','screenshot','back','swipe','long_press'];
var XA_CTL=['done','fail','confirm','ask'];
var XA_LIVE={};
var XA_APPS={
  'QQ':'mqq://','q':'mqq://','騰訊QQ':'mqq://','微信':'weixin://','weixin':'weixin://','wechat':'weixin://',
  '企業微信':'wxwork://','微博':'sinaweibo://','抖音':'snssdk1128://','tiktok':'snssdk1128://',
  'B站':'bilibili://','bilibili':'bilibili://','小紅書':'xhsdiscover://','知乎':'zhihu://',
  '貼吧':'tieba://','淘寶':'taobao://','天貓':'tmall://','京東':'openapp.jdmobile://','拼多多':'pinduoduo://',
  '美團':'imeituan://','餓了麼':'eleme://','支付寶':'alipays://platformapi/startapp?appId=20000067','釘釘':'dingtalk://',
  '網易雲音樂':'orpheus://','QQ音樂':'qqmusic://','愛奇藝':'qiyi://','騰訊會議':'wemeet://',
  '相機':'camera://','設置':'settings://','系統設置':'settings://','電話':'tel:','簡訊':'sms:'
};

function xaCut(s,n){s=String(s==null?'':s).replace(/\s+/g,' ').trim();return s.length>n?(s.slice(0,n)+'…'):s}
function xaCopyObj(o){var r={};try{Object.keys(o||{}).forEach(function(k){r[k]=o[k]})}catch(e){}return r}
function xaTaskMasterOn(){try{return Number(DB.get('xaTask',0))===1}catch(e){return false}}
function xaTaskCapDefault(){try{var n=Number(DB.get('xaTaskCap',0))||0;return n>=XA_STEP_MIN&&n<=XA_STEP_HARD?n:XA_STEP_DEFAULT}catch(e){return XA_STEP_DEFAULT}}
function xaStepCap(c){var n=0;try{n=parseInt(c&&c.taskSteps,10)||0}catch(e){n=0}if(!n)n=xaTaskCapDefault();if(n<XA_STEP_MIN)n=XA_STEP_MIN;if(n>XA_STEP_HARD)n=XA_STEP_HARD;return n}
function xaTaskOn(c){return !!(c&&Number(c.taskMode)===1)&&xaTaskMasterOn()}
function xaBridge(){try{return (typeof window.__xaAct==='function')?window.__xaAct:null}catch(e){return null}}
function xaEnsure(c){if(!c)return[];if(!Array.isArray(c.tasks))c.tasks=[];return c.tasks}
function xaCharOf(t){try{for(var i=0;i<chars.length;i++){if(chars[i].id===t.cid)return chars[i]}}catch(e){}return null}
function xaTaskList(c){return xaEnsure(c).slice().reverse()}
function xaTaskById(c,tid){var a=xaEnsure(c);for(var i=0;i<a.length;i++){if(a[i].id===tid)return a[i]}return null}
function xaNow(){try{return new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}catch(e){return ''}}
function xaFinal(t){return t&&(t.state==='done'||t.state==='fail'||t.state==='stop')}

/* ---- 觸發判斷：像不像是要人動手，而不只是說話 ---- */
var XA_TRIG_B=/(滑動|滑动|上滑|下滑|長按|长按|打開|打开|開一下|關掉|关掉|點開|点开|點擊|点击|發一?條|发一?條|發個|发个|發送|发送|回他|回她|回覆|回复|打字|輸入|输入|搜一下|查一下|截圖|截图|設置|设置|下單|下单|轉帳|转账|轉賬|付款|打電話|打电话|加好友|刪除|删掉|刪掉|儲存|保存|朋友圈|點讚|点赞|關注|关注|切換|切换|下載|下载|上傳|上传)/;
function xaTaskGuess(txt){
  var t=String(txt||'').replace(/\s+/g,'');
  if(t.length<4||t.length>240)return '';
  return XA_TRIG_B.test(t)?'動作':'';
}
/* ---- 覆水難收的動作：一律先問機主 ---- */
var XA_RISK=/(發送|发|支付|付款|下單|下单|轉帳|转账|轉賬|刪除|删|提現|退訂|群發|對外)/;
function xaSensitive(a,args){
  if(a==='send_key')return true;
  if(a==='tap_text'&&XA_RISK.test(String((args&&args.text)||'')))return true;
  if(a==='type_text'&&/(付款|轉帳|转帐|轉賬|提現)/.test(JSON.stringify(args||{})))return true;
  return false;
}

/* ---- 執行用的精簡 system ---- */
function xaTaskSys(t,c){
  var cap=t.cap||xaStepCap(c), nm=c.name||'TA';
  var per=xaCut(c.setting||'',160);
  var p='你是「'+nm+'」，一邊陪機主聊天，一邊替機主在手機上辦事。回報用你平常的口氣，短句，像傳訊息，不要寫成報告。';
  if(per)p+='\n【你是什麼人】'+per+'（這一段只決定說話口氣，步驟本身要講清楚，不要演）';
  p+='\n\n【能用的動作｜一次只能回一個 JSON，前後不能有別的文字，不要加代碼圍欄】'
   +'\nopen_app {"app":"APP名"}　叫起某個 APP'
   +'\ntap_text {"text":"畫面上看到的字"}　點那個字'
   +'\ntap_xy {"x":0.5,"y":0.8}　按相對座標（0 到 1，螢幕左上為 0,0）'
   +'\ntype_text {"text":"直接要打的字"}　或　type_text {"compose":"要對對方說的意思"} — 第二種由本機拿你完整的人設改寫成一句話再打'
   +'\nsend_key {"key":"enter"}　按下發送／回車'
   +'\nscreenshot {}　看一眼現在螢幕，會回你螢幕上的文字'
   +'\nback {}　返回上一頁'
   +'\nswipe {"startX":0.5,"startY":0.8,"endX":0.5,"endY":0.2,"durationMs":400}　滑動（座標 0~1）'
   +'\nlong_press {"x":0.5,"y":0.5}　長按'
   +'\nAndroid 原生版只操作已確認的前台 App，screenshot 只讀取可見文字；發送、付款、提交、密碼等由機主親手完成。工具回執不代表業務已成功，未驗證不可報 done。'
   +'\nask {"q":"要問機主的話"}　問清楚再動，機主的下一句會回給你'
   +'\nconfirm {"what":"要做的事","detail":"具體內容"}　需要機主點頭才能做的事'
   +'\ndone {"result":"怎麼辦到的"}　辦完了'
   +'\nfail {"why":"卡在哪、要機主做什麼"}　做不到';
  p+='\n\n【規矩】'
   +'\n1. 一次一步，看到上一步的結果才決定下一步；畫面不確定了就 screenshot，不要憑空猜座標。'
   +'\n2. 這一單最多 '+cap+' 步，用到第 '+Math.max(XA_STEP_MIN,cap-1)+' 步還收不了尾，就 fail 或 ask 交還給機主。'
   +'\n3. 發送、付款、下單、轉帳、刪除、對外群發這些收不回的，一律先 confirm，機主點頭才能做；沒點頭就自己按下去是嚴重錯誤。'
   +'\n4. '+(xaBridge()?'這台接得上操作橋接，動作會真的執行，然後回你 ok／why／screen。':'這台還沒接上操作橋接，只能走半自動：你把 APP 叫起、把要打的字複製好，剩下那幾下由機主手動做，他會按「做完了／沒成功」回你結果——所以每一步都要寫清楚要機主做什麼。')
   +'\n5. 只輸出 JSON，不要寫你在想什麼。';
  return p;
}
function xaTaskAsk(t){
  var c=xaCharOf(t);
  var o=['【機主原話】'+xaCut(t.q,300),'【我要辦的事】'+xaCut(t.goal,200)];
  var st=t.steps;
  if(!st.length)o.push('【已走過的步子】（還沒有，這是第一步）');
  else{
    o.push('【已走過的步子】');
    st.forEach(function(s,i){
      var line=(i+1)+'. '+s.a+(s.args?(' '+JSON.stringify(s.args)):'')+' → '+(s.ok?'成':'不成')+(s.why?('：'+xaCut(s.why,90)):'');
      if(s.screen)line+='｜螢幕：'+xaCut(s.screen,i===st.length-1?1200:160);
      o.push(line);
    });
    var last=st[st.length-1];
    if(last&&!last.ok)o.push('【這一步卡住了】'+xaCut(last.why||'',160)+'　換個走法，或者 ask 問機主。');
  }
  o.push('【現在】'+(st.length?('第 '+(st.length+1)+' 步，上限 '+(t.cap||xaStepCap(c))+' 步'):'第一步')+'，回下一個 JSON。');
  return o.join('\n');
}
/* ---- 從回覆裡挖出那個 JSON ---- */
function xaParseStep(raw){
  var s=String(raw==null?'':raw).replace(/```/g,'').replace(/^\ufeff/,'');
  var i=s.indexOf('{');if(i<0)return null;
  var d=0,end=-1,inS=false,bs=false;
  for(var k=i;k<s.length;k++){
    var ch=s[k];
    if(inS){if(bs){bs=false;continue}if(ch==='\\'){bs=true;continue}if(ch==='"')inS=false;continue}
    if(ch==='"')inS=true;
    else if(ch==='{')d++;
    else if(ch==='}'){d--;if(d===0){end=k;break}}
  }
  if(end<0)return null;
  var o=null;try{o=JSON.parse(s.slice(i,end+1))}catch(e){return null}
  if(!o||typeof o!=='object')return null;
  var a=o.action||o.act||o.do||'';
  if(!a&&o.done!==undefined)a=o.done?'done':'fail';
  a=String(a||'').trim().toLowerCase().replace(/[-\s]/g,'_');
  var args=(o.args&&typeof o.args==='object'&&!Array.isArray(o.args))?xaCopyObj(o.args):{};
  var known={action:1,act:1,do:1,args:1,arg:1,say:1,think:1,done:1,reason:1};
  Object.keys(o).forEach(function(k){if(!known[k]&&args[k]===undefined)args[k]=o[k]});
  if(!a)return null;
  if(a==='open'||a==='openapp')a='open_app';
  if(a==='tap'||a==='click'||a==='click_text')a=(args.x!==undefined||args.xy)?'tap_xy':'tap_text';
  if(a==='type'||a==='input'||a==='write')a='type_text';
  if(['focus','tap_input','click_input','input_box','open_input'].indexOf(a)>=0)a='focus_input';
  if(a==='enter'||a==='send')a='send_key';
  if(a==='screen'||a==='shot'||a==='observe')a='screenshot';
  if(a==='question'||a==='ask_user')a='ask';
  return {action:a,args:args,say:String(o.say||o.reason||'')};
}
/* ---- 把「要對對方說的意思」寫成他會說的話：只有這一步才動用完整人設 ---- */
async function xaCompose(c,brief){
  var cfg=activeApi();
  if(!cfg)return String(brief||'');
  var sys='你現在是「'+(c.name||'TA')+'」，要用你說話的方式寫一小段要發給對方的訊息。';
  try{
    if(typeof buildSys==='function'&&c)sys=String(buildSys(c)||sys)+'\n\n【這一次只要一句話】上面你的人設、內置詞、世界書全算數，但輸出只要那條訊息本身：不加引號、不加前後綴、不解釋、不拆成多條。';
  }catch(e){}
  var r=await sendChatRaw(cfg,[{role:'system',content:sys},{role:'user',content:'把這個意思寫成你要發出去的那句話：\n'+String(brief||'').slice(0,600)}],{maxTokens:400});
  var s=String(r==null?'':r).replace(/\r/g,'').replace(/^[\s"'「『]+|[\s"'」』]+$/g,'').trim();
  if(!s)s=String(brief||'');
  return s.slice(0,800);
}
/* ---- 起一單 ---- */
function xaStart(c,q,goal){
  if(!c)return null;
  if(window.PhoneNative&&Object.keys(XA_LIVE).length){toast('已有一單正在辦，請先結束');return null;}
  var list=xaEnsure(c);
  if(list.length>30)list.splice(0,list.length-30);
  var t={id:'t'+Date.now().toString(36)+Math.floor(Math.random()*900+100),cid:c.id,q:String(q||''),goal:String(goal||q||''),
    steps:[],state:'run',note:'',cap:xaStepCap(c),at:Date.now(),done:''};
  list.push(t);
  if(!Array.isArray(c.msgs))c.msgs=[];
  c.msgs.push({role:'a',type:'task',content:{tid:t.id},time:xaNow()});
  XA_LIVE[t.id]=true;
  try{save()}catch(e){}
  try{renderMsgs()}catch(e){}
  xaRun(t);
  return t;
}
function xaAskStart(c,txt){
  modal('<h3>這是要我辦的事嗎</h3>'
   +'<div style="font-size:12px;line-height:1.7;color:var(--ink-soft);margin-bottom:10px">這句話看起來是要'+esc(c.name||'TA')+'動手操作手機，不是在聊天。<br>按「開始辦」他就一步一步去做；按「只是聊天」這句就不走辦事，照常回你。</div>'
   +'<div style="font-size:13px;line-height:1.65;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--bg);margin-bottom:12px">'+esc(txt)+'</div>'
   +'<div style="font-size:11px;color:var(--ink-soft);line-height:1.6;margin-bottom:12px">'+(xaBridge()?'這台已經接上操作橋接，他會真的點。':'這台還沒接上橋接，會走半自動：他叫起 APP、把字複製好，實際那幾下由你手動按。')+'</div>'
   +'<div class="row" style="gap:8px"><button class="btn full" onclick="xaConfirmStart(\''+jesc(c.id)+'\')">開始辦</button>'
   +'<button class="btn full ghost" onclick="xaSkipTask(\''+jesc(c.id)+'\')">只是聊天</button></div>');
}
function xaConfirmStart(cid){
  var c=v1215Char(cid);closeModal();
  if(!c)return;
  var q=c._taskQ||'';c._taskQ='';
  c.taskConfirmed=1;try{save()}catch(e){}
  xaStart(c,q,q);
}
function xaSkipTask(cid){
  var c=v1215Char(cid);closeModal();
  if(!c)return;
  c._taskQ='';c._taskSkip=Date.now();
  try{save()}catch(e){}
  toast('好，當成聊天');
}
function v1215Char(cid){
  try{if(typeof cur!=='undefined'&&cur&&cur.id===cid)return cur}catch(e){}
  try{for(var i=0;i<chars.length;i++){if(chars[i].id===cid)return chars[i]}}catch(e){}
  return null;
}
/* ---- 主迴圈 ---- */
function xaRun(t){
  if(!t||t.busy)return;
  t.busy=true;
  xaLoop(t).catch(function(e){
    t.busy=false;
    xaEnd(t,'fail','這一單自己崩了：'+xaCut((e&&e.message)||String(e),90));
  });
}
async function xaLoop(t){
  var c=xaCharOf(t);
  if(!c){t.busy=false;return}
  try{
    while(t.state==='run'){
      if(!xaTaskOn(c)){xaEnd(t,'stop','手機操作授權已關閉');break;}
      var cap=t.cap||xaStepCap(c);
      if(t.steps.length>=cap){xaEnd(t,'stop','走到第 '+cap+' 步上限，先停下來。');break}
      var cfg=activeApi();
      if(!cfg){xaEnd(t,'fail','沒有一個能用的接口，辦不了。');break}
      t.note='在想第 '+(t.steps.length+1)+' 步…';xaPaint(t);
      var raw=null;
      try{raw=await sendChat(cfg,[{role:'system',content:xaTaskSys(t,c)},{role:'user',content:xaTaskAsk(t)}],{maxTokens:700})}
      catch(e){xaEnd(t,'fail','這一步沒問到接口：'+xaCut(typeof friendly==='function'?friendly(e):String((e&&e.message)||e),80));break}
      var st=xaParseStep(raw);
      if(!st){
        t.steps.push({a:'?（他沒按格式回）',args:null,ok:false,why:xaCut(raw,120),screen:''});
        if(t.steps.length>=3){xaEnd(t,'fail','他連續回不出本機讀得懂的步驟，這一單先放著。');break}
        xaPaint(t);continue;
      }
      var r=await xaExec(t,c,st);
      if(r==='break')break;
      xaPaint(t);
    }
  }finally{
    t.busy=false;t.note='';
    try{if(chatVisible(c))renderMsgs()}catch(e){}
    try{save()}catch(e){}
  }
}
function xaStopped(t){return t.state==='stop'||t.state==='done'||t.state==='fail'}
async function xaExec(t,c,st){
  var a=st.action,args=st.args||{};
  if(xaStopped(t))return 'break';
  if(!xaTaskOn(c)){xaEnd(t,'stop','手機操作授權已關閉');return 'break';}
  if(a==='done'&&window.PhoneNative&&!t.steps.some(function(x){return x.ok&&XA_ACTS.indexOf(x.a)>=0;})){xaEnd(t,'fail','沒有真實操作回執，不能標記完成');return 'break';}
  if(a==='done'){t.steps.push({a:'done',args:null,ok:true,why:xaCut(args.result||st.say||'辦完了',160),screen:''});xaEnd(t,'done',args.result||st.say||'辦完了');return 'break'}
  if(a==='fail'){t.steps.push({a:'fail',args:null,ok:false,why:xaCut(args.why||st.say||'他說辦不了',160),screen:''});xaEnd(t,'fail',args.why||st.say||'辦不了');return 'break'}
  if(XA_CTL.indexOf(a)<0&&XA_ACTS.indexOf(a)<0){
    t.steps.push({a:a,args:args,ok:false,why:'這個動作本機不認得，換一個能用的。',screen:''});return 'go';
  }
  if(a==='ask'){
    var q=String(args.q||args.text||'').trim()||'要問機主一句什麼？';
    t.state='ask';t.pending=st;
    try{c.msgs.push({role:'a',type:'text',content:q,time:xaNow()});save()}catch(e){}
    try{if(chatVisible(c))renderMsgs()}catch(e){}
    xaPaint(t);
    var ans=await xaWaitUser(t,'ask');
    if(xaStopped(t))return 'break';
    t.state='run';
    t.steps.push({a:'ask',args:{q:xaCut(q,60)},ok:true,why:'',screen:xaCut((ans&&ans.ok!==undefined)?(ans.why||''):ans,220)});
    return 'go';
  }
  if(a==='confirm'||xaSensitive(a,args)){
    t.state='wait';t.pending=st;xaPaint(t);
    var ok0=await xaWaitUser(t,'confirm');
    if(xaStopped(t))return 'break';
    t.state='run';
    if(ok0!==true){t.steps.push({a:'confirm',args:{what:args.what||a},ok:false,why:'機主按了「不要」',screen:''});return 'go'}
    if(a==='confirm'){t.steps.push({a:'confirm',args:{what:args.what||''},ok:true,why:'機主點頭了，接著做',screen:''});return 'go'}
  }
  /* type_text 走 compose：先把意思寫成他會說的那句話 */
  if(a==='type_text'&&args.compose&&!args.text){
    t.note='在用他的人設把這句話寫出來…';xaPaint(t);
    var wr=null,wrErr='';
    try{wr=await xaCompose(c,args.compose)}catch(e){wr=null;wrErr=String((e&&e.message)||e)}
    if(xaStopped(t))return 'break';
    if(!wr){t.steps.push({a:a,args:args,ok:false,why:'改寫這句話失敗（'+xaCut(wrErr,60)+'），沒有替你亂打',screen:''});return 'go'}
    args={text:wr};st.args=args;
  }
  var br=xaBridge();
  if(br){
    t.note='執行 '+a+' …';xaPaint(t);
    var res=null;
    try{res=await br(a,args)}catch(e){res={ok:false,why:'橋接回報異常：'+xaCut((e&&e.message)||String(e),70),screen:''}}
    if(xaStopped(t))return 'break';
    var ok=(res&&res.ok===true),why=String((res&&res.why)||''),sc=String((res&&res.screen)||'').slice(0,1200);
    if(!why)why=ok?'做完了':'他沒講為什麼';
    t.steps.push({a:a,args:args,ok:ok,why:xaCut(why,160),screen:sc});
    return 'go';
  }
  /* 半自動：真的叫起 APP、真的把字複製好，剩下機主按 */
  t.state='semi';t.pending=st;
  xaSemiHelp(t,a,args);
  xaPaint(t);
  var rr=await xaWaitUser(t,'semi');
  if(xaStopped(t))return 'break';
  t.state='run';
  if(rr&&rr.ok){t.steps.push({a:a,args:args,ok:true,why:xaCut(rr.why||'機主說做完了',160),screen:xaCut(rr.screen||'',200)})}
  else{t.steps.push({a:a,args:args,ok:false,why:xaCut((rr&&rr.why)||'機主按了「沒成功」',160),screen:''})}
  return 'go';
}
function xaSemiHelp(t,a,args){
  try{
    if(a==='open_app'){
      var nm=String(args.app||args.name||'').trim();
      var url=XA_APPS[nm]||XA_APPS[nm.toLowerCase()]||'';
      t.openApp=nm;t.openUrl=url;
      if(url){
        try{
          var A=document.createElement('a');A.href=url;A.target='_blank';A.rel='noopener';A.style.display='none';
          document.body.appendChild(A);A.click();
          setTimeout(function(){try{A.parentNode&&A.parentNode.removeChild(A)}catch(e){}},1500);
        }catch(e){}
      }
    }
    if(a==='type_text'&&args.text){try{navigator.clipboard&&navigator.clipboard.writeText(String(args.text))}catch(e){}t.clip=String(args.text)}
  }catch(e){}
}
function xaWaitUser(t,kind){
  return new Promise(function(res){
    t._resolve=function(o){t._resolve=null;res(o)};
    t.waitKind=kind;
  });
}
/* 機主按卡片上的按鈕時進來 */
function xaUserTap(tid,btn){
  var c=(typeof cur!=='undefined')?cur:null;if(!c)return;
  var t=xaTaskById(c,tid);if(!t)return;
  var r=t._resolve;
  if(!r){toast('這一單已經斷了，重新發起就好');return}
  if(btn==='ok')r({ok:true,why:'機主按了做完了'});
  else if(btn==='no')r({ok:false,why:'機主按了沒成功'});
  else if(btn==='yes')r(true);
  else r(false);
}
function xaRetryOpen(tid){
  var c=(typeof cur!=='undefined')?cur:null;if(!c)return;
  var t=xaTaskById(c,tid);if(!t)return;
  xaSemiHelp(t,'open_app',{app:t.openApp});
  toast(t.openApp?('試著再叫一次「'+t.openApp+'」'):'這一單沒寫 APP 名');
}
function xaReCopy(tid){
  var c=(typeof cur!=='undefined')?cur:null;if(!c)return;
  var t=xaTaskById(c,tid);if(!t||!t.clip)return;
  try{
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t.clip);toast('又複製了一次')}
    else toast('這個瀏覽器不讓複製，長按卡片上那段字自己複製');
  }catch(e){toast('複製不了，長按卡片上那段字自己複製')}
}
function xaStop(tid){
  var c=(typeof cur!=='undefined')?cur:null;if(!c)return;
  var t=xaTaskById(c,tid);if(!t)return;
  xaEnd(t,'stop','機主中途叫停');
  if(t._resolve)t._resolve({ok:false,why:'機主叫停了這一單'});
  xaPaint(t);
}
function xaEnd(t,state,note){
  if(!t||xaFinal(t))return;
  t.state=state;t.done=String(note||'').slice(0,200);t.finishedAt=Date.now();t.pending=null;
  delete XA_LIVE[t.id];
  if(window.xaNativeCancel)window.xaNativeCancel();
  var c=xaCharOf(t);
  try{if(c)save()}catch(e){}
  try{xaPaint(t)}catch(e){}
  try{xaLogXa(state,t)}catch(_l){}
  if(state==='done')toast('辦事完成：'+xaCut(t.done,20));
  else if(state==='fail')toast('這件事卡住了，卡片裡寫了為什麼');
}
/* ---- 一行話塞回聊天歷史，讓角色知道自己剛剛幹了什麼 ---- */
function xaStepShort(s){
  var a=s.a||'';
  if(a==='open_app')return '開'+xaCut((s.args&&s.args.app)||'',10);
  if(a==='tap_text')return '點'+xaCut((s.args&&s.args.text)||'',10);
  if(a==='tap_xy')return '按座標';
  if(a==='type_text')return '打字';
  if(a==='send_key')return '發送';
  if(a==='screenshot')return '看螢幕';
  if(a==='back')return '返回';
  if(a==='ask')return '問你';
  if(a==='confirm')return '問過你';
  if(a==='done'||a==='fail')return '';
  return a;
}
function xaTaskLine(rec){
  var tid=(rec&&typeof rec==='object')?rec.tid:rec;
  var t=null,c=(typeof cur!=='undefined')?cur:null;
  try{t=xaTaskById(c,tid)}catch(e){}
  if(!t)return '[幫你辦過一件事，記錄已經不在了]';
  var path=t.steps.map(xaStepShort).filter(Boolean).join('→');
  if(t.state==='done')return '[幫你辦完一件事'+(path?('：'+path):'')+(t.done?('；結果：'+xaCut(t.done,60)):'')+']';
  if(t.state==='fail')return '[幫你試過一件事但沒成'+(path?('：'+path):'')+'；卡住：'+xaCut(t.done||'',60)+']';
  if(t.state==='stop')return '[幫你辦到一半被叫停'+(path?('：'+path):'')+']';
  return '[正在幫你辦一件事：'+xaCut(t.goal||t.q||'',40)+(path?('（'+path+'）'):'')+']';
}
/* ---- 卡片 ---- */
function xaStateChip(st){
  var m={run:['辦事中','r'],ask:['等你回一句','w'],wait:['等你點頭','w'],semi:['等你動手','w'],done:['辦完了','g'],fail:['沒辦成','b'],stop:['已叫停','n']};
  var x=m[st]||m.stop;
  return '<span class="xa-st xa-'+x[1]+'">'+x[0]+'</span>';
}
function xaArgsText(ar){
  var o=[];
  try{Object.keys(ar).forEach(function(k){if(o.length>=2)return;o.push(k+'='+(typeof ar[k]==='string'?xaCut(ar[k],26):JSON.stringify(ar[k]).slice(0,26)))})}catch(e){}
  return '{'+o.join(' ')+'}';
}
function xaSemiHint(a,ar){
  if(a==='open_app')return '把「'+((ar&&ar.app)||'?')+'」打開，然後按做完了。';
  if(a==='tap_text')return '在畫面上找到「'+((ar&&ar.text)||'')+'」點一下。';
  if(a==='tap_xy')return '按螢幕大約 x='+((ar&&ar.x)||'?')+'、y='+((ar&&ar.y)||'?')+' 的位置（左上為 0,0）。';
  if(a==='type_text')return '把下面那段字貼進去（已經幫你複製好了）。';
  if(a==='send_key')return '按發送鍵。';
  if(a==='screenshot')return '截一張圖，或者直接告訴他畫面上有什麼。';
  if(a==='back')return '按返回。';
  return '替他做這一步：'+a;
}
function xaTaskInner(t){
  var h='<div class="xa-hd">'+xaStateChip(t.state)+'<span class="xa-goal">'+esc(xaCut(t.goal||t.q||'辦事',80))+'</span></div>';
  if(t.steps.length){
    h+='<div class="xa-steps">';
    t.steps.forEach(function(s,i){
      h+='<div class="xa-step '+(s.ok?'ok':'bad')+'"><b>'+(i+1)+'</b>'
        +'<div class="xa-sd"><div class="xa-sa">'+esc(s.a)+(s.args?(' '+esc(xaArgsText(s.args))):'')+'</div>'
        +'<div class="xa-sw">'+esc((s.ok?'✓ ':'✗ ')+(s.why||''))+(s.screen?('｜螢幕：'+esc(xaCut(s.screen,110))):'')+'</div></div></div>';
    });
    h+='</div>';
  }
  if(t.state==='wait'&&t.pending){
    var pd=t.pending.args||{};
    h+='<div class="xa-ask"><div class="xa-at">要做的是：</div><div class="xa-ax">'+esc(xaCut(pd.what||pd.detail||t.pending.action||'',200))
     +(pd.detail&&pd.what?('　——　'+esc(xaCut(pd.detail,220))):'')+'</div>'
     +'<div style="font-size:11px;color:var(--ink-soft);margin:6px 0 8px">這一步收不回（發送、付款、刪除、對外通訊這類），他不會自己按。</div>'
     +'<div class="row" style="gap:8px"><button class="btn full sm" onclick="xaUserTap(\''+t.id+'\',\'yes\')">點頭，讓他做</button>'
     +'<button class="btn full ghost sm" onclick="xaUserTap(\''+t.id+'\',\'no\')">不要</button></div></div>';
  }
  if(t.state==='semi'&&t.pending){
    var ar=t.pending.args||{};
    h+='<div class="xa-ask"><div class="xa-at">這台還沒接上操作橋接，這一輪得你動手：</div>'
     +'<div class="xa-ax">'+esc(xaSemiHint(t.pending.action,ar))+'</div>';
    if(ar.text)h+='<div class="xa-clip">'+esc(xaCut(ar.text,180))+'</div>';
    if(t.openApp)h+='<div style="font-size:11px;color:var(--ink-soft);margin-top:6px">試著叫起：'+esc(t.openApp)+(t.openUrl?('（'+esc(t.openUrl)+'）'):'（這個 APP 本機不認識，自己開一下）')+'</div>';
    h+='<div class="row" style="gap:8px;margin-top:9px"><button class="btn full sm" onclick="xaUserTap(\''+t.id+'\',\'ok\')">做完了</button>'
     +'<button class="btn full ghost sm" onclick="xaUserTap(\''+t.id+'\',\'no\')">沒成功</button></div>'
     +'<div class="row" style="gap:8px;margin-top:8px">'
     +(t.clip?('<button class="btn full ghost sm" onclick="xaReCopy(\''+t.id+'\')">再複製一次那段字</button>'):'')
     +(t.openApp?('<button class="btn full ghost sm" onclick="xaRetryOpen(\''+t.id+'\')">再叫一次 APP</button>'):'')
     +'</div></div>';
  }
  if(t.state==='ask'){
    var aq=(t.pending&&t.pending.args&&(t.pending.args.q||t.pending.args.text))||'';
    h+='<div class="xa-ask"><div class="xa-at">他在等你這一句：</div><div class="xa-ax">'+esc(xaCut(aq,200))+'</div>'
     +'<div style="font-size:11px;color:var(--ink-soft)">在下面輸入框回他，這句話會同時當成這一單的補充。</div></div>';
  }
  if(t.state==='run'&&t.note)h+='<div class="xa-note">'+esc(t.note)+'</div>';
  if(xaFinal(t)&&t.done)h+='<div class="xa-fin '+(t.state==='done'?'g':'b')+'">'+esc(t.done)+'</div>';
  var running=(t.state==='run'||t.state==='semi'||t.state==='wait'||t.state==='ask');
  h+='<div class="xa-ft"><span>第 '+Math.min(t.steps.length,t.cap)+'／'+t.cap+' 步 · '+(xaBridge()?'有橋接':'半自動')+'</span>'
   +(running?('<span class="xa-x" onclick="xaStop(\''+t.id+'\')">叫停</span>'):'')+'</div>';
  return h;
}
function xaTaskCardHtml(tid){
  var c=(typeof cur!=='undefined')?cur:null;
  if(!c)return '<div class="bub">（先選一個好友才看得到這條辦事的記錄）</div>';
  var t=xaTaskById(c,tid);
  if(!t)return '<div class="bub">（這一單的記錄已經被清掉了）</div>';
  if(!xaFinal(t)&&!XA_LIVE[t.id]){t.state='stop';t.done='頁面重新整理，這一單斷掉了'}
  return '<div class="xa-task" id="xaT_'+t.id+'">'+xaTaskInner(t)+'</div>';
}
function xaPaint(t){
  try{
    if(!t)return;
    var el=document.getElementById('xaT_'+t.id);
    if(el)el.innerHTML=xaTaskInner(t);
    else if(typeof chatVisible==='function'&&chatVisible(xaCharOf(t))&&typeof renderMsgs==='function')renderMsgs();
  }catch(e){}
}
/* ---- 開關與設定 ---- */
function xaToggleMaster(){
  var v=xaTaskMasterOn()?0:1;
  try{DB.set('xaTask',v)}catch(e){}
  if(!v&&window.xaNativeCancel)window.xaNativeCancel();
  try{renderMsgs()}catch(e){}
  v1215SettingsRender();
  toast(v?'辦事總開關開了，還要在每個角色那裡單獨開':'辦事總開關關了，所有角色都不能動手');
}
function xaToggleCap(n){
  n=parseInt(n,10)||XA_STEP_DEFAULT;
  if(n<XA_STEP_MIN)n=XA_STEP_MIN;if(n>XA_STEP_HARD)n=XA_STEP_HARD;
  try{DB.set('xaTaskCap',n)}catch(e){}
  v1215SettingsRender();
  toast('辦事一步數上限：'+n+' 步');
}
function xaToggleChar(){
  if(typeof cur==='undefined'||!cur)return toast('先選一個好友');
  if(!xaTaskMasterOn()&&Number(cur.taskMode)!==1){toast('先到「設置 → AI 幫你操作手機」把總開關打開');return}
  cur.taskMode=Number(cur.taskMode)===1?0:1;
  if(!cur.taskMode&&window.xaNativeCancel)window.xaNativeCancel();
  try{save()}catch(e){}
  v1215DrawerRender();
  toast(cur.taskMode===1?'他能一邊聊天一邊替你辦事':'他不碰你手機了，只聊天');
}
function xaToggleCapChar(n){
  if(typeof cur==='undefined'||!cur)return;
  n=parseInt(n,10)||0;
  if(n<XA_STEP_MIN)n=XA_STEP_MIN;if(n>XA_STEP_HARD)n=XA_STEP_HARD;
  cur.taskSteps=n;try{save()}catch(e){}
  v1215DrawerRender();
}
function v1215DrawerRender(){
  try{
    var tg=document.getElementById('drwTaskToggle');if(!tg)return;
    var on=Number(cur&&cur.taskMode)===1;
    tg.classList.toggle('on',!!on);
    var tip=document.getElementById('xaCharTip');
    if(tip)tip.innerHTML=on
      ?('他會一邊演一邊替你動手：說出像「打開QQ回他一句」這種話時就起一單，最多 '+xaStepCap(cur)+' 步；發送、付款、刪除這種收不回的一步都要先問你。'+(xaBridge()?'（已接上操作橋接）':'（還沒接橋接 → 半自動，最後那幾下你來按）')+(xaTaskMasterOn()?'':'　但總開關目前關著。'))
      :'關著的時候他只在聊天裡演，絕不碰你手機。';
    var cur2=Number(cur&&cur.taskSteps)||0,cap=xaStepCap(cur);
    var row=document.getElementById('xaCapCharRow');
    if(row)row.innerHTML=[4,6,8,12,16,20].map(function(n){return '<button class="btn '+((cur2?cur2:cap)===n?'':'ghost ')+'sm" style="white-space:nowrap" onclick="xaToggleCapChar('+n+')">'+n+' 步</button>'}).join('');
  }catch(e){}
}
function v1215SettingsRender(){
  try{
    var tg=document.getElementById('xaMasterTg');if(!tg)return;
    tg.classList.toggle('on',xaTaskMasterOn());
    var cap=xaTaskCapDefault();
    var row=document.getElementById('xaCapRow');
    if(row)row.innerHTML=[4,6,8,12,16,20].map(function(n){return '<button class="btn '+(n===cap?'':'ghost ')+'sm" style="white-space:nowrap" onclick="xaToggleCap('+n+')">'+n+' 步</button>'}).join('');
    var tip=document.getElementById('xaSetTip');if(tip)tip.textContent='';
    var nr=document.getElementById('xaNativeRow');if(nr)nr.style.display=window.PhoneNative?'':'none';
    if(window.xaNativeRefresh)window.xaNativeRefresh();
  }catch(e){}
}
/* ---- 體檢 ---- */
function v1215PeekRows(){
  try{
    var c=(typeof cur!=='undefined')?cur:null;
    var list=c?xaTaskList(c):[];
    var last=list[0];
    var out='<div class="pc-row"><div class="pc-t">辦事（多輪執行）</div><div class="pc-s">'
      +esc('總開關'+(xaTaskMasterOn()?'開著':'關著')+' · 這位'+(Number(c&&c.taskMode)===1?'能動手':'不碰你手機')
        +' · 單子上限 '+xaStepCap(c)+' 步 · '+(xaBridge()?'偵測到 window.__xaAct，動作會真的執行':'沒有 window.__xaAct，一律走半自動')
        +(c&&Number(c.taskMode)===1&&!xaTaskMasterOn()?'（但總開關關著，實際上不會起單）':''))
      +'</div></div>';
    if(last){
      var bad=last.steps.filter(function(s){return !s.ok});
      var stName={run:'還在跑',ask:'等你回話',wait:'等你點頭',semi:'等你動手',done:'辦完了',fail:'沒辦成',stop:'被叫停'}[last.state]||last.state;
      out+='<div class="pc-row'+(last.state==='done'?'':' warn')+'"><div class="pc-t">最近一單</div><div class="pc-s">'
        +esc(xaCut(last.goal||last.q,40)+' · 走了 '+last.steps.length+' 步 · '+stName
          +(bad.length?(' · 有 '+bad.length+' 步不成，最後一次卡在第 '+(last.steps.indexOf(bad[bad.length-1])+1)+' 步'):'')
          +(last.done?(' · '+xaCut(last.done,70)):''))
        +'</div></div>';
    }else{
      out+='<div class="pc-row"><div class="pc-t">最近一單</div><div class="pc-s">'+esc('還沒有辦過事')+'</div></div>';
    }
    if(typeof xaParseStep!=='function'||typeof xaTaskEntry!=='function'){
      out+='<div class="pc-row warn"><div class="pc-t">v1215 改動檢查</div><div class="pc-s">'+esc('辦事那套沒掛上')+'</div></div>';
    }
    return out;
  }catch(e){return ''}
}
/* ---- 卡片樣式（自己插一個 style，不動原本的樣式區） ---- */
function xaTaskCss(){
  try{
    if(document.getElementById('xaTaskCss'))return;
    var s=document.createElement('style');s.id='xaTaskCss';
    s.textContent='.xa-task{width:100%;box-sizing:border-box;border:1px solid var(--line);border-radius:14px;background:var(--bg);padding:10px 11px;font-size:12px;line-height:1.55}'
     +'.xa-hd{display:flex;align-items:center;gap:7px;margin-bottom:7px}'
     +'.xa-goal{flex:1;min-width:0;font-weight:600;font-size:12.5px;word-break:break-word}'
     +'.xa-st{flex:none;font-size:10.5px;padding:2px 7px;border-radius:999px;color:#fff;background:#8a8a8a}'
     +'.xa-r{background:#5b8db8}.xa-w{background:#c98a3d}.xa-g{background:#5b9b6b}.xa-b{background:#b8605b}.xa-n{background:#8a8a8a}'
     +'.xa-steps{border-left:2px solid var(--line);margin:0 0 6px 4px;padding-left:10px;display:flex;flex-direction:column;gap:6px}'
     +'.xa-step{display:flex;gap:7px;align-items:flex-start}'
     +'.xa-step b{flex:none;width:16px;height:16px;border-radius:50%;font-size:10px;display:flex;align-items:center;justify-content:center;background:var(--line);color:var(--ink-soft);font-weight:600}'
     +'.xa-step.ok b{background:#5b9b6b;color:#fff}.xa-step.bad b{background:#b8605b;color:#fff}'
     +'.xa-sd{min-width:0;flex:1}'
     +'.xa-sa{font-size:11.5px;font-weight:600;word-break:break-all}'
     +'.xa-sw{font-size:11px;color:var(--ink-soft);word-break:break-word}'
     +'.xa-ask{border:1px dashed var(--line);border-radius:12px;padding:9px 10px;margin:7px 0;background:var(--paper)}'
     +'.xa-at{font-size:11px;color:var(--ink-soft);margin-bottom:4px}'
     +'.xa-ax{font-size:12px;word-break:break-word}'
     +'.xa-clip{margin-top:7px;padding:8px 10px;border-radius:10px;background:var(--bg);border:1px solid var(--line);font-size:12px;word-break:break-word;user-select:text;-webkit-user-select:text}'
     +'.xa-note{font-size:11px;color:var(--ink-soft);margin:6px 0}'
     +'.xa-fin{margin:7px 0 2px;padding:8px 10px;border-radius:10px;font-size:12px}'
     +'.xa-fin.g{background:rgba(91,155,107,.12)}.xa-fin.b{background:rgba(184,96,91,.12)}'
     +'.xa-ft{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:8px;padding-top:7px;border-top:1px dashed var(--line);font-size:10.5px;color:var(--ink-soft)}'
     +'.xa-x{cursor:pointer;color:#b8605b;font-weight:600;padding:2px 8px;border:1px solid rgba(184,96,91,.4);border-radius:999px}';
    document.head.appendChild(s);
  }catch(e){}
}
try{if(document.readyState!=='loading')xaTaskCss();else document.addEventListener('DOMContentLoaded',xaTaskCss)}catch(e){}
try{setTimeout(xaTaskCss,600)}catch(e){}
/* ---- 機主回的那一句要餵給正在等話的單子 ---- */
function xaFeedAnswer(c,txt){
  try{
    var list=xaEnsure(c);
    for(var i=list.length-1;i>=0;i--){
      var t=list[i];
      if(t&&t.state==='ask'&&t._resolve){t._resolve(String(txt||''));return true}
    }
  }catch(e){}
  return false;
}
/* ---- 入口：在 sendUser 裡調用；聊天那條路完全不碰 ---- */
function xaTaskEntry(c,txt){
  try{
    if(!c||!txt)return;
    if(xaFeedAnswer(c,txt))return;
    if(!xaTaskOn(c))return;
    if(c._taskSkip&&Date.now()-Number(c._taskSkip)<60000)return;
    if(!xaTaskGuess(txt))return;
    if(!activeApi()){toast('辦事前先去設置裡配好接口');return}
    if(window.PhoneNative||Number(c.taskConfirmed)!==1){c._taskQ=String(txt);xaAskStart(c,String(txt));return}
    xaStart(c,String(txt),String(txt));
  }catch(e){console.warn('辦事入口失敗',e)}
}
/* ---- 上線檢查：重新整理之後不該留下「還在跑」的單子 ---- */
function xaSweepOnBoot(){
  try{
    var cs=(typeof chars!=='undefined'&&Array.isArray(chars))?chars:[];
    cs.forEach(function(c){
      if(!Array.isArray(c.tasks))return;
      c.tasks.forEach(function(t){
        if(t&&!xaFinal(t)){t.state='stop';t.done='頁面重新整理，這一單斷掉了';delete XA_LIVE[t.id]}
      });
    });
  }catch(e){}
}
try{setTimeout(xaSweepOnBoot,400)}catch(e){}
/* ---- 輸入框的回車：把瀏覽器的「預設動作」掐掉 ----
   安卓鍵盤上那顆「確定／搜索」點下去時，除了 keydown Enter，瀏覽器還會順手補一次
   不是真人點的點擊；那一記可能落在已經看不見的聊天頁按鈕上，約會頁按回車會彈出聊天側欄就是這麼來的。 */
function v1215Enter(e,fn){
  try{
    if(!e)return;
    if(e.key!=='Enter'&&e.keyCode!==13)return;
    if(e.isComposing===true||e.keyCode===229)return;/* 還在組字，這一記是提交拼音，不是發送 */
    e.preventDefault();
    e.stopPropagation();
    window.__xaEnterAt=Date.now();
    if(typeof fn==='function')fn();
  }catch(err){console.warn('回車處理失敗',err)}
}
/* 回車之後 0.7 秒內，這種補發的點擊只要落在看不見的元素上，一律吃掉 */
try{
  document.addEventListener('click',function(e){
    try{
      if(e.isTrusted)return;
      if(!window.__xaEnterAt||Date.now()-Number(window.__xaEnterAt)>700)return;
      var t=e.target;
      if(!t||t.nodeType!==1)return;
      if(t.tagName==='INPUT'&&t.type==='file')return;
      if(t.getClientRects&&t.getClientRects().length===0){e.stopPropagation();e.preventDefault()}
    }catch(err){}
  },true);
}catch(e){}


/* ---------- G. 樣式 ---------- */
(function () {
  try {
    if (document.getElementById('v1206css')) return;
    var s = document.createElement('style');
    s.id = 'v1206css';
    s.textContent = [
      '.rp-sheet{position:fixed;inset:0;z-index:99997;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);opacity:0;transition:opacity .22s ease}',
      '.rp-sheet.on{opacity:1}',
      '.rp-page{width:78%;max-width:320px;border-radius:18px;padding:22px 18px 18px;text-align:center;color:#f7e6c8;background:linear-gradient(165deg,#c8402f,#a02a1f 55%,#8b2018);box-shadow:0 18px 44px rgba(0,0,0,.45);transform:translateY(10px) scale(.97);transition:transform .24s ease}',
      '.rp-sheet.on .rp-page{transform:none}',
      '.rp-close{position:absolute;top:14px;right:16px;color:#f7e6c8;font-size:18px;cursor:pointer}',
      '.rp-sheet{position:fixed}.rp-page{position:relative}',
      '.rp-from{display:flex;align-items:center;gap:8px;justify-content:center;margin-bottom:14px}',
      '.rp-av{width:30px;height:30px;border-radius:50%;background:#f7e6c8;color:#a02a1f;font-weight:800;display:flex;align-items:center;justify-content:center;font-size:14px}',
      '.rp-nm{font-size:13px;opacity:.95}',
      '.rp-card{border-radius:14px;background:rgba(255,255,255,.08);border:1px solid rgba(247,230,200,.22);padding:16px 12px}',
      '.rp-bless{font-size:13.5px;line-height:1.6;min-height:20px}',
      '.rp-money{margin:10px 0 4px;font-weight:900;letter-spacing:-1px}',
      '.rp-money small{font-size:16px;font-weight:800;vertical-align:6px;margin-right:2px}',
      '.rp-money b{font-size:38px}',
      '.rp-tip{font-size:11px;opacity:.8}',
      '.rp-tail{margin-top:10px;font-size:10.5px;opacity:.55}',
      '.rp-btn{margin-top:16px;background:#f7e6c8;color:#8b2018;font-weight:800;font-size:14px;padding:11px 0;border-radius:24px;cursor:pointer}',
      '.rp-fine{margin-top:9px;font-size:10.5px;opacity:.6}',
      '.card-redpacket.opened{opacity:.72}',
      '.stkgrid .cell i.emo{display:block;font-style:normal;font-size:9.5px;color:#8a8a8f;margin-top:1px}',
      '#stkTabs{display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px;-webkit-overflow-scrolling:touch}',
      '.stk-t{flex:0 0 auto;font-size:11.5px;padding:5px 10px;border-radius:14px;background:#f1f1f4;color:#3a3a3c;cursor:pointer;white-space:nowrap}',
      '.stk-t i{font-style:normal;opacity:.55;margin-left:3px}',
      '.stk-t.on{background:#07c160;color:#fff}',
      '.stk-m{padding:8px 0;border-bottom:1px solid var(--line)}',
      '.stk-chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}',
      '.stk-c{font-size:11px;padding:3px 9px;border-radius:12px;background:#f1f1f4;color:#3a3a3c;cursor:pointer}',
      '.stk-c.on{background:#07c160;color:#fff}',
      '.pc-row{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px solid var(--line)}',
      '.pc-t{flex:0 0 96px;font-size:12px;font-weight:700}',
      '.pc-s{flex:1;min-width:0;font-size:11.5px;line-height:1.55;color:var(--ink-soft);word-break:break-word}',
      '.pc-row.warn .pc-t,.pc-row.warn .pc-s{color:#c8402f}',
      '.pc-sum{font-size:11.5px;color:var(--ink-soft);line-height:1.6;margin-top:10px}',
      '.pc-a{display:inline-block;margin-left:6px;color:#07c160;font-weight:700;cursor:pointer}',
      '.pc-wb{display:flex;align-items:center;gap:10px;margin-top:12px}',
      '.pc-wb .tg{margin-left:auto}'
    ].join('');
    document.head.appendChild(s);
  } catch (e) { }
})();



