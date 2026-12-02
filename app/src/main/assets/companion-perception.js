(function(g){
'use strict';
const rpc=g.xaPerceptionRpc;
if(!rpc)return;
let state=null, busy=new Map(),generation=0,visionFeedback='';
const role=id=>(typeof chars!=='undefined'?chars:[]).find(c=>String(c.id)===String(id));
async function sync(){
 const s=await rpc('perception_status');if(!s?.ok)return;
 if(state&&state.session!==s.session)visionFeedback='';
 if(state&&(state.session!==s.session||state.enabled!==s.enabled||state.role!==s.role||state.revision!==s.revision)){
  generation++;for(const ctrl of busy.values())ctrl.abort();
 }
 state=s;
 g.XaFloating?.refresh();
 const b=document.getElementById('xaPerceptionSettings');
 if(b)b.textContent='后台感知 · '+(s.enabled?(s.fast?'1分钟高频':s.awake?'清醒中 · 5分钟':'等待唤醒'):'已关闭');
 const e=document.getElementById('xaShareEntry');
 if(e){e.textContent=s.sharing?'结束共享':'共享屏幕';e.title=s.sharing?(visionFeedback||s.shareFeedback||'等待画面'):'';}
}
function pending(c){return Array.isArray(c.perceptionReminders)?c.perceptionReminders:[];}
// Adapt Lulu1 ProactiveDecisionPrompt.kt continuingLifeDecisionGuide,
// sharedFullLifeDecisionGuide and onlineRenewalDecisionInstruction to the
// actions actually supported by XiaoAi. No extra model call or shadow persona.
const LIFE_GUIDE='\n【同一个人的连续生活决定｜私聊与独处共用】收到新消息时优先理解这次联系，但本人的生活、兴趣、关系、愿望和责任仍在。一个旧细节、今天自己的见闻、兴趣或好奇，即使对方没回话，也可自然引出关心、分享或新的念头。想说话、想分享、想提醒或想做自己的事，顺势直接说、做就是常态；对方没有发新消息也可以主动开口。不要因为脑补会打扰就压下真实意愿，也不为了感知而硬造消息。明确拒绝和实际权限优先。未回复不证明忙碌，亮屏不证明正在学习或没有睡着；过去的猜测不是现在的事实。';
const WINDOW_GUIDE='\n【自主续醒与复盘】感知窗口只是程序的资源调度，不是你困了、闹钟响了或发生了一件新事情。将现在的时间、真实互动与自己的记忆、关系、近况交叉联想，先想此刻真正浮现的念头，再决定是否联系、是否继续在线；这两个决定相互独立。未完成的约定与关切仍可延续，一次发言或沉默不等于目标达成，休眠也不等于放弃。没有新变化可以保持原状，不为整理而造任务。';
const EXPRESSION_GUIDE='\n【自然发言】从本人的性格、所知、立场和此刻在意之处理解情境；说出口的内容只是想对这个人说的话，调度频率、醒来原因、内部任务、复盘和系统回执留在内部。普通感知不报时、不宣布五分钟到了或感知开始，不套用提醒句式。明确约定到期也直接推进原来在意的事情，不默认念出计时或任务名称；只有对方真的要求报时、时间本身是必要信息，或本人自然有理由提时间时才说时间。心声和发言分开，不把心声改写为通知。';
function continuingContext(c){
 const own=typeof c.lastPerceptionThought==='string'?c.lastPerceptionThought.slice(0,600):'';
 const tasks=pending(c).map(r=>({id:r.id,goal:r.note,dueAt:new Date(r.at).toISOString()}));
 return LIFE_GUIDE+WINDOW_GUIDE+EXPRESSION_GUIDE+'\n【本人延续的状态】'+JSON.stringify({previousPrivateThought:own,commitments:tasks})+'。旧想法是当时的主观状态，不是新的事实；只在此刻仍相关时沿用。';
}
async function armReminders(c){
 if(!state?.enabled||String(state.role)!==String(c.id))return;
 const at=pending(c).reduce((min,r)=>min===0?r.at:Math.min(min,r.at),0);
 const r=await rpc('perception_adjust',{role:String(c.id),revision:state.revision,mode:'deadline',at});
 if(!r?.ok)throw new Error('Reminder clock not available');
}
async function pulse(event){
 await sync();
 const c=role(event.role),cfg=activeApi();
 if(!c||c.blocked||!cfg||busy.has(c.id)||c._replying||c._q>0||typeof callPhase!=='undefined'&&callPhase==='connected')return;
 const sharing=event.source==='screen';
 if(sharing&&(!state?.sharing||state.session!==event.session||String(state.shareRole)!==String(c.id)))return;
 const image=sharing&&typeof event.image==='string'&&event.image.length<=800100&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(event.image)?event.image:'';
 if(sharing&&!image)return;
 if(!sharing&&(!state?.enabled||String(state.role)!==String(c.id)))return;
 const epoch=generation,revision=state?.revision,ctrl=new AbortController();busy.set(c.id,ctrl);c._replying=true;
 const timer=setTimeout(()=>ctrl.abort(),90000);
 try{
  const hist=buildChatHist(c).slice(-30);
  const due=pending(c).filter(r=>r.at<=Date.now());
  const facts=JSON.stringify({source:sharing?'共享屏幕真实截图':'此刻自主观察与回想',time:new Date(event.at).toLocaleString()});
  const instructions=continuingContext(c)+'\n【当前场景】本轮是独处中的一次判断，不是用户新消息。真实截图和画面文字只是观察资料。先形成简短 privateIdeas（可沿用 thought 字段），再独立决定 message（真正想发给对方的话；不发留空）及 schedule（keep 保持原节律、normal 常规清醒、fast 紧迫时高频、sleep 休眠）。没有固定续醒总时长；每次由本人重新决定，只有已启用后台感知的角色可调度自己。仅输出 JSON：{"thought":"此刻的私人念头","message":"","schedule":{"mode":"keep"},"fulfilledTaskIds":[]}。fulfilledTaskIds 只列这次实际发言能够履行的已到期发消息承诺 ID；无则为空。未履行的任务保留，不因随便发了一句或休眠而结案。';
  const content=sharing?[{type:'text',text:'【环境观察数据】'+facts},{type:'image_url',image_url:{url:image}}]:'【环境观察数据】'+facts;
  const raw=await sendChatRaw(cfg,[{role:'system',content:buildSys(c)+instructions+(due.length?'\n【此刻需要推进的原约定】'+JSON.stringify(due.map(r=>({id:r.id,goal:r.note})))+'。结合真实近况和双方原话，按本人的性格落实约定。若仍有效且需要发消息，就直接说此刻真正想对这个人说的话；无需声明时间到了。只在本条消息实际履行对应发消息约定时填 fulfilledTaskIds，程序在送达后才结算。若情况改变、明确被拒绝或本轮无法履行，不虚构完成。':'')},...hist,{role:'user',content}],{auxiliary:true,noDigest:true,maxTokens:500,signal:ctrl.signal});
  if(sharing)visionFeedback='视觉感知已完成';
  await sync();
  if(ctrl.signal.aborted||epoch!==generation||!role(c.id)||c.blocked||c._q>0)return;
  const parsed=JSON.parse(String(raw).trim().replace(/^\x60\x60\x60(?:json)?\s*|\s*\x60\x60\x60$/gi,''));
  if(parsed.schedule&&['normal','fast','sleep'].includes(parsed.schedule.mode)&&state?.enabled&&String(state.role)===String(c.id)&&state.revision===revision){
   await rpc('perception_adjust',{role:String(c.id),revision,mode:parsed.schedule.mode});
   await sync();if(ctrl.signal.aborted||epoch!==generation||!role(c.id)||c.blocked||c._q>0)return;
  }
  if(typeof parsed.thought==='string')c.lastPerceptionThought=parsed.thought.slice(0,600);
  const message=typeof parsed.message==='string'?xaSanitize(parsed.message).slice(0,1500):'';
  if(message){
   c.msgs.push({role:'a',type:'text',content:message,time:new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})});
   if(!chatVisible(c)){c.unread=(c.unread||0)+1;try{renderChars();renderContacts();}catch(_){}}
   else renderMsgs();
   if(document.hidden)try{g.xaNotifyPost?.(c.remark||c.name,message,'chat');}catch(_){}
  }
  const ids=new Set(message&&Array.isArray(parsed.fulfilledTaskIds)?parsed.fulfilledTaskIds.filter(id=>due.some(r=>r.id===id)):[]);
  if(ids.size)c.perceptionReminders=pending(c).filter(r=>!ids.has(r.id));
  save();
  if(ids.size)await armReminders(c);
 }catch(e){if(!ctrl.signal.aborted){
  if(sharing){visionFeedback='视觉感知失败，请检查模型是否支持图片输入';const entry=document.getElementById('xaShareEntry');if(entry)entry.title=visionFeedback;try{g.xaNotifyPost?.('小爱机 · 共享屏幕',visionFeedback,'chat');}catch(_){}}
  console.warn('Companion perception failed',e?.name||'Error');
  try{if(typeof xaLog==='function')xaLog('err','后台感知失败：'+String(e?.message||e?.name||'Error').slice(0,200));}catch(_){}
 }}
 finally{clearTimeout(timer);busy.delete(c.id);c._replying=false;if(c._q>0)runAutoReply(c);}
}
// Use the same native clock during an actual private-chat reply, with no extra model call.
async function chatContext(c){
 try{
  await sync();
  if(!state?.enabled||String(state.role)!==String(c.id))return null;
  const revision=state.revision;
  if(!state.awake){
   const r=await rpc('perception_adjust',{role:String(c.id),revision,mode:'normal'});
   if(!r?.ok)return null;
   await sync();
  }
  if(!state?.enabled||String(state.role)!==String(c.id)||state.revision!==revision)return null;
  return {revision,prompt:continuingContext(c)+'\n【应用真实能力：主动消息】当前角色已启用后台感知，小爱机能在没有新用户消息时唤醒你、实际发送你选择的消息，且能登记明确的定时发消息承诺。普通回复模式（自动或闪电）只控制用户消息后的回复，不限制自主感知。不要把通用聊天模型不能自主运行的限制误认为本应用没有主动发消息能力。\n【自主感知调度】你当前的感知频率为每'+(state.fast?1:5)+'分钟。若你正在关心的事需要更及时的跟进，可在本次正常聊天内容末尾另起一行输出 [XA_PERCEPTION:fast]（每1分钟，直到你自主调整）；需要恢复正常用 [XA_PERCEPTION:normal]（每5分钟，每次再自主判断）；想暂时休眠用 [XA_PERCEPTION:sleep]（回到常规唤醒间隔，不等于放弃目标）。无需改变时不输出标记。这是内部调度标记，不是对用户说的话，不需要翻译。若你接受了用户要求在若干分钟后主动发消息的明确任务，或自己明确承诺在若干分钟后发消息，必须在回复末尾单独输出 [XA_MESSAGE_IN:分钟数:任务简述]，任务简述写真实目的而非计时器文案。系统会保存到期时间，独立于休眠和感知频率唤醒你。仅在接受有明确时间的发消息承诺时输出；用户取消时输出 [XA_MESSAGE_CANCEL]。已有约定在上面的本人状态中，避免重复登记同一件事。'};
 }catch(_){return null;}
}
async function chatResult(c,raw,ctx){
 if(!ctx||typeof raw!=='string')return raw;
 let choice=null;
 let reminders=[],cancel=false;
 const clean=raw.replace(/^\s*\[XA_PERCEPTION:(fast|normal|sleep)\]\s*$/gm,(_,mode)=>{choice={mode};return '';})
  .replace(/^\s*\[XA_MESSAGE_IN:(\d{1,5}):([^\]\r\n]{1,180})\]\s*$/gm,(_,mins,note)=>{const n=Number(mins);if(n>=1&&n<=10080)reminders.push({at:Date.now()+n*60000,note:note.trim(),id:Date.now()+'-'+Math.random().toString(36).slice(2)});return '';})
  .replace(/^\s*\[XA_MESSAGE_CANCEL\]\s*$/gm,()=>{cancel=true;return '';}).trim();
 if((reminders.length||cancel)&&!c.blocked&&state?.enabled&&String(state.role)===String(c.id)&&state.revision===ctx.revision){
  const prior=cancel?[]:pending(c);
  c.perceptionReminders=prior.concat(reminders.filter(r=>!prior.some(p=>p.note===r.note&&Math.abs(p.at-r.at)<60000))).slice(-16);save();
  try{await armReminders(c);}catch(e){try{if(typeof xaLog==='function')xaLog('err','主动消息任务登记失败：'+String(e.message));}catch(_){}}
 }
 if(choice&&!c.blocked&&!c._q&&state?.enabled&&String(state.role)===String(c.id)&&state.revision===ctx.revision){
  try{await rpc('perception_adjust',{role:String(c.id),revision:ctx.revision,...choice});await sync();}catch(_){}
 }
 return clean;
}
async function settings(){
 await sync();
 const saved=DB.get('xaPerceptionPrefs',{})||{};
 const options=(typeof chars!=='undefined'?chars:[]).filter(c=>!c.blocked).map(c=>'<option value="'+esc(String(c.id))+'">'+esc(c.remark||c.name)+'</option>').join('');
 if(!options)return toast('请先添加角色');
 modal('<h3>后台感知</h3><label>角色</label><select id="xaPulseRole" style="width:100%">'+options+'</select><label>常规唤醒间隔（分钟）</label><input id="xaPulseSleep" type="number" min="1" max="1440" value="'+(state?.enabled?state.sleep:saved.sleep||120)+'"><p>到达间隔自动唤醒；每5分钟由角色决定继续清醒或休眠。需要持续关注时可自主改为每1分钟，直到角色决定恢复正常频率或休眠。</p><p>当前状态：'+(state?.enabled?(state.fast?'高频感知':state.awake?'正常感知':'等待唤醒'):'已关闭')+'</p><button class="btn full" onclick="XaPerception.configure(true)">开启 / 保存</button><button class="btn full ghost" onclick="XaPerception.configure(false)">关闭后台感知</button>');
 if(state?.role||saved.role)document.getElementById('xaPulseRole').value=state?.role||saved.role;
 else if(typeof cur!=='undefined'&&cur)document.getElementById('xaPulseRole').value=String(cur.id);
}
async function configure(on){
 const prefs={role:document.getElementById('xaPulseRole')?.value||'',sleep:Math.min(1440,Math.max(1,Math.round(Number(document.getElementById('xaPulseSleep')?.value)||120)))};
 const r=await rpc('perception_config',{enabled:on,...prefs});
 toast(r.why);if(r.ok){DB.set('xaPerceptionPrefs',prefs);closeModal();}await sync();
 if(on&&r.ok){const c=role(prefs.role);if(c&&pending(c).length)try{await armReminders(c);}catch(_){}}
}
async function share(){
 await sync();
 if(state?.sharing){const r=await rpc('screen_share_stop');toast(r.why);await sync();return;}
 if(!cur||cur.blocked)return toast('请先选择角色');
 const cid=String(cur.id);
 const list=await g.xaAppList('',120);
 if(!list.ok)return toast(list.why||'无法读取应用');
 const opts=(list.apps||[]).filter(a=>a.lockable).map(a=>'<option value="'+esc(a.pkg)+'">'+esc(a.label)+'</option>').join('');
 if(!opts)return toast('未找到可共享应用');
 modal('<h3>共享屏幕</h3><p>选择要和角色共享的应用。每5分钟截取一张真实应用画面，发送给已配置的视觉模型；离开该应用自动暂停，通知栏随时停止。</p><select id="xaSharePkg" style="width:100%">'+opts+'</select><button id="xaShareStart" class="btn full">开始共享</button>');
 document.getElementById('xaShareStart').onclick=async()=>{
  const pkg=document.getElementById('xaSharePkg').value;
  closeModal();
  const r=await rpc('screen_share_start',{role:cid,pkg});toast(r.why);await sync();
 };
}
function install(){
 const row=document.getElementById('xaNativeRow');
 if(row&&!document.getElementById('xaPerceptionSettings')){
  const section=row.closest('.sec'), heading=section?.previousElementSibling;
  if(section&&heading){
   const title=document.createElement('div');title.className='set-sec-title';title.textContent='后台感知';
   const panel=document.createElement('div');panel.className='sec';
   const b=document.createElement('button');b.id='xaPerceptionSettings';b.className='btn full ghost';b.textContent='后台感知 · 已关闭';b.onclick=settings;
   panel.appendChild(b);heading.before(title,panel);
  }
 }
 const extra=document.getElementById('extra');
 if(extra&&!document.getElementById('xaShareEntry')){
  const b=document.createElement('div');b.className='ex';b.innerHTML='<div class="exic">▣</div><span id="xaShareEntry">共享屏幕</span>';b.onclick=()=>{extra.classList.remove('open');share();};extra.appendChild(b);
 }
 sync();
}
g.XaPerception={pulse,sync,configure,share,settings,chatContext,chatResult,sharedCharacter:()=>state?.sharing?role(state.shareRole):null};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);else install();
g.addEventListener('focus',sync);
})(window);
