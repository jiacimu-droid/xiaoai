export function mountSceneDialogue(doc,{id,titleId,lineId,choices=false,close=true}){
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
 if(close){
  const closeButton=add('button',panel,'talkClose');
  closeButton.type='button';closeButton.textContent='×';closeButton.setAttribute('aria-label','结束对话');
  closeButton.onclick=()=>dialog.close();
 }
 dialog.addEventListener('close',()=>{
  doc.body.classList.toggle('wander-talking',!!doc.querySelector('.sceneConversation[open]'));
 });
 return {dialog,actions,name,panel,line,show(){
  dialog.show();
  doc.body.classList.add('wander-talking');
 }};
}
