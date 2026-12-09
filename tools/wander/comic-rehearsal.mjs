// Presentation-only stage directions. No damage, collision impulse, AI
// decision, relationship entry, or navigation waypoint is recorded here.
import {fallMotion} from './fall-motion.mjs';
const cues=Object.freeze({
 comicTap:{name:'拍一下·倒地',tell:.56,impact:1.06,end:4.15},
 comicSweep:{name:'扇一下·偏头',tell:.49,impact:.91,end:2.73},
 comicPush:{name:'推一下·踉跄',tell:.54,impact:1.00,end:3.35},
});
export const comicChoices=Object.freeze(Object.entries(cues).map(([id,c])=>Object.freeze([id,c.name])));
export const comicCue=id=>typeof id==='string'&&Object.hasOwn(cues,id)?cues[id]:null;
const ease=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
const offset=(p,dx,dz,n)=>({x:p.x+dx*n,z:p.z+dz*n});
export function comicPlacement(a,b,kind,surface,tall=false){
 if(!comicCue(kind)||!a||!b||!surface)return null;
 const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
 if(!Number.isFinite(d)||d<.84||d>2.12||Math.abs(a.y-b.y)>.12)return null;
 const x=dx/d,z=dz/d,advance=d-(kind==='comicSweep'?(tall?.30:.39):kind==='comicPush'?(tall?.42:.46):tall?.38:.43),retreat=kind==='comicTap'?.70:kind==='comicPush'?.54:.12;
 const out=offset(b,x,z,retreat),near=offset(a,x,z,advance);
 const landing=kind==='comicTap'?offset(b,x,z,retreat+1.35):out;
 if(!surface.clearLine(a,near)||!surface.clearLine(b,landing))return null;
 for(const p of [near,out,landing]){
  const y=surface.heightAt(p.x,p.z);
  if(!Number.isFinite(y)||Math.abs(y-a.y)>.13)return null;
 }
 return {x,z,advance,retreat};
}
export function comicPhase(kind,t,at=null){
 const m=comicCue(kind);
 if(!m||!Number.isFinite(t)||t<0||t>=m.end)return null;
 const impactOpen=t>=m.impact-.15&&t<=m.impact+.19;
 const close=ease(t/.62)*ease((m.end-t)/.69);
 const reach=ease((t-m.tell)/(m.impact-m.tell))*ease((m.impact+.32-t)/.16);
 const since=Number.isFinite(at)?Math.max(0,t-at):0;
 const fall=kind==='comicTap',push=kind==='comicPush';
 const body=fall?fallMotion(t,at,m.end):null;
 const react=at===null?0:ease(since/.15)*ease((m.end-t)/(fall?1.25:.68));
 const slide=at===null?0:ease(fall?(since-.155)/.71:since/.47)*ease((m.end-t)/(fall?.98:.73));
 const pitch=fall?-.12:push?-.12:.12;
 return {close,impactOpen,reach,slide,body,tip:body?.tilt??0,
  lead:{weight:ease(t/.4)*ease((m.end-t)/.52),beat:ease((t-m.tell)/(m.impact-m.tell)),nod:0,tilt:0},
  reaction:{weight:react,beat:1,nod:pitch*react,tilt:(fall?.11:push?-.12:.36)*react}};
}
export function comicArms(T,{arms,arm,pos,front,right,phase,kind,reacting,solve,binding}){
 const chosen=kind==='comicPush'||reacting?[...arms]:[arm];
 let count=0,min=Infinity;
 for(const side of chosen){
  const A=pos(side.joints[0]),W=pos(side.joints[2]);
  const out=right.clone().multiplyScalar(side===arm?1:-1),to=A.clone();
  if(!reacting){
   if(kind==='comicTap'){
    to.addScaledVector(out,.19-.09*phase.beat).addScaledVector(front,.105+.122*phase.beat);
    to.y+=.19-.065*phase.beat;
   }else if(kind==='comicSweep'){
    to.addScaledVector(out,.21-.34*phase.beat).addScaledVector(front,.18+.11*phase.beat);to.y-=.03+.04*phase.beat;
   }else{
    to.addScaledVector(out,.046).addScaledVector(front,.15+.18*phase.beat);to.y-=.060;
   }
  }else if(kind==='comicTap'){
   to.addScaledVector(out,.135).addScaledVector(front,.184);to.y+=.096;
  }else if(kind==='comicSweep'){
   to.addScaledVector(out,.185).addScaledVector(front,.198);to.y-=.112;
  }else{
   to.addScaledVector(out,.040).addScaledVector(front,.175);to.y+=.097;
  }
  const hand=to.clone().add(new T.Vector3(0,.065,0)).addScaledVector(front,.022);
  let goal=null;
  if(binding?.target&&binding.reach>.001){
   goal=binding.target.clone();
   if(kind==='comicPush')goal.addScaledVector(out,.083);
   const length=W.distanceTo(pos(side.knuckle));
   const aim=goal.clone().sub(W).normalize();
   to.lerp(goal.clone().addScaledVector(aim,-length*.67),binding.reach);
   hand.lerp(goal.clone().addScaledVector(aim,.075),binding.reach);
  }
  const w=W.lerp(to,phase.weight);
  if(solve(T,side,w,out,front,phase.weight,hand)){
   count++;
   if(goal)min=Math.min(min,pos(side.joints[2]).lerp(pos(side.knuckle),.67).distanceTo(goal));
  }
 }
 return {hands:count,reacting,gap:Number.isFinite(min)?min:null};
}
