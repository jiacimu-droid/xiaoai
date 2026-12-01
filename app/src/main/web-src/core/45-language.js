/* ================== 簡 ↔ 繁：顯示層轉換（不改存檔） ================== */
const __OC=(function(){try{if(typeof OpenCC==='undefined')return null;return (OpenCC.default&&OpenCC.default.Converter)?OpenCC.default:OpenCC;}catch(e){return null}})();
let LANG=(function(){try{return DB.get('lang','t')==='s'?'s':'t'}catch(e){return 't'}})();
let __t2s=null,__langObs=null;
(function(){try{if(__OC&&__OC.Converter)__t2s=__OC.Converter({from:'t',to:'cn'});}catch(e){__t2s=null;}})();
function toSimp(t){ if(LANG!=='s'||!__t2s||!t)return t; try{const r=__t2s(t);return (r==null)?t:r}catch(e){return t} }
const __LANG_SKIP={SCRIPT:1,STYLE:1,TEXTAREA:1,INPUT:1,SELECT:1,OPTION:1,NOSCRIPT:1,TEMPLATE:1};
const __LANG_ATTRS=['placeholder','title','alt','aria-label'];
const __LANG_CJK=/[\u2E80-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;
function __langInSkip(node){ let el=node?node.parentNode:null; while(el){ if(el.nodeName&&__LANG_SKIP[el.nodeName])return true; el=el.parentNode; } return false; }
function __langAttr(el){ for(let i=0;i<__LANG_ATTRS.length;i++){const a=__LANG_ATTRS[i];const v=el.getAttribute(a); if(v&&__LANG_CJK.test(v)){const r=toSimp(v); if(r&&r!==v)el.setAttribute(a,r);}} }
function __langText(node){ const v=node.nodeValue; if(!v||!__LANG_CJK.test(v))return; if(__langInSkip(node))return; const r=toSimp(v); if(r&&r!==v)node.nodeValue=r; }
function langWalk(root){
 if(LANG!=='s'||!__t2s||!root)return;
 if(root.nodeType===3){__langText(root);return;}
 if(root.nodeType!==1&&root.nodeType!==9&&root.nodeType!==11)return;
 if(root.nodeType===1&&root.getAttribute)__langAttr(root);
 try{
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT,{acceptNode:function(node){
   if(node.nodeType===1){ if(node.getAttribute)__langAttr(node); return __LANG_SKIP[node.nodeName]?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_SKIP; }
   __langText(node); return NodeFilter.FILTER_SKIP;
  }});
  while(w.nextNode()){}
 }catch(e){}
}
function langStart(){
 if(__langObs){try{__langObs.disconnect();}catch(e){} __langObs=null;}
 if(LANG!=='s'||!__t2s)return;
 langWalk(document.documentElement);
 if(typeof MutationObserver==='undefined')return;
 __langObs=new MutationObserver(function(list){
  if(LANG!=='s'||!__t2s)return;
  for(let i=0;i<list.length;i++){
   const m=list[i];
   if(m.type==='childList'){ const add=m.addedNodes; for(let j=0;j<add.length;j++)langWalk(add[j]); }
   else if(m.type==='characterData'){ __langText(m.target); }
   else if(m.type==='attributes'){ const el=m.target; if(el&&el.nodeType===1&&!__langInSkip(el))__langAttr(el); }
  }
 });
 try{__langObs.observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:__LANG_ATTRS});}catch(e){}
}
function renderLang(){
 const sub2=document.getElementById('langSub');
 if(sub2)sub2.textContent='目前使用：'+(LANG==='s'?'簡體中文':'繁體中文')+'（只換顯示，存檔內容不變）';
 const bt=document.getElementById('langBtnT'), bs=document.getElementById('langBtnS');
 if(bt)bt.className='btn full sm'+(LANG==='s'?' ghost':'');
 if(bs)bs.className='btn full sm'+(LANG==='s'?'':' ghost');
}
function setLang(v){
 v=(v==='s')?'s':'t';
 if(v===LANG){toast(LANG==='s'?'已經是簡體模式了':'已經是繁體模式了');return;}
 try{DB.set('lang',v);}catch(e){}
 LANG=v;
 toast(v==='s'?'正在切換成簡體…':'正在切回繁體…');
 setTimeout(function(){try{location.reload();}catch(e){}},320);
}
/* ===== 玩前須知：用戶親手寫的原文，逐字不動（簡體、顏文字一律保留） ===== */
const XA_NOTICE=[
  "感谢游玩小爱机。",
  "主要是为了美化而诞生的小手机，꒰ঌ ⌯' ꇴ '⌯ ໒ ，更新随缘。",
  "不支持二卖二传，传或者卖都没用因为我这个链接随时会关你不炸了。",
  "出现任何问题可以滴滴小爱，mf机，不以此谋利，不需要4l不需要钱。",
  "｡°(°.◜ᯅ◝°)°｡感谢喜欢。我只是自己玩。",
  "隆重感谢一下提供美化组件:汤泡饭的妻子，恶魔，水母小助手ly，幸有格（美化小助手）、▲双宿双栖糕手小枝の粉刷匠/秦温璟，凛然夜宵和炎玦，devil小助手，兔牙，山橘/censy高阶组件助手，标源粒Rin小助手和你萌，还有水母小助手/息琼，Censy美化助手／可哲，凛然夜宵和炎玦，Censy美化小助手＆Yuanyu",
];
function renderXaNotice(){
  const box=document.getElementById("xaNotice");
  if(!box)return;
  if(box.getAttribute("data-done")==="1")return;
  box.innerHTML="";
  XA_NOTICE.forEach(function(line){
    const p=document.createElement("div");
    p.style.margin="0 0 6px";
    p.textContent=String(line);
    box.appendChild(p);
  });
  box.setAttribute("data-done","1");
}
try{renderXaNotice();}catch(e){}
try{langStart();}catch(e){}

