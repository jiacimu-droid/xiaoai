let __aiguReady=false,__aiguTimer=null,__aiguURL=null;
function aiguDecode(){
 try{
  const bin=atob(AIGU_HTML_B64);
  const bytes=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  return new TextDecoder('utf-8').decode(bytes);
 }catch(e){return '';}
}
function aiguWrap(){
 const html=aiguDecode();
 if(!html)return '';
 return '<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"><style>html,body{margin:0;padding:0;background:#f3efe6;overflow:hidden}</style></head><body>'+html+'</body></html>';
}
function aiguFrame(){return document.getElementById('aiguFrame');}
function aiguOverlay(show){
 const el=document.getElementById('aiguRetry');
 if(el)el.style.display=show?'flex':'none';
}
function aiguMount(){
 const f=aiguFrame(); if(!f)return;
 if(__aiguReady){aiguSendDialogues();aiguSendProfile();aiguOverlay(false);return;}
 if(f.__mounted)return;
 const all=aiguWrap();
 if(!all){toast('遊戲解碼失敗，請重新載入頁面');return;}
 f.__mounted='srcdoc';
 aiguOverlay(false);
 try{
  f.removeAttribute('src');
  f.srcdoc=all;
 }catch(e){
  try{const b=new Blob([all],{type:'text/html;charset=utf-8'});__aiguURL=__aiguURL||URL.createObjectURL(b);f.src=__aiguURL;}catch(e2){toast('遊戲載入失敗：'+(e2.message||'未知'));}
 }
 clearTimeout(__aiguTimer);
 __aiguTimer=setTimeout(function(){if(!__aiguReady)aiguOverlay(true);},3000);
}
function aiguReload(){
 const f=aiguFrame(); if(!f)return;
 aiguOverlay(false);toast('正在重新載入遊戲…');
 __aiguReady=false;f.__mounted='';
 try{f.removeAttribute('srcdoc');}catch(e){}
 const all=aiguWrap();
 try{
  const b=new Blob([all],{type:'text/html;charset=utf-8'});
  if(!__aiguURL)__aiguURL=URL.createObjectURL(b);
  f.__mounted='blob';f.src=__aiguURL+'#t'+(Date.now()%1000);
 }catch(e){toast('載入失敗：'+(e.message||'未知'));}
 clearTimeout(__aiguTimer);
 __aiguTimer=setTimeout(function(){if(!__aiguReady)aiguOverlay(true);},4500);
}
function aiguSendDialogues(){
 const f=aiguFrame(); if(!f||!f.contentWindow)return;
 const d=DB.get('aiguDialogues',null);
 if(Array.isArray(d)&&d.length)try{f.contentWindow.postMessage({type:'aiguDialogues',data:d},'*');}catch(e){}
}
function aiguNpcName(){
 const c=aiguChar();
 return DB.get('aiguNpcName',c?(c.remark||c.name):'')||'';
}
function aiguSendProfile(){
 const f=aiguFrame(); if(!f||!f.contentWindow)return;
 const n=aiguNpcName();
 if(n)try{f.contentWindow.postMessage({type:'aiguProfile',data:{name:n}},'*');}catch(e){}
}
window.addEventListener('message',function(e){
 const d=e.data||{};
 if(d.type==='aiguReady'){
  __aiguReady=true;aiguOverlay(false);clearTimeout(__aiguTimer);
  setTimeout(function(){aiguSendProfile();aiguSendDialogues();},80);
 }
 if(d.type==='aiguPickChar'){aiguAiPanel();}
});
function aiguGuide(){
 modal('<div style="font-size:15px;font-weight:800;margin-bottom:6px">使用指南</div>'
  +'<div style="font-size:11px;color:#8a8a8f;margin-bottom:8px">方向鍵移動，右搖桿存檔，Y 鍵萬能。</div>'
  +'<div style="max-height:54vh;overflow:auto;font-size:12px;line-height:1.7;white-space:pre-wrap;background:#faf8f4;border-radius:12px;padding:10px 12px">'+esc(AIGU_GUIDE_TEXT)+'</div>'
  +'<div class="row" style="gap:8px;margin-top:10px"><button class="btn full ghost" onclick="aiguAiPanel()">選 AI</button><button class="btn full" onclick="closeModal()">好</button></div>');
}
function aiguApiIdx(){
 const v=DB.get('aiguApi',null);
 if(typeof v==='number'&&apis[v])return v;
 return apis.length?0:-1;
}
function aiguSelectApi(i){
 DB.set('aiguApi',i);aiguAiPanel();
 toast('之後生成台詞用「'+((apis[i]||{}).name||('接口'+(i+1)))+'」');
}
function aiguCharList(){
 return (typeof chars!=='undefined'&&Array.isArray(chars))?chars:[];
}
function aiguChar(){
 const id=DB.get('aiguChar','');
 if(!id)return null;
 return aiguCharList().find(function(c){return c.id===id;})||null;
}
function aiguCharRow(c){
 const cur=DB.get('aiguChar','')===c.id;
 const sub=((c.tags||[]).join(' / ')||'')||(c.setting?String(c.setting).replace(/\s+/g,' ').slice(0,26)+'…':'（沒有設定）');
 return '<div class="set-row'+(cur?' on':'')+'" onclick="aiguPickChar(\''+c.id+'\')" style="cursor:pointer">'
  +'<div style="flex:1;min-width:0"><div class="set-t">'+esc(c.remark||c.name)+'</div>'
  +'<div class="set-s" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(sub||(c.setting||'（沒有設定）').slice(0,30))+'</div></div>'
  +'<div style="font-size:15px;color:'+(cur?'#6f8b5f':'#c8c8cc')+'">'+(cur?'✓':'')+'</div></div>';
}
function aiguPickChar(id){
 DB.set('aiguChar',id);
 const c=aiguCharList().find(function(x){return x.id===id;});
 if(c)DB.set('aiguNpcName',c.remark||c.name);
 const nn=(c?(c.remark||c.name):'');
 try{const dg=DB.get('aiguDialogues',null);
  if(Array.isArray(dg)){const nd=dg.map(function(row){return Array.isArray(row)?row.map(function(t){return String(t).replace(/林慕晨/g,nn||'林慕晨');}):row;});DB.set('aiguDialogues',nd);}
 }catch(e){}
 aiguSendProfile();
 aiguSendDialogues();
 aiguAiPanel();
 toast('遊戲裡的 NPC 改成「'+(c?(c.remark||c.name):'林慕辰')+'」');
}
function aiguAiPanel(){
 const idx=aiguApiIdx();
 const cs=aiguCharList();
 const curId=DB.get('aiguChar','');
 const charList=(cs.length?cs.map(aiguCharRow).join(''):'')
  +'<div class="set-row'+(curId?'':' on')+'" onclick="aiguPickChar(\'\')" style="cursor:pointer"><div style="flex:1"><div class="set-t">遊戲內建「林慕辰」</div><div class="set-s">不指定角色，用原版台詞</div></div><div style="font-size:15px;color:'+(curId?'#c8c8cc':'#6f8b5f')+'">'+(curId?'':'✓')+'</div></div>';
 const apiList=apis.length?apis.map(function(a,i){return '<div class="set-row'+(i===idx?' on':'')+'" onclick="aiguSelectApi('+i+')" style="cursor:pointer"><div style="flex:1;min-width:0"><div class="set-t">'+esc(a.name||('接口'+(i+1)))+'</div><div class="set-s" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc((a.model||a.base||''))+'</div></div><div style="font-size:15px;color:'+(i===idx?'#6f8b5f':'#c8c8cc')+'">'+(i===idx?'✓':'')+'</div></div>';}).join('')
  :'<div class="empty" style="margin:6px 0">還沒有配置 API，先去「設置 → API 接口」加一個</div>';
 const who=curId?(function(){const c=aiguChar();return c?esc(c.remark||c.name):'已選角色';})():'遊戲內建「林慕辰」';
 modal('<div style="font-size:15px;font-weight:800;margin-bottom:4px">愛愛谷 · 選 AI</div>'
  +'<div style="font-size:11px;color:#8a8a8f;line-height:1.6;margin-bottom:10px">遊戲本身不用 AI；這裡選「哪個 AI 角色住進谷裡」＋「用哪個接口寫台詞」。寫好會存在手機裡，下次進來自動套用。</div>'
  +'<div style="font-size:12px;font-weight:700;margin:2px 0 6px">① AI 角色（你的通訊錄好友）</div>'
  +'<div style="max-height:26vh;overflow:auto;margin-bottom:10px">'+charList+'</div>'
  +'<div style="font-size:12px;font-weight:700;margin:2px 0 6px">② 接口</div>'
  +'<div style="max-height:22vh;overflow:auto;margin-bottom:10px">'+apiList+'</div>'
  +'<button class="btn full" onclick="aiguGenDialogues()">讓 AI 寫 6 檔台詞</button>'
  +'<div style="font-size:11px;color:#8a8a8f;line-height:1.6;margin:8px 0 6px">目前：'+who+' · '+(idx>=0?esc((apis[idx]||{}).name||('接口'+(idx+1))):'未選接口')+'</div>'
  +'<button class="btn full ghost" onclick="aiguResetDialogues()">恢復預設台詞</button>'
  +'<button class="btn full ghost" style="margin-top:8px" onclick="closeModal()">關閉</button>');
}
function aiguResetDialogues(){
 localStorage.removeItem('aiguDialogues');
 const f=aiguFrame();
 try{if(f&&f.contentWindow)f.contentWindow.postMessage({type:'aiguReset'},'*');}catch(e){}
 toast('已恢復遊戲內建台詞');
}
async function aiguGenDialogues(){
 const i=aiguApiIdx();
 if(i<0||!apis[i])return toast('先去設置裡填 API');
 const c=aiguChar();
 const nm=c?(c.remark||c.name):'林慕辰';
 const st=c?String(c.setting||'').slice(0,1600):'住在隔壁的青年，寫程式、話少、克制、有點冷幽默，對農場主慢慢卸下防備。';
 closeModal();
 toast('正在讓 AI 寫台詞…');
 const prompt='你在為一款農場小遊戲寫 NPC 的台詞，NPC 名字是「'+nm+'」。\n'
  +'角色設定：'+st+'\n'
  +'遊戲好感度分 6 檔：第1檔陌生、第2檔熟識、第3檔朋友、第4檔曖昧、第5檔親近、第6檔交付真心。\n'
  +'請為每一檔寫 3 句台詞，每句 10~28 字，口語、有生活細節與具體動作，符合角色設定；不要八股句、不要哲理收尾、不要複述外貌、不要每句都用「你」。\n'
  +'只輸出 JSON 陣列，共 6 組、每組 3 句字串，繁體中文，不要代碼塊與解釋。';
 try{
  const raw=await sendChat(apis[i],[{role:'user',content:prompt}]);
  const a=raw.indexOf('['),b=raw.lastIndexOf(']');
  if(a<0||b<a)throw new Error('AI 沒按要求回 JSON');
  let data=JSON.parse(raw.slice(a,b+1));
  data=(data||[]).filter(function(x){return Array.isArray(x)&&x.length;}).slice(0,6).map(function(x){return x.slice(0,3).map(function(t){return String(t).trim();}).filter(Boolean);});
  if(data.length<6||data.some(function(x){return !x.length;}))throw new Error('台詞組數不足');
  DB.set('aiguDialogues',data);
  DB.set('aiguNpcName',nm);
  aiguSendProfile();
  const f=aiguFrame();
  try{if(f&&f.contentWindow)f.contentWindow.postMessage({type:'aiguDialogues',data:data},'*');}catch(e){}
  toast('AI 寫好了 6 檔台詞，已經套用');
 }catch(e){toast('生成失敗：'+friendly(e));}
}
/* 深連結：可用 xxx.html#aigu 直接進遊戲 */
(function(){
 function deep(){
  try{
   const h=(location.hash||'').replace(/^#/,'').split('?')[0];
   if(!h)return;
   const el=document.getElementById(h);
   if(!el)return;
   if(el.classList.contains('page')&&typeof go==='function')go(h);
   else if(typeof go==='function')go(h);
  }catch(e){}
 }
 setTimeout(deep,900);
 setTimeout(deep,2400);
})();

