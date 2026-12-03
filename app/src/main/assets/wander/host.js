// Local-only Wander resource workbench, separate from existing games.
(()=>{
 if(typeof APP_INFO_MAP==='undefined'||typeof desktopItems==='undefined'||typeof handleAppClick!=='function')return;
 const key='wander_assets';
 APP_INFO_MAP[key]={name:'漫游素材',iconSvg:'🧩'};
 if(!desktopItems.some(i=>i.key===key)){desktopItems.push({type:'app',key,span:1});DB.set('desktopItems',desktopItems)}
 renderDesktop();
 let frame=null,closing=false;
 const style=document.createElement('style');
 style.textContent='#wander-asset-frame{position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483646;background:#f3f0e9}';
 document.head.append(style);
 function remove(){
  if(!frame)return;
  const old=frame;frame=null;
  old.contentWindow?.postMessage({channel:'wander-lab-host',type:'exit'},location.origin);
  old.remove();closing=false;
 }
 function close(){
  if(!frame||closing)return;closing=true;
  if(history.state?.wanderAssetLab===true)history.back();else remove();
 }
 window.__closeWanderAssetLab=()=>{if(!frame)return false;close();return true};
 addEventListener('popstate',()=>{if(frame&&history.state?.wanderAssetLab!==true)remove()});
 const original=handleAppClick;
 handleAppClick=function(id){
  if(id!==key)return original.apply(this,arguments);
  if(frame||document.getElementById('home')?.classList.contains('editing'))return;
  frame=document.createElement('iframe');frame.id='wander-asset-frame';frame.title='与你漫游 · 素材工作台';frame.src='wander/lab.html';
  history.pushState({...history.state,wanderAssetLab:true},'');document.body.append(frame);frame.focus();
 };
 addEventListener('message',e=>{if(frame&&e.origin===location.origin&&e.source===frame.contentWindow&&e.data?.channel==='wander-lab'&&e.data.type==='exit')close()});
})();
