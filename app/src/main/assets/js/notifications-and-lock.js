
/* ================= v1219-A · 消息欄 / 強制應用鎖 ================= */

/* ---- 1. 消息欄（站內通知中心 + APK 系統通知） ---- */
var NK={box:[],unread:0,seen:{},master:1,native:0,timer:null,asked:0,onPage:'home'};
function nkHM(t){try{return new Date(t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}catch(e){return ''}}
function nkAgo(t){var d=Date.now()-Number(t||0);if(d<60000)return '剛剛';if(d<3600000)return Math.floor(d/60000)+' 分鐘前';if(d<86400000)return Math.floor(d/3600000)+' 小時前';return nkHM(t)}
function nkLoad(){
  try{var b=DB.get('nkBox',[]);NK.box=Array.isArray(b)?b.filter(function(x){return x&&x.t&&x.body}):[]}catch(e){NK.box=[]}
  try{NK.unread=Math.max(0,Number(DB.get('nkUnread',0))||0)}catch(e){NK.unread=0}
  try{NK.master=Number(DB.get('nkMaster',1))===1?1:0}catch(e){NK.master=1}
  NK.native=0;
  try{var s=DB.get('nkSeen',{});NK.seen=(s&&typeof s==='object')?s:{}}catch(e){NK.seen={}}
}
function nkSave(){try{if(NK.box.length>60)NK.box.length=60;DB.set('nkBox',NK.box);DB.set('nkUnread',NK.unread);DB.set('nkSeen',NK.seen)}catch(e){}}
function nkCss(){return [
'#nkPill{position:absolute;top:8px;left:10px;z-index:11;display:none;align-items:center;gap:5px;background:rgba(255,255,255,.86);border:1px solid var(--line);color:var(--ink);font-size:11px;padding:4px 9px 4px 7px;border-radius:12px;box-shadow:0 3px 10px rgba(0,0,0,.10);cursor:pointer;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}',
'#nkPill.show{display:flex}',
'#nkPill svg{width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}',
'#nkPill i{font-style:normal;font-weight:700;min-width:15px;height:15px;line-height:15px;text-align:center;border-radius:8px;background:#c8402f;color:#fff;font-size:9.5px;padding:0 3px}',
'#nkPill i.zero{background:var(--ink-soft);opacity:.55}',
'#nkShade{position:absolute;inset:0;z-index:130;background:rgba(12,14,18,.42);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);display:none;flex-direction:column}',
'#nkShade.show{display:flex}',
'#nkShade .nk-top{background:rgba(250,250,248,.97);border-bottom:1px solid var(--line);padding:12px 14px 10px;border-radius:0 0 16px 16px;box-shadow:0 8px 22px rgba(0,0,0,.16)}',
'#nkShade .nk-hd{display:flex;align-items:center;gap:8px}',
'#nkShade .nk-tt{font-size:14px;font-weight:700;flex:1}',
'#nkShade .nk-x{font-size:13px;color:var(--ink-soft);padding:2px 6px;cursor:pointer}',
'#nkShade .nk-sub{font-size:10.5px;color:var(--ink-soft);line-height:1.55;margin-top:5px}',
'#nkShade .nk-body{flex:1;overflow:auto;padding:10px 12px 16px}',
'#nkShade .nk-item{background:rgba(255,255,255,.94);border:1px solid var(--line);border-radius:13px;padding:9px 11px;margin-bottom:8px;box-shadow:0 2px 7px rgba(0,0,0,.05)}',
'#nkShade .nk-item.un{border-left:3px solid #c8402f}',
'#nkShade .nk-a{display:flex;align-items:baseline;gap:7px}',
'#nkShade .nk-n{font-size:12.5px;font-weight:700;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
'#nkShade .nk-t{font-size:10px;color:var(--ink-soft);white-space:nowrap}',
'#nkShade .nk-b{font-size:11.5px;color:var(--ink);line-height:1.6;margin-top:3px;word-break:break-word}',
'#nkShade .nk-go{font-size:10.5px;color:#7d8b6f;margin-top:5px;cursor:pointer}',
'#nkShade .nk-ft{display:flex;gap:8px;padding:0 12px 14px}',
'#nkShade .nk-empty{text-align:center;color:var(--ink-soft);font-size:11.5px;line-height:1.9;padding:40px 16px}',
'.nk-sw{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:11.5px;color:var(--ink);padding:7px 2px;border-top:1px solid var(--line);margin-top:8px}',
'.nk-sw .tg{transform:scale(.86)}'
].join('\n')}
function nkDom(){
  if(document.getElementById('nkShade'))return true;
  var scr=document.getElementById('screen');if(!scr)return false;
  var st=document.createElement('style');st.id='nkCss';st.textContent=nkCss();
  var pill=document.createElement('div');pill.id='nkPill';
  pill.innerHTML='<svg viewBox="0 0 24 24"><path d="M18 8.6a6 6 0 1 0-12 0c0 6-2.4 7.4-2.4 7.4h16.8S18 14.6 18 8.6z"/><path d="M13.7 19.4a2 2 0 0 1-3.4 0"/></svg><span>消息欄</span><i id="nkPillN" class="zero">0</i>';
  pill.onclick=function(){nkOpen()};
  var sh=document.createElement('div');sh.id='nkShade';
  sh.innerHTML='<div class="nk-top"><div class="nk-hd"><div class="nk-tt">消息欄</div><div class="nk-x" onclick="nkClose()">收起 ▾</div></div>'+
    '<div class="nk-sub" id="nkSub">對方傳來、但他自己按下的訊息都會留在這裡。</div>'+
    '<div class="nk-sw"><span>站內留訊息</span><div class="tg on" id="nkMasterTg" onclick="nkToggleMaster()"><div class="kn"></div></div></div>'+
    '</div>'+
    '<div class="nk-body" id="nkList"></div>'+
    '<div class="nk-ft"><button class="btn full" onclick="nkTest()">發一條測試通知</button><button class="btn full ghost" onclick="nkWipe()">清空</button></div>';
  sh.addEventListener('click',function(e){if(e.target===sh)nkClose()});
  scr.appendChild(st);scr.appendChild(pill);scr.appendChild(sh);
  return true;
}
function nkPill(){
  var p=document.getElementById('nkPill');if(!p)return;
  var n=document.getElementById('nkPillN');if(n){n.textContent=NK.unread>99?'99+':String(NK.unread);n.className=NK.unread?'':'zero'}
}
function nkVis(id){
  var p=document.getElementById('nkPill');if(!p)return;
  p.classList.toggle('show',id==='home');
}
function nkOpen(){
  if(!nkDom())return;
  for(var i=0;i<NK.box.length;i++)NK.box[i].read=1;
  NK.unread=0;nkSave();nkPill();
  var c=document.getElementById('nkChatCount');
  var total=0;try{total=(typeof chars!=='undefined'?chars:[]).reduce(function(n,x){return n+(Number(x.unread)||0)},0)}catch(e){}
  document.getElementById('nkShade').classList.add('show');
  nkRenderList(total);
}
function nkClose(){var s=document.getElementById('nkShade');if(s)s.classList.remove('show')}
function nkRenderList(total){
  var box=document.getElementById('nkList');if(!box)return;
  var sub=document.getElementById('nkSub');
  if(sub)sub.textContent=NK.box.length?('一共 '+NK.box.length+' 條，最多留 60 條。'+(total?'另外還有 '+total+' 封沒讀的聊天。':'聊天列表目前沒有未讀。')):'還沒有東西。對方回你一句、或他主動傳過來，就會落在這裡。';
  if(!NK.box.length){box.innerHTML='<div class="nk-empty">空空的<br>新的訊息會保留在小愛機內。</div>';return}
  box.innerHTML=NK.box.map(function(it,i){
    return '<div class="nk-item'+(it.read?'':' un')+'"><div class="nk-a"><div class="nk-n">'+esc(it.kind==='sys'?'小愛機':String(it.title))+'</div><div class="nk-t">'+nkAgo(it.t)+'</div></div>'+
      '<div class="nk-b">'+esc(it.body)+'</div>'+
      (it.cid?'<div class="nk-go" onclick="nkJump('+i+')">打開對話 ›</div>':'')+'</div>';
  }).join('');
}
function nkJump(i){
  var it=NK.box[i];if(!it||!it.cid)return;
  var idx=-1;try{idx=(typeof chars!=='undefined'?chars:[]).findIndex(function(c){return c&&String(c.id)===String(it.cid)})}catch(e){}
  if(idx<0)return toast('這個角色已經不在了');
  it.read=1;nkSave();nkClose();
  try{openChat(idx)}catch(e){try{go('wechat')}catch(e2){}}
}
function nkWipe(){
  if(!NK.box.length)return toast('已經是空的了');
  modal('<h3>清空消息欄</h3><div style="font-size:12px;line-height:1.8;color:var(--ink-soft)">把這裡 '+NK.box.length+' 條訊息刪掉？聊天內容本身不會被動到。</div>'+
    '<button class="btn full" onclick="nkWipeYes()">刪掉</button><button class="btn full ghost" onclick="closeModal()">先不要</button>');
}
function nkWipeYes(){NK.box=[];NK.unread=0;nkSave();nkPill();closeModal();nkRenderList(0);toast('清空了')}
function nkToggleMaster(){
  NK.master=NK.master?0:1;try{DB.set('nkMaster',NK.master)}catch(e){}
  var t=document.getElementById('nkMasterTg');if(t)t.classList.toggle('on',!!NK.master);
  toast(NK.master?'消息欄會開始留訊息':'消息欄不會再留訊息了');
}
function nkTest(){
  var r=nkPush({title:'小愛機',body:'這是一條測試訊息，看到就代表消息欄是通的',kind:'sys'});
  if(r)toast('已加入站內消息欄');
  nkClose();nkOpen();
}
function nkPush(o){
  try{
    if(!NK.master)return null;
    o=o||{};var body=String(o.body||'').replace(/\s+/g,' ').trim();if(!body)return null;
    var title=String(o.title||'小愛機').slice(0,20);
    if(NK.box.length&&String(NK.box[0].cid)===String(o.cid||'')&&NK.box[0].body.slice(0,30)===body.slice(0,30)&&Date.now()-Number(NK.box[0].t)<5000)return null;
    var it={id:'n'+Date.now().toString(36)+Math.floor(Math.random()*900+100),t:Date.now(),title:title,body:body.slice(0,140),cid:o.cid||'',kind:o.kind||'chat',read:0};
    NK.box.unshift(it);NK.unread++;nkSave();nkPill();
    try{if(navigator.vibrate)navigator.vibrate(it.kind==='lock'?[50,50,50]:[24])}catch(e){}

    return it;
  }catch(e){return null}
}
/* 掃描未讀變動：誰多了一封未讀 → 進消息欄；變少 → 代表機主看過了 */
function nkScan(){
  try{
    var list=(typeof chars!=='undefined'&&Array.isArray(chars))?chars:[];
    var dirty=false;
    list.forEach(function(c){
      if(!c||!c.id)return;
      var u=Number(c.unread)||0;
      var has=Object.prototype.hasOwnProperty.call(NK.seen,c.id);
      var prev=has?Number(NK.seen[c.id]):u;
      if(u>prev){
        var m=(c.msgs||[])[c.msgs.length-1];
        if(m&&m.role==='a'){
          var txt=(m.type==='text'||!m.type)?String(m.content||''):(m.type==='voice'?'[語音訊息]':m.type==='sticker'?'[貼圖]':m.type==='image'?'[圖片]':'[新的一則]');
          if(txt)nkPush({title:String(c.name||'TA'),body:txt,cid:c.id,kind:'chat'});
        }
        dirty=true;
      }else if(u<prev){
        for(var i=0;i<NK.box.length;i++){if(String(NK.box[i].cid)===String(c.id)&&!NK.box[i].read){NK.box[i].read=1;dirty=true}}
        if(NK.unread>0){NK.unread=0;for(var j=0;j<NK.box.length;j++){if(!NK.box[j].read)NK.unread++}dirty=true}
        dirty=true;
      }
      NK.seen[c.id]=u;
    });
    if(dirty)nkSave();
    var p=document.getElementById('nkPillN');
    if(p){var s=NK.unread>99?'99+':String(NK.unread);if(p.textContent!==s)nkPill()}
  }catch(e){}
}
function nkBoot(){
  nkLoad();
  if(!nkDom())return false;
  nkPill();
  if(!NK.timer)NK.timer=setInterval(function(){try{nkScan()}catch(e){}},4000);
  return true;
}


/* iOS: keep only in-app notification center. */
try{nkBoot();const nkGo=go;go=function(id){const result=nkGo.apply(this,arguments);try{nkVis(id);if(id!=='chat')nkClose();}catch(e){}return result;};}catch(e){}
