const WY_WZ_PRE='\n<\/script>\n\n<style>\n/* ========== 全屏播放頁 ';
const WY_WZ_CLOSE='\n\n\n<style>\n/* ---- 可編輯 / 換圖 ---- */\n.Gz-edita';
function wyB64ToUtf8(b){
 try{const bin=atob(b);const by=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)by[i]=bin.charCodeAt(i);
  return new TextDecoder('utf-8').decode(by);
 }catch(e){return '';}
}
function wyWzVerGet(){var v=String(DB.get('wyWzVer','new')||'new');return v==='old'?'old':'new';}
function wyWzVerSet(v){v=(v==='old')?'old':'new';DB.set('wyWzVer',v);try{closeModal();}catch(e){}
 try{toast(v==='old'?'一起聽已換回原本那一版':'一起聽已換成新版');}catch(e){} wyReload();}
function wyWzVerApply(html){
 if(wyWzVerGet()!=='old')return html;
 var a=html.indexOf(WY_WZ_PRE);if(a<0)return html;a+=WY_WZ_PRE.length;
 var b=html.indexOf(WY_WZ_CLOSE,a);if(b<0||b<=a)return html;
 var old=wyB64ToUtf8(WY_WZ_OLD_B64);if(!old)return html;
 return html.slice(0,a)+old+html.slice(b);
}
function wyDecode(){
 try{
  const bin=atob(WY_HTML_B64);const bytes=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  var html=new TextDecoder('utf-8').decode(bytes);
  try{html=wyWzVerApply(html);}catch(e){}
  return html;
 }catch(e){return '';}
}
function wyMount(){
 const f=document.getElementById('wyFrame'); if(!f)return;
 if(f.__mounted)return;
 const html=wyDecode();
 if(!html){toast('播放器解碼失敗，請重新載入頁面');return;}
 f.__mounted='srcdoc';
 try{f.removeAttribute('src');f.srcdoc=html;}catch(e){}
 setTimeout(wyCtx,700);
 setTimeout(wyWallApply,780);
}

/* ---- 網易雲：背景圖（4 個內置槽 + 自訂上傳） ---- */
function wyWallGet(){return String(DB.get('wyWall','')||'');}
function wyWallDim(){var v=Number(DB.get('wyWallDim',30));if(isNaN(v))v=30;return Math.max(0,Math.min(75,v));}
function wyWallShrink(file,cb){
 const r=new FileReader();
 r.onload=function(){
  const img=new Image();
  img.onload=function(){
   const max=900;let w=img.width,h=img.height;
   if(!w||!h){toast('這張圖片讀不出來，換一張試試');return;}
   if(w>h&&w>max){h=Math.round(h*max/w);w=max;}else if(h>max){w=Math.round(w*max/h);h=max;}
   const cv=document.createElement('canvas');cv.width=w;cv.height=h;
   cv.getContext('2d').drawImage(img,0,0,w,h);
   cb(cv.toDataURL('image/jpeg',.82));
  };
  img.onerror=function(){toast('這張圖片讀不出來，換一張試試');};
  img.src=r.result;
 };
 r.onerror=function(){toast('檔案讀取失敗');};
 r.readAsDataURL(file);
}
function wyWallApply(){
 try{
  const f=document.getElementById('wyFrame');if(!f)return;
  const d=f.contentDocument||(f.contentWindow&&f.contentWindow.document);
  if(!d||!d.documentElement)return;
  let st=d.getElementById('wyWallHost');
  const u=wyWallGet();
  if(!u){if(st)st.textContent='';return;}
  if(!st){st=d.createElement('style');st.id='wyWallHost';(d.head||d.getElementsByTagName('head')[0]).appendChild(st);}
  const a=(wyWallDim()/100).toFixed(2);
  st.textContent='html{background-image:linear-gradient(rgba(9,10,14,'+a+'),rgba(9,10,14,'+a+')),url("'+u+'")!important;'
   +'background-size:cover,cover!important;background-position:center top,center top!important;'
   +'background-repeat:no-repeat,no-repeat!important;background-attachment:fixed,fixed!important;background-color:#0b0b0e!important}';
 }catch(e){}
}
function wyWallUse(u,tip){DB.set('wyWall',u||'');wyWallApply();try{wyWallSheet();}catch(e){}if(tip)toast(tip);}
function wyWallOpenFile(){
 const fi=document.getElementById('wyWallFile');
 if(!fi)return toast('找不到檔案輸入');
 fi.onchange=function(){
  const f=fi.files&&fi.files[0];if(!f){fi.value='';return;}
  if(f.size>6*1024*1024){toast('圖片太大了（上限 6MB），換小一點的');fi.value='';return;}
  wyWallShrink(f,function(d){wyWallUse(d,'背景已設好');fi.value='';});
 };
 fi.click();
}
function wyWallDimIn(el){wyWallDimSet(el.value);const t=document.getElementById('wyWallDimV');if(t)t.textContent=el.value+'%';}
function wyWallOff(){wyWallUse('','已改用預設底色');}
function wyWallDimSet(v){DB.set('wyWallDim',Math.max(0,Math.min(75,Number(v)||0)));wyWallApply();}
function wyWallSheet(){
 const dim=wyWallDim(),now=wyWallGet();
 const pv=now?'<div style="height:150px;border-radius:14px;background-image:url(&quot;'+now+'&quot;);background-size:cover;background-position:center top;border:1px solid rgba(255,255,255,.14)"></div>'
  :'<div onclick="wyWallOpenFile()" style="height:110px;border-radius:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border:1px dashed rgba(148,138,132,.7);background:rgba(255,255,255,.5);cursor:pointer"><div style="font-size:22px;color:var(--ink-soft)">＋</div><div style="font-size:12px;color:var(--ink-soft)">選一張圖當背景</div></div>';
 modal('<div class="mhd">網易雲背景</div>'
  +'<div style="font-size:11px;color:var(--ink-soft);line-height:1.7;margin-bottom:10px">選一張圖，壓小後存在這臺機裡，以後打開就是它。不想要了就取消。</div>'
  +pv
  +'<div class="row" style="gap:8px;margin-top:12px">'+(now?'<button class="btn full ghost" onclick="wyWallOpenFile()">換一張</button><button class="btn full ghost" onclick="wyWallOff()">取消背景</button>':'')+'</div>'
  +'<div class="row" style="justify-content:space-between;margin-top:14px"><span style="font-size:12px;color:var(--ink-soft)">壓暗程度（讓字清楚）</span><span id="wyWallDimV" style="font-size:12px;color:var(--ink)">'+dim+'%</span></div>'
  +'<input type="range" min="0" max="75" step="5" value="'+dim+'" style="width:100%;margin-top:6px" oninput="wyWallDimIn(this)">'
  +'<div style="font-size:12px;color:var(--ink);font-weight:600;margin-top:16px">一起聽頁面（兩版都留著，隨手切）</div>'+'<div class="row" style="gap:8px;margin-top:8px"><button class="btn full" id="wyVerNew" onclick="wyWzVerSet(\'new\')">新版</button><button class="btn full ghost" id="wyVerOld" onclick="wyWzVerSet(\'old\')">原本那版</button></div>'+'<div class="row" style="gap:8px;margin-top:14px"><button class="btn full" onclick="closeModal();wyWallApply()">好了</button></div>');try{var _vn=document.getElementById('wyVerNew'),_vo=document.getElementById('wyVerOld'),_o=wyWzVerGet()==='old';if(_vn&&_vo){_vn.className='btn full'+(_o?' ghost':'');_vo.className='btn full'+(_o?'':' ghost');}}catch(e){}
}
/* ---- 網易雲：一起聽（選角色 + AI 聊天） ---- */
function wyWin(){const f=document.getElementById('wyFrame');return f&&f.contentWindow?f.contentWindow:null;}
function wyCharPub(c,big){
 return {id:c.id,remark:c.remark||'',name:c.name||'',setting:String(c.setting||'').slice(0,1200),
  avatar:(big&&c.avatar&&String(c.avatar).length<160000)?c.avatar:''};
}
function wyCtx(){
 const f=wyWin();if(!f)return;
 const list=(chars||[]).map(function(c){return wyCharPub(c,false);});
 const pid=DB.get('wyPartner','');
 let partner=null;
 if(pid){const c=(chars||[]).find(function(x){return x.id===pid;});if(c)partner=wyCharPub(c,true);}
 let meAva=(wyStore&&wyStore.me)||'';
 if(!meAva&&userProfile&&userProfile.avatar&&String(userProfile.avatar).length<120000)meAva=userProfile.avatar;
 const me={name:(userProfile&&userProfile.name)||'我',avatar:meAva};
 try{f.postMessage({type:'wyCtx',chars:list,me:me,partner:partner},'*');}catch(e){}
}
function wyPick(id){
 DB.set('wyPartner',id);
 const f=wyWin();if(!f)return;
 const c=(chars||[]).find(function(x){return x.id===id;});
 try{f.postMessage({type:'wyPartner',partner:c?wyCharPub(c,true):null},'*');}catch(e){}
}
async function wyAsk(payload){
 const f=wyWin();if(!f)return;
 const cfg=activeApi();
 if(!cfg){try{f.postMessage({type:'wyErr',text:'還沒填 API，去設置裡填一個再來聊'},'*');}catch(e){}return;}
 const pid=DB.get('wyPartner','');
 const c=(chars||[]).find(function(x){return x.id===pid;})||{name:'他',setting:'話少、冷幽默，會一邊聽歌一邊嘴人。'};
 const nm=c.remark||c.name||'他';
 const sys='你現在和用戶一起戴著耳機聽同一首歌，正在聊天。\n'
  +'你扮演的角色叫「'+nm+'」，設定：'+String(c.setting||'').slice(0,1200)+'\n'
  +'現在播放的是：'+(payload.song||'一首歌')+'。\n'
  +'規則：像真人一起聽歌那樣說話，可以聊這首歌、聊當下心情、吐槽、安靜地說話；每句 10~40 字；不要旁白解釋、不要客服腔、不要每次都熱情洋溢；繁體中文。'
  +((typeof charRuleBlock==='function')?charRuleBlock(c,'你們是一邊聽歌一邊隨口聊天，口吻與世界觀照下面這份守，但話還是要像即時對話那樣短。'):'');
 const hist=(payload.history||[]).filter(function(m){return m&&m.content;}).map(function(m){return {role:m.role==='assistant'?'assistant':'user',content:String(m.content).slice(0,400)};});
 const msgs=[{role:'system',content:sys}].concat(hist);
 try{
  const raw=await sendChat(cfg,msgs);
  let t=String(raw||'').trim();
  t=t.replace(/^```[\s\S]*?```$/,'').trim();
  if(!t)t='（沒說話，只是把耳機往你這邊推了推）';
  try{f.postMessage({type:'wyReply',text:t.slice(0,600)},'*');}catch(e){}
 }catch(e){
  try{f.postMessage({type:'wyErr',text:'回不上話：'+friendly(e)},'*');}catch(_){}
 }
}

/* ---- 網易雲：跨桌面頁的迷你靈動島 ---- */
let wyPillS={playing:false,t:'',a:'',c:'',full:false},wyPillOffT='';
function wyPillState(d){
 wyPillS={playing:!!d.playing,t:String(d.t||''),a:String(d.a||''),c:String(d.c||''),full:!!d.full};
 if(!d.playing)wyPillOffT='';
 wyPillVis();
}
function wyPillVis(){
 const p=document.getElementById('wyPill');if(!p)return;
 const s=wyPillS,np=document.getElementById('netease');
 const inApp=np&&np.classList.contains('on');
 const show=!!(s.playing&&!s.full&&!inApp&&s.t&&s.t!==wyPillOffT);
 p.classList.toggle('on',show);
 p.classList.toggle('playing',show&&!!s.playing);
 if(!show)return;
 const cv=document.getElementById('wyPillCv');
 if(cv)cv.style.backgroundImage=s.c?('url('+s.c+')'):'';
 const t=document.getElementById('wyPillT'),a=document.getElementById('wyPillA');
 if(t)t.innerText=s.t;
 if(a)a.innerText=s.a||'網易雲音樂';
}
function wyPillTap(){const np=document.getElementById('netease');if(np&&np.classList.contains('on'))return;go('netease');}
function wyPillOff(e){if(e)e.stopPropagation();wyPillOffT=wyPillS.t;const p=document.getElementById('wyPill');if(p)p.classList.remove('on');}

function wyReload(){const f=document.getElementById('wyFrame');if(f){f.__mounted='';}wyMount();}
