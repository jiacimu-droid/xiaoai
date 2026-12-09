import test from 'node:test';
import assert from 'node:assert/strict';
import {lipApproach,lipContactOffset,makeLipMeeting} from './kiss-lips.mjs';
class Vec{
 constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z});}
 copy(p){Object.assign(this,{x:p.x,y:p.y,z:p.z});return this;}
 add(v){this.x+=v.x;this.y+=v.y;this.z+=v.z;return this;}
 subVectors(a,b){return this.copy({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});}
 multiplyScalar(k){this.x*=k;this.y*=k;this.z*=k;return this;}
 negate(){return this.multiplyScalar(-1);}
 length(){return Math.hypot(this.x,this.y,this.z);}
}
function mesh(x,y=0,z=0,gain=1){
 const original=new Vec(x,y,z),surface=new Vec().copy(original);
 return {surface,seam:out=>out.copy(surface),restore(){surface.copy(original);},
  apply(d){surface.x+=d.x*gain;surface.y+=d.y*gain;surface.z+=d.z*gain;return true;}};
}
test('visible seam vertices actually reach each other; half motion does not count',()=>{
 const player=mesh(0,.008),mate=mesh(.022,.013,.003);
 const fit=makeLipMeeting({Vector3:Vec},player,mate),plan={x:1,z:0};
 assert(!fit.apply(plan,.5).touched);fit.restore();
 const full=fit.apply(plan,1);
 assert(full.before>.02);assert(full.touched);assert(full.distance<1e-9);
 fit.restore();assert.equal(player.surface.x,0);assert.equal(mate.surface.x,.022);
});
test('too far, sideways, already crossed and unresponsive skin cannot claim lip touch',()=>{
 for(const [d,f,b] of [[.043,.04,1],[.022,.002,1],[.021,-.02,1],[.022,.02,0],[NaN,0,1]])
  assert.equal(lipApproach(d,f,b),0);
 const plan={x:1,z:0};
 assert(!makeLipMeeting({Vector3:Vec},mesh(0,0,0,0),mesh(.023)).apply(plan,1).touched);
 const a=mesh(0,0,0,2),b=mesh(.023,0,0,2);
 assert.equal(makeLipMeeting({Vector3:Vec},a,b).apply(plan,1),null);
 assert.equal(a.surface.x,0);assert.equal(b.surface.x,.023);
});

test('contact brings a wider lip strip to the plane without crossing it',()=>{
 for(const radius of [0,.004,.007]){
  const depth=-.0025, offset=lipContactOffset(depth,radius,1);
  assert(offset>.002&&depth+offset<0);
 }
 assert.equal(lipContactOffset(-.0025,.016,1),0);
 assert.equal(lipContactOffset(-.006,.004,1),0);
 assert.equal(lipContactOffset(-.0025,.004,0),0);
 assert.equal(lipContactOffset(.001,.004,1),-.001);
});
