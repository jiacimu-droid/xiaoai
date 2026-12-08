import {teaRoomState} from './tea-room.mjs';
import {createWalkSurface} from './world-core.mjs';

export const STOP_ROLES=Object.freeze(['player','companion']);
export const STOP_KEY='wander-vending-stamp-v1';
const ID='vending_stop';
export const DRINKS=Object.freeze({
 oolong:Object.freeze({title:'冰乌龙',line:'清清的茶香，走累了喝刚好。'}),
 peach:Object.freeze({title:'蜜桃汽水',line:'拉环一响，冒出一点桃子香。'}),
 yuzu:Object.freeze({title:'柚子苏打',line:'柚子皮微苦，气泡很轻。'}),
});
const contains=(chunk,p)=>p.x>=chunk.minX&&p.x<=chunk.maxX&&p.z>=chunk.minZ&&p.z<=chunk.maxZ;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

export function stopPlan(manifest){
 const lay=manifest?.layout,stops=manifest?.appearance?.stops;
 if(!Array.isArray(stops)||!lay)return null;
 const data=stops.find(s=>s?.id===ID);
 const chunk=lay.chunks?.find(c=>c.id===ID&&c.url==='models/vending-street.glb');
 if(!data||!chunk||![data.x,data.z].every(Number.isFinite)||!contains(chunk,data))return null;
 const player=lay.nodes?.find(n=>n.id===data.playerNode),partner=lay.nodes?.find(n=>n.id===data.partnerNode);
 if(!player||!partner||gap(player,partner)<1.35||gap(player,partner)>4.5||
     gap(player,data)>2.6||gap(partner,data)>4.8)return null;
 const {allowed}=createWalkSurface(lay.terrain);
 // The model must be on the map, but cannot occupy either participant's mark.
 if(allowed(data.x,data.z)||!allowed(player.x,player.z)||!allowed(partner.x,partner.z))return null;
 return {id:ID,player,partner,x:data.x,z:data.z};
}
export function stopState(plan,snapshot,{chapter,photo,record,loaded=[]}){
 if(!plan||chapter!==4||!snapshot?.player||!snapshot.companion)return null;
 const at=(body,point)=>!body.moving&&body.target===null&&gap(body,point)<.53;
 const player=at(snapshot.player,plan.player),partner=at(snapshot.companion,plan.partner);
 const nearby=gap(snapshot.player,plan.player)<3.2;
 const ready=loaded.includes(ID);
 const waiting=record?.version===2&&record.picked!==3;
 return {player,partner,nearby,ready,waiting,canPick:!!(waiting&&player&&ready),hasStamp:photo&&!record,spent:!!record,
         canTrade:player&&partner&&ready&&photo&&!record};
}

const goodDrink=id=>typeof id==='string'&&Object.hasOwn(DRINKS,id);
export function parseStopRecord(raw){
 if(typeof raw!=='string'||raw.length>512)return null;
 try{
  const r=JSON.parse(raw);
  if(r?.location!==ID||!goodDrink(r.myDrink)||!goodDrink(r.friendDrink))return null;
  const {version,location,myDrink,friendDrink}=r;
  if(version===1)return {version,location,myDrink,friendDrink};
  if(version===2&&Number.isInteger(r.picked)&&r.picked>=0&&r.picked<=3){
   const receipt={version,location,myDrink,friendDrink,picked:r.picked};
   if(r.picked===3){
    if(r.playerDrank===true)receipt.playerDrank=true;
    if(r.table===true)receipt.table=true; // compatibility with old saved trays
    else if(r.display==='cabinet')receipt.display='cabinet';
   }
   return receipt;
  }
  return null;
 }catch{return null;}
}
export function redeemStamp({storage,plan,snapshot,chapter,photo,loaded,myDrink,friendDrink,pickup=false}){
 const existing=parseStopRecord(storage.getItem(STOP_KEY));
 if(existing)return {status:'recorded',record:existing};
 if(!goodDrink(myDrink)||!goodDrink(friendDrink))return {status:'choose'};
 const state=stopState(plan,snapshot,{chapter,photo,record:existing,loaded});
 if(!state?.canTrade)return {status:'blocked'};
 const payload={location:plan.id,myDrink,friendDrink};
 const record=pickup?{version:2,...payload,picked:0}:{version:1,...payload};
 // No independent currency counter to get out of sync after a storage error.
 // A durable receipt both grants the drinks and marks this stamp spent.
 storage.setItem(STOP_KEY,JSON.stringify(record));
 return {status:'redeemed',record};
}

// The same receipt tracks the used stamp, staged items and who each one is
// reserved for. A retry can never issue a new receipt or duplicate a drink.
export function collectDrink({storage,plan,snapshot,chapter,loaded,pickupReady,role}){
 const record=parseStopRecord(storage.getItem(STOP_KEY));
 const i=STOP_ROLES.indexOf(role);
 if(i<0||record?.version!==2)return {status:'blocked',record};
 const bit=1<<i;
 if(record.picked&bit)return {status:'recorded',record};
 if(!pickupReady||!stopState(plan,snapshot,{chapter,record,loaded})?.canPick)
  return {status:'blocked',record};
 const next={...record,picked:record.picked|bit};
 storage.setItem(STOP_KEY,JSON.stringify(next));
 return {status:'picked',record:next};
}

export function drinkDisplay(receipt){
 if(receipt?.version!==2||receipt.picked!==3)return null;
 return receipt.table===true?'table':receipt.display==='cabinet'?'cabinet':null;
}

export function setDrinksDisplay({storage,plan,view,chapter,loaded,ready,slot}){
 const receipt=parseStopRecord(storage.getItem(STOP_KEY));
 if(!Array.isArray(ready)||!ready.includes('table')||receipt?.version!==2||receipt.picked!==3||
    ![null,'table','cabinet'].includes(slot)||(slot!==null&&!ready.includes(slot)))
   return {status:'blocked',record:receipt};
 const state=teaRoomState(plan,view,{chapter,loaded});
 if(!state?.player||!state.indoors||!state.ready)return {status:'blocked',record:receipt};
 const previous=drinkDisplay(receipt);
 if(previous===slot)return {status:'unchanged',record:receipt};
 // Reuse the paid inventory receipt. There is no second tray in the world,
 // no refill and no local change until the single write has succeeded.
 const next={...receipt};
 delete next.table;delete next.display;
 if(slot==='table')next.table=true;
 else if(slot==='cabinet')next.display='cabinet';
 storage.setItem(STOP_KEY,JSON.stringify(next));
 return {status:slot?(previous?'moved':'placed'):'packed',record:next};
}

export function setDrinksOnTable({tableReady,place,...context}){
 if(typeof place!=='boolean')return {status:'blocked',record:parseStopRecord(context.storage.getItem(STOP_KEY))};
 return setDrinksDisplay({...context,ready:tableReady?['table']:[],slot:place?'table':null});
}

// This receipt remains the only entitlement. A replayed animation or a can
// from a different slot cannot spend it. Commit only a rendered completion.
export function finishVendingSip(storage,{play,event,view,seated,loaded}){
 const r=parseStopRecord(storage.getItem(STOP_KEY));
 if(!r||r.playerDrank||drinkDisplay(r)!=='table'||seated!==true||loaded!==true||
  !view?.player||view.player.moving||view.player.target!==null||
  play?.kind!=='vending'||!Number.isSafeInteger(play.id)||play.id<1||event?.id!==play.id||event?.kind!=='vending'||
  event.completed!==true||event.shared!==false||
  play.myDrink!==r.myDrink||play.friendDrink!==r.friendDrink)return null;
 const next={...r,playerDrank:true};storage.setItem(STOP_KEY,JSON.stringify(next));return next;
}
