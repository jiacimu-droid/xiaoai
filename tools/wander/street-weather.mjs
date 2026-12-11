export const WEATHER_KEY='wander-local-weather-v1';
const weatherModes=Object.freeze(['dry','cloudy','drizzle']);
const labels={dry:'晴朗',cloudy:'阴天',drizzle:'小雨'};
export const validWeather=value=>weatherModes.includes(value);
export const readWeather=value=>validWeather(value)?value:'dry';
export const weatherLabel=value=>labels[readWeather(value)];
export const nextWeather=value=>weatherModes[(weatherModes.indexOf(readWeather(value))+1)%weatherModes.length];
// A tiny in-game fact for the existing dialogue turn, not a forecast or a memory.
export function streetWeatherFact(mode,sheltered){
 if(!validWeather(mode))return '';
 const setting='游戏里的街区天气是'+weatherLabel(mode)+'。';
 return mode==='drizzle'&&sheltered===true?setting+'你所在的位置有遮挡，雨不会落进这里。':setting;
}
// A surveyed floor wins. In gaps use only a verified, loaded asphalt mesh,
// never the actor height (which would put rain over blank space or water).
export function rainGround(surface,asphalt){
 const lookup=heightAt=>(x,z)=>{
  const surveyed=heightAt(x,z);
  if(Number.isFinite(surveyed))return surveyed;
  const visible=asphalt(x,z);
  return Number.isFinite(visible)&&surface.allowed(x,z)?visible:null;
 };
 const anywhere=lookup(surface.heightAt),cell=4;
 if(typeof surface.heightWindow!=='function')return anywhere;
 let lastX,lastZ,lastRadius,local=null;
 anywhere.near=(x,z,radius)=>{
  const bx=Math.floor(x/cell)*cell,bz=Math.floor(z/cell)*cell;
  if(!local||bx!==lastX||bz!==lastZ||radius!==lastRadius){
   lastX=bx;lastZ=bz;lastRadius=radius;
   // Every exact drop in this player cell fits, including a wrap at +/−5 m.
   local=lookup(surface.heightWindow(bx-radius,bx+cell+radius,bz-radius,bz+cell+radius));
  }
  return local;
 };
 return anywhere;
}
export const weatherCover=value=>value==='cloudy'?.70:value==='drizzle'?.93:0;
export function easeWeather(current,target,dt){
 const step=Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0))*.58;
 return current+Math.max(-step,Math.min(step,target-current));
}
const unit=(n)=>((Math.imul(n^0x85ebca6b,0x27d4eb2d)>>>0)%16777216)/16777216;
// One bounded reusable line mesh, with feet cut off at the surveyed ground.
// Use only local geometry; no audio, network, material rewrites or RNG state.
// At the real west doorway, rain outside should remain visible from
// under the roof. Deep indoors the emitter stays suspended.
export function cottageRainView(p,home){
 return !!p&&!!home&&Math.abs(p.y-home.floor)<.16&&
  p.x>=home.west-.06&&p.x<=home.west+1.7&&p.z>=home.doorSouth-.24&&p.z<=home.doorNorth+.24;
}
export function createStreetWeather(T,{lowMemory=false,floorAt,covered,viewOutside=()=>false,localCover=()=>false}){
 const limit=lowMemory?112:176,span=10,height=5.5;
 const geometry=new T.BufferGeometry(),points=new Float32Array(limit*6);
 const position=new T.BufferAttribute(points,3).setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('position',position);
 const material=new T.LineBasicMaterial({color:0xbcd5f4,transparent:true,opacity:.49,depthWrite:false});
 const mesh=new T.LineSegments(geometry,material);mesh.name='LocalStreetDrizzle';mesh.visible=false;mesh.frustumCulled=false;
 const slots=Array.from({length:limit},(_,i)=>({
  x:unit(i*17683+281)*span,z:unit(i*26731+681)*span,phase:unit(i*23311+1211)*height,speed:5.8+unit(i*12893+217)*2.1,
 }));
 const candidate={x:0,y:0,z:0};
 let time=0,mode='dry',count=0,inside=false;
 function hide(){mesh.visible=false;count=0;geometry.setDrawRange(0,0);}
 hide();
 return {
  mesh,select(value){
   if(!validWeather(value))return false;
   if(value!==mode){mode=value;time=0;hide();}
   return true;
  },
  suspend:hide,
  frame(p,dt){
   if(mode!=='drizzle'){inside=false;if(mesh.visible)hide();return;}
   inside=covered(p);
   if(inside&&!viewOutside(p)){if(mesh.visible)hide();return;}
   if(!p||![p.x,p.y,p.z].every(Number.isFinite)){hide();return;}
   time=(time+Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0)))%900;
   const wrap=v=>(v%span+span)%span;
   const heightAt=floorAt.near?.(p.x,p.z,span/2)??floorAt;
   let n=0;
   for(const slot of slots){
    // The toroidal field is in world space: walking moves through rain,
    // not with rain glued to a character or camera.
    const x=p.x+wrap(slot.x-p.x+span/2+time*.63)-span/2;
    const z=p.z+wrap(slot.z-p.z+span/2-time*.19)-span/2;
    const y=heightAt(x,z);
    if(!Number.isFinite(y)||Math.abs(y-p.y)>1.8)continue;
    candidate.x=x;candidate.y=y;candidate.z=z;
    if(covered(candidate)||localCover(candidate))continue;
    const tail=y+((slot.phase-time*slot.speed)%height+height)%height;
    if(tail-y<.08)continue;
    const length=Math.min(.30+(slot.speed-5.8)*.065,tail-y);
    const j=n++*6;points[j]=x;points[j+1]=tail;points[j+2]=z;
    points[j+3]=x+.058;points[j+4]=tail-length;points[j+5]=z-.016;
   }
   count=n;position.needsUpdate=true;geometry.setDrawRange(0,n*2);mesh.visible=n>0;
  },
  status:()=>({mode,inside,count,limit}),
  dispose(){hide();mesh.removeFromParent();geometry.dispose();material.dispose();},
 };
}
