export function orbitGestures(stage,{rotate,zoom}){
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
  last.x=event.clientX;last.y=event.clientY;
  if(pointers.size===2){
   const d=distance();
   if(pinch>10&&d>10)zoom?.(d/pinch);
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
 stage.addEventListener('pointerleave',event=>{if(!dragging)stop(event);});
 stage.addEventListener('click',event=>{
  if(event.detail&&performance.now()<ignoreUntil){event.stopImmediatePropagation();event.preventDefault();}
 },true);
}
