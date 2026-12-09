// Re-instance props already owned by the original Tokyo city tile. No new
// assets, whole-scene copies, palette substitutions or authoring placeholders.
const id='center',url='models/district_center.glb';
export const isStreetscapeSource=(key,path)=>key===id&&path===url;
export const inRiverScenery=p=>p.x>-65&&p.x<-14&&p.z>-5&&p.z<65;
export const inStreetVerge=p=>p.x>-59&&p.x<61&&p.z>-40&&p.z<39;

// These three lamps stand across the water on the existing east retaining bank.
const WATER_BANK_Z=Object.freeze([19.5,33.1,46.4]);
const BANK_X=-22.55,BANK_Y=-.27,BANK_HEIGHT=2.30;
export const riverBankEmitters=Object.freeze(WATER_BANK_Z.map(z=>Object.freeze({
 x:BANK_X-.40,y:BANK_Y+BANK_HEIGHT-.12,z,
})));

const models=[
 ['Line178',['Street_M_tree_base','Street_M_leaves_tree']],
 ['Line181',['Street_M_tree_base','Street_M_leaves_tree']],
 ['Cylinder014',['Street_M_streetlamp','Street_M_glass_specular','Street_M_emissive_01']],
];
// Complete, independent building nodes from the already-shipped central
// Tokyo tile. Use the original mesh parts and all of their material maps.
const houses=[
 ['Object1284833',['Street_M_walls_02','Street_M_beams_metal','Street_M_rooftiles','Street_M_walls_01',
  'Street_M_storefronts_japan_01','Street_M_glass_specular_dark 1','Street_M_storefront_traditional','Street_M_windows_residental']],
 ['Object1284783',['Street_M_walls_01','Street_M_storefronts_japan_01','Street_M_glass_untransparent','Street_M_pipes_01',
  'Street_M_fences_01','Street_M_beams_metal','Street_M_fuseboxes_01','Street_M_walls_02']],
];
export const TOKYO_BACKGROUND_HOUSES=Object.freeze([
 Object.freeze([[-16.2,-.34,40.9,3.65,-Math.PI/2],[-16.7,-.34,50.7,4.2,-Math.PI/2]]),
 Object.freeze([[-14.4,-.34,46.1,4.15,-Math.PI/2],[-14.9,-.34,55.9,3.95,-Math.PI/2]]),
]);
const outerHouses=[
 [[-22,-.27,-34,4.45,0],[-2,-.27,-34,4.55,0],[18,-.27,-34,4.95,0]],
 [[-12,-.27,-37,5.2,Math.PI],[9,-.27,-37,4.6,Math.PI],[28,-.27,-37,4.85,Math.PI]],
];
export const RIVER_LIGHT_X=-50.3, RIVER_LIGHT_Z=Object.freeze([15.7,23,31.2,39.2]);
// The real fixture leans inward from its base. Put the point light under
// that head, not at the centre of the pole. Scale is matched to the walkway.
export const riverLamps=RIVER_LIGHT_Z.map(z=>[RIVER_LIGHT_X+.39,2.32,z]);

export function sourceParts(T,root,[nodeName,names]){
 const anchor=root.getObjectByName(nodeName);
 if(!anchor)return null;
 const origin=anchor.getWorldPosition(new T.Vector3()),parts=new Map(),bounds=new T.Box3();
 anchor.traverse(o=>{
  const m=o.material,g=o.geometry;
  if(!o.isMesh||!names.includes(m?.name)||!g?.attributes.position||
     g.attributes.position.count>7500||((m.name==="Street_M_leaves_tree")&&(!m.map||m.alphaTest<=0))||(m.name==="Street_M_streetlamp"&&!m.map))return;
  if(parts.has(m.name))return;
  if(!g.boundingBox)g.computeBoundingBox();
  const matrix=o.matrixWorld.clone();
  matrix.elements[12]-=origin.x;matrix.elements[13]-=origin.y;matrix.elements[14]-=origin.z;
  bounds.union(g.boundingBox.clone().applyMatrix4(matrix));
  parts.set(m.name,{o,matrix});
 });
 return parts.size===names.length&&!bounds.isEmpty()?{bounds,parts:[...parts.values()]}:null;
}
export function attachAuthoredStreetscape(T,root,walk,verge,{mall=false,mallSouth=0,mallNorth=0}={}){
 if(!root?.isObject3D)return null;
 root.updateWorldMatrix(true,true);
 const sources=models.map(spec=>sourceParts(T,root,spec));
 if(!sources[0]||!sources[2])return null;
 // Fewer, fuller crowns. The two banks and the two sides of the city
 // are separated for frustum culling instead of one map-sized batch.
 const banks=[
  [walk,[-52.9,11.8,-53.8,19.5,-53.4,26.8,-54.8,36.3,-52.8,41.5,-48.9,48.3],-.235,0],
  [walk,[-22,16,-19.9,25.1,-21,35.5,-19.2,44.3,-21.8,54.5],-.29,1],
  [verge,[-27,-17,-18,-20,-8,-16,1,-21,11,-16,21,-20,30,-16],-.14,2],
  [verge,[-28,18,-17,21,-7,16,4,20,15,17,25,21,31,16],-.14,3],
 ];
 const geometries=new WeakMap(), materials=new WeakMap(),textures=new WeakMap(),owned=new Set(),batches=[],emitters=[];
 const own=o=>{owned.add(o);return o;};
 function partsFor(source){
  return source.parts.map(({o,matrix})=>{
   if(!geometries.has(o))geometries.set(o,own(o.geometry.clone().applyMatrix4(matrix)));
   if(!materials.has(o.material)){
    const m=own(o.material.clone());
    for(const [key,t] of Object.entries(o.material))if(t?.isTexture){
     if(!textures.has(t))textures.set(t,own(t.clone()));
     m[key]=textures.get(t);
    }
    if(m.name==='Street_M_emissive_01')emitters.push(m);
    materials.set(o.material,m);
   }
   return [geometries.get(o),materials.get(o.material)];
  });
 }
 const pose=new T.Object3D();
 function put(target,source,positions,isLamp=false,tag=''){
  if(!positions.length)return;
  for(const [g,m] of partsFor(source)){
   const mesh=new T.InstancedMesh(g,m,positions.length);
   mesh.name='AuthoredTokyo_'+tag+m.name;
   mesh.receiveShadow=!isLamp; // Keep the existing shadow budget.
   for(const [i,[x,y,z,h,angle]] of positions.entries()){
    const s=h/(source.bounds.max.y-source.bounds.min.y);
    pose.position.set(x,y-source.bounds.min.y*s,z);pose.scale.setScalar(s);pose.rotation.y=angle;
    pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);
   }
   mesh.computeBoundingBox();mesh.computeBoundingSphere();mesh.matrixAutoUpdate=false;
   target.add(mesh);batches.push(mesh);
  }
 }
 for(const [target,spots,y,group] of banks){
  const sets=[[],[]];
  for(let j=0;j<spots.length;j+=2){
   const x=spots[j],z=spots[j+1];
   if(group===0&&mall&&z>mallSouth-1&&z<mallNorth+1)continue;
   const alt=sources[1]&&(j+group)%5===0?1:0;
   const baseY=group===1&&x>=-21?-.355:group===0&&z>43?-.27:y;
   sets[alt].push([x,baseY,z,3.43+((j*7+group*3)%9)*.17,j*.73+group*.51]);
  }
  sets.forEach((coords,i)=>{if(coords.length)put(target,sources[i],coords);});
 }
 // The facades are background scenery, outside the existing walkable ground.
 // If an older pack doesn't have the complete original node, leave it empty.
 houses.forEach((spec,i)=>{
  const source=sourceParts(T,root,spec);
  if(!source||source.bounds.max.y-source.bounds.min.y<.5||
     !source.parts.some(({o})=>o.material.name.startsWith('Street_M_walls')&&o.material.map))return;
  put(walk,source,TOKYO_BACKGROUND_HOUSES[i],false,'House'+i+'_');
  put(verge,source,outerHouses[i],false,'House'+i+'_');
 });
 put(walk,sources[2],RIVER_LIGHT_Z.filter(z=>!mall||z!==23).map(z=>[RIVER_LIGHT_X,.045,z,2.49,0]).concat(WATER_BANK_Z.map(z=>[BANK_X,BANK_Y,z,BANK_HEIGHT,Math.PI])),true);
 return {hasBankLamps:true,frame(light){for(const m of emitters)m.emissiveIntensity=.34+(1-light)*.91;},
  dispose(){for(const mesh of batches){mesh.removeFromParent();mesh.dispose();}for(const resource of owned)resource.dispose();}};
}
