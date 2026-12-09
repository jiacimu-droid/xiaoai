import {inHomeLounge} from './home-bedroom.mjs';
import {LOUNGE_LIGHTS as modes,LOUNGE_LIGHT_KEY as key,LOUNGE_SWITCH,
 atLoungeSwitch,changeLoungeLight,readLoungeLight} from './lounge-light.mjs';

export function mountLoungeLight(doc,{runtime,go,notice,storage}){
 if(!runtime.status().bedroomReady)return null;
 const create=(parent,tag,words,id)=>{
  const el=doc.createElement(tag);el.textContent=words;
  if(id)el.id=id;
  if(tag==='button')el.type='button';
  parent.append(el);return el;
 };
 const trigger=create(doc.querySelector('.chapterControls'),'button','','loungeLight');
 const memory=create(doc.querySelector('#bookStory'),'p','河畔小屋 · 两个人在客厅的时候，给屋里留过一盏灯。');
 const dialog=create(doc.body,'dialog','','loungeLightPicker');
 dialog.setAttribute('aria-labelledby','loungeLightTitle');
 create(dialog,'h2','客厅吊灯','loungeLightTitle');
 const items=create(dialog,'div','');items.className='bookNav';
 const finish=create(dialog,'button','返回');
 create(doc.head,'style',`
#loungeLightPicker{box-sizing:border-box;width:min(390px,92vw);padding:14px;border:1px solid #b99e80;border-radius:14px;color:#fff2db;background:#3b2f2b}
#loungeLightPicker::backdrop{background:#17172260}
#loungeLightPicker h2{font-size:17px;margin:0 0 11px}
#loungeLightPicker .bookNav{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:10px}
#loungeLightPicker button[aria-pressed=true]{background:#d6b68b;color:#2d251b}
 `);
 let playerFrame=null,route=false,shown=false,record=readLoungeLight(null);
 function sync(){
  try{record=readLoungeLight(storage.getItem(key))??record;}catch{}
  runtime.setLoungeLight(record.mode);
  memory.hidden=!record.shared;
 }
 sync();
 trigger.hidden=true;
 const available=(v,s)=>!!playerFrame?.visible&&!doc.hidden&&s.ready&&s.bedroomReady&&!s.recovering&&
  s.teaSeat?.kind==='idle'&&!s.restBusy?.player&&inHomeLounge(v.player)&&
  !doc.querySelector('dialog[open]:not(#loungeLightPicker)');
 for(const [mode,option] of Object.entries(modes)){
  const btn=create(items,'button',option.label,'loungeLight_'+mode);
  btn.onclick=()=>{
   if(!dialog.open)return;
   const view=runtime.snapshot(),s=runtime.status();
   if(!available(view,s)||!atLoungeSwitch(view.player)){dialog.close();return;}
   try{
    const next=changeLoungeLight(storage,{mode,view,ready:true});
    if(!next){
     if(readLoungeLight(storage.getItem(key))===null)notice('客厅灯的旧记录没读出来，这次没有覆盖。');
     else sync();
    }else{
     const first=!record.shared&&next.shared;
     record=next;runtime.setLoungeLight(next.mode);memory.hidden=!record.shared;
     runtime.previewLoungeLight();
     notice(first?'你们都在客厅。这次留灯已经记进纪念册了。':mode==='off'?'客厅灯关了。':'吊灯调成'+option.label+'了。');
    }
   }catch{notice('这次没能保存，客厅灯没有改变。');}
   dialog.close();
  };
 }
 const open=()=>{
  sync();
  for(const mode of Object.keys(modes))doc.getElementById('loungeLight_'+mode).setAttribute('aria-pressed',String(record.mode===mode));
  if(!dialog.open)dialog.showModal();
 };
 finish.onclick=()=>dialog.close();
 trigger.onclick=()=>{
  const v=runtime.snapshot(),s=runtime.status();
  if(trigger.hidden||trigger.disabled||!available(v,s)||dialog.open)return;
  if(atLoungeSwitch(v.player))open();
  else route=go('player',LOUNGE_SWITCH);
 };
 return {refresh(frame){
  playerFrame=frame;const {view:v,status:s}=frame;
  const enabled=available(v,s),at=atLoungeSwitch(v.player);shown=enabled;
  if(!enabled){
   route=false;
   if(dialog.open)dialog.close();
  }else if(route&&at){route=false;open();}
  else if(route&&v.player.target!==LOUNGE_SWITCH.id&&!(v.player.target===null&&v.player.moving&&
    Math.hypot(v.player.x-LOUNGE_SWITCH.x,v.player.z-LOUNGE_SWITCH.z)<.06))route=false;
  if(dialog.open&&!at)dialog.close();
  trigger.hidden=!enabled;trigger.disabled=!!v.player.target||v.player.moving||dialog.open;
  const label=at?'客厅吊灯 · '+modes[record.mode].label:'到门边调客厅灯';
  if(trigger.textContent!==label)trigger.textContent=label;
  if(doc.body.dataset.loungeLight!==record.mode)doc.body.dataset.loungeLight=record.mode;
 },goal:()=>shown?'临水客厅 · '+modes[record.mode].label:null,
 pause(){route=false;if(dialog.open)dialog.close();}};
}
