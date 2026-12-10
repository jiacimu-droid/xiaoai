// The open spot on the existing bookcase's top board, between
// the picture frame and the small plant. Coordinates are in world space.
export const SHELF_TICKET=Object.freeze({x:-37.233,y:1.5375,z:17.205,scale:.74});
export const atShelfTicket=p=>!!p&&p.target===null&&!p.moving&&
 Math.abs(p.y-.05)<.14&&p.x>=-37.42&&p.x<=-36.76&&p.z>=16.28&&p.z<=16.84;
export function shelfTicketLook(view,side){
 if(!atShelfTicket(view?.player))return null;
 const {x,y,z,scale}=SHELF_TICKET,aim=[x,y+.155*scale,z-.018*scale],other=view.companion;
 for(const sign of side===1||side===-1?[side]:[-1,1]){
  const eye=[x+sign*.24,y+.28,z-.79];
  if(other&&Math.abs(other.y-.05)<.22){
   const dx=aim[0]-eye[0],dz=aim[2]-eye[2],px=other.x-eye[0],pz=other.z-eye[2];
   const t=Math.max(0,Math.min(1,(px*dx+pz*dz)/(dx*dx+dz*dz)));
   if(Math.hypot(px-t*dx,pz-t*dz)<.43)continue;
  }
  return {eye,aim,side:sign};
 }
 return null;
}
