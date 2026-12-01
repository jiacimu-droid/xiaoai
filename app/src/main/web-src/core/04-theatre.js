/* ===================== 小劇場：使用者自己寫預設、之後點進來接著演的殼 ===================== */
const XJC_KEY='xjcTheaters',XJC_REC='xjcRecords',XJC_SEED_KEY='xjcSeeded';
const XJC_SEEDS=[
  {name:"寂寞小u",intro:"文字番外・標題自拟・不需要狀態欄・不計入記憶區。user 偷偷看古早小說漫畫，一不小心把網頁分享給了出差中的 char。",opening:"为我生成一个文字番外小剧场，标题自拟，不需要状态栏，不计入记忆区。大概内容：user最近迷上了看古早小说/漫画，并为此收藏了很多网址。但因为网站来源不正，所以user每次看漫画/小说的时候都要在一堆跳动的【】和🧈广告中艰难寻找“跳转下一页”键，以至于user从来不敢在char面前打开这个网站……直到某天，char出差，user终于能实现漫画/小说自由了，一不小心就熬到了很晚，迷迷糊糊中不小心把网页分享给了char。于是隔天收到消息的char还以为user出了什么紧急情况，慌慌张张打开链接查看时，却被一张雷霆动图糊了满脸——【丈夫不在家，寂寞人妻惹人爱❤️】char：……char：？char：老公马上回来^＿^接下来会发生什么？当打开链接的char误以为user平时都背着自己看这些小说/漫画时，char会怎么做？发现消息已经无法撤回的user又会怎么做？char会故意模仿广告中的情节去逗user吗？$要求文笔幽默、风趣，详细地刻画角色的身体反应和心理状态，禁止模式化剧情和套路化描写。禁止ooc，生成番外时必须严格读取char和user的人物性格设定，符合人物底层逻辑。$敏感词用分隔符号隔开，禁止中途截断。$禁止把char野兽化，禁止出现“低吼”“一起”“猎物”“神明”“供奉”这样油腻的词语。$我需要一个完整的对话故事！"},
  {name:"攒了一周",intro:"番外剧情・標題自拟・不需要狀態欄・不計入主線劇情。第一次約會的前一晚，char 說他『特地攢了一周』。",opening:"为我生成一个番外剧情。不需要状态栏，不计入主线剧情。请严格遵守char和user的人物设定。大概内容为user和char谈恋爱后第一次约会，约会的前一天晚上\nchar：为了这次约会我特地攒了一周。\nuser：（以为他说的是攒钱）\nchar：。？\nuser：等等。\nuser：你说的是攒钱吧？\n$根据人物性格对以上对话进行适当改编，不改变原意。\n$后面char会是什么反应？会回复什么？user会怎么说？两人又会发什么消息？\n$严格遵守char的人物设定，不得OOC，要有来有回。"},
  {name:"皮套还是（）？",intro:"番外・標題自拟・不需要任何狀態欄和記憶區・不計入主線劇情。孩子問『我是怎么来的呀』，char 的答案很不体面。",opening:"为我生成一个番外，不计入主线剧情，不需要任何状态栏和记忆区，标题自拟。当char和user结婚后有了小孩，孩子有一天问他们“爸爸妈妈我是怎么来的呀”\nuser：“你是爸爸妈妈爱的结晶呀”\nchar：“带了个皮筋骗你妈是超薄”\nuser：“？”\n接下来会发生什么样的对话？后续会有什么样的故事呢\n$认真读取char和user人设、过往记忆，完整呈现事情经过，文风幽默有趣、日常轻松，不得省略细节和过程，禁止ooc，细节自行补充。必须一次性生成，剧情要连贯完整，过程详细描写，禁止粗略梗概，禁止剧情割裂，禁止偷工减料，出现少字行为！"}
];
let xjcCurT=null,xjcSess=null,xjcBusy=false,xjcEditId=null,xjcEditCast=[],xjcEditMode='online',xjcRO=false,xjcOpFull=false;
function xjcAll(){var a=(typeof DB!=='undefined')?DB.get(XJC_KEY,[]):[];return Array.isArray(a)?a:[]}
function xjcPutAll(a){DB.set(XJC_KEY,a)}
function xjcRecAll(){var o=(typeof DB!=='undefined')?DB.get(XJC_REC,{}):{};return (o&&typeof o==='object'&&!Array.isArray(o))?o:{}}
function xjcRecsOf(id){var a=xjcRecAll()[id];return Array.isArray(a)?a:[]}
function xjcShow(id){var ps=document.querySelectorAll('#xiaojuchang .xjc-v');for(var i=0;i<ps.length;i++){ps[i].classList.toggle('on',ps[i].id===id)}}
function xjcChar(id){var L=(typeof chars!=='undefined'&&chars)?chars:[];for(var i=0;i<L.length;i++){if(L[i]&&L[i].id===id)return L[i]}return null}
function xjcCharList(){return (typeof chars!=='undefined'&&chars)?chars:[]}
function xjcNM(c){return c?(c.remark||c.name||'TA'):'TA'}
function xjcEsc(t){return (typeof esc==='function')?esc(t==null?'':String(t)):String(t==null?'':t)}
function xjcAva(c,cls){var inner=(c&&c.avatar)?'<img src="'+c.avatar+'" alt="">':xjcEsc(String(xjcNM(c)).slice(0,1));return '<div class="'+cls+'">'+inner+'</div>'}
function xjcModeTxt(m){return m==='offline'?'線下':'線上'}
function xjcTip(t){if(typeof toast==='function')toast(t)}
function xjcBoot(){xjcSeed();xjcSess=null;xjcRO=false;xjcShow('xjcVList');xjcRenderList()}
function xjcFind(id){var a=xjcAll();for(var i=0;i<a.length;i++){if(a[i]&&a[i].id===id)return a[i]}return null}
function xjcFmt(ts){var d=new Date(ts||Date.now());var p=function(n){return (n<10?'0':'')+n};return (d.getMonth()+1)+'月'+d.getDate()+'日 '+p(d.getHours())+':'+p(d.getMinutes())}

/* ---- 播種：機主親手寫的三條，只在第一次進小劇場時插入；同名就跳過，絕不覆蓋機主改過的內容 ---- */
function xjcSeed(){
 try{
  if(DB.get(XJC_SEED_KEY,0))return;
  var a=xjcAll(),has={},now=Date.now(),add=0;
  for(var k=0;k<a.length;k++){if(a[k]&&a[k].name)has[String(a[k].name)]=1}
  for(var i=0;i<XJC_SEEDS.length;i++){
   var sd=XJC_SEEDS[i];
   if(!sd||!sd.name||has[sd.name])continue;
   a.push({id:'tseed_'+(i+1)+'_'+now,name:sd.name,intro:sd.intro,opening:sd.opening,cast:[],mode:'',seeded:1,nobar:1,createdAt:now+i,updatedAt:now});
   has[sd.name]=1;add++;
  }
  if(add)xjcPutAll(a);
  DB.set(XJC_SEED_KEY,now);
 }catch(e){}
}
/* 機主的開頭到底是「一句要求」還是「兩個人一來的分鏡腳本」：char： 與 user： 要同時出現才算 */
function xjcScript(t){
 var o=String((t&&t.opening)||'');
 if(!o)return null;
 o=o.replace(/^\s*[（(【\[]+/,'').replace(/[）)】\]]+$/,'');
 var re=/(?:^|[\s\r\n。；;、，,（(【\-—*])(ai|char|角色|user|用户|用戶|機主|机主|我)\s*[：:]/gi,m=null,ls=[],cut=0,cur=null;
 var AIK={ai:1,char:1,'角色':1};
 while((m=re.exec(o))){
  var w=AIK[String(m[1]).toLowerCase()]?'char':'user';
  if(cur){cur.text=o.slice(cut,m.index).replace(/\s+$/,'').trim();if(cur.text)ls.push(cur);}
  else{var pre=o.slice(0,m.index).trim();if(pre)ls.push({who:'',text:pre});}
  cur={who:w,text:''};cut=m.index+m[0].length;
 }
 if(cur){cur.text=o.slice(cut).trim();if(cur.text)ls.push(cur);}
 var cb=ls.filter(function(x){return x.who==='char'});
 var ub=ls.filter(function(x){return x.who==='user'});
 if(!cb.length||!ub.length)return null;
 return {beats:ls,char:cb};
}
/* 線上訊息：把 AI 自己加上去的「名字＋冒號」前綴剝掉；機主那一側的台詞整行丟掉 */
function xjcStripPre(t,txt){
 if(!t||t.mode==='offline')return String(txt==null?'':txt);
 var raw=String(txt==null?'':txt);
 var cast=xjcCastArr(t).map(xjcChar).filter(Boolean);
 if(cast.length>1)return raw;
 var aiw=['ai','char','角色'],uw=['user','用户','用戶','機主','机主','我'];
 var nmw=[];
 try{if(typeof userProfile!=='undefined'&&userProfile&&userProfile.name)uw.push(String(userProfile.name));}catch(e){}
 cast.forEach(function(c){var n1=xjcNM(c),n2=c&&c.name,n3=c&&c.remark;if(n1)nmw.push(String(n1));if(n2)nmw.push(String(n2));if(n3)nmw.push(String(n3));});
 var re=/^\s*[（(【\[]?\s*([^\s\r\n（）()【】\[\]：:]{1,12})\s*[）)】\]]?\s*[：:]\s*/;
 var out=raw.split(/\r?\n/).map(function(line){
  var m=re.exec(line);if(!m)return line;
  var nm=String(m[1]),lo=nm.toLowerCase(),hit='';
  for(var i=0;i<aiw.length;i++){if(lo===aiw[i]){hit='ai';break}}
  if(!hit)for(var j=0;j<uw.length;j++){var u=String(uw[j]);if(nm===u||lo===u.toLowerCase()){hit='me';break}}
  if(!hit)for(var k=0;k<nmw.length;k++){if(nm===nmw[k]){hit='ai';break}}
  if(hit==='me')return '';
  if(hit==='ai')return line.slice(m[0].length);
  return line;
 }).join('\n');
 return out.replace(/^[\s\r\n]+/,'');
}
function xjcIsRule(t){return !!(t&&t.seeded)}
function xjcNoBar(t){
 if(!t)return false;
 if(t.nobar!==undefined&&t.nobar!==null)return !!t.nobar;
 var o=String(t.opening||'');
 return /(不需要|不要|禁止|不使用)[^。$\n]{0,8}(状态栏|狀態栏|狀態欄)/.test(o);
}
function xjcModeLbl(m){return m==='offline'?'線下':(m==='online'?'線上':'未選')}
function xjcMdCls(m){return m==='offline'?'mf':(m==='online'?'mo':'mn')}
function xjcMinMsgs(t){return xjcIsRule(t)?1:((t&&t.mode==='offline')?1:2)}
function xjcPatch(id,fn){
 var a=xjcAll(),hit=null;
 for(var i=0;i<a.length;i++){if(a[i]&&a[i].id===id){hit=a[i];break}}
 if(!hit)return false;
 try{fn(hit)}catch(e){return false}
 hit.updatedAt=Date.now();xjcPutAll(a);
 if(xjcCurT&&xjcCurT.id===id)xjcCurT=hit;
 return true;
}
function xjcIsCurChar(c){try{return !!(c&&typeof cur!=='undefined'&&cur&&cur.id&&c.id===cur.id)}catch(e){return false}}
function xjcAutoChar(){
 var c=null;
 try{if(typeof cur!=='undefined'&&cur&&cur.id)c=xjcChar(cur.id)}catch(e){}
 if(!c){var L=xjcCharList();if(L.length)c=L[0]}
 return c||null;
}
function xjcCastArr(t){
 if(t&&t.cast&&t.cast.length)return t.cast.slice();
 if(xjcSess&&xjcSess.cast&&xjcSess.cast.length)return xjcSess.cast.slice();
 return [];
}

/* ---- 主列表 ---- */
function xjcRenderList(){
 var a=xjcAll(),box=document.getElementById('xjcList'),ct=document.getElementById('xjcCount');
 if(!box)return;
 if(ct)ct.textContent=a.length?('全部劇場 · '+a.length+' 部'):'全部劇場';
 if(!a.length){
  box.innerHTML='<div class="xjc-empty">'
   +'<svg viewBox="0 0 24 24"><path d="M3 4.6h18"/><path d="M5.4 4.6c0 5.6 2.6 8.8 6.6 8.8s6.6-3.2 6.6-8.8"/><path d="M12 13.4V20"/><path d="M8 20h8"/><path d="M8.4 7.2c1 .9 2.2 1.4 3.6 1.4s2.6-.5 3.6-1.4"/></svg>'
   +'<b>還沒有劇場</b><p>點上面「新建劇場」，先寫個名字和開頭，<br>挑好參演角色，之後點進來就能接著演。</p>'
   +'<button class="btn ghost sm" onclick="xjcQuickFromChar()">從現有角色一鍵建立</button></div>';
  return;
 }
 box.innerHTML=a.map(function(t){
  var cast=(t.cast||[]).map(xjcChar).filter(Boolean);
  var inner=cast.length?(cast[0].avatar?('<img src="'+cast[0].avatar+'" alt="">'):xjcEsc(String(xjcNM(cast[0])).slice(0,1))):xjcEsc(String(t.name||'劇').slice(0,1));
  var badge=cast.length>1?('<u>'+cast.length+'</u>'):'';
  var sub=(t.intro||'').trim()||((t.opening||'').trim()?String(t.opening).replace(/\s+/g,' ').slice(0,26):'還沒有寫簡介');
  return '<div class="xjc-row" onclick="xjcOpenIntro(\''+t.id+'\')">'
   +'<div class="xjc-cov">'+inner+badge+'</div>'
   +'<div class="xjc-mi"><div class="xjc-nm">'+xjcEsc(t.name||'未命名劇場')+'</div><div class="xjc-sub">'+xjcEsc(sub)+'</div></div>'
   +'<div class="xjc-rt2"><span class="xjc-md '+xjcMdCls(t.mode)+'">'+xjcModeLbl(t.mode)+'</span><span class="xjc-ar"></span></div>'
   +'</div>';
 }).join('');
}

/* ---- 編輯 ---- */
function xjcEditNew(){xjcEditId=null;xjcFillEdit({name:'',intro:'',opening:'',cast:[],mode:'online'});var ti=document.getElementById('xjcEditTi');if(ti)ti.textContent='新建劇場';xjcShow('xjcVEdit')}
function xjcEditOf(t){if(!t)return;xjcEditId=t.id;xjcFillEdit(t);var ti=document.getElementById('xjcEditTi');if(ti)ti.textContent='編輯劇場';xjcShow('xjcVEdit')}
function xjcFillEdit(t){
 xjcEditCast=(t.cast||[]).slice();xjcEditMode=(t.mode==='offline')?'offline':'online';
 var f=document.getElementById('xjcFName');if(f)f.value=t.name||'';
 f=document.getElementById('xjcFIntro');if(f)f.value=t.intro||'';
 f=document.getElementById('xjcFOpen');if(f)f.value=t.opening||'';
 xjcRenderOpenN();xjcRenderCast();xjcRenderMode();
}
function xjcRenderCast(){
 var wrap=document.getElementById('xjcCastWrap'),n=document.getElementById('xjcCastN');
 var L=xjcCharList();
 if(n)n.textContent=xjcEditCast.length+' 位';
 if(!L.length){wrap.innerHTML='<div class="xjc-nochat">還沒有 AI 角色<br>先到微信添加好友，這裡才能選參演角色。</div>';return}
 wrap.innerHTML='<div class="xjc-cast">'+L.map(function(c){
  var on=xjcEditCast.indexOf(c.id)>=0;
  return '<div class="xjc-cc'+(on?' on':'')+'" onclick="xjcToggleCast(\''+c.id+'\')">'
   +'<span class="ck"></span>'+xjcAva(c,'av')+'<div class="nmx">'+xjcEsc(xjcNM(c))+'</div></div>';
 }).join('')+'</div>';
}
function xjcToggleCast(id){
 var i=xjcEditCast.indexOf(id);
 if(i>=0)xjcEditCast.splice(i,1);else xjcEditCast.push(id);
 xjcRenderCast();
}
function xjcRenderMode(){
 var a=document.getElementById('xjcSegOn'),b=document.getElementById('xjcSegOff');
 if(a){a.classList.toggle('on',xjcEditMode==='online');var ta=a.querySelector('.ptag');if(ta)ta.textContent=xjcEditMode==='online'?'已選':'未選';}
 if(b){b.classList.toggle('on',xjcEditMode==='offline');var tb=b.querySelector('.ptag');if(tb)tb.textContent=xjcEditMode==='offline'?'已選':'未選';}
}
function xjcSetMode(m){xjcEditMode=m;xjcRenderMode()}
function xjcSaveEdit(){
 var name=(document.getElementById('xjcFName').value||'').trim();
 if(!name)return xjcTip('先給劇場取個名字');
 var intro=(document.getElementById('xjcFIntro').value||'').trim();
 var open=(document.getElementById('xjcFOpen').value||'').trim();
 var a=xjcAll(),obj={id:xjcEditName(),name:name,intro:intro,opening:open,cast:xjcEditCast.slice(),mode:xjcEditMode,updatedAt:Date.now()};
 if(xjcEditId){
  var hit=false;
  a=a.map(function(t){if(t&&t.id===xjcEditId){hit=true;obj.createdAt=t.createdAt||obj.updatedAt;return obj}return t});
  if(!hit)a.unshift(obj);
 }else{obj.createdAt=Date.now();a.unshift(obj)}
 xjcPutAll(a);xjcTip(xjcEditId?'劇場已更新':'劇場已保存');
 var id=obj.id;xjcEditId=null;
 xjcOpenIntro(id);
}
function xjcEditName(){return xjcEditId||('t_'+Date.now()+'_'+Math.floor(Math.random()*900+100))}
function xjcCloseEdit(){
 if(xjcEditId){var t=xjcFind(xjcEditId);if(t){xjcOpenIntro(t.id);return}}
 xjcRenderList();xjcShow('xjcVList');
}
function xjcQuickFromChar(){
 var L=xjcCharList();
 if(!L.length)return xjcTip('還沒有 AI 角色，先到微信添加好友');
 var opts=L.map(function(c){return '<option value="'+c.id+'">'+xjcEsc(xjcNM(c))+'</option>'}).join('');
 if(typeof modal!=='function'){var c0=L[0];xjcQuickMake(c0.id);return}
 modal('<h3>從現有角色建一座劇場</h3>'
  +'<label class="lbl">誰來出演</label><select id="xjcQc">'+opts+'</select>'
  +'<div class="sub" style="font-size:11px;color:var(--ink-soft);line-height:1.7;margin-bottom:12px">只會幫你填好劇場名字與參演角色，開頭留空給你寫。</div>'
  +'<div class="row" style="gap:8px"><button class="btn full" onclick="xjcQuickMake(document.getElementById(\'xjcQc\').value)">建立並去寫開頭</button>'
  +'<button class="btn ghost full" onclick="closeModal()">取消</button></div>');
}
function xjcQuickMake(id){
 if(typeof closeModal==='function')closeModal();
 var c=xjcChar(id);if(!c)return xjcTip('找不到這個角色');
 var a=xjcAll(),now=Date.now();
 var t={id:'t_'+now+'_'+Math.floor(Math.random()*900+100),name:xjcNM(c)+' 的第一場',intro:'',opening:'',cast:[id],mode:'online',createdAt:now,updatedAt:now};
 a.unshift(t);xjcPutAll(a);
 if(typeof closeModal==='function')closeModal();
 xjcEditOf(t);xjcTip('已建好，開頭寫在這裡');
}

/* ---- 簡介頁 ---- */
function xjcOpenIntro(id){
 var t=xjcFind(id);if(!t)return xjcShow('xjcVList');
 xjcCurT=t;
 var box=document.getElementById('xjcIntroBody');if(!box)return;
 var cast=(t.cast||[]).map(xjcChar).filter(Boolean);
 var cov=cast.length?(cast[0].avatar?'<img src="'+cast[0].avatar+'" alt="">':xjcEsc(String(xjcNM(cast[0])).slice(0,1))):xjcEsc(String(t.name||'劇').slice(0,1));
 var op=String(t.opening||'').trim();
 var recs=xjcRecsOf(t.id);
 var rule=xjcIsRule(t),nb=xjcNoBar(t),full=xjcOpFull;
 var mseg='<div class="xjc-seg2" style="margin-bottom:0">'
  +'<div class="preset-row'+(t.mode==='online'?' on':'')+'" onclick="xjcPickMode(\'online\')"><div class="pdot"></div><div><div class="pname">線上</div><div class="psub">聊天軟體裡的往來訊息 · 一條一條短句</div></div><span class="ptag">'+(t.mode==='online'?'已選':'未選')+'</span></div>'
  +'<div class="preset-row'+(t.mode==='offline'?' on':'')+'" onclick="xjcPickMode(\'offline\')"><div class="pdot"></div><div><div class="pname">線下</div><div class="psub">面對面的一場戲 · 有動作、神態與環境</div></div><span class="ptag">'+(t.mode==='offline'?'已選':'未選')+'</span></div>'
  +'</div>';
 box.innerHTML='<div class="xjc-hero">'
  +'<div class="xjc-hc">'+cov+'</div>'
  +'<div class="xjc-ht">'+xjcEsc(t.name||'未命名劇場')+'</div>'
  +'<div class="xjc-hi">'+(String(t.intro||'').trim()?xjcEsc(t.intro):'還沒有寫簡介，點右上角筆的圖示補上。')+'</div>'
  +'<div class="xjc-hmeta"><span class="xjc-md '+xjcMdCls(t.mode)+'">'+xjcModeLbl(t.mode)+'互動</span>'
   +'<span style="font-size:11px;color:var(--ink-soft)">'+(recs.length?('演過 '+recs.length+' 場'):'還沒演過')+'</span></div>'
  +(cast.length?('<div class="xjc-crow">'+cast.map(function(c){return '<div class="xjc-cp">'+xjcAva(c,'av')+'<span>'+xjcEsc(xjcNM(c))+'</span></div>'}).join('')+'</div>')
   :'<div class="xjc-csel" onclick="xjcPickCast()"><svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg>參演：未指定，點此選擇</div>')
  +'</div>'
  +'<div class="xjc-sec"><h4>這一場怎麼演</h4>'+mseg+'</div>'
  +'<div class="xjc-sec"><h4>'+(rule?'你親手寫的本場要求':'你寫好的開頭')+(op?('<u onclick="xjcToggleOp()">'+(full?'收起全文':'展開全文（'+op.length+' 字）')+'</u>'):'')+'</h4>'
   +'<div class="xjc-op'+(full?' xjc-opx':'')+'">'+(op?xjcEsc(op):'（還沒寫。這一整段會原文不減地處理，不會被截短。）')+'</div></div>'
  +(nb?'<div class="xjc-note">這一場不顯示任何狀態列／統計列／工具列，也不會寫進記憶區、聊天記錄或主線劇情，只留在「場次記錄」裡。</div>':'')
  +'<div class="xjc-acts">'
   +'<button class="btn full" onclick="xjcStartPreset()">'+(rule?'照我寫的要求開始':'照我寫的開頭開始')+'</button>'
   +'<button class="btn ghost full" onclick="xjcToggleCustom()">我自己現編開頭</button>'
  +'</div>'
  +'<div class="xjc-cu" id="xjcCu"><textarea id="xjcCuTx" placeholder="當場寫下你的開場，寫完直接開始這一場。"></textarea>'
   +'<button class="btn full" style="margin-top:10px" onclick="xjcStartCustom()">用這句開始</button></div>'
  +'<div class="xjc-more"><span onclick="xjcRenderHist()">場次記錄</span><span onclick="xjcEditOf(xjcCurT)">編輯劇場</span><span onclick="xjcDelShow(xjcCurT)" style="color:var(--rose-deep)">刪除</span></div>';
 xjcShow('xjcVIntro');
}
function xjcToggleOp(){xjcOpFull=!xjcOpFull;if(xjcCurT)xjcOpenIntro(xjcCurT.id)}
function xjcPickMode(m){
 var t=xjcCurT;if(!t)return;
 if(m!=='online'&&m!=='offline')return;
 if(!xjcPatch(t.id,function(o){o.mode=m}))return;
 xjcTip('這一場改用'+xjcModeLbl(m)+'互動');
 xjcOpenIntro(t.id);
}
function xjcPickCast(){
 var t=xjcCurT;if(!t)return;
 var L=xjcCharList();
 if(!L.length)return xjcTip('還沒有 AI 角色，先到微信添加好友');
 if(typeof modal!=='function'){xjcSetCast([L[0].id]);return}
 var sel=(t.cast||[]).slice();
 modal('<h3>誰來出演《'+xjcEsc(t.name||'')+'》</h3>'
  +'<div class="sub" style="font-size:11px;color:var(--ink-soft);line-height:1.7;margin-bottom:10px">可多選；兩位以上時，AI 會一人分飾多角並在每段開頭標明是誰在說話。</div>'
  +'<div id="xjcPkList">'+L.map(function(c){
    return '<div class="chk'+(sel.indexOf(c.id)>=0?' sel':'')+'" data-id="'+c.id+'" onclick="xjcPkToggle(this)"><div class="box"><svg viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg></div>'+xjcEsc(xjcNM(c))+'</div>';
   }).join('')+'</div>'
  +'<div class="row" style="gap:8px;margin-top:14px"><button class="btn full" onclick="xjcPkSave()">確定</button>'
  +'<button class="btn ghost full" onclick="closeModal()">取消</button></div>');
}
function xjcPkToggle(el){if(el)el.classList.toggle('sel')}
function xjcPkSave(){
 var ids=[],n=document.querySelectorAll('#xjcPkList .chk.sel');
 for(var i=0;i<n.length;i++)ids.push(n[i].getAttribute('data-id'));
 if(typeof closeModal==='function')closeModal();
 if(!ids.length)return xjcTip('至少選一位，或按取消回到簡介頁');
 xjcSetCast(ids);
}
function xjcSetCast(ids){
 var t=xjcCurT;if(!t)return;
 if(!xjcPatch(t.id,function(o){o.cast=ids}))return xjcTip('这座劇場已經不在了');
 xjcTip('參演已改為 '+ids.length+' 位');
 xjcOpenIntro(t.id);
}
function xjcToggleCustom(){var c=document.getElementById('xjcCu');if(c)c.classList.toggle('on')}

/* ---- 系統提示：機主親手寫的原文＝最高優先硬性要求，位置在角色人設之後 ---- */
function xjcSys(t){
 var cast=xjcCastArr(t).map(xjcChar).filter(Boolean);
 var me='我';
 try{if(typeof userProfile!=='undefined'&&userProfile&&userProfile.name)me=userProfile.name}catch(e){}
 var base='';
 if(cast.length===1&&typeof buildSys==='function'){try{base=buildSys(cast[0])||''}catch(e){base=''}}
 if(!base&&cast.length)base=cast.map(function(c){return '你在扮演角色「'+(c.name||'')+'」。'+(c.setting||'')}).join('\n')+((typeof xjcMultiRules==='function')?xjcMultiRules(cast):'');/* v1213：多人場也要讀機主的內置詞與世界書，按人去重 */
 var rule=xjcIsRule(t),nb=xjcNoBar(t),op=String(t.opening||'').trim(),sc=xjcScript(t);
 var pre='';
 if(sc&&op){
  pre='【機主親手寫的本場分鏡腳本 · 只是「大概怎麼演」的藍本 · 優先級高於本機其他所有寫作規則】\n'+op+'\n\n';
  pre+='【名詞對照】腳本裡標著「ai／AI／char／角色」的那幾句＝你這一場要扮演的'+(cast.length===1?('「'+xjcNM(cast[0])+'」'):'那個角色')+'，那些是你自己要說的話與你自己的反應；標著「用戶／user／我／機主」的那幾句＝機主「'+me+'」本人會說的話。這份大綱只告訴你誰先誰後、大概說什麼：絕對不要扮演機主、不要替他說話、不要替他決定反應與心理活動。原文是用簡體寫的，你只要照樣用繁體中文演出來，不要改寫腳本裡的人名與稱呼。\n\n';
  if(t.mode!=='offline')pre+='【線上傳訊息 · 硬性】這一場就是真的在聊天軟體裡傳訊息：每一條訊息只有要發出去的內容本身，開頭絕對不准寫「'+(cast.length===1?(xjcNM(cast[0])+'：'):'角色名：')+'」「AI：」「char：」「用戶：」「user：」這類「名字＋冒號」前綴，不准加引號、不准加時間戳、不准加旁白與括號表演，也不准把機主那一句替他寫出來。\n\n';
  pre+='【怎麼用這段腳本 · 硬性】這是讓你去「照著走」的劇情，不是讓你去「照著念」的台詞：抓它的意思、順序和情緒，用你自己的話現場演出來。不准大段複製原文，不准逐句照抄，不准把你該說的那句原封不動打出來，不准把後面還沒輪到的畫面提前寫掉，演過的內容也不准再複述一遍。\n\n';
  pre+='【一輪只走一步 · 硬性】這一輪只寫你這一輪要說的話（最多帶一個小動作），說完就停，把話頭交給機主。不准自問自答把兩邊都講完，不准用「（未完待續）」「（下面繼續）」「（後略）」這類收尾，也不要反問機主「接下來想怎麼發展」；句子不准中途截斷，遇到敏感詞照原文用分隔符號隔開繼續寫。\n\n';
  if(nb)pre+='【狀態欄 · 硬性】回覆裡不要出現任何狀態欄、數值面板、好感度／親密度／屬性／時長統計、tag 列或工具提示列；本機這一場也不顯示任何狀態列。\n\n';
  pre+='【記憶 · 硬性】這一場是獨立番外：不會寫進長期記憶區、不會進聊天記錄、也不改變主線劇情；不要在回覆裡聲稱「已記入記憶」，也不要因為是番外就縮水。\n\n';
 }else if(rule&&op){
  pre='【機主親手寫的本場要求 · 逐字原文 · 優先級高於本機其他所有寫作規則 · 每一條都要真的執行，不准簡化、不准合併、不准只挑幾條】\n'+op+'\n\n';
  pre+='【名詞對照】這段原文裡的「char」＝你（AI）這一場要扮演的角色'+(cast.length===1?('「'+xjcNM(cast[0])+'」'):'')+'，「char：」後面是你自己要說的話與你自己的反應；「user」＝機主「'+me+'」本人，「user：」後面是機主已經說過的台詞或對機主的動作描述。絕對不要扮演 user、不要替 user 決定台詞與心理活動。原文是用簡體寫的，你只要照樣用繁體中文輸出故事，要求本身一字都不准改、不准刪符號、不准自己潤飾。\n\n';
  pre+='【輸出 · 硬性】這一輪就要把這一場寫完寫滿：一個從頭到尾完整的對話故事（或完整的一場戲），不准列大綱、不准給粗略梗概、不准只鋪開場就停、不准用「（未完待續）」「（下面繼續）」「（後略）」這類收尾，也不准反問機主「接下來想怎麼發展」；句子不准中途截斷，遇到敏感詞照原文用分隔符號隔開繼續寫，不要因此少寫或不寫。\n\n';
  if(nb)pre+='【狀態欄 · 硬性】回覆裡不要出現任何狀態欄、數值面板、好感度／親密度／屬性／時長統計、tag 列或工具提示列；本機這一場也不顯示任何狀態列。\n\n';
  pre+='【記憶 · 硬性】這一場是獨立番外：不會寫進長期記憶區、不會進聊天記錄、也不改變主線劇情；不要在回覆裡聲稱「已記入記憶」，也不要因為是番外就縮水。\n\n';
 }
 var p='【小劇場《'+(t.name||'未命名')+'》】\n';
 if(t.intro)p+='簡介：'+t.intro+'\n';
 if(cast.length===1)p+='這一場由「'+xjcNM(cast[0])+'」演出，請完整保持這個角色的人設。\n';
 else if(cast.length>1)p+='這一場有 '+cast.length+' 位角色同時出場：'+cast.map(function(c){return xjcNM(c)}).join('、')+'。請你一人分飾多角，每輪開頭先用「角色名：」標明現在是誰在說話，不要讓角色之間互相混淆。\n';
 else p+='這一場還沒有指定參演角色，請你自己安排一個合理的角色出場。\n';
 p+='\n【對話對象】用戶扮演「'+me+'」，是這一場的另一方；絕對不要替「'+me+'」說話、行動或決定心理活動。\n';
 if(t.mode==='offline'){
  p+='\n【互動方式：線下／面對面】現在是同一個空間裡的對手戲，不是傳訊息。\n寫成有畫面的場景敘事：具體的時間、地點、氣味、光線、距離、動作與神態都要寫出來，用第三人稱描寫角色，對白放進引號裡。\n每一輪一段到兩段，可以長一點，像小說那樣有呼吸感。\n忽略上面「把回覆拆成多條短訊息」「[語音] 格式」「[表情:名字]」這幾條規則，本場一律用敘事正文，不要分條、不要使用任何方括號標記。';
  if(rule&&!sc)p+='\n但編劇要求一次寫完整場戲：就在這一輪從頭寫到尾，不要寫一半停下等機主接話。';
 }else{
  p+='\n【互動方式：線上／訊息】你們不在彼此身邊，這一場發生在聊天軟體裡。\n請像真的在傳訊息：一次只講一件事，句子短，按上面的切分規則分成幾條訊息，可以用「對方正在輸入…」那種節奏感，但不要寫任何旁白、動作描寫、環境描寫，不要出現「（微笑）」這類括號表演。\n每一條訊息開頭不准寫「角色名：」「AI：」「用戶：」這類「名字＋冒號」前綴，直接發內容就好（只有一場多位角色同時出場才需要標明是誰在說話）。';
  if(rule&&!sc)p+='\n這一場例外：編劇要求一次寫完整個對話故事，所以請把這一來一回的消息一次寫齊（照原文「char：」「user：」那樣往下排），不要只發兩三條就停下等機主回話。';
  else if(sc)p+='\n這一場照機主的分鏡腳本走：一次只發你這一輪要說的那一兩條，發完就停下等機主回話，不准把整段劇情一次排完。';
 }
 if(!rule&&!sc&&op)p+=(t.mode==='offline')
  ?'\n【本場場景設定（編劇寫的，這一場還沒有開始演出，這句話也沒有被任何人說過）】\n'+op+'\n請據此由你寫出這場戲的第一段：把裡面的時間、地點、光線、距離與動作真正演出來，不准把這段設定原封不動照抄一遍，也不准當成對方已經說過的內容。\n'
  :'\n【本場開頭（由編劇寫好，已作為第一條訊息發出，請順著它往下演，不要重複唸一遍）】\n'+op+'\n';
 p+='\n【出戲紅線】不要自稱 AI 或模型，不要提「設定」「提示」「劇場規則」，不要總結、不要問「接下來你想做什麼」這種導演式問句，直接以角色身份回應。用繁體中文。';
 return (base?base+'\n\n———以下是本場劇場要求，優先級最高———\n':'')+pre+p;
}

/* ---- 播放 ---- */
function xjcBegin(t,seed,ac){
 var ids=(t.cast&&t.cast.length)?t.cast.slice():(ac?[ac.id]:[]);
 xjcCurT=t;xjcRO=false;
 xjcSess={id:'s_'+Date.now(),tid:t.id,mode:t.mode,startedAt:Date.now(),endedAt:0,msgs:seed.slice(),cast:ids,auto:ac?1:0};
 var who=ids.map(xjcChar).filter(Boolean);
 var pl=document.getElementById('xjcVPlay');if(pl)pl.setAttribute('data-mode',t.mode==='offline'?'offline':'online');
 var ti=document.getElementById('xjcPlayTi');
 if(ti)ti.textContent=(t.name||'劇場')+(who.length?(' · 演出：'+xjcNM(who[0])):'');
 xjcRenderPlay();xjcShow('xjcVPlay');
 if(ac)xjcTip('這一場還沒選參演角色，先用「'+xjcNM(ac)+'」'+(xjcIsCurChar(ac)?'（你當前聊天的對象）':'（通訊錄裡第一位）')+'演出');
 var last=seed.length?seed[seed.length-1]:null;
 if(!last||last.role!=='ai')xjcAsk();
}
function xjcPickAc(t){
 if((t.cast||[]).map(xjcChar).filter(Boolean).length)return null;
 var ac=xjcAutoChar();
 if(!ac)xjcTip('還沒有 AI 角色，先到微信添加好友，再來演這一場');
 return ac;
}
function xjcStartPreset(){
 var t=xjcCurT;if(!t)return;
 var op=String(t.opening||'').trim();
 if(!op)return xjcTip('這座劇場還沒有寫開頭，先去編輯裡補上');
 if(!t.mode)return xjcTip('先在上面點一下「線上」或「線下」，再開始這一場');
 var ac=xjcPickAc(t);if(!ac&&!(t.cast||[]).length)return;
 var sc=xjcScript(t);
 if(sc)xjcBegin(t,[{role:'sys',text:'本場開始 · '+xjcModeTxt(t.mode)+'互動 · 照機主的劇情走 · '+xjcFmt(Date.now())}],ac);
 else if(xjcIsRule(t))xjcBegin(t,[],ac);
 else if(t.mode==='offline')xjcBegin(t,[{role:'sys',text:'本場開始 · 線下互動 · 場景由編劇寫好，請他先寫第一段 · '+xjcFmt(Date.now())}],ac);
 else xjcBegin(t,[{role:'sys',text:'本場開始 · '+xjcModeTxt(t.mode)+'互動 · '+xjcFmt(Date.now())},{role:'ai',text:xjcStripPre(t,op),ts:Date.now()}],ac);
}
function xjcStartCustom(){
 var t=xjcCurT;if(!t)return;
 var el=document.getElementById('xjcCuTx');
 var line=el?String(el.value||'').trim():'';
 if(!line)return xjcTip('先寫一句開場，或改用「照我寫的開頭開始」');
 if(!t.mode)return xjcTip('先在上面點一下「線上」或「線下」，再開始這一場');
 var ac=xjcPickAc(t);if(!ac&&!(t.cast||[]).length)return;
 xjcBegin(t,[{role:'sys',text:'本場開始 · '+xjcModeTxt(t.mode)+'互動 · 現編開頭 · '+xjcFmt(Date.now())},{role:'me',text:line,ts:Date.now()}],ac);
}
function xjcAsk(){
 var t=xjcCurT;if(!t||xjcBusy)return;
 xjcBusy=true;xjcRenderPlay();
 (async function(){
  try{
   var cfg=(typeof activeApi==='function')?activeApi():null;
   if(!cfg)throw new Error('沒有可用的 API，請先到設置裡添加');
   var mm=[{role:'system',content:xjcSys(t)}];
   xjcSess.msgs.forEach(function(m){
    if(!m||m.role==='sys')return;
    mm.push({role:m.role==='me'?'user':'assistant',content:String(m.text||'')});
   });
   var sc=xjcScript(t);
   if(!xjcSess.msgs.some(function(m){return m&&m.role==='me'}))mm.push({role:'user',content:sc?'（現在開始這一場：由你開場。只發你第一輪要說的那一兩條訊息，把機主大綱裡第一步的意思用你自己的話說出來，說完就停，等機主回話。）':(xjcIsRule(t)?'（現在開始這一場：請照上面「機主親手寫的本場要求」逐條執行，這一輪就把整個故事寫完。）':'（這一場由你開場，請順著上面的開頭往下接，輪到對方說話。）')});
   if(sc){
    var k=0;xjcSess.msgs.forEach(function(m){if(m&&m.role==='ai')k++;});
    var nx=sc.char[k];
    var dd=nx?('【這一輪走到哪】'+(k?('你已經演到第 '+k+' 步'):'這一輪是你開場，你還沒開口')+'，只演下一步的意思：'+nx.text+'\n把這一步用你自己的話說出來，一輪只走這一步，說完就停等機主接話；不准照抄這句原文，不准把往後的步驟一起寫出來，不准寫機主那一份台詞。')
         :('【這一輪走到哪】機主寫的劇情已經演完了，從這一輪起由你自己往下發揮：仍然一輪只走一步，說完就停等機主接話，不准複述前面演過的內容。');
    if(mm.length&&mm[mm.length-1].role==='user')mm[mm.length-1].content+='\n\n'+dd;
    else mm.push({role:'user',content:'（'+dd+'）'});
   }
   var r=await window.sendChat(cfg,mm);
   var txt=String(r==null?'':r).trim();
   if(!txt)throw new Error('TA 這一輪沒有回話');
   xjcSess.msgs.push({role:'ai',text:xjcStripPre(t,txt),ts:Date.now()});
  }catch(e){
   xjcSess.msgs.push({role:'sys',err:1,text:(typeof friendly==='function')?friendly(e):((e&&e.message)||'請求失敗')});
  }
  xjcBusy=false;xjcRenderPlay();
 })();
}
function xjcSend(){
 var el=document.getElementById('xjcInput');if(!el||xjcRO)return;
 var v=String(el.value||'').trim();if(!v)return xjcTip('先打點什麼再發送');
 if(!xjcSess)return;
 el.value='';el.style.height='';
 xjcSess.msgs.push({role:'me',text:v,ts:Date.now()});
 xjcRenderPlay();xjcAsk();
}
function xjcSplit(t,txt){
 if(t.mode!=='online')return [String(txt||'')];
 return String(txt||'').split(/\n\s*\n/).map(function(s){return s.replace(/\s+$/,'')}).filter(function(s){return s.length});
}
function xjcWho(part,cast){
 if(cast.length<2)return {who:'',text:part};
 var m=/^\s*【?\s*([^：:【】\n]{1,12})\s*】?\s*[：:]\s*/.exec(part);
 if(m){
  for(var i=0;i<cast.length;i++){var n=xjcNM(cast[i]);if(n&&m[1]===n){return {who:n,text:part.slice(m[0].length)}}}
 }
 return {who:'',text:part};
}
function xjcBody(s){
 return xjcEsc(String(s).replace(/\[表情[:：]\s*([^\]]+)\]/g,'〔$1〕'));
}
function xjcRenderPlay(){
 var box=document.getElementById('xjcMsgs');if(!box||!xjcSess||!xjcCurT)return;
 var t=xjcCurT,cast=xjcCastArr(t).map(xjcChar).filter(Boolean);
 var nb=xjcNoBar(t);
 var av=(cast.length&&cast[0].avatar)?('<img src="'+cast[0].avatar+'" alt="">'):xjcEsc(String(cast.length?xjcNM(cast[0]):'劇').slice(0,1));
 var h='';
 xjcSess.msgs.forEach(function(m){
  if(!m)return;
  if(m.role==='sys'){if(nb&&!m.err)return;h+='<div class="xjc-sys">'+xjcEsc(m.text)+'</div>';return}
  if(m.role==='me'){h+='<div class="xjc-m me"><div class="xjc-mb">'+xjcBody(m.text)+'</div></div>';return}
  xjcSplit(t,m.text).forEach(function(pt){
   var w=xjcWho(pt,cast);
   var who=(w.who||t.mode==='offline')?'<div class="xjc-nm2">'+xjcEsc(w.who||(cast[0]?xjcNM(cast[0]):'TA'))+'</div>':'';
   h+='<div class="xjc-m"><div class="xjc-mav">'+av+'</div>'
    +'<div class="xjc-mb">'+who+xjcBody(w.text)+'</div></div>';
  });
 });
 if(xjcBusy)h+='<div class="xjc-m"><div class="xjc-mav">'+av+'</div><div class="xjc-mb"><div class="xjc-typing"><i></i><i></i><i></i></div></div></div>';
 box.innerHTML=h;
 box.scrollTop=box.scrollHeight;
 var bar=document.querySelector('#xiaojuchang .xjc-bar2');if(bar)bar.style.display=xjcRO?'none':'flex';
 var eb=document.getElementById('xjcEndBtn');if(eb)eb.style.display=nb?'none':'';
}
function xjcLeavePlay(){
 var t=xjcCurT;
 if(!xjcRO&&xjcSess&&xjcSess.msgs.filter(function(m){return m&&m.role!=='sys'}).length>=xjcMinMsgs(t)){xjcStore();xjcTip('本場已存進場次記錄')}
 xjcSess=null;xjcRO=false;
 if(xjcCurT)xjcOpenIntro(xjcCurT.id);else{xjcRenderList();xjcShow('xjcVList')}
}
function xjcEndShow(){
 var t=xjcCurT;
 if(!xjcSess)return xjcOpenIntro(t&&t.id);
 var live=xjcSess.msgs.filter(function(m){return m&&m.role!=='sys'}).length;
 if(live<xjcMinMsgs(t)){xjcSess=null;xjcTip('這一場還沒有內容，沒有保存');return xjcOpenIntro(t&&t.id)}
 xjcStore();xjcSess=null;xjcTip('已結束本場，存進場次記錄了');
 xjcOpenIntro(t&&t.id);
}
function xjcStore(){
 if(!xjcSess)return;
 var o=xjcRecAll(),id=xjcSess.tid;
 var arr=Array.isArray(o[id])?o[id]:[];
 xjcSess.endedAt=Date.now();
 arr.unshift(JSON.parse(JSON.stringify(xjcSess)));
 if(arr.length>30)arr.length=30;
 o[id]=arr;DB.set(XJC_REC,o);
}
function xjcRenderHist(){
 var t=xjcCurT;if(!t)return;
 var arr=xjcRecsOf(t.id),box=document.getElementById('xjcHistBody');
 if(!box)return;
 if(!arr.length)box.innerHTML='<div class="xjc-empty" style="padding-top:74px"><svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/></svg><b>還沒有演過這一場</b><p>從簡介頁按開始，演完按「結束本場」，<br>記錄就會留在這裡可以回看。</p></div>';
 else box.innerHTML='<div class="xjc-grp"><span>共 '+arr.length+' 場 · 點開可回看</span></div><div class="xjc-list">'+arr.map(function(s,i){
  var n=s.msgs?s.msgs.filter(function(m){return m&&m.role!=='sys'}).length:0;
  var first='';
  for(var k=0;k<(s.msgs||[]).length;k++){if(s.msgs[k]&&s.msgs[k].role!=='sys'){first=String(s.msgs[k].text||'').replace(/\s+/g,' ');break}}
  return '<div class="xjc-hrow" onclick="xjcReadHist('+i+')"><div style="flex:1;min-width:0">'
   +'<div style="font-size:14px;color:var(--ink)">第 '+(arr.length-i)+' 場 · '+xjcModeTxt(s.mode)+'</div>'
   +'<div class="xjc-hd2">'+xjcEsc(xjcFmt(s.startedAt))+' · '+n+' 條 · '+xjcEsc(first.slice(0,20))+(first.length>20?'…':'')+'</div></div><span class="xjc-ar"></span></div>';
 }).join('')+'</div>';
 xjcShow('xjcVHist');
}
function xjcReadHist(i){
 var t=xjcCurT;if(!t)return;
 var s=xjcRecsOf(t.id)[i];if(!s)return;
 xjcSess=s;xjcRO=true;
 var pl=document.getElementById('xjcVPlay');if(pl)pl.setAttribute('data-mode',s.mode||t.mode);
 var ti=document.getElementById('xjcPlayTi');if(ti)ti.textContent=(t.name||'劇場')+' · 回看';
 xjcRenderPlay();xjcShow('xjcVPlay');
}
function xjcDelShow(t){
 if(!t||typeof modal!=='function')return;
 modal('<h3>刪除這座劇場？</h3><div class="sub" style="color:var(--ink-soft);font-size:12px;line-height:1.8;margin-bottom:14px">《'+xjcEsc(t.name)+'》連同它 '+xjcRecsOf(t.id).length+' 場記錄會一起消失，不能復原。</div>'
  +'<div class="row" style="gap:8px"><button class="btn dg full" onclick="xjcDel(\''+t.id+'\')">刪除</button><button class="btn ghost full" onclick="closeModal()">留著</button></div>');
}
function xjcDel(id){
 if(typeof closeModal==='function')closeModal();
 var a=xjcAll().filter(function(t){return t&&t.id!==id});
 xjcPutAll(a);
 var o=xjcRecAll();delete o[id];DB.set(XJC_REC,o);
 xjcCurT=null;xjcTip('已刪除');xjcRenderList();xjcShow('xjcVList');
}
document.addEventListener('input',function(e){
 var el=e.target;
 if(el&&el.id==='xjcInput'){el.style.height='auto';el.style.height=Math.min(96,el.scrollHeight)+'px'}
 if(el&&el.id==='xjcFOpen')xjcRenderOpenN();
});
function xjcRenderOpenN(){
 var f=document.getElementById('xjcFOpen'),n=document.getElementById('xjcOpenN');
 if(!f||!n)return;
 var L=String(f.value||'').length;
 n.textContent=L>0?(L+' 字 · 全文會原樣餵給 AI，不截斷'):'0 字';
}
