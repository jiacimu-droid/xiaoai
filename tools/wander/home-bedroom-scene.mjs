import {buildWallPhoto,LOUNGE_FRAME_POINT} from './home-wall-photo.mjs';
import {BEDROOM as B,HOME_LOUNGE as L,inBedroom,inHomeLounge} from './home-bedroom.mjs';
import {inHome} from './home-room.mjs';
import {cabinetCenter,drawerPose} from './bedroom-decor.mjs';
import {GIFT_STYLES,giftStyles} from './bedside-gift.mjs';
import {buildGiftLamp} from './bedside-gift-scene.mjs';
import {buildWindowRain} from './bedroom-window-rain.mjs';
import {WINDOW,bedroomWindowShot,curtainShape,windowLight} from './bedroom-window.mjs';
import {LOUNGE_LIGHTS,LOUNGE_ROCKER,isLoungeLightMode} from './lounge-light.mjs';
import {buildLoungeBook} from './lounge-book-scene.mjs';
import {BOOK_POINT} from './lounge-book.mjs';

export function buildBedroom(T){
 const group=new T.Group(),roof=new T.Group(),cabinet=new T.Group(),yourBed=new T.Group(),mateBed=new T.Group();
 yourBed.name='PlayerBed';mateBed.name='CompanionBed';group.add(yourBed,mateBed);
 group.name='RiverBedroom';roof.name='BedroomRoof';cabinet.name='MoveableBedsideCabinet';group.add(roof,cabinet);
 const box=new T.BoxGeometry(1,1,1),soft=new T.SphereGeometry(.5,16,8),mats=[];
 const mat=(color,e={})=>{const m=new T.MeshStandardMaterial({color,roughness:.82,...e});mats.push(m);return m;};
 const oak=mat(0xa78260,{roughness:.65}),walnut=mat(0x705744,{roughness:.73}),larch=mat(0xcda88e),
  white=mat(0xeee5d4),linen=mat(0xf3eee5,{roughness:.97}),
  indigo=mat(0x507587,{roughness:.96}),sage=mat(0x889e86,{roughness:.95}),thread=mat(0xd9c7a5),rust=mat(0x9d5a50),
  roofColor=mat(0x48595c),fabric=mat(0xe6d5bb,{side:T.DoubleSide,emissive:0x675039,emissiveIntensity:.10}),
  pane=mat(0xb0cdde,{transparent:true,opacity:.12,depthWrite:false,roughness:.29,side:T.DoubleSide}),
  cord=mat(0xa27854),
  brass=mat(0xbc995d),leaf=mat(0x638b63),wool=mat(0x7a6a5e),paper=mat(0xf1d9af,{emissive:0xffcf8c,emissiveIntensity:.12});
 const paints=[mat(0xb29476),mat(0xb89a7c),mat(0xb59779)];
 function part(m,x,y,z,sx,sy,sz,parent=group,geometry=box){
  const o=new T.Mesh(geometry,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);return o;
 }
 const rectangle=(m,a,b,c,d,lo,hi,parent=group)=>part(m,(a+b)/2,(lo+hi)/2,(c+d)/2,b-a,hi-lo,d-c,parent);
 const {west:w,east:e,south:s,north:n,floor:y,wall:t}=B,mx=(w+e)/2,mz=(s+n)/2,ceiling=2.5;
 rectangle(walnut,w-.07,e+.07,s-.05,n+.05,y-.22,y-.014);
 for(let k=0;k<18;k++){
  const from=w+(e-w)*k/18,to=w+(e-w)*(k+1)/18;
  rectangle(paints[k%3],from+.001,to-.001,s,n,y-.013,y);
 }
 for(const x of [w+.21,e-.27])for(const z of [s+.30,n-.30])
  part(walnut,x,-.68,z,.27,1.23,.27);
 function timberWall(a,b,z){
  rectangle(white,a,b,z,z+t,y,ceiling);
  part(walnut,(a+b)/2,y+.56,z+t/2,b-a,.065,t+.028);
  part(oak,(a+b)/2,y+.26,z+t/2,b-a,.48,t+.012);
 }
 timberWall(w,e,s);
 const [loungeLeft,loungeRight]=L.opening;
 timberWall(w,loungeLeft,n-t);timberWall(loungeRight,e,n-t);
 rectangle(walnut,loungeLeft,loungeRight,n-t,n,2.18,ceiling);
 part(larch,(loungeLeft+loungeRight)/2,y+.008,n-t/2,loungeRight-loungeLeft-.065,.016,t+.070);
 rectangle(white,e-t,e,s,n,y,.94);
 rectangle(white,e-t,e,s,n,2.07,ceiling);
 rectangle(white,e-t,e,s,s+.72,.94,2.07);rectangle(white,e-t,e,n-.72,n,.94,2.07);
 const windowGroup=new T.Group();windowGroup.name='EastBedroomWindow';group.add(windowGroup);
 const paneMesh=part(pane,e-t*.29,1.505,mz,.011,1.108,WINDOW.right-WINDOW.left,windowGroup);
 paneMesh.name='TransparentBedroomPane';
 part(brass,e-.125,2.081,mz,.032,.026,WINDOW.right-WINDOW.left+.07,windowGroup);
 const panels=[],segments=36;
 for(const side of [1,-1]){
  const geo=new T.BufferGeometry(),points=new Float32Array((segments+1)*2*3),indices=[];
  for(let i=0;i<segments;i++){const j=i*2;indices.push(j,j+2,j+1,j+1,j+2,j+3);}
  const attr=new T.BufferAttribute(points,3);attr.setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',attr);geo.setIndex(indices);
  const mesh=new T.Mesh(geo,fabric);mesh.name=side===1?'LinenCurtainLeft':'LinenCurtainRight';
  mesh.frustumCulled=false;windowGroup.add(mesh);
  const pull=part(cord,e-.185,1.49,mz,.036,.135,.034,windowGroup,soft);
  panels.push({side,geo,attr,pull});
 }
 const beam=new T.SpotLight(0xffe9c5,0,5.8,.74,.94,1.65);beam.name='BedroomWindowLight';
 beam.position.set(e-.17,1.73,mz);beam.target.position.set(e-3.62,.94,mz-.12);
 windowGroup.add(beam,beam.target);
 let lastOpening=-1,windowRain=null;
 function windowFrame(opening,keyI,keyColor,inside){
  if(opening!==lastOpening){
   for(const {side,geo,attr,pull} of panels){
    for(let i=0;i<=segments;i++)for(let j=0;j<2;j++)attr.setXYZ(i*2+j,...curtainShape(opening,side,i/segments,j));
    attr.needsUpdate=true;geo.computeVertexNormals();
    const tip=curtainShape(opening,side,1,.47);
    pull.position.set(tip[0]-.018,tip[1],tip[2]-side*.033);
   }
   lastOpening=opening;
  }
  const lighting=windowLight(opening,keyI);
  pane.opacity=lighting.glassOpacity;
  // Closed linen still scatters exterior daylight. Keep the explicit
  // open beam, but allow a soft reveal without falsely opening the curtains.
  const day=Number.isFinite(keyI)?Math.min(1,Math.max(0,(keyI-.72)/1.40)):0;
  beam.visible=inside;beam.intensity=inside?lighting.strength+day*(1-opening)*1.7:0;
  if(keyColor?.isColor){beam.color.copy(keyColor);fabric.emissive.copy(keyColor).multiplyScalar(.19);}
 }

 for(let i=0;i<9;i++)part(walnut,e-t-.012,1.51,s+.72+i*(n-s-1.44)/8,.063,1.16,.025);
 for(const hy of [.94,1.32,1.70,2.08])part(walnut,e-t-.012,hy,mz,.063,.033,n-s-1.40);
 for(const z of [s+.06,n-.06])for(const x of [w+.06,e-.06])part(walnut,x,1.25,z,.16,2.50,.16);
 for(const sign of [-1,1]){
  const o=part(roofColor,mx,2.75,mz+sign*(n-s)*.27,e-w+.28,.13,(n-s)*.60,roof);
  o.rotation.x=sign*.20;
 }
 for(const [a,b,c,d] of [B.footSouth,B.footNorth]){
  const south=c===B.footSouth[2],bed=south?yourBed:mateBed;
  const bx=(a+b)/2,bz=(c+d)/2,color=south?indigo:sage;
  rectangle(walnut,a,b,c,d,.22,.35,bed);
  for(const x of [a+.13,b-.13])for(const z of [c+.11,d-.11])part(walnut,x,.14,z,.16,.21,.15,bed);
  rectangle(linen,a+.08,b-.07,c+.055,d-.055,.34,B.bedTop,bed);
  part(oak,b-.035,.60,bz,.14,.64,d-c+.03,bed);
  part(linen,b-.32,B.bedTop+.052,bz,.47,.14,d-c-.26,bed,soft);
  rectangle(color,a+.11,b-.62,c+.065,d-.065,B.bedTop-.008,B.bedTop+.025,bed);
  for(const x of [a+.22,a+.29,b-.72])part(thread,x,B.bedTop+.027,bz,.014,.006,d-c-.14,bed);
  for(const z of [c+.074,d-.074])part(color,bx-.22,B.bedTop-.046,z,b-a-.56,.13,.036,bed);
 }
 part(wool,-37.42,y+.007,10.45,1.83,.012,1.17);
 for(const z of [9.94,10.96])part(thread,-37.42,y+.014,z,1.81,.005,.034);
 for(const x of [-38.27,-36.57])part(thread,x,y+.015,10.45,.038,.006,1.12);
 // A real chest with a drawer and a little paper lamp; one object, two legal positions.
 part(walnut,0,.208,0,.51,.24,.44,cabinet);part(oak,0,.552,0,.57,.065,.48,cabinet);
 for(const x of [-.194,.194])for(const z of [-.18,.18])part(walnut,x,.085,z,.08,.12,.083,cabinet);
 for(const z of [-.20,.20])part(walnut,.005,.432,z,.53,.16,.036,cabinet);
 part(walnut,.239,.433,0,.035,.164,.372,cabinet);
 part(larch,-.254,.23,0,.021,.16,.36,cabinet);part(brass,-.276,.23,0,.033,.030,.11,cabinet);
 const drawer=new T.Group();drawer.name='MovingWoodenDrawer';cabinet.add(drawer);
 part(larch,-.254,.420,0,.021,.154,.362,drawer);
 part(brass,-.276,.417,0,.033,.030,.11,drawer);
 part(oak,-.082,.343,0,.335,.022,.34,drawer);
 for(const z of [-.16,.16])part(larch,-.082,.376,z,.335,.057,.016,drawer);
 part(larch,.078,.376,0,.017,.057,.34,drawer);
 const vase=new T.Group();vase.name='CeladonKeepsake';cabinet.add(vase);
 const vaseMouth=new T.Object3D();vaseMouth.position.y=.108;vase.add(vaseMouth);
 const ceramic=mat(0x7da190,{roughness:.31,metalness:.04}),lip=mat(0xd6c39e,{roughness:.44});
 const pot=new T.LatheGeometry([[.027,0],[.036,.012],[.045,.042],[.043,.068],[.033,.084],
  [.021,.095],[.023,.106],[.015,.108],[.014,.098],[.022,.088],[.030,.068],[.028,.036],[0,.020]]
  .map(([r,h])=>new T.Vector2(r,h)),20);
 part(ceramic,0,0,0,1,1,1,vase,pot);
 part(lip,0,.014,0,.063,.010,.063,vase,soft);
 for(const [x,z] of [[-.018,.016],[.021,-.014],[-.027,-.010]])
  part(white,x,.059,z,.012,.010,.012,vase,soft);
 const originalLamp=new T.Group();
 originalLamp.name='OriginalPaperLamp';cabinet.add(originalLamp);
 part(walnut,0,.607,0,.20,.035,.18,originalLamp);part(paper,0,.746,0,.23,.25,.22,originalLamp,soft);
 for(const z of [-.098,.098])part(walnut,0,.748,z,.012,.26,.011,originalLamp);
 const gifts=new Map(giftStyles.map(style=>{
  const lamp=buildGiftLamp(T,style);lamp.group.visible=false;
  lamp.group.position.set(0,.5845,-.012);cabinet.add(lamp.group);
  return [style,lamp];
 }));
 // Batch repeated wood, floorboards and paper without changing geometry.
 // The cabinet is its own batch space, so moving it never rebuilds the room.
 const instances=[];
 for(const parent of [group,roof,cabinet,originalLamp,yourBed,mateBed]){
  const batches=new Map();
  for(const mesh of [...parent.children]){
   if(!mesh.isMesh)continue;
   const key=mesh.geometry.uuid+':'+mesh.material.uuid;
   if(!batches.has(key))batches.set(key,[]);batches.get(key).push(mesh);
  }
  for(const copies of batches.values()){
   if(copies.length<2)continue;
   const first=copies[0],b=new T.InstancedMesh(first.geometry,first.material,copies.length);
   copies.forEach((mesh,i)=>{mesh.updateMatrix();b.setMatrixAt(i,mesh.matrix);mesh.removeFromParent();});
   b.computeBoundingSphere();instances.push(b);parent.add(b);
  }
 }
 const ceilingPanel=addCeiling(T,group,mats,B,2.42);
 const contact=addBedroomContact(T,group,B);
 // One small radius, non-shadow-casting bounce for character faces and dark
 // cloth. It is visible only inside the bedroom, not to adjacent rooms.
 const roomBounce=new T.PointLight(0xffedd8,2.5,4.9,2);
 roomBounce.name='BedroomDiffuseBounce';roomBounce.position.set(-36.85,2.20,mz);
 roomBounce.visible=false;group.add(roomBounce);
 const lounge=buildHomeLounge(T);group.add(lounge.group);
 const rocker=new T.Group();rocker.name='LoungeWallSwitch';group.add(rocker);
 const [sx,sy,sz]=LOUNGE_ROCKER.point;
 part(walnut,sx,sy,sz-.009,.138,.188,.026,rocker);
 const paddle=part(linen,sx,sy,sz+.008,.083,.124,.021,rocker);
 // The spring surface changes angle with the existing three lighting states.
 const paintMode=mode=>{paddle.rotation.x=mode==='off'?-.19:mode==='reading'?.20:0;};
 const glow=new T.PointLight(0xffd6ab,.95,2.8,2);glow.position.set(-.07,.82,0);cabinet.add(glow);
 function setGift(record){
  const installed=record?.spot==='cabinet'&&gifts.has(record.style);
  originalLamp.visible=!installed;
  for(const [style,lamp] of gifts){
   lamp.group.visible=installed&&style===record.style;lamp.light(lamp.group.visible&&record.lit);
  }
  glow.color.setHex(installed?GIFT_STYLES[record.style].glow:0xffd6ab);
  glow.intensity=installed?(record.lit?1.15:0):.95;
 }
 function set(slot){const c=cabinetCenter(slot);if(c)cabinet.position.set(c[0],0,c[1]);}
 set('south');
 let bedRay=null;
 function pickRoomPart(camera,x,y,target){
  if(!group.visible||!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>1||Math.abs(y)>1)return false;
  bedRay??=new T.Raycaster();
  bedRay.setFromCamera({x,y},camera);
  // First visible bedroom surface wins. A wall, cabinet or the other bed
  // cannot be clicked through. No raycasting during the render loop.
  for(const hit of bedRay.intersectObject(group,true)){
   let own=false,visible=true;
   for(let obj=hit.object;obj;obj=obj.parent){
    if(!obj.visible){visible=false;break;}
    if(obj===target)own=true;
    if(obj===group)break;
   }
   if(visible)return own;
  }
  return false;
 }
 return {group,vaseMouth,loungePhoto:lounge.photo,setLoungeLight(mode){
  if(!isLoungeLightMode(mode))return;
  lounge.setLight(mode);paintMode(mode);
 },loungeLampObservation:lounge.lampObservation,loungeBook:lounge.book,loungeBookObservation:lounge.bookObservation,
 pickOwnBed:(camera,x,y)=>pickRoomPart(camera,x,y,yourBed),
 pickLoungeSwitch:(camera,x,y)=>pickRoomPart(camera,x,y,rocker),windowObservation(){
  if(!group.visible||!Number.isFinite(lastOpening)||lastOpening<0)return null;
  return {point:[WINDOW.east-.30,1.50,WINDOW.middle],
   curtain:lastOpening<.04?'closed':lastOpening>=.96?'open':'partial'};
 },surfaces:{floor:[...paints,...lounge.surfaces.floor],wall:[white,...lounge.surfaces.wall]},set,setGift,frame(player,ornament=false,run=null,opening=0,tone={},wet=false,dt=0){
  const p=drawerPose(ornament,run);
  drawer.position.x=-p.pull;vase.position.set(p.x,p.y,p.z);vaseMouth.visible=ornament&&!run;
  group.visible=player.x>-57&&player.x<-27&&player.z>-1&&player.z<29;
  lounge.frame(player);
  roof.visible=!(inBedroom(player,.02)||inHome(player,.02)||inHomeLounge(player,.02));
  const inThisRoom=group.visible&&inBedroom(player,.02);
  glow.visible=inThisRoom&&glow.intensity>0;
  roomBounce.visible=inThisRoom;
  roomBounce.intensity=Number.isFinite(tone.keyI)?1.42+Math.min(1,Math.max(0,(tone.keyI-.72)/1.40))*.94:1.65;
  windowFrame(opening,tone.keyI,tone.key,inThisRoom);
  if(wet&&inThisRoom&&opening>.04&&!windowRain){
   windowRain=buildWindowRain(T);windowGroup.add(windowRain.mesh);
  }
  windowRain?.frame({wet,opening,inside:inThisRoom,dt});
 },lens(camera){
  const {x,z}=cabinet.position;camera.position.set(x-.90,1.08,z+.51);
  camera.lookAt(x-.096,.57,z+.053);
 },bouquetLens(camera){
  const {x,z}=cabinet.position;camera.position.set(x-.70,1.12,z+.58);camera.lookAt(x,.80,z+.12);
 },windowLens(camera,view,side){
  const shot=bedroomWindowShot(view,side);if(!shot)return false;
  camera.position.set(...shot.eye);camera.lookAt(...shot.aim);return true;
 },dispose(){group.removeFromParent();lounge.dispose();windowRain?.dispose();ceilingPanel.dispose();for(const p of panels)p.geo.dispose();gifts.forEach(g=>g.dispose());glow.dispose();beam.dispose();roomBounce.dispose();contact.dispose();instances.forEach(b=>b.dispose());box.dispose();soft.dispose();pot.dispose();mats.forEach(m=>m.dispose());}};
}

// Original modular scenery sharing the cabin's scale and materials. The
// open center is actual clear floor: outlines and seats are not decals.
export function buildHomeLounge(T){
 const group=new T.Group(),roof=new T.Group(),upper=new T.Group();
 group.name='RiverHomeLounge';roof.name='LoungeRoof';upper.name='LoungeUpperShell';group.add(roof,upper);
 const box=new T.BoxGeometry(1,1,1),round=new T.SphereGeometry(.5,12,8),cyl=new T.CylinderGeometry(.47,.5,1,12),mats=[],batches=new Map();
 const m=(color,opts={})=>{const value=new T.MeshStandardMaterial({color,roughness:.83,...opts});mats.push(value);return value;};
 const wood=m(0xa7815e),dark=m(0x594335),cream=m(0xe8ddc7),slate=m(0x4d6164),
  boards=[m(0xb89a7b),m(0xbca080),m(0xb49678)],woven=m(0xb4a28b),seam=m(0xd2bf9d),
  sage=m(0x788c79),indigo=m(0x4d6370),clay=m(0xb4816c),leaf=m(0x627e61),
  paper=m(0xf3dcb4,{emissive:0xe7aa66,emissiveIntensity:.23}),
  pane=m(0xcbe2df,{transparent:true,opacity:.14,roughness:.24,depthWrite:false});
 const p=(mat,x,y,z,a,b,c,parent=group,g=box,rx=0,ry=0,rz=0)=>{
  const key=parent.uuid+':'+g.uuid+':'+mat.uuid;
  if(!batches.has(key))batches.set(key,{parent,g,mat,v:[]});
  batches.get(key).v.push([x,y,z,a,b,c,rx,ry,rz]);
 };
 const rect=(mat,a,b,c,d,lo,hi,parent=group)=>
  p(mat,(a+b)/2,(lo+hi)/2,(c+d)/2,b-a,hi-lo,d-c,parent);
 const {west:w,east:e,south:s,north:n,floor:y,wall:t}=L,mx=(w+e)/2,mz=(s+n)/2;
 rect(dark,w,e,s,n,y-.25,y-.014);
 for(let i=0;i<24;i++)rect(boards[i%3],w+(e-w)*i/24+.002,w+(e-w)*(i+1)/24-.002,s+.002,n-.002,y-.014,y);
 // Overhang is on visible timber piers, above the water and outside the walking floor.
 for(const x of [w+.24,e-.22])for(const z of [s+.38,mz,n-.29])p(dark,x,-.53,z,.27,1.18,.27);
 const sideGlass=(x)=>p(pane,x,1.535,mz,.024,1.25,n-s-.55);
 for(const x of [w+t*.5,e-t*.5]){
  p(cream,x,y+.32,mz,t,.64,n-s);
  p(wood,x,y+.66,mz,t+.07,.065,n-s);
  p(slate,x,y+2.265,mz,t+.035,.14,n-s,upper);
  sideGlass(x);
  for(const z of [s+.20,mz,n-.20])p(dark,x,1.56,z,.105,1.78,.095,upper);
 }
 p(cream,mx,y+.32,n-t*.5,e-w,.64,t);
 p(wood,mx,y+.66,n-t*.5,e-w,.065,t+.07);
 p(cream,mx,1.53,n-t*.5,e-w,1.72,t,upper);
 for(const x of [w+.10,e-.10])p(dark,x,1.25,n-.093,.18,2.5,.18,upper);
 for(const sign of [-1,1])p(slate,mx,2.78,mz+sign*(n-s)*.25,e-w+.36,.112,(n-s)*.56,roof,box,sign*.22);
 p(dark,mx,3.10,mz,e-w+.38,.14,.15,roof);
 // A long sofa facing a broad low table; leave a complete walking ring.
 const [sa,sb,sc,sd]=L.sofa;
 rect(dark,sa,sb,sc,sd,.24,.34);
 for(const x of [sa+.11,sb-.13])for(const z of [sc+.17,sd-.17])p(dark,x,.14,z,.11,.23,.11);
 for(let i=0;i<3;i++){
  const z=sc+.41+i*(sd-sc-.82)/2;
  p(sage,sa+.61,.426,z,.80,.19,.69,group,round);
  p(indigo,sa+.30,.69,z,.34,.53,.64,group,round,0,0,-.12);
 }
 for(const z of [sc+.09,sd-.09])p(wood,sa+.51,.57,z,.90,.18,.19);
 p(clay,sa+.48,.72,sd-.47,.17,.33,.31,group,round,0,0,.18);
 p(woven,-36.12,y+.008,15.31,2.65,.013,2.92);
 for(const z of [13.88,16.74])p(seam,-36.12,y+.016,z,2.61,.006,.045);
 const [ta,tb,tc,td]=L.table,tx=(ta+tb)/2,tz=(tc+td)/2;
 rect(wood,ta,tb,tc,td,.49,.58);
 for(const x of [ta+.125,tb-.125])for(const z of [tc+.12,td-.12])p(dark,x,.285,z,.1,.425,.102);
 for(const [x,z] of [[tx-.30,tz+.14],[tx+.36,tz-.14]]){
  p(cream,x,.602,z,.18,.038,.18,group,cyl);
  p(clay,x,.663,z,.109,.120,.109,group,cyl);
 }
 const book=buildLoungeBook(T,indigo,cream,seam);group.add(book.group);
 const [ba,bb,bc,bd]=L.bookcase,bx=(ba+bb)/2,bz=(bc+bd)/2;
 for(const x of [ba+.035,bb-.035])p(dark,x,.78,bz,.07,1.47,bd-bc);
 for(const yy of [.13,.51,.90,1.32,1.51])p(wood,bx,yy,bz,bb-ba,.055,bd-bc);
 for(let i=0;i<11;i++){
  const x=ba+.125+i*.151,yy=i%2?.51:.90,h=.20+(i%3)*.047;
  p([indigo,clay,sage,seam][i%4],x,yy+.027+h/2,bz,.098,h,.24);
 }
 p(cream,bb-.54,1.435,bz,.24,.169,.26,group,cyl);
 for(const dz of [-.06,.05])p(leaf,bb-.54,1.58,bz+dz,.14,.22,.105,group,round,dz*2);
 // A single shared ambience light, never mounted per item or drawn outside.
 const fixture=new T.Group();fixture.name='LoungePendant';group.add(fixture);
 p(dark,mx,2.37,15.52,.026,.39,.026,fixture,cyl);
 p(paper,mx,2.12,15.52,.41,.27,.41,fixture,cyl);
 const light=new T.PointLight(0xffd09a,.9,5.5,2);light.position.set(mx,1.99,15.52);light.visible=false;fixture.add(light);
 let mode='ambient',within=false;
 function setLight(next){
  if(!isLoungeLightMode(next)||next===mode)return;
  mode=next;
  const state=LOUNGE_LIGHTS[mode];
  paper.emissiveIntensity=state.shade;
  light.intensity=state.strength;
  light.visible=within&&state.strength>0;
 }
 const temp=new T.Object3D(),instances=[];
 for(const {parent,g,mat,v} of batches.values()){
  const out=new T.InstancedMesh(g,mat,v.length);
  for(const [i,[x,y,z,sx,sy,sz,rx,ry,rz]] of v.entries()){
   temp.position.set(x,y,z);temp.scale.set(sx,sy,sz);temp.rotation.set(rx,ry,rz);temp.updateMatrix();out.setMatrixAt(i,temp.matrix);
  }
  out.computeBoundingSphere();out.receiveShadow=true;parent.add(out);instances.push(out);
 }
 const photoGroup=new T.Group();photoGroup.name='LoungeShelfFrame';photoGroup.visible=false;group.add(photoGroup);
 const [fx,fy,fz]=LOUNGE_FRAME_POINT;
 const photoBack=new T.BoxGeometry(.665,.448,.044),back=new T.Mesh(photoBack,wood);
 back.position.set(fx,fy,fz+.028);photoGroup.add(back);
 const standard=buildWallPhoto(T,photoGroup,{visible:false},LOUNGE_FRAME_POINT);
 const photo={
  visible:standard.visible,pick:standard.pick,
  async prepare(record){
   const ready=await standard.prepare(record);
   return ready?{apply(write){const applied=ready.apply(write);if(applied)photoGroup.visible=true;return applied;},
    discard:()=>ready.discard()}:null;
  },
  clear(){standard.clear();photoGroup.visible=false;},
 };
 const ceilingPanel=addCeiling(T,group,mats,L,2.38);
 return {group,photo,book,setLight,bookObservation:()=>group.visible?BOOK_POINT:null,lampObservation:()=>group.visible?{point:[mx,1.98,15.52],mode}:null,
  surfaces:{floor:boards,wall:[cream]},frame(q){
  group.visible=!!q&&q.x>w-14&&q.x<e+9&&q.z>s-15&&q.z<n+13;
  const inside=inHomeLounge(q,.02);
  roof.visible=!inside;upper.visible=!inside;
  within=group.visible&&inside;light.visible=within&&light.intensity>0;
 },dispose(){book.dispose();standard.dispose();photoBack.dispose();group.removeFromParent();instances.forEach(x=>x.dispose());box.dispose();round.dispose();cyl.dispose();ceilingPanel.dispose();mats.forEach(x=>x.dispose());light.dispose();}};
}

function addCeiling(T,group,mats,b,height){
 const mat=new T.MeshStandardMaterial({color:0xd5bc9e,roughness:.95});mats.push(mat);
 const geometry=new T.PlaneGeometry(b.east-b.west-.15,b.north-b.south-.15);
 const panel=new T.Mesh(geometry,mat);panel.name='InteriorCeiling';
 panel.rotation.x=Math.PI/2;panel.position.set((b.east+b.west)/2,b.floor+height,(b.south+b.north)/2);
 panel.receiveShadow=true;group.add(panel);return geometry;
}

// Small baked floor mask: let the large beds and walls sit on the timber even
// on budget phones where dynamic shadow maps are disabled. One draw, no new
// collision, and excluded from scene picking.
function addBedroomContact(T,group,b){
 const width=128,height=64,w=b.east-b.west,d=b.north-b.south;
 const pixels=new Uint8Array(width*height*4);
 const fade=(distance,radius)=>{const t=Math.max(0,1-distance/radius);return t*t;};
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const x=b.west+(i+.5)*w/width,z=b.north-(j+.5)*d/height;
  let shade=.24*fade(Math.min(x-b.west,b.east-x,z-b.south,b.north-z),.63);
  for(const [a,c,l,r] of [b.footSouth,b.footNorth]){
   const gap=Math.hypot(Math.max(0,a-x,x-c),Math.max(0,l-z,z-r));
   shade=Math.max(shade,.37*fade(gap,.34));
  }
  const offset=(j*width+i)*4;
  pixels[offset]=22;pixels[offset+1]=14;pixels[offset+2]=20;pixels[offset+3]=Math.round(shade*255);
 }
 const map=new T.DataTexture(pixels,width,height);
 map.colorSpace=T.SRGBColorSpace;map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;
 const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false});
 const geometry=new T.PlaneGeometry(w,d),surface=new T.Mesh(geometry,mat);
 surface.name='BedroomFloorContact';surface.position.set((b.west+b.east)/2,b.floor+.002,(b.south+b.north)/2);
 surface.rotation.x=-Math.PI/2;surface.raycast=()=>{};group.add(surface);
 return {dispose(){geometry.dispose();mat.dispose();map.dispose();}};
}
