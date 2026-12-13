import {counterSample} from './mall-sample.mjs';
import {MALL,MALL_ATELIER,MALL_NAME,inMall,inMallAtelier,mallShelter} from './mall.mjs';

import {ATELIER_SWATCHES,atAtelierTable} from './neighborhood-economy.mjs';

export function buildMall(T,room,origin){
 const m=MALL,a=MALL_ATELIER,group=new T.Group(),roof=new T.Group(),geometry=new T.BoxGeometry(),materials=[],textures=[];
 group.name='RiversideDepartmentStore';
 group.add(roof);
 function material(color,options={}){
  const value=new T.MeshStandardMaterial({color,roughness:.76,...options});
  materials.push(value);return value;
 }
 const terrazzo=material(0xe2d6c6),plinth=material(0x6c666a),ink=material(0x2c2932),oak=material(0x785e56);
 const pearl=material(0xeee0d7),stucco=material(0xb59296),tiles=material(0xaf969c);
 const brass=material(0xb79a6f,{metalness:.28}),rose=material(0xad7482),linen=material(0xe0b8a7),lilac=material(0x746378);
 const blue=material(0x8997a0),glass=material(0xa2b8c2,{transparent:true,opacity:.30,depthWrite:false});
 const lit=material(0xffe2bb,{emissive:0xffca99,emissiveIntensity:.68}),green=material(0x66806e);
 function box(mat,x,y,z,w,h,d,parent=group){
  const mesh=new T.Mesh(geometry,mat);
  mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
 }
 function sign(words,x,y,z,width,height,angle=0,front=T.FrontSide){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#332a34';ctx.fillRect(0,0,512,128);
  ctx.strokeStyle='#b79a6f';ctx.strokeRect(7,7,498,114);
  ctx.font='48px "Noto Serif CJK SC", "Songti SC", serif';ctx.fillStyle='#fff0dc';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(words,256,66,460);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;textures.push(map);
  const mat=new T.MeshBasicMaterial({map,side:front});materials.push(mat);
  const plaque=box(mat,x,y,z,width,height,.012);plaque.rotation.y=angle;
 }
 box(plinth,-63.5,-.30,24,21,.62,20);
 box(terrazzo,-63.5,0,24,21,.10,20);
 box(terrazzo,-51.95,0,23,2.20,.10,4);
 box(ink,-63.5,4.65,24,21.3,.28,20.3,roof);
 for(const z of [14.11,33.89]){
  box(stucco,-63.5,2.28,z,21,4.56,.22);
  const side=z<20?1:-1;
  box(ink,-63.5,.18,z+side*.13,21,.23,.065);
  box(rose,-63.5,.62,z+side*.13,21,.64,.065);
  box(brass,-63.5,.96,z+side*.13,21,.04,.07);
  for(const x of [-71,-67,-59,-55]){
   box(oak,x,2.25,z+side*.16,.08,2.2,.14);
   box(brass,x+.24,1.92,z+side*.17,.23,.54,.09);
   box(lit,x+.24,1.92,z+side*.23,.11,.31,.06);
  }
 }
 for(const [lo,hi] of [[m.south,a.doorSouth],[a.doorNorth,m.north]])
  box(stucco,-73.89,2.28,(lo+hi)/2,.22,4.56,hi-lo);
 const aj=(a.doorSouth+a.doorNorth)/2;
 box(stucco,-73.89,3.48,aj,.22,2.16,a.doorNorth-a.doorSouth);
 for(const z of [a.doorSouth+.015,a.doorNorth-.015])box(oak,-73.92,1.16,z,.23,2.32,.14);
 box(brass,-73.90,2.34,aj,.23,.11,2.20);
 sign('织物工作室',-73.70,2.71,aj,1.76,.39,Math.PI/2);
 for(const z of [17.1,20.3,23.5,26.53]){
  box(rose,-73.75,1.20,z,.06,2.1,2.34);
  box(brass,-73.69,2.38,z,.06,.065,2.48);
  box(ink,-73.70,.28,z,.11,.21,2.48);
 }
 box(tiles,-62,.052,23,16,.006,3.95);
 for(const z of [21.02,24.98])box(brass,-62,.059,z,16,.012,.04);
 for(const x of [-67,-62,-57]){
  box(brass,x,4.02,23,.028,.72,.028);
  box(brass,x,3.65,23,.85,.03,.66);
  box(lit,x,3.60,23,.67,.085,.51);
 }
 for(const [lo,hi] of [[14,m.doorSouth],[m.doorNorth,34]]){
  const center=(lo+hi)/2;
  box(glass,-53.10,2.22,center,.12,4.2,hi-lo);
  box(ink,-53.08,3.99,center,.21,.2,hi-lo);
  for(let z=lo;z<=hi+.1;z+=1.75)box(brass,-53,2.22,z,.18,4.35,.115);
 }
 for(const z of [m.doorSouth,m.doorNorth])box(ink,-53.04,2.3,z,.28,4.6,.20);
 box(ink,-53.14,3.7,23,.30,1.24,4.05);
 box(brass,-52.65,3.26,23,1.70,.09,4.60);
 sign(MALL_NAME,-52.96,3.74,23,3.52,.89,Math.PI/2);
 for(const z of [17.2,20.1,26,30.8]){
  box(rose,-53.7,2.2,z,.025,2.46,1.34);
  box(linen,-53.63,2.30,z,.027,1.68,1.02);
 }
 for(const x of [-71,-67,-63,-59,-55]){
  box(brass,x,.057,24,.025,.006,19);
  box(lit,x,3.60,18.4,.46,.08,.46,roof);
  box(lit,x,3.60,29.6,.46,.08,.46,roof);
 }
 const parcels=[];
 for(const c of m.counters){
  box(ink,c.x,.51,c.z,4,1.02,1.28);
  box(brass,c.x,.99,c.z,4.03,.065,1.3);
  box(lit,c.x,.62,c.z,3.74,.045,1.29);
  sign(c.name,c.x,2.65,c.z,2.6,.63,c.id==='home'?Math.PI/2:0,T.DoubleSide);
  for(let i=0;i<5;i++){
   const x=c.x-1.50+i*.75;
   if(c.id==='fashion'){
    box(brass,x,1.26,c.z,.045,.50,.045);
    box([rose,lilac,linen,blue,green][i],x,1.50,c.z,.45,.36,.15).rotation.z=(i-2)*.1;
   }else if(c.id==='jewelry'){
    box(linen,x,1.06,c.z,.47,.10,.62);
    box(brass,x,1.23,c.z,.045,.27,.06).rotation.z=.48;
    box(lit,x+.058,1.26,c.z,.10,.10,.10).rotation.z=.48;
   }else{
    // Face the aisle on the east instead of queuing all five samples
    // behind the nearest one. Stay inside the unchanged counter footprint.
    const pos=c.x+[.06,1.22,.53,1.22,.06][i],z=c.z+[-.39,-.27,0,.27,.39][i];
    const height=[.39,.24,.51,.24,.39][i];
    parcels.push(box([blue,lilac,linen,rose,green][i],pos,1.0225+height/2,z,.27,height,.26));
    parcels.push(box(brass,pos,1.045+height,z,.31,.045,.30));
   }
  }
 }
 for(const [index,o] of m.displays.entries()){
  box(rose,o.x,.38,o.z,o.w,.76,o.d);
  box(brass,o.x,.18,o.z,o.w+.035,.035,o.d+.035);
  box(pearl,o.x,.79,o.z,o.w+.06,.10,o.d+.06);
  for(let n=0;n<4;n++){
   const x=o.x+(n-1.5)*.43,z=o.z+(n%2?.21:-.16);
   const mat=[lilac,linen,blue,green][(index+n)%4];
   box(mat,x,.95,z,.28,.23,.26).rotation.y=(n-1.5)*.20;
   box(brass,x,1.07,z,.31,.036,.28).rotation.y=(n-1.5)*.20;
  }
 }
 const annex=new T.Group();annex.name='WanderClothAtelier';group.add(annex);
 const ax=(a.west+a.east)/2,az=(a.south+a.north)/2;
 const maple=material(0x9a7055),wall=material(0xd6b8a9),base=material(0x9d776e);
 const studio=(mat,x,y,z,w,h,d)=>box(mat,x,y,z,w,h,d,annex);
 studio(plinth,ax,-.265,az,6,.53,6);studio(maple,ax,0,az,6,.10,6);
 const boxes=new Map(),pose=new T.Object3D();
 const batch=(mat,x,y,z,w,h,d)=>{const vals=boxes.get(mat)??[];vals.push([x,y,z,w,h,d]);boxes.set(mat,vals);};
 for(let k=1;k<12;k++)batch(oak,ax,.052,a.south+k*.5,5.96,.004,.013);
 for(const z of [a.south+.11,a.north-.11]){
  studio(wall,ax,1.52,z,6,3.04,.22);
  studio(base,ax,.43,z+(z<az?.12:-.12),5.80,.64,.055);
 }
 studio(wall,a.west+.11,1.52,az,.22,3.04,6);
 box(ink,ax,3.1,az,6.12,.16,6.12,roof);
 const swatchLamp=material(0xfff1df,{emissive:0xffe3ba,emissiveIntensity:.6});
 studio(swatchLamp,-78.8,2.95,28.6,.72,.055,.24);studio(lit,-76.5,2.95,28.6,.72,.055,.24);
 const [tx0,tx1,tz0,tz1]=a.table,tx=(tx0+tx1)/2,tz=(tz0+tz1)/2;
 const worktop=studio(maple,tx,.84,tz,tx1-tx0,.095,tz1-tz0);
 for(const x of [tx0+.12,tx1-.12])for(const z of [tz0+.10,tz1-.10])batch(oak,x,.45,z,.11,.73,.10);
 // Same sample meshes as before, with different weaves so the label
 // describes something visible, not just a different solid color.
 function clothMaterial(color,kind){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
  const ctx=canvas.getContext('2d');
  if(!ctx)return material(color);
  ctx.fillStyle='#ededed';ctx.fillRect(0,0,96,96);
  ctx.fillStyle=kind===2?'#f9f9f9':'#d4d4d4';
  for(let y=0;y<96;y+=kind===0?4:3){
   if(kind===2){ctx.fillRect(0,y,96,1);continue;}
   for(let x=0;x<96;x+=kind===3?8:6){
    const u=(x+(kind===1?y:kind===3&&y%2?4:0))%96;
    ctx.fillRect(u,y,Math.min(kind===3?4:3,96-u),1);
   }
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;textures.push(map);
  return material(color,{map,roughness:kind===2?.38:.93});
 }
 const clothMaterials=[0xede1cc,0x708372,0x89718f,0xb47c83].map(clothMaterial);
 const samplePieces=[],sampleLabels=[],sampleTargets=new Map();
 const clothRay=new T.Raycaster(),clothPointer=new T.Vector2();
 let pickedSamples=[],foldedSamples=[],phase=null;
 for(const [i,cloth] of clothMaterials.entries()){
  const x=tx-.83+i*.51;
  const sample=studio(cloth,x,.906,tz,.42,.032,.52);sample.rotation.y=(i-1.5)*.12;
  const label=studio(pearl,x-.10,.93,tz+.16,.11,.014,.062);
  samplePieces.push({sample,x});sampleLabels.push(label);
  sampleTargets.set(sample,ATELIER_SWATCHES[i].id);sampleTargets.set(label,ATELIER_SWATCHES[i].id);
 }
 // Move the existing tied parcel; there is only one instance, so it
 // cannot be on the counter and still in the same player's hand.
 const wrapped=new T.Group();wrapped.name='AtelierClothParcel';group.add(wrapped);wrapped.visible=false;
 box(linen,0,.043,0,.39,.086,.31,wrapped);
 box(brass,0,.092,0,.045,.015,.32,wrapped);box(brass,0,.092,0,.39,.015,.041,wrapped);
 for(const d of [-1,1])box(brass,d*.026,.102,0,.056,.015,.024,wrapped).rotation.z=d*.44;
 const loop=new T.TorusGeometry(.028,.006,6,12,Math.PI);
 const handle=new T.Mesh(loop,brass);handle.position.y=.098;wrapped.add(handle);
 const palm=new T.Vector3(),tilt=.94,carryScale=.76;
 const handleSide=.123*carryScale*Math.sin(tilt),handleHeight=.123*carryScale*Math.cos(tilt);
 const clerkCounter=m.counters.find(c=>c.id==='fashion');
 function frameCloth(player,atWorktop,grip){
  wrapped.visible=false;
  if(!group.visible||!inMall(player))return;
  if(phase==='closed'){
   if(inMallAtelier(player))return;
   wrapped.position.set(clerkCounter.x+.92,1.023,clerkCounter.z+.43);
   wrapped.rotation.set(0,-.21,0);wrapped.scale.setScalar(1);
  }else if(phase==='ready'&&atWorktop&&atAtelierTable(player)){
   wrapped.position.set(tx+.92,.892,tz-.29);
   wrapped.rotation.set(0,0,0);wrapped.scale.setScalar(1);
  }else if(phase==='ready'&&grip?.(palm)){
   const height=palm.y-player.y;
   if(![palm.x,palm.y,palm.z,player.yaw].every(Number.isFinite)||height<.51||height>1.45||
       Math.hypot(palm.x-player.x,palm.z-player.z)>.76)return;
   // Let the flat packet hang next to the leg, not horizontally through it.
   wrapped.rotation.set(0,player.yaw,0);wrapped.rotateZ(tilt);
   wrapped.scale.setScalar(carryScale);
   wrapped.position.set(palm.x+handleSide*Math.cos(player.yaw),palm.y-handleHeight,palm.z-handleSide*Math.sin(player.yaw));
  }else return;
  wrapped.visible=true;
 }
 
 studio(ink,tx+.84,.928,tz+.17,.35,.022,.035);
 const [sx0,sx1,sz0,sz1]=a.shelves,sx=(sx0+sx1)/2,sz=(sz0+sz1)/2;
 for(const z of [sz0+.055,sz1-.055])batch(oak,sx,1.09,z,.49,2.08,.10);
 for(let n=0;n<4;n++){
  const y=.34+n*.50;
  batch(maple,sx,y,sz,.51,.056,sz1-sz0);
  for(let j=0;j<5;j++)for(let k=0;k<2+(n+j)%3;k++)
   batch([green,blue,rose,lilac,linen][(n+j+k)%5],sx,y+.06+k*.053,sz0+.36+j*.59,.33,.046,.42);
 }
 for(const [mat,vals] of boxes){
  const mesh=new T.InstancedMesh(geometry,mat,vals.length);
  for(const [i,[x,y,z,w,h,d]] of vals.entries()){
   pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);
  }
  mesh.computeBoundingSphere();annex.add(mesh);
 }
 const frosted=material(0xa2b9b5,{emissive:0x7e9f9c,emissiveIntensity:.22});
 studio(oak,ax,1.75,a.north-.135,2.63,1.38,.064);studio(frosted,ax,1.75,a.north-.174,2.48,1.23,.019);
 for(const x of [ax-.82,ax,ax+.82])studio(brass,x,1.75,a.north-.191,.032,1.24,.017);
 studio(maple,ax,1.10,a.north-.17,2.71,.075,.16);
 const fill=new T.PointLight(0xffdbc4,17,8,2);fill.position.set(ax,2.65,az);group.add(fill);
 const lamp=new T.PointLight(0xffdecb,45,17,2);
 lamp.position.set(-62,3.4,23);group.add(lamp);
 const warm=new T.Color(0xffdbc4),cool=new T.Color(0xbbd9ff);
 const warmShade=new T.Color(0xfff1df),coolShade=new T.Color(0xe0edff);
 const sample=counterSample(T,group,parcels,lamp,room,origin);
 return {group,frameCloth,sample,pickCloth(camera,x,y){
  if(!group.visible||!annex.visible||phase==='ready'||phase==='closed'||!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>1||Math.abs(y)>1)return null;
  clothRay.setFromCamera(clothPointer.set(x,y),camera);
  const hit=clothRay.intersectObjects([worktop,...sampleTargets.keys()],false)[0];
  return sampleTargets.get(hit?.object)??null;
 },setAtelierLighting(tone){
  fill.color.copy(tone==='cool'?cool:warm);
  swatchLamp.color.copy(tone==='cool'?coolShade:warmShade);
  swatchLamp.emissive.copy(tone==='cool'?cool:warm);
 },setAtelierOrder(record){
  phase=record?.phase??null;
  pickedSamples=phase==='checked'?record.selected:[];
  foldedSamples=phase==='ready'||phase==='closed'?record.selected:[];
  wrapped.visible=false;
  const ids=ATELIER_SWATCHES.map(s=>s.id);
  for(const [i,{sample,x}] of samplePieces.entries()){
   const chosen=pickedSamples.includes(ids[i]);
   sample.position.set(x,.906+(chosen?.045:0),tz+(chosen?.17:0));
   sampleLabels[i].position.set(x-.10,chosen?.971:.93,tz+.16+(chosen?.17:0));
   sample.visible=sampleLabels[i].visible=!foldedSamples.includes(ids[i]);
  }
 },frame(player){
  group.visible=player.x<-35&&player.z>2&&player.z<53;
  const inside=inMall(player),atelier=inMallAtelier(player);
  const door=mallShelter(player,inside);
  roof.visible=!inside;lamp.visible=group.visible&&door>0&&!atelier;
  if(sample)sample.frame(player,45*door);else lamp.intensity=45*door;
  fill.visible=group.visible&&atelier;
  annex.visible=group.visible&&player.x<-63&&player.z>20&&player.z<38;
 },dispose(){
  sample?.dispose();group.removeFromParent();annex.traverse(o=>{if(o.isInstancedMesh)o.dispose();});geometry.dispose();loop.dispose();
  for(const mat of materials)mat.dispose();
  for(const map of textures)map.dispose();
 }};
}
