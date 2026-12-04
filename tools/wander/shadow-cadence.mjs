// Full-resolution sun shadows are cached when the scene stays still. While
// actors move, don't repeat the whole-city caster pass on every color frame.
export function createShadowCadence(interval=.083){
 let elapsed=0,wasChanging=false,framesSince=0;
 return function refreshShadow(seconds,{changing=false,urgent=false}={}){
  const dt=Number.isFinite(seconds)?Math.max(0,Math.min(.1,seconds)):0;
  const edge=changing!==wasChanging;
  wasChanging=changing;
  elapsed+=dt;framesSince++;
  const refresh=urgent||edge||(changing&&framesSince>=2&&elapsed+.00001>=interval);
  if(refresh){elapsed=0;framesSince=0;}
  return refresh;
 };
}
