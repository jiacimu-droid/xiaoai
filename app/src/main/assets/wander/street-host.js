// Launch the isolated offline game from its own desktop tile.
(()=>{
 if(typeof APP_INFO_MAP==='undefined'||typeof desktopItems==='undefined'||typeof handleAppClick!=='function')return;
 const key='wander_street';
 APP_INFO_MAP[key]={name:'与你漫游',iconSvg:'🏮'};
 if(!desktopItems.some(i=>i.key===key)){desktopItems.push({type:'app',key,span:1});DB.set('desktopItems',desktopItems);}
 renderDesktop();
 const previous=handleAppClick;
 handleAppClick=function(id){
  if(id!==key)return previous.apply(this,arguments);
  if(document.getElementById('home')?.classList.contains('editing'))return;
  if(!window.PhoneNative?.postMessage){window.alert('当前设备未启用本地街区入口');return;}
  window.PhoneNative.postMessage(JSON.stringify({event:'wander_street_open'}));
 };
 // The primary app owns role data and provider configuration. The game
 // receives only a bounded choice, not the profile prompt or credentials.
 const clean=(text,n)=>typeof text==='string'?text.trim().slice(0,n):'';
 const southText='在《与你漫游》的南街灯町，角色站在接线台，亲自和玩家一道接通三盏路灯。游戏纪念册已保存这段共同经历。';
 const storyText='在《与你漫游》中，角色按自己选定的路线抵达鸟居人行道，与玩家一起把「第一盏为你留的灯」写进纪念册。';
 let picking=false,receipt=null,writing=false,voiceLine=null,voiceJob=null,voiceTurn=0;
 let textJob=null,decisionPort=null;
 const validSession=data=>typeof data.session==='string'&&/^[0-9]{10,16}-[a-z0-9]{1,8}$/.test(data.session)&&
      typeof data.portId==='string'&&/^[a-f0-9-]{36}$/.test(data.portId);
 const finishVoice=(job,value)=>{
  if(voiceJob!==job)return;
  voiceJob=null;clearTimeout(job.timer);clearTimeout(job.frameTimer);
  if(job.audio){
   job.audio.onended=null;job.audio.onerror=null;
   try{job.audio.pause();job.audio.removeAttribute('src');job.audio.load();}catch{}
  }
  if(job.url)URL.revokeObjectURL(job.url);
  job.finish(value);
 };
 const clearVoice=port=>{
  voiceTurn++;
  if(voiceLine?.portId===port)voiceLine=null;
  if(voiceJob?.line.portId===port)finishVoice(voiceJob,{cancelled:true});
 };
 window.__wanderVoiceLeave=port=>{
  if(typeof port!=='string'||!(/^[a-f0-9-]{36}$/).test(port))return;
  if(textJob?.port===port){
   textJob.left=true;clearVoice(port);textJob.controller.abort();
  }else if(decisionPort===port||voiceLine?.portId===port||voiceJob?.line.portId===port){
   clearVoice(port);
  }
 };
 // Optional offline analysis of the same blob, never intercepting or delaying playback.
 async function motionEnvelope(url){
  const Context=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  if(!Context)return null;
  try{
   const blob=await (await fetch(url)).blob();
   if(!blob.size||blob.size>8_000_000)return null;
   const data=await new Context(1,1,16000).decodeAudioData(await blob.arrayBuffer());
   if(!data.length||data.duration>65)return null;
   const sample=data.getChannelData(0),period=Math.max(1,Math.floor(data.sampleRate*.04));
   const levels=new Float32Array(Math.ceil(sample.length/period));
   for(let i=0;i<levels.length;i++){
    let energy=0,n=0;
    for(let j=i*period,end=Math.min(sample.length,j+period);j<end;j+=4){energy+=sample[j]*sample[j];n++;}
    levels[i]=Math.min(1,Math.max(0,(Math.sqrt(energy/Math.max(n,1))*32768-250)/9000));
   }
   return levels;
  }catch{return null;}
 }
 function streamMotion(job,progress){
  let last=-1;
  function tick(){
   if(job!==voiceJob||!job.audio)return;
   const audio=job.audio,ms=Math.floor(audio.currentTime*1000);
   if(!audio.paused&&!audio.ended&&audio.readyState>=2&&ms>0&&ms>last){
    last=ms;progress({kind:'voiceLevel',ms,level:job.levels[Math.floor(ms/40)]??0});
   }
   job.frameTimer=setTimeout(tick,80);
  }
  tick();
 }
 const listen=async(line,finish,mouthSync=false)=>{
  if(voiceJob){finish({error:'正在准备或播放这句语音。'});return;}
  const voiceId=clean(line.role.voiceId,90);
  const eleven=window.XaSpeechInput?.elevenConfig();
  const mm=eleven?null:DB.get('ttsConfig',null);
  const voice=voiceId||(eleven?.voice??mm?.voice);
  if(eleven?(!voice||typeof window.XaSpeechInput?.elevenSpeak!=='function'):
            (!mm?.key||!mm?.group||typeof minimaxSpeak!=='function')){
   finish({error:'应用未配置可用语音，字幕还在。'});return;
  }
  const job={line,finish,audio:null,url:null,timer:null};
  voiceJob=job;
  job.timer=setTimeout(()=>finishVoice(job,{error:'声音没能及时播放，字幕还在。'}),52000);
  try{
   const url=eleven?await window.XaSpeechInput.elevenSpeak(line.words,{...eleven,voice}):
                    await minimaxSpeak(line.words,{...mm,voice});
   if(voiceJob!==job){if(url)URL.revokeObjectURL(url);return;}
   if(typeof url!=='string'||!url.startsWith('blob:'))throw Error('invalid audio source');
   job.url=url;
   if(!availableRole(line.role))throw Error('role removed');
   const audio=job.audio=new Audio(url);
   audio.onended=()=>finishVoice(job,{played:true});
   audio.onerror=()=>finishVoice(job,{error:'这句没能播出来，字幕还在。'});
   if(mouthSync)void motionEnvelope(url).then(levels=>{
    if(voiceJob!==job||!levels)return;
    job.levels=levels;streamMotion(job,finish);
   });
   await audio.play();
  }catch{finishVoice(job,{error:'这句没能播出来，字幕还在。'});}
 };
 // Only model labels and selection IDs cross the WebView bridge.
 const apiSlot='wanderGameApi';
 const savedApiEntries=()=>typeof apis==='undefined'||!Array.isArray(apis)?[]:apis.flatMap((cfg,i)=>{
  if(!cfg||typeof cfg!=='object')return [];
  const ready=!!(clean(cfg.url,2048)&&clean(cfg.key,4096));
  const name=clean(cfg.name,45)||'接口 '+(i+1),model=clean(cfg.model,90);
  // A preset without a specific model still follows sendChatRaw's normal default.
  return [{cfg,id:String(i),ready,label:name+' · '+(ready?(model||'应用默认模型'):'缺地址或密钥')}];
 });
 const gameApis=()=>savedApiEntries().filter(o=>o.ready);
 const apiRef=o=>[o.id,o.cfg.url,o.cfg.model??'',o.cfg.name??''];
 const selectedGameApi=(list=gameApis())=>{
  const saved=DB.get?.(apiSlot,null);
  if(!Array.isArray(saved))return list.find(o=>o.cfg===activeApi())||list[0];
  const matching=list.filter(o=>apiRef(o).slice(1).every((value,i)=>value===saved[i+1]));
  return matching.find(o=>o.id===saved[0])||(matching.length===1?matching[0]:null);
 };
 const gameApi=()=>selectedGameApi()?.cfg||(!DB.get?.(apiSlot,null)?activeApi():null);
 const hashiraProfiles=new Map(Object.entries(window.WanderHashiraProfiles??{}).map(([model,profile])=>[
  'hashira_'+model,{...profile,id:'hashira_'+model},
 ]));
 const builtIn=role=>!!role&&hashiraProfiles.get(role.id)===role;
 const availableRole=role=>builtIn(role)||chars.includes(role);
 const hashiraMemoryKey=role=>'wander-hashira-memory-v1:'+role.id;
 const savedHashiraMemories=role=>DB.get?.(hashiraMemoryKey(role),[])??[];
 const rolePrompt=role=>{
  if(!builtIn(role))return typeof buildSys==='function'?String(buildSys(role)||''):'';
  const memories=savedHashiraMemories(role);
  return '你在扮演「'+role.name+'」。以以下档案为初始人设，在独立的漫游场景中生活。档案里的原作结局不是当前游戏里发生的事实，不主动剧透。\n'+
   role.setting+(Array.isArray(memories)&&memories.length?'\n在这次漫游中确认过的经历：'+memories.map(x=>x.text).join('；'):'');
 };
 const findLocalRole=id=>chars.find(r=>r?.id!=null&&String(r.id)===id);
 const sanemiNames=['不死川实弥','不死川实彌','不死川実弥','不死川實彌','实弥'];
 function sanemiRole(id){
  if(id)return findLocalRole(id);
  const matching=chars.filter(r=>[r?.name,r?.remark].some(n=>sanemiNames.includes(clean(n,80))));
  return matching.length===1?matching[0]:null;
 }
 async function gameChat(data,role,ticket,finish){
  const visitor=data.speaker==='visitor',resident=data.speaker==='resident';
  const message=clean(data.message,300),persona=clean(data.persona,900);
  const facts=clean(data.scene,420);
  const isArrival=data.arrival!=null;
  const bedroomScene=data.arrival==='bedroom';
  const meetupNames={bedroom:'河畔小屋的卧室',river:'河畔步道',street:'老街暖灯下',newstreet:'长街灯下',metro:'地铁西口外',teahouse:'西边茶间'};
  const allowed=['xiaohua','xiaoyan','ximen','yeyan'];
  const history=Array.isArray(data.recent)?data.recent:null;
  const offered=data.options??[];
  const validOptions=Array.isArray(offered)&&offered.length<=4&&((!resident&&!visitor)||!offered.length)&&
   offered.every(o=>/^(?:follow|roam[0-2])$/.test(o?.id??'')&&typeof o.label==='string'&&clean(o.label,48)&&o.label.trim().length<=48)&&
   new Set(offered.map(o=>o.id)).size===offered.length;
  const boundResident=resident&&data.role!=null&&data.role!=='';
  const {player:bedroomPlayer,companion:bedroomCompanion}=data.positions??{};
  const inBedroom=p=>p&&[p.x,p.y,p.z].every(Number.isFinite)&&p.x>=-39.075&&p.x<=-32.315&&
   p.z>=8.185&&p.z<=12.745&&Math.abs(p.y-.05)<.20;
  const bedroomReady=!bedroomScene||!data.meetingInvitationId&&inBedroom(bedroomPlayer)&&inBedroom(bedroomCompanion)&&
   Math.hypot(bedroomPlayer.x-bedroomCompanion.x,bedroomPlayer.z-bedroomCompanion.z)<4&&Math.abs(bedroomPlayer.y-bedroomCompanion.y)<.16;
  const validInput=isArrival?bedroomReady&&data.speaker==='companion'&&typeof data.arrival==='string'&&Object.hasOwn(meetupNames,data.arrival)&&
    !message&&Array.isArray(offered)&&!offered.length:!!message&&data.message.trim().length<=300;
  if(data.voiceForeground!==true||!validSession(data)||!validInput||
     (visitor?!role:resident?(!allowed.includes(data.person)||!persona||boundResident&&!role):data.speaker!=='companion'||!role)||!validOptions||
     !history||history.length>8||history.some(m=>!['user','assistant'].includes(m?.role)||!clean(m.text,500)||m.text.trim().length>500)){
   finish({error:'对话内容不完整，或角色已经不在身边。'});return;
  }
  if(picking){finish({error:'有一轮游戏回复还在进行。'});return;}
  const cfg=gameApi();
  if(!cfg){finish({error:'请先在「游戏 API」选择模型。'});return;}
  const visualLabels={wave:'挥手招呼',smile:'轻轻微笑、抬眼',sad:'眉头微蹙、低下头',nod:'点头示意',curious:'扬眉、略偏头',surprise:'吃惊：抬眉、微张嘴、手臂一抬',coverLaugh:'笑着抬手掩嘴',happy:'开心地笑，肩臂轻起伏',shy:'收手到胸前、垂眼浅笑',shrug:'侧头、摊开手',cheer:'笑着举起双手庆祝',blowKiss:'指尖靠近自己的嘴唇，再朝对面送出飞吻',closeKiss:'明确接受玩家此次亲吻邀请，由游戏判断能否靠近并播放动作'};
  const visuals=(data.speaker==='companion'||visitor&&data.person==='hashira_sanemi')&&Array.isArray(data.visuals)&&data.visuals.length<=Object.keys(visualLabels).length
   ?[...new Set(data.visuals.filter(id=>typeof id==='string'&&Object.hasOwn(visualLabels,id)))]:[];
  picking=true;clearVoice(data.portId);
  const issued=voiceTurn,controller=new AbortController();
  const job={port:data.portId,controller,left:false};textJob=job;
  const timer=setTimeout(()=>controller.abort(),18000);
  try{
   const identity=resident&&!boundResident?'虚构的东京街区居民资料：'+persona:
    rolePrompt(role);
   const behavior=visuals.length?'按本人此刻的意愿说话、做身体表达或保持安静。不代说、不声称动作已发生。只输出 JSON：{"speech":"想说的话或空字符串","visual":null,"actionId":null}。visual 只选现场可用的身体表达，actionId 只选现场可用的路线，均可留空。':bedroomScene?'这是卧室场景开场，只输出你此刻想说的自己的话，不代说、不虚构已发生的动作。':isArrival?'刚刚真实会合，请按本人的性格先开口，只说自己的一句短台词。没收到玩家新发言，不代说、不编造过去或动作。':offered.length?'只输出 JSON：{"speech":"自然发言","actionId":"给定动作或留空"}。可以只说话；只有本人确实想现在走才填给定 ID，不得声称已经走到。':
    '只输出要说的话，不补造已经发生的动作或剧情。';
   const context=offered.length||visuals.length?JSON.stringify({scene:facts,options:offered.map(o=>({id:o.id,label:o.label.trim()})),...(visuals.length?{visuals:visuals.map(id=>({id,label:visualLabels[id]}))}:{})}):facts;
   const result=await sendChatRaw(cfg,[
    {role:'system',content:identity+'\n你在《与你漫游》的现场。'+(isArrival?'':'按本人的性格自然接一句话。')+behavior},
    {role:'user',content:(bedroomScene?'游戏程序事件（不是玩家发言）：玩家与你都实际在河畔小屋的卧室，玩家打开了这里的对话，没有说新台词。':isArrival?'游戏程序事件（不是玩家发言）：两人实际会合于'+meetupNames[data.arrival]+'。':'')+'游戏现场：'+context},
    ...(isArrival?[]:[...history.map(m=>({role:m.role,content:m.text.trim()})),
      {role:'user',content:message}]),
   ],{auxiliary:true,maxTokens:300,signal:controller.signal});
   if(controller.signal.aborted){finish({error:job.left?'你已离开这段对话。':'游戏模型回应超时。'});return;}
   const raw=typeof result==='string'?result.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''):'';
   let speech=clean(raw,500),actionId=null,visual=null,quiet=false;
   if((offered.length||visuals.length)&&raw.startsWith('{')){
    try{
     const proposal=JSON.parse(raw);
     speech=clean(proposal?.speech,500);
     if(offered.some(o=>o.id===proposal?.actionId))actionId=proposal.actionId;
     if(visuals.includes(proposal?.visual))visual=proposal.visual;
     quiet=visuals.length>0&&typeof proposal?.speech==='string'&&!speech&&
      (proposal.visual==null||proposal.visual==='')&&(proposal.actionId==null||proposal.actionId==='');
    }catch{speech='';}
   }
   if(job.left||issued!==voiceTurn||(!resident||boundResident)&&!availableRole(role)){finish({error:'你已离开这段对话。'});return;}
   if(!speech&&!visual&&!quiet){finish({error:'角色这轮没有说话。'});return;}
   const resultLine={speech,...(actionId?{actionId}:{}),...(visual?{visual}:{}),...(quiet?{quiet:true}:{})};
   if(speech&&data.speaker==='companion'){
    voiceLine={role,session:data.session,portId:data.portId,token:ticket,words:speech};
    resultLine.voiceReceipt=ticket;
   }
   finish(resultLine);
  }catch{
   finish({error:job.left?'你已离开这段对话。':controller.signal.aborted?
    '游戏模型回应超时。':'游戏模型暂时没接通，请检查「游戏 API」。'});
  }finally{clearTimeout(timer);textJob=null;picking=false;}
 }
 window.__wanderRoleTurn=async function(ticket,raw){
  const finish=result=>window.PhoneNative?.postMessage(JSON.stringify({event:'wander_role_result',ticket,result}));
  let data;try{data=JSON.parse(raw);}catch{return;}
  if(!/^[a-f0-9-]{36}$/.test(ticket)||typeof chars==='undefined')return;
  const avatar=data.hashiraAvailable===true?hashiraProfiles.get('hashira_'+data.hashiraCompanion):null;
  if(data.type==='roster'){
   const roles=chars.filter(r=>r?.id!=null&&(!avatar||String(r.id)!==avatar.id)).slice(0,avatar?79:80)
    .map(r=>({id:String(r.id),name:clean(r.remark||r.name,75)||'角色'}));
   if(avatar)roles.unshift({id:avatar.id,name:avatar.name});
   const existing=data.hashiraAvailable===true&&data.hashiraCompanion==='sanemi'?sanemiRole():null;
   finish({roles,...(avatar?{defaultRole:avatar.id}:existing?{suggestedRole:String(existing.id)}:{})});return;
  }
  if(data.type==='gameModels'||data.type==='setGameModel'){
   if(!validSession(data)||data.voiceForeground!==true){finish({error:'游戏会话已经结束。'});return;}
   const saved=savedApiEntries(),entries=saved.filter(o=>o.ready);
   if(data.type==='gameModels'){
    finish({selected:selectedGameApi(entries)?.id??'',models:saved.map(({id,label,ready})=>({id,label,...(!ready?{disabled:true}:{})}))});
   }else{
    const choice=entries.find(o=>o.id===data.model);
    if(!choice){finish({error:'找不到这个文字模型。'});return;}
    try{
     if(!await DB.set(apiSlot,apiRef(choice),true))throw new Error();
     finish({saved:true});
    }catch{finish({error:'这次没保存模型，可以再试。'});}
   }
   return;
  }
  const visitor=data.type==='gameChat'&&data.speaker==='visitor';
  const forCompanion=data.type!=='gameChat'||data.speaker==='companion';
  const role=visitor?(data.hashiraAvailable!==true?null:data.person==='hashira_sanemi'?
   sanemiRole(data.role):hashiraProfiles.get(data.person)):
   avatar&&forCompanion?(data.role===avatar.id?avatar:null):findLocalRole(data.role);
  if(visitor&&data.person==='hashira_sanemi'&&data.hashiraAvailable===true&&!role){
   finish({error:'请在「角色 API」给不死川实弥绑定你已有的 App 角色。'});return;
  }
  if(data.type==='gameChat'){await gameChat(data,role,ticket,finish);return;}
  if(data.type==='listen'||data.type==='stopVoice'){
   const line=voiceLine;
   if(!role||!line||line.role!==role||line.portId!==data.portId||line.session!==data.session||
     line.token!==data.voiceReceipt){finish({error:'已不是当前这句角色发言。'});return;}
   if(data.type==='stopVoice'){
    if(voiceJob?.line===line)finishVoice(voiceJob,{cancelled:true});
    finish({cancelled:true});return;
   }
   if(data.voiceForeground!==true){finish({error:'游戏不在前台，字幕还在。'});return;}
   await listen(line,finish,data.mouthSync===true);return;
  }
  if(data.type==='remember'){
   const proof=receipt;
   if(!role||!proof||data.event!==proof.event||proof.event==='south-lights'&&data.voiceForeground!==true||proof.role!==role||proof.token!==data.receipt||
      proof.session!==data.session||proof.portId!==data.portId){finish({error:'没有这位角色的同游回执'});return;}
   if(writing){finish({error:'这页正在保存'});return;}
   writing=true;
   let added=null;
   try{
    const id='wander-'+proof.event;
    if(builtIn(role)){
     const key=hashiraMemoryKey(role),stored=savedHashiraMemories(role);
     const memories=Array.isArray(stored)?stored:[];
     if(!memories.some(m=>m?.id===id)&&!await DB.set(key,[...memories,{
      id,text:proof.event==='south-lights'?southText:storyText,type:'game',at:Date.now(),
     }],true))throw Error('memory write failed');
     finish({saved:true});return;
    }
    memEnsure(role);
    if(!role.memories.some(m=>m?.id===id)){
     added={id,text:proof.event==='south-lights'?southText:storyText,type:'game',at:Date.now()};
     role.memories.push(added);
    }
    if(!await DB.set('chars',chars,true))throw Error('memory write failed');
    finish({saved:true});
   }catch{
    if(added)role.memories=role.memories.filter(m=>m!==added);
    finish({error:'这次没能保存到角色记忆，可以再试一次'});
   }finally{writing=false;}
   return;
  }
  if(data.type!=='choose')return;
  if(picking){finish({error:'角色正在决定这一步'});return;}
  const cfg=gameApi();
  if(!role||!cfg){finish({error:'所选角色或现有模型未配置'});return;}
  const walkInvite=data.interaction==='handwalk',handInvite=walkInvite||data.interaction==='handhold';
  const handChoice=walkInvite?'walkhands':'holdhands';
  const station=data.interaction==='station',tea=data.interaction==='tea',east=data.interaction==='east',arcade=data.interaction==='arcade',south=data.interaction==='southlights';
  const roam=data.interaction==='roam',meal=data.interaction==='homeMeal';
  const duet=data.interaction==='riverduet',homeListen=data.interaction==='homeListen';
  const trackName=homeListen?(data.track==='glow'?'河面微光':data.track==='train'?'末班之前':null):null;
  const food=data.mealChoice==='kelp'?'昆布饭团':data.mealChoice==='salmon'?'三文鱼饭团':null;
  const teaSeat=tea&&data.teaPhase==='seat',teaTaste=tea&&data.teaPhase==='tasting';
  const teaCup=tea&&(teaTaste||data.teaPhase==='cup'),teaChoice=teaCup?'teacup':teaSeat?'teaseat':'teavisit';
  const teaNames={hojicha:'焙茶',matcha:'抹茶',blossom:'花果茶'};
  const teaOrders=Object.keys(teaNames).map(id=>'tea_'+id);
  const playerTea=typeof data.playerTea==='string'&&Object.hasOwn(teaNames,data.playerTea)?teaNames[data.playerTea]:null;
  if(!homeListen&&Array.isArray(data.options)&&data.options.some(o=>o?.id==='homeListen')){finish({error:'需要在小屋当面邀请共听'});return;}
  if(!meal&&Array.isArray(data.options)&&data.options.some(o=>o?.id==='homeMeal')){finish({error:'需要在小屋当面邀请吃饭'});return;}
  if(!handInvite&&Array.isArray(data.options)&&data.options.some(o=>['holdhands','walkhands'].includes(o?.id))){finish({error:'牵手需要玩家当面邀请'});return;}
  if(!tea&&Array.isArray(data.options)&&data.options.some(o=>['teavisit','teaseat','teacup',...teaOrders].includes(o?.id))){finish({error:'茶间来访需要玩家当面邀请'});return;}
  if(!east&&Array.isArray(data.options)&&data.options.some(o=>o?.id==='eastread')){finish({error:'需要当面邀请去东广场'});return;}
  if(!arcade&&Array.isArray(data.options)&&data.options.some(o=>/^arc[0-2]$/.test(o?.id??''))){finish({error:'需要当面邀请玩街机'});return;}
  if(!south&&Array.isArray(data.options)&&data.options.some(o=>/^south[0-2]$/.test(o?.id??''))){finish({error:'需要在南街当面邀请接线'});return;}
  const icons=['月亮','银杏','水波','星星','石桥','风铃'];
  const game=arcade?data.arcade:null;
  const allowed=new Set(duet?['wait','riverduet']:homeListen?['wait','homeListen']:meal?['wait','homeMeal']:roam?['wait','follow','roam0','roam1','roam2']:south?['wait','south0','south1','south2']:arcade?['wait','arc0','arc1','arc2']:handInvite?[handChoice,'wait']:tea?['wait',...(teaTaste?teaOrders:[teaChoice])]:east?['wait','eastread']:['wait','follow','west','east','gate','street','end']);
  let options=Array.isArray(data.options)?data.options.slice(0,7).filter(o=>allowed.has(o?.id)).map(o=>({id:o.id,label:clean(o.label,32)})):[];
  const validHandStage=walkInvite?[0,1,2].includes(data.stage)&&[-1,0,1,2,3,4].includes(data.chapter):data.stage===2&&data.chapter===4;
  if(handInvite&&(data.voiceForeground!==true||!validSession(data)||!validHandStage||
      data.options?.length!==2||new Set(options.map(o=>o.id)).size!==2)){finish({error:'这次牵手邀请已不合适'});return;}
  if(duet){
   const p=data.player,c=data.companion,ids=new Set(options.map(o=>o.id));
   const valid=a=>typeof a?.node==='string'&&/^[A-Za-z0-9_-]{1,96}$/.test(a.node)&&
    [a.x,a.y,a.z].every(Number.isFinite)&&Math.abs(a.y-.05)<.08;
   if(data.voiceForeground!==true||!validSession(data)||data.stage!==2||data.chapter!==4||
      !valid(p)||p.node!=='river_jog_you_finish'||Math.hypot(p.x+45.76,p.z-29.2)>=.032||
      !valid(c)||Math.hypot(c.x+44.14,c.z-29.2)>8||data.options?.length!==2||options.length!==2||
      !ids.has('wait')||!ids.has('riverduet')){finish({error:'这次河畔短舞邀请已不合适'});return;}
   options=[{id:'wait',label:'这次先不跳'},{id:'riverduet',label:'到另一侧，跳一段河畔短舞'}];
  }
  if(homeListen){
   const inside=p=>typeof p?.node==='string'&&/^[A-Za-z0-9_-]{1,96}$/.test(p.node)&&
    [p.x,p.y,p.z].every(Number.isFinite)&&p.x>=-43.24&&p.x<=-39.23&&p.z>=8.39&&p.z<=12.54&&Math.abs(p.y-.05)<.16;
   const ids=new Set(options.map(o=>o.id)),p=data.player,c=data.companion;
   if(data.voiceForeground!==true||!validSession(data)||data.stage!==2||data.chapter!==4||!trackName||
      !inside(p)||!inside(c)||Math.hypot(p.x+41.44,p.z-11.49)>=.55||Math.hypot(p.x-c.x,p.z-c.z)>=4.5||
      data.options?.length!==2||options.length!==2||!ids.has('wait')||!ids.has('homeListen')){
    finish({error:'这次小屋共听邀请已不合适'});return;
   }
   options=[{id:'wait',label:'这次先不听，留在原地'},{id:'homeListen',label:'到书桌另一侧，一起听《'+trackName+'》'}];
  }
  if(meal){
   const valid=p=>typeof p?.node==='string'&&/^[A-Za-z0-9_-]{1,96}$/.test(p.node)&&
    [p.x,p.z].every(n=>Number.isFinite(n)&&Math.abs(n)<=500);
   const ids=new Set(options.map(o=>o.id)),p=data.player,c=data.companion;
   if(data.voiceForeground!==true||!validSession(data)||data.stage!==2||data.chapter!==4||!food||
      !valid(p)||p.node!=='home_meal_you'||Math.hypot(p.x+42.05,p.z-11.75)>.36||
      !valid(c)||Math.hypot(c.x+39.95,c.z-11.75)>34.4||
      data.options?.length!==2||options.length!==2||!ids.has('wait')||!ids.has('homeMeal')){
    finish({error:'这次小屋吃饭邀请已不合适'});return;
   }
   options=[{id:'wait',label:'这次先不吃，把那半份留在桌上'},{id:'homeMeal',label:'去河畔小屋餐碟旁，吃我那半份饭团'}];
  }
  if(roam){
   const ids=new Set(options.map(o=>o.id));
   const validPosition=p=>typeof p?.node==='string'&&/^[A-Za-z0-9_-]{1,96}$/.test(p.node)&&
    [p.x,p.z].every(n=>Number.isFinite(n)&&Math.abs(n)<=500);
   if(data.voiceForeground!==true||!validSession(data)||![0,1,2].includes(data.stage)||
      !validPosition(data.player)||!validPosition(data.companion)||options.length<2||options.length>5||
      options.length!==data.options?.length||ids.size!==options.length||!ids.has('wait')||!ids.has('follow')||
      options.some(o=>o.id.startsWith('roam')&&!o.label)){
    finish({error:'这次自由探索邀请已不合适'});return;
   }
   options=options.map(o=>o.id==='wait'?{id:o.id,label:'留在原地歇一会儿'}:
    o.id==='follow'?{id:o.id,label:'跟上玩家，一起走'}:o);
  }
  if(station){
   const ids=new Set(options.map(o=>o.id));
   if(data.voiceForeground!==true||!validSession(data)||data.stage!==2||data.chapter!==4||
      !['inspect','reunite'].includes(data.stationPhase)||data.options?.length!==3||options.length!==3||
      !['wait','follow','street'].every(id=>ids.has(id))){finish({error:'这次站内路线已不合适'});return;}
   const label=data.stationPhase==='inspect'?'去闸机旁的导视下看路牌':'去西口外的同伴位，会合';
   options=[{id:'wait',label:'先在这里等一会儿'},{id:'follow',label:'先跟着玩家走'},{id:'street',label}];
  }
  const power=south?data.south:null,order=[1,0,2],circuitLabels=['A 接三号灯','B 接一号灯','C 接二号灯'];
  if(south){
   const ids=new Set(options.map(o=>o.id));
   const at=(p,node,x)=>p?.node===node&&[p.x,p.z].every(Number.isFinite)&&Math.hypot(p.x-x,p.z-65.08)<=.36;
   if(data.voiceForeground!==true||!validSession(data)||data.stage!==2||data.chapter!==4||
      data.options?.length!==4||!['wait','south0','south1','south2'].every(x=>ids.has(x))||
      !at(data.player,'south_view_a',145.09)||!at(data.companion,'south_view_b',143.48)||
      !Number.isInteger(power?.step)||power.step<1||power.step>3||
      !Number.isInteger(power.selected)||power.selected<0||power.selected>2||
      power.mask!==order.slice(0,power.step-1).reduce((n,k)=>n|1<<k,0)){
     finish({error:'当前南街接线台或灯序已失效'});return;
   }
   options=[{id:'wait',label:'这次先不接'},...circuitLabels.map((label,i)=>({id:'south'+i,label}))];
  }
  if(arcade){
   const ids=new Set(options.map(o=>o.id)),validRow=v=>Array.isArray(v)&&v.length===3&&new Set(v).size===3&&v.every(x=>Number.isInteger(x)&&x>=0&&x<icons.length);
   const at=(p,node,x,z)=>p?.node===node&&[p.x,p.z].every(Number.isFinite)&&Math.hypot(p.x-x,p.z-z)<=.60;
   if(data.voiceForeground!==true||!validSession(data)||data.stage!==2||data.chapter!==4||
      data.options?.length!==4||!['wait','arc0','arc1','arc2'].every(x=>ids.has(x))||
      !at(data.player,'arcade_left_pad',176.72,44.04)||!at(data.companion,'arcade_right_pad',176.75,46.13)||
      !Number.isInteger(game?.round)||game.round<1||game.round>3||!validRow(game.left)||!validRow(game.right)||
      game.left.filter(x=>game.right.includes(x)).length!==1||
      game.selected!==null&&(!Number.isInteger(game.selected)||game.selected<0||game.selected>2)){
    finish({error:'当前街机柜或灯格已失效'});return;
   }
   options=[{id:'wait',label:'这次先不按'},...game.right.map((k,i)=>({id:'arc'+i,label:icons[k]}))];
  }
  if(east){
   const spot=(p,lo,hi,low,high)=>typeof p?.node==='string'&&/^[A-Za-z0-9_-]{1,96}$/.test(p.node)&&
     [p.x,p.z].every(Number.isFinite)&&p.x>=lo&&p.x<=hi&&p.z>=low&&p.z<=high;
   const ids=new Set(options.map(o=>o.id));
   if(data.voiceForeground!==true||!validSession(data)||data.stage!==2||data.chapter!==4||
     data.options?.length!==2||options.length!==2||!ids.has('wait')||!ids.has('eastread')||
     !spot(data.player,148,181,18,52)||!spot(data.companion,117,187,8,59)){
    finish({error:'这次东广场邀请或位置已不合适'});return;
   }
   options=[{id:'wait',label:'这次先不去'},{id:'eastread',label:'走到东广场的第二块街牌前'}];
  }
  if(tea){
   const ids=new Set(options.map(o=>o.id)),position=p=>typeof p?.node==='string'&&/^[A-Za-z0-9_-]{1,96}$/.test(p.node)&&
    [p.x,p.z].every(v=>Number.isFinite(v)&&Math.abs(v)<=500);
   const count=teaTaste?4:2,wanted=teaTaste?teaOrders:[teaChoice];
   if(data.voiceForeground!==true||!validSession(data)||data.stage!==2||data.chapter!==4||
      !['visit','seat','cup','tasting'].includes(data.teaPhase)||data.options?.length!==count||
      options.length!==count||ids.size!==count||!ids.has('wait')||!wanted.every(id=>ids.has(id))||
      (teaTaste&&!playerTea)||!position(data.player)||!position(data.companion)){
    finish({error:'这次茶间邀请或位置已不合适'});return;
   }
   if(teaCup){
    const at=(p,node,x,z)=>p.node===node&&Math.abs(p.x-x)<=.06&&Math.abs(p.z-z)<=.06;
    if(!at(data.player,'tea_player_pad_ready',-45.27,-1.44)||!at(data.companion,'tea_companion_pad_ready',-43.31,-1.45)){
     finish({error:'还没有各自在茶桌旁坐稳'});return;
    }
   }
   options=teaTaste?[{id:'wait',label:'这次先不喝'},...Object.entries(teaNames).map(([id,name])=>({id:'tea_'+id,label:'我喝'+name}))]:
    [{id:'wait',label:teaCup?'这次先不喝':teaSeat?'先不坐':'先留在现在的位置'},
     {id:teaChoice,label:teaCup?'一起端杯喝一口茶':teaSeat?'在茶桌另一边坐一会儿':'走进茶间，到茶桌另一侧'}];
  }
  if(!options.length){finish({error:'当前没有可用的动作'});return;}
  const loc=a=>({node:clean(a?.node,45),x:Number.isFinite(a?.x)?a.x:null,z:Number.isFinite(a?.z)?a.z:null});
  const facts={stage:[0,1,2].includes(data.stage)?data.stage:0,chapter:[0,1,2,3,4].includes(data.chapter)?data.chapter:-1,player:loc(data.player),companion:loc(data.companion),options};
  if(handInvite)facts.interaction=walkInvite&&data.handLeader==='companion'?'玩家本人请你牵着玩家的手，由你领着沿眼前可走的平路走一小段。没有经过同意不会开始，玩家可随时松手。':walkInvite?'玩家本人邀请你牵着手沿平路慢走一小段，由玩家带路。没有经过同意不会开始，走开或松手会停下。':'玩家本人在灯下向你邀请原地牵手，可以答应，也可以暂不牵手。';
  if(duet)facts.interaction='玩家已站在河畔的短舞站位，问你想不想一起跳八拍。对面为你的站位，可以不跳；答应后也要等两人到位并实际执行。';
  if(homeListen)facts.interaction='玩家站在河畔小屋书桌旁，借来的唱机和《'+trackName+'》已经摆好；玩家此刻问你是否一起听。';
  if(meal)facts.interaction='玩家在河畔小屋实际买回并分好了'+food+'，人已站在自己的餐碟旁。另一半在木桌另一边。你可以不吃；同意也要确实走到并取食，不提前说吃过。';
  if(roam)facts.interaction='玩家邀请你自由逛一段。地点都来自当前地图可走的路线，里程是从你所在处算起的步行距离。';
  if(station)facts.interaction=data.stationPhase==='inspect'
   ?'在实际站厅里，玩家问你要不要去看闸机旁的另一块导视。你也可以等或跟随；游戏会在你真正到达后才让玩家读牌。'
   :'两处导视已经看过，玩家问你要不要去西口外会合。你也可以等或跟随；只有实际到达另一个站位才算会合。';
  if(arcade){
   facts.interaction='你和玩家站在两台真实街机前。两台本轮各显示三枚图案，找相同图案；你操作右台，也可先不按。不要声称已经按下或赢了。';
   facts.arcade={round:game.round,player:game.left.map(k=>icons[k]),companion:game.right.map(k=>icons[k]),playerPressed:game.selected===null?null:icons[game.left[game.selected]]};
  }
  if(south){
   facts.interaction='你和玩家站在南街真实灯墙前。玩家操作选灯台，你操作接线台。配电牌写着二号、一号、三号的顺序。可以先不接，不要说还未执行的接线已经发生。';
   facts.south={step:power.step,desiredLamp:order[power.step-1]+1,playerSelected:power.selected+1,wiring:circuitLabels};
  }
  if(east)facts.interaction='玩家在真实东广场问你要不要去看另一块街牌。可以拒绝，只有真的到牌前才读，别提前说出记号。';
  if(tea)facts.interaction=teaTaste?'你们已经坐在西边茶间同一桌。玩家给自己选了'+playerTea+'；另一杯由你决定。选现在真正想喝的茶，也可以先不喝。等实际喝完才算一起喝过。':teaCup?'在游戏里的西边茶间，你们已经各自坐在茶桌两侧。玩家问你要不要也端起茶杯喝一口。可以不喝；愿意则等游戏执行，才算一起喝过。':teaSeat?'两个人已经各自在西边茶间停好。玩家问你要不要在茶桌旁坐一会儿。可以不坐；同意后也要走到坐垫旁，真实坐下才算完成。':'玩家已在西边茶间相框旁停好，问你要不要进来。可以留在现在的位置，或亲自走进茶间，到茶桌另一侧。';
  picking=true;decisionPort=data.portId;
  if(voiceJob)finishVoice(voiceJob,{cancelled:true});
  voiceLine=null;const issuedTurn=++voiceTurn;
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),18000);
  try{
   const existing=rolePrompt(role);
   const handInstruction=handInvite?'这是一次可拒绝的牵手邀请。请按自己的意愿在 '+handChoice+' 与 wait 中选择。只有游戏确认手部接触并确实执行后才算成功。':'';
   const roamInstruction=roam?'由你自己决定去给出的地标、跟玩家走，或原地休息。只选择一个可用动作，等游戏真的执行以后才算走到。':'';
   const stationInstruction=station?'这是玩家在站里当面问的一次选择。只选给出的 wait、follow、street；不要假称已读到路牌或已会合。':'';
   const arcadeInstruction=arcade?'只选 wait 或你右台上的 arc0、arc1、arc2，等待游戏实际执行。':'';
   const southInstruction=south?'只选 wait 或接线台上的 south0、south1、south2，等游戏执行。':'';
   const eastInstruction=east?'这是可拒绝的东广场邀请，只能选择 wait 或 eastread。':'';
   const teaInstruction=teaTaste?'玩家只选了自己的茶。根据你本人此刻的口味和心情，从当前可选动作里选你的茶或拒绝。用将要做的口吻，不要假称已经端杯或喝过。':
    tea?'这是玩家明确问的一次茶间邀请。只选 wait 或 '+teaChoice+'，允许拒绝。不要假称已经到达、坐下、喝过茶或挂好相片。':'';
   const mealInstruction=meal?'玩家明确邀请你吃自己的那半份。只选 wait 或 homeMeal；角色本人决定要不要吃，实际走到之后游戏才执行。':'';
   const listenInstruction=homeListen?'你可以选 wait 或 homeListen；如果愿意，游戏会先处理到桌边，尚未播放，不要说已经听过。':'';
   const storyGuide=roam||meal||homeListen||duet?'':'阶段0两人分开点灯，阶段1会合，阶段2可探索；纪念册章节2要在街尾分别站好拼合夹页，章节3在鸟居分开站好把夹页写入。';
   const system=existing+'\n你在实际游戏《与你漫游》中。'+storyGuide+'从给定 options 选你想做的一个动作，不要声称未执行的动作已完成。'+roamInstruction+handInstruction+stationInstruction+teaInstruction+eastInstruction+arcadeInstruction+southInstruction+mealInstruction+listenInstruction+'仅输出 JSON：{"actionId":"合法id","speech":"自然发言或空字符串"}。';
   const raw=await sendChatRaw(cfg,[{role:'system',content:system},{role:'user',content:JSON.stringify(facts)}],{auxiliary:true,maxTokens:300,signal:controller.signal});
   const value=JSON.parse(String(raw).trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''));
   if(!options.some(o=>o.id===value?.actionId)){finish({error:'角色没有选当前可用的动作'});return;}
   if(!availableRole(role)){finish({error:'这位角色已不在通讯录里'});return;}
   if(duet&&issuedTurn!==voiceTurn){finish({error:'这次河畔短舞邀请已取消'});return;}
   if(homeListen&&issuedTurn!==voiceTurn){finish({error:'这次小屋共听邀请已取消'});return;}
   if(meal&&issuedTurn!==voiceTurn){finish({error:'这次小屋吃饭邀请已取消'});return;}
   if(roam&&issuedTurn!==voiceTurn){finish({error:'这次自由探索已取消'});return;}
   if(station&&issuedTurn!==voiceTurn){finish({error:'这次站内选择已取消'});return;}
   if(south&&issuedTurn!==voiceTurn){finish({error:'这次南街接线已取消'});return;}
   if(arcade&&issuedTurn!==voiceTurn){finish({error:'这次街机选择已取消'});return;}
   if(east&&issuedTurn!==voiceTurn){finish({error:'这次东广场选择已取消'});return;}
   if(tea&&issuedTurn!==voiceTurn){finish({error:'这次茶间选择已取消'});return;}
   if(handInvite&&issuedTurn!==voiceTurn){finish({error:'这次牵手邀请已经取消'});return;}
   const result={actionId:value.actionId,speech:clean(value.speech,130)};
   if(result.speech&&issuedTurn===voiceTurn&&data.voiceForeground===true&&validSession(data)){
    voiceLine={role,session:data.session,portId:data.portId,token:ticket,words:result.speech};
    result.voiceReceipt=ticket;
   }
   if(value.actionId==='gate'&&facts.stage===2&&facts.chapter===3&&validSession(data)){
    receipt={role,session:data.session,portId:data.portId,token:ticket,event:'first-lantern'};
    result.receipt=ticket;
   }else if(south&&power.step===3&&power.selected===2&&value.actionId==='south0'){
    receipt={role,session:data.session,portId:data.portId,token:ticket,event:'south-lights'};
    result.receipt=ticket;
   }
   finish(result);
  }catch{finish({error:'角色本轮未给出可用回复，未执行动作'});}
  finally{picking=false;decisionPort=null;clearTimeout(timer);}
 };
})();

