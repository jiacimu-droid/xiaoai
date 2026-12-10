import {hudValue} from './hud-value.mjs';
import {mountRiverRhythm} from './river-rhythm.mjs';
import {atJogPad,RIVER_JOG} from './river-jog.mjs';

const c=RIVER_JOG.tracks.companion.finish;
export const DUET_OPTIONS=Object.freeze([
 Object.freeze({id:'wait',label:'这次先不跳'}),
 Object.freeze({id:'riverduet',label:'到另一侧，跳一段河畔短舞'}),
]);
function distance(a,b){return Math.hypot(a.x-b.x,a.z-b.z);}
export function canInviteDuet(view,meters){
 const mate=view?.companion;
 return atJogPad(view?.player,'player','finish')&&!!mate&&!mate.moving&&!mate.target&&
  [mate.x,mate.y,mate.z].every(Number.isFinite)&&Math.abs(mate.y-c.y)<.08&&distance(mate,c)<=8&&
  Number.isFinite(meters)&&meters>=0&&meters<=12;
}
export function sameDuetPosition(a,b){
 if(!a||!b||a.node!==b.node||a.moving||b.moving||a.target||b.target)return false;
 return Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<.04;
}
export function mountRiverDuet(doc,{runtime,rolePort,notice,cancelGuidance,canAsk}){
 const make=(selector,id,title)=>{
  const b=doc.createElement('button');b.type='button';b.id=id;b.hidden=true;b.textContent=title;
  doc.querySelector(selector).append(b);return b;
 };
 const button=make('.chapterControls','riverDuetAction','邀请同伴跳舞');
 let op=null,activeRole=null,frame=null;
 const open=()=>frame?.visible&&!doc.hidden&&!doc.querySelector('dialog[open]');
 const rhythm=mountRiverRhythm(doc,{clock:runtime.duetTimeline,open,notice});
 function cancel(){
  const owned=op;
  const wasActive=activeRole!==null;
  op=null;activeRole=null;rhythm.cancel();
  if(wasActive)runtime.stopRiverDuet();
  if(owned?.walking&&runtime.snapshot().companion.target===c.id)runtime.command('companion',{type:'halt'});
 }
 button.onclick=async()=>{
  if(button.hidden||!open())return;
  if(op||activeRole){cancel();notice('这段短舞先停在这里。');return;}
  if(!rolePort?.role()){notice('先选一个在场的同伴，再问他要不要一起跳。');return;}
  if(!canAsk())return;
  const snap=runtime.snapshot(),role=rolePort.role();
  if(!canInviteDuet(snap,runtime.routeMeters('companion',c.id))){
   notice('先到河畔站位，让同伴在附近停稳，留出一条能走到你对面的路。');return;
  }
  cancelGuidance();
  const pending={role,snap,walking:false};op=pending;
  notice('问问同伴想不想一起跳。');refresh(frame);
  try{
   const reply=await rolePort.ask(role,snap,DUET_OPTIONS,{interaction:'riverduet'});
   if(op!==pending)return;
   const now=runtime.snapshot();
   if(!open()||rolePort.role()!==role||!canAsk()||!sameDuetPosition(snap.player,now.player)||
      !sameDuetPosition(snap.companion,now.companion)||!canInviteDuet(now,runtime.routeMeters('companion',c.id))){
     cancel();return;
   }
   if(reply.actionId!=='riverduet'){
    cancel();
    notice(reply.actionId==='wait'?(reply.speech?.trim()||'同伴这次没加入。'):'这次没有收到明确的同意。');
    if(reply.actionId==='wait')rolePort.offerVoice?.(role,reply.voiceReceipt);
    return;
   }
   if(!atJogPad(now.companion,'companion','finish')&&!runtime.command('companion',{type:'move',node:c.id,requireClear:true})){
    cancel();notice('同伴答应了，不过对面的站位暂时走不过去。');return;
   }
   pending.walking=true;pending.reply=reply;
   refresh({...frame,view:runtime.snapshot(),status:runtime.status()});
  }catch{
   if(op===pending){cancel();notice('没有收到同伴的选择，这次短舞没有开始。');}
  }
 };
 function refresh(f){
  frame=f;
  const {view,status}=f;
  const chapter=f.chapter===4&&status.ready&&status.duetRig;
  const inRange=chapter&&atJogPad(view.player,'player','finish');
  if(!open()||!inRange||(op&&rolePort?.role()!==op.role)||(activeRole&&rolePort?.role()!==activeRole))cancel();
  if(activeRole&&!status.riverDuet)activeRole=null;
  if(op&&!op.walking&&(!sameDuetPosition(op.snap.player,view.player)||!sameDuetPosition(op.snap.companion,view.companion)))cancel();
  if(op?.walking){
   if(atJogPad(view.companion,'companion','finish')){
    const {role,reply}=op;op=null;
    if(runtime.startRiverDuet()){
     activeRole=role;if(reply.speech?.trim())notice(reply.speech.trim());
     rolePort.offerVoice?.(role,reply.voiceReceipt);
     rhythm.start();
    }else notice('这里没能腾出短舞需要的位置，这次没有开始。');
   }else if(view.companion.target!==c.id){
    cancel();notice('同伴没能走到对面的站位，这次没有开始。');
   }
  }
  hudValue(button,'hidden',!(open()&&inRange));
  hudValue(button,'disabled',!(op||activeRole)&&!!rolePort?.role()&&!canAsk());
  hudValue(button,'textContent',activeRole?'结束短舞':op?.walking?'取消会合':op?'取消邀请':'邀请同伴跳舞');
 }
 return {refresh,cancel};
}
