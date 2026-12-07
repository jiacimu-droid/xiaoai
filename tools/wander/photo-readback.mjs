// Center the already-rendered landscape frame without stretching.
export function photoCrop(width,height){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<2||height<2)return null;
 const aspect=16/9;
 const w=Math.floor(Math.min(width,height*aspect)),h=Math.floor(Math.min(height,width/aspect));
 if(w<2||h<2)return null;
 return {x:Math.floor((width-w)/2),y:Math.floor((height-h)/2),w,h};
}

// When an incoming canvas is narrower than 16:9, the crop takes less of
// its height. Widen the exposure lens so the saved frame keeps headroom.
export function photoLens(aspect){
 const base=36, landscape=16/9;
 if(!Number.isFinite(aspect)||aspect<=0||aspect>=landscape)return base;
 return Math.atan(Math.tan(base*Math.PI/360)*landscape/aspect)*360/Math.PI;
}

// A deferred compatibility capture may re-render only the original pose.
export function samePhotoPositions(previous,current){
 return !!previous&&!!current&&['player','companion'].every(role=>{
  const a=previous[role],b=current[role];
  return !!a&&!!b&&!a.moving&&!b.moving&&a.target===null&&b.target===null&&
   a.node===b.node&&a.x===b.x&&a.y===b.y&&a.z===b.z;
 });
}
