export const WANDER_PREFS='wander-game-display-v1';
export function readWanderPrefs(raw){
 const base={frames:'auto',voice:true,chatAutoplay:false};
 if(typeof raw!=='string'||raw.length>256)return base;
 try{const data=JSON.parse(raw);return {frames:data?.frames==='battery'?'battery':'auto',voice:data?.voice!==false,chatAutoplay:data?.chatAutoplay===true};}
 catch{return base;}
}
export function mountWanderMenu(doc,{runtime,voice,prefs,prepare,closeMenu,clean,outfits,storage=localStorage}){
 const q=id=>doc.getElementById(id),nav=q('hideHud').parentElement,panel=q('potionMenu');
 const make=(tag,where,label)=>{const e=doc.createElement(tag);if(label)e.textContent=label;where.append(e);return e;};
 const btn=(where,label)=>{const e=make('button',where,label);e.type='button';return e;};
 for(const id of ['routesToggle','activityPotion','bookPotion','apiPotion'])
  q(id)?.addEventListener('click',closeMenu,{capture:true});
 const playSettings=btn(nav,'⚙︎');playSettings.id='wanderSettingsOpen';playSettings.setAttribute('aria-label','游戏设置');playSettings.setAttribute('aria-haspopup','dialog');
 const shell=make('dialog',doc.body);shell.id='wanderSettings';shell.setAttribute('aria-labelledby','wanderSettingsTitle');
 const settingHead=make('header',shell);
 const h=make('h2',settingHead,'游戏设置');h.id='wanderSettingsTitle';
 const done=btn(settingHead,'返回');done.onclick=()=>shell.close();
 shell.addEventListener('close',()=>{if(!q('chrome').classList.contains('clean'))playSettings.focus({preventScroll:true});});
 const rows=make('div',shell);rows.className='wanderSettingRows';
 const addGroup=(name,tip)=>{
  const group=make('section',rows);make('h3',group,name);if(tip)make('p',group,tip);
  const buttons=make('div',group);buttons.className='wanderSettingActions';return buttons;
 };
 const visual=addGroup('画面','自动模式按手机性能提速，省电模式最高 30 帧。');
 const fps=btn(visual);fps.id='wanderFpsSetting';visual.append(q('lightProfile'),q('streetWeather'));
 const clock=q('lightClock');if(clock)visual.append(clock);
 fps.hidden=typeof runtime.setFramePreference!=='function';
 const sound=addGroup('声音','关闭场景对白朗读会同时关闭自动播放和点听，字幕仍会显示。');
 const speech=btn(sound);speech.id='wanderVoiceSetting';
 const autoplay=btn(sound);autoplay.id='wanderChatAutoplay';
 const rain=q('wanderRainSound'),steps=q('wanderStepSound');if(rain)sound.append(rain);if(steps)sound.append(steps);
 const wallet=q('streetWallet');if(wallet){
  addGroup('随身物品').append(wallet);wallet.addEventListener('click',()=>shell.close(),{capture:true});
 }
 if(outfits){
  const wardrobe=btn(addGroup('换装','单独管理你的发型和衣服。'),'打开衣柜');wardrobe.id='wanderWardrobeOpen';
  wardrobe.setAttribute('aria-haspopup','dialog');wardrobe.setAttribute('aria-controls','wanderWardrobe');
  wardrobe.onclick=()=>{shell.close();outfits.open(prepare);};
 }
 const controls=addGroup('操作','左手摇杆移动，右手拖动转镜头，双指可缩放。');
 controls.append(q('routes').querySelector('[data-role="player"]').parentElement,q('follow'));
 if(q('companionLeads'))controls.append(q('companionLeads'));
 controls.append(q('zoomIn'),q('zoomOut'));
 // The modal intercepts the joystick. Selecting a body also returns to play.
 for(const control of controls.querySelectorAll('[data-role]'))
  control.addEventListener('click',()=>{if(shell.open)shell.close();},{capture:true});
 for(const id of ['follow','companionLeads'])q(id)?.addEventListener('click',()=>shell.close(),{capture:true});
 const hide=btn(controls,'隐藏界面');hide.onclick=()=>{shell.close();clean();};
 const feedback=make('p',shell);feedback.setAttribute('role','status');feedback.hidden=true;
 function paint(){
  fps.textContent=prefs.frames==='battery'?'帧率：省电 30':'帧率：自动';
  fps.setAttribute('aria-pressed',String(prefs.frames==='battery'));
  speech.textContent=prefs.voice?'场景对白朗读：开':'场景对白朗读：关';
  speech.setAttribute('aria-pressed',String(prefs.voice));
  autoplay.textContent=prefs.chatAutoplay?'聊天回复自动播放：开':'聊天回复自动播放：关';
  autoplay.setAttribute('aria-pressed',String(prefs.chatAutoplay));
  autoplay.disabled=!prefs.voice;
 
 }
 function applySound(){voice.setEnabled(prefs.voice);voice.setAutoplay?.(prefs.chatAutoplay);}
 function save(change){
  const next={...prefs,...change};
  try{storage.setItem(WANDER_PREFS,JSON.stringify(next));}
  catch{feedback.textContent='设置没存住，保持原来的选项。';feedback.hidden=false;return;}
  prefs=next;feedback.hidden=true;
  runtime.setFramePreference?.(next.frames);applySound();paint();
 }
 fps.onclick=()=>save({frames:prefs.frames==='auto'?'battery':'auto'});
 speech.onclick=()=>save({voice:!prefs.voice});
 autoplay.onclick=()=>{if(prefs.voice)save({chatAutoplay:!prefs.chatAutoplay});};
 function open(){
  if(shell.open||doc.querySelector('dialog[open]:not(.sceneConversation)'))return;
  closeMenu();prepare();feedback.hidden=true;shell.showModal();shell.scrollTop=0;
 }
 playSettings.onclick=open;
 doc.addEventListener('pointerdown',event=>{if(panel&&!panel.hidden&&!nav.contains(event.target))closeMenu();},{passive:true});
 const css=make('style',doc.head);
 css.textContent=`
 #chromeContent .quick{z-index:3}
 #chromeContent .quick #hideHud{margin-right:3px}
 #wanderSettingsOpen{position:fixed;right:var(--right);top:var(--top);width:40px;min-height:40px;padding:0;
  background:#272539bb;border-color:#efdbce60;color:#fff3e3;font-size:20px}
 
 #chrome.wander-menu-ready #journal{display:none!important}
 #wanderSettings{inset:var(--top) var(--right) var(--bottom) auto;width:clamp(245px,50vw,380px);max-height:92dvh;margin:0;overflow:auto;
  padding:12px;border:1px solid #dcc3d498;border-radius:13px;background:#231f30f5;color:#fff3e7}
 #wanderSettings::backdrop{background:#120b1e3d}
 #wanderSettings header{position:sticky;top:0;z-index:1;padding:3px 0 7px;background:#231f30;display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
 #wanderSettings h2,#wanderSettings h3{margin:0 0 3px;font-size:16px}
 #wanderSettings h2{font-size:20px}
 #wanderSettings section{margin:8px 0;padding:7px 9px;border-radius:7px;background:#ffffff0a}
 #wanderSettings p{font-size:12px;color:#e0cddd}
 #wanderSettings button{min-height:37px;white-space:normal;background:#3b334a;color:#fff2e8;border-color:#e3bdd061}
 #wanderSettings .wanderSettingActions{display:flex;flex-wrap:wrap;gap:5px}
 @media(orientation:portrait){#wanderSettings{width:min(91vw,380px)}}
 `;
 q('chrome').classList.add('wander-menu-ready');
 runtime.setFramePreference?.(prefs.frames);applySound();paint();
 return {open,close:closeMenu};
}
