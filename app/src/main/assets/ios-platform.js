/* iOS web edition: no Android bridge or real-device tools. */
/* X posting regression compatibility: the main HTML exceeds the contents API size limit. */
(function(){
'use strict';
if(typeof xaGen!=='function'||typeof xaSubmitPost!=='function'||typeof xaCompose!=='function'||typeof xdRender!=='function')return;
const renderX=xdRender,composeX=xaCompose;
xdRender=function(){if(XCOMP&&document.getElementById('xCmp'))return;return renderX.apply(this,arguments);};
xaCompose=function(){if(document.getElementById('xCmp'))return;return composeX.apply(this,arguments);};
xaSubmitPost=function xaSubmitPost(){
 const t=document.getElementById('xCmpTxt'); const txt=(t?t.value:'').trim();
 if(!t)return;
 if(!txt&&!XCMPIMG)return toast('先寫點東西或選一張圖片');
 if(txt.length>280)return toast('超過 280 字了');
 if(XEDIT){
  const p=XD.posts.find(x=>x.id===XEDIT);
  if(!p)return toast('原貼文不存在，請重新打開編輯');
  p.text=txt;p.edited=true;if(XCMPIMG)p.img=XCMPIMG;
  xaSave();xaCloseCompose();xdRender();toast('已更新');return;
 }
 const np={id:'u'+Date.now(),uid:'me',ts:Date.now(),time:clockOf(Date.now()),text:txt,likes:0,reposts:0,replies:0,views:xaRnd(txt+'v',900)+60,liked:false,reposted:false,img:XCMPIMG||'',replyList:[]};
 if(XQUOTE){const q=XD.posts.find(x=>x.id===XQUOTE);if(q){np.quote=XQUOTE;q.reposts=(q.reposts||0)+1;q.reposted=q.reposted||false;}}
 XD.posts.unshift(np);
 XQUOTE=null;
 xaSave();xaCloseCompose();XV='home';XTAB='for';xdRender();toast('已發佈');
};
xaGen=async function xaGen(interactive){
 if(XBUSY)return; const cfg=activeApi();
 if(!cfg){if(interactive)toast('先去設置裡加 API');return;}
 XBUSY=true;if(interactive)toast('正在讓 AI 刷 X…');
 const us=xaUsers(); const me=xaMe();
 const _mx=(typeof xMineUsers==='function')?xMineUsers():[];
 const _np=(typeof xNpcUsers==='function')?xNpcUsers():us.slice(1);
 /* v1206 之前把 48 個內置 NPC 跟機主自己的角色攤成同一串名單，模型永遠先撿前面的路人 */
 const _rl=(typeof xRosterLines==='function')?xRosterLines(me.name,_mx,_np,
   'posts 8 條裡至少 '+xQuota(8)+' 條的 name 必須是①裡的、notifs 6 條裡至少 '+xQuota(6)+' 條來自①、dms 3 個發信人裡至少 '+xQuota(3)+' 個來自①'):('角色名單：'+us.slice(1).map(function(u){return u.name;}).join('、')+'。\n');
 const prompt='你要產生一個 X（推特）時間線的資料，全部用繁體中文，只輸出合法 JSON，不要解釋、不要代碼塊。\n'
  +_rl
  +'紅線：「'+me.name+'」這個帳號由使用者本人掌管，你不能替他發貼文，也不能替他在私信裡說話——posts 與 notifs 的 name 一律不准寫「'+me.name+'」；dms 裡的每一條都是對方單方面發給他、留給他的小訊息，他還沒有回。\n'
  +'發私信來的人可以是認識他的，也可以是完全不認識的陌生人（第一次來搭話）。\n'
  +'要求：像真實 X，口語、短句、有情緒、有私心，不要露骨。\n'
  +'欄位：posts(8條,每條{name(名單裡的名字),time(如"2h"/"18m"/"昨天"),text(40-100字,第一人稱,可含情緒與日常細節,偶爾帶#話題),likes,reposts,replies,views})；\n'
  +'trends(6條,每條{cat(如"流行於你的時間線"),title(帶#),count})；\n'
  +'notifs(6條,每條{name,type(like/repost/follow),text(如"喜歡了你的貼文"),time})；\n'
  +'dms(3條,每條{name(發私信來的那個AI),msgs(3~5條,每一條都是TA主動發給我、留給我的話,不准有我回的內容,所以每條只有{text(10-35字),time}兩個欄位,不准出現side})。\n'
  +'所有內容要彼此呼應，像同一群人同一天在一個時間線上。';
 try{
  const raw=await sendChat(cfg,[{role:'system',content:'你是 X 時間線資料生成器，只回 JSON。'},{role:'user',content:prompt}]);
  const j=parseJsonLoose(raw);
  if(!j||!j.posts)throw new Error('解析失敗');
  const _pick=(typeof xUidRotator==='function')?xUidRotator(_mx,_np,us):function(nn){const u=us.find(function(x){return x.uid!=='me'&&x.name===String(nn||'').trim();});return u?u.uid:((us[1]||us[0]||{}).uid||'');};
  const orAI=()=>_pick('')||((us[1]||us[0]||{}).uid||'');
  const nameToUid=n=>{const nn=String(n==null?'':n).trim();if(!nn||nn===me.name||(me.handle&&nn===me.handle))return orAI();return _pick(nn)||orAI();};
  if(!Array.isArray(j.posts)||!j.posts.length)throw new Error('沒有可用的新貼文');
  const previousPosts=Array.isArray(XD.posts)?XD.posts:[];
  const keepIds=new Set(previousPosts.filter(p=>p&&p.uid==='me').map(p=>p.id));
  let changed=true;
  while(changed){changed=false;previousPosts.forEach(p=>{if(!p||!keepIds.has(p.id))return;[p.quote,p.rtOf].forEach(id=>{if(id&&!keepIds.has(id)){keepIds.add(id);changed=true;}});});}
  const preservedPosts=previousPosts.filter(p=>p&&keepIds.has(p.id));
  XD.posts=[];
  (j.posts||[]).forEach((p,i)=>{const uu=nameToUid(p.name);if(!uu||uu==='me')return;XD.posts.push({id:'g'+Date.now()+i,uid:uu,time:p.time||'1h',text:p.text||'',likes:+(p.likes||0),reposts:+(p.reposts||0),replies:+(p.replies||0),views:+(p.views||0),liked:false,reposted:false,img:'',replyList:[]});});
  if(Array.isArray(j.trends)&&j.trends.length)XD.trends=j.trends.map(t=>({cat:t.cat||'流行於你的時間線',title:t.title||'#',count:t.count||''}));
  if(Array.isArray(j.notifs)&&j.notifs.length)XD.notifs=j.notifs.map(n=>({type:n.type||'like',uid:nameToUid(n.name),text:n.text||'',time:n.time||''})).filter(n=>n.uid&&n.uid!=='me');
  if(Array.isArray(j.dms)&&j.dms.length)XD.dms=j.dms.map((d,i)=>({id:'g'+i,uid:nameToUid(d.name),msgs:(d.msgs||[]).map(m=>({side:'l',text:String((m&&m.text)||'').trim(),time:(m&&m.time)||''})).filter(m=>m.text)})).filter(d=>d.uid&&d.uid!=='me'&&d.msgs.length);
  try{
    if(xMineFirst()&&_mx.length){
      xRebalance(XD.posts,Math.min(xQuota(8),(XD.posts||[]).length),_mx);
      xRebalance(XD.notifs,Math.min(xQuota(6),(XD.notifs||[]).length),_mx);
      xRebalance(XD.dms,Math.min(xQuota(3),(XD.dms||[]).length),_mx);
      if(typeof xMineTop==='function'){xMineTop(XD.posts,8);xMineTop(XD.notifs,6);xMineTop(XD.dms,3);}
    }
  }catch(e){}
  const freshPosts=XD.posts;
  XD.posts=preservedPosts.concat(freshPosts);
  XD.me=me; xaSave(); xdRender();
  if(interactive)toast((typeof xMixNote==='function')?xMixNote(freshPosts,_mx):'時間線已刷新');
 }catch(e){ if(interactive)toast('生成失敗：'+(e&&e.message?e.message.slice(0,40):'未知')); }
 finally{ XBUSY=false; }
};
xaPickPostImg=function xaPickPostImg(){
 const inp=document.createElement('input');inp.type='file';inp.accept='image/*';
 const composer=document.getElementById('xCmp');
 inp.onchange=()=>{const f=inp.files&&inp.files[0];if(!f)return;compress(f,d=>{
  if(!composer||document.getElementById('xCmp')!==composer)return;
  XCMPIMG=d;
  const box=document.getElementById('xCmpImgBox');
  if(box)box.innerHTML='<div class="pimg"><img src="'+d+'"></div>';
 });};
 inp.click();
};
})();

(function(){
  const original=buildSys;
  buildSys=function(c,options){return original(c,options)+'\n【当前平台：iOS 网页版】你可以使用小爱机内的聊天、虚拟社交与应用功能，但不能操作真实手机、其他应用、读取屏幕或锁定应用。网页退到后台后可能被系统暂停，不要声称能够在后台持续运行或保证定时主动联系。';};
  function cleanDesktop(){if(typeof desktopItems!=='undefined'&&Array.isArray(desktopItems)){for(let i=desktopItems.length-1;i>=0;i--)if(desktopItems[i]?.key==='work')desktopItems.splice(i,1);}}
  const originalDesktop=renderDesktop;
  renderDesktop=function(){cleanDesktop();return originalDesktop.apply(this,arguments);};
  cleanDesktop();
})();
