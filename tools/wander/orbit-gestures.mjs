export function orbitGestures(stage,{rotate,zoom,pinchMove}){
 const pointers=new Map();
 let dragging=false,pinch=0,ignoreUntil=0;
 const distance=()=>{const [a,b]=pointers.values();return b?Math.hypot(a.x-b.x,a.y-b.y):0;};
 stage.addEventListener('pointerdown',event=>{
  if(event.button!==0||pointers.size===2)return;
  if(!pointers.size){dragging=false;ignoreUntil=0;}
  pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
  if(pointers.size===2){
   dragging=true;pinch=distance();
   for(const id of pointers.keys())stage.setPointerCapture(id);
  }
 });
 stage.addEventListener('pointermove',event=>{
  const last=pointers.get(event.pointerId);
  if(!last)return;
  const dx=event.clientX-last.x,dy=event.clientY-last.y;
  if(!dragging&&Math.hypot(dx,dy)<6)return;
  if(!dragging){dragging=true;stage.setPointerCapture(event.pointerId);}
  if(!dx&&!dy)return;
  last.x=event.clientX;last.y=event.clientY;
  if(pointers.size===2){
   const d=distance();
   if(pinch>10&&d>10){
    if(pinchMove){
     const [a,b]=pointers.values();
     const x=(a.x+b.x)/2,y=(a.y+b.y)/2;
     pinchMove(d/pinch,x,y,dx/2,dy/2);
    }else zoom?.(d/pinch);
   }
   pinch=d;
  }else rotate(dx,dy);
 });
 const stop=event=>{
  if(!pointers.delete(event.pointerId))return;
  if(dragging)ignoreUntil=performance.now()+240;
  if(!pointers.size)dragging=false;
  pinch=0;
 };
 stage.addEventListener('pointerup',stop);
 stage.addEventListener('pointercancel',stop);
 stage.addEventListener('lostpointercapture',event=>{if(event.target===stage)stop(event);});
 stage.addEventListener('pointerleave',event=>{if(!dragging)stop(event);});
 stage.addEventListener('click',event=>{
  if(event.detail&&performance.now()<ignoreUntil){event.stopImmediatePropagation();event.preventDefault();}
 },true);
}
