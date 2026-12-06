// Pack portions whose node transforms are never touched after installation.
// Local fixtures such as Vending and the Tea Room deliberately remain live.
// Match the chunk ID AND authored URL; a user-supplied replacement can have
// different behaviour. Materials and visibility can still change at runtime.
const fixedMaps=Object.freeze({
 west:'district_west',center:'district_center',east:'district_east',
 new_street_surface:'new_street_surface',new_street_facades:'new_street_facades',
 new_street_vista:'new_street_vista',courtyard_mail:'courtyard-mail',
 next_street_join:'new_street_join',next_street_details:'nextstreet_original_props',
 next_street_backdrop:'nextstreet_horizon',metro_apron:'metro-apron',metro_hall:'metro-hall',
 tea_outside:'tea-outside',tea_seam:'tea-seam',east_candidate:'arcade-east',
 arcade_room:'arcade-room',south_street:'south-street',tofu:'tofu-game-space',
});
const axis=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const identity=m=>m?.elements?.length===16&&axis.every((v,i)=>Math.abs(v-m.elements[i])<1e-9);

// This is only for fixed direct children of the stationary Wander scene.
// It leaves the ordinary Three.js traversal, draw order, visibility, shadows,
// frustum tests, scene bounds and raycastable source meshes intact.
export function lockSceneryMatrices(root){
 const scene=root?.parent;
 if(!scene?.isScene||scene.parent||typeof root.updateWorldMatrix!=='function')return 0;
 scene.updateWorldMatrix(false,false);
 if(!identity(scene.matrixWorld))return 0;
 const nodes=[];let staticOnly=true;
 root.traverse(node=>{
  if(node.isBone||node.isSkinnedMesh||node.isLOD||node.isLight||node.isCamera||
     node.morphTargetInfluences?.length||node.matrixWorldAutoUpdate!==true)staticOnly=false;
  nodes.push(node);
 });
 if(!staticOnly||!nodes.length)return 0;
 // Snapshot actual world transforms once, *after* the subtree is parented.
 // A mesh may use an authored local matrix instead of TRS, which is fine.
 root.updateWorldMatrix(false,true);
 for(const node of nodes){
  node.matrixAutoUpdate=false;
  node.matrixWorldAutoUpdate=false;
  node.matrixWorldNeedsUpdate=false;
 }
 return nodes.length;
}

export function lockPackScenery(id,url,gltf){
 if(typeof id!=='string'||!Object.hasOwn(fixedMaps,id)||url!=='models/'+fixedMaps[id]+'.glb'||
    !Array.isArray(gltf?.animations)||gltf.animations.length)return 0;
 const n=lockSceneryMatrices(gltf.scene);
 if(n&&cullable.has(id))skipStaticMatrixWalk(gltf.scene);
 return n;
}


// Only the outdoor batches with no runtime child insertion belong here.
const cullable=new Set(['west','center','east','new_street_surface','new_street_facades',
 'new_street_vista','next_street_join','next_street_details','next_street_backdrop']);

// Only for immutable outdoor trees. Three still ordinarily walks their
// entire hierarchy even with both auto-update flags disabled. The matrices
// are already frozen by lockSceneryMatrices. If anything ever attaches or
// detaches inside, restore ordinary propagation before the next draw.
function skipStaticMatrixWalk(root){
 const scene=root.parent, inherited=root.updateMatrixWorld;
 const old=Object.getOwnPropertyDescriptor(root,'updateMatrixWorld'),nodes=[];
 function restore(){
  if(old)Object.defineProperty(root,'updateMatrixWorld',old);
  else delete root.updateMatrixWorld;
  for(const n of nodes){
   n.removeEventListener('childadded',restore);
   n.removeEventListener('childremoved',restore);
  }
  root.removeEventListener('removed',restore);
  nodes.length=0;
 }
 root.traverse(n=>{
  nodes.push(n);n.addEventListener('childadded',restore);n.addEventListener('childremoved',restore);
 });
 root.addEventListener('removed',restore);
 root.updateMatrixWorld=function(force){
  if(this.parent===scene&&!this.matrixWorldAutoUpdate&&!this.matrixAutoUpdate&&!this.matrixWorldNeedsUpdate)return;
  restore();inherited.call(this,force);
 };
}

export function staticChunkBounds(T,id,root){
 if(!cullable.has(id)||!root||root.matrixWorldAutoUpdate!==false)return null;
 const box=new T.Box3(),sphere=new T.Sphere(),lo=new T.Vector3(),hi=new T.Vector3();
 let safe=true;
 root.traverse(o=>{
  if(!safe)return;
  if(o.isLight||o.isInstancedMesh||o.isBatchedMesh||o.isSprite||o.isLine||o.isPoints||o.isSkinnedMesh||
     o.matrixWorldAutoUpdate!==false){safe=false;return;}
  if(!o.isMesh)return;
  if(!o.frustumCulled||!o.geometry||o.boundingSphere!==undefined){safe=false;return;}
  if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();
  if(!o.geometry.boundingSphere){safe=false;return;}
  sphere.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
  if(![sphere.center.x,sphere.center.y,sphere.center.z,sphere.radius].every(Number.isFinite)||sphere.radius<0){
   safe=false;return;
  }
  // Include the same world bounding sphere the renderer uses for each mesh.
  // A single rejecting plane therefore proves every child would be skipped.
  box.expandByPoint(lo.copy(sphere.center).addScalar(-sphere.radius));
  box.expandByPoint(hi.copy(sphere.center).addScalar(sphere.radius));
 });
 // Rounding error near a frustum edge must favor drawing.
 return safe&&!box.isEmpty()?box.expandByScalar(.02):null;
}

export function createSceneryCuller(T){
 const clip=new T.Frustum(),matrix=new T.Matrix4(),hidden=[];
 return {
  hide(camera,records){
   if(!camera?.isPerspectiveCamera||camera.isArrayCamera||camera.parent||
      !camera.matrixWorldAutoUpdate)return;
   camera.updateMatrixWorld();
   clip.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   for(const rec of records){
    if(!rec.boundsForDraw||!rec.root?.visible||clip.intersectsBox(rec.boundsForDraw))continue;
    rec.root.visible=false;hidden.push(rec.root);
   }
  },
  restore(){
   for(const root of hidden)root.visible=true;
   hidden.length=0;
  },
 };
}
