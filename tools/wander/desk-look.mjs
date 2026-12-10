import {shelfTicketLook} from './shelf-ticket.mjs';
import {loungeDisplayLook} from './lounge-display.mjs';
import {HOME,inHome} from './home-room.mjs';
import {HOME_VINYL_DESK,HOME_VINYL_LOUNGE,atHomeVinyl} from './home-vinyl.mjs';
import {HOME_LOUNGE,inHomeLounge} from './home-bedroom.mjs';

export function atDisplayDesk(p){
 const n=HOME.points.lamp;
 return inHome(p)&&!p.moving&&!p.target&&Math.hypot(p.x-n.x,p.z-n.z)<=.85;
}

// Two checked lines of sight: if the other person is in front of the
// object, try the other angle. Never reposition, hide or stop the partner.
export function deskLook(view,slot,side){
 if(slot==='lounge')return loungeDisplayLook(view,side);
 if(slot==='shelf-ticket')return shelfTicketLook(view,side);
 if(slot==='lounge-vinyl'){
  if(!atHomeVinyl(view,'lounge'))return null;
  const {x,y,z}=HOME_VINYL_LOUNGE,aim=[x,y+.046,z],other=view.companion;
  for(const sign of side===1||side===-1?[side]:[-1,1]){
   const eye=[x+sign*.24,y+.43,z-.66];
   if(!inHomeLounge({x:eye[0],y:HOME_LOUNGE.floor,z:eye[2]},.2))continue;
   if(inHomeLounge(other,0)){
    const dx=x-eye[0],dz=z-eye[2],px=other.x-eye[0],pz=other.z-eye[2];
    const t=Math.max(0,Math.min(1,(px*dx+pz*dz)/(dx*dx+dz*dz)));
    if(Math.hypot(px-t*dx,pz-t*dz)<.43)continue;
   }
   return {eye,aim,side:sign};
  }
  return null;
 }
 const object=slot==='ticket'?HOME.ticket:slot==='vinyl'?HOME_VINYL_DESK:Object.hasOwn(HOME.displaySpots,slot)?HOME.displaySpots[slot]:null;
 if(!atDisplayDesk(view?.player)||!object)return null;
 const {x,y,z}=object,other=view.companion;
 const aim=[x,y+(slot==='ticket' ? .155 : slot==='vinyl'?.040:.115),z], nearOther=inHome(other,0);
 for(const sign of side===1||side===-1?[side]:slot==='left'?[1,-1]:[-1,1]){
  const eye=[x+sign*.23,y+(slot==='vinyl'?.392:.247),z-.69];
  if(!inHome({x:eye[0],y:HOME.floor,z:eye[2]},.22)||eye[2]>=HOME.desk[2]-.15)continue;
  if(nearOther){
   const dx=x-eye[0],dz=z-eye[2],px=other.x-eye[0],pz=other.z-eye[2];
   const t=Math.max(0,Math.min(1,(px*dx+pz*dz)/(dx*dx+dz*dz)));
   if(Math.hypot(px-t*dx,pz-t*dz)<.43)continue;
  }
  return {eye,aim,side:sign};
 }
 return null;
}
