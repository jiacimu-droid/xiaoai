import {createWalkSurface} from './world-core.mjs';
export function surveyedContact(heightAt,p){
 if(!p||![p.x,p.y,p.z].every(Number.isFinite))return null;
 const step=.21,h=heightAt(p.x,p.z),a=heightAt(p.x-step,p.z),b=heightAt(p.x+step,p.z),
  c=heightAt(p.x,p.z-step),d=heightAt(p.x,p.z+step);
 if(![h,a,b,c,d].every(Number.isFinite)||Math.abs(h-p.y)>.18||
    Math.max(h,a,b,c,d)-Math.min(h,a,b,c,d)>.047||
    Math.abs((a+b)*.5-h)>.016||Math.abs((c+d)*.5-h)>.016)return null;
 return {h,dx:(b-a)/(2*step),dz:(d-c)/(2*step)};
}
// The opening private street has modeled asphalt before its surveyed
// sidewalk grid begins. Read the exact flat slab transforms, never actor y.
export function streetAsphaltPads(T,id,url,root){
 const names={center:'district_center',west:'district_west',east:'district_east'};
 if(!Object.hasOwn(names,id)||url!=='models/'+names[id]+'.glb')return [];
 const pads=[],box=new T.Box3();root.updateWorldMatrix(true,true);
 root.traverse(n=>{
  if(!n.isMesh||!/asphalt_01/i.test(n.material?.name??''))return;
  const g=n.geometry;if(!g.boundingBox)g.computeBoundingBox();
  box.copy(g.boundingBox).applyMatrix4(n.matrixWorld);
  const w=box.max.x-box.min.x,h=box.max.y-box.min.y,z=box.max.z-box.min.z;
  if(h<.008&&w>8&&w<12&&z>4&&z<5.5)pads.push([box.min.x,box.max.x,box.min.z,box.max.z,box.max.y]);
 });
 return pads;
}
export function createLiveContact(T,scene,terrain,flatHeight=()=>null){
 if(!T.InstancedMesh||!T.PlaneGeometry||!T.ShaderMaterial||!terrain)return null;
 const surveyed=createWalkSurface(terrain).heightAt,heightAt=(x,z)=>surveyed(x,z)??flatHeight(x,z);
 const g=new T.PlaneGeometry(1,1);
 g.rotateX(-Math.PI/2);
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  vertexShader:`varying vec2 d;
   void main(){d=uv*2.0-1.0;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);}`,
  fragmentShader:`varying vec2 d;
   void main(){float r=length(d);if(r>1.0)discard;
    gl_FragColor=vec4(.075,.063,.093,.43*(1.0-smoothstep(.08,1.0,r)));}`,
 });
 const mesh=new T.InstancedMesh(g,material,2);
 mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=1;mesh.name='WanderGroundContact';scene.add(mesh);
 const basis=new T.Vector3(0,1,0),normal=new T.Vector3(),shape=new T.Object3D(),yaw=new T.Quaternion();
 function present(people,canShow){
  let count=0;for(const p of people){
   if(!canShow(p))continue;
   const hit=surveyedContact(heightAt,p);if(!hit)continue;
   const moving=p.animation==='run',wide=moving?.62:.54,length=moving?.88:.69;
   normal.set(-hit.dx,1,-hit.dz).normalize();
   shape.quaternion.setFromUnitVectors(basis,normal).multiply(yaw.setFromAxisAngle(basis,p.yaw??0));
   shape.position.set(p.x,hit.h+.016,p.z);shape.scale.set(wide,1,length);shape.updateMatrix();
   mesh.setMatrixAt(count++,shape.matrix);
  }
  mesh.count=count;mesh.visible=count>0;if(count)mesh.instanceMatrix.needsUpdate=true;
 }
 return {mesh,present,dispose(){scene.remove(mesh);mesh.dispose();g.dispose();material.dispose();}};
}
