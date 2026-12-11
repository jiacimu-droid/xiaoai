import {HOME_LOUNGE,inHomeLounge} from './home-bedroom.mjs';

// Free northeast corner of the existing low table. Original cups and book
// stay in place and this arrangement adds no obstacle to the walking ring.
export const LOUNGE_DISPLAY=Object.freeze({x:-35.65,y:.58,z:15.86});
export const loungeItem=id=>id==='windowPlant'||id==='vase'||id==='teaTray'||id==='lantern';
export function atLoungeDisplay(p){
 const n=HOME_LOUNGE.points.aisle;
 return inHomeLounge(p)&&p.target===null&&!p.moving&&Math.hypot(p.x-n.x,p.z-n.z)<=.68;
}
export function loungeDisplayLook(view,side){
 if(!atLoungeDisplay(view?.player))return null;
 const {x,y,z}=LOUNGE_DISPLAY,aim=[x,y+.145,z-.041],other=view.companion;
 for(const sign of side===1||side===-1?[side]:[1,-1]){
  const eye=[x+.81,y+.44,z+sign*.40];
  if(!inHomeLounge({x:eye[0],y:HOME_LOUNGE.floor,z:eye[2]},.19)||eye[0]<=HOME_LOUNGE.table[1]+.18)continue;
  if(inHomeLounge(other,0)){
   const dx=aim[0]-eye[0],dz=aim[2]-eye[2],px=other.x-eye[0],pz=other.z-eye[2];
   const t=Math.max(0,Math.min(1,(px*dx+pz*dz)/(dx*dx+dz*dz)));
   if(Math.hypot(px-t*dx,pz-t*dz)<.43)continue;
  }
  return {eye,aim,side:sign};
 }
 return null;
}
