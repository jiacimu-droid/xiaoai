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
