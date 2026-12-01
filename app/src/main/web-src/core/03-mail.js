/* ================== 郵箱 ================== */
let MAIL_WAIT={};
function mailData(){return DB.get('mailLetters',[])}
function mailSaveAll(a){DB.set('mailLetters',a)}
function mailCharById(id){return (chars||[]).find(c=>c.id===id)||null}
function mailCN(c){return c?(c.remark||c.name||'TA'):'TA'}
function mailAvaHtml(c){var n=mailCN(c);var inner=(c&&c.avatar)?'<img src="'+c.avatar+'">':'<span>'+esc(String(n).slice(0,1))+'</span>';return '<div class="ml-ava">'+inner+'</div>'}
function mailFmt(ts){var d=new Date(ts||Date.now());var p=function(n){return(n<10?'0':'')+n};return (d.getMonth()+1)+'月'+d.getDate()+'日 '+p(d.getHours())+':'+p(d.getMinutes())}
function mailInit(){var v=document.getElementById('mailView');if(v){v.classList.remove('on');v.removeAttribute('data-open');}mailRender();}
function mailRender(){
 var box=document.getElementById('mailList');if(!box)return;
 var a=mailData().slice().sort((x,y)=>(y.ts||0)-(x.ts||0));
 if(!a.length){box.innerHTML='<div class="ml-empty"><b>信箱空空的</b>點右上角「讓 TA 寫信」，<br>讓某個 AI 給你寫一封；<br>或者你自己寫一封寄給 TA。</div>';return;}
 box.innerHTML=a.map(function(l){
  var c=mailCharById(l.charId);
  var tag=l.from==='me'?'已寄出':'來信';
  var snip=String(l.body||'').replace(/\s+/g,' ').slice(0,80);
  return '<div class="ml-card'+(l.read?'':' unread')+'" onclick="mailOpen(\''+l.id+'\')">'
   +mailAvaHtml(c)
   +'<div class="ml-meta"><div class="ml-name">'+esc(l.subject||'無題')+'<span class="ml-tag">'+tag+'</span></div>'
   +'<div class="ml-snip">'+esc((l.from==='me'?'寄給 ':'')+mailCN(c)+'：'+snip)+'</div>'
   +'<div class="ml-time">'+mailFmt(l.ts)+'</div></div></div>';
 }).join('');
}
function mailOpen(id){
 var a=mailData();var l=a.find(x=>x.id===id);if(!l)return;
 if(!l.read){l.read=true;mailSaveAll(a);}
 var c=mailCharById(l.charId);
 var fromTxt=(l.from==='me'?'寄給 ':'來自 ')+mailCN(c);
 var v=document.getElementById('mailView');
 v.innerHTML='<div class="ml-bar"><div class="ml-back" onclick="mailInit()">‹</div><div class="ml-title">'+esc(l.subject||'無題')+'</div><div class="ml-act" onclick="mailPaperSheet(\''+(l.charId||'')+'\')">信紙</div></div>'
  +'<div class="ml-paper'+mailPaperCls(l)+'"'+mailPaperStyle(l)+'><div class="wax">'+esc(String(mailCN(c)).slice(0,1))+'</div>'
  +'<div class="ml-subj">'+esc(l.subject||'無題')+'</div>'
  +'<div class="ml-sender">'+esc(fromTxt)+' · '+mailFmt(l.ts)+'</div>'
  +'<div class="ml-text">'+esc(l.body||'')+'</div></div>'
  +'<div class="ml-view-act">'+(l.from==='me'
    ?'<button class="btn ghost full" onclick="mailDel(\''+l.id+'\')">刪掉</button>'
    :'<button class="btn full" onclick="mailReply(\''+l.id+'\')">回信</button><button class="btn ghost full" onclick="mailDel(\''+l.id+'\')">刪掉</button>')
  +'</div>';
 v.setAttribute('data-open',id);
 v.classList.add('on');
 mailRender();
}
const MAIL_PAPERS=[['plain','素紙'],['grid','方格'],['lines','橫線'],['linen','麻布'],['sakura','櫻瓣'],['night','夜星'],['sepia','舊信'],['stamp','郵票'],['cloud','雲紋']];
function mailPapersMap(){try{return DB.get('mailPapers',{})||{}}catch(e){return {}}}
function mailPaperKey(l){const m=mailPapersMap();return m[l.charId]||m['*']||'plain';}
function mailPaperCls(l){const k=mailPaperKey(l);return String(k).indexOf('img_')===0?' mp-photo':(' mp-'+String(k).replace(/[^a-z]/g,''));}
function mailPaperStyle(l){
 const k=mailPaperKey(l);
 if(String(k).indexOf('img_')!==0)return '';
 const u=(mailPapersMap()[k]||'');
 return u?(' style="background-image:url('+u+'"'):'';
}
function mailPaperSheet(charId){
 const m=mailPapersMap();const key=charId||'*';
 const cur=m[key]||m['*']||'plain';
 const demo='<div class="mp-demo" style="background-size:cover;background-position:center;background-image:url('+((m['img_'+key]||'')||'')+')"></div>';
 modal('<h3>信紙底圖</h3>'
  +'<div style="font-size:12px;color:var(--ink-soft);margin-bottom:10px">'+(charId?('只套用給「'+esc(mailCN(mailCharById(charId)))+'」寫的信'):'套用於所有來信')+'</div>'
  +'<div class="mp-grid">'
  +MAIL_PAPERS.map(function(p){return '<div class="mp-cell'+(cur===p[0]?' on':'')+'" onclick="mailPaperPick(\''+key+'\',\''+p[0]+'\')"><div class="mp-demo mp-'+p[0]+'"></div><span>'+p[1]+'</span></div>';}).join('')
  +(m['img_'+key]?('<div class="mp-cell'+(cur==='img_'+key?' on':'')+'" onclick="mailPaperPick(\''+key+'\',\'img_'+key+'\')">'+demo+'<span>我的圖</span></div>'):''
  )
  +'</div>'
  +'<div class="row" style="gap:8px;margin-bottom:6px">'
   +'<button class="btn full ghost sm" onclick="document.getElementById(\'mpFile\').click()">從相簿選圖當底圖</button>'
   +'<button class="btn full ghost sm" onclick="mailPaperPick(\''+key+'\',\'plain\')">還原素紙</button>'
  +'</div>'
  +'<input type="file" id="mpFile" accept="image/*" style="display:none" onchange="mailPaperUpload(this,\''+key+'\')">'
  +'<div style="font-size:11px;color:var(--ink-soft)">底圖只改信紙背景，字還是會照著底色調整（夜星/我的圖會自動變淺色字）。</div>');
}
function mailPaperPick(key,v){
 const m=mailPapersMap();
 if(v==='plain')delete m[key]; else m[key]=v;
 try{DB.set('mailPapers',m);}catch(e){toast('底圖太大，瀏覽器存不下');return;}
 closeModal();
 try{const v=document.getElementById('mailView');if(v&&v.classList.contains('on')){const id=v.getAttribute('data-open');if(id)mailOpen(id);}else if(typeof mailRender==='function')mailRender();}catch(e){}
 toast(v==='plain'?'已還原素紙':'信紙已換好');
}
function mailPaperUpload(inp,key){
 const f=inp.files&&inp.files[0];if(!f)return;
 if(typeof readImageScaled==='function'){
  readImageScaled(f,900,function(d){
   const m=mailPapersMap();m['img_'+key]=d;m[key]='img_'+key;
   try{DB.set('mailPapers',m);}catch(e){toast('這張圖太大，存不下去，換一張小一點的');inp.value='';return;}
   inp.value='';toast('已套用自己的圖');mailPaperSheet(key==='*'?'':key);
  });
 }
 inp.value='';
}

function mailDel(id){
 var a=mailData().filter(x=>x.id!==id);mailSaveAll(a);
 var v=document.getElementById('mailView');if(v)v.classList.remove('on');
 mailInit();toast('已刪除');
}
function mailReply(id){
 var a=mailData();var l=a.find(x=>x.id===id);if(!l)return;
 mailComposeSheet(l.charId,'回：'+(l.subject||'你的信'));
}
function mailCharSelectHtml(sel){
 if(!(chars||[]).length)return '<div style="font-size:12px;color:var(--ink-soft)">還沒有 AI 角色，先去「微信 → 角色」裡建一個。</div>';
 return '<select id="mlTo" style="width:100%">'+chars.map(function(c){return '<option value="'+c.id+'"'+(c.id===sel?' selected':'')+'>'+esc(mailCN(c))+'</option>';}).join('')+'</select>';
}
function mailComposeSheet(charId,subj){
 if(!(chars||[]).length)return toast('還沒有 AI 角色');
 modal('<h3>寫一封信</h3><label class="lbl">寫給</label>'+mailCharSelectHtml(charId||DB.get('mailLastChar','')||((chars||[])[0]&&chars[0].id))
  +'<label class="lbl">主題</label><input id="mlSubj" placeholder="比如：今天的雨" value="'+esc(subj||'')+'">'
  +'<label class="lbl">內容</label><textarea id="mlBody" rows="9" placeholder="寫點真話，TA 會回你。"></textarea>'
  +'<div class="row" style="gap:8px;margin-top:12px"><button class="btn full" onclick="mailDoSend()">寄出</button><button class="btn ghost full" onclick="closeModal()">取消</button></div>');
}
function mailDoSend(){
 var sel=document.getElementById('mlTo');var to=sel?sel.value:'';
 var subj=(document.getElementById('mlSubj').value||'').trim()||'一封信';
 var body=(document.getElementById('mlBody').value||'').trim();
 if(!body)return toast('還沒寫內容');
 var c=mailCharById(to);if(!c)return toast('先選一個 AI');
 DB.set('mailLastChar',to);
 var a=mailData();
 a.unshift({id:'m'+Date.now(),from:'me',charId:to,subject:subj,body:body,ts:Date.now(),read:true});
 mailSaveAll(a);
 closeModal();
 if(document.getElementById('mail')&&document.getElementById('mail').classList.contains('on'))mailInit();
 toast('信已寄出，等 TA 回信…');
 (async function(){
  const cfg=activeApi();
  if(!cfg){toast('沒配 API，信寄不出去也收不到回信');return;}
  try{
   const persona=(c.setting||'');
   const p='你是「'+mailCN(c)+'」。'+persona+'\n現在你收到'+((userProfile&&userProfile.name)||'對方')+'寫來的一封信，主題是《'+subj+'》。\n請用繁體中文寫一封回信：第一人稱，像真的手寫信，有稱呼、有具體的生活細節、有自己的情緒和小心思，300-500 字，純文字，不要 markdown、不要加標題、不要解釋你在扮演。\n信的内容是：\n'+body;
   const _mr=(typeof charRuleBlock==='function')?charRuleBlock(c,'寫這封回信之前，先把下面這份機主親手設的寫作規則與世界觀整份讀完，信裡的說法、稱呼、生活背景都要跟它一致，不准自己亂編。'):"";
   const r=await sendChat(cfg,[{role:'system',content:'你只輸出信件正文。'+_mr},{role:'user',content:p}]);
   const txt=String(r||'').trim();
   if(!txt)throw new Error('回信是空的');
   var arr=mailData();
   arr.unshift({id:'m'+Date.now(),from:'ai',charId:to,subject:'回信 · '+subj,body:txt,ts:Date.now(),read:false});
   mailSaveAll(arr);
   if(document.getElementById('mail')&&document.getElementById('mail').classList.contains('on'))mailInit();
   toast('「'+mailCN(c)+'」回信了');
  }catch(e){toast('回信失敗：'+friendly(e));}
 })();
}
function mailAskSheet(){
 if(!(chars||[]).length)return toast('還沒有 AI 角色');
 modal('<h3>讓 TA 寫信給你</h3><label class="lbl">誰來寫</label>'+mailCharSelectHtml(DB.get('mailLastChar','')||((chars||[])[0]&&chars[0].id))
  +'<label class="lbl">想收到什麼樣的信（可留空）</label><textarea id="mlWant" rows="3" placeholder="比如：寫一封深夜寫的信，說說最近在想我什麼"></textarea>'
  +'<div class="row" style="gap:8px;margin-top:12px"><button class="btn full" onclick="mailDoAsk()">開始寫</button><button class="btn ghost full" onclick="closeModal()">取消</button></div>');
}
function mailDoAsk(){
 var sel=document.getElementById('mlTo');var to=sel?sel.value:'';
 var want=(document.getElementById('mlWant').value||'').trim();
 var c=mailCharById(to);if(!c)return toast('先選一個 AI');
 DB.set('mailLastChar',to);
 closeModal();toast('TA 正在寫…');
 (async function(){
  const cfg=activeApi();
  if(!cfg){toast('先去設置裡填 API');return;}
  try{
   const p='你是「'+mailCN(c)+'」。'+(c.setting||'')+'\n請用繁體中文寫一封信給'+((userProfile&&userProfile.name)||'我')+'。'+(want?('要求：'+want+'\n'):'')
    +'要有稱呼、具體的生活片段、私人的情緒，像真的用筆寫下來的，400-600 字。純文字，不要 markdown、不要標題、不要署名之外的多餘說明。';
   const _ma=(typeof charRuleBlock==='function')?charRuleBlock(c,'寫這封信之前，先把下面這份機主親手設的寫作規則與世界觀整份讀完，信裡的說法、稱呼、生活背景都要跟它一致，不准自己亂編。'):"";
   const r=await sendChat(cfg,[{role:'system',content:'你只輸出信件正文。'+_ma},{role:'user',content:p}]);
   const txt=String(r||'').trim();
   if(!txt)throw new Error('信是空的');
   const subj=(want?want.slice(0,14):'寫給你的')||'寫給你的';
   var arr=mailData();
   arr.unshift({id:'m'+Date.now(),from:'ai',charId:to,subject:'給你的信 · '+subj,body:txt,ts:Date.now(),read:false});
   mailSaveAll(arr);
   if(document.getElementById('mail')&&document.getElementById('mail').classList.contains('on'))mailInit();
   toast('收到「'+mailCN(c)+'」的信了');
  }catch(e){toast('寫信失敗：'+friendly(e));}
 })();
}


