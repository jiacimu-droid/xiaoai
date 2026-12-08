import {RECORD as R,inRecordShop,RECORD_TRACKS,knownRecord} from './record-shop.mjs';

export function buildRecordShop(T){
 const g=new T.Group(),roof=new T.Group(),animated=new T.Group();
 g.name='RiverVinylListeningRoom';g.add(roof,animated);
 const box=new T.BoxGeometry(1,1,1),ring=new T.TorusGeometry(1,.016,5,36),disk=new T.CylinderGeometry(1,1,1,40);
 const materials=[],textures=[],instances=[];
 const m=(color,extra={})=>{const x=new T.MeshStandardMaterial({color,roughness:.83,...extra});materials.push(x);return x;};
 const dark=m(0x262f35),cypress=m(0x7a5948),cherry=m(0x93624e),cherry2=m(0x7e503b),paper=m(0xdccaa8),
  jade=m(0x405b56),ochre=m(0x92643e),black=m(0x161d24),silver=m(0xb4b8ae,{metalness:.45}),
  glass=m(0xbfe7e5,{transparent:true,opacity:.20,depthWrite:false,roughness:.35}),
  warm=m(0xffd6a4,{emissive:0xffc683,emissiveIntensity:.8}),
  aqua=m(0x64bfb5),dawn=m(0xe1a678),matGlow=m(0x64bfb5,{emissive:0x64bfb5,emissiveIntensity:.34});
 function part(mat,x,y,z,w,h,d,parent=g,geometry=box){
  const o=new T.Mesh(geometry,mat);o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o;
 }
 const {west:w,east:e,south:s,north:n,wall:b,doorWest:dw,doorEast:de,ceiling:h,floor:y}=R,cx=(w+e)/2,cz=(s+n)/2;
 const slab=(mat,x,X,z,Z,Y,H,parent=g)=>part(mat,(x+X)/2,(Y+H)/2,(z+Z)/2,X-x,H-Y,Z-z,parent);
 slab(cherry,w,e,s,n,y+.003,y+.027);
 for(let x=w+.16,i=0;x<e-.1;x+=.32,i++)part(i%3?cherry:cherry2,x,y+.031,cz,.314,.004,n-s-.11);
 slab(dark,w,e,n-b,n,y,h);slab(jade,w,w+b,s,n,y,h);slab(jade,e-b,e,s,n,y,h);
 for(const [a,c] of [[w,dw],[de,e]]){
  slab(jade,a,c,s,s+b,y,.70);slab(glass,a,c,s+.025,s+.061,.70,2.17);
  slab(dark,a,c,s,s+b,2.17,h);
  for(let x=a+.12;x<c;x+=.52)part(cypress,x,1.43,s+.005,.039,1.45,.11);
  for(const z of [.71,1.08,2.16])part(cypress,(a+c)/2,z,s,c-a,.046,.123);
 }
 slab(dark,dw,de,s,s+b,2.20,h);
 for(const x of [dw,de])part(cypress,x,1.20,s,.071,2.24,.16);
 slab(dark,w-.065,e+.065,s-.68,n+.069,h-.06,h+.11,roof);
 slab(cherry,w-.12,e+.12,s-.73,s-.63,h-.115,h+.115,roof);
 part(warm,cx,2.59,s-.55,4.35,.056,.043,roof);
 for(const x of [w+.54,e-.54]){
  part(dark,x,2.66,cz,.055,.22,.055);
  part(warm,x,2.53,cz,.17,.054,2.47);
 }
 function poster(text,sky,ink,x,y,z,w,h,kind){
  if(typeof document!=='object')return null;
  const c=document.createElement('canvas');c.width=280;c.height=kind==='sign'?76:280;
  const paint=c.getContext('2d');if(!paint)return null;
  paint.fillStyle=sky;paint.fillRect(0,0,c.width,c.height);paint.textAlign='center';paint.fillStyle=ink;
  if(kind==='sign'){
   paint.font='bold 39px sans-serif';paint.fillText(text,140,53);
  }else{
   paint.beginPath();paint.arc(140,101,57,0,2*Math.PI);paint.fill();
   paint.strokeStyle=sky;paint.lineWidth=5;
   for(let j=0;j<5;j++){paint.beginPath();paint.moveTo(92,84+j*12);paint.quadraticCurveTo(145,64+j*12,189,84+j*12);paint.stroke();}
   paint.font='bold 35px sans-serif';paint.fillText(text,140,225);
   paint.font='14px sans-serif';paint.fillText('RIVER RECORDS  /  33 RPM',140,249);
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;textures.push(tex);
  return part(m(0xffffff,{map:tex,emissive:0x24251d,emissiveIntensity:.12}),x,y,z,w,h,.015);
 }
 poster('河 畔 唱 片 铺','#e4d2b1','#365956',cx,2.56,s-.70,2.73,.46,'sign');
 const [left,desk,right]=R.furniture;
 for(const p of [left,right]){
  const [x,a,z,c]=p;
  for(const H of [.27,.62,1.02])slab(cypress,x,a,z,c,H,H+.055);
  for(let i=0;i<15;i++){
   const q=z+.125+i*(c-z-.24)/15;
   part([aqua,paper,ochre,dawn,jade,dark][i%6],(x+a)/2,.812,q,.31,.295,.048);
  }
  for(const Z of [z+.02,c-.02])part(dark,(x+a)/2,.60,Z,a-x,1.13,.046);
 }
 slab(cherry,...desk,.80,.908);
 for(const x of [desk[0]+.14,desk[1]-.14])part(dark,x,.438,39.69,.16,.792,.70);
 const tx=-46.95,tz=39.75;
 part(dark,tx,.958,tz,1.02,.10,.62);
 part(silver,tx,.989,tz,.89,.031,.565);
 const vinyl=part(black,tx-.12,1.019,tz,.245,.022,.245,animated,disk);
 const label=part(matGlow,tx-.12,1.031,tz,.080,.004,.080,animated,disk);
 const spindle=part(silver,tx-.12,1.039,tz,.009,.024,.009,animated,disk);
 const radius=part(paper,tx-.12+.061,1.034,tz,.024,.005,.010,animated);
 for(const r of [.126,.163,.196,.224]){
  const line=part(dark,tx-.12,1.032,tz,r,r,1,animated,ring);line.rotation.x=-Math.PI/2;
 }
 const arm=new T.Group();animated.add(arm);arm.position.set(tx+.324,1.081,tz+.10);
 part(silver,-.152,0,0,.31,.013,.014,arm);part(black,-.316,0,0,.041,.021,.036,arm);
 part(dark,tx+.324,1.020,tz+.10,.098,.052,.098,animated,disk);
 const sleeves=[
  poster('河面微光','#24444a','#86cbc5',-48.00,1.28,40.095,.55,.55,'record'),
  poster('末班之前','#543d3e','#e9b689',-45.77,1.28,40.095,.55,.55,'record'),
 ];
 for(const x of [-48.09,-45.70]){
  part(dark,x,1.05,39.71,.24,.295,.27);
  for(const [yy,r] of [[1.108,.072],[1.016,.038]]){
   const speaker=part(silver,x,yy,39.56,r,.021,r,g,disk);speaker.rotation.x=Math.PI/2;
  }
 }
 for(const [q,mat] of [[R.points.deck,aqua],[R.points.guest,dawn]]){
  part(mat,q.x,.084,q.z,.77,.012,.56);
  part(dark,q.x,.091,q.z,.68,.008,.45);
 }
 const lamp=new T.PointLight(0xffce93,11,5.4,2);lamp.position.set(cx,2.29,cz);g.add(lamp);
 for(const parent of [g,roof]){
  const buckets=new Map();
  for(const item of [...parent.children]){
   if(!item.isMesh||item.material.transparent)continue;
   const key=item.geometry.uuid+':'+item.material.uuid;
   if(!buckets.has(key))buckets.set(key,[]);
   buckets.get(key).push(item);
  }
  for(const list of buckets.values())if(list.length>1){
   const im=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);
   list.forEach((o,i)=>{o.updateMatrix();im.setMatrixAt(i,o.matrix);o.removeFromParent();});
   im.computeBoundingSphere();parent.add(im);instances.push(im);
  }
 }
 return {group:g,frame(p,clock,last,beatCue=false){
  g.visible=p.x>-74&&p.x<-23&&p.z>10&&p.z<60;
  lamp.visible=inRecordShop(p);roof.visible=!inRecordShop(p,-.065);
  const key=clock?.track??last,angle=(clock?.elapsed??0)*Math.PI*2*33/60;
  radius.position.set(tx-.12+.061*Math.cos(angle),1.034,tz+.061*Math.sin(angle));vinyl.rotation.y=angle;
  arm.rotation.y=clock?.track?-.29+clock.fraction*.22:-1.16;
  matGlow.color.setHex(knownRecord(key)?RECORD_TRACKS[key].color:0x596e65);
  matGlow.emissive.copy(matGlow.color);matGlow.emissiveIntensity=beatCue ? .78 : .34;lamp.intensity=clock?14:11;
 },dispose(){
   g.removeFromParent();instances.forEach(o=>o.dispose());[box,ring,disk].forEach(o=>o.dispose());
   textures.forEach(t=>t.dispose());materials.forEach(a=>a.dispose());
 }};
}
