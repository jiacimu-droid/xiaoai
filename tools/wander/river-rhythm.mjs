import {duetFootfalls,duetTimingTolerance,makeRiverDuetRhythm,riverDuetBeat} from './river-duet.mjs';

// A bottom-edge optional input. The clock belongs to the actual rendered
// dance; the UI has no second timer for gameplay and cannot move either person.
export function mountRiverRhythm(doc,{clock,open,notice,storage=globalThis.localStorage}){
 const state=makeRiverDuetRhythm(storage),win=doc.defaultView;
 const box=doc.createElement('section');box.id='riverRhythm';box.hidden=true;box.setAttribute('aria-label','河畔踩拍');
 const meter=doc.createElement('div');meter.className='riverRhythmMeter';meter.setAttribute('aria-hidden','true');
 const pips=duetFootfalls.map(()=>{const a=doc.createElement('i');meter.append(a);return a;});
 const tap=doc.createElement('button');tap.type='button';tap.id='riverRhythmTap';tap.textContent='踩拍';
 tap.setAttribute('aria-label','光点亮起时轻点踩拍');
 const hint=doc.createElement('span');hint.className='riverRhythmHint';hint.textContent='灯亮时点一下';hint.setAttribute('aria-live','polite');
 box.append(meter,tap,hint);doc.body.append(box);
 const style=doc.createElement('style');style.textContent=`
 #riverRhythm{position:fixed;z-index:22;box-sizing:border-box;bottom:max(86px,calc(env(safe-area-inset-bottom) + 84px));left:max(12px,env(safe-area-inset-left));display:grid;justify-items:center;gap:4px;width:123px;padding:7px 10px 6px;border-radius:18px;background:#272333ed;border:1px solid #e2bcad8c;color:#f3e8e1;pointer-events:auto;box-shadow:0 3px 14px #2b1e222a}
 #riverRhythm[hidden]{display:none}
 #riverRhythmTap{position:relative;isolation:isolate;overflow:hidden;min-height:44px;width:100%;padding:2px 10px;border-radius:13px;border:1px solid #e7c5b48c;background:#413649;color:#fff9ef;font-size:13px;font-weight:700;touch-action:manipulation}
 #riverRhythmTap::before{content:'';position:absolute;z-index:-1;inset:0;background:#aa795b;transform-origin:left;transform:scaleX(var(--rise,0));opacity:.62}
 #riverRhythmTap[data-window="true"]{background:#ffe1b1;border-color:#fff1d9;color:#442a39}
 #riverRhythmTap[data-window="true"]::before{opacity:0}
 .riverRhythmMeter{display:flex;gap:6px;padding:3px 0}
 .riverRhythmMeter i{display:block;width:6px;height:6px;border-radius:50%;background:#ac85a4;border:1px solid #dac8d5}
 .riverRhythmMeter i[data-next="true"]{outline:1px solid #ffe5be;outline-offset:2px}
 .riverRhythmMeter i[data-mark="clean"],.riverRhythmMeter i[data-mark="near"]{background:#ffe1a5;border-color:#fff0c9}
 .riverRhythmHint{font-size:10px;min-height:13px;line-height:1.18;text-align:center;color:#f7dfd5}
 @media(max-height:285px){#riverRhythm{bottom:72px;gap:2px;padding:3px 8px}.riverRhythmHint{display:none}}
 `;
 doc.head.append(style);
 let id=null,raf=null,lastElapsed=-1;
 function hide(){
  if(raf!==null)win.cancelAnimationFrame(raf);
  raf=null;id=null;lastElapsed=-1;box.hidden=true;delete tap.dataset.window;tap.style.removeProperty('--rise');state.reset();
 }
 function redraw(now){
  const next=riverDuetBeat(now.elapsed);
  lastElapsed=now.elapsed;
  const lit=String(next?.window===true);
  if(tap.dataset.window!==lit)tap.dataset.window=lit;
  tap.style.setProperty('--rise',String(next?Math.max(0,Math.min(1,1-(next.remaining-duetTimingTolerance)/.455)):0));
  pips.forEach((p,index)=>{
   const active=String(index===next?.index),mark=state.markAt(index);
   if(p.dataset.next!==active)p.dataset.next=active;
   if(p.dataset.mark!==mark)p.dataset.mark=mark;
  });
 }
 function frame(){
  raf=null;
  const now=clock();
  if(id===null)return;
  if(now.serial!==id||!open()){hide();return;}
  if(now.phase!=='active'){
   const score=state.finish(now.phase==='finished');hide();
   if(score)notice('踩中 '+score.hits+' / '+score.max+' 拍'+(score.best?' · 最好 '+score.best+' 拍':''));
   return;
  }
  if(lastElapsed!==now.elapsed)redraw(now);
  raf=win.requestAnimationFrame(frame);
 }
 function hit(){
  const now=clock();
  if(id===null||now.serial!==id||!open()||now.phase!=='active'||now.elapsed<=0)return;
  const mark=state.tap(now.elapsed);
  if(mark==='clean')hint.textContent='正好踩中';
  if(mark==='near')hint.textContent='踩中啦';
  if(mark==='outside')hint.textContent='等灯亮再点';
  redraw(now);
 }
 tap.addEventListener('pointerdown',e=>{if(e.button===0&&e.isPrimary!==false)hit();});
 tap.onclick=e=>{if(e.detail===0)hit();}; // keyboard and accessibility actions
 return {start(){
  hide();
  const now=clock();if(now.phase!=='active'||!open())return;
  id=now.serial;box.hidden=false;hint.textContent='灯亮时点一下';redraw(now);
  raf=win.requestAnimationFrame(frame);
 },cancel:hide};
}
