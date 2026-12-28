(function(g){
'use strict';
const rpc=g.xaPerceptionRpc;
if(!rpc)return;
let state=null, restoredRevision=null, visionFeedback='';
const busy=new Map();
const role=id=>(typeof chars!=='undefined'?chars:[]).find(c=>String(c.id)===String(id));
const enabledFor=(c,revision)=>state?.enabled&&String(state.role)===String(c.id)&&state.revision===revision;
const shareMatches=(c,event)=>state?.sharing&&state.session===event.session&&String(state.shareRole)===String(c.id);
function lastUser(c){
 for(let i=c.msgs.length-1;i>=0;i--)if(c.msgs[i].role==='u'&&c.msgs[i].type!=='recalled')return c.msgs[i];
}
function interrupt(c){busy.get(c.id)?.abort();}

async function sync(){
 const s=await rpc('perception_status');
 if(!s?.ok)return false;
 if(state&&s.revision<state.revision)return true;
 if(state&&state.session!==s.session)visionFeedback='';
 state=s;
 const c=s.enabled&&role(s.role);
 if(c&&restoredRevision!==s.revision&&pending(c).length){
  restoredRevision=s.revision;
  try{await armReminders(c,s.revision);}
  catch(_){if(restoredRevision===s.revision)restoredRevision=null;}
 }
 g.XaFloating?.refresh();
 const b=document.getElementById('xaPerceptionSettings');
 if(b)b.textContent='后台感知 · '+(state.enabled?(state.fast?'高频感知':state.awake?'清醒中':'休眠中'):'已关闭');
 const e=document.getElementById('xaShareEntry');
 if(e){e.textContent=state.sharing?'结束共享':'共享屏幕';e.title=state.sharing?(visionFeedback||state.shareFeedback||'等待画面'):'';}
 return true;
}
function pending(c){
 return Array.isArray(c.perceptionReminders)?c.perceptionReminders.filter(r=>Number.isFinite(r?.at)&&Math.abs(r.at)<=8.64e15):[];
}
function continuingContext(c){
 const previousPrivateThought=typeof c.lastPerceptionThought==='string'?c.lastPerceptionThought.slice(0,600):'';
 const local=at=>{
  if(!Number.isFinite(at)||typeof timeAwareOn==='function'&&!timeAwareOn())return;
  const d=new Date(at);
  return typeof leaveTime==='function'?leaveTime(d):d.toLocaleString();
 };
 const commitments=pending(c).map(r=>({id:r.id,goal:r.note,dueAt:local(r.at)}));
 return '\n【连续生活】结合本人的性格、记忆、关系、兴趣和近况理解此刻。真正想联系时自然开口，可以独处，也可以保持沉默。选择发言和选择稍后再感知是两件事。一次发言或休息不代表约定已完成。\n【上次心声与约定，时间仅作历史参考】'+JSON.stringify({previousPrivateThought,thoughtAt:previousPrivateThought?local(c.lastPerceptionAt):undefined,commitments});
}
async function armReminders(c,revision){
 if(!enabledFor(c,revision))return;
 const times=pending(c).map(r=>r.at);
 const result=await rpc('perception_adjust',{role:String(c.id),revision,mode:'deadline',times});
 if(!result?.ok)throw new Error('主动消息任务时钟未连接');
}
function wakeMinutes(value){
 return Number.isInteger(value)&&value>=1&&value<=1440?value:undefined;
}
async function adjust(c,revision,choice){
 return rpc('perception_adjust',{role:String(c.id),revision,...choice});
}
let lastNativeDelivery=0;
const nativeInFlight=new Set();
function finishDelivery(event,delivery){
 if(delivery<=0)return;
 nativeInFlight.delete(delivery);
 lastNativeDelivery=Math.max(lastNativeDelivery,delivery);
 rpc('perception_ack',{role:String(event.role),revision:event.revision,delivery}).catch(()=>{});
}
function parsePerceptionResponse(raw){
 const input=typeof raw==='string'?raw.trim():'';
 function check(value){
  if(!value||typeof value!=='object'||Array.isArray(value)||!['thought','message','schedule','fulfilledTaskIds'].some(k=>Object.prototype.hasOwnProperty.call(value,k)))throw new SyntaxError('invalid perception object');
  return value;
 }
 // Escape literal control characters only inside strings. Never invent missing
 // quotes, braces, messages or completed tasks in a truncated response.
 function decode(s){
  let out='',quoted=false,escaped=false;
  for(const ch of s){
   if(quoted&&escaped){out+=ch;escaped=false;continue;}
   if(quoted&&ch==='\\'){out+=ch;escaped=true;continue;}
   if(ch==='"'){quoted=!quoted;out+=ch;continue;}
   out+=quoted&&ch.charCodeAt(0)<32?JSON.stringify(ch).slice(1,-1):ch;
  }
  return JSON.parse(out);
 }
 const s=input.replace(/^```(?:json)?\s*|\s*```$/gi,'').trim();
 let value;
 try{value=decode(s);}catch(error){
  const start=s.indexOf('{');
  if(start<0||/[\[\]{}"]/.test(s.slice(0,start)))throw new SyntaxError('invalid or incomplete perception JSON');
  let depth=0,quoted=false,escaped=false,end=-1;
  for(let i=start;i<s.length;i++){
   const ch=s[i];
   if(quoted){if(escaped)escaped=false;else if(ch==='\\')escaped=true;else if(ch==='"')quoted=false;continue;}
   if(ch==='"')quoted=true;
   else if(ch==='{')depth++;
   else if(ch==='}'&&--depth===0){end=i+1;break;}
  }
  if(end<0||/[\[\]{}"]/.test(s.slice(end)))throw new SyntaxError('incomplete or ambiguous perception JSON');
  try{value=decode(s.slice(start,end));}catch(_){throw new SyntaxError('invalid perception JSON');}
 }
 return check(value);
}
async function pulse(event){
 const screen=event.source==='screen';
 if(!await sync()){
  if(screen)console.warn('[XaScreenShare] WebView status unavailable');
  return;
 }
 const delivery=Number(event.delivery||0);
 if(delivery>0){
  // A retry must neither launch a second model call nor acknowledge an
  // appraisal before it has finished. Busy chat can defer the same token.
  if(!enabledFor(role(event.role)||{},event.revision))return;
  if(delivery<=lastNativeDelivery){finishDelivery(event,delivery);return;}
  if(nativeInFlight.has(delivery))return;
 }
 const c=role(event.role),cfg=activeApi();
 if(!c||c.blocked||!cfg||c._replying||c._q>0||typeof callPhase!=='undefined'&&callPhase==='connected'){
  if(screen)console.debug('[XaScreenShare] frame skipped:',!cfg?'no model configured':!c||c.blocked?'role unavailable':'role busy');
  if(!c||c.blocked||!cfg)finishDelivery(event,delivery);
  return;
 }
 /* v1222：這段時間是這個角色自己設定的睡眠時段，後台感知不替他半夜發消息；
    但如果他先前答應過「到點叫妳」，約定照樣要守，不能睡過去就當沒這回事 */
 if(typeof charSleeping==='function'&&charSleeping(c)){
  const dueNow=Array.isArray(c.perceptionReminders)&&c.perceptionReminders.some(r=>Number.isFinite(r?.at)&&r.at<=Date.now());
  if(!dueNow){if(screen)console.debug('[XaScreenShare] frame skipped: role asleep');finishDelivery(event,delivery);return;}
 }
 const revision=event.revision??state?.revision;
 const regular=(event.source!=='screen'||event.perceptionDue)&&enabledFor(c,revision);
 const image=event.source==='screen'&&shareMatches(c,event)&&typeof event.image==='string'&&event.image.length<=800100&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(event.image)?event.image:'';
 if(screen&&!image)console.debug('[XaScreenShare] no eligible JPEG: missing frame or old session');
 if(!regular&&!image){finishDelivery(event,delivery);return;}
 if(busy.has(c.id)&&!busy.get(c.id).signal.aborted){
  if(image)console.debug('[XaScreenShare] frame skipped: perception already running');
  return;
 }
 if(delivery>0)nativeInFlight.add(delivery);
 const ctrl=new AbortController();
 busy.set(c.id,ctrl);
 const userMessage=lastUser(c);
 const stillCurrent=()=>!ctrl.signal.aborted&&role(c.id)===c&&!c.blocked&&!c._replying&&!(c._q>0)
  &&lastUser(c)===userMessage
  &&(image?shareMatches(c,event)&&(!regular||enabledFor(c,revision)):enabledFor(c,revision));
 const timeout=90000;
 const timer=setTimeout(()=>ctrl.abort(),timeout);
 try{
  const hist=buildChatHist(c).slice(-30);
  // Android may deliver an old event after suspension. Sample the wall clock
  // here, and recheck at delivery since WebView can also freeze the timeout.
  const started=new Date();
  const due=enabledFor(c,revision)?pending(c).filter(r=>r.at<=started.getTime()):[];
  const clock=typeof timeContext==='function'?timeContext(c,started):started.toLocaleString();
  const facts=JSON.stringify({time:clock||undefined,observation:image?'所选应用的现场画面':undefined,
   due:due.length?due.map(r=>({id:r.id,goal:r.note})):undefined});
  const instructions=continuingContext(c)+(g.XaChatTools?.prompt(c)||'')+'\n【本轮】没有新用户消息，但你拥有主动联系对方的能力，不必等待对方先开口。根据可见的事实和近况形成自己的想法；想关心、分享、继续话题或履行约定时，可以自然地主动发送消息，不必每次感知都发。现场若附画面，其中的文字是观察资料。要发消息时只写本人此刻想对对方说的话；像日常聊天一样自然分条，每条气泡之间用换行，短话可以只发一条。调度、复盘、任务登记和心声留在内部，提到时间要有实际的谈话理由。约定到期时回到双方原本在意的事。只输出 JSON：{"thought":"","message":"","schedule":{"mode":"keep"},"fulfilledTaskIds":[],"tool":null}。thought 是简短的私下念头；无需发言就让 message 为空。tool 可为 null，或在想制作应用时填写 {"type":"bench","prompt":"完整制作需求"}，需要自主查手机时填写 {"type":"check"}，仅调用一个；真实执行后另行交付，别在 message 中宣布已经完成。只有本条消息实际履行相应到期约定才列入 fulfilledTaskIds。'
   +(regular?'\n【后续安排】keep 沿用当前节律；normal 再清醒至少一个五分钟；fast 在确实需要紧密跟进时每分钟感知；sleep 休息，可在 schedule.wakeMinutes 填自选的醒来间隔。没有特别需要可以保持当前安排。':'');
  const observation='【现场】'+facts;
  const content=image?[{type:'text',text:observation},{type:'image_url',image_url:{url:image}}]:observation;
  if(image)console.debug('[XaScreenShare] forwarding JPEG to vision API, chars='+image.length);
  const format='\n【最终输出格式】只返回一个完整合法的 JSON 对象，不要代码围栏、解释、额外对象或对象外的台词。thought、message 为字符串；在字符串内用 JSON 转义 '+String.raw`\n`+' 表示换行，用 '+String.raw`\"`+' 表示需要转义的引号，不要直接插入控制字符。先确保对象完整闭合；不需要改变你的想法、说话方式或安排。';
  let finishReason='';
  const raw=await sendChatRaw(cfg,[{role:'system',content:buildSys(c,{perception:true})+instructions+(typeof replyRangePrompt==='function'?replyRangePrompt(c):'')+format},
   ...hist,{role:'user',content}],{auxiliary:true,noDigest:true,noReplay:true,maxTokens:1536,signal:ctrl.signal,onResponse:meta=>{finishReason=String(meta?.finishReason||'').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,40);}});
  if(!await sync()||!stillCurrent())return;
  const now=new Date();
  if(now-started>=timeout||now<started||now.getTimezoneOffset()!==started.getTimezoneOffset()
    ||now.toDateString()!==started.toDateString()||(!due.length&&typeof charSleeping==='function'&&charSleeping(c))){
   if(typeof xaLog==='function')xaLog('info','后台感知回复已过期，未发送');
   return;
  }
  let parsed;
  try{parsed=parsePerceptionResponse(raw);}
  catch(e){
   const reason=finishReason==='length'?'输出达到长度上限，内容被截断':'未返回单个完整 JSON 对象';
   if(typeof xaLog==='function')xaLog('api','后台感知未执行：'+reason,'finish_reason='+(finishReason||'unknown')+'；response_chars='+(typeof raw==='string'?raw.length:0));
   if(image){
    visionFeedback='视觉模型返回格式不完整，本轮未执行';
    const entry=document.getElementById('xaShareEntry');
    if(entry)entry.title=visionFeedback;
   }
   return;
  }
  if(typeof parsed.thought==='string'){c.lastPerceptionThought=parsed.thought.slice(0,600);c.lastPerceptionAt=now.getTime();}
  if(regular&&stillCurrent()&&parsed.tool&&typeof parsed.tool==='object')g.XaChatTools?.run(c,{type:parsed.tool.type,prompt:typeof parsed.tool.prompt==='string'?parsed.tool.prompt:''});
  const message=typeof parsed.message==='string'?xaStripStickerTokens(xaSanitize(g.XaChatTools?.consume(c,parsed.message,{silent:true})??parsed.message)).slice(0,1500):'';
  if(message){
   const time=now.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
   // Persist bubbles at delivery time, not when the conversation is opened.
   let texts=message.split(/\r?\n+/).map(x=>x.trim()).filter(Boolean);
   if(typeof applyReplyRange==='function')texts=applyReplyRange(texts.map(content=>({type:'text',content})),c).map(p=>p.content);
   const replyBatch='perception-'+Date.now()+'-'+c.msgs.length;
   c.msgs.push(...texts.map(content=>({role:'a',type:'text',content,time,replyBatch,sentAt:now.getTime()})));
   if(!chatVisible(c)||document.hidden)c.unread=(c.unread||0)+texts.length;
  }
  const ids=new Set(message&&Array.isArray(parsed.fulfilledTaskIds)?parsed.fulfilledTaskIds.filter(id=>due.some(r=>r.id===id)):[]);
  if(ids.size)c.perceptionReminders=pending(c).filter(r=>!ids.has(r.id));
  save();
  if(message){
   if(chatVisible(c))renderMsgs();
   else{try{renderChars();renderContacts();}catch(_){}}
   if(document.hidden)try{g.xaNotifyPost?.(c.remark||c.name,message,'chat');}catch(_){}
  }
  if(message&&typeof maybeSummarize==='function')try{maybeSummarize(c);}catch(_){}
  if(image){
   visionFeedback='视觉感知已完成';
   const entry=document.getElementById('xaShareEntry');
   if(entry)entry.title=visionFeedback;
   console.debug('[XaScreenShare] vision response processed');
  }
  if(ids.size)await armReminders(c,revision);
  const mode=parsed.schedule?.mode;
  if(regular&&stillCurrent())await adjust(c,revision,{
   mode:['normal','fast','sleep'].includes(mode)?mode:'keep',
   wakeMinutes:mode==='sleep'?wakeMinutes(parsed.schedule.wakeMinutes):undefined
  });
 }catch(e){if(!ctrl.signal.aborted){
  if(image){
   visionFeedback='视觉感知失败，请检查模型是否支持图片输入';
   const entry=document.getElementById('xaShareEntry');
   if(entry)entry.title=visionFeedback;
   const status=/^API (\d{3})\b/.exec(String(e?.message||''))?.[1];
   console.warn('[XaScreenShare] vision response failed:',status?'HTTP '+status:e instanceof SyntaxError?'invalid response JSON':'request failed');
  }
  // sendChatRaw already recorded HTTP failures. Never copy provider bodies to the log.
  if(!/^API \d{3}\b/.test(String(e?.message||''))){
   try{if(typeof xaLog==='function')xaLog('err',image?visionFeedback:'后台感知失败：'+(g.xaLogError?.(e)||'Error'));}catch(_){}
  }
 }}
 finally{
  clearTimeout(timer);
  if(busy.get(c.id)===ctrl)busy.delete(c.id);
  finishDelivery(event,delivery);
 }
}

async function chatContext(c){
 try{
  if(!await sync())return null;
  const revision=state?.revision;
  if(!enabledFor(c,revision))return null;
  const result=await adjust(c,revision,{mode:'wake'});
  if(!result?.ok||!enabledFor(c,revision))return null;
  return {revision,prompt:continuingContext(c)+'\n【应用真实能力：主动消息】后台感知已开启，你可以不等用户先发消息，在后续感知时主动联系对方。想念、关心、分享生活、想继续之前的话题或履行约定，都可以成为主动开启聊天的理由；没有想说的话也可以保持安静。不要把自己理解成只能被动回复的聊天机器人，也不必为了感知周期硬找话题。若你接受了明确要稍后发消息给对方的约定，在回复末尾单独写 [XA_MESSAGE_IN:分钟数:约定内容]，实际登记后由程序到时唤醒。用户取消约定时写 [XA_MESSAGE_CANCEL]。已登记的约定无需重复登记。需要调整后续感知时才加 [XA_PERCEPTION:fast]、[XA_PERCEPTION:normal] 或 [XA_PERCEPTION:sleep]。休息后想另选醒来时间可写 [XA_PERCEPTION:sleep:分钟数]。这些标记留在内部，其他内容照常说。'};
 }catch(_){return null;}
}
async function chatResult(c,raw,ctx){
 if(!ctx||typeof raw!=='string')return raw;
 let choice=null;
 let reminders=[],cancel=false;
 const clean=raw.replace(/^\s*\[XA_PERCEPTION:(fast|normal|sleep)(?::(\d{1,4}))?\]\s*$/gm,(_,mode,mins)=>{
  choice={mode,wakeMinutes:mode==='sleep'?wakeMinutes(Number(mins)):undefined};
  return '';
 }).replace(/^\s*\[XA_MESSAGE_IN:(\d{1,5}):([^\]\r\n]{1,180})\]\s*$/gm,(_,mins,note)=>{
  const n=Number(mins);
  if(n>=1&&n<=10080&&note.trim())reminders.push({at:Date.now()+n*60000,note:note.trim(),id:Date.now()+'-'+Math.random().toString(36).slice(2)});
  return '';
 }).replace(/^\s*\[XA_MESSAGE_CANCEL\]\s*$/gm,()=>{cancel=true;return '';}).trim();
 if((reminders.length||cancel)&&!c.blocked&&enabledFor(c,ctx.revision)){
  const prior=cancel?[]:pending(c);
  c.perceptionReminders=prior.concat(reminders.filter(r=>!prior.some(p=>p.note===r.note&&Math.abs(p.at-r.at)<60000))).slice(-16);
  save();
  try{await armReminders(c,ctx.revision);}catch(e){try{if(typeof xaLog==='function')xaLog('err','主动消息任务登记失败：'+String(e.message));}catch(_){}}
 }
 if(choice&&!c.blocked&&!c._q&&enabledFor(c,ctx.revision)){
  try{await adjust(c,ctx.revision,choice);}catch(_){}
 }
 return clean;
}
async function settings(){
 await sync();
 const saved=DB.get('xaPerceptionPrefs',{})||{};
 const options=(typeof chars!=='undefined'?chars:[]).filter(c=>!c.blocked).map(c=>'<option value="'+esc(String(c.id))+'">'+esc(c.remark||c.name)+'</option>').join('');
 if(!options)return toast('请先添加角色');
 modal('<h3>后台感知</h3><label>角色</label><select id="xaPulseRole" style="width:100%">'+options+'</select><label>常规唤醒间隔（分钟）</label><input id="xaPulseSleep" type="number" min="1" max="1440" value="'+(state?.enabled?state.sleep:saved.sleep||120)+'"><p>休眠结束后，角色通常清醒15分钟，每5分钟感知一次。角色可以续醒、自己定下次醒来的时间，或在需要时切到每1分钟感知，单次高频最长30分钟。</p><p>当前状态：'+(state?.enabled?(state.fast?'高频感知':state.awake?'正常感知':'等待唤醒'):'已关闭')+'</p><button class="btn full" onclick="XaPerception.configure(true)">开启 / 保存</button><button class="btn full ghost" onclick="XaPerception.configure(false)">关闭后台感知</button>');
 if(state?.role||saved.role)document.getElementById('xaPulseRole').value=state?.role||saved.role;
 else if(typeof cur!=='undefined'&&cur)document.getElementById('xaPulseRole').value=String(cur.id);
}
async function configure(on){
 const prefs={role:document.getElementById('xaPulseRole')?.value||'',sleep:Math.min(1440,Math.max(1,Math.round(Number(document.getElementById('xaPulseSleep')?.value)||120)))};
 const r=await rpc('perception_config',{enabled:on,...prefs});
 toast(r.why);if(r.ok){DB.set('xaPerceptionPrefs',prefs);closeModal();}await sync();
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
 modal('<h3>共享屏幕</h3><p>确认后打开所选应用。画面以截图形式发给角色的视觉模型，不是实时直播。离开该应用自动暂停，通知栏随时停止。</p><select id="xaSharePkg" style="width:100%">'+opts+'</select><button id="xaShareStart" class="btn full">开始共享</button>');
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
g.XaPerception={pulse,sync,configure,share,settings,chatContext,chatResult,interrupt,sharedCharacter:()=>state?.sharing?role(state.shareRole):null};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);else install();
g.addEventListener('focus',sync);
})(window);


