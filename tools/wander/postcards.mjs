// Original Tokyo storefront poster panels; exact anchors from district_center.glb.
import {createWalkSurface} from './world-core.mjs';
import {parsePhoto,photoRecord} from './street-photo.mjs';

export const POSTCARD_CHUNK='center';
export const POSTCARDS=Object.freeze([
 Object.freeze({id:'posterEast',label:'老街东幅海报',node:'old_street_poster_east',mesh:'Plane059',x:-4.3622,y:1.5703,z:-4.4167,lens:1.08}),
 Object.freeze({id:'posterWest',label:'老街西幅海报',node:'north_5',mesh:'Plane057.001',x:-6.7954,y:1.6644,z:-4.4167,lens:.79}),
]);
export const postcardKey=id=>'wander-old-street-postcard-v1:'+id;
const markedEast=Object.freeze({id:POSTCARDS[0].node,x:-4.36,y:.155,z:-2.34});
export function postcardLayout(layout){
 if(!layout?.chunks?.some(c=>c.id===POSTCARD_CHUNK&&c.url==='models/district_center.glb')||
    !layout.terrain||!Array.isArray(layout.nodes)||!Array.isArray(layout.edges)||
    layout.nodes.some(n=>n.id===markedEast.id))return layout;
 const path=['north_5','north_6'].map(id=>layout.nodes.find(n=>n.id===id));
 if(path[0]?.x!==-7||path[1]?.x!==-3||path.some(p=>p.z!==markedEast.z||p.y!==markedEast.y))return layout;
 const walk=createWalkSurface(layout.terrain);
 if(!walk.allowed(markedEast.x,markedEast.z)||
    !path.every(p=>walk.clearLine(p,markedEast)&&walk.clearLine(markedEast,p)))return layout;
 return {...layout,nodes:[...layout.nodes,markedEast],edges:[...layout.edges,...path.map(p=>[p.id,markedEast.id])]};
}
export function postcardPlan(layout){
 if(!layout?.chunks?.some(c=>c.id===POSTCARD_CHUNK&&c.url==='models/district_center.glb'))return null;
 const targets=POSTCARDS.map(spec=>({spec,point:layout.nodes?.find(n=>n.id===spec.node)}));
 return targets.every(({spec,point})=>point&&Math.abs(point.x-spec.x)<.3&&point.z===-2.34&&point.y===.155)?targets:null;
}
export function postcardAt(body,target){
 const p=target?.point;
 return !!p&&body?.target===null&&!body.moving&&Math.hypot(body.x-p.x,body.y-p.y,body.z-p.z)<.60;
}
export function postcardFrame(T,record,id){
 const spec=POSTCARDS.find(p=>p.id===id);
 if(!spec||record?.status!=='loaded'||record.url!=='models/district_center.glb')return null;
 let poster=record.root?.getObjectByName(spec.mesh);
 // GLTFLoader strips punctuation from scene names; the authored name remains
 // in userData. Bind while the original children still exist, before batching.
 if(!poster)record.root?.traverse?.(o=>{if(o.userData?.name===spec.mesh&&o.isMesh)poster=o;});
 if(!poster?.isMesh||!poster.visible||poster.material?.name!=='Street_M_posters_wall'||!poster.material.map)return null;
 const pos=poster.getWorldPosition(new T.Vector3());
 if(Math.hypot(pos.x-spec.x,pos.y-spec.y,pos.z-spec.z)>.035)return null;
 const eye={x:pos.x,y:pos.y+.015,z:pos.z+spec.lens},aim={x:pos.x,y:pos.y,z:pos.z};
 if(T.Raycaster){
  const from=new T.Vector3(eye.x,eye.y,eye.z),dir=new T.Vector3().copy(pos).sub(from).normalize();
  // Do not take a picture of an intervening vending machine/door instead.
  const rays=new T.Raycaster(from,dir,.1,spec.lens+.03);
  if(rays.intersectObject(record.root,true)[0]?.object!==poster)return null;
 }
 return {stillLife:true,eye,aim};
}
export function readPostcard(storage,id){
 if(!POSTCARDS.some(p=>p.id===id))return null;
 try{return parsePhoto(storage.getItem(postcardKey(id)));}catch{return null;}
}
export function savePostcard(storage,id,url,valid){
 if(valid!==true||!POSTCARDS.some(p=>p.id===id))return null;
 const photo=photoRecord(url);if(!photo)return null;
 storage.setItem(postcardKey(id),JSON.stringify(photo));
 return photo;
}
