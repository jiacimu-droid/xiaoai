import {HOME,inHome} from './home-room.mjs';
import {BEDROOM,HOME_LOUNGE,inBedroom,inHomeLounge} from './home-bedroom.mjs';
import {HOME_FRAME_POINT,LOUNGE_FRAME_POINT} from './home-wall-photo.mjs';

const rooms=Object.freeze([
 {id:'bedroom',title:'河畔小屋的卧室',inside:inBedroom},
 {id:'lounge',title:'河畔小屋的临水客厅',inside:inHomeLounge},
 {id:'study',title:'河畔小屋的书房',inside:inHome},
]);
const midpoint=(a,b)=>.5*(a+b);
const bedPoint=([a,b,c,d])=>[midpoint(a,b)-.25,BEDROOM.bedTop+.055,midpoint(c,d)];
const pairNear=(p,q)=>p&&q&&Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<5;

// The model can hear across an open doorway, not through the cottage shell.
// Use the authored wall slabs, not the camera cutaway, the path to the
// room, or furniture/actor collision padding. Switching the lens cannot
// turn a wall or closed window into an opening.
export function createCottageSpeechBarrier({riverHome,bedroom,riverHomeLounge}={}){
 if(!riverHome)return ()=>false;
 const h=HOME,b=BEDROOM,l=HOME_LOUNGE;
 const walls=[
  [h.west,h.west+h.wall,h.south,h.doorSouth],
  [h.west,h.west+h.wall,h.doorNorth,h.north],
  [h.west,h.east,h.south,h.south+h.wall],
  [h.west,h.east,h.north-h.wall,h.north],
 ];
 if(!bedroom)walls.push([h.east-h.wall,h.east,h.south,h.north]);
 else{
  walls.push([h.east-h.wall,h.east,b.south,b.doorSouth],
   [h.east-h.wall,h.east,b.doorNorth,b.north],
   [b.west,b.east,b.south,b.south+b.wall],
   [b.east-b.wall,b.east,b.south,b.north]);
  if(!riverHomeLounge)walls.push([b.west,b.east,b.north-b.wall,b.north]);
  else{
   const [left,right]=l.opening;
   walls.push([b.west,left,b.north-b.wall,b.north],[right,b.east,b.north-b.wall,b.north],
    [l.west,l.west+l.wall,l.south,l.north],[l.east-l.wall,l.east,l.south,l.north],
    [l.west,l.east,l.north-l.wall,l.north]);
  }
 }
 function hitsSlab(a,b,dx,dz){
  let enter=0,exit=1;
  for(const [from,delta,lo,hi] of [[a.x,dx,b[0],b[1]],[a.z,dz,b[2],b[3]]]){
   if(Math.abs(delta)<1e-9){if(from<lo||from>hi)return false;continue;}
   const t=(lo-from)/delta,u=(hi-from)/delta;
   enter=Math.max(enter,Math.min(t,u));exit=Math.min(exit,Math.max(t,u));
   if(exit-enter<=1e-8)return false;
  }
  return exit-enter>1e-8;
 }
 return ({player,companion}={})=>{
  if(!player||!companion||Math.abs(player.y-h.floor)>.65||Math.abs(companion.y-h.floor)>.65)return false;
  const dx=companion.x-player.x,dz=companion.z-player.z;
  if(!Number.isFinite(dx)||!Number.isFinite(dz)||Math.hypot(dx,dz)>=5)return false;
  const near=Math.max(player.x,companion.x)>=h.west&&Math.min(player.x,companion.x)<=l.east&&
   Math.max(player.z,companion.z)>=h.south&&Math.min(player.z,companion.z)<=(riverHomeLounge?l.north:h.north);
  return near&&walls.some(wall=>hitsSlab(player,wall,dx,dz));
 };
}

export function homeSceneFacts({view,ready={},photo=false,deskLamp,window,stationTicket,shelfTicket,loungeLamp,loungeBook,loungePhoto=false,vinyl,clearRay}={}){
 const owner=view?.player,observer=view?.companion;
 if(!observer||typeof clearRay!=='function')return '';
 const room=rooms.find(r=>ready[r.id]&&r.inside(observer));
 if(!room)return '';
 // Inspect the current in-world room, not the player's camera or a stored
 // description. The eye is an estimate from the companion root height.
 const eye=[observer.x,observer.y+1.34,observer.z];
 const close=point=>Math.hypot(eye[0]-point[0],eye[1]-point[1],eye[2]-point[2])<4.7&&clearRay(eye,point);
 const desk=HOME.desk,sofa=HOME_LOUNGE.sofa;
 const items=room.id==='bedroom'?[
  [bedPoint(BEDROOM.footSouth),'南侧是玩家的靛蓝被子木床'],
  [bedPoint(BEDROOM.footNorth),'北侧是你的灰绿被子木床'],
 ]:room.id==='study'?[
  [HOME_FRAME_POINT,photo?'北墙的木相框里挂着一张照片':'北墙挂着木相框，里面是叶子画'],
  [[midpoint(desk[0],desk[1]),HOME.floor+.82,desk[2]+.06],'北墙相框下是橡木书桌'],
 ]:[
  [[midpoint(sofa[0],sofa[1]),HOME_LOUNGE.floor+.56,midpoint(sofa[2],sofa[3])],'西侧靠墙是双人沙发'],
 ];
 // These are visual states of mounted props, not the player's guesses or
 // settings. Keep one room's objects out of another room's observations.
 if(room.id==='study'&&deskLamp?.point&&typeof deskLamp.lit==='boolean'){
  items.push([deskLamp.point,deskLamp.lit?'书桌上的台灯亮着':'书桌上的台灯没开']);
 }
 // Mounted prop only. Never attach the photo, its subject, or off-screen
 // audio to the dialogue; the local view contributes short scene facts.
 if(room.id==='lounge'&&loungePhoto===true)items.push([LOUNGE_FRAME_POINT,'客厅书架的相框里摆着一张照片']);
 if(vinyl?.room===room.id&&Array.isArray(vinyl.point)&&vinyl.point.length===3&&vinyl.point.every(Number.isFinite)){
  const surface=room.id==='lounge'?'客厅茶几上':room.id==='study'?'书桌上':null;
  if(surface)items.push([vinyl.point,surface+(vinyl.spinning===true?'的唱机转盘正在转动':'摆着一台唱机，转盘停着')]);
 }
 if(room.id==='lounge'&&loungeBook)items.push([loungeBook,'茶几上有一本小书']);
 if(room.id==='lounge'&&loungeLamp?.point){
  const state=loungeLamp.mode==='off'?'客厅吊灯关着':
   loungeLamp.mode==='reading'?'客厅吊灯开着明亮的阅读档':loungeLamp.mode==='ambient'?'客厅吊灯开着柔和的暖光':'';
  if(state)items.push([loungeLamp.point,state]);
 }
 if(room.id==='lounge'&&shelfTicket)items.push([shelfTicket,'客厅书架上摆着西口站的双人车票']);
 if(room.id==='study'&&stationTicket){
  items.push([stationTicket,'书桌右侧摆着西口站的双人车票']);
 }
 if(room.id==='bedroom'&&window?.point){
  const label=window.curtain==='closed'?'东侧窗帘拉着':
   window.curtain==='open'?'东侧窗帘拉开了':window.curtain==='partial'?'东侧窗帘半开着':'';
  if(label)items.push([window.point,label]);
 }
 const facts=items.filter(([point])=>close(point)).map(([,label])=>label);
 const withPlayer=pairNear(observer,owner)&&room.inside(owner)?
  '玩家也在这间房。':pairNear(observer,owner)?'玩家在附近，但不在这间房。':'';
 return '你在'+room.title+'。'+withPlayer+
  (facts.length?'当前在同室、无遮挡的物件：'+facts.join('；')+'。':'');
}

// Use the built furniture and walls, not collision capsules (a desk may
// block walking but still let someone see the picture above it).
export function createHomeSight(THREE,rooms){
 let ray=null,eye=null,target=null;
 return (from,to)=>{
  if(!ray){
   for(const room of rooms)room.updateWorldMatrix(true,true);
   ray=new THREE.Raycaster();eye=new THREE.Vector3();target=new THREE.Vector3();
  }
  eye.fromArray(from);target.fromArray(to).sub(eye);
  ray.far=Math.max(0,target.length()-.04);
  ray.set(eye,target.normalize());
  return !ray.intersectObjects(rooms,true).some(({object:mesh})=>{
   if(mesh.isMesh!==true||mesh.material?.visible===false)return false;
   for(let obj=mesh;obj;obj=obj.parent)if(!obj.visible)return false;
   return true;
  });
 };
}
