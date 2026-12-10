// Keep exploration controls anchored and leave the real scene unobstructed.
export function mountClearHud(doc,{talk,activities,prepare,openActivities,openMap}){
 const $=id=>doc.getElementById(id),host=$('chromeContent');
 const add=(tag,parent,text)=>{const e=doc.createElement(tag);if(text)e.textContent=text;parent.append(e);return e;};
 const button=(parent,text,action)=>{const e=add('button',parent,text);e.type='button';e.onclick=action;return e;};
 const dock=add('div',host);dock.id='wanderMapDock';
 const bar=add('div',dock);bar.id='wanderMapActions';
 talk.id='talkPartner';talk.setAttribute('aria-label','聊天');talk.title='聊天';
 talk.replaceChildren(doc.createElement('span'));talk.firstElementChild.className='wanderChatGlyph';
 talk.firstElementChild.setAttribute('aria-hidden','true');bar.append(talk);
 const home=button(bar,'⌂',()=>openMap(true));home.id='miniMapHome';home.title='找家';home.setAttribute('aria-label','在地图上找家');
 const task=button(bar,'任务',open);task.id='miniMapTasks';task.setAttribute('aria-haspopup','dialog');
 task.setAttribute('aria-controls','wanderTasks');
 bar.insertBefore(home,talk);
 const opening=button(dock,'先去点亮两盏灯',open);opening.id='openingStreetCue';opening.hidden=true;
 opening.setAttribute('aria-controls','wanderTasks');
 let openingSeen=false;
 const dialog=add('dialog',doc.body);dialog.id='wanderTasks';dialog.setAttribute('aria-labelledby','wanderTasksTitle');
 const head=add('header',dialog);add('h2',head,'任务').id='wanderTasksTitle';
 button(head,'返回',()=>dialog.close());
 const body=add('section',dialog);body.className='wanderTaskBody';
 add('h3',body,'当前目标');
 for(const id of ['firstGuide','goal','storyHelp']){const e=$(id);if(e)body.append(e);}
 const notes=add('details',body);notes.id='openingStoryNotes';notes.hidden=true;
 add('summary',notes,'读过的线索');const noteList=add('ol',notes);
 let renderedNotes=null;
 function storyNotes(lines){
  if(lines===renderedNotes)return;
  renderedNotes=lines;notes.hidden=lines.length===0;
  if(notes.hidden)notes.open=false;
  noteList.replaceChildren();for(const line of lines)add('li',noteList,line);
 }
 button(dialog,'查看全部任务',()=>{dialog.close();openActivities();}).id='allWanderTasks';
 if(activities)activities.hidden=true;
 const title=host.querySelector('.top h1');if(title)title.hidden=true;
 const original=$('wanderTaskDetails');if(original){
  // Retain initial loading and errors, but not the active task.
  const css=add('style',doc.head);
  css.textContent='#wanderTaskDetails.wander-ready:not(:has(#fault:not([hidden]))){display:none}';
 }
 const miniStyle=add('style',doc.head);
 miniStyle.textContent=`
 #wanderMapDock{position:absolute;z-index:4;left:var(--left);top:var(--top);width:clamp(107px,17vw,143px);pointer-events:none}
 #wanderMapDock #miniMap{position:relative;top:auto;left:auto;right:auto;width:100%;z-index:auto}
 #openingStreetCue{margin-top:5px;min-height:33px;max-width:100%;padding:4px 8px;
  border:1px solid #dbc68f9e;border-radius:8px;background:#201d29ef;color:#f8e2ad;font-size:12px;pointer-events:auto}
 body.wander-talking #openingStreetCue{visibility:hidden}
 #wanderMapActions{margin-top:4px;display:flex;align-items:center;gap:4px;pointer-events:auto}
 #wanderMapActions button{min-height:36px;min-width:36px;padding:3px 6px;background:#211e2be8;color:#fff3e9;border:1px solid #dfd1c87e;border-radius:8px;font-size:12px;justify-content:center}
 #wanderMapActions #talkPartner{min-height:36px}
 #chromeContent div.quick:has(#wanderSettingsOpen){padding-right:45px}
 #xiaoWanderMap{max-width:min(365px,90vw);padding:12px;border:1px solid #dfd1c87e;border-radius:12px;background:#211e2bf5;color:#fff3e9}
 #xiaoWanderMap h2{margin:0 0 8px;font-size:19px}#xiaoWanderMap button{min-height:36px;margin:2px}
 .wanderChatGlyph{width:14px;height:11px;position:relative;border:1px solid currentColor;border-radius:3px;display:inline-block}
 .wanderChatGlyph::after{content:'';position:absolute;bottom:-3px;left:2px;width:4px;height:4px;border-left:1px solid currentColor;border-bottom:1px solid currentColor;transform:skewY(-30deg);background:#211e2b}
 #chromeContent .stick,#chromeContent .stick[data-active=true]{background:transparent;border:1px solid #fff9;box-shadow:0 1px 6px #15141e65}
 #chromeContent .stick i,#chromeContent .stick[data-active=true] i{background:transparent;border:1px solid #fffe;box-shadow:0 1px 5px #15141e90}
 #chromeContent .drive-label{display:none}
 #chromeContent .messageDock{top:calc(var(--top) + clamp(97px,17dvh + 54px,136px))}
 body.wander-talking #chromeContent .messageDock{top:auto;bottom:var(--bottom);left:50%;transform:translateX(-50%)}
 body.wander-talking #chromeContent #messageComposer{width:min(430px,66vw)}
 body.wander-talking #chromeContent #wanderGameChat{bottom:calc(var(--bottom) + 51px)}
 #wanderTasks{inset:var(--top) auto auto var(--left);width:min(285px,85vw);max-height:calc(100dvh - var(--top) - 8px);margin:0;overflow:auto;
  padding:10px 12px;border:1px solid #dfd1c87e;border-radius:12px;background:#211e2bf5;color:#fff3e9}
 #wanderTasks::backdrop{background:#0d0e1633}
 #wanderTasks header{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:8px}
 #wanderTasks h2{margin:0;font-size:19px}
 #wanderTasks h3{margin:2px 0 6px;font-size:13px}
 #wanderTasks button{min-height:36px;white-space:normal}
 .wanderTaskBody{border-block:1px solid #fff2;padding:8px 0;margin-bottom:8px}
 #wanderTasks #firstTitle{font-size:13px}
 #openingStoryNotes{margin-top:8px;border-top:1px solid #fff2;padding-top:6px;color:#f5e1b9}
 #openingStoryNotes summary{padding:6px 1px;cursor:pointer;font-size:13px}
 #openingStoryNotes ol{margin:5px 0 3px;padding-inline-start:20px;color:#fcefed;font-size:13px}
 #openingStoryNotes li+li{margin-top:7px}
 body.wander-talking #wanderMapDock,body[data-arcade-round]:not([data-arcade-round="idle"]) #wanderMapDock{visibility:hidden}
 #chromeContent .top.wander-compact{top:auto;bottom:calc(var(--bottom) + 52px);left:calc(var(--left) + 91px);width:min(39vw,255px);max-height:30dvh;overflow:auto}
 #chromeContent .top.wander-compact:not(:has(:is(#roleSpeech,#storyLine,#handStatus,#metroMessage,#teaMessage,#fault,#stopFreeRoam,#listenRole,#voiceStatus):not([hidden]))){visibility:hidden}
 `;
 // Close only from an explicit gameplay action, never from the dialog's buttons.
 body.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.disabled&&!e.defaultPrevented)dialog.close();});
 function open(){
  if(dialog.open||doc.querySelector('dialog[open]'))return false;
  openingSeen=true;opening.hidden=true;prepare();dialog.showModal();return true;
 }
 return {dock,open,storyNotes,opening(active){const hidden=!active||openingSeen;if(opening.hidden!==hidden)opening.hidden=hidden;},ready(){if(original&&!original.classList.contains('wander-ready'))original.classList.add('wander-ready');}};
}
