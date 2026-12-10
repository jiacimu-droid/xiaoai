// The playable promenade ends at x=-39; the river begins there, outside the
// rail. Distance affects sound only, not player physics or NPC decisions.
export function riverbankMix({player,quiet=false}={}){
 const p=player;
 if(!p||![p.x,p.y,p.z].every(Number.isFinite)||Math.abs(p.y-.05)>.24||
    p.x<-51||p.x>-39||p.z<23.2||p.z>42.5)return null;
 // A few stable distance bands keep a stationary renderer from rewriting
 // Web Audio parameters every frame. The shared player smooths band changes.
 const steps=Math.max(0,Math.min(7,Math.floor((-39-p.x)*.65)));
 const end=Math.min(1,(p.z-23.2)/4,(42.5-p.z)/2);
 if(end<=0)return null;
 const swell=Math.max(.18,Math.ceil(end*5)/5);
 return {gain:(.115-steps*.009)*swell*(quiet?.24:1),frequency:1700-steps*135};
}

// Original local audio: moving water swells, low stream texture, and small
// high-frequency eddies. The overlap closes the loop without a hard click.
export function createRiverbankLoop(sampleRate){
 const rate=Number.isFinite(sampleRate)?Math.max(8000,Math.min(48000,Math.floor(sampleRate))):24000;
 const size=rate*6,overlap=Math.floor(rate*.38),samples=new Float32Array(size+overlap);
 const pull=hz=>1-Math.exp(-2*Math.PI*hz/rate);
 const a=pull(80),b=pull(470),c=pull(1460),d=pull(2650);
 let seed=0xb86d2f33,bass=0,current=0,foam=0,edge=0;
 for(let i=0;i<samples.length;i++){
  seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
  const noise=(seed>>>0)/2147483648-1,phase=2*Math.PI*i/size;
  bass+=a*(noise-bass);current+=b*(noise-current);foam+=c*(noise-foam);edge+=d*(noise-edge);
  const drift=.52+.30*Math.sin(phase*3)+.12*Math.sin(phase*7+.8);
  const eddy=Math.pow(.5+.5*Math.sin(phase*11+1.2+.8*Math.sin(phase*2)),5);
  samples[i]=(current-bass)*.68*(.65+drift)+(foam-current)*.34*drift+(edge-foam)*.27*eddy;
 }
 for(let i=0;i<overlap;i++){
  const w=.5-.5*Math.cos(Math.PI*i/(overlap-1));
  samples[i]=samples[size+i]*(1-w)+samples[i]*w;
 }
 return {rate,samples:samples.subarray(0,size)};
}
