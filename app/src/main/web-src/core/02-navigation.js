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
function go(id){
if(id!=='chat'&&typeof stopChatVoice==='function')stopChatVoice();
document.querySelectorAll('.page').forEach(p=>p.classList.remove('on'));
const target=document.getElementById(id);
if(target)target.classList.add('on');
if(typeof wyPillVis==='function')wyPillVis();
if(id==='home'){renderDesktop();if(typeof syncCmpFrames==='function')syncCmpFrames();}
if(id!=='home'&&typeof releaseCmpFrames==='function')releaseCmpFrames();
if(id==='settings'){renderApi();if(typeof renderTts==='function')renderTts();if(typeof renderSettings==='function')renderSettings();try{v1207SettingsRender();}catch(e){}try{v1215SettingsRender();}catch(e){}try{xaLogStat();}catch(e){}}
if(id==='wechat'){switchWxTab('chats');renderChars();renderContacts();renderMoments();renderMeProfile();}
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
 if(id==='ayi'&&typeof ayiBoot==='function')ayiBoot();
 if(id==='live'&&typeof lvBoot==='function')lvBoot();
  if(id!=='live'&&typeof lvSleep==='function')lvSleep();
}
function home(){closeDrawer();go('home')}
