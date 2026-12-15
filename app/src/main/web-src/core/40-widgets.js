setTimeout(syncCmpFrames,150);
/* ===== 新裝飾組件（可開關、長按換圖／改字、選 AI） ===== */
function cmpB64(key){var w=CMP_WIDGETS.find(x=>x.key===key);return w?w.b64:'';}
function cmpDecode(key){window.__cmhc=window.__cmhc||{};if(window.__cmhc[key])return window.__cmhc[key];
 var raw=cmpB64(key);if(!raw)return'';
 try{var txt=cmpPerfStr(raw);window.__cmhc[key]=txt;return txt;}catch(e){return'';}}
function cmpPerfStr(b){var bin=atob(b),bytes=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);return new TextDecoder('utf-8').decode(bytes);}
function cmpWin(key){var f=document.getElementById('cmpFrame_'+key);return f&&f.contentWindow?f.contentWindow:null;}
function cmpPost(key,o){var w=cmpWin(key);if(w)try{w.postMessage(Object.assign({key:key},o),'*');}catch(e){}}
let __cmpKey=null,__cmpImgKey=null,__cmpImgSlot=null;
let cmpStore=DB.get('cmpStore',{});if(!cmpStore||typeof cmpStore!=='object')cmpStore={};
function cmpPut(key,k,v){try{if(!cmpStore[key])cmpStore[key]={};if(cmpStore[key][k]===v)return;cmpStore[key][k]=v;DB.set('cmpStore',cmpStore);}catch(e){}}
function cmpHydrate(key){try{var m=cmpStore[key];if(!m)return;var pairs=[];Object.keys(m).forEach(function(k){if(m[k]&&typeof m[k]==='string')pairs.push([k,m[k]]);});if(pairs.length)cmpPost(key,{type:'cmpHydrate',pairs:pairs});}catch(e){}}
function cmpCtx(key){var id=DB.get('cmpChar_'+key,'');var c=id&&(chars||[]).find(x=>x.id===id);cmpPost(key,{type:'cmpChar',char:c?{id:c.id,name:c.name,remark:c.remark,avatar:c.avatar,setting:c.setting}:null});if(key==='qqshow'){cmpPost(key,{type:'cmpMe',name:cmpQQMe()});var _ql=cmpQQMsgs();if(_ql.length)cmpPost(key,{type:'cmpMsgs',list:_ql});}}
/* —— QQ秀專用：把「你們真實聊過的那幾句」送進元件（其余組件一點都不影響） —— */
function cmpQQMe(){try{if(typeof userProfile!=='undefined'&&userProfile&&userProfile.name)return String(userProfile.name);}catch(e){}return '用戶';}
function cmpQQMsgs(){var out=[];try{
 if(!cur||!Array.isArray(cur.msgs))return out;
 var me=cmpQQMe();
 var nm=String(cur.remark||cur.name||'他');
 cur.msgs.forEach(function(m){if(!m)return;if(m.type&&m.type!=='text')return;
  var t=String(m.content==null?'':m.content).replace(/\[組件[\s\S]*?\[\/組件\]/g,' ').replace(/\s+/g,' ').trim();
  if(!t)return;var tm='';try{var q=String(m.time||'');
   if(/^\d{1,2}:\d{2}/.test(q))tm=q.slice(0,5);
   else if(q){var d=new Date(q);if(!isNaN(d))tm=('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2);}}catch(e2){}
  out.push({me:m.role==='u',who:m.role==='u'?me:nm,text:t.slice(0,120),time:tm});});
}catch(e){}return out.slice(-8);}
function cmpQQCtx(key){try{if(key!=='qqshow')return;cmpPost(key,{type:'cmpMe',name:cmpQQMe()});var l=cmpQQMsgs();if(l.length)cmpPost(key,{type:'cmpMsgs',list:l});}catch(e){}}
function cmpQQSync(){try{var f=document.getElementById('cmpFrame_qqshow');if(!f||!f.__mounted)return;
 var l=cmpQQMsgs();if(l.length)cmpPost('qqshow',{type:'cmpMsgs',list:l});}catch(e){}}
function cmpFitCalc(f){try{var d=f.contentDocument||f.contentWindow.document;if(!d||!d.body)return;var de=d.documentElement;
 var card=f.closest('.widget-card');if(!card)return;
 var cw=card.clientWidth,ch=card.clientHeight;
 if(!cw||!ch)return;
 function cmpMeas(){var s2=0,k2,c2;
  for(k2=0;k2<d.body.children.length;k2++){c2=d.body.children[k2];if(c2.tagName==='STYLE'||c2.tagName==='SCRIPT')continue;s2=Math.max(s2,(c2.offsetTop||0)+(c2.offsetHeight||0));}
  if(!s2)s2=d.body.scrollHeight||de.scrollHeight||0;return s2;}
 if(f.__fitH&&f.__fitW===cw&&f.__fitCh===ch&&cmpMeas()===f.__fitH)return;   /* 沒變 → 一個屬性都別寫 */
 de.style.minHeight='0';d.body.style.minHeight='0';
 f.style.transform='none';f.style.width=cw+'px';f.style.height=ch+'px';
 var sh=0,k,cc;
 for(k=0;k<d.body.children.length;k++){cc=d.body.children[k];if(cc.tagName==='STYLE'||cc.tagName==='SCRIPT')continue;sh=Math.max(sh,(cc.offsetTop||0)+(cc.offsetHeight||0));}
 if(!sh)sh=d.body.scrollHeight||0;
 if(!sh){de.style.overflow='hidden';return;}
 f.style.height=sh+'px';
 var z=Math.min(1,ch/sh);
 z=Math.round(z*1000)/1000;
 if(z<0.999){f.style.transformOrigin='center center';f.style.transform='scale('+z+')';}
 else{f.style.transform='none';}
 de.style.overflow='hidden';
 f.__fitH=sh;f.__fitW=cw;f.__fitCh=ch;
}catch(e){}}
function cmpFit(f){try{cmpFitCalc(f);}catch(e){}try{if(f.__cmpHide){f.__cmpHide=0;f.style.visibility='';}}catch(e){}}

function cmpPerf(html){
 // The QQ Show placeholders are populated by its own script. An empty src
 // triggers an IMG error in WebView before the character has been selected.
 html=html.replace(/(<img\b[^>]*?)\s+src=(?:""|'')(?=\s|\/?>)/gi,'$1');
 var inj='<script>(function(){try{var raf=window.requestAnimationFrame.bind(window);var q=[];window.requestAnimationFrame=function(cb){q.push(cb);return 0;};var last=0;function tk(t){raf(tk);if(t-last>45){last=t;var qq=q;q=[];for(var i=0;i<qq.length;i++){try{qq[i](t);}catch(e){}}}else{q=[];}}raf(tk);var si=window.setInterval;window.setInterval=function(f,ms){return si(f,Math.max(320,ms||320));};}catch(e){}})();<\/script>';
 if(html.indexOf('</body>')>=0)return html.replace('</body>',inj+'</body>');
 return html+inj;
}
function releaseCmpFrames(){try{
 var pg=(typeof deskPage==='number'?deskPage:0),n=0;
 document.querySelectorAll('iframe[data-cmpkey]').forEach(function(f){
  if(!f.__mounted)return;
  var pi=cmpPageOf(f);
  if(pi===pg&&n<3){n++;f.__cmpStale=1;return;}   /* 這一頁看得見的留著，回來就不會閃 */
  f.__mounted='';try{f.srcdoc='<!doctype html><body style="background:transparent"></body>';}catch(e){}
 });}catch(e){}}
/* renderDesktop 會重貼 innerHTML，iframe 跟著被丟掉 → 回桌面全部重掛一次（閃的来源）。
   先把掛好的節點收起來，貼完再原封不動塞回去。 */
function cmpPreserve(){try{var m={};document.querySelectorAll('iframe[data-cmpkey]').forEach(function(f){if(f.__mounted)m[f.getAttribute('data-cmpkey')]=f;});window.__cmpOld=m;}catch(e){}}
function cmpRestore(){try{var m=window.__cmpOld||{};window.__cmpOld={};
  Object.keys(m).forEach(function(k){var nf=document.getElementById('cmpFrame_'+k),of=m[k];
   if(!nf||!of||nf===of)return;
   try{of.id='cmpFrame_'+k;of.setAttribute('data-cmpkey',k);of.__cmpStale=1;nf.parentNode.replaceChild(of,nf);}catch(e){}});}catch(e){}}
function cmpMount(f){
 if(f.__mounted){if(f.__cmpStale){f.__cmpStale=0;try{var _k=f.getAttribute('data-cmpkey');cmpCtx(_k);cmpHydrate(_k);cmpFit(f);}catch(e){}}return;}
 var key=f.getAttribute('data-cmpkey');var html='';try{html=cmpDecode(key);}catch(e){}
 if(!html)return;
 html=cmpPerf(html);
 if(!f.__hook){f.__hook=1;try{f.addEventListener('load',function(){try{cmpFit(f);}catch(e){}});}catch(e){}}
 f.__mounted='srcdoc';f.__cmpHide=1;try{f.style.visibility='hidden';}catch(e){}
 try{f.srcdoc=html;}catch(e){}
 setTimeout(function(){try{cmpCtx(key);cmpHydrate(key);}catch(e){}},300);
 setTimeout(function(){try{cmpFit(f);}catch(e){}},520);
 setTimeout(function(){try{cmpFit(f);}catch(e){}},1100);
 setTimeout(function(){try{if(f.__cmpHide){f.__cmpHide=0;f.style.visibility='';}}catch(e){}},1500);
}
function cmpUnmount(f){if(!f.__mounted)return;f.__mounted='';try{f.srcdoc='<!doctype html><body style="background:transparent"></body>';}catch(e){}}
function cmpPageOf(f){var pgEl=f.closest?f.closest('.desk-page'):null;return pgEl?parseInt(pgEl.getAttribute('data-page')||'0',10):-1;}
function syncCmpFrames(){try{var cur=(typeof deskPage==='number'?deskPage:0);document.querySelectorAll('iframe[data-cmpkey]').forEach(function(f){var pi=cmpPageOf(f);if(pi<0){cmpMount(f);return;}if(pi===cur){cmpMount(f);}else if(Math.abs(pi-cur)>1){cmpUnmount(f);}});}catch(e){}}
function preloadCmpFrames(){try{var cur=(typeof deskPage==='number'?deskPage:0);document.querySelectorAll('iframe[data-cmpkey]').forEach(function(f){var pi=cmpPageOf(f);if(pi>=0&&Math.abs(pi-cur)===1&&!f.__mounted)cmpMount(f);});}catch(e){}}
function mountCmpFrames(){document.querySelectorAll('iframe[data-cmpkey]').forEach(function(f){if(f.__mounted)return;var key=f.getAttribute('data-cmpkey');var html='';try{html=cmpDecode(key);}catch(e){}if(!html)return;html=cmpPerf(html);f.__mounted='srcdoc';try{f.srcdoc=html;}catch(e){}setTimeout(function(){cmpCtx(key);},500);});}
function renderCmpList(){var box=document.getElementById('cmpWidgetList');if(!box)return;box.innerHTML=CMP_WIDGETS.map(function(w){var on=!!widgetConfig['cmp_'+w.key];var sz=cmpSizeOf(w.key);return '<div class="beauty-pc-card"><div class="pc-ic">'+w.emoji+'</div><div class="pc-main"><div class="pc-title">'+esc(w.name)+'</div><div class="pc-sub">'+sz+' · 點一下圖就能換 · 下面可調尺寸</div></div><div class="tg'+(on?' on':'')+'" onclick="toggleWidgetOpt(\'cmp_'+w.key+'\')"><div class="kn"></div></div></div>';}).join('');}
function cmpSlots(key){try{if(!window.__cts)window.__cts={};if(window.__cts[key])return window.__cts[key];var h=cmpDecode(key)||'';var out=[];(h.match(/data-cmpimg="[^"]*"/g)||[]).forEach(function(m){var v=m.slice(14,-1);if(!v||v.indexOf("'")>=0||v.indexOf('+')>=0)return;if(out.indexOf(v)<0)out.push(v);});window.__cts[key]=out;return out;}catch(e){return[];}}
function cmpThumbSrc(key,slot){try{var ms=cmpStore[key];if(ms&&ms['img_'+slot])return ms['img_'+slot];}catch(e){}try{var f=document.getElementById('cmpFrame_'+key);if(f&&f.contentDocument){var el=f.contentDocument.querySelector('[data-cmpimg="'+slot+'"]');if(el){if(el.tagName==='IMG'&&el.src)return el.src;var bi=(el.style&&el.style.backgroundImage)||'';if(bi&&bi!=='none')return bi.replace(/^url\(["\']?/,'').replace(/["\']?\)$/,'');}}}catch(e){}try{var v=localStorage.getItem('cmp_'+key+'_img_'+slot);if(v){v=JSON.parse(v);if(typeof v==='string')return v;}}catch(e){}return'';}
function cmpSizeOf(key){var it=desktopItems.find(function(x){return x.type==='widget_cmp_'+key;});var reg=CMP_WIDGETS.find(function(x){return x.key===key;});return (it&&it.sz)||(reg&&reg.sz)||'4x2';}
function cmpSetSz(key,sz){var it=desktopItems.find(function(x){return x.type==='widget_cmp_'+key;});if(!it){toast('先把這個組件加到桌面');return;}it.sz=sz;it.span=(sz==='2x2'?2:4);save();renderDesktop();try{renderBeauty();}catch(e){}toast('尺寸已改成 '+(sz==='2x2'?'2×2 小':(sz==='4x2'?'4×2 橫':'4×4 大')));}
function renderCmpImgPanel(){
 var box=document.getElementById('cmpImgPanel');if(!box)return;
 var rows=[];
 CMP_WIDGETS.forEach(function(w){
  var sl=cmpSlots(w.key), sz=cmpSizeOf(w.key);
  var th=sl.map(function(s,i){var src=cmpThumbSrc(w.key,s);return '<div class="cmp-thumb" onclick="cmpPickImg(\''+w.key+'\',\''+s+'\')" style="background-image:'+(src?'url('+src+')':'none')+'">'+(src?'':'<span>'+(i+1)+'</span>')+'</div>';}).join('');
  var sb=[['2x2','2×2'],['4x2','4×2'],['4x4','4×4']].map(function(o){return '<button class="btn sm '+(sz===o[0]?'':'ghost')+'" style="flex:1;font-size:11px;padding:6px 4px" onclick="cmpSetSz(\''+w.key+'\',\''+o[0]+'\')">'+o[1]+'</button>';}).join('');
  rows.push('<div class="beauty-pc-card" style="flex-direction:column;align-items:stretch">'
   +'<div style="display:flex;align-items:center;gap:10px"><div class="pc-ic">'+w.emoji+'</div><div class="pc-main"><div class="pc-title">'+esc(w.name)+'</div><div class="pc-sub">'+(sl.length?('點一下圖就能換 · 共 '+sl.length+' 張'):'沒有內建圖片')+'</div></div></div>'
   +'<div class="row" style="gap:6px;margin-top:8px">'+sb+'</div>'
   +(sl.length?('<div class="cmp-thumb-row">'+th+'</div>'):'')
   +'</div>');
 });
 box.innerHTML=rows.join('');
}
function cmpOpenChar(key){__cmpKey=key;var list=chars||[];if(!list.length){toast('還沒有角色，先去角色設定裡加一個');return;}modal('<div class="mhd">選擇一起說話的人</div><div class="tl-list">'+list.map(function(c){var av=c.avatar?'<img src="'+c.avatar+'" style="width:100%;height:100%;object-fit:cover">':esc((c.name||'?').slice(0,1));return '<div class="tl-item" onclick="cmpPickChar(\''+c.id+'\')"><div class="dot">'+av+'</div><div class="n">'+esc(c.remark||c.name)+'</div></div>';}).join('')+'</div><button class="btn ghost full" style="margin-top:12px" onclick="closeModal()">取消</button>');}
function cmpPickChar(id){var c=(chars||[]).find(x=>x.id===id);if(__cmpKey)DB.set('cmpChar_'+__cmpKey,id);closeModal();cmpPost(__cmpKey,{type:'cmpChar',char:c?{id:c.id,name:c.name,remark:c.remark,avatar:c.avatar,setting:c.setting}:null});toast('已選：'+(c?(c.remark||c.name):''));}
function cmpPickImg(key,slot){__cmpImgKey=key;__cmpImgSlot=slot;var fi=document.getElementById('cmpFile');if(fi)fi.click();}
function cmpFileChange(inp){var f=inp.files&&inp.files[0];if(!f)return;compress(inp.files[0],function(d){cmpPost(__cmpImgKey,{type:'cmpImg',slot:__cmpImgSlot,data:d});try{cmpPut(__cmpImgKey,'img_'+__cmpImgSlot,d);}catch(e){}inp.value='';setTimeout(function(){try{renderCmpImgPanel();}catch(e){}},300);toast('圖片已更新');});}
async function cmpAsk(key,payload){var cfg=activeApi();if(!cfg){cmpPost(key,{type:'cmpReply',text:'（還沒填 API）'});return;}var id=DB.get('cmpChar_'+key,'');var c=id&&(chars||[]).find(x=>x.id===id)||(chars||[])[0]||{name:'他',setting:'溫和、會說情話'};var nm=c.remark||c.name||'他';var sys=((typeof buildSys==='function')?String(buildSys(c)||''):'')+'\n\n你扮演「'+nm+'」，設定：'+String(c.setting||'').slice(0,1000)+'。這一次只要像真人一樣說一句話，10~30字，不要旁白解釋，不要輸出 [紅包]／[語音] 這類標記，也不要拆成好幾行。';/* v1213：組件這句也不能裸奔 */try{var raw=await sendChat(cfg,[{role:'system',content:sys},{role:'user',content:(payload&&payload.prompt)||'說一句想對我說的話'}]);var t=String(raw||'').trim();cmpPost(key,{type:'cmpReply',text:t.slice(0,300)});}catch(e){cmpPost(key,{type:'cmpReply',text:friendly(e)});}}
