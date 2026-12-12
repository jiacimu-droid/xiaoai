import {ARCADE_KEY,readArcade} from './arcade.mjs';
import {HOME} from './home-room.mjs';
import {doorShelter} from './lighting.mjs';
import {createWalkSurface} from './world-core.mjs';
import {roomBoom} from './room-camera.mjs';

const point=(suffix,x,z,y=.1696)=>Object.freeze({id:'corner_shop_'+suffix,x,y,z});
export const SHOP=Object.freeze({west:55.4,east:60.6,south:17.24,north:21.85,floor:.1696,wall:.12,
 doorWest:57.14,doorEast:58.88,
 shelf:[55.62,56.12,18.15,20.82],cold:[59.78,60.30,18.83,20.86],counter:[56.90,59.05,20.73,21.30],
 points:Object.freeze({
  porch:point('porch',58.05,15.10),door:point('door',58.05,17.26),pass:point('pass',58.04,18.06),inside:point('inside',56.76,18.42),
  aisle:point('aisle',56.69,19.08),till:point('till',57.72,20.15),guest:point('guest',59.10,19.83),
  home:point('home',-39.92,11.55,HOME.floor),
 }),
 // Keep the takeaway between the station ticket and the two place settings.
 snack:{x:-40.41,y:HOME.displaySpots.left.y,z:12.27},
});
// The rendered canopy and its opaque shop sign extend out over the porch.
export const SHOP_CANOPY=Object.freeze({back:.09,front:1.61,width:.17,y:2.42,thickness:.15});
const {west:w,east:e,south:s,north:n,floor:f}=SHOP;
const c=SHOP_CANOPY, middle=(w+e)/2, rim=.13;
const outsideSight=roomBoom([
 [w,f,s,e,2.79,n],
 [w-c.width/2-rim,c.y-c.thickness/2-rim,s-c.front-rim,
  e+c.width/2+rim,c.y+c.thickness/2+rim,s+c.back+rim],
 [middle-1.4-rim,2.15-rim,s-1.56-rim,middle+1.4+rim,2.59+rim,s-1.52+rim],
],.14);
export function cornerShopSightClear(p,head,x,y,z){
 return outsideSight(p.x,head,p.z,x,y,z)===1;
}
export function cornerShopOutsideEye(p,head,x,y,z){
 if(cornerShopSightClear(p,head,x,y,z))return null;
 // Keep the requested horizontal azimuth and therefore the existing
 // screen-relative joystick axes. Lower before shortening the camera boom.
 const low=Math.min(y,1.91);
 const k=outsideSight(p.x,head,p.z,x,low,z);
 return {x:p.x+(x-p.x)*k,y:head+(low-head)*k,z:p.z+(z-p.z)*k};
}
// The aisle lens can use either end of the same shelf without moving
// the other person or putting the camera inside furniture.
const sampleAim=Object.freeze([56.22,1.075,19.07]);
const sampleEyes=Object.freeze([[57.43,1.43,19.22],[57.43,1.43,18.94]]);
export function cornerSampleShot(view,side){
 if(!shopScope(view).shelf)return null;
 const other=view.companion;
 for(const i of side===0||side===1?[side]:[0,1]){
  const eye=sampleEyes[i];
  if(other&&inShop(other)&&[18.72,19.42].some(z=>{
   const dx=56.22-eye[0],dz=z-eye[2],x=other.x-eye[0],q=other.z-eye[2];
   const t=Math.max(0,Math.min(1,(x*dx+q*dz)/(dx*dx+dz*dz)));
   return Math.hypot(x-t*dx,q-t*dz)<.36;
  }))continue;
  return {eye,aim:sampleAim,side:i};
 }
 return null;
}
export const SHOP_KEY='wander-corner-shop-v1';
export const ORDER_KEY='wander-corner-order-v1';
export const SHIFT_KEY='wander-corner-shift-v1';
const noShift=Object.freeze({version:1,stage:'off',stock:0});
export function readShift(raw){
 if(raw==null)return noShift;
 if(typeof raw!=='string'||raw.length>120)return null;
 try{
  const v=JSON.parse(raw);
  if(v?.version===1&&Number.isInteger(v.stock)&&
    (v.stage==='sorting'&&v.stock>=0&&v.stock<=3||v.stage==='done'&&v.stock===3))
   return {version:1,stage:v.stage,stock:v.stock};
 }catch{}
 return null;
}
export function changeShift(storage,{action,role,choice,view,chapter,ready,loaded}){
 if(chapter!==4||!ready||!view?.player||!view.companion||!loaded?.some(id=>id==='new_street_surface'||id==='new_street_facades'))return null;
 const prev=readShift(storage.getItem(SHIFT_KEY)),meal=parseShop(storage.getItem(SHOP_KEY));
 if(!prev||!meal||meal.stage==='selected'||prev.stage==='done')return null;
 const here=shopScope(view),both=here.shelf&&here.partner;
 let stage=prev.stage,stock=prev.stock;
 if(action==='start'&&stage==='off'&&here.till)stage='sorting';
 else if(action==='stock'&&stage==='sorting'&&both&&stock<3){
  const bit=role==='player'&&choice==='kelp'?1:role==='companion'&&choice==='salmon'?2:0;
  if(!bit||stock&bit)return null;
  stock|=bit;
 }else if(action==='finish'&&stage==='sorting'&&stock===3&&here.till&&here.partner)stage='done';
 else return null;
 const next={version:1,stage,stock};
 storage.setItem(SHIFT_KEY,JSON.stringify(next));
 return next;
}
// One local business-day order, with no timers and no expiration while working.
export const orderDay=(d=new Date())=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map((n,i)=>String(n).padStart(i?2:4,'0')).join('-');
const BUSINESS_DAY=/^20\d\d-[01]\d-[0-3]\d$/;
function dayNumber(day){
 if(typeof day!=='string'||!BUSINESS_DAY.test(day))return null;
 const date=Date.parse(day+'T00:00:00Z');
 return Number.isFinite(date)&&new Date(date).toISOString().slice(0,10)===day?date/86400000:null;
}
// World fiction authored for the existing streets, not companion dialogue
// or imported chat history. IDs stay stable even if today's wording changes.
const menus=Object.freeze([
 Object.freeze({id:'early-bus',kelp:1,salmon:3,note:'早班车上还没吃早饭的三个人，另有一份留给司机。',
  title:'给司机留的一份',sender:'早班车乘客',
  letter:'他每次都等最后跑来的那个人上车。今天我们也想等他吃完早饭再走。谢谢你把他的饭团另外装了一袋。'}),
 Object.freeze({id:'river-crew',kelp:3,salmon:1,note:'河岸清洁队收工来取，分两袋，别把口味混了。',
  title:'清早的河面',sender:'河岸清洁队',
  letter:'天刚亮的时候，河面安静得能照见路灯。我们分完饭团，发现长椅底下有一张被雨淋湿的纸。上面只剩下三个字：明天见。'}),
 Object.freeze({id:'book-count',kelp:2,salmon:1,note:'隔壁小书店今天盘点，留三份午饭在柜台。',
  title:'书里没有取走的字条',sender:'小书店店员',
  letter:'一本旧游记里夹着「下次一起去」的字条。今天盘点到一半，我和同事吃着饭团，决定把那本书留在窗边，不贴价签。'}),
 Object.freeze({id:'riverside-picnic',kelp:1,salmon:2,note:'来取货的客人说赶着去河畔，三份装好就走。',
  title:'第三份野餐',sender:'去河畔野餐的客人',
  letter:'朋友临时没赶上。我们把第三份放回袋子里，散步回来时绕到他家。原来野餐也不一定非要在河边吃。'}),
]);
const orderStoryById=new Map(menus.map(m=>[m.id,m]));
export function cornerOrderMenu(day){const n=dayNumber(day);return n===null?null:menus[n%menus.length];}
export function cornerOrderStories(r){return (r?.letters??[]).map(id=>orderStoryById.get(id)).filter(Boolean);}
const emptyOrder=Object.freeze({version:1,total:0,finished:null,last:null,work:null});
export function readCornerOrder(raw){
 if(raw===null||raw===undefined)return emptyOrder;
 if(typeof raw!=='string'||raw.length>320)return null;
 try{
  const r=JSON.parse(raw);
  if(r?.version!==1||!Number.isInteger(r.total)||r.total<0||r.total>1000000||
     (r.total===0?r.finished!==null||r.last!==null:dayNumber(r.finished)===null||dayNumber(r.last)===null||r.last>r.finished))return null;
  const letters=r.letters;
  if(Object.hasOwn(r,'letters')&&(!Array.isArray(letters)||letters.length>Math.min(r.total,menus.length)||
     letters.some(id=>!orderStoryById.has(id))||new Set(letters).size!==letters.length))return null;
  const history={version:1,total:r.total,finished:r.finished,last:r.last,...(letters?.length?{letters:[...letters]}:{})};
  if(r.work===null)return {...history,work:null};
  const {day,kelp,salmon}=r.work,menu=cornerOrderMenu(day);
  if(!menu||r.finished&&day<=r.finished||
     ![kelp,salmon].every(n=>Number.isInteger(n)&&n>=0)||
     kelp!==0&&kelp!==menu.kelp||salmon!==0&&salmon!==menu.salmon)return null;
  return {...history,work:{day,kelp,salmon}};
 }catch{return null;}
}
export function changeCornerOrder(storage,{action,day,quantity,view,chapter,ready,loaded}){
 if(dayNumber(day)===null||chapter!==4||!ready||!view?.player||!view.companion||
    !loaded?.some(id=>id==='new_street_surface'||id==='new_street_facades'))return null;
 if(readShift(storage.getItem(SHIFT_KEY))?.stage!=='done')return null;
 const shop=parseShop(storage.getItem(SHOP_KEY)),prev=readCornerOrder(storage.getItem(ORDER_KEY));
 if(!shop||!prev||shop.stage==='selected'||prev.total>=1000000)return null;
 const here=shopScope(view),work=prev.work;
 let next;
 if(action==='start'&&!work&&(!prev.finished||day>prev.finished)&&here.till)
  next={...prev,work:{day,kelp:0,salmon:0}};
 else if(work&&day>=work.day){
  const menu=cornerOrderMenu(work.day);
  if((action==='kelp'||action==='salmon')&&here.shelf&&here.partner&&!work[action]&&menu[action]===quantity)
   next={...prev,work:{...work,[action]:quantity}};
  if(action==='finish'&&here.till&&here.partner&&work.kelp&&work.salmon){
   // Commit the note in the same write as the order/voucher. The customer's
   // note belongs to the original order even if it was finished after midnight.
   const letters=prev.letters??[];
   next={...prev,total:prev.total+1,finished:day,last:work.day,work:null,
    letters:letters.includes(menu.id)?letters:[...letters,menu.id]};
  }
 }
 if(!next)return null;
 storage.setItem(ORDER_KEY,JSON.stringify(next));return next;
}
// Selected servings are transient. Only changeCornerOrder can write an order.
export function cornerPackingFlavor(order,view){
 if(!order?.work||!cornerOrderMenu(order.work.day))return null;
 const here=shopScope(view);
 return here.shelf&&here.partner?(!order.work.kelp?'kelp':!order.work.salmon?'salmon':null):null;
}
export function cornerPackingCount(mask){
 return Number.isInteger(mask)&&mask>=0&&mask<8?(mask&1)+((mask>>1)&1)+((mask>>2)&1):0;
}
export const CORNER_PACKING_VIEW=Object.freeze({
 kelp:{eye:[56.94,1.78,19.78],aim:[56.03,1.45,19.56]},
 salmon:{eye:[58.89,1.80,19.28],aim:[59.89,1.45,19.83]},
});
export const SHOP_ITEMS=Object.freeze({kelp:'昆布饭团',salmon:'三文鱼饭团'});
const good=k=>typeof k==='string'&&Object.hasOwn(SHOP_ITEMS,k);
const empty=Object.freeze({version:1,choice:null,stage:'empty'});
const at=(p,n)=>(p?.target===null&&!p.moving&&Math.hypot(p.x-n.x,p.z-n.z)<.47&&Math.abs(p.y-n.y)<.19);
export function inShop(p,margin=.05){
 const s=SHOP;
 return p&&p.x>s.west+margin&&p.x<s.east-margin&&p.z>s.south+margin&&p.z<s.north-margin&&Math.abs(p.y-s.floor)<.21;
}
export function cornerShopShelter(p,inside=inShop(p)){
 return !p?0:doorShelter(inside,p.z-SHOP.south,p.x,SHOP.doorWest,SHOP.doorEast,p.y,SHOP.floor);
}
const readyStages=['home','plated','eaten'];
const purchased=['bag',...readyStages];
const maxVisits=1000000;
const count=(x,max=maxVisits)=>Number.isInteger(x)&&x>=0&&x<=max;
function parseShop(raw){
 if(raw===null||raw===undefined)return empty;
 if(typeof raw!=='string'||raw.length>680)return null;
 try{
  const v=JSON.parse(raw);
  if(!v||![1,2].includes(v.version))return null;
  const listed=v.stage==='empty'?v.choice===null:good(v.choice)&&['selected',...purchased].includes(v.stage);
  if(!listed)return null;
  const plate=['plated','eaten'].includes(v.stage);
  if(plate&&(!count(v.bites,3)||v.stage!==(v.bites===3?'eaten':'plated')||
     typeof v.shared!=='boolean'||v.shared&&v.stage!=='eaten'))return null;
  if(Object.hasOwn(v,'cleared')&&(v.cleared!==true||v.stage!=='eaten'))return null;
  const garnish=v.garnish;
  if(Object.hasOwn(v,'garnish')){
   const kelp=v.choice==='kelp'&&(garnish==='mixed'&&v.stage==='home'||garnish==='wrapped'&&readyStages.includes(v.stage));
   const salmon=v.choice==='salmon'&&(garnish==='brushed'&&v.stage==='home'||garnish==='citrus'&&readyStages.includes(v.stage));
   if(!kelp&&!salmon)return null;
  }
  const row={version:v.version,choice:v.choice,stage:v.stage,...(plate?{bites:v.bites,shared:v.shared}:{}),...(garnish?{garnish}:{}),...(v.cleared===true?{cleared:true}:{})};
  if(v.version===1)return row;
  const {visits,brought,first,sharedMeals,firstShared,lastShared}=v;
  if(!count(visits)||!count(brought,visits)||visits-brought!==(v.stage==='bag'?1:0)||
     readyStages.includes(v.stage)&&brought===0||v.stage==='empty'&&visits!==0||
     (brought===0?first!==null:!good(first))||!count(sharedMeals,brought)||
     (sharedMeals===0?firstShared!==null||lastShared!==null:!good(firstShared)||!good(lastShared))||
     (row.shared&&lastShared!==row.choice)||v.stage==='plated'&&sharedMeals>=brought)return null;
  const cooked=v.cookedSharedMeals;
  const citrus=v.citrusSharedMeals;
  if(Object.hasOwn(v,'cookedSharedMeals')&&(!count(cooked,sharedMeals)||cooked===0))return null;
  if(Object.hasOwn(v,'citrusSharedMeals')&&(!count(citrus,sharedMeals-(cooked??0))||citrus===0))return null;
  return {...row,visits,brought,first,sharedMeals,firstShared,lastShared,...(cooked?{cookedSharedMeals:cooked}:{}),...(citrus?{citrusSharedMeals:citrus}:{})};
 }catch{return null;}
}
export const readShop=raw=>parseShop(raw)??empty;
export function shopHistory(r){
 if(r?.version===2){
  const {visits,brought,first,sharedMeals,firstShared,lastShared}=r;
  return {visits,brought,first,sharedMeals,firstShared,lastShared,...(r.cookedSharedMeals?{cookedSharedMeals:r.cookedSharedMeals}:{}),
   ...(r.citrusSharedMeals?{citrusSharedMeals:r.citrusSharedMeals}:{})};
 }
 const brought=readyStages.includes(r?.stage)?1:0,visits=purchased.includes(r?.stage)?1:0;
 return {visits,brought,first:brought?r.choice:null,sharedMeals:r?.shared?1:0,firstShared:r?.shared?r.choice:null,lastShared:r?.shared?r.choice:null};
}
export const shopMealId=r=>shopHistory(r).visits;
export function shopBalance(storage){
 const row=parseShop(storage.getItem(SHOP_KEY));
 if(!row)return null;
 // The first visit is on the house; further credits come from arcade
 // receipts and one optional stock shift. Both histories remain intact.
 const wage=readShift(storage.getItem(SHIFT_KEY))?.stage==='done'?1:0;
 const orders=readCornerOrder(storage.getItem(ORDER_KEY))?.total??0;
 return Math.max(0,1+wage+orders+readArcade(storage.getItem(ARCADE_KEY)).plays-shopHistory(row).visits);
}
export const canShopSelect=r=>['empty','selected','eaten'].includes(r.stage);
export function shopScope(view){
 const q=SHOP.points;
 return {inside:!!inShop(view.player),shelf:at(view.player,q.aisle)&&inShop(view.player),
  till:at(view.player,q.till)&&inShop(view.player),partner:at(view.companion,q.guest)&&inShop(view.companion),
  home:at(view.player,q.home)};
}
export function changeShop(storage,{action,choice,view,chapter,ready,loaded}){
 if(chapter!==4||!ready||!view)return null;
 const prev=parseShop(storage.getItem(SHOP_KEY)),scope=shopScope(view);
 if(!prev)return null;
 const h=shopHistory(prev),inStreet=loaded?.includes('new_street_surface')||loaded?.includes('new_street_facades');
 let next=null;
 if(action==='select'&&inStreet&&scope.shelf&&good(choice)&&canShopSelect(prev)&&shopBalance(storage)>0)
  next={version:2,stage:'selected',choice,...h};
 if(action==='buy'&&inStreet&&scope.till&&scope.partner&&prev.stage==='selected'&&h.visits<maxVisits&&shopBalance(storage)>0)
  next={version:2,choice:prev.choice,stage:'bag',...h,visits:h.visits+1};
 if(action==='keep'&&scope.home&&prev.stage==='bag')
  next={version:2,choice:prev.choice,stage:'home',...h,brought:h.brought+1,first:h.first??prev.choice};
 if(!next)return null;
 storage.setItem(SHOP_KEY,JSON.stringify(next));return next;
}
export function shopLayout(layout){
 if(!layout?.riverHome||layout.cornerShop||!layout.chunks?.some(c=>c.id==='new_street_facades'&&c.url==='models/new_street_facades.glb'))return layout;
 const s=SHOP,q=s.points,old=new Map(layout.nodes.map(n=>[n.id,n])),a=old.get('newstreet_18');
 if(!a||Math.hypot(a.x-56.56,a.y-.1696,a.z-13.44)>.01||Object.values(q).some(p=>old.has(p.id)))return layout;
 const x=55,z=14.75,width=25,depth=30,step=.25;
 const cm=Array.from({length:width*depth},(_,i)=>{
  const sx=x+(i%width)*step,sz=z+Math.floor(i/width)*step;
  return (sx>=s.west-.12&&sx<=s.east+.12&&sz>=s.south-.22&&sz<=s.north+.13||
   sx>=57.01&&sx<=59.11&&sz<=s.south+.20)?17:null;
 });
 const blockers=[
  [s.west,s.east,s.north-s.wall,s.north],[s.west,s.west+s.wall,s.south,s.north],[s.east-s.wall,s.east,s.south,s.north],
  [s.west,s.doorWest,s.south,s.south+s.wall],[s.doorEast,s.east,s.south,s.south+s.wall],s.shelf,s.cold,s.counter,
 ];
 const terrain={...layout.terrain,shopSurvey:{x,z,width,depth,step,cm},obstacles:[...(layout.terrain.obstacles??[]),...blockers]};
 const nodes=[...layout.nodes,...Object.values(q)],by=new Map(nodes.map(n=>[n.id,n])),g=createWalkSurface(terrain);
 // Approach from the west: the eastern diagonal crosses Ximen's survey clearance.
 const links=[[a.id,q.porch.id],[q.porch.id,q.door.id],[q.door.id,q.pass.id],[q.pass.id,q.inside.id],[q.inside.id,q.aisle.id],
  [q.pass.id,q.till.id],[q.pass.id,q.guest.id],[q.aisle.id,q.till.id],[q.till.id,q.guest.id],
  [HOME.points.lamp.id,q.home.id],[HOME.points.companion.id,q.home.id]];
 if(Object.values(q).some(p=>!g.allowed(p.x,p.z))||
   links.some(([a,b])=>!by.get(a)||!by.get(b)||!g.clearLine(by.get(a),by.get(b))||!g.clearLine(by.get(b),by.get(a))))return layout;
 return {...layout,terrain,cornerShop:true,nodes,edges:[...layout.edges,...links]};
}
