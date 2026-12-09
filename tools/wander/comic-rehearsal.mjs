// Stage blocking for a non-contact comic animation. A cue is not a world hit,
// interaction history, consent record, damage, or a decision from a character.
const cues=Object.freeze({
 comicTap:{name:'假拍·缩肩',tell:.43,impact:.80,end:2.10},
 comicSweep:{name:'横挥·侧闪',tell:.53,impact:.94,end:2.34},
 comicPush:{name:'隔空推·抬手挡',tell:.48,impact:.89,end:2.42},
});
export const comicChoices=Object.freeze(Object.entries(cues).map(([id,c])=>Object.freeze([id,c.name])));
export const comicCue=id=>typeof id==='string'&&Object.hasOwn(cues,id)?cues[id]:null;
const ease=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
export function comicPhase(kind,seconds){
 const m=comicCue(kind);
 if(!m||!Number.isFinite(seconds)||seconds<0||seconds>=m.end)return null;
 const enter=ease(seconds/m.tell),exit=ease((m.end-seconds)/.52);
 const action=enter*exit,beat=ease((seconds-m.tell)/(m.impact-m.tell));
 const lead=kind==='comicPush'?-.14:kind==='comicSweep'?-.06:.084;
 // Each mime partner waits for the same beat. Before it, only the lead moves.
 const react=ease((seconds-m.impact+.075)/.22)*ease((m.end-seconds)/.68);
 const after={comicTap:{nod:-.26,tilt:.04},comicSweep:{nod:.16,tilt:.32},comicPush:{nod:-.13,tilt:-.07}}[kind];
 return {lead:{weight:action,beat,nod:lead*action,tilt:(kind==='comicSweep'?-.085:.04)*action},
  reaction:{weight:react,beat,nod:after.nod*react,tilt:after.tilt*react}};
}

// Only the actors' local arm rigs are posed; neither standing/navigation point
// moves, and each wrist target stays within its own side of the stage gap.
export function comicArms(T,{arms,arm,pos,front,right,phase,kind,reacting,solve}){
 const chosen=kind==='comicPush'||reacting?[...arms]:[arm];
 let count=0;
 for(const side of chosen){
  const A=pos(side.joints[0]),W=pos(side.joints[2]);
  const out=right.clone().multiplyScalar(side===arm?1:-1),to=A.clone();
  if(!reacting){
   if(kind==='comicTap'){
    to.addScaledVector(out,.19-.09*phase.beat).addScaledVector(front,.105+.122*phase.beat);
    to.y+=.19-.065*phase.beat;
   }else if(kind==='comicSweep'){
    to.addScaledVector(out,.21-.34*phase.beat).addScaledVector(front,.18+.11*phase.beat);
    to.y-=.03+.04*phase.beat;
   }else{
    to.addScaledVector(out,.046).addScaledVector(front,.15+.18*phase.beat);
    to.y-=.060;
   }
  }else if(kind==='comicTap'){
   to.addScaledVector(out,.135).addScaledVector(front,.184);to.y+=.096;
  }else if(kind==='comicSweep'){
   to.addScaledVector(out,.185).addScaledVector(front,.198);to.y-=.112;
  }else{
   to.addScaledVector(out,.040).addScaledVector(front,.175);to.y+=.097;
  }
  const w=W.lerp(to,phase.weight),hand=to.clone().add(new T.Vector3(0,.065,0)).addScaledVector(front,.022);
  if(solve(T,side,w,out,front,phase.weight,hand))count++;
 }
 return {hands:count,reacting};
}
