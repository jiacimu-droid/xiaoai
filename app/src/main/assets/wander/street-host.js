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
 const storyText='在《与你漫游》中，角色按自己选定的路线抵达鸟居人行道，与玩家一起把「第一盏为你留的灯」写进纪念册。';
 let picking=false,receipt=null,writing=false;
 window.__wanderRoleTurn=async function(ticket,raw){
  const finish=result=>window.PhoneNative?.postMessage(JSON.stringify({event:'wander_role_result',ticket,result}));
  let data;try{data=JSON.parse(raw);}catch{return;}
  if(!/^[a-f0-9-]{36}$/.test(ticket)||typeof chars==='undefined')return;
  if(data.type==='roster'){finish({roles:chars.filter(r=>r?.id!=null).slice(0,80).map(r=>({id:String(r.id),name:clean(r.remark||r.name,75)||'角色'}))});return;}
  const role=chars.find(r=>r?.id!=null&&String(r.id)===data.role);
  if(data.type==='remember'){
   const proof=receipt;
   if(!role||!proof||data.event!=='first-lantern'||proof.role!==role||proof.token!==data.receipt||
      proof.session!==data.session||proof.portId!==data.portId){finish({error:'没有这位角色的同游回执'});return;}
   if(writing){finish({error:'这页正在保存'});return;}
   writing=true;
   let added=null;
   try{
    memEnsure(role);
    const id='wander-first-lantern';
    if(!role.memories.some(m=>m?.id===id)){
     added={id,text:storyText,type:'game',at:Date.now()};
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
  const cfg=activeApi();
  if(!role||!cfg){finish({error:'所选角色或现有模型未配置'});return;}
  const allowed=new Set(['wait','follow','west','east','gate','street','end']);
  const options=Array.isArray(data.options)?data.options.slice(0,7).filter(o=>allowed.has(o?.id)).map(o=>({id:o.id,label:clean(o.label,32)})):[];
  if(!options.length){finish({error:'当前没有可用的动作'});return;}
  const loc=a=>({node:clean(a?.node,45),x:Number.isFinite(a?.x)?a.x:null,z:Number.isFinite(a?.z)?a.z:null});
  const facts={stage:[0,1,2].includes(data.stage)?data.stage:0,chapter:[0,1,2,3,4].includes(data.chapter)?data.chapter:-1,player:loc(data.player),companion:loc(data.companion),options};
  picking=true;
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),18000);
  try{
   const existing=typeof buildSys==='function'?String(buildSys(role)||''):'';
   const system=existing+'\n你在实际游戏《与你漫游》中。阶段0两人分开点灯，阶段1会合，阶段2可探索；纪念册章节2要在街尾分别站好拼合夹页，章节3在鸟居分开站好把夹页写入。从给定 options 选你想做的一个动作，不要声称未执行的动作已完成。仅输出 JSON：{"actionId":"合法id","speech":"自然发言或空字符串"}。';
   const raw=await sendChatRaw(cfg,[{role:'system',content:system},{role:'user',content:JSON.stringify(facts)}],{auxiliary:true,maxTokens:300,signal:controller.signal});
   const value=JSON.parse(String(raw).trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''));
   if(!options.some(o=>o.id===value?.actionId)){finish({error:'角色没有选当前可用的动作'});return;}
   if(!chars.includes(role)){finish({error:'这位角色已不在通讯录里'});return;}
   const result={actionId:value.actionId,speech:clean(value.speech,130)};
   if(value.actionId==='gate'&&facts.stage===2&&facts.chapter===3&&
      typeof data.session==='string'&&/^[0-9]{10,16}-[a-z0-9]{1,8}$/.test(data.session)&&
      typeof data.portId==='string'&&/^[a-f0-9-]{36}$/.test(data.portId)){
    receipt={role,session:data.session,portId:data.portId,token:ticket};
    result.receipt=ticket;
   }
   finish(result);
  }catch{finish({error:'角色本轮未给出可用回复，未执行动作'});}
  finally{picking=false;clearTimeout(timer);}
 };
})();
