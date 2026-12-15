// ===== NAV =====

window.addEventListener('message',function(e){
 const d=e.data||{};
 if(!d||typeof d.type!=='string'||d.type.indexOf('wy')!==0)return;
 if(d.type==='wyReady'){wyCtx();return;}
 if(d.type==='wyFull'){const bar=document.querySelector('.page.wy .wy-bar');if(bar)bar.style.display=d.on?'none':'';return;}
 if(d.type==='wyPick'){wyPick(d.id);return;}
 if(d.type==='wyPlay'){wyPillState(d);return;}
 if(d.type==='wyAsk'){wyAsk(d);return;}
 if(d.type==='wyPut'){wyPut(d.k,d.v);return;}
});

function stopChatVoice(){try{if(__vAudio){__vAudio.pause();__vAudio.currentTime=0;__vAudio=null;}}catch(e){}}
/* v1222：桌面重繪是整個 App 最貴的一步（要重建所有組件與 iframe）。
   以前一按返回就同步重建，手指抬起後畫面要卡一下才有反應。
   現在先把桌面顯示出來，下一幀再重建內容，過場就不會頓。 */
let __deskRenderPending=false;
/* v1222：好友列每次重畫都會重新解碼一次頭像，圖多就拖慢進出微信。
   畫完再統一掛上延遲解碼與 async 解碼，列表本身不變、手感卻順很多。 */
function wxAvatarCalm(){
 try{
  var imgs=document.querySelectorAll('#charList img,#contactsUserList img');
  for(var i=0;i<imgs.length;i++){imgs[i].loading='lazy';imgs[i].decoding='async';imgs[i].draggable=false;}
 }catch(e){}
}

function deskRenderSoon(){
 /* 桌面上還空著（剛開機、還沒畫過）就別延後了，先畫出來再說 */
 var tr=document.getElementById('deskTrack');
 if(tr&&!tr.children.length){try{renderDesktop();}catch(e){}try{if(typeof syncCmpFrames==='function')syncCmpFrames();}catch(e){}return;}
 if(__deskRenderPending)return;
 __deskRenderPending=true;
 const run=function(){
  __deskRenderPending=false;
  try{renderDesktop();}catch(e){}
  try{if(typeof syncCmpFrames==='function')syncCmpFrames();}catch(e){}
 };
 const raf=(typeof requestAnimationFrame==='function')?requestAnimationFrame:function(f){setTimeout(f,16)};
 raf(function(){setTimeout(run,0);});
}

function go(id){
if(id!=='workbench')window.XaWorkbench?.leave();
if(id!=='cardtheatre'&&typeof stgDeactivate==='function')stgDeactivate();
if(id!=='chat'&&typeof stopChatVoice==='function')stopChatVoice();
document.querySelectorAll('.page').forEach(p=>p.classList.remove('on'));
const target=document.getElementById(id);
if(target)target.classList.add('on');
if(typeof wyPillVis==='function')wyPillVis();
if(id==='home'){deskRenderSoon();}
if(id!=='home'&&typeof releaseCmpFrames==='function')releaseCmpFrames();
if(id==='settings'){renderApi();if(typeof renderTts==='function')renderTts();if(typeof renderSettings==='function')renderSettings();try{v1207SettingsRender();}catch(e){}try{v1222SettingsRender();}catch(e){}try{xaLogStat();}catch(e){}}
/* v1222：進微信只畫當前那一欄。以前一次把對話、通訊錄、朋友圈、我全部重畫，
   光是為了回到聊天列表就把朋友圈整面牆重建一遍，退出／返回都跟著頓。 */
if(id==='wechat'){switchWxTab('chats');wxAvatarCalm();}
if(id==='workbench')window.XaWorkbench?.open();
if(id==='world')renderWb();
if(id==='beauty')renderBeauty();
if(id==='phonecheck'&&typeof pchRender==='function')pchRender();
if(id==='profile')renderProfile();
 if(id==='xapp'&&typeof xaBoot==='function'){document.body.classList.remove('kb-x');xaBoot();}
 if(id!=='xapp'&&typeof xaLiveStop==='function')xaLiveStop();
if(id==='aigu'&&typeof aiguMount==='function')aiguMount();
 if(id==='gamehall'&&typeof renderGhall==='function')renderGhall();
 if(id==='netease'&&typeof wyMount==='function')wyMount();
 if(id==='mail'&&typeof mailInit==='function')mailInit();
 if(id==='benti'&&typeof CXCore!=='undefined')CXCore.boot();
 if(id==='xiaojuchang'&&typeof xjcBoot==='function')xjcBoot();
 if(id==='cardtheatre'&&typeof stgBoot==='function')stgBoot();
 if(id==='ayi'&&typeof ayiBoot==='function')ayiBoot();
 if(id==='live'&&typeof lvBoot==='function')lvBoot();
  if(id!=='live'&&typeof lvSleep==='function')lvSleep();
}
function home(){closeDrawer();go('home')}
