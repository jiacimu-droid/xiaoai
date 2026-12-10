import {offeredCompanionVisual} from './companion-performance.mjs';
import {mountSceneDialogue} from './scene-dialogue.mjs';
import {makeWanderVoice} from './voice-controls.mjs';

const lastLines=8;
const messageLimit=300;
const text=(s,max)=>typeof s==='string'?s.trim().slice(0,max):'';

// Only actual typed exchanges belong in a street conversation's transcript.
 // Prior scripted choices are model context, not chat messages the player typed.
export function wanderConversationText({speaker,name,openingLines,lines,sending,seed}){
 const companion=speaker==='companion';
 const pending=sending?[{role:'user',text:sending,pending:true}]:[];
 const visible=[...(companion?openingLines:[]),...lines,...pending].slice(-lastLines);
 if(!visible.length)return seed.at(-1)?.reply??'';
 return visible.map(line=>(line.role==='user'?(line.pending&&!companion?'你（发送中）':'你'):name)+'：'+line.text).join('\n');
}

// Drafts stay in this game session, not transcript history or persistent storage.
export function createWanderDrafts(){
 const drafts=new Map();
 return {
  park(key,value,submitted){
   const draft=typeof value==='string'?value.slice(0,messageLimit):'';
   const trimmed=text(draft,messageLimit);
   drafts.delete(key);
   if(!trimmed||trimmed===submitted)return;
   if(drafts.size>=24)drafts.delete(drafts.keys().next().value);
   drafts.set(key,draft);
  },
  take(key){const draft=drafts.get(key)??'';drafts.delete(key);return draft;},
 };
}

// The same user/role-specific key is used for disk and temporary recovery.
export function createWanderConversationHistory(storage){
 const unsaved=new Map();
 function read(key){
  try{
   const list=JSON.parse(storage.getItem(key)??'[]');
   return Array.isArray(list)?list.slice(-lastLines).flatMap(m=>{
    const line=text(m?.text,500);
    return line&&['user','assistant'].includes(m?.role)?[{role:m.role,text:line}]:[];
   }):[];
  }catch{return [];}
 }
 function save(key,lines){
  const bounded=lines.slice(-lastLines);
  try{storage.setItem(key,JSON.stringify(bounded));unsaved.delete(key);return true;}
  catch{
   unsaved.delete(key);
   if(unsaved.size>=24)unsaved.delete(unsaved.keys().next().value);
   unsaved.set(key,bounded);
   return false;
  }
 }
 return {save,open(key){
  const lines=unsaved.get(key);
  return lines?{lines,saved:save(key,lines)}:{lines:read(key),saved:true};
 }};
}

export function mountGameConversations(doc,{native,session,storage=localStorage,stopDrive,roleSelect,residents=[],companionVoiceLevel=null,canCompanionVoiceLevel=()=>true,companionVisuals=()=>[],playCompanionVisual=()=>false}){
 function add(tag,parent,words){
  const el=doc.createElement(tag);if(words)el.textContent=words;parent.append(el);return el;
 }
 function button(words,parent){
  const el=add('button',parent,words);el.type='button';return el;
 }
 const route=doc.getElementById('follow')?.parentElement??doc.querySelector('.routeButtons');
 const modelButton=button('游戏 API',route);
 const {dialog:chat,name:names,panel:dialoguePanel,line:transcript,show:showChat}=mountSceneDialogue(doc,{id:'wanderGameChat',titleId:'gameChatTitle',lineId:'gameChatLines',close:false});
 const settings=add('dialog',doc.body);settings.id='wanderModelPicker';settings.setAttribute('aria-labelledby','gameModelTitle');
 add('style',doc.head,`
 #wanderModelPicker{box-sizing:border-box;width:min(520px,93vw);max-height:92dvh;overflow:auto;padding:15px;border:1px solid #c6ad80;border-radius:12px;background:#f3e7d2;color:#30271c}
 #wanderModelPicker::backdrop{background:#131a25aa}
 #wanderModelPicker h2{margin:0 0 8px;font-size:20px}
 #wanderModelPicker :is(button,select){color:#332c22;background:#fff5e6;border:1px solid #aa9778;border-radius:8px}
 #wanderGameChat #gameChatLines{white-space:pre-wrap;max-height:min(28dvh,9rem);overflow:auto;overflow-wrap:anywhere}
 #wanderModelPicker p{line-height:1.45}
 #wanderModelPicker select{max-width:100%;width:100%;margin-bottom:8px;padding:6px}
 `);
 add('h2',settings,'游戏 API').id='gameModelTitle';
 add('p',settings,'街坊和同行角色共用这里选中的模型。API 地址和密钥在手机应用的模型设置里填写。');
 const model=add('select',settings);model.setAttribute('aria-label','游戏模型');
 const panel=add('div',settings);panel.className='bookNav';
 const save=button('保存选择',panel),modelClose=button('返回',panel);
 const display=doc.defaultView?.WanderDisplayNative;
 if(display){
  const appearance=button('更换三维形象',panel);
  appearance.onclick=()=>{settings.close();display.postMessage('appearance');};
 }
 const bindings=add('div',settings);
 add('label',bindings,'同伴绑定的 App 角色').htmlFor=roleSelect.id;
 bindings.append(roleSelect);
 const residentSelects=new Map();
 for(const {id,name} of residents){
  const label=add('label',bindings,name+'的 App 角色');
  const select=add('select',bindings);select.id='wanderRole_'+id;label.htmlFor=select.id;
  residentSelects.set(id,select);
 }
 const bindingsStatus=add('p',bindings);bindingsStatus.setAttribute('role','status');
 const bindingKey=id=>id==='hashira_sanemi'?'wander-role-for-body-v1:avatars/sanemi.glb':'wander-resident-role-v1:'+id;
 const boundRole=id=>{
  try{
   const role=storage.getItem(bindingKey(id));
   return [...roleSelect.options].find(option=>option.value&&!option.dataset.builtin&&option.value===role)??null;
  }catch{return null;}
 };
 for(const [id,select] of residentSelects)select.onchange=()=>{
  try{
   if(select.value)storage.setItem(bindingKey(id),select.value);
   else storage.removeItem(bindingKey(id));
   bindingsStatus.textContent='角色绑定已保存。';
  }catch{
   select.value=boundRole(id)?.value??'';
   bindingsStatus.textContent='角色绑定没有保存。';
  }
 };
 function refreshBindings(){
  bindingsStatus.textContent='';
  for(const [id,select] of residentSelects){
   select.replaceChildren(new Option('街坊原角色',''),...[...roleSelect.options].filter(o=>o.value&&!o.dataset.builtin).map(o=>new Option(o.textContent,o.value)));
   select.value=boundRole(id)?.value??'';
  }
 }
 const modelStatus=add('p',settings);modelStatus.setAttribute('role','status');
 modelClose.onclick=()=>settings.close();
 const form=doc.getElementById('messageComposer'),input=doc.getElementById('gameChatInput');
 const submit=doc.getElementById('gameChatSubmit'),compose=doc.getElementById('talkPartner');
 names.tabIndex=-1;
 const empty=add('p',dialoguePanel,'还没有对话，你可以先开口。');
 empty.id='gameChatEmpty';empty.className='talkLine';empty.hidden=true;
 const status=add('p',dialoguePanel);status.className='talkStatus';status.setAttribute('role','status');
 const hear=button('听这句',dialoguePanel);hear.id='gameChatListen';hear.hidden=true;
 const audioStatus=add('p',dialoguePanel);audioStatus.className='talkStatus';
 audioStatus.setAttribute('role','status');audioStatus.hidden=true;
 const chatVoice=makeWanderVoice(native,session,({available,playing,status})=>{
  hear.hidden=!available;hear.textContent=playing?'停止语音':'听这句';
  hear.setAttribute('aria-pressed',String(playing));
  audioStatus.hidden=!status;audioStatus.textContent=status;
 },companionVoiceLevel?level=>{
  if(level===0||openChat?.speaker==='companion'&&chat.open&&!doc.hidden&&openChat.current())companionVoiceLevel(level);
 }:null,canCompanionVoiceLevel);
 const stay=button('稍等',dialoguePanel);stay.id='gameChatStay';stay.hidden=true;
 const drafts=createWanderDrafts();
 // A closed scene no longer accepts its in-flight result. Keep a one-time
 // notice for that exact conversation, not a fake message or a retry.
 const interrupted=new Map();
 const history=createWanderConversationHistory(storage);
 const historyStatus=add('p',dialoguePanel);historyStatus.id='gameChatHistoryStatus';
 historyStatus.className='talkStatus';historyStatus.setAttribute('role','status');
 function showHistoryStatus(saved){
  historyStatus.hidden=saved;
  historyStatus.textContent=saved?'':'对话暂未保存。退出游戏前可重新打开这段对话，游戏会再试一次。';
 }

 const localButton=button('',dialoguePanel);localButton.id='gameChatLocalAction';localButton.hidden=true;
 // This is a user's local scene action, never an action requested by model output.
 function refreshLocalAction(turn){
  const a=turn?.localAction;
  localButton.hidden=!(a&&turn.speaker==='companion'&&!doc.hidden&&a.available());
  localButton.disabled=localButton.hidden||turn?.pending||!!input.value.trim();
  if(!localButton.hidden&&localButton.textContent!==a.label)localButton.textContent=a.label;
 }
 doc.getElementById('gameChatClose').onclick=()=>{closeChat();compose.focus({preventScroll:true});};
 let openChat=null,modelRequest=0,departure=null,autoSpeak=false,autoPlaying=null;
 let localActionChecked=0;
 localButton.onclick=()=>{
  const turn=openChat,action=turn?.localAction;
  if(!turn||!action||!chat.open||turn.speaker!=='companion'||doc.hidden||turn.pending||
     input.value.trim()||!turn.current()||!action.available()){refreshLocalAction(turn);return;}
  closeChat();action.run();
 };
 hear.onclick=()=>{
  const turn=openChat;
  if(!turn||turn.speaker!=='companion'||!chat.open||doc.hidden||!turn.current()||turn.pending)return;
  void chatVoice.toggle(turn.role);
 };
 function holdDeparture(){
  if(!departure)return;
  if(departure.timer!==null)clearTimeout(departure.timer);departure=null;stay.hidden=true;
  status.textContent='先停在这里。';
 }
 stay.onclick=holdDeparture;
 input.addEventListener('input',()=>{holdDeparture();refreshLocalAction(openChat);});
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden){holdDeparture();chatVoice.clear();}});
 function closeChat(){
  const turn=openChat;openChat=null;autoPlaying=null;chatVoice.clear();
  if(turn){
   if(turn.pending){
    // A scene opening has no typed message, but it can lose its reply
    // on the same foreground boundary as a player-submitted turn.
    interrupted.delete(turn.key);
    if(interrupted.size>=24)interrupted.delete(interrupted.keys().next().value);
    interrupted.set(turn.key,turn.sending?'message':'arrival');
   }
   drafts.park(turn.key,input.value,turn.submitted);input.value='';
  }
  holdDeparture();form.hidden=true;compose.setAttribute('aria-expanded','false');
  localButton.hidden=true;
  if(chat.open)chat.close();
  turn?.onClose?.();
 }
 chat.addEventListener('close',()=>{if(!chat.open)closeChat();});
 function render(turn){
  const words=wanderConversationText(turn);
  if(transcript.textContent!==words){
   transcript.textContent=words;transcript.scrollTop=transcript.scrollHeight;
  }
  transcript.hidden=!words;
  empty.hidden=!!(words||status.textContent);
  refreshLocalAction(turn);
  submit.disabled=turn.pending;
 }
 async function models(){
  const rev=++modelRequest;
  holdDeparture();stopDrive();refreshBindings();model.replaceChildren();model.disabled=save.disabled=true;
  modelStatus.textContent='在读取应用已有的模型…';
  if(!settings.open)settings.showModal();
  try{
   const result=await native.call({type:'gameModels',session});
   if(!settings.open||rev!==modelRequest)return;
   for(const item of result.models??[]){
    if(typeof item?.id!=='string'||typeof item.label!=='string')continue;
    const option=new Option(item.label,item.id);option.disabled=item.disabled===true;model.append(option);
   }
   const usable=[...model.options].filter(o=>!o.disabled);
   if(!model.options.length){modelStatus.textContent='请先到应用的 API 设置添加接口，再回这里选择。';return;}
   if(!usable.length){model.selectedIndex=-1;model.disabled=false;modelStatus.textContent='保存的接口还没有填完整，请回应用的 API 设置补齐地址和密钥。';return;}
   const count='（'+usable.length+' / '+model.options.length+' 个接口可选）';
   if(usable.some(o=>o.value===result.selected)){
    model.value=result.selected;
    modelStatus.textContent='当前使用 '+model.selectedOptions[0].textContent+' '+count;
   }else{
    model.prepend(new Option('选择一个模型',''));
    model.value='';modelStatus.textContent='请选择要用的游戏模型。'+count;
   }
   model.disabled=false;save.disabled=!model.value;
  }catch(e){if(settings.open&&rev===modelRequest)modelStatus.textContent=e.message;}
 }
 modelButton.onclick=models;
 const chosenModel=()=>!!model.value&&model.selectedOptions[0]?.disabled!==true;
 model.onchange=()=>{save.disabled=!chosenModel();};
 save.onclick=async()=>{
  const rev=modelRequest,id=model.value;
  if(save.disabled||!chosenModel())return;
  save.disabled=model.disabled=true;
  try{
   await native.call({type:'setGameModel',session,model:id});
   if(settings.open&&rev===modelRequest)modelStatus.textContent='已保存。';
  }catch(e){if(settings.open&&rev===modelRequest)modelStatus.textContent=e.message;}
  finally{if(settings.open&&rev===modelRequest)save.disabled=model.disabled=false;}
 };
 function offerCompanionSpeech(turn,receipt){
  chatVoice.offer(turn.role,receipt);
  if(!autoSpeak||typeof receipt!=='string'||!(/^[a-f0-9-]{36}$/).test(receipt))return null;
  const playing=chatVoice.toggle(turn.role);autoPlaying=playing;
  void playing.finally(()=>{if(autoPlaying===playing)autoPlaying=null;});
  return playing;
 }
 async function speakOnArrival(turn,arrival){
  const valid=()=>openChat===turn&&chat.open&&!doc.hidden&&turn.current()&&arrival.current();
  if(!valid())return;
  turn.pending=true;status.textContent='等'+turn.name+'开口…';render(turn);
  try{
   const visuals=companionVisuals();
   const reply=await native.call({type:'gameChat',session,speaker:'companion',visuals,
    role:turn.role,scene:turn.scene(),recent:[],arrival:arrival.id,
    ...(arrival.meetingInvitationId?{meetingInvitationId:arrival.meetingInvitationId}:{}),
    ...(arrival.positions?{positions:arrival.positions}:{}),voiceForeground:true});
   if(!valid()){if(openChat===turn)closeChat();return;}
   const words=text(reply?.speech,500);
   const visual=offeredCompanionVisual(visuals,reply?.visual);
   if(visual)playCompanionVisual(visual);
   if(!words){if(!visual&&!(visuals.length&&reply?.quiet===true))throw Error('这次没有收到开场。你也可以先开口。');status.textContent='';return;}
   turn.lines=[...turn.lines,{role:'assistant',text:words}].slice(-lastLines);
   showHistoryStatus(history.save(turn.key,turn.lines));
   status.textContent='';offerCompanionSpeech(turn,reply.voiceReceipt);
  }catch(e){
   if(valid())status.textContent=e.message;
  }finally{
   if(openChat===turn){
    turn.pending=false;
    if(!arrival.current())closeChat();else render(turn);
   }
  }
 }
 form.onsubmit=async e=>{
  e.preventDefault();
  const turn=openChat,message=text(input.value,messageLimit);
  if(!turn||!message||turn.pending||doc.hidden)return;
  if(!turn.current()){closeChat();return;}
  holdDeparture();autoPlaying=null;chatVoice.clear();turn.pending=true;turn.sending=message;turn.submitted=message;status.textContent='等对方回复…';render(turn);
  const recent=[...turn.openingLines,...turn.lines].slice(-lastLines);
  try{
   const choices=turn.choices?.()??[];
   const visuals=turn.speaker==='companion'?companionVisuals():turn.visuals?.()??[];
   const reply=await native.call({type:'gameChat',session,speaker:turn.speaker,
    person:turn.person,role:turn.role,persona:turn.persona,scene:turn.scene(),recent,message,options:choices.map(({id,label})=>({id,label})),visuals,voiceForeground:true});
   if(openChat!==turn||!chat.open||doc.hidden||!turn.current())return;
   const words=text(reply?.speech,500);
   const visual=offeredCompanionVisual(visuals,reply?.visual);
   if(visual)(turn.speaker==='companion'?playCompanionVisual:turn.performVisual)?.(visual);
   if(!words&&!visual&&!(visuals.length&&reply?.quiet===true))throw new Error('角色这次没有给出可读的回复。');
   turn.sending=null;
   turn.lines=[...turn.lines,{role:'user',text:message},...(words?[{role:'assistant',text:words}]:[])].slice(-lastLines);
   showHistoryStatus(history.save(turn.key,turn.lines));
   const editing=input.value.trim()!==message;
   if(!editing)input.value='';
   turn.submitted=null;
   status.textContent='';
   const playback=turn.speaker==='companion'&&words?offerCompanionSpeech(turn,reply.voiceReceipt):null;
   const picked=choices.find(choice=>choice.id===reply.actionId);
   if(picked&&turn.enact&&!editing){
    status.textContent='准备'+picked.label+'。可以发消息，或点「稍等」。';
    stay.hidden=false;
    const planned={timer:null};departure=planned;
    const schedule=()=>{
     if(departure!==planned)return;
     planned.timer=setTimeout(()=>{
      departure=null;stay.hidden=true;
      if(openChat!==turn||!chat.open||doc.hidden||!turn.current())return;
      if(turn.enact(picked,words))closeChat();
      else status.textContent='这段路暂时走不通。';
     },6500);
    };
    if(playback)void playback.then(schedule,schedule);else schedule();
   }
  }catch(e){
   if(openChat===turn&&chat.open){
    // Once the error is visible, the unchanged input is a retry draft.
    // While a request is still in flight, closing keeps excluding that text.
    turn.submitted=null;
    status.textContent=e.message;
   }
  }finally{
   if(openChat===turn){turn.pending=false;turn.sending=null;render(turn);}
  }
 };
 return {
  open({speaker,person,role,name,persona='',seed=[],scene,current,choices,enact,onClose,arrival,localAction,visuals,performVisual}){
   if(chat.open||!current()||doc.hidden||arrival&&(speaker!=='companion'||!arrival.current()))return false;
   stopDrive();
   const key='wander-game-chat-v1:'+speaker+':'+(speaker==='companion'?role:person+(role?':'+role:''));
   const openingLines=seed.flatMap((line,index)=>[
    ...(index>0?[{role:'user',text:line.ask}]:[]),{role:'assistant',text:line.reply}]);
   const {lines,saved}=history.open(key);
   showHistoryStatus(saved);
   openChat={speaker,person,role,name,persona,seed,scene,current,key,openingLines,lines,pending:false,choices,enact,onClose,localAction,visuals,performVisual};
   chat.toggleAttribute('data-companion-chat',speaker==='companion');
   names.textContent=name;input.value=drafts.take(key);
   const unfinished=interrupted.get(key);
   interrupted.delete(key);
   status.textContent=arrival?'等'+name+'开口…':unfinished==='arrival'?
    '刚才切出了对话，开场没能确认。你也可以先开口。':unfinished==='message'?
    '刚才离开了对话，没能确认上一句的结果。游戏没有自动重发。':'';
   input.placeholder='发给'+name;
   input.setAttribute('aria-label',input.placeholder);
   render(openChat);form.hidden=false;compose.setAttribute('aria-expanded','true');
   // Keep the visible and accessible recipient even before any words exist.
   showChat();(transcript.hidden?names:transcript).focus({preventScroll:true});
   if(arrival)void speakOnArrival(openChat,arrival);
   return true;
  },
  openSettings:models,boundRole,setVoiceEnabled:on=>chatVoice.setEnabled(on),
  setAutoplay(on){
   autoSpeak=on===true;
   if(!autoSpeak&&autoPlaying){autoPlaying=null;chatVoice.stop();}
  },
  close(){if(settings.open)settings.close();closeChat();},
  isTalkingTo:id=>chat.open&&openChat?.person===id,
  refresh(){
   if(!chat.open||!openChat)return;
   if(!openChat.current()){closeChat();return;}
   if(openChat.localAction&&performance.now()-localActionChecked>=250){
    localActionChecked=performance.now();refreshLocalAction(openChat);
   }
  },
  get isOpen(){return chat.open||settings.open;},
 };
}
