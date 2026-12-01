// ================= 朋友圈渲染 & 操作 =================
/* 朋友圈兩套皮：gz＝皮 A「原版·高透」、cen＝皮 B「IG 風」。
   舊存值 wx/ig 就地映射，不另做遷移；預設皮改成 gz（原版·高透）。 */
function momentSkinNow(){
 var v=DB.get('momentSkin','gz');
 if(v==='ig')v='cen';
 if(v==='wx')v='gz';
 return v==='cen'?'cen':'gz';
}
function toggleMomentSkin(){
 var nx=(momentSkinNow()==='cen')?'gz':'cen';
 DB.set('momentSkin',nx);
 try{renderMoments();}catch(e){}
 toast(nx==='cen'?'朋友圈：IG 風主頁':'朋友圈：原版·高透');
}
/* ===== v1201 真實時間戳：動態與貼文都記下發布時刻，標籤一律按此刻推算 ===== */
function tsPad(x){return (x<10?'0':'')+x;}
function tsOfObj(o){
 if(!o||typeof o!=='object')return 0;
 var t=Number(o.ts)||0;
 if(t>1e11)return Math.round(t);
 if(t>0)return Math.round(t*1000);
 var m=String(o.id||'').match(/(1\d{12})/);
 return m?Number(m[1]):0;
}
function agoLabel(ts,fallback){
 if(!ts)return String(fallback==null||fallback===''?'剛剛':fallback);
 var now=Date.now(),diff=Math.max(0,Math.round((now-ts)/60000));
 if(diff<1)return '剛剛';
 if(diff<60)return diff+' 分鐘前';
 if(diff<1440)return Math.floor(diff/60)+' 小時前';
 var a=new Date(ts),b=new Date();
 var days=Math.round((new Date(b.getFullYear(),b.getMonth(),b.getDate())-new Date(a.getFullYear(),a.getMonth(),a.getDate()))/86400000);
 if(days===1)return '昨天';
 if(days>1&&days<7)return days+' 天前';
 if(a.getFullYear()===b.getFullYear())return (a.getMonth()+1)+'月'+a.getDate()+'日';
 return a.getFullYear()+'/'+tsPad(a.getMonth()+1)+'/'+tsPad(a.getDate());
}
function clockOf(ts){var d=new Date(ts||Date.now());return tsPad(d.getHours())+':'+tsPad(d.getMinutes());}
function fullDateOf(ts){var d=new Date(ts||Date.now());return d.getFullYear()+'-'+tsPad(d.getMonth()+1)+'-'+tsPad(d.getDate())+' '+tsPad(d.getHours())+':'+tsPad(d.getMinutes());}
function xaTLabel(p){if(!p||typeof p!=='object')return String(p==null?'':p);return agoLabel(tsOfObj(p),p.time);}
function igTimeAgo(t){
 if(t&&typeof t==='object'){try{return agoLabel(tsOfObj(t),t.time);}catch(eT){return String(t.time||'剛剛');}}
 try{
  var s=String(t||'');
  var m0=s.match(/(\d{1,2}):(\d{2})/);
  if(!m0)return s||'剛剛';
  var now=new Date();
  var d=new Date(now.getFullYear(),now.getMonth(),now.getDate(),+m0[1],+m0[2],0);
  if(d.getTime()>now.getTime())d=new Date(d.getTime()-86400000);
  var diff=Math.max(0,Math.round((now-d)/60000));
  if(diff<1)return '剛剛';
  if(diff<60)return diff+' 分鐘前';
  if(diff<1440)return Math.floor(diff/60)+' 小時前';
  var dd=Math.floor(diff/1440);
  return dd===1?'昨天':dd+' 天前';
 }catch(e){return String(t||'');}
}
/* =============== 朋友圈雙皮渲染 ===============
   皮 A「原版·高透」→ Gz-*  （照 /tmp/fbatch/mq/ref.html）
   皮 B「IG 風」    → Cen-* （照 /tmp/fbatch/ig/ref.html，前綴大寫化避免跟本體機的 .cen-* 撞名）
   兩套都吃主檔真實資料：moments / chars / userProfile / favorites / DB('momentCover')。
   落庫只走一條路：直接寫 moments[]、chars[]、userProfile 再 save()（跟主檔 submitNewMoment、
   saveMomentEdit、onMomentMenuFav 同一條路），contenteditable 只做「寫回」不另開編輯入口。   */

/* 朋友圈總入口：依 skin 派給皮 A(Gz) 或皮 B(Cen)，函數名稱沿用主檔原有的 renderMoments() */
function renderMoments(){
  var wrap=document.getElementById('wxTabMoments');
  var skin=momentSkinNow();
  if(wrap){wrap.classList.toggle('gz-mode',skin==='gz');wrap.classList.toggle('cen-mode',skin==='cen');}
  var nameEl=document.getElementById('momentUserName');
  if(nameEl)nameEl.textContent=userProfile.name||'用戶';
  var avEl=document.getElementById('momentUserAv');
  if(avEl)avEl.innerHTML=userProfile.avatar?'<img src="'+userProfile.avatar+'">':esc(String(userProfile.name||'我').slice(0,1));
  var cover=document.getElementById('momentCover');
  if(cover){
    var cv=DB.get('momentCover','');
    cover.style.backgroundImage=cv?'url('+cv+')':(skin==='gz'?'linear-gradient(135deg,rgba(255,255,255,.10),rgba(255,255,255,.03))':'linear-gradient(135deg,#c9a2a0,#8a9a7c)');
    cover.style.backgroundSize='cover';
    cover.style.backgroundPosition='center center';
  }
  var L=document.getElementById('momentFeedList');if(!L)return;
  if(skin==='cen')CenRender(L);else GzRender(L);
}

/* --- 共用小工具 --- */
var GZ_IC_HEART='<svg viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>';
var GZ_IC_CMT='<svg viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>';
var GZ_IC_DEL='<svg viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>';
var GZ_IC_DOTS='<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="2"></circle><circle cx="12" cy="12" r="2"></circle><circle cx="19" cy="12" r="2"></circle></svg>';
function gzMeName(){return userProfile.name||'用戶';}
function gzImgs(m){return (m&&Array.isArray(m.imgs)&&m.imgs.length)?m.imgs:((m&&m.img)?[m.img]:[]);}
function gzTimeLabel(t){if(t&&typeof t==='object')return igTimeAgo(t);var s=String(t||'');return /\d{1,2}:\d{2}/.test(s)?igTimeAgo(s):(s||'剛剛');}
function gzAvInner(src,nm){return src?'<img src="'+src+'" alt="頭像">':esc(String(nm||'?').slice(0,1));}

/* --- 皮 A：原版·高透 --- */
function GzRender(L){
  if(!moments.length){L.innerHTML='<div class="Gz-empty">還沒有動態<br>點右上角相機發一條，或讓 AI 發一條</div>';return;}
  var me=gzMeName();
  L.innerHTML='<div class="Gz-feed-list">'+moments.map(function(mm,i){
    var nm=mm.authorName||me;
    var likes=mm.likes||[],cms=mm.comments||[],imgs=gzImgs(mm);
    var grid='';
    if(imgs.length)grid='<div class="Gz-media-grid'+(imgs.length===1?' Gz-single-img':'')+'">'+imgs.map(function(u){return '<div class="Gz-media-box"><img src="'+u+'" alt="圖片"></div>';}).join('')+'</div>';
    var hasAct=!!(likes.length||cms.length);
    var box=hasAct
      ?'<div class="Gz-interaction-box"><div class="Gz-likes'+((likes.length&&cms.length)?' Gz-bordered':'')+(likes.length?'':' Gz-hide')+'">'+GZ_IC_HEART+'<span class="Gz-like-names">'+esc(likes.join('，'))+'</span></div><div class="Gz-comments-wrap">'+cms.map(function(c){return '<div class="Gz-comment-item"><span class="Gz-comment-user">'+esc(c.name)+'</span>：'+esc(c.text)+'</div>';}).join('')+'</div></div>'
      :'<div class="Gz-interaction-box Gz-hide"><div class="Gz-likes Gz-hide">'+GZ_IC_HEART+'<span class="Gz-like-names"></span></div><div class="Gz-comments-wrap"></div></div>';
    return '<div class="Gz-feed-item" id="gzItem_'+i+'" data-author="'+esc(nm)+'"'
      +' oncontextmenu="event.preventDefault();openMomentMenu('+i+')" ontouchstart="momentPressStart(event,'+i+')" ontouchend="momentPressEnd()" ontouchmove="momentPressEnd()">'
      +'<div class="Gz-feed-avatar">'+gzAvInner(mm.authorAv,nm)+'</div>'
      +'<div class="Gz-feed-content">'
      +'<span class="Gz-author">'+esc(nm)+'</span>'
      +(mm.content?'<div class="Gz-text">'+esc(mm.content)+'</div>':'')
      +grid
      +'<div class="Gz-meta"><span>'+esc(gzTimeLabel(mm))+'</span>'
        +'<div class="Gz-action-box">'
          +'<div class="Gz-popover-menu" id="gzMenu_'+i+'">'
            +'<button class="Gz-menu-item Gz-btn-like" type="button" onclick="event.stopPropagation();gzLike('+i+')">'+GZ_IC_HEART+'<span class="Gz-like-text">'+(likes.indexOf(me)>=0?'取消':'讚')+'</span></button>'
            +'<div class="Gz-menu-divider"></div>'
            +'<button class="Gz-menu-item Gz-btn-comment" type="button" onclick="event.stopPropagation();gzAskComment('+i+')">'+GZ_IC_CMT+'<span>評論</span></button>'
            +'<div class="Gz-menu-divider"></div>'
            +'<button class="Gz-menu-item Gz-item-delete Gz-btn-delete" type="button" onclick="event.stopPropagation();gzDel('+i+')">'+GZ_IC_DEL+'<span>刪除</span></button>'
          +'</div>'
          +'<button class="Gz-action-btn Gz-trigger-action" type="button" onclick="event.stopPropagation();gzToggleMenu('+i+')">'+GZ_IC_DOTS+'</button>'
        +'</div>'
      +'</div>'
      +box
      +'<div class="Gz-input-bar" id="gzBar_'+i+'"><input type="text" class="Gz-input-field" id="gzField_'+i+'" placeholder="評論…" onkeydown="gzFieldKey(event,'+i+')"><button class="Gz-submit-btn" type="button" onclick="gzSendComment('+i+')">發送</button></div>'
      +'</div></div>';
  }).join('')+'</div>';
}
function gzCloseMenus(except){
  var all=document.querySelectorAll('#wxTabMoments .Gz-popover-menu.Gz-active');
  for(var i=0;i<all.length;i++){if(all[i]!==except)all[i].classList.remove('Gz-active');}
}
function gzToggleMenu(i){
  var p=document.getElementById('gzMenu_'+i);if(!p)return;
  gzCloseMenus(p);p.classList.toggle('Gz-active');
}
function gzLike(i){
  var p=document.getElementById('gzMenu_'+i);if(p)p.classList.remove('Gz-active');
  toggleMomentLike(i);
}
function gzDel(i){
  var p=document.getElementById('gzMenu_'+i);if(p)p.classList.remove('Gz-active');
  deleteMoment(i);
}
function gzAskComment(i){
  var p=document.getElementById('gzMenu_'+i);if(p)p.classList.remove('Gz-active');
  var b=document.getElementById('gzBar_'+i);if(!b)return;
  b.classList.toggle('Gz-show');
  if(b.classList.contains('Gz-show')){var f=document.getElementById('gzField_'+i);if(f)f.focus();}
}
function gzFieldKey(e,i){if(e.key==='Enter'){e.preventDefault();gzSendComment(i);}}
function gzSendComment(i){
  var f=document.getElementById('gzField_'+i);if(!f)return;
  var t=(f.value||'').trim();if(!t)return;
  var m=moments[i];if(!m)return;
  if(!m.comments)m.comments=[];
  m.comments.push({name:gzMeName(),text:t});
  try{save();}catch(e){}
  renderMoments();
}
document.addEventListener('click',function(e){
  var t=e.target;
  if(t&&t.closest&&t.closest('#wxTabMoments .Gz-action-box'))return;
  gzCloseMenus(null);
});

/* --- 發動態玻璃卡（兩套皮共用） --- */
var gzPending=[];
function openMomentComposer(){
  var mo=document.getElementById('gzPostModal');if(!mo)return;
  gzPending=[];gzRenderPreviews();
  var ta=document.getElementById('gzPostText');if(ta)ta.value='';
  mo.classList.add('Gz-open');
  /* 不自動 focus：主檔全域鍵盤適應會在 focus 時把 #phone 壓矮（body.kb-on），
     自動聚焦會讓玻璃卡一開就跳版。使用者點輸入框時才叫鍵盤，跟主檔其他輸入框一致。 */
}
function closeMomentComposer(){
  var mo=document.getElementById('gzPostModal');if(mo)mo.classList.remove('Gz-open');
  gzPending=[];gzRenderPreviews();
  var ta=document.getElementById('gzPostText');if(ta)ta.value='';
}
function gzRenderPreviews(){
  var g=document.getElementById('gzPostPreviewGrid');if(!g)return;
  g.innerHTML=gzPending.map(function(u,idx){
    return '<div class="Gz-preview-item"><img src="'+u+'" alt="預覽"><button class="Gz-preview-del" type="button" onclick="gzDropPreview('+idx+')">✕</button></div>';
  }).join('');
  var h=document.getElementById('gzPostImgHint');
  if(h){h.value='';h.placeholder=gzPending.length?('已選 '+gzPending.length+' 張配圖'):'尚未選擇配圖（最多 9 張）';}
}
function gzDropPreview(idx){gzPending.splice(idx,1);gzRenderPreviews();}
function momentComposerPick(inp){
  var fs=(inp&&inp.files)?Array.prototype.slice.call(inp.files):[];
  if(!fs.length)return;
  fs.forEach(function(f){
    readImageScaled(f,1080,function(d){
      if(gzPending.length<9){gzPending.push(d);gzRenderPreviews();}
    },0.82);
  });
  inp.value='';
}
function momentComposerPublish(){
  var ta=document.getElementById('gzPostText');
  var content=((ta&&ta.value)||'').trim();
  if(!content&&!gzPending.length)return toast('請輸入動態文字或選擇配圖');
  moments.unshift({
    id:'m_'+Date.now(),
    ts:Date.now(),
    authorName:gzMeName(),
    authorAv:userProfile.avatar||'',
    time:clockOf(Date.now()),
    content:content,
    img:gzPending[0]||'',
    imgs:gzPending.slice(),
    likes:[],
    comments:[]
  });
  try{save();}catch(e){}
  closeMomentComposer();
  renderMoments();
  toast('動態發布成功');
}

/* --- 皮 B：IG 風 --- */
var CenIdx=0;              /* 0＝我；1..n＝chars[n-1]（只存記憶體，重新載入回到「我」） */
var CenTab=1;              /* 目前選中的 tab：1 帖子 / 2 經歷 / 3 檔案 */
var CenFollow={};          /* 「發現用戶」的關注狀態（演示用，不落庫） */
var CEN_GRID='<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>';
var CEN_STAR='<svg viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>';
var CEN_PEP='<svg viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>';
var CEN_ADDPEP='<svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><line x1="19" y1="8" x2="19" y2="14"></line><line x1="22" y1="11" x2="16" y2="11"></line></svg>';
var CEN_CHEV='<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"></path></svg>';
var CEN_PLUS='<svg class="Cen-icon-btn" viewBox="0 0 24 24" onclick="openMomentComposer()"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>';
var CEN_MENU='<svg class="Cen-icon-btn" viewBox="0 0 24 24" onclick="cenToggleDiscover()"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>';
function cenPad(n){return (n<10?'0':'')+n;}
/* 主檔的動態只存了「剛剛 / HH:MM」這類相對時間，這裡以「今天」為基準推出 YYYY-MM-DD HH:MM，
   拿不準時退回現在的時間——只用真實資料合理派生，不寫死參考檔的假日期。 */
function cenDateOf(m){
  var _ts=tsOfObj(m);if(_ts)return fullDateOf(_ts);
  var d=new Date(),s=String((m&&m.time)||'');
  var g=s.match(/(\d{1,2}):(\d{2})/);
  if(g)d.setHours(+g[1],+g[2],0,0);
  return d.getFullYear()+'-'+cenPad(d.getMonth()+1)+'-'+cenPad(d.getDate())+' '+cenPad(d.getHours())+':'+cenPad(d.getMinutes());
}
function cenCur(){
  var me={me:true,idx:-1,name:gzMeName(),av:userProfile.avatar||'',bio:userProfile.bio||'',tags:[],remark:''};
  if(CenIdx<=0)return me;
  var c=chars[CenIdx-1];
  if(!c){CenIdx=0;return me;}
  return {me:false,idx:CenIdx-1,name:c.remark||c.name||'未命名',av:c.avatar||'',bio:c.bio||(c.setting||''),tags:c.tags||[],remark:c.remark||''};
}
function cenMomentsOf(nm){
  var out=[];
  for(var i=0;i<moments.length;i++){
    var a=moments[i].authorName;
    if(a===nm||(nm===gzMeName()&&!a))out.push(i);
  }
  return out;
}
function cenBg(u){return u?'background-image:url(\''+u+'\');':'';}
function cenStatFmt(n){n=n||0;return n>=10000?(Math.round(n/1000)/10)+'k':(n>=1000?n.toLocaleString():String(n));}
function CenRender(L){
  var s=cenCur();
  var mine=cenMomentsOf(s.name);
  var imgs=[];mine.forEach(function(i){gzImgs(moments[i]).forEach(function(u){imgs.push({u:u,mi:i});});});
  var totalLikes=0,totalCmts=0;
  mine.forEach(function(i){totalLikes+=(moments[i].likes||[]).length;totalCmts+=(moments[i].comments||[]).length;});
  /* 粉絲＝所有動態裡按過讚的不重複人數（去掉自己），若一個都沒有就退回好友數 */
  var likerSet={};
  moments.forEach(function(m){(m.likes||[]).forEach(function(n){if(n&&n!==gzMeName())likerSet[n]=1;});});
  var likers=Object.keys(likerSet).length;
  var fans=likers||chars.length;
  var following=s.me?chars.length:1;
  var newest=mine.length?moments[mine[0]]:null;
  var shares=0;
  mine.forEach(function(i){var c0=String(moments[i].content||'');if(!c0)return;favorites.forEach(function(f){if(f&&f.content===c0)shares++;});});
  var slides=imgs.length?imgs.map(function(o){return '<div class="Cen-post-slide" style="'+cenBg(o.u)+'" onclick="cenOpenPost('+o.mi+')"></div>';}).join('')
    :'<div class="Cen-post-slide" style="background:linear-gradient(135deg,#dfe3ea,#c7cede)" onclick="openMomentComposer()"></div>';
  var nIdx=mine.length?mine[0]:-1;
  var cmsHtml=(newest&&(newest.comments||[]).length)?newest.comments.slice(0,5).map(function(c){return '<div class="Cen-comment"><strong>'+esc(c.name)+'</strong> '+esc(c.text)+'</div>';}).join(''):'';
  /* 時間軸：以「該作者動態的年份分佈」成節點，年份／條數／首條正文全部來自真實資料 */
  var byYear={},yOrder=[];
  mine.forEach(function(i){var y=cenDateOf(moments[i]).slice(0,4);if(!byYear[y]){byYear[y]=[];yOrder.push(y);}byYear[y].push(i);});
  yOrder.sort().reverse();
  var tl=yOrder.map(function(y){
    var arr=byYear[y],first=arr[0];
    return '<div class="Cen-tl-item"><div class="Cen-tl-header"><span class="Cen-tl-year">'+y+'</span><span class="Cen-tl-subtitle">— '+arr.length+' 條動態</span></div>'
      +'<div class="Cen-tl-desc" contenteditable="true" spellcheck="false" onblur="cenWriteContent(this,'+first+')">'+esc(String(moments[first].content||'（無文字）').slice(0,60))+'</div></div>';
  }).join('')||'<div class="Cen-empty">這位還沒有動態，暫時無法生成時間軸</div>';
  var files=chars.map(function(c,ci){
    var nm=c.remark||c.name||'未命名';
    var tg=(c.tags||[]).slice(0,3);
    if(!tg.length)tg=['未標籤'];
    return '<div class="Cen-npc-row"><div class="Cen-rel-avatar" style="'+cenBg(c.avatar)+'" onclick="openChat('+ci+')"></div><div class="Cen-npc-info">'
      +'<div class="Cen-tags-row">'+tg.map(function(t,ti){return '<span class="Cen-tag" contenteditable="true" spellcheck="false" onblur="cenWriteTag(this,'+ci+','+ti+')">'+esc(t)+'</span>';}).join('')+'</div>'
      +'<div class="Cen-detail-text">'+esc(nm)+'<span>'+(c.name&&c.name!==nm?esc(c.name):'好友')+'</span></div>'
      +'<div class="Cen-detail-text">'+(c.blocked?'已封鎖':'互動中')+'<span>'+(c.msgs?c.msgs.length:0)+' 則訊息</span></div>'
      +'<div class="Cen-desc-text">'+esc(String(c.setting||'（尚未填寫人設）').slice(0,90))+'</div>'
      +'</div></div>';
  }).join('')||'<div class="Cen-empty">通訊錄裡還沒有 AI 好友</div>';
  var disc=chars.slice(0,8).map(function(c,ci){
    var nm=c.remark||c.name||'未命名';
    var d=(c.tags&&c.tags[0])||(c.setting?String(c.setting).slice(0,8):'為你推薦');
    return '<div class="Cen-npc-card"><div class="Cen-npc-avatar" style="'+cenBg(c.avatar)+'" onclick="openChat('+ci+')"></div>'
      +'<div class="Cen-npc-name">'+esc(nm)+'</div><div class="Cen-npc-desc">'+esc(d)+'</div>'
      +'<div class="Cen-npc-follow'+(CenFollow[ci]?' followed':'')+'" onclick="cenFollow('+ci+',this)">'+(CenFollow[ci]?'已關注':'關注')+'</div></div>';
  }).join('')||'<div class="Cen-empty">還沒有可推薦的用戶</div>';

  L.innerHTML=
   '<div class="Cen-widget-wrapper" id="cenInsMainBox">'
    +'<div class="Cen-app-header">'+CEN_PLUS+'<div style="flex:1"></div>'+CEN_MENU+'</div>'
    +'<div class="Cen-top-sec">'
      +'<div class="Cen-user-row">'
        +'<div class="Cen-avatar-wrapper"><div class="Cen-avatar-box" style="'+cenBg(s.av)+'" onclick="cenOpenProfile()">'+(s.av?'':esc(String(s.name).slice(0,1)))+'</div><div class="Cen-avatar-add"></div></div>'
        +'<div class="Cen-info-box">'
          +'<div class="Cen-id-row">'+esc(s.name)+'<span onclick="cenCycle()" title="切換主頁主人">'+CEN_CHEV+'</span></div>'
          +'<div class="Cen-stats-row">'
            +'<div class="Cen-stat-item"><span class="Cen-stat-num">'+mine.length+'</span>帖子</div>'
            +'<div class="Cen-stat-item"><span class="Cen-stat-num">'+cenStatFmt(fans)+'</span>粉絲</div>'
            +'<div class="Cen-stat-item"><span class="Cen-stat-num">'+following+'</span>關注</div>'
          +'</div>'
        +'</div>'
      +'</div>'
      +'<div class="Cen-bio" contenteditable="true" spellcheck="false" onblur="cenWriteBio(this)">'+esc(s.bio||'（尚未填簡介，點此輸入）')+'</div>'
      +'<div class="Cen-btn-row">'
        +'<div class="Cen-btn" onclick="cenOpenProfile()">編輯主頁</div>'
        +'<div class="Cen-btn" onclick="cenShare()">分享主頁</div>'
        +'<div class="Cen-btn Cen-icon-only" onclick="cenToggleDiscover()">'+CEN_ADDPEP+'</div>'
      +'</div>'
    +'</div>'
    +'<div class="Cen-discover-sec" id="cenDiscoverPanel">'
      +'<div class="Cen-disc-title">發現用戶 <span class="Cen-disc-more" onclick="switchWxTab(\'contacts\')">顯示全部</span></div>'
      +'<div class="Cen-disc-scroll Cen-scroll-hide">'+disc+'</div>'
    +'</div>'
    +'<div class="Cen-tabs">'
      +'<div class="Cen-tab'+(CenTab===1?' active':'')+'" data-cen="1">'+CEN_GRID+'</div>'
      +'<div class="Cen-tab'+(CenTab===2?' active':'')+'" data-cen="2">'+CEN_STAR+'</div>'
      +'<div class="Cen-tab'+(CenTab===3?' active':'')+'" data-cen="3">'+CEN_PEP+'</div>'
    +'</div>'
    +'<div class="Cen-view-container Cen-scroll-hide">'
      +'<div class="Cen-view'+(CenTab===1?' active':'')+'" id="cenView1">'
        +'<div class="Cen-post-title">'+(s.me?'我的帖子':esc(s.name)+' 的帖子')+'</div>'
        +'<div class="Cen-post-slider-wrapper">'
          +'<div class="Cen-post-badge" id="cenPostBadge">1/'+Math.max(1,imgs.length)+'</div>'
          +'<div class="Cen-post-slider-track Cen-scroll-hide" id="cenPostSlider">'+slides+'</div>'
        +'</div>'
        +'<div class="Cen-post-interact">'
          +'<span onclick="cenLikeLast()">喜歡 '+totalLikes+'</span>'
          +'<span onclick="cenCommentLast()">評論 '+totalCmts+'</span>'
          +'<span onclick="cenShareLast()">轉發 '+shares+'</span>'
          +'<span onclick="cenFavLast()">添加書籤</span>'
        +'</div>'
        +(nIdx>=0
          ?'<div class="Cen-post-caption"><strong>'+esc(s.name)+'</strong> <span contenteditable="true" spellcheck="false" onblur="cenWriteContent(this,'+nIdx+')">'+esc(newest.content||'')+'</span></div>'
            +'<div class="Cen-post-date">'+cenDateOf(newest)+'</div>'
            +'<div class="Cen-comments">'+cmsHtml+'<div class="Cen-comment Cen-comment-add" onclick="cenCommentLast()">添加評論…</div></div>'
          :'<div class="Cen-empty">這位還沒有發過動態，點右上角「＋」發一條</div>')
      +'</div>'
      +'<div class="Cen-view'+(CenTab===2?' active':'')+'" id="cenView2">'
        +'<div class="Cen-post-title">個人經歷</div><div class="Cen-timeline">'+tl+'</div>'
      +'</div>'
      +'<div class="Cen-view'+(CenTab===3?' active':'')+'" id="cenView3">'
        +'<div class="Cen-post-title">人事檔案</div><div class="Cen-npc-list-v">'+files+'</div>'
      +'</div>'
    +'</div>'
    +'<div class="Cen-bottom-nav">'
      +'<span onclick="home()" title="桌面">⌂</span>'
      +'<span onclick="switchWxTab(\'chats\')" title="聊天">▶</span>'
      +'<span onclick="openMomentComposer()" title="發動態">+</span>'
      +'<span onclick="openFavoritesModal()" title="收藏">♡</span>'
      +'<span onclick="switchWxTab(\'me\')" title="我">○</span>'
    +'</div>'
    +'<div class="Cen-watermark">design by censy</div>'
   +'</div>';
  CenWire();
}
function CenWire(){
  var box=document.getElementById('cenInsMainBox');if(!box)return;
  var tabs=box.querySelectorAll('.Cen-tab');
  for(var i=0;i<tabs.length;i++){
    tabs[i].addEventListener('click',function(){
      var t=this.getAttribute('data-cen');
      CenTab=+t;
      var all=box.querySelectorAll('.Cen-tab');for(var k=0;k<all.length;k++)all[k].classList.remove('active');
      this.classList.add('active');
      var vs=box.querySelectorAll('.Cen-view');for(var j=0;j<vs.length;j++)vs[j].classList.remove('active');
      var v=document.getElementById('cenView'+t);if(v)v.classList.add('active');
    });
  }
  var tr=document.getElementById('cenPostSlider'),bd=document.getElementById('cenPostBadge');
  if(tr&&bd)tr.addEventListener('scroll',function(){
    var w=tr.clientWidth||1;
    var idx=Math.round(tr.scrollLeft/w);
    var total=tr.children.length||1;
    if(idx<0)idx=0;if(idx>total-1)idx=total-1;
    bd.textContent=(idx+1)+'/'+total;
  });
}
/* --- 皮 B 的真實寫回（唯一入口：寫進主檔原本的資料再 save()） --- */
function cenWriteBio(el){
  var t=(el.textContent||'').trim();
  var s=cenCur();
  if(s.me){userProfile.bio=t;}
  else if(chars[s.idx]){chars[s.idx].bio=t;}
  try{save();}catch(e){}
}
function cenWriteContent(el,mi){
  var m=moments[mi];if(!m)return;
  var t=(el.textContent||'').trim();
  m.content=t;
  try{save();}catch(e){}
}
function cenWriteTag(el,ci,ti){
  var c=chars[ci];if(!c||!c.tags||!c.tags.length)return;
  var t=(el.textContent||'').trim();
  if(!t)return;
  c.tags[ti]=t;
  try{save();}catch(e){}
}
function cenCycle(){
  CenIdx=(CenIdx+1>chars.length)?0:(CenIdx+1);
  var L=document.getElementById('momentFeedList');if(L)CenRender(L);
  toast('主頁主人：'+cenCur().name);
}
function cenOpenProfile(){
  if(CenIdx<=0){openEditMyProfileModal();}
  else{try{openChat(CenIdx-1);}catch(e){toast('打開聊天失敗');}}
}
function cenShare(){
  var s=cenCur();
  modal('<h3>分享主頁</h3><div style="font-size:12px;color:var(--ink-soft);line-height:1.8;margin-bottom:12px">'+esc(s.name)+' 的朋友圈主頁（IG 風）</div><div class="row" style="gap:8px"><button class="btn full" onclick="closeModal();toast(\'已複製連結（演示）\')">複製連結</button><button class="btn full ghost" onclick="closeModal()">取消</button></div>');
}
function cenOpenPost(mi){
  var m=moments[mi];if(!m)return;
  modal('<h3>動態</h3><div style="font-size:13px;line-height:1.7;white-space:pre-wrap;margin-bottom:10px">'+esc(m.content||'')+'</div>'+(gzImgs(m)[0]?'<img src="'+gzImgs(m)[0]+'" style="max-width:100%;border-radius:10px;display:block;margin-bottom:10px">':'')+'<div class="row" style="gap:8px"><button class="btn full" onclick="closeModal();openCommentModal('+mi+')">去評論</button><button class="btn full ghost" onclick="closeModal()">關閉</button></div>');
}
function cenLikeLast(){var L=cenLastIdx();if(L<0)return;toggleMomentLike(L);}
function cenCommentLast(){var L=cenLastIdx();if(L<0)return;openCommentModal(L);}
function cenShareLast(){var L=cenLastIdx();if(L<0)return;openMomentShare(L);}
function cenFavLast(){
  var L=cenLastIdx();if(L<0)return;
  var m=moments[L];
  favorites.push({title:(m.authorName||'')+' 的朋友圈',content:m.content||'',extra:gzTimeLabel(m),type:'text'});
  try{save();}catch(e){}
  toast('已加入收藏');
}
function cenLastIdx(){
  var s=cenCur(),arr=cenMomentsOf(s.name);
  if(!arr.length){toast('這位還沒有動態');return -1;}
  return arr[0];
}
function cenFollow(ci,el){
  CenFollow[ci]=!CenFollow[ci];
  if(el){el.classList.toggle('followed',!!CenFollow[ci]);el.textContent=CenFollow[ci]?'已關注':'關注';}
}
function cenToggleDiscover(){
  var p=document.getElementById('cenDiscoverPanel');if(!p)return;
  p.classList.toggle('active');
  /* ref.html 493-500：展開時把切換鈕底色壓成 #ddd，1:1 照搬 */
  var t=document.querySelector('#wxTabMoments .Cen-icon-only');
  if(t)t.style.background=p.classList.contains('active')?'#ddd':'';
}

let momentPressTimer=null;
function momentPressStart(e,i){
  momentPressEnd();
  momentPressTimer=setTimeout(()=>{momentPressTimer=null;openMomentMenu(i)},600);
}
function momentPressEnd(){
  if(momentPressTimer){clearTimeout(momentPressTimer);momentPressTimer=null;}
}

function openMomentMenu(i){
  const m=moments[i];if(!m)return;
  activeMenuMomentIdx=i;
  const t=document.getElementById('momentMenuTitle');
  if(t)t.textContent=(m.authorName||'')+' 的動態';
  document.getElementById('momentMenuMask').classList.add('show');
}
function closeMomentMenu(){
  document.getElementById('momentMenuMask').classList.remove('show');
}
function onMomentMenuFav(){
  const m=moments[activeMenuMomentIdx];if(!m)return closeMomentMenu();
  favorites.push({title:(m.authorName||'')+' 的朋友圈',content:m.content||'',extra:gzTimeLabel(m),type:'text'});
  save();closeMomentMenu();toast('已加入收藏');
}
function onMomentMenuEdit(){
  const m=moments[activeMenuMomentIdx];if(!m)return closeMomentMenu();
  closeMomentMenu();
  modal(`<h3>編輯動態</h3>
  <label class="lbl">內容</label><textarea id="mmEditText">${esc(m.content||'')}</textarea>
  <div class="row" style="gap:8px">
    <button class="btn full" onclick="saveMomentEdit(${activeMenuMomentIdx})">保存</button>
    <button class="btn full ghost" onclick="closeModal()">取消</button>
  </div>`);
}
function saveMomentEdit(i){
  const m=moments[i];if(!m)return;
  m.content=(document.getElementById('mmEditText').value||'').trim();
  save();closeModal();renderMoments();toast('已修改');
}
function onMomentMenuDelete(){
  const i=activeMenuMomentIdx;
  closeMomentMenu();
  deleteMoment(i);
}

function uploadMomentCover(inp){
  const f=inp.files&&inp.files[0];if(!f)return;
  readImageScaled(f,1600,d=>{
    try{
      DB.set('momentCover',d);
      renderMoments();
      toast('封面已更換');
    }catch(e){toast('圖片太大，換一張小一點的');}
  });
  inp.value='';
}

