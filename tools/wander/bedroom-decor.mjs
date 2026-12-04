import {BEDROOM as B,BEDROOM_KEY,atBedroom,inBedroom,readBedroom} from './home-bedroom.mjs';

const duration=1.56;
export const cabinetCenter=slot=>{
 const a=Object.hasOwn(B.slots,slot)?B.slots[slot]:null;
 return a?[(a[0]+a[1])/2,(a[2]+a[3])/2]:null;
};
export const decorSpot=()=>B.points.furnish;
// Open drawer slides west by .24 m; this swept footprint includes the
// handle and a separate cylinder clearance for either person's feet.
export function drawerBlocks(slot,x,z,pad=.25){
 const c=cabinetCenter(slot);
 return !!c&&x>c[0]-.55-pad&&x<c[0]-.025+pad&&Math.abs(z-c[1])<.218+pad;
}
export function decorReady(record,view){
 const p=view?.player,k=record?.cabinet;
 return !!cabinetCenter(k)&&inBedroom(p)&&atBedroom(p,decorSpot(k),.32)&&
  [p,view?.companion].every(a=>a&&!drawerBlocks(k,a.x,a.z));
}
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
export function drawerPose(ornament,run){
 if(!run)return {pull:0,x:ornament ? .015 : -.102,y:ornament ? .5845 : .354,z:ornament ? .158 : .063};
 // Time-reverse the same collision-checked curved path to put it back.
 const t=run.to?run.ratio:1-run.ratio;
 const pull=.24*(t<.25?ease(t/.25):t>.79?1-ease((t-.79)/.21):1);
 const hiddenX=-.102-pull;
 let x=hiddenX,y=.354,z=.063;
 if(t>.28&&t<=.47)y+=.546*ease((t-.28)/.19);
 else if(t>.47&&t<=.67){
  const u=ease((t-.47)/.20);
  x+=(.015-hiddenX)*u;y=.90;z+=(.158-.063)*u;
 }else if(t>.67){
  x=.015;z=.158;y=.90-.3155*ease((t-.67)/.10);
 }
 return {pull,x,y,z};
}
export function createBedroomDecor(){
 let serial=0,txn=null;
 function cancel(){txn=null;}
 function start(record,view,enabled){
  if(txn||!enabled||!decorReady(record,view))return false;
  txn={id:++serial,slot:record.cabinet,to:!record.ornament,elapsed:0,drawn:false};
  return true;
 }
 function step(record,view,enabled,dt){
  if(!txn)return;
  if(!enabled||record.cabinet!==txn.slot||!!record.ornament===txn.to||!decorReady(record,view)){cancel();return;}
  if(Number.isFinite(dt)&&dt>0)txn.elapsed=Math.min(duration,txn.elapsed+Math.min(dt,.1));
 }
 function draw(id){if(txn?.id===id&&txn.elapsed>=duration)txn.drawn=true;}
 function status(){
  if(!txn)return null;
  const {id,slot,to,elapsed,drawn}=txn;
  return {id,slot,to,ratio:elapsed/duration,receipt:drawn?{id,slot,to}:null};
 }
 return {cancel,start,step,draw,status,blocks:(x,z)=>!!txn&&drawerBlocks(txn.slot,x,z)};
}
export function saveDecor(storage,receipt,view,ready){
 if(!ready||!receipt||typeof receipt.to!=='boolean'||!Number.isInteger(receipt.id)||receipt.id<1)return null;
 const raw=storage.getItem(BEDROOM_KEY),old=readBedroom(raw);
 if(raw!=null){
  let saved;try{saved=JSON.parse(raw);}catch{return null;}
  if(saved?.version!==1||saved.cabinet!==old.cabinet||saved.rested!==old.rested||
    (Object.hasOwn(saved,'ornament')&&saved.ornament!==true))return null;
 }
 if(old.cabinet!==receipt.slot||!!old.ornament===receipt.to||!decorReady(old,view))return null;
 const next={...old};
 if(receipt.to)next.ornament=true;else delete next.ornament;
 storage.setItem(BEDROOM_KEY,JSON.stringify(next));return next;
}
