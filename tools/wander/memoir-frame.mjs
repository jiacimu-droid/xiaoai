// A near-opaque memoir does not need sixty background WebGL draws.
// Keep the simulation clock and current quality; do not count intentional
// reader throttling as evidence of a weak device.
export function memoirFrameGate(){
 let reading=false,due=null;
 const period=1000/20;
 return {
  reset(){reading=false;due=null;},
  frame(now,open){
   const next=open===true&&Number.isFinite(now);
   const changed=next!==reading;
   if(changed){reading=next;due=null;}
   if(!reading)return {reading:false,changed,draw:true};
   const draw=due===null||now>=due-1;
   if(draw)due=due===null||now-due>period?now+period:due+period;
   return {reading:true,changed,draw};
  },
 };
}
