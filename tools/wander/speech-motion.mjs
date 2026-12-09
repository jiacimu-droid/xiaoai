// Short-lived sampled loudness used only by the present speaker's 3-D body.
// No sound generation, text interpretation or synthetic syllable timer.
export function createSpeechMotion(now){
 let sample=0,at=-Infinity,weight=0;
 function reset(){sample=weight=0;at=-Infinity;return 0;}
 return {reset,
  receive(level){if(!Number.isFinite(level)||level<=0){sample=0;at=-Infinity;return;}
   sample=Math.min(1,level);at=now();},
  frame(dt,allowed){
   if(!allowed)return reset();
   const valid=now()-at<=230,desired=valid?Math.min(.84,Math.sqrt(sample)*1.08):0;
   const pace=desired>weight?28:19;
   const step=Number.isFinite(dt)?Math.min(.10,Math.max(0,dt)):0;
   weight+= (desired-weight)*(1-Math.exp(-pace*step));
   if(weight<.001)weight=0;return weight;
  }
 };
}
