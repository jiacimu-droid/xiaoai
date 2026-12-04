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
 return lockSceneryMatrices(gltf.scene);
}
