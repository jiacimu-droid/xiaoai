const lastLines=8;
const text=(s,max)=>typeof s==='string'?s.trim().slice(0,max):'';

export function mountGameConversations(doc,{native,session,storage=localStorage,stopDrive}){
 function add(tag,parent,words){
  const el=doc.createElement(tag);if(words)el.textContent=words;parent.append(el);return el;
 }
 function button(words,parent){
  const el=add('button',parent,words);el.type='button';return el;
 }
 const route=doc.getElementById('follow')?.parentElement??doc.querySelector('.routeButtons');
 const modelButton=button('游戏 API',route);
 const chat=add('dialog',doc.body);chat.id='wanderGameChat';chat.setAttribute('aria-labelledby','gameChatTitle');
 const settings=add('dialog',doc.body);settings.id='wanderModelPicker';settings.setAttribute('aria-labelledby','gameModelTitle');
 add('style',doc.head,`
 :is(#wanderModelPicker,#wanderGameChat){box-sizing:border-box;width:min(520px,93vw);max-height:92dvh;overflow:auto;padding:15px;border:1px solid #c6ad80;border-radius:12px;background:#f3e7d2;color:#30271c}
 :is(#wanderModelPicker,#wanderGameChat)::backdrop{background:#131a25aa}
 :is(#wanderModelPicker,#wanderGameChat) h2{margin:0 0 8px;font-size:20px}
 :is(#wanderModelPicker,#wanderGameChat) :is(button,select,textarea){color:#332c22;background:#fff5e6;border:1px solid #aa9778;border-radius:8px}
 :is(#wanderModelPicker,#wanderGameChat) p{line-height:1.45}
 #wanderGameChat{inset:auto auto var(--bottom) 50%;transform:translateX(-50%);margin:0;max-height:43dvh;padding:8px 12px}
 #wanderGameChat::backdrop{background:#131a2524}
 #wanderGameChat textarea{min-height:34px}
 #wanderGameChat #gameChatLines{max-height:14dvh}
 #wanderGameChat form{display:flex;align-items:flex-end;gap:7px}
 #wanderGameChat textarea{width:100%;min-height:34px;max-height:20dvh;resize:vertical;padding:7px;font:inherit}
 #wanderGameChat #gameChatLines{max-height:14dvh;overflow:auto;margin:7px 0}
 #wanderGameChat #gameChatLines:empty{display:none}
 #wanderGameChat .bookNav button{min-height:32px;padding:3px 7px}
 #wanderGameChat form button{min-height:35px}
 #wanderGameChat h2{font-size:16px;margin-bottom:4px}
 #wanderGameChat #gameChatLines p{margin:0 0 6px;white-space:pre-wrap;overflow-wrap:anywhere}
 #wanderModelPicker select{max-width:100%;width:100%;margin-bottom:8px;padding:6px}
 `);
 add('h2',settings,'游戏 API').id='gameModelTitle';
 add('p',settings,'街坊和同行角色共用这里选中的模型。API 地址和密钥在手机应用的模型设置里填写。');
 const model=add('select',settings);model.setAttribute('aria-label','游戏模型');
 const panel=add('div',settings);panel.className='bookNav';
 const save=button('保存选择',panel),modelClose=button('返回',panel);
 const modelStatus=add('p',settings);modelStatus.setAttribute('role','status');
 modelClose.onclick=()=>settings.close();
 const names=add('h2',chat);names.id='gameChatTitle';names.tabIndex=-1;names.setAttribute('autofocus','');
 const transcript=add('div',chat);transcript.id='gameChatLines';transcript.setAttribute('aria-live','polite');
 const form=add('form',chat);
 const input=add('textarea',form);input.maxLength=300;input.placeholder='想说点什么？';input.setAttribute('aria-label','想说的话');
 const submit=button('发送',form);submit.type='submit';
 const status=add('p',chat);status.setAttribute('role','status');
 const chatRow=add('div',chat);chatRow.className='bookNav';
 const showSettings=button('游戏 API',chatRow),leave=button('回到街上',chatRow);
 leave.onclick=()=>chat.close();
 let openChat=null,modelRequest=0;
 function clearChat(){
  const previous=openChat;openChat=null;previous?.onClose?.();doc.body.classList.remove('wander-talking');
 }
 chat.addEventListener('close',()=>{if(!chat.open)clearChat();});
 function history(key){
  try{
   const list=JSON.parse(storage.getItem(key)??'[]');
   return Array.isArray(list)?list.slice(-lastLines).flatMap(m=>{
    const line=text(m?.text,500);
    return line&&['user','assistant'].includes(m?.role)?[{role:m.role,text:line}]:[];
   }):[];
  }catch{return [];}
 }
 function render(turn){
  transcript.replaceChildren();
  if(turn.seed.length)add('p',transcript,turn.name+'：'+turn.seed.at(-1).reply);
  for(const item of turn.lines)add('p',transcript,(item.role==='user'?'你':turn.name)+'：'+item.text);
  transcript.scrollTop=transcript.scrollHeight;
  input.disabled=submit.disabled=turn.pending;
 }
 async function models(){
  const rev=++modelRequest;
  stopDrive();model.replaceChildren();model.disabled=save.disabled=true;
  modelStatus.textContent='在读取应用已有的模型…';
  if(!settings.open)settings.showModal();
  try{
   const result=await native.call({type:'gameModels',session});
   if(!settings.open||rev!==modelRequest)return;
   for(const item of result.models??[]){
    if(typeof item?.id==='string'&&typeof item.label==='string')model.append(new Option(item.label,item.id));
   }
   if(!model.options.length){modelStatus.textContent='请先到应用的 API 设置添加一个文字模型，再回这里选择。';return;}
   if([...model.options].some(o=>o.value===result.selected)){
    model.value=result.selected;
    modelStatus.textContent='当前使用 '+model.selectedOptions[0].textContent;
   }else{
    model.prepend(new Option('选择一个模型',''));
    model.value='';modelStatus.textContent='请选择要用的游戏模型。';
   }
   model.disabled=false;save.disabled=!model.value;
  }catch(e){if(settings.open&&rev===modelRequest)modelStatus.textContent=e.message;}
 }
 modelButton.onclick=showSettings.onclick=models;
 model.onchange=()=>{save.disabled=!model.value;};
 save.onclick=async()=>{
  const rev=modelRequest,id=model.value;
  if(save.disabled||!id)return;
  save.disabled=model.disabled=true;
  try{
   await native.call({type:'setGameModel',session,model:id});
   if(settings.open&&rev===modelRequest)modelStatus.textContent='已保存。';
  }catch(e){if(settings.open&&rev===modelRequest)modelStatus.textContent=e.message;}
  finally{if(settings.open&&rev===modelRequest)save.disabled=model.disabled=false;}
 };
 form.onsubmit=async e=>{
  e.preventDefault();
  const turn=openChat,message=text(input.value,300);
  if(!turn||!message||turn.pending||doc.hidden)return;
  turn.pending=true;status.textContent='等对方回复…';render(turn);
  const recent=[...turn.openingLines,...turn.lines].slice(-lastLines);
  try{
   const reply=await native.call({type:'gameChat',session,speaker:turn.speaker,
    person:turn.person,role:turn.role,persona:turn.persona,scene:turn.scene(),recent,message,voiceForeground:true});
   if(openChat!==turn||!chat.open||doc.hidden||!turn.current())return;
   const words=text(reply?.speech,500);
   if(!words)throw new Error('角色这次没有给出可读的回复。');
   turn.lines=[...turn.lines,{role:'user',text:message},{role:'assistant',text:words}].slice(-lastLines);
   try{storage.setItem(turn.key,JSON.stringify(turn.lines));}catch{}
   input.value='';status.textContent='';
  }catch(e){
   if(openChat===turn&&chat.open)status.textContent=e.message;
  }finally{
   if(openChat===turn){turn.pending=false;render(turn);}
  }
 };
 return {
  open({speaker,person,role,name,persona='',seed=[],scene,current,onClose}){
   if(chat.open||!current()||doc.hidden)return false;
   stopDrive();
   const key='wander-game-chat-v1:'+speaker+':'+(speaker==='resident'?person:role);
   const openingLines=seed.flatMap((line,index)=>[
    ...(index>0?[{role:'user',text:line.ask}]:[]),{role:'assistant',text:line.reply}]);
   openChat={speaker,person,role,name,persona,seed,scene,current,onClose,key,openingLines,lines:history(key),pending:false};
   names.textContent=name;input.value='';status.textContent='';
   render(openChat);chat.showModal();doc.body.classList.add('wander-talking');names.focus({preventScroll:true});return true;
  },
  close(){if(settings.open)settings.close();if(chat.open)chat.close();clearChat();},
  refresh(){if(chat.open&&openChat&&!openChat.current())chat.close();},
  get isOpen(){return chat.open||settings.open;},
 };
}
