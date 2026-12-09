// Visible capabilities only. The role can omit its choice. No text to mood
// inference, no invocation, no externally recorded emotional state.
const durations={wave:2.36,smile:2.50,sad:2.75};
export const companionVisualKinds=Object.freeze(Object.keys(durations));
const ease=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
export function companionPerformance(kind,elapsed){
 const length=kind==='nod'?1.20:(Object.hasOwn(durations,kind)?durations[kind]:0);
 if(!Number.isFinite(elapsed)||elapsed<0||elapsed>=length)return null;
 const weight=ease(elapsed/.45)*ease((length-elapsed)/.40);
 return {weight,beat:Math.sin(Math.max(0,elapsed-.43)*Math.PI*3.2),
  nod:(kind==='sad'?.19:kind==='smile'?-.060:kind==='nod'?.115:.074)*weight};
}
export function offeredCompanionVisual(offers,id){
 return typeof id==='string'&&companionVisualKinds.includes(id)&&offers.includes(id)?id:null;
}
