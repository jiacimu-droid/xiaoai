// Use whole lines, in font-relative units that work on older Android WebViews.
const readableCaptionStyle=`
.sceneConversation[data-readable] .talkLine{max-block-size:7.75em;box-sizing:content-box}
.sceneConversation[data-readable][data-expanded] .talkLine{max-block-size:min(13.95em,55dvh)}
.sceneConversation[data-readable] .talkFold{
 align-self:flex-start;min-height:34px;margin:4px 0 0;padding:3px 9px;text-align:left;
 border:1px solid #d3a5b682;border-radius:6px;background:#382940;color:#ffebef;
 font-size:13px;line-height:1.35
}
.sceneConversation[data-readable] .talkFold[hidden]{display:none}
@media(max-height:420px){.sceneConversation[data-readable]:not([data-expanded]) .talkLine{max-block-size:6.2em}}
@media(max-height:285px){.sceneConversation[data-readable]:not([data-expanded]) .talkLine{max-block-size:4.65em}}
@media(max-height:230px){.sceneConversation[data-readable]:not([data-expanded]) .talkLine{max-block-size:3.1em}}
`;

export function mountSceneDialogue(doc,{id,titleId,lineId,choices=false,close=true,readable=false}){
 function add(tag,parent,className){
  const element=doc.createElement(tag);
  if(className)element.className=className;
  parent.append(element);return element;
 }
 const dialog=add('dialog',doc.getElementById('chromeContent'),'sceneConversation');
 dialog.id=id;dialog.setAttribute('aria-labelledby',titleId);
 const actions=choices?add('div',dialog,'talkActions'):null;
 actions?.setAttribute('aria-label','对话选项');
 const name=add('h2',dialog,'talkName');name.id=titleId;
 const panel=add('div',dialog,'talkPanel');
 const line=add('p',panel,'talkLine');line.id=lineId;line.tabIndex=-1;line.setAttribute('aria-live','polite');
 let refreshLine=()=>{},measure=()=>{};
 if(readable){
  dialog.dataset.readable='';
  const style=add('style',doc.head);style.textContent=readableCaptionStyle;
  const fold=add('button',panel,'talkFold');fold.type='button';fold.hidden=true;
  fold.textContent='展开对白';fold.setAttribute('aria-controls',lineId);fold.setAttribute('aria-expanded','false');
  let expanded=false;
  const set=open=>{
   expanded=open;
   if(open)dialog.dataset.expanded='';else delete dialog.dataset.expanded;
   fold.textContent=open?'收起对白':'展开对白';
   fold.setAttribute('aria-expanded',String(open));
  };
  measure=()=>{
   if(!dialog.open)return;
   const h=line.clientHeight;
   fold.hidden=!expanded&&!(h>0&&line.scrollHeight>h+1);
  };
  refreshLine=()=>{if(expanded)set(false);line.scrollTop=0;measure();};
  fold.onclick=()=>{
   if(!dialog.open||fold.hidden)return;
   set(!expanded);if(!expanded)line.scrollTop=0;measure();
  };
  if(typeof doc.defaultView?.ResizeObserver==='function'){
   const observer=new doc.defaultView.ResizeObserver(measure);observer.observe(line);
   doc.defaultView.addEventListener('pagehide',e=>{if(!e.persisted)observer.disconnect();});
  }
 }
 if(close){
  const closeButton=add('button',panel,'talkClose');
  closeButton.type='button';closeButton.textContent='×';closeButton.setAttribute('aria-label','结束对话');
  closeButton.onclick=()=>dialog.close();
 }
 dialog.addEventListener('close',()=>{
  if(!dialog.open)refreshLine();
  doc.body.classList.toggle('wander-talking',!!doc.querySelector('.sceneConversation[open]'));
 });
 return {dialog,actions,name,panel,line,refreshLine,show(){
  dialog.show();measure();
  doc.body.classList.add('wander-talking');
 }};
}
