import {createWalkSurface} from './world-core.mjs';
// The street pack already contains these two distinct walkable points.
export const PHOTO=Object.freeze({player:'newstreet_20',partner:'newstreet_20_side',chunks:Object.freeze(['new_street_surface','new_street_facades','new_street_vista'])});
export const PHOTO_KEY='wander-street-photo-v1';
const MAX_JPEG=300_000;
const jpeg=/^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/;
export function photoPlan(layout){
 const point=id=>layout.nodes.find(n=>n.id===id);
 const player=point(PHOTO.player),partner=point(PHOTO.partner);
 if(!player||!partner||!PHOTO.chunks.every(id=>layout.chunks.some(c=>c.id===id)))return null;
 const gap=Math.hypot(player.x-partner.x,player.z-partner.z);
 if(!Number.isFinite(gap)||gap<1.6||gap>2.7)return null;
 return Object.freeze({player,partner});
}
export function photoState(plan,snapshot,chapter,loaded=[]){
 if(chapter!==4||!plan)return null;
 const at=(body,point)=>body&&!body.moving&&body.target===null&&Math.hypot(body.x-point.x,body.z-point.z)<.43;
 const player=!!at(snapshot.player,plan.player),partner=!!at(snapshot.companion,plan.partner);
 const ready=PHOTO.chunks.every(id=>loaded.includes(id));
 return {player,partner,ready,canShoot:player&&partner&&ready};
}
export function photoLayout(layout,plan=photoPlan(layout)){
 if(!plan)return layout;
 const byId=new Map(layout.nodes.map(n=>[n.id,n]));
 const {allowed,clearLine}=createWalkSurface(layout.terrain);
 const otherApproaches=['newstreet_19','newstreet_21'];
 const extra=otherApproaches.filter(id=>{
  const a=byId.get(id),b=plan.partner;
  if(!a||Math.abs(a.y-b.y)>.30||!allowed(a.x,a.z)||!clearLine(a,b)||
     layout.edges.some(e=>e.includes(id)&&e.includes(b.id)))return false;
  // Do not send one person through the other person's occupied photo mark.
  const vx=b.x-a.x,vz=b.z-a.z,d=vx*vx+vz*vz;
  const u=Math.max(0,Math.min(1,((plan.player.x-a.x)*vx+(plan.player.z-a.z)*vz)/d));
  return d>1&&d<24&&Math.hypot(plan.player.x-a.x-u*vx,plan.player.z-a.z-u*vz)>1.25;
 }).map(id=>[id,plan.partner.id]);
 return extra.length?{...layout,edges:[...layout.edges,...extra]}:layout;
}
export function photoFrame(p,q){
 if(!p||!q||![p.x,p.y,p.z,q.x,q.y,q.z].every(Number.isFinite))return null;
 const x=(p.x+q.x)/2,z=(p.z+q.z)/2,y=(p.y+q.y)/2;
 // Look towards the long street, perpendicular to the two standing marks.
 const dx=p.z-q.z,dz=q.x-p.x,length=Math.hypot(dx,dz);
 if(!Number.isFinite(length)||length<.8)return null;
 const direction=dx>=0?1:-1, forward=3.55, lateral=1.75;
 return {eye:{x:x+direction*(forward*dx-lateral*dz)/length,y:y+1.38,z:z+direction*(forward*dz+lateral*dx)/length},aim:{x,y:y+.87,z}};
}
export function photoRecord(url){
 if(typeof url!=='string'||url.length>MAX_JPEG)return null;
 const m=jpeg.exec(url);
 return m&&m[1].startsWith('/9j/')?{version:1,jpeg:m[1]}:null;
}
export function parsePhoto(raw){
 if(typeof raw!=='string'||raw.length>MAX_JPEG+100)return null;
 try{
  const value=JSON.parse(raw);
  if(value?.version!==1||typeof value.jpeg!=='string')return null;
  return photoRecord('data:image/jpeg;base64,'+value.jpeg);
 }catch{return null;}
}
