// Visible capabilities only. The role can omit its choice. No text to mood
// inference, no invocation, no externally recorded emotional state.
import {reactionPhase} from './reaction-poses.mjs';
const durations={wave:2.36,smile:2.50,sad:2.75,nod:1.20,curious:2.05,surprise:1.65,coverLaugh:2.75,happy:2.6,shy:2.6,shrug:2.25,cheer:2.55};
export const companionVisualKinds=Object.freeze(Object.keys(durations));
const ease=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
export function companionPerformance(kind,elapsed){
 const length=Object.hasOwn(durations,kind)?durations[kind]:0;
 if(!Number.isFinite(elapsed)||elapsed<0||elapsed>=length)return null;
 const performed=reactionPhase(kind,elapsed);if(performed)return performed;
 const weight=ease(elapsed/(kind==='surprise'?.20:.45))*ease((length-elapsed)/.40);
 return {weight,laugh:Math.sin(elapsed*18)*weight,beat:Math.sin(Math.max(0,elapsed-.43)*Math.PI*3.2),
  nod:(kind==='sad'?.19:kind==='smile'?-.060:kind==='nod'?.25*Math.sin(Math.PI*ease((elapsed-.12)/.82)):kind==='curious'?-.09:kind==='surprise'?-.135:kind==='coverLaugh'||kind==='happy'?.06+Math.sin(elapsed*18)*.042:.074)*weight};
}
export function offeredCompanionVisual(offers,id){
 return typeof id==='string'&&companionVisualKinds.includes(id)&&offers.includes(id)?id:null;
}
