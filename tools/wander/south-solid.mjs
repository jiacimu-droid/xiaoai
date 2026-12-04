// Floor samples include ground underneath closed original building shells.
// Footprints are conservative hulls of the exact South GLB's solid sections
// at .35, .55, .85, 1.15, 1.45 and 1.75m (metres, world X/Z); not roof AABBs.
const footprints = [
  [[146.82,73.7],[147.43,69.89],[147.44,69.86],[148.05,68.84],[148.17,68.64],[148.22,68.56],[148.39,68.29],[148.48,68.17],[148.66,67.96],[148.76,67.85],[148.99,67.62],[149.17,67.46],[149.3,67.35],[149.43,67.25],[150.96,66.29],[151.11,66.25],[154.69,65.66],[154.92,65.66],[154.92,65.89],[154.49,73.41],[154.48,73.43],[154.46,73.44],[147.05,73.94],[146.82,73.94]], // shell003
  [[139.18,67.06],[139.2,66.89],[139.23,66.75],[139.24,66.71],[139.29,66.56],[139.34,66.46],[139.41,66.35],[139.43,66.32],[139.53,66.22],[139.61,66.16],[139.64,66.14],[139.75,66.08],[139.9,66.03],[140.06,66],[145.57,66],[145.68,66.02],[145.73,66.03],[145.8,66.05],[145.86,66.07],[145.93,66.1],[145.99,66.13],[146.05,66.17],[146.1,66.21],[146.2,66.31],[146.25,66.38],[146.27,66.41],[146.32,66.5],[146.35,66.56],[146.4,66.71],[146.43,66.84],[146.46,67.06],[146.46,76.2],[139.18,76.2]], // shell028
  [[126.35,70.12],[126.38,70.11],[127.82,69.99],[137.04,69.99],[138.48,70.11],[138.5,70.12],[138.51,70.13],[138.51,86.53],[138.5,86.54],[126.35,86.54]], // shell031
  [[125.1,71.07],[125.11,71.05],[126.87,70.91],[137.99,70.91],[139.75,71.05],[139.76,71.07],[139.76,89.3],[139.75,89.31],[139.72,89.32],[125.14,89.32],[125.11,89.31],[125.1,89.3]], // shell037
];
const clearance=.28, range2=clearance*clearance;
// The v20 route waypoint clipped the building's rounded frontage. Keep
// the same waypoint ID and accept the exact old coordinate when loading.
export const southLaneOriginal=Object.freeze({x:153.14,y:.17,z:65.77});
export const southLaneId='south_lane_8';
export const southLaneClear=Object.freeze({...southLaneOriginal,z:64.5});
export function sameSouthPoint(a,b){
 return a?.x===b.x&&a.y===b.y&&a.z===b.z;
}
const hulls=footprints.map(points=>{
 const x=points.map(p=>p[0]),z=points.map(p=>p[1]);
 return {points,x0:Math.min(...x)-clearance,x1:Math.max(...x)+clearance,
   z0:Math.min(...z)-clearance,z1:Math.max(...z)+clearance};
});
export function matchesSouthSurvey(s){
 return s?.x===118.6&&s.z===59.9&&s.step===.35&&s.width===118&&s.depth===91&&s.cmRuns?.length===3010;
}
export function southSolid(x,z){
 for(const {points,x0,x1,z0,z1} of hulls){
  if(x<x0||x>x1||z<z0||z>z1)continue;
  let inside=true;
  for(let i=0;i<points.length;i++){
   const [a,b]=points[i],[c,d]=points[(i+1)%points.length],dx=c-a,dz=d-b;
   if(dx*(z-b)-dz*(x-a)<0)inside=false;
   const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
   if((x-a-t*dx)**2+(z-b-t*dz)**2<=range2)return true;
  }
  if(inside)return true;
 }
 return false;
}
// Route motion does not run the joystick's per-frame collision checks.
// Check named edges once, with the same geometry, before adding neighbors.
export function southRouteClear(a,b){
 if(!hulls.some(({x0,x1,z0,z1})=>Math.min(a.x,b.x)<=x1&&Math.max(a.x,b.x)>=x0&&
    Math.min(a.z,b.z)<=z1&&Math.max(a.z,b.z)>=z0))return true;
 const steps=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.06));
 for(let i=0;i<=steps;i++){
  if(southSolid(a.x+(b.x-a.x)*i/steps,a.z+(b.z-a.z)*i/steps))return false;
 }
 return true;
}
