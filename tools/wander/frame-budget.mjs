// Uses actual display frame intervals, not advertised screen Hz. Resolution
// changes the 3D drawing buffer only. UI, textures and physics stay intact.
export function frameBudget({weak=false}={}){
 let ceiling=1,scale=1,initialized=false,battery=false,goal=60,due=null,previous=null,windowStart=null,samples=0,slow=0,severe=0,stable=0,mixed=0;
 function reset(){due=previous=windowStart=null;samples=slow=severe=stable=mixed=0;}
 return {
  size(w,h,dpr){
   ceiling=Math.max(.68,Math.min(weak?1.15:1.5,dpr||1,Math.sqrt((weak?530000:840000)/Math.max(1,w*h))));
   scale=Math.min(ceiling,scale);
   const initial=Math.min(ceiling,weak?.97:1.14);
   if(!initialized){scale=initial;initialized=true;}
   return scale;
  },
  reset,
  setPreference(mode){
   const next=mode==='battery';if(next===battery)return;
   battery=next;goal=battery?30:60;reset();
  },
  frame(t,{measure=true}={}){
   if(!Number.isFinite(t))return {draw:false};
   let changed=false;
   // The host resets on actual pause, resume and overlays. Count long but
   // continuous foreground stalls; resetting on each one leaves the most
   // overloaded devices stuck at the initial rendering load.
   if(!measure||previous!==null&&(t<=previous||t-previous>2500))reset();
   if(previous!==null){
    if(windowStart===null)windowStart=previous;
    samples++;
    if(t-previous>22.5)slow++;
    if(t-previous>50)severe++;
    if(samples>=18&&t-windowStart>1250){
     const fraction=slow/samples;
     if(goal===60&&fraction>.31){
      stable=0;
      // A mixed first window often contains map/texture warm-up alongside
      // normal frames. Confirm it persists before reallocating GPU storage.
      if(fraction>=.60||++mixed>=2){
       mixed=0;
       const floor=Math.min(.74,ceiling);
       // On a very slow real street, each WebGL buffer allocation can itself
       // stall a frame. Don't walk through intermediate sizes that cannot keep
       // up. This uses the same floor as the existing gradual fallback; a
       // 30 Hz display or occasional hitch alone never takes this shortcut.
       const next=severe/samples>=.60?floor:Math.max(floor,scale-.12);
       if(scale-next>.035){scale=next;changed=true;}
       else{goal=30;due=null;}
      }
     }else if(fraction<.10){
      mixed=0;
      stable++;
      if(!battery&&goal===30&&stable>=4){goal=60;due=null;stable=0;}
      else if(goal===60&&stable>=5&&ceiling-scale>.04){scale=Math.min(ceiling,scale+.06);changed=true;stable=0;}
     }else stable=mixed=0;
     samples=slow=severe=0;windowStart=t;
    }
   }
   previous=t;
   const period=1000/goal,draw=due===null||t>=due-1.25;
   if(draw){due=due===null||t-due>period?t+period:due+period;}
   return {draw,changed,scale,goal};
  },
 };
}

// Resize the WebGL buffer atomically. Three's setPixelRatio() also resizes,
// so following it with setSize() clears/reallocates the canvas twice.
export function bindFrameBuffer(renderer,camera){
 let width=0,height=0,scale=0;
 return {
  size(w,h,s){
   if(w===width&&h===height&&s===scale)return false;
   if(w*height!==h*width||!width){camera.aspect=w/h;camera.updateProjectionMatrix();}
   renderer.setDrawingBufferSize(w,h,s);
   width=w;height=h;scale=s;
   return true;
  },
  scale(s){
   return width>0&&this.size(width,height,s);
  },
 };
}
