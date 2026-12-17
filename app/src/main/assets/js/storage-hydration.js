
/* ===== 啟動水合：把 IndexedDB 溢出的圖片讀回內存 ===== */
(function(){
 try{
  if(typeof IDBX==='undefined'){window.xaRevealStartup?.();return;}
  const dirty=[];
  for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); let s=null; try{ s=localStorage.getItem(k); }catch(e){} if(s&&s.indexOf(IDBX.REF)>=0)dirty.push([k,s]); }
  if(!dirty.length){window.xaRevealStartup?.();return;}
  const liveGetters={apis:()=>apis,chars:()=>chars,wbs:()=>wbs,stickers:()=>stickers,moments:()=>moments,favorites:()=>favorites,userProfile:()=>userProfile,widgetConfig:()=>widgetConfig,customWidgets:()=>customWidgets,togetherListen:()=>TL,desktopItems:()=>desktopItems,customAppIcons:()=>customAppIcons,pfIdentities:()=>pfIdentities,cmpStore:()=>cmpStore,pchIcons:()=>pchIcons,wyStore:()=>wyStore,deskTextColor:()=>DB.get('deskTextColor',''),deskPresets:()=>deskPresets};
  // Prioritize the appearance of the first screen, not unrelated chat/media history.
  const desktopKeys=new Set(['desktopItems','customAppIcons','customWidgets','widgetConfig','cmpStore','userProfile','deskPresets','togetherListen','wp','theme','font','iconShape','deskTextColor']);
  const jobs=dirty.map(([k,s])=>{
   // Stage snapshots must be restored before editing and never expanded back into localStorage.
   if(k==='stageSessionsV1'&&typeof IDBX.stageReady==='function')return IDBX.stageReady();
   let obj=null; try{ obj=JSON.parse(s); }catch(e){ return Promise.resolve(false); }
   let target=obj, isLive=false;
   try{ if(liveGetters[k]){ const lv=liveGetters[k](); if(lv&&typeof lv==='object'){ target=lv; isLive=true; } } }catch(e){}
   return IDBX.resolve(target).then(ch=>{ if(ch){ window.__IDBM[k]=target; if(!isLive){ try{ localStorage.setItem(k,JSON.stringify(target)); }catch(e){} } } return ch; }).catch(()=>false);
  });
  const desktopJobs=jobs.filter((_,i)=>desktopKeys.has(dirty[i][0]));
  const firstPaint=Promise.all(desktopJobs).then(()=>window.xaRevealStartup?.());
  Promise.all(jobs).then(async ok=>{await firstPaint;if(ok.some((x,i)=>x&&!desktopKeys.has(dirty[i][0]))){try{const on=document.querySelector('.page.on');if(on&&typeof go==='function')go(on.id);}catch(e){}}});
 }catch(e){window.xaRevealStartup?.();}
})();
