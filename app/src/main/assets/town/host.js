/* Open the bundled village in its own WebView frame and keep model credentials in the host. */
(()=>{
 if(typeof APP_INFO_MAP==='undefined'||typeof desktopItems==='undefined')return;
 const key='hanamizaka';
 APP_INFO_MAP[key]={name:'花见坂',iconSvg:'🌸'};
 if(!desktopItems.some(i=>i.key===key)){desktopItems.push({type:'app',key,span:1});DB.set('desktopItems',desktopItems)}
 renderDesktop();
 // Rotate the whole browsing context when the host stays portrait. Child
 // pointer coordinates and modal dialogs then share the landscape viewport.
 const landscapeStyle=document.createElement('style');
 landscapeStyle.textContent=`
 #hanamizaka-frame{position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483646;background:#acccba}
 @media(orientation:portrait){
   #hanamizaka-frame{inset:0 auto auto 100%;width:100vh;width:100dvh;height:100vw;transform-origin:0 0;transform:rotate(90deg)}
 }`;
 document.head.append(landscapeStyle);
 let frame=null;
 const orient=enabled=>{try{window.PhoneNative?.postMessage(JSON.stringify({event:'town_orientation',enabled}))}catch(e){console.warn(e)}};
 const close=()=>{if(!frame)return;frame.remove();frame=null;orient(false)};
 window.__closeTownGame=()=>{if(!frame){orient(false);return}const f=frame;f.contentWindow.postMessage({channel:'hanamizaka-host',type:'exit-request'},'*');setTimeout(()=>{if(frame===f)close()},250)};
 const original=handleAppClick;
 handleAppClick=function(id){if(id!==key)return original.apply(this,arguments);if(document.getElementById('home')?.classList.contains('editing')||frame)return;
 frame=document.createElement('iframe');frame.src='town/index.html';frame.title='花见坂';frame.id='hanamizaka-frame';document.body.append(frame);orient(true);frame.focus()};
 addEventListener('message',async e=>{
  if(!frame||e.source!==frame.contentWindow||e.data?.channel!=='hanamizaka')return;
  const d=e.data,source=e.source,reply=payload=>{if(source===frame?.contentWindow)source.postMessage({channel:'hanamizaka-host',...payload},'*')};
  if(d.type==='exit'){close();return}
  if(d.type==='roster'){reply({type:'roster',list:chars.filter(c=>c&&c.id!=null).map(c=>({id:String(c.id),name:c.remark||c.name||'旅伴'}))});return}
  if(d.type!=='chat')return;
  try{let c=chars.find(c=>String(c.id)===d.id),cfg=activeApi();if(!c)throw Error('通讯录里找不到这位角色');if(!cfg)throw Error('请先在小爱机设置里选择模型');
   const personality=String(c.persona||c.setting||c.desc||c.bio||'');
   const actions={follow:'跟随',wait:'等候',pick:'采花',catch:'捕蝶',drop:'拾物'};
   const available=['follow','wait',...['pick','catch','drop'].filter(a=>d.available?.includes(a))];
   const choices=available.map(a=>actions[a]+' ['+a+']').join('、');
   let system='你是'+(c.name||c.remark)+'。'+personality+'。你和用户正在花见坂的'+d.place+'，现在是'+d.hour+'点。简短自然地说话。此刻可做的事：'+choices+'。若决定行动，只在末尾另起一行写对应的方括号标记。';
   let msgs=[{role:'system',content:system},...d.history.filter(m=>['assistant','user'].includes(m.role)&&typeof m.content==='string').slice(-8),{role:'user',content:String(d.msg).slice(0,600)}];
   let raw=String(await sendChatRaw(cfg,msgs,{auxiliary:true})).trim(),m=raw.match(/\[(follow|wait|pick|catch|drop)\]\s*$/);let words=(m?raw.slice(0,m.index):raw).trim();if(!words)throw Error('模型没有返回对话');reply({type:'reply',rid:d.rid,reply:words,action:m?.[1]});
  }catch(error){reply({type:'reply',rid:d.rid,error:String(error.message||error).slice(0,160)})}
 })
})();
