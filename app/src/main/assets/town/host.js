/* Open the bundled village in its own WebView frame and keep model credentials in the host. */
(()=>{
 if(typeof APP_INFO_MAP==='undefined'||typeof desktopItems==='undefined')return;
 const key='hanamizaka';
 APP_INFO_MAP[key]={name:'花见坂',iconSvg:'🌸'};
 if(!desktopItems.some(i=>i.key===key)){desktopItems.push({type:'app',key,span:1});DB.set('desktopItems',desktopItems)}
 renderDesktop();
 let frame=null;
 const orient=enabled=>{try{window.PhoneNative?.postMessage(JSON.stringify({event:'town_orientation',enabled}))}catch(e){console.warn(e)}};
 const close=()=>{if(!frame)return;frame.remove();frame=null;orient(false)};
 window.__closeTownGame=()=>{if(!frame){orient(false);return}const f=frame;f.contentWindow.postMessage({channel:'hanamizaka-host',type:'exit-request'},'*');setTimeout(()=>{if(frame===f)close()},250)};
 const original=handleAppClick;
 handleAppClick=function(id){if(id!==key)return original.apply(this,arguments);if(document.getElementById('home')?.classList.contains('editing')||frame)return;
 frame=document.createElement('iframe');frame.src='town/index.html';frame.title='花见坂';frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483646;background:#acccba';document.body.append(frame);orient(true);frame.focus()};
 addEventListener('message',async e=>{
  if(!frame||e.source!==frame.contentWindow||e.data?.channel!=='hanamizaka')return;
  const d=e.data,source=e.source,reply=payload=>{if(source===frame?.contentWindow)source.postMessage({channel:'hanamizaka-host',...payload},'*')};
  if(d.type==='exit'){close();return}
  if(d.type==='roster'){reply({type:'roster',list:chars.filter(c=>c&&c.id!=null).map(c=>({id:String(c.id),name:c.remark||c.name||'旅伴'}))});return}
  if(d.type!=='chat')return;
  try{let c=chars.find(c=>String(c.id)===d.id),cfg=activeApi();if(!c)throw Error('通讯录里找不到这位角色');if(!cfg)throw Error('请先在小爱机设置里选择模型');
   const personality=String(c.persona||c.setting||c.desc||c.bio||'');
   let system='你是'+(c.name||c.remark)+'。'+personality+'。你和用户正在花见坂的'+d.place+'，现在是'+d.hour+'点。用简短的自然对话回应。若想跟随、等候'+(d.nearFlower?'、采花':'')+'，可以在末尾单独一行写 [follow]、[wait]'+(d.nearFlower?'、[pick]':'')+'。';
   let msgs=[{role:'system',content:system},...d.history.filter(m=>['assistant','user'].includes(m.role)&&typeof m.content==='string').slice(-8),{role:'user',content:String(d.msg).slice(0,600)}];
   let raw=String(await sendChatRaw(cfg,msgs,{auxiliary:true})).trim(),m=raw.match(/\[(follow|wait|pick)\]\s*$/);let words=(m?raw.slice(0,m.index):raw).trim();if(!words)throw Error('模型没有返回对话');reply({type:'reply',rid:d.rid,reply:words,action:m?.[1]});
  }catch(error){reply({type:'reply',rid:d.rid,error:String(error.message||error).slice(0,160)})}
 })
})();
