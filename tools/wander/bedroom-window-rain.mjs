import {WINDOW} from './bedroom-window.mjs';
import {BEDROOM as B} from './home-bedroom.mjs';

// Rain running down the exterior face of the existing east glass. It has
// no collider, drops no particles indoors and never changes save state.
const top=WINDOW.top-.012,bottom=WINDOW.bottom+.012;
const left=WINDOW.left+.018,right=WINDOW.right-.018;
const glassX=WINDOW.east-B.wall*.29+.008;
const range=top-bottom;
const count=40;
const frac=x=>x-Math.floor(x);
const seeds=Array.from({length:count},(_,i)=>({
 z:left+(right-left)*(i+.25+.50*frac(i*.618))/count,
 phase:frac((i+1)*.754877666), speed:.30+frac(i*.438)*.40,
 length:.055+frac(i*.371)*.15, width:.0024+frac(i*.817)*.0027,
 bend:(frac(i*.823)-.5)*.023,
}));

export function traceWindowRain(positions,t){
 let i=0;
 for(const d of seeds){
  const phase=frac(d.phase+t*d.speed);
  const front=top-phase*range,tail=Math.min(top,front+d.length);
  const mid=front+(tail-front)*.25;
  const z=d.z+d.bend*phase;
  const tip=.0007;
  positions[i++]=glassX;positions[i++]=front;positions[i++]=z-tip;
  positions[i++]=glassX;positions[i++]=front;positions[i++]=z+tip;
  positions[i++]=glassX;positions[i++]=mid;positions[i++]=z-d.width;
  positions[i++]=glassX;positions[i++]=mid;positions[i++]=z+d.width;
  const end=z+d.bend*.55;
  positions[i++]=glassX;positions[i++]=tail;positions[i++]=end;
  positions[i++]=glassX;positions[i++]=tail;positions[i++]=end+.0006;
 }
}

export function buildWindowRain(T){
 const geometry=new T.BufferGeometry();
 const data=new Float32Array(count*18),colors=[],indices=[];
 for(let i=0;i<count;i++){
  const n=i*6;
  // Pale cool rim, a brighter head, fading toward the narrow warm-gray tail.
  colors.push(.53,.66,.74,.27,.38,.47,.68,.81,.91,.36,.49,.56,.25,.34,.40,.15,.23,.28);
  indices.push(n,n+1,n+2,n+1,n+3,n+2,n+2,n+3,n+4,n+3,n+5,n+4);
 }
 const attr=new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('position',attr);
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geometry.setIndex(indices);
 const material=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide});
 const mesh=new T.Mesh(geometry,material);
 mesh.name='EastWindowRainTrails';mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=2;
 let time=0,elapsed=0;
 return {mesh,frame({wet=false,opening=0,inside=false,dt=0}={}){
  // No updates or draw while outside, curtained, dry or hidden by a paused runtime.
  if(!wet||!inside||opening<=.04){mesh.visible=false;return;}
  elapsed+=Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0));
  material.opacity=.84;
  // At most 24 CPU buffer uploads/s, independent of the game frame limiter.
  if(!mesh.visible||elapsed>=1/24){
   time+=elapsed;elapsed=0;
   traceWindowRain(data,time);attr.needsUpdate=true;
  }
  mesh.visible=true;
 },dispose(){mesh.removeFromParent();geometry.dispose();material.dispose();}};
}
