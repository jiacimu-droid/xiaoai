// One instanced contact shadow draw in the shutter frame on devices without
// shadow maps. Ground is checked against the rendered meshes, not actor y.
export function createPhotoContact(THREE,scene){
 const geometry=new THREE.PlaneGeometry(1,1);
 const material=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,toneMapped:false,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  vertexShader:`varying vec2 coord;
   void main(){coord=uv*2.0-1.0;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);}`,
  fragmentShader:`varying vec2 coord;
   void main(){float r=length(coord);
    if(r>=1.0)discard;
    gl_FragColor=vec4(.04,.045,.055,.50*pow(1.0-smoothstep(.09,1.0,r),1.2));
   }`
 });
 const discs=new THREE.InstancedMesh(geometry,material,2);
 discs.frustumCulled=false;discs.visible=false;discs.renderOrder=1;
 scene.add(discs);
 const ray=new THREE.Raycaster(undefined,new THREE.Vector3(0,-1,0),0,.45);
 const hits=[],normal=new THREE.Vector3(),matrix=new THREE.Matrix3(),shape=new THREE.Object3D();
 shape.rotation.x=-Math.PI/2;
 const offsets=[[0,0],[-.28,0],[.28,0],[0,-.23],[0,.23]];
 function ground(x,y,z,meshes){
  ray.ray.origin.set(x,y+.19,z);hits.length=0;
  ray.intersectObjects(meshes,false,hits);
  const hit=hits[0];
  if(!hit?.face||Math.abs(hit.point.y-y)>.20)return null;
  normal.copy(hit.face.normal).applyNormalMatrix(matrix.getNormalMatrix(hit.object.matrixWorld));
  return normal.y>.95?hit.point.y:null;
 }
 function show(positions,meshes){
  hide();
  let count=0;
  for(const {x,y,z} of positions.slice(0,2)){
   if(![x,y,z].every(Number.isFinite))continue;
   const levels=offsets.map(([dx,dz])=>ground(x+dx,y,z+dz,meshes));
   if(levels.some(h=>h===null)||Math.max(...levels)-Math.min(...levels)>.018)continue;
   shape.position.set(x,Math.max(...levels)+.012,z);
   shape.scale.set(.58,.48,1);shape.updateMatrix();
   discs.setMatrixAt(count++,shape.matrix);
  }
  discs.count=count;discs.visible=!!count;
  if(count)discs.instanceMatrix.needsUpdate=true;
 }
 function hide(){discs.visible=false;}
 return {show,hide,dispose(){scene.remove(discs);discs.dispose();geometry.dispose();material.dispose();}};
}
