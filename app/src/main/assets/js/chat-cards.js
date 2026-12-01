
/* ===== AI 可主動發的組件：昨日来信 / iPhone5 朋友圈 / QQ秀 ===== */
var CX_LABEL={letter:'昨日来信（一封信）',iphone:'iPhone5 朋友圈（他自己的手機）',qq:'QQ秀（他的千禧QQ視窗，能换装能开特效）'};
var CX_G={letter:'CXLetter',iphone:'CXI5',qq:'CXQQ'};
var CX_ORDER=['letter','iphone','qq'];
function cxApi(k){var g=CX_G[k];return (g&&window[g])?window[g]:null;}
function cxKinds(c){
 c=c||cur; var out=[];
 if(!c)return out;
 if(String(DB.get('cardSend','1'))==='0')return out;
 var k=c.cardKinds||{letter:1,iphone:1,qq:1};
 CX_ORDER.forEach(function(x){if(k[x]!==0&&k[x]!==false&&k[x]!=='0'&&cxApi(x))out.push(x);});
 return out;
}
var CX_RE=/\[組件[:：]\s*(letter|iphone|qq)\s*\]([\s\S]*?)\[\/組件\]/gi;

/* ===== v1201：組件閘門——手機只在「他要把朋友圈給你看」時才拿出來 ===== */
function cxLastUserText(c){
 try{
  var ms=(c&&c.msgs)||[],i;
  for(i=ms.length-1;i>=0;i--){
   if(!ms[i]||ms[i].role!=='u')continue;
   var t=ms[i].content;
   t=(typeof t==='string')?t:String((t&&t.content!=null)?t.content:((t&&(t.title||t.note||t.text))||''));
   t=t.replace(/\[組件[\s\S]*?\[\/組件\]/g,' ').trim();
   if(t)return t.slice(0,400);
  }
  return '';
 }catch(e){return '';}
}
function cxRecentCardCount(c){
 try{
  var ms=(c&&c.msgs)||[],n=0,i;
  for(i=ms.length-1;i>=0&&i>ms.length-14;i--){if(ms[i]&&ms[i].role==='a'&&ms[i].type==='card')n++;}
  return n;
 }catch(e){return 0;}
}
var CX_ASK_RE=/(手機|朋友圈|動態|截圖|截屏|看看你|給你看看|給我看|發給我|傳給我|組件|來信|那封信|qq|QQ)/;
var CX_SELF_MENTION=/(手機|朋友圈|動態|剛發|上面那條|我發了)/;
function cxGate(c,parts,txt){
 try{
  if(!Array.isArray(parts))return parts;
  var hasCard=false,i;
  for(i=0;i<parts.length;i++)if(parts[i]&&parts[i].type==='card')hasCard=true;
  if(!hasCard)return parts;
  var ask=CX_ASK_RE.test(cxLastUserText(c));
  var about=CX_SELF_MENTION.test(String(txt||''));
  var recent=cxRecentCardCount(c);
  var kept=0,out=[];
  for(i=0;i<parts.length;i++){
   var p=parts[i];
   if(!p||p.type!=='card'){out.push(p);continue;}
   var k=String(p.kind||'').toLowerCase();
   var ok=ask||(k==='iphone'&&about&&recent===0&&Math.random()<0.5);
   if(ok&&kept<1){kept++;out.push(p);}
  }
  return out;
 }catch(e2){return parts;}
}
function cxJson(t){
 var d=null;
 try{ if(typeof parseJsonLoose==='function')d=parseJsonLoose(t); else d=JSON.parse(t); }catch(e){}
 if(!d||typeof d!=='object'||Array.isArray(d))d={raw:String(t||'').slice(0,600)};
 return d;
}
function cxSplit(t){
 t=String(t==null?'':t);
 var cards=[],clean='',last=0,m;
 CX_RE.lastIndex=0;
 while((m=CX_RE.exec(t))!==null){
  clean+=t.slice(last,m.index); last=CX_RE.lastIndex;
  var k=String(m[1]).toLowerCase();
  var d=cxJson(m[2]); d.__k=k;
  cards.push({kind:k,data:d});
 }
 clean+=t.slice(last);
 clean=clean.replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
 return {clean:clean,cards:cards};
}
function cxStrip(t){
 try{return String(t||'').replace(CX_RE,function(m,k){return '[我剛發了一張'+(CX_LABEL[k]||'組件')+'給你]';});}catch(e){return String(t||'');}
}
function cxCardHtml(k,d){
 var A=cxApi(k);
 if(!A||typeof A.build!=='function')return '<div class="cx-slot"><div class="cx-miss">這個組件還沒有裝進本機。</div></div>';
 /* iPhone 卡＝AI 自己的手機：頭像／名字／壁紙／密碼一律由宿主補，AI 填的一律作廢 */
 if(k==='iphone'&&typeof cxI5Bind==='function')d=cxI5Bind(d);
 var h='';
 try{h=String(A.build(d||{})||'');}catch(e){h='';}
 if(!h||h.length<20)return '<div class="cx-slot"><div class="cx-miss">組件內容讀取失敗。</div></div>';
 return '<div class="cx-slot" data-cx="'+k+'">'+h+'</div>';
}
function cxInline(t){
 var sp=cxSplit(t),h=esc(sp.clean);
 sp.cards.forEach(function(c){h+=cxCardHtml(c.kind,c.data);});
 return h;
}
function cxScan(root){
 try{
  var B=root&&root.querySelectorAll?root:document;
  var ns=B.querySelectorAll('.cx-slot:not([data-cxgo])'),i;
  for(i=0;i<ns.length;i++){
   var n=ns[i]; n.setAttribute('data-cxgo','1');
   var A=cxApi(n.getAttribute('data-cx'));
   if(A&&typeof A.init==='function'){try{A.init(n);}catch(e){}}
   cxFit(n);
  }
 }catch(e){}
}
/* iPhone5 手機身是死寬 300，氣泡窄的時候整張會溢出：就地縮放塞回去 */
function cxFit(n){
 try{
  if(!n)return;
  var ph=n.querySelector('.cen_mini_phone');
  if(!ph||ph.classList.contains('cen-mode-feed'))return;
  var av=Math.floor(n.getBoundingClientRect().width)||300;
  var z=Math.min(1,(av-1)/300);
  if(z>0.999){n.style.zoom='';n.style.height='';n.style.width='';n.style.overflow='';ph.style.transform='';ph.style.width='';ph.style.transformOrigin='';return;}
  if(window.CSS&&CSS.supports&&CSS.supports('zoom','0.8')){n.style.zoom=String(Math.round(z*1000)/1000);return;}
  n.style.width=Math.round(300*z)+'px';n.style.height=Math.round(ph.offsetHeight*z)+'px';n.style.overflow='hidden';
  ph.style.transformOrigin='left top';ph.style.transform='scale('+z+')';
 }catch(e){}
}
function cxRefitAll(){
 try{var ns=document.querySelectorAll('.cx-slot[data-cx="iphone"]'),i;for(i=0;i<ns.length;i++)cxFit(ns[i]);}catch(e){}
}
if(window.addEventListener){
 var cxRt=null;
 window.addEventListener('resize',function(){clearTimeout(cxRt);cxRt=setTimeout(cxRefitAll,220);});
}
function cxHarvest(c,parts){
 try{
  if(!c||!Array.isArray(parts))return;
  var now=Date.now(),add=0;
  var pick=function(a,d){for(var j=0;j<a.length;j++){var v=d[a[j]];if(typeof v==='string'&&v.trim())return v.trim().slice(0,40);}return '';};
  parts.forEach(function(p,i){
   if(!p||p.type!=='card')return;
   var d=p.content||{};
   var t='';
   var first=function(a){for(var q=0;q<a.length;q++){var v=d[a[q]];if(typeof v==='string'&&v.trim())return v.trim().split('\n')[0].slice(0,26);}return '';};
   if(p.kind==='letter')t='【來信】我寫了一封昨日来信給你：'+(pick(['title','subject','mail_title'],d)||first(['p1a','p1b','p2a','p3a'])||'未署名的信');
   else if(p.kind==='iphone')t='【朋友圈】我在自己的手機上發了一條動態：'+(first(['post_1_text','post_2_text','post_3_text','text','caption'])||'我的朋友圈');
   else t='【QQ秀】我給你看了我的造型：'+(pick(['outfit_name','name','title'],d)||first(['outfit_desc','desc'])||'新造型');
   memEnsure(c);
   if((c.memories||[]).slice(-10).some(function(x){return x&&x.text===t;}))return;
   c.memories.push({id:'mc'+now+i,text:t,type:'card',at:now}); add++;
  });
  if(add)save();
 }catch(e){}
}
var CX_BRIEF={
 iphone:['owner_name','lock_hint','signature','post_count','post_1_author','post_1_text','post_1_time','post_1_location','post_1_likes','post_1_comments','post_2_author','post_2_text','post_2_time','post_2_likes','post_2_comments'],
 qq:['gender','title','sig','look','bg','wear','fx','log']
};
var CX_NOTE={
 iphone:'★ 先讀這條：這張卡是【你自己的 iPhone、你自己的朋友圈】，不是對方的截圖。'
 +'右下角那顆大頭像＝你的頭像、旁邊的名字＝你的名字、鎖屏壁紙與朋友圈封面＝你的桌布、解鎖碼由系統保管——'
 +'這五樣系統會自動填好，你不要填，填了也無效（owner_name／owner_avatar／cover_img／wall／pwd／mode／unlocked 全部忽略）。'
 +'貼文是【你自己發的】：寫你今天做了什麼、吃了什麼、在煩什麼，一律你的第一人稱；'
 +'不要把用戶的事跡寫成你的貼文，用戶只出現在「按讚名單」與「留言」裡（還有別的角色）。'
 +'★發文者只准出現兩種人：你自己，或別的角色的名字。post_N_author 要嘛留空（留空＝你自己），要嘛填另一個角色的名字；'
 +'絕對不准填「我」「本人」「自己」「本尊」「AI」「你的名字＋符號或綽號變體」這類東西——那樣的結果是你的手機裡會多出第二個跟你同名的人在自己按自己讚，非常怪。想讓自己發動態就留空。',
 letter:'',qq:''
};
function cxFieldsText(k){
 var A=cxApi(k); var f=A&&A.fields;
 if(!Array.isArray(f)||!f.length)return '';
 var pub=f.filter(function(x){return !x.priv;});   /* priv:1 ＝ 宿主專用，不進 prompt */
 var br=CX_BRIEF[k];
 var list=br?pub.filter(function(x){return br.indexOf(x.k)>=0;}):pub;
 var rest=br?pub.filter(function(x){return br.indexOf(x.k)<0;}):[];
 var s=(CX_NOTE[k]?CX_NOTE[k]+'\n\n':'')+'JSON 欄位（都可選，沒填的走預設；值一律繁體中文）：\n'+list.map(function(x){return '· '+x.k+'：'+String(x.d||'');}).join('\n');
 if(rest.length)s+='\n也可以再加：'+rest.map(function(x){return x.k;}).join('、');
 return s;
}
function cxPrompt(c){
 var ks=cxKinds(c);
 if(!ks.length)return '';
 var s='\n\n【主動發組件·硬性】你可以隨時在回覆裡附一個「組件」，像傳一封信或一張截圖給對方看。格式必須是：\n[組件:kind]\n{ 合法 JSON }\n[/組件]\nkind 只能從 '+ks.join('、')+' 裡選；JSON 用雙引號、不要包 ``` 代碼塊、不要寫註解；一次回覆最多一個組件，放在正文最後面、前面空一行；正文裡不要再抄一遍 JSON 的內容。';
 ks.forEach(function(k){var t=cxFieldsText(k);if(t)s+='\n\n＜'+CX_LABEL[k]+'＞\n'+t;});
 s+='\n\n【發不發·硬性·先讀這條】這些組件是你自己的私物，預設一律不發。只有下面兩種情況才准發：'
  +'\n① 對方開口要看——說了「手機給我看」「你朋友圈在發什麼」「截圖給我看」「發個組件」「昨日的信呢」這類話；'
  +'\n② 你這次確實非那個畫面不可、不用就講不清楚（例如你剛在手機上打了東西要給對方看）。'
  +'\n除此之外——包括「想主動分享生活」「深夜」「節日」「情緒升高」「對方問你近況」——全都不要發，老老實實打字講就好。'
  +'\n另外：一次回覆最多一個；上一則你才發過組件的話，這一則絕對不發，起碼隔三則再說；同一種組件不准連發。'
  +'\n發了之後正文只要一句自然的話（例：「喏，拿去看」），不准解釋這是組件、不准把 JSON 再抄一遍。'
  +'\n【補丁·硬性】letter 與 qq 這兩種只有對方親口要過（「把那封信給我」「看看你QQ」）才准發，其餘情況一個都不准；iphone 只在你要把朋友圈攤開給對方看、或你手機上剛發生的事非給對方看不可時才發。他的手機裡本來就住著別的朋友：系統會自動補上其他人的動態，那部分不用你填、你也不准說「我幫你填了」這種話。';

 return s;
}
function renderCardSetting(){
 var gt=document.getElementById('cxGlobalTg'); if(gt)gt.classList.toggle('on',cxGlobalOn());
 var box=document.getElementById('cxSeg'); if(!box||!cur)return;
 var on=cxKinds(cur);
 box.innerHTML=CX_ORDER.map(function(k){
  var has=!!cxApi(k);
  var kk=cur.cardKinds||(cur.cardKinds={letter:1,iphone:1,qq:1});
  var isOn=kk[k]!==0&&kk[k]!==false&&kk[k]!=='0';
  return '<div class="mem-btn '+(isOn&&has?'on':'')+'" '+(has?'':'style="opacity:.4"')+' onclick="cxToggle(\''+k+'\')">'+CX_LABEL[k].split('（')[0]+(has?'':'（未裝）')+'</div>';
 }).join('');
 var tip=document.getElementById('cxSegTip');
 if(tip)tip.textContent=(!cxGlobalOn())
  ?'全域開關已關閉：現在所有 AI 都不會發組件，把上面那個開關打開即可。'
  :(on.length?('目前這位 AI 可以發 '+on.length+' 種：'+on.map(function(k){return CX_LABEL[k].split('（')[0];}).join('、')+'。它會在覺得該發的時候自己發，發過的東西會自動寫進長期記憶。'):'一個都沒開：這位 AI 不會主動發組件。');
 try{cxI5Render();}catch(e){}
}
function cxGlobalOn(){return String(DB.get('cardSend','1'))!=='0';}
function cxToggleGlobal(){
 DB.set('cardSend',cxGlobalOn()?'0':'1');
 renderCardSetting();
 toast(cxGlobalOn()?'已全域允許 AI 發組件':'已全域關閉 AI 發組件');
}
function cxToggle(k){
 if(!cur)return;
 if(!cxApi(k))return toast('這個組件還沒有裝進本機');
 if(!cur.cardKinds)cur.cardKinds={letter:1,iphone:1,qq:1};
 cur.cardKinds[k]=(cur.cardKinds[k]===0||cur.cardKinds[k]===false||cur.cardKinds[k]==='0')?1:0;
 save(); renderCardSetting();
 toast(cur.cardKinds[k]?('已允許：'+CX_LABEL[k].split('（')[0]):('已關閉：'+CX_LABEL[k].split('（')[0]));
}

/* ===== iPhone5 朋友圈：這張卡是「AI 自己的手機」，資料一律宿主補 ===== */
/* 自稱或名字變體 → 空字串（= 你自己）；真的別的角色的名字才留著 */
function cxI5NormName(v,owner){
 var s=String(v==null?'':v).trim();
 if(!s)return '';
 if(/^(我|我自己|本人|本尊|自己|俺|咱|me|myself|i|char|{{char}}|ai|role)$/i.test(s))return '';
 var norm=function(x){return String(x||'').toLowerCase().replace(/[\s·・.\-_~～()（）【】\[\]"'“”‘’]/g,'').replace(/(本人|自己|的助理|assistant|bot)$/,'');};
 var n=norm(s),o=norm(owner);
 if(!o)return s;
 if(n===o)return '';
 if(n.length>=2&&o.length>=2&&(o.indexOf(n)>=0||n.indexOf(o)>=0))return '';
 return s;
}
var CX_I5_FRAMES=' gold sakura neon film star ink candy leaf wave ';
/* 壁紙來源：自己設的 i5Wall → 查手機桌布 pcdBg → 依角色 id 穩定哈希出的漸層 */
function cxI5Wall(c){
 var w=String((c&&(c.i5Wall||c.pcdBg))||'').trim();
 if(/^data:image\//i.test(w))return {img:w};
 var key=String((c&&(c.id||c.name))||'x'),h=0;
 for(var q=0;q<key.length;q++)h=(h*31+key.charCodeAt(q))>>>0;
 var a=h%360,b=(a+40)%360,d=(a+300)%360;
 return {bg:'linear-gradient(160deg,hsl('+a+',36%,20%) 0%,hsl('+b+',44%,40%) 52%,hsl('+d+',58%,64%) 100%)'};
}
function cxI5Bind(d){
 try{
  var c=(typeof cur!=='undefined'&&cur)?cur:null;
  var o=(d&&typeof d==='object'&&!Array.isArray(d))?Object.assign({},d):{};
  /* 出廠設定：整臺手機 + 進場鎖屏（AI 寫的 mode/unlocked/pwd 一律蓋掉） */
  o.mode='phone';
  o.unlocked=(String(c&&c.i5Lock!=null?c.i5Lock:'1')==='0');
  var p=String((c&&c.i5Pwd)||'').replace(/[^0-9]/g,'');
  o.pwd=(p.length===4)?p:'1234';
  o.owner_name=String((c&&(c.remark||c.name))||'').trim().slice(0,8);
  var av=String((c&&c.avatar)||'').trim();
  if(/^data:image\//i.test(av))o.owner_avatar=av; else delete o.owner_avatar;
  var f=String((c&&c.avatarFrame)||'');
  o.owner_frame=(CX_I5_FRAMES.indexOf(' '+f+' ')>=0)?('af-'+f):'';
  var w=cxI5Wall(c);
  if(w.img){o.wall_img=w.img;delete o.wall_bg;if(!/^data:image\//i.test(String(o.cover_img||'')))o.cover_img=w.img;}
  else{o.wall_bg=w.bg;o.cover_bg=w.bg;delete o.wall_img;delete o.cover_img;}
   try{o.human_name=String((typeof userProfile!=='undefined'&&userProfile&&userProfile.name)||'').trim().slice(0,10);}catch(e){}
  try{ if(Array.isArray(o.posts))o.posts.forEach(function(pp){if(pp&&pp.author!=null)pp.author=cxI5NormName(pp.author,String((c&&(c.remark||c.name))||''));}); }catch(eQ){}
  try{ if(String((typeof DB!=='undefined'&&DB.get&&DB.get('cardFeed','1'))||'1')!=='0') cxI5FillFriends(o,c); }catch(eF){}
  /* 槽位被複製到 6 則：AI 只寫一兩則時要自己報數量，否則範本示範文字會一起畫出來 */
  try{ if(o.post_count==null||String(o.post_count)===''){var _u=0;for(var _z=1;_z<=8;_z++)if(String(o['post_'+_z+'_text']||'').trim())_u=_z; try{if(Array.isArray(o.posts))_u=Math.max(_u,Math.min(o.posts.length,8));}catch(eA){} o.post_count=_u||1;} }catch(eU){}
  /* 發文者收斂：自稱／名字變體一律當成「你自己」（留空 → 元件自動填 owner），杜絕手機裡出現兩個 AI */
  for(var _q=1;_q<=6;_q++){
   var _ak='post_'+_q+'_author';
   if(o[_ak]!==undefined)o[_ak]=cxI5NormName(o[_ak],o.owner_name);
  }
  return o;
 }catch(e){return d;}
}
function cxI5Render(){
 var box=document.getElementById('cxI5Set'); if(!box)return;
 if(!cxApi('iphone')||!cur){box.innerHTML='';box.style.display='none';return;}
 box.style.display='';
 var on=String(cur.i5Lock!=null?cur.i5Lock:'1')!=='0';
 var pwd=String(cur.i5Pwd||'1234');
 var w=String(cur.i5Wall||'');
 box.innerHTML=''
  +'<div style="font-size:12.5px;font-weight:700;margin-bottom:3px">iPhone 朋友圈 · 他的手機</div>'
  +'<div style="font-size:11px;color:var(--ink-soft);margin-bottom:10px">大頭像、名字、頭像框自動沿用這位 AI 的資料，不用設。壁紙沒設時會沿用他「查手機」的桌布，再沒有就自動配一張漸層。解鎖碼只有你在這裡改得動，AI 自己填的無效。</div>'
  +'<div class="row" style="justify-content:space-between;align-items:center;margin-bottom:12px">'
   +'<div><div style="font-size:12.5px;font-weight:600">進場先上鎖</div><div style="font-size:11px;color:var(--ink-soft)">關掉後他的手機直接展開朋友圈</div></div>'
   +'<div class="tg'+(on?' on':'')+'" onclick="cxI5ToggleLock()"><div class="kn"></div></div></div>'
  +'<div class="row" style="gap:8px;align-items:center;margin-bottom:12px">'
   +'<span style="font-size:12.5px;flex:0 0 auto">解鎖碼</span>'
   +'<input id="cxI5Pwd" inputmode="numeric" pattern="[0-9]*" maxlength="4" value="'+esc(pwd)+'" style="width:84px" oninput="cxI5SetPwd(this)">'
   +'<span style="font-size:11px;color:var(--ink-soft)">4 位數字，預設 1234</span></div>'
  +'<div class="row" style="gap:10px;align-items:center">'
   +'<div style="width:34px;height:58px;border-radius:8px;overflow:hidden;flex:0 0 auto;border:1px solid var(--line);background:#111">'
   +(w?'<img src="'+w+'" style="width:100%;height:100%;object-fit:cover;display:block">':'')+'</div>'
   +'<div style="flex:1;min-width:0">'
    +'<div class="row" style="gap:6px">'
     +'<button class="btn full ghost sm" onclick="document.getElementById(\'cxI5WallFile\').click()">'+(w?'換壁紙':'設壁紙')+'</button>'
     +'<button class="btn full ghost sm" onclick="cxI5ClearWall()">清除自訂壁紙</button></div>'
    +'<div style="font-size:10.5px;color:var(--ink-soft);margin-top:5px">'
     +(w?'已用自訂壁紙，朋友圈頂部封面會一起沿用它。'
        :(cur.pcdBg?'目前沿用他「查手機」的桌布。':'目前由系統自動配漸層壁紙。'))+'</div>'
   +'</div></div>'
  +'<input type="file" id="cxI5WallFile" accept="image/*" style="display:none" onchange="cxI5PickWall(this)">';
}

  /* ===== v1201：打開手機就是一個活的朋友圈——自動補上其他人發的動態 ===== */
  var I5_LINES=[
   '加班到現在，樓下便利貼的關東煮是我最後的溫柔。',
   '今天太陽很大，曬完被子整個房間都是新的。',
   '被學生氣到笑出聲，長大肯定沒我這麼有耐心。',
   '排了四十分鐘只為一杯，值得，別問我什麼口味。',
   '路況紅到發紫，在地鐵上把沒看完的劇補完了。',
   '半夜餓醒，這件事我不打算跟任何人道歉。',
   '開會開到忘記外面是白天還是晚上。',
   '買了一把傘，然後開始出太陽。',
   '跑完五公里，膝蓋在跟我談判。',
   '媽媽打的電話，內容是叫我早點睡。',
   '店裡換了新品，我還沒決定要不要原諒。',
   '今天什麼都沒做，但很累，這很合理。'
  ];
  function cxI5Seed(str){var h=0,t=String(str||'');for(var z=0;z<t.length;z++)h=(h*131+t.charCodeAt(z))>>>0;return h;}
  function cxI5Names(c){
   var out=[],i;
   try{if(typeof userProfile!=='undefined'&&userProfile&&userProfile.name)out.push(String(userProfile.name));}catch(e){}
   try{
    var list=(typeof chars!=='undefined'&&chars)?chars:[];
    for(i=0;i<list.length;i++){
     var nm=String((list[i]&&(list[i].remark||list[i].name))||'');
     if(nm&&out.indexOf(nm)<0)out.push(nm);
    }
   }catch(e2){}
   try{
    var mine=String((c&&(c.remark||c.name))||'');
    if(mine)out=out.filter(function(x){return x!==mine;});
   }catch(e3){}
   return out;
  }
  function cxI5FriendPosts(c){
   var out=[],i,pool=cxI5Names(c),mine=String((c&&(c.remark||c.name))||''),hu='';
   try{hu=String((typeof userProfile!=='undefined'&&userProfile&&userProfile.name)||'');}catch(e){}
   try{
    if(typeof moments!=='undefined'&&Array.isArray(moments)){
     for(i=0;i<moments.length&&out.length<5;i++){
      var m=moments[i];if(!m)continue;
      var a=String(m.authorName||'');
      if(!a||a===mine||a===hu)continue;
      out.push({author:a,av:m.authorAv||'',text:String(m.content||'').slice(0,60),
       time:(typeof gzTimeLabel==='function'?gzTimeLabel(m):(m.time||'1 天前')),
       image:(m.imgs&&m.imgs[0])||m.img||''});
     }
    }
   }catch(e2){}
   var day=new Date().getDate(),list=(typeof chars!=='undefined'&&chars)?chars:[];
   for(i=0;i<list.length&&out.length<5;i++){
    var x=list[i]||{};
    var nm=String(x.remark||x.name||'');
    if(!nm||nm===mine||nm===hu)continue;
    var dup=false;
    for(var q=0;q<out.length;q++)if(out[q].author===nm)dup=true;
    if(dup)continue;
    var h=cxI5Seed(nm+'#'+day);
    out.push({author:nm,av:x.avatar||'',text:I5_LINES[h%I5_LINES.length],
     time:['1 小時前','3 小時前','昨天','2 天前'][h%4],image:''});
   }
   var FB=['夜市阿隆','Yuki','林婆婆','陳師傅','小芙','阿哲'];
  for(i=0;i<FB.length&&out.length<5;i++){
   var fb=FB[i];if(fb===mine||fb===hu)continue;
   var dup2=false;
   for(var z2=0;z2<out.length;z2++)if(out[z2].author===fb)dup2=true;
   if(dup2)continue;
   var h3=cxI5Seed(fb+'#'+day);
   out.push({author:fb,av:'',text:I5_LINES[h3%I5_LINES.length],
    time:['40 分鐘前','2 小時前','昨天','3 天前'][h3%4],image:''});
  }
  for(i=0;i<out.length;i++){
    var h2=cxI5Seed(out[i].author+'|'+i);
    if(pool.length>1){
     out[i].likes=[pool[h2%pool.length],pool[(h2+3)%pool.length]].filter(function(v,j,ar){return ar.indexOf(v)===j;});
     var cm=pool[(h2+1)%pool.length];
     out[i].comments=[cm+'：'+['真的假的','我也去','哈哈辛苦了','照片借我當桌布'][h2%4]];
    }else{out[i].likes=[];out[i].comments=[];}
   }
   return out;
  }
  function cxI5FillFriends(o,c){
   var used=0,q;
   for(q=1;q<=8;q++)if(String(o['post_'+q+'_text']||'').trim())used=q;
   try{if(Array.isArray(o.posts))used=Math.max(used,Math.min(o.posts.length,6));}catch(eP){}
   var own=used||1,slot=own,fr=cxI5FriendPosts(c);
   for(q=0;q<fr.length&&slot<6;q++){
    slot++;
    var f=fr[q];
    o['post_'+slot+'_author']=f.author;
    o['post_'+slot+'_text']=f.text;
    o['post_'+slot+'_time']=f.time;
    if(f.av)o['post_'+slot+'_avatar']=f.av;
    if(f.image)o['post_'+slot+'_image']=f.image;
    if(f.likes&&f.likes.length)o['post_'+slot+'_likes']=f.likes;
    if(f.comments&&f.comments.length)o['post_'+slot+'_comments']=f.comments;
   }
   o.post_count=slot;
   return slot;
  }

function cxI5ToggleLock(){
 if(!cur)return;
 cur.i5Lock=(String(cur.i5Lock!=null?cur.i5Lock:'1')==='0')?1:0;
 save(); cxI5Render();
 try{renderMsgs();}catch(e){}
 toast(cur.i5Lock?'他的手機進場會先看到鎖屏':'他的手機不再上鎖');
}
function cxI5SetPwd(inp){
 if(!cur||!inp)return;
 var v=String(inp.value||'').replace(/[^0-9]/g,'').slice(0,4);
 inp.value=v;
 cur.i5Pwd=(v.length===4)?v:'1234';
 save();
}
function cxI5PickWall(inp){
 if(!cur)return;
 var f=inp.files&&inp.files[0]; if(!f)return;
 if(typeof compressHD!=='function'){toast('本機缺少圖片壓縮模組');return;}
 compressHD(f,720,function(d){cur.i5Wall=d;save();cxI5Render();try{renderMsgs();}catch(e){}toast('他的手機壁紙已換');});
 inp.value='';
}
function cxI5ClearWall(){
 if(!cur)return;
 cur.i5Wall=''; save(); cxI5Render();
 try{renderMsgs();}catch(e){}
 toast('已改回自動配壁紙');
}
