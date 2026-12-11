// Finite eye-to-camera segment against the authored opaque geometry. Return
// a fraction of that segment, so the caller preserves the player's aim.
export function roomBoom(boxes, clear=.17){
 return (x,y,z,tx,ty,tz)=>{
  const o=[x,y,z],d=[tx-x,ty-y,tz-z];
  const length=Math.hypot(...d);
  if(!Number.isFinite(length)||length<1e-5)return 1;
  let first=1;
  for(const a of boxes){
   let lo=0,hi=first;
   for(let i=0;i<3;i++){
    if(Math.abs(d[i])<1e-9){
     if(o[i]<a[i]||o[i]>a[i+3]){hi=-1;break;}
    }else{
     const u=(a[i]-o[i])/d[i],v=(a[i+3]-o[i])/d[i];
     lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));
     if(lo>hi)break;
    }
   }
   if(lo<=hi&&hi>0)first=lo;
  }
  return first<1?Math.max(Math.min(.04/length,first*.5),first-clear/length):1;
 };
}

// The original west mouth begins outside appearance.metro.interior. On
// that approach the camera eye can already intersect the hall's real jambs.
export function westCameraApproach(p,hall,entrance){
 return hall?.id==='metro_hall'&&hall.url==='models/metro-hall.glb'&&entrance?.id==='metro_mouth'&&
   Math.hypot(entrance.x-122.625,entrance.y-.19,entrance.z-12.775)<.035&&
   (p?.x??0)>=121.8&&p.x<=128.1&&Math.abs(p.z-entrance.z)<=3.55&&p.y<.85&&p.y>=-.03;
}
