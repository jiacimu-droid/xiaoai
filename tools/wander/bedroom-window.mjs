import {BEDROOM as B,BEDROOM_KEY,atBedroom,inBedroom,readBedroom} from './home-bedroom.mjs';

// The existing east opening is 3.07 m wide; the fixed wooden frame remains.
const middle=(B.south+B.north)/2;
export const WINDOW=Object.freeze({east:B.east,left:B.south+.746,right:B.north-.746,
 bottom:.963,top:2.055,middle,stand:B.points.window});
const clamp=(v)=>Math.max(0,Math.min(1,v));
const ease=v=>v*v*(3-2*v);
export const windowReady=view=>inBedroom(view?.player)&&atBedroom(view.player,WINDOW.stand,.31);

const angles=[-1,1].map(side=>Object.freeze({side,
 eye:Object.freeze([WINDOW.east-1.41,1.58,WINDOW.middle+side*.98]),
 aim:Object.freeze([WINDOW.east,1.49,WINDOW.middle+side*.57]),
}));

// The shot is from the side, not through the head of the player at the
// window. Test both bodies in world coordinates before engaging it, then
// test just the chosen angle during the preview so it cannot jump sides.
export function bedroomWindowShot(view,chosen){
 if(!windowReady(view))return null;
 for(const shot of angles){
  if(chosen!==undefined&&shot.side!==chosen)continue;
  const [ex,,ez]=shot.eye,[ax,,az]=shot.aim,dx=ax-ex,dz=az-ez;
  const occupied=[view.player,view.companion].some(body=>{
   if(!inBedroom(body,-.01))return false;
   const bx=body.x-ex,bz=body.z-ez;
   const k=clamp((bx*dx+bz*dz)/(dx*dx+dz*dz));
   return Math.hypot(bx-k*dx,bz-k*dz)<.70;
  });
  if(!occupied)return shot;
 }
 return null;
}

export function createWindowCurtain(){
 let nextId=0,run=null;
 const cancel=()=>{run=null;};
 return {
  start(record,v,enabled){
   if(run||!enabled||!windowReady(v))return false;
   run={id:++nextId,to:!record.curtain,age:0,painted:false};return true;
  },
  step(record,v,enabled,dt){
   if(!run)return;
   if(!enabled||!windowReady(v)||!!record.curtain===run.to){cancel();return;}
   if(Number.isFinite(dt))run.age=Math.min(1,run.age+Math.max(0,Math.min(.10,dt))/1.30);
  },
  draw(id){if(run?.id===id&&run.age===1)run.painted=true;},
  state(){
   if(!run)return null;
   const {id,to,age,painted}=run;
   return {id,ratio:ease(to?age:1-age),receipt:painted?{id,to}:null};
  },
  cancel,
 };
}
export function saveCurtain(storage,receipt,view,active){
 if(!active||!receipt||!Number.isInteger(receipt.id)||receipt.id<1||typeof receipt.to!=='boolean'||!windowReady(view))return null;
 const raw=storage.getItem(BEDROOM_KEY),record=readBedroom(raw);
 if(raw!=null){
  let saved;try{saved=JSON.parse(raw);}catch{return null;}
  if(saved?.version!==1||saved.cabinet!==record.cabinet||saved.rested!==record.rested||
   ['ornament','curtain'].some(k=>Object.hasOwn(saved,k)&&saved[k]!==true))return null;
 }
 if(!!record.curtain===receipt.to)return null;
 const next={...record};
 if(receipt.to)next.curtain=true;else delete next.curtain;
 storage.setItem(BEDROOM_KEY,JSON.stringify(next));return next;
}

// Keep the cloth behind the lamp and travel along the existing rail only.
export function curtainShape(ratio,side,u,v){
 const t=clamp(ratio),span=(WINDOW.right-WINDOW.left)*.5;
 const width=span*(1-.82*t),anchor=side===1?WINDOW.left:WINDOW.right;
 const depth=.009+(.018+.043*t)*Math.sin(u*Math.PI*12);
 const scallop=.014*Math.sin(u*Math.PI*12)**2*(1-v);
 return [WINDOW.east-.143-depth,WINDOW.bottom+(WINDOW.top-WINDOW.bottom)*v+scallop,
  anchor+side*u*width];
}
export function windowLight(ratio,key){
 const outside=Number.isFinite(key)?clamp((key-.63)/1.49):0;
 const aperture=clamp(ratio);
 return {strength:aperture*(.11+outside*4.40),glassOpacity:.11+.035*(1-outside)};
}
