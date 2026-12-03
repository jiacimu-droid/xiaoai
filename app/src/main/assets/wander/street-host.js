// Launch the isolated offline game from its own desktop tile.
(()=>{
 if(typeof APP_INFO_MAP==='undefined'||typeof desktopItems==='undefined'||typeof handleAppClick!=='function')return;
 const key='wander_street';
 APP_INFO_MAP[key]={name:'暮色东京',iconSvg:'🏮'};
 if(!desktopItems.some(i=>i.key===key)){desktopItems.push({type:'app',key,span:1});DB.set('desktopItems',desktopItems);}
 renderDesktop();
 const previous=handleAppClick;
 handleAppClick=function(id){
  if(id!==key)return previous.apply(this,arguments);
  if(document.getElementById('home')?.classList.contains('editing'))return;
  if(!window.PhoneNative?.postMessage){window.alert('当前设备未启用本地街区入口');return;}
  window.PhoneNative.postMessage(JSON.stringify({event:'wander_street_open'}));
 };
})();
