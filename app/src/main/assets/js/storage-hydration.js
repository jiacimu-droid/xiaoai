
/* ===== 啟動水合：把 IndexedDB 溢出的圖片讀回內存 ===== */
(function(){
 try{
  if(typeof IDBX==='undefined')return;
  const dirty=[];
  for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); let s=null; try{ s=localStorage.getItem(k); }catch(e){} if(s&&s.indexOf(IDBX.REF)>=0)dirty.push([k,s]); }
  if(!dirty.length)return;
  const liveGetters={apis:()=>apis,chars:()=>chars,wbs:()=>wbs,stickers:()=>stickers,moments:()=>moments,favorites:()=>favorites,userProfile:()=>userProfile,widgetConfig:()=>widgetConfig,customWidgets:()=>customWidgets,togetherListen:()=>TL,desktopItems:()=>desktopItems,customAppIcons:()=>customAppIcons,pfIdentities:()=>pfIdentities,cmpStore:()=>cmpStore,pchIcons:()=>pchIcons,wyStore:()=>wyStore,deskTextColor:()=>DB.get('deskTextColor',''),deskPresets:()=>deskPresets};
  const jobs=dirty.map(([k,s])=>{
   let obj=null; try{ obj=JSON.parse(s); }catch(e){ return Promise.resolve(false); }
   let target=obj, isLive=false;
   try{ if(liveGetters[k]){ const lv=liveGetters[k](); if(lv&&typeof lv==='object'){ target=lv; isLive=true; } } }catch(e){}
   return IDBX.resolve(target).then(ch=>{ if(ch){ window.__IDBM[k]=target; if(!isLive){ try{ localStorage.setItem(k,JSON.stringify(target)); }catch(e){} } } return ch; }).catch(()=>false);
  });
  Promise.all(jobs).then(ok=>{ if(ok.some(x=>x)){ try{ const on=document.querySelector('.page.on'); if(on&&typeof go==='function')go(on.id); }catch(e){} } });
 }catch(e){}
})();
