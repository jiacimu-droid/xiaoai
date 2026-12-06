import {HOME,inHome} from './home-room.mjs';
import {BEDROOM,HOME_LOUNGE,inBedroom,inHomeLounge} from './home-bedroom.mjs';
import {HOME_FRAME_POINT} from './home-wall-photo.mjs';

const rooms=Object.freeze([
 {id:'bedroom',title:'河畔小屋的卧室',inside:inBedroom},
 {id:'lounge',title:'河畔小屋的临水客厅',inside:inHomeLounge},
 {id:'study',title:'河畔小屋的书房',inside:inHome},
]);
const midpoint=(a,b)=>.5*(a+b);
const bedPoint=([a,b,c,d])=>[midpoint(a,b)-.25,BEDROOM.bedTop+.055,midpoint(c,d)];
const pairNear=(p,q)=>p&&q&&Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<5;

export function homeSceneFacts({view,ready={},photo=false,clearRay}={}){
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
  [HOME_FRAME_POINT,photo?'北墙的木相框里挂着一张合影':'北墙挂着木相框，里面是叶子画'],
  [[midpoint(desk[0],desk[1]),HOME.floor+.82,desk[2]+.06],'北墙相框下是橡木书桌'],
 ]:[
  [[midpoint(sofa[0],sofa[1]),HOME_LOUNGE.floor+.56,midpoint(sofa[2],sofa[3])],'西侧靠墙是双人沙发'],
 ];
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
