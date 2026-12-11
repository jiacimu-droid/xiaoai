import {umbrellaClearance} from './lost-room.mjs';
import {insideLost,LOST,LOST_ORDER} from './lost-room.mjs';
import {roomBoom} from './room-camera.mjs';
import {UMBRELLA_CARD} from './umbrella-neighbors.mjs';

// Models for an original alcove on the surveyed hall tile, not a claim that
// either the stock station or a nearby facade already had this room.
export const LOST_CABINET_EYE=Object.freeze([140.83,1.91,19.31]);
export function buildLostRoom(T,scene,canvasSource=()=>globalThis.document?.createElement('canvas')){
 const room=new T.Group(),owned=[],materials=[];
 room.name='WestGateRainUmbrellaRoom';scene.add(room);room.visible=false;
 const {floor:f,west:x,east:X,front:z,back:Z,left:d,right:D,wall:t}=LOST;
 const mat=(color,other={})=>{const m=new T.MeshStandardMaterial({color,roughness:.74,...other});materials.push(m);return m;};
 const walnut=mat(0x5b4540),edged=mat(0xa5754c),dark=mat(0x27343b),paper=mat(0xf0d8ac),
  glass=mat(0xa9ced1,{opacity:.26,transparent:true,depthWrite:false}),blue=mat(0x346773,{side:T.DoubleSide}),
  brass=mat(0xc19257,{metalness:.24}),black=mat(0x28232b),moss=mat(0x49604d,{side:T.DoubleSide}),
  amber=mat(0xa56a4b,{side:T.DoubleSide}),
  inscription=mat(0xe1b269,{emissive:0x6b461c,emissiveIntensity:.30}),notice=mat(0xd9bb7e),white=mat(0xffe1a6,{emissive:0x574020,emissiveIntensity:.25});
 const boxGeo=new T.BoxGeometry(1,1,1), cyl=new T.CylinderGeometry(.5,.5,1,12);
 owned.push(boxGeo,cyl);
 const add=(to,geo,m,x,y,z,w,h,l)=>{
  const mesh=new T.Mesh(geo,m);mesh.scale.set(w,h,l);mesh.position.set(x,y,z);to.add(mesh);return mesh;
 };
 const box=(to,m,x,y,z,w,h,l)=>add(to,boxGeo,m,x,y,z,w,h,l);
 const screen=(cx,cz,width,depth)=>{
  box(room,walnut,cx,f+.37,cz,width,.74,depth);
  box(room,edged,cx,f+.74,cz,width,.05,depth);
  box(room,glass,cx,f+.97,cz,width*.97,.43,depth*.67);
  box(room,edged,cx,f+1.194,cz,width,.04,depth);
 };
 screen(x+t/2,(z+Z)/2,t,Z-z);screen(X-t/2,(z+Z)/2,t,Z-z);
 screen((x+X)/2,Z-t/2,X-x,t);screen((x+d)/2,z+t/2,d-x,t);screen((D+X)/2,z+t/2,X-D,t);
 for(const dock of [d-.052,D+.052]){
  box(room,edged,dock,f+.795,z+.063,.106,1.59,.13);
  box(room,white,dock,f+1.59,z+.04,.117,.16,.13);
 }
 box(room,dark,(d+D)/2,f+1.86,z+.06,1.78,.22,.075);
 for(const [i,w] of [.21,.39,.16,.29,.23].entries())box(room,notice,140.21+i*.237,f+1.853,z+.018,w*.66,.021,.008);
 // Cabinet open side faces the existing hall. Keep the front of the shelf
 // clear of the actual actor marks and the cabinet within its own collider.
 box(room,walnut,140.85,.98,22.113,3.87,1.37,.104);
 box(room,edged,140.85,1.70,21.98,3.88,.055,.44);
 box(room,edged,140.85,.50,21.98,3.88,.092,.44);
 const gate=box(room,glass,140.85,1.10,21.748,3.84,1.19,.037);
 const doorRim=box(room,edged,140.85,.52,21.742,3.84,.056,.062);
 for(const edge of [138.95,140.23,141.42,142.73])
  box(room,edged,edge,1.05,21.981,.070,1.20,.44);
 function line(to,m,points,diameter=.007){
  const geom=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z))),16,diameter,6,false);
  owned.push(geom);const n=new T.Mesh(geom,m);to.add(n);return n;
 }
 function sign(to,i,scale=1,ink=inscription){
  const g=new T.Group();g.scale.setScalar(scale);to.add(g);
  if(i===0)for(const y of [-.057,.006,.069])line(g,ink,[[-.11,y,0],[-.054,y+.020,0],[0,y-.018,0],[.057,y+.014,0],[.11,y,0]]);
  if(i===1)line(g,ink,[[.065,.085,0],[-.019,.082,0],[-.085,.017,0],[-.053,-.067,0],[.046,-.08,0],[.09,-.038,0],[-.012,-.022,0],[-.027,.036,0],[.065,.085,0]]);
  if(i===2){
   line(g,ink,[[0,-.095,0],[.002,-.015,0],[-.11,.029,0],[-.117,.071,0],[-.062,.093,0],[.002,.083,0],[.064,.099,0],[.12,.067,0],[.113,.025,0],[.002,-.015,0]]);
   line(g,ink,[[-.068,.063,0],[.002,-.011,0],[.069,.060,0]],.004);
  }
  return g;
 }
 for(let i=0;i<3;i++){
  const at=LOST.shelves[i],plaque=new T.Group();plaque.position.set(at,1.81,21.76);room.add(plaque);
  box(plaque,dark,0,0,.037,.43,.27,.052);sign(plaque,i);
  box(room,dark,at,.75,22.03,.71,.47,.042);
  box(room,brass,at,1.38,21.87,.24,.035,.072);
 }
 const pedal=box(room,brass,141.86,f+.025,20.82,.46,.024,.35);
 box(room,dark,141.86,f+.012,20.82,.51,.024,.40);
 const pad=box(room,mat(0xc5a37e),139.63,f+.012,20.84,.52,.026,.30);
 pad.receiveShadow=true;
 const tray=box(room,walnut,140.82,.715,21.53,.98,.062,.33);
 const under=box(room,edged,140.82,.668,21.61,1.01,.075,.34);
 for(const a of [140.41,141.24]){
  const brace=box(room,walnut,a,.56,21.627,.086,.31,.080);brace.rotation.x=.58;
 }
 const tagAxis=new T.Vector3(0,0,1);
 const tagFace=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI);
 const umbrellas=LOST_ORDER.map((slot,i)=>{
  const g=new T.Group();room.add(g);g.name='Umbrella_'+i;
  add(g,cyl,brass,0,.329,0,.025,.72,.025);
  const folds=new T.LatheGeometry([
   new T.Vector2(.009,.04),new T.Vector2(.031,.16),new T.Vector2(.054,.39),new T.Vector2(.042,.56),new T.Vector2(.026,.60),
  ],16);owned.push(folds);
  add(g,folds,[blue,moss,amber][i],0,0,0,1,1,1);
  for(let k=0;k<8;k++){
   const a=k*Math.PI/4;
   const angle=y=>a+(y-.06)*1.05;
   const levels=[[.045,.012],[.23,.038],[.43,.055],[.57,.036]];
   line(g,edged,levels.map(([y,r])=>[Math.sin(angle(y))*r,y,Math.cos(angle(y))*r]),.0019);
  }
  line(g,black,[[0,.64,0],[0,.755,0],[.032,.801,0],[.092,.791,0],[.11,.745,0],[.106,.712,0]],.014);
  const tag=new T.Group();tag.position.set(.039,.585,-.064);g.add(tag);g.userData.rainTag=tag;tag.rotation.y=Math.PI;
  box(tag,paper,0,0,.007,.185,.185,.014);sign(tag,slot,.65,dark).position.z=.017;
  return g;
 });
 // Repeated opaque cabinetry shares meshes by finish. Do not batch moving
 // doors, flags or glass: their transforms and transparent order are live.
 const fixed=new Map(),batches=[],live=new Set([gate,doorRim,pedal,tray,under]);
 const occluders=[];
 for(const o of room.children){
  if(o.geometry!==boxGeo||o.material.transparent||live.has(o))continue;
  // The opaque structure stays collidable for the lens even after batching.
  // These upright static boxes are source geometry; low floor trim cannot
  // cross the elevated character-to-eye ray and needs no camera work.
  const {x,y,z}=o.position,{x:w,y:h,z:l}=o.scale;
  if(y+h/2>f+1.10)
   occluders.push([x-w/2,y-h/2,z-l/2,x+w/2,y+h/2,z+l/2]);
  if(!fixed.has(o.material))fixed.set(o.material,[]);
  fixed.get(o.material).push(o);
 }
 for(const [m,parts] of fixed){
  if(parts.length<2)continue;
  const batch=new T.InstancedMesh(boxGeo,m,parts.length);
  for(const [i,part] of parts.entries()){
   part.updateMatrix();batch.setMatrixAt(i,part.matrix);room.remove(part);
  }
  batch.receiveShadow=parts.some(p=>p.receiveShadow);
  batch.instanceMatrix.needsUpdate=true;room.add(batch);batches.push(batch);
 }
 function frame(p,h,ready){
  room.visible=!!ready&&p.x>135.2&&p.x<146.2&&p.z>16.7&&p.z<24.8;
  if(!room.visible)return;
  gate.scale.y=h.open?.34:1;gate.position.y=h.open?1.771:1.10;
  const shake=Math.sin(h.rattle*59)*h.rattle*.106;
  gate.position.x=doorRim.position.x=140.85+shake;
  doorRim.position.y=h.open?1.555:.52;
  pedal.position.y=f+(h.open?.011:.031);
  const u=h.ratio*h.ratio*(3-2*h.ratio),current=h.count;
  tray.visible=under.visible=current<3;
  for(let i=0;i<umbrellas.length;i++){
   const o=umbrellas[i],slot=LOST_ORDER[i],dest=LOST.shelves[slot];
   o.visible=i<=current;
   if(i<current){o.position.set(dest,.577,21.968);o.rotation.set(0,0,.025);o.userData.rainTag.quaternion.copy(tagFace);continue;}
   if(i===current){
    const progress=h.slot===slot?u:0;
    const lateral=Math.min(1,progress/.66),inset=Math.max(0,(progress-.66)/.34);
    o.position.set(141.135+(dest-141.135)*lateral,.820+(.577-.820)*progress+.14*Math.sin(Math.PI*progress),21.519+.449*inset);
    o.rotation.set(0,0,1.52*(1-lateral)+.025*lateral);
    o.userData.rainTag.quaternion.setFromAxisAngle(tagAxis,-o.rotation.z+.07).multiply(tagFace);
   }
  }
 }
 // Slip is pinned to the inner face of the existing walnut doorway panel.
 const cardPoint=[139.28,.767,z+t+.004];
 let card=null,posted=false;
 function prepareCard(){
  if(card)return true;
  if(!T.CanvasTexture)return false;
  const sheet=canvasSource();
  if(!sheet)return false;
  sheet.width=512;sheet.height=320;
  const ink=sheet.getContext('2d');
  if(!ink)return false;
  ink.fillStyle='#f3dfb6';ink.fillRect(0,0,512,320);
  ink.strokeStyle='#977249';ink.lineWidth=2;ink.strokeRect(12,12,488,296);
  ink.fillStyle='#617550';ink.font='600 24px sans-serif';ink.fillText(UMBRELLA_CARD[0],37,56);
  ink.fillStyle='#332b27';ink.font='700 42px sans-serif';ink.fillText(UMBRELLA_CARD[1],37,132);
  ink.font='28px sans-serif';ink.fillText(UMBRELLA_CARD[2],37,186);
  ink.strokeStyle='#bea070';ink.beginPath();ink.moveTo(37,220);ink.lineTo(475,220);ink.stroke();
  ink.fillStyle='#5c4d42';ink.font='24px sans-serif';ink.fillText(UMBRELLA_CARD[3],347,265);
  ink.fillStyle='#aa773a';ink.beginPath();ink.arc(255,15,8,0,Math.PI*2);ink.fill();
  const map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
  const geo=new T.PlaneGeometry(.562,.35125);
  owned.push(geo);
  const material=mat(0xffffff,{map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.29});
  card=new T.Mesh(geo,material);card.name='WestHallUmbrellaNotice';card.position.set(...cardPoint);
  card.visible=false;room.add(card);return true;
 }
 function setCard(on){
  if(on===true&&!prepareCard())return false;
  posted=on===true;if(card)card.visible=posted;return true;
 }
 function cardLens(camera,view){
  if(!posted||!room.visible||!insideLost(view.player))return false;
  camera.position.set(139.30,1.15,20.64);
  camera.lookAt(...cardPoint);
  return true;
 }
 const finger=new T.Raycaster(),ndc=new T.Vector2(),hit=new T.Vector3();
 const facade=new T.Plane(new T.Vector3(0,0,1),-21.735);
 return {frame,prepareCard,setCard,cardLens,cardVisible:()=>posted&&room.visible,cameraBoom:roomBoom(occluders),pickSlot(camera,x,y){
  if(!room.visible||![x,y].every(n=>Number.isFinite(n)&&Math.abs(n)<=1)||
     LOST_CABINET_EYE.some((n,i)=>Math.abs(camera.position.getComponent(i)-n)>1e-4))return null;
  finger.setFromCamera(ndc.set(x,y),camera);
  if(!finger.ray.intersectPlane(facade,hit)||hit.y<.53||hit.y>1.98)return null;
  const slot=LOST.shelves.findIndex(cx=>Math.abs(cx-hit.x)<.535);
  return slot<0?null:slot;
 },lens(camera,view,s,tagOnly=false){
  if(!insideLost(view.player)||!s.inspected)return false;
  if(s.open&&!tagOnly){
   camera.position.set(...LOST_CABINET_EYE);camera.lookAt(140.83,1.76,21.92);
  }else{
   camera.position.set(140.55,1.13,20.68);camera.lookAt(140.55,.88,21.45);
  }
  return true;
 },dispose(){room.removeFromParent();card?.material.map.dispose();for(const b of batches)b.dispose();for(const g of owned)g.dispose();for(const m of materials)m.dispose();}};
}

// The loan counter shares the west-hall umbrellas' moss fabric, brass pole
// and dark bent grip. Only a distinct spare is borrowed; lost property stays.
export function buildLoanUmbrella(T,scene){
 const root=new T.Group(),top=new T.Group(),materials=[],geometries=[];
 root.name='WestHallLoanUmbrella';root.add(top);scene.add(root);root.visible=false;
 const mat=(color,extra={})=>{const m=new T.MeshStandardMaterial({color,roughness:.74,...extra});materials.push(m);return m;};
 const dark=mat(0x28232b),brass=mat(0xc19257,{metalness:.24}),fabric=[mat(0x49604d,{side:T.DoubleSide}),mat(0x536a56,{side:T.DoubleSide})];
 const radii=[.001,.15,.34,.54,.68],heights=[.195,.182,.145,.080,0],vertices=[],normals=[],indices=[];
 for(let r=0;r<radii.length;r++)for(let i=0;i<64;i++){
  const a=i*Math.PI/32,heavy=i%8===0;
  const rr=radii[r]*(heavy?1:.985),y=heights[r]+(heavy?0:.006)*r/4;
  vertices.push(Math.cos(a)*rr,y,Math.sin(a)*rr);
 }
 const g=new T.BufferGeometry();geometries.push(g);
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 for(let panel=0;panel<8;panel++){
  const start=indices.length;
  for(let r=0;r<radii.length-1;r++)for(let i=panel*8;i<(panel+1)*8;i++){
   const j=(i+1)%64,a=r*64+i,b=r*64+j,c=a+64,d=b+64;
   indices.push(a,b,c,b,d,c);
  }
  g.addGroup(start,indices.length-start,panel%2);
 }
 g.setIndex(indices);g.computeVertexNormals();
 const canopy=new T.Mesh(g,fabric);top.add(canopy);
 const pole=new T.CylinderGeometry(.012,.010,1,12);geometries.push(pole);
 const shaft=new T.Mesh(pole,brass);root.add(shaft);
 const handleGeo=new T.TorusGeometry(.043,.011,8,18,Math.PI*1.15);geometries.push(handleGeo);
 const handle=new T.Mesh(handleGeo,dark);handle.rotation.z=Math.PI;handle.position.set(.040,-.036,0);root.add(handle);
 const tip=new T.Mesh(pole,brass);tip.position.y=.21;tip.scale.set(.74,.063,.74);top.add(tip);
 const packed=new T.Group();packed.name='FoldedPublicLoanUmbrella';packed.visible=false;root.add(packed);
 const foldedGeo=new T.LatheGeometry([[.008,.005],[.012,.05],[.028,.17],[.046,.38],[.041,.55],[.028,.60]]
  .map(([r,y])=>new T.Vector2(r,y)),16);
 geometries.push(foldedGeo);packed.add(new T.Mesh(foldedGeo,fabric[0]));
 const packedPole=new T.Mesh(pole,brass);packedPole.scale.y=.69;packedPole.position.y=.345;packed.add(packedPole);
 const packedGrip=new T.Mesh(handleGeo,dark);packedGrip.position.set(.037,.715,0);packed.add(packedGrip);
 const strapGeo=new T.CylinderGeometry(.044,.043,.042,16);geometries.push(strapGeo);
 const strap=new T.Mesh(strapGeo,fabric[1]);strap.position.y=.405;packed.add(strap);
 const p=new T.Vector3(),hold=new T.Vector3(0,.715,0),offsetHand=new T.Vector3(),
  up=new T.Vector3(),outward=new T.Vector3(),worldHandle=new T.Vector3(),from=new T.Vector3(),offset=new T.Vector3(0,.195,0),center=new T.Vector3();
 let placement=null;
 function pose(kind){
  placement=kind;
  const open=kind==='open';
  packed.visible=!open;top.visible=shaft.visible=handle.visible=open;
 }
 function hide(){root.visible=false;placement=null;}
 function fold(kind,point,zAngle=0){
  root.position.set(point.x,point.y,point.z);root.rotation.set(0,0,zAngle);
  pose(kind);root.visible=true;
 }
 return {frame(player,grip,dt,shared=null){
  if(!player||!grip?.('player',p)||Math.hypot(player.x-p.x,player.z-p.z)>.76||p.y-player.y<.46||p.y-player.y>1.52){hide();return false;}
  const continuous=placement==='open'&&root.visible;
  root.rotation.set(0,0,0);
  if(continuous&&root.position.distanceToSquared(p)<.50)root.position.lerp(p,Math.min(1,Math.max(.18,dt*19)));
  else root.position.copy(p);
  // The cap stays above the head even as the existing walking rig swings.
  const h=(shared?.y??player.y)+2.10-root.position.y;
  const dx=shared?shared.x-root.position.x:(player.x-root.position.x)*.55;
  const dz=shared?shared.z-root.position.z:(player.z-root.position.z)*.55;
  // Don't swing the shaft unrealistically far from the animated palm.
  if(shared&&Math.hypot(dx,dz)>.96)return false;
  top.position.set(dx,h,dz);
  center.copy(root.position).add(top.position);
  from.copy(top.position).add(offset);
  shaft.position.copy(from).multiplyScalar(.5);shaft.scale.y=from.length();shaft.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP,from.normalize());
  pose('open');root.visible=true;return true;
 },carry(player,grip){
  if(!player||!grip?.('player',worldHandle)||
     ![player.x,player.y,player.z,worldHandle.x,worldHandle.y,worldHandle.z].every(Number.isFinite)){hide();return false;}
  const height=worldHandle.y-player.y;
  outward.set(worldHandle.x-player.x,0,worldHandle.z-player.z);
  if(height<.59||height>1.45||outward.lengthSq()<.01||outward.lengthSq()>.55){hide();return false;}
  // Tilt the tip away from the legs, a little more on low running poses.
  // Keep the grip fixed to the moving palm instead of dragging it with a lerp.
  const y=Math.min(.952,(height-.068)/hold.y);
  up.set(0,y,0).addScaledVector(outward.normalize(),-Math.sqrt(1-y*y));
  root.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP,up);
  offsetHand.copy(hold).applyQuaternion(root.quaternion);
  root.position.copy(worldHandle).sub(offsetHand);
  pose('hand');root.visible=true;return true;
 },park(point){fold('hook',point);},
  counter(){fold('counter',{x:141.2,y:.792,z:21.53},Math.PI/2);},
  hide,visible:()=>root.visible&&placement==='open',
  placement:()=>root.visible?placement:null,
  dry(q){return root.visible&&placement==='open'&&q&&q.y<root.position.y+top.position.y&&q.y>root.position.y-1.50&&
   umbrellaClearance(q.x,q.z,center);},
  dispose(){root.removeFromParent();geometries.forEach(o=>o.dispose());materials.forEach(o=>o.dispose());}};
}
