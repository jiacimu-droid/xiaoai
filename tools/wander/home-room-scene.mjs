import {SHELF_TICKET} from './shelf-ticket.mjs';
import {LOUNGE_DISPLAY} from './lounge-display.mjs';
import {HOME,inHome} from './home-room.mjs';
import {MOON_BROOCH} from './moon-brooch.mjs';
import {MALL_GOODS} from './mall.mjs';
import {BOTTLE_ID,buildDeskBottle} from './home-bottle.mjs';
import {buildWindowPlant} from './home-plant.mjs';
import {BEDROOM,inBedroom,inHomeLounge} from './home-bedroom.mjs';
import {cottageDeskLight} from './lighting.mjs';
import {buildWallPhoto,HOME_FRAME_POINT} from './home-wall-photo.mjs';

export function buildHomeRoom(T,bedroom=false){
 const h=HOME,w=h.west,e=h.east,s=h.south,n=h.north,y=h.floor,midX=(w+e)/2,midZ=(s+n)/2;
 const group=new T.Group(),roof=new T.Group(),body=new T.Group();
 group.name='RiverReadingRoom';roof.name='HutRoof';body.name='HutInterior';group.add(body,roof);
 const ticketGroup=new T.Group();ticketGroup.name='WestExitTicket';ticketGroup.visible=false;body.add(ticketGroup);
 const resources=[],mats=[],batches=new Map();
 const mat=(color,extra={})=>{const m=new T.MeshStandardMaterial({color,roughness:.80,...extra});mats.push(m);return m;};
 const oak=mat(0x9c724e),oakDark=mat(0x5a4332),oakDust=mat(0xb18a63),oakHoney=mat(0xc29b70);
 const plank=[mat(0xb89a7b),mat(0xb69979),mat(0xbca082),mat(0xb49676)];
 const tile=mat(0x44575b),roofRim=mat(0x59676a),lime=mat(0xe7d9c2),siding=mat(0xab9276);
 const olive=mat(0x617869),sage=mat(0x879b86),paper=mat(0xf2e5c9,{emissive:0xe9b663,emissiveIntensity:.05});
 const clay=mat(0x809290),pages=mat(0xf4dfb9),brick=mat(0x93554d),indigo=mat(0x44628c);
 const base=mat(0x585954),tan=mat(0x948f72),ink=mat(0x394645);
 const cloth=mat(0x55716e),clothBorder=mat(0x758c85),copper=mat(0x946e4d),porchPaper=mat(0xf3dab0,{emissive:0xe2a55b,emissiveIntensity:.12});
 const glow=mat(0xf6dbad,{emissive:0xffbb62,emissiveIntensity:.07});
 const box=new T.BoxGeometry(1,1,1),cylinder=new T.CylinderGeometry(.48,.50,1,24),pillow=new T.SphereGeometry(.5,16,8);
 resources.push(box,cylinder,pillow);
 function part(key,x,py,z,sx,sy,sz,flags={}){
  const {rx=0,ry=0,rz=0,g=box,parent=body}=flags,tag=key.uuid+':'+g.uuid+':'+parent.uuid;
  let b=batches.get(tag);if(!b){b={key,g,parent,items:[]};batches.set(tag,b);}
  b.items.push([x,py,z,sx,sy,sz,rx,ry,rz]);
 }
 // Brass peg and shallow drip pan share the door trim's collision envelope.
 const hook=h.umbrellaHook;
 part(oakDark,w+h.wall+.016,hook.y+.745,hook.z,.033,.184,.163);
 part(copper,(w+h.wall+hook.x+.028)/2,hook.y+.754,hook.z,.114,.034,.032);
 part(copper,hook.x+.025,hook.y+.778,hook.z,.032,.072,.035);
 part(ink,hook.x,.062,hook.z,.24,.025,.33);
 const block=(m,a,b,c,d,y0,y1,parent=body)=>part(m,(a+b)/2,(y0+y1)/2,(c+d)/2,b-a,y1-y0,d-c,{parent});
 // A solid subfloor joins the already surveyed walkway. Cosmetic planks
 // sit flush on it, so there is no ray or capsule gap between planks.
 block(base,w,e,s,n,y-.24,y-.013);
 block(oak,h.landing[0],h.landing[1],h.landing[2],h.landing[3],y-.14,y);
 for(let i=0;i<23;i++){
  const x0=w+(e-w)*i/23,x1=w+(e-w)*(i+1)/23;
  block(plank[i%4],x0+.002,x1-.002,s+.01,n-.01,y-.014,y);
 }
 // Door jamb and battens sit outside the 1.72 m actual empty opening.
 block(lime,w,w+h.wall,s,h.doorSouth,y,y+h.ceiling);
 block(lime,w,w+h.wall,h.doorNorth,n,y,y+h.ceiling);
 block(oak,w,w+h.wall,h.doorSouth,h.doorNorth,y+2.16,y+h.ceiling);
 for(const door of [h.doorSouth,h.doorNorth]){
  part(oakDark,w+.04,y+1.09,door+(door===h.doorSouth?-.028:.028),.19,2.17,.072);
 }
 // Weather boards, a raised rain canopy and split noren are all outside
 // the clear door rectangle. They make the new reading room legible from
 // the path without adding a barrier at avatar height.
 for(const [zl,zh] of [[s+.065,h.doorSouth-.04],[h.doorNorth+.04,n-.065]]){
  part(siding,w-.032,y+.46,(zl+zh)/2,.057,.91,zh-zl);
  for(let z=zl+.06;z<zh-.04;z+=.148){
   part(oakDark,w-.066,y+.458,z,.026,.86,.022);
  }
  part(oakDark,w-.057,y+.927,(zl+zh)/2,.086,.072,zh-zl+.09);
 }
 const entrance=(h.doorSouth+h.doorNorth)/2;
 part(oakDark,w-.30,y+2.25,entrance,.71,.092,2.28);
 part(tile,w-.34,y+2.326,entrance,.80,.074,2.45,{rz:-.09,parent:roof});
 part(roofRim,w-.729,y+2.291,entrance,.084,.074,2.47,{parent:roof});
 for(const end of [-1,1]){
  const z=entrance+end*.58;
  part(cloth,w-.194,y+2.040,z,.025,.211,.52);
  part(clothBorder,w-.208,y+1.954,z,.021,.025,.52);
  part(oakDark,w-.16,y+2.178,z,.076,.045,.58);
  const a=entrance+end*1.09;
  part(copper,w-.125,y+1.74,a,.102,.053,.102,{g:cylinder});
  part(porchPaper,w-.13,y+1.85,a,.115,.177,.113,{g:cylinder});
  part(copper,w-.125,y+1.96,a,.131,.047,.131,{g:cylinder});
 }
 for(const z of [s,n-h.wall])block(lime,w,e,z,z+h.wall,y,y+h.ceiling);
 if(bedroom){
  const a=BEDROOM.doorSouth,b=BEDROOM.doorNorth;
  block(lime,e-h.wall,e,s,a,y,y+h.ceiling);block(lime,e-h.wall,e,b,n,y,y+h.ceiling);
  block(oak,e-h.wall,e,a,b,y+2.15,y+h.ceiling);
  for(const z of [a,b])part(oakDark,e-h.wall+.05,y+1.07,z,.18,2.14,.071);
  part(oakDust,e-h.wall*.45,y+.013,(a+b)/2,.21,.026,b-a-.075);
 }else{
 block(lime,e-h.wall,e,s,n,y,y+.83);
 block(lime,e-h.wall,e,s,n,y+2.02,y+h.ceiling);
 for(const [a,b] of [[s,9.43],[11.75,n]])block(lime,e-h.wall,e,a,b,y+.82,y+2.035);
 // Shoji window towards the river; closed lattice, not a second doorway.
 block(paper,e-h.wall+.027,e-.035,9.45,11.73,y+.85,y+1.98);
 for(let i=0;i<=7;i++)part(oakDark,e-h.wall+.013,y+1.42,9.47+i*.32,.046,1.18,.028);
 for(const level of [.86,1.22,1.59,1.99])part(oakDark,e-h.wall+.015,y+level,10.59,.05,.038,2.31);
 }
 for(const z of [s+.20,n-.20])for(const x of [w+.12,e-.12])
  part(oakDark,x,y+1.245,z,.18,2.49,.18);
 for(const z of [s+h.wall/2,n-h.wall/2]){
  part(oak,(w+e)/2,y+.57,z,e-w,.082,.20);
  part(oakDark,(w+e)/2,y+2.36,z,e-w,.10,.21);
  for(let x=w+.32;x<e-.15;x+=.42)part(siding,x,y+.41,z+(z<midZ?-.09:.09),.027,.72,.025);
 }
 // The pitched shell can cut away for the chase camera. The real room
 // still has an underside ceiling (FrontSide: invisible from above).
 const ceilingGeometry=new T.PlaneGeometry(e-w-.16,n-s-.16);resources.push(ceilingGeometry);
 const ceiling=new T.Mesh(ceilingGeometry,mat(0xd6bda1));ceiling.name='InteriorCeiling';
 ceiling.rotation.x=Math.PI/2;ceiling.position.set(midX,y+h.ceiling-.025,midZ);body.add(ceiling);
 // Separate roof group: an actual pitched exterior; it can be hidden
 // while the player is inside without removing the doorway or the walls.
 const roofRise=.68,roofHalf=(n-s)/2+.23,angle=Math.atan(roofRise/roofHalf),roofRun=Math.hypot(roofHalf,roofRise);
 for(const side of [-1,1]){
  part(tile,midX,y+h.ceiling+roofRise*.50,midZ+side*roofHalf*.50,e-w+.40,.105,roofRun,{rx:side*angle,parent:roof});
  for(let i=0;i<10;i++){
   const u=(i+.4)/10;
   part(roofRim,midX,y+h.ceiling+roofRise*(1-u)+.065,midZ+side*roofHalf*u,e-w+.42,.027,.055,{rx:side*angle,parent:roof});
  }
 }
 part(oakDark,midX,y+h.ceiling+roofRise+.08,midZ,e-w+.45,.15,.17,{parent:roof});
 for(const x0 of [w-.012,e+.012]){
  const g=new T.BufferGeometry();const y0=y+h.ceiling-.015;
  g.setAttribute('position',new T.Float32BufferAttribute([x0,y0,s-.06,x0,y0,n+.06,x0,y0+roofRise,midZ],3));g.computeVertexNormals();
  const sided=mat(0x927960,{side:T.DoubleSide});const mesh=new T.Mesh(g,sided);roof.add(mesh);resources.push(g);
 }
 // Actual furniture. The desk and low bench footprints are also the
 // navigation blockers; the active lamp is not a hit box on empty ground.
 const [dx0,dx1,dz0,dz1]=h.desk;
 block(oakDark,dx0,dx1,dz0,dz1,y+.69,y+.766);
 block(oakDust,dx0,dx1,dz0,dz1,y+.76,y+.786);
 for(const x of [dx0+.09,dx1-.09])for(const z of [dz0+.09,dz1-.09])
  part(oakDark,x,y+.35,z,.105,.70,.105);
 part(oak,midX,y+.435,(dz0+dz1)/2,dx1-dx0-.16,.061,.31);
 const [sx0,sx1,sz0,sz1]=h.seat,sx=(sx0+sx1)/2,sz=(sz0+sz1)/2;
 block(oakDark,sx0,sx1,sz0,sz1,y+.13,y+.22);
 part(olive,sx,y+.28,sz,sx1-sx0,.23,sz1-sz0,{g:pillow});
 part(sage,sx,y+.44,sz-.30,sx1-sx0,.42,.20,{g:pillow});
 const rugX=-41.17,rugZ=9.93;
 part(tan,rugX,y+.004,rugZ,1.58,.008,1.63);
 for(const k of [-.77,.77])part(olive,rugX,y+.009,rugZ+k,1.56,.005,.035);
 for(let i=0;i<8;i++){
  const x=dx0+.24+i*.13,z=(dz0+dz1)/2,hh=.08+i%3*.026;
  part([indigo,brick,olive,tan][i%4],x,y+.467+hh/2,z,.091,hh,.19);
  part(pages,x+.047,y+.467+hh/2,z,.005,hh-.022,.146);
 }
 // A smaller framed leaf illustration uses geometry only; no extra pack
 // or external texture is needed to render the new indoor scene.
 part(oakDark,-40.32,y+1.18,n-h.wall-.035,.69,.44,.055);
 // Keep the existing illustrated art until a local photo is really present.
 const leafPanel=new T.Group();body.add(leafPanel);
 part(paper,-40.32,y+1.18,n-h.wall-.066,.614,.366,.009,{parent:leafPanel});
 for(let i=0;i<7;i++)
  part(i%2?sage:olive,-40.46+i*.044,y+1.18+.075*Math.sin(i*.71),n-h.wall-.073,.12,.056,.01,{rz:.67-i*.12,g:pillow,parent:leafPanel});
 const wallPhoto=buildWallPhoto(T,body,leafPanel,HOME_FRAME_POINT);
 // Switch and the light it controls on the actual north table, close to
 // the player's lamp mark. A real light is enabled only while indoors.
 const lx=h.points.lamp.x, lz=(dz0+dz1)/2;
 const lampY=y+1.129;
 part(clay,lx,y+.808,lz,.213,.052,.212,{g:cylinder});
 part(oakDark,lx,y+.950,lz,.041,.286,.045,{g:cylinder});
 part(glow,lx,lampY,lz,.32,.265,.31,{g:cylinder});
 part(oakDark,lx,lampY+.14,lz,.28,.034,.28,{g:cylinder});
 part(ink,lx+.25,y+.798,dz0+.083,.095,.025,.099);
 part(sage,lx+.25,y+.816,dz0+.083,.049,.018,.056);
 // Actual keepsake on the right side of the same oak desk. Its two punched
 // route marks echo the yellow exit and green wayfinding clues.
 const t=h.ticket,tx=t.x,tz=t.z,ty=t.y,tw=t.width,td=t.depth;
 let ticketSite=null;
 part(oakDark,tx,ty+.012,tz,tw,.024,td,{parent:ticketGroup});
 part(oakDark,tx,ty+.073,tz+.041,tw-.06,.10,.12,{parent:ticketGroup});
 const face=new T.Group();
 face.position.set(tx,ty+.156,tz+.028);face.rotation.x=-.88;ticketGroup.add(face);
 const ticketPart=(m,x,z,sx,sz,py,sy=.006)=>part(m,x,py,z,sx,sy,sz,{parent:face});
 ticketPart(oakDark,0,0,tw-.012,td,.0,.026);
 ticketPart(paper,0,0,tw-.05,td-.038,.017);
 ticketPart(sage,-.055,-.054,.205,.027,.022);
 ticketPart(ink,-.05,.008,.16,.013,.022);
 ticketPart(ink,-.074,.04,.115,.012,.022);
 ticketPart(copper,.100,.031,.017,.108,.022);
 ticketPart(indigo,.131,-.033,.034,.035,.022);
 ticketPart(clay,.131,.034,.031,.032,.022);
 // A sheltered exterior placard acts as a landmark from the approach.
 part(oakDark,w-.111,y+1.91,h.doorSouth-.35,.042,.28,.43);
 part(paper,w-.138,y+1.91,h.doorSouth-.35,.015,.223,.37);
 for(let i=0;i<3;i++)part(sage,w-.148,y+1.85+i*.053,h.doorSouth-.35,.008,.018,.28-i*.039);
 const collection=new Map(),touchRay=new T.Raycaster(),touchPoint=new T.Vector2();
 let nightShade=null,nightLight=null,nightOn=true,deskSlots={};
 const teaSurfaces=[],teaCups=[],recipeMarks=[];let teaSurfaceMaterial=null;
 const plant=buildWindowPlant(T,body,{...h.displaySpots,...(bedroom?{lounge:LOUNGE_DISPLAY}:{})}),bottle=buildDeskBottle(T,body,h.displaySpots);
 for(const [id,good] of Object.entries(MALL_GOODS)){
  if(id==='windowPlant')continue; // Whole original fixture; never draw an empty stand.
  const stand=new T.Group();stand.name='WanderDeskItem-'+id;stand.visible=false;body.add(stand);collection.set(id,stand);
  const {x,y,z}=h.displaySpots.left,opts={parent:stand};
  part(oakDark,x,y+.012,z,.37,.024,h.displayStandDepth,opts);
  if(good.uniform){
   const fabric=mat(good.uniform);
   part(fabric,x,y+.05,z,.23,.055,.18,opts);
   part(fabric,x+.025,y+.087,z-.027,.16,.038,.12,{...opts,ry:.18});
   part(pages,x-.054,y+.104,z+.026,.09,.023,.034,opts);
  }else if(id==='ribbon'){
   for(const side of [-1,1]){
    part(brick,x+side*.065,y+.15,z,.15,.075,.062,{...opts,g:pillow,rz:side*.38});
    part(brick,x+side*.038,y+.10,z,.058,.14,.022,{...opts,rz:side*.48});
   }
   part(copper,x,y+.15,z,.045,.053,.064,opts);
  }else if(id==='brooch'){
   const q=MOON_BROOCH,ring=new T.TorusGeometry(q.major,q.tube,10,24,q.arc),mesh=new T.Mesh(ring,copper);
   resources.push(ring);mesh.position.set(x,y+.14,z);mesh.rotation.z=q.turn;stand.add(mesh);
   part(glow,x+q.stoneX,y+.14+q.stoneY,z,q.stone,q.stone,q.stone,{...opts,g:pillow});
  }else if(id==='lantern'){
   part(copper,x,y+.051,z,.20,.062,.20,{...opts,g:cylinder});
   nightShade=mat(0xf3dab0,{emissive:0xffaa52,emissiveIntensity:.68});
   part(nightShade,x,y+.148,z,.17,.14,.17,{...opts,g:cylinder});
   part(copper,x,y+.23,z,.19,.027,.19,{...opts,g:cylinder});
   nightLight=new T.PointLight(0xffbf81,0,1.5,2);nightLight.name='WanderDeskNightLight';
   nightLight.visible=false;nightLight.position.set(x,y+.18,z);stand.add(nightLight);
  }else if(id==='teaTray'){
   const cedar=mat(0x926048),porcelain=mat(0x63938e,{roughness:.39}),inner=mat(0xcee0ca,{roughness:.33}),tea=mat(0xb67432,{roughness:.26});
   teaSurfaceMaterial=tea;
   const bowl=new T.LatheGeometry([[.030,0],[.033,.01],[.040,.047],[.041,.054],[.034,.055],[.032,.045],[.025,.013],[0,.013]].map(([r,h])=>new T.Vector2(r,h)),24);
   const lip=new T.TorusGeometry(.038,.0025,6,22);resources.push(bowl,lip);
   part(cedar,x,y+.029,z,.34,.021,.216,{...opts,g:pillow});
   for(const [dx,dz] of [[-.079,-.026],[.083,.028]]){
    const xx=x+dx,zz=z+dz;
    part(porcelain,xx,y+.049,zz,.12,.010,.12,{...opts,g:cylinder});
    // Keep the original lathed porcelain, lip and liquid together. The saucer
    // stays on the cedar tray even when its cup is held by the player.
    const node=new T.Group(),shell=new T.Mesh(bowl,porcelain),ring=new T.Mesh(lip,inner);
    node.name='WanderLoungeCup-'+teaCups.length;node.position.set(xx,y+.054,zz);stand.add(node);
    shell.receiveShadow=true;ring.rotation.x=Math.PI/2;ring.position.y=.054;
    const surface=new T.Mesh(cylinder,tea);surface.scale.set(.063,.002,.063);surface.position.y=.041;
    surface.name='WanderTeaSurface-'+teaSurfaces.length;surface.visible=false;
    node.add(shell,ring,surface);teaSurfaces.push(surface);teaCups.push({node,shell,surface});
   }
  }else if(id==='cookbook'){
   const cover=mat(0x773e46),gold=mat(0xd8aa6e);
   part(cover,x,y+.036,z,.321,.024,.223,opts);
   for(const side of [-1,1]){
    const cx=x+side*.078;
    part(pages,cx,y+.059,z,.146,.026,.196,opts);
    for(let i=0;i<3;i++)part(cover,cx,y+.050+i*.007,z+.099,.137,.001,.0015,opts);
    for(let i=0;i<5;i++)part(oakDark,cx-.008,y+.0725,z-.012+i*.014,.090-(i%3)*.013,.001,.002,opts);
   }
   part(gold,x,y+.075,z,.009,.003,.18,opts);
   for(const [i,color] of [0xb87563,0x819f7e,0xc8a86e,0x8278a2,0x5d96a0].entries()){
    const mark=new T.Mesh(box,mat(color));mark.scale.set(.074,.002,.038);
    mark.name='DeskRecipeBookmark'+i;mark.position.set(x+.068,y+.074,z-.057);mark.visible=i===0;stand.add(mark);recipeMarks.push(mark);
   }
  }else if(id==='vase'){
   const profile=points=>new T.LatheGeometry(points.map(([r,py])=>new T.Vector2(r,py)),20);
   const pottery=profile([[0,0],[.054,0],[.067,.009],[.073,.028],[.074,.055],[.063,.082],
    [.047,.103],[.032,.116],[.025,.136],[.026,.156],[.033,.164],[.033,.169],[.025,.170],[.022,.159],[.021,.143],[.016,.129],[0,.126]]);
   const bell=profile([[.021,0],[.023,.004],[.017,.018],[.010,.027],[0,.031]]);
   const glaze=mat(0x83a394,{roughness:.39}),stem=mat(0x587650),bloom=mat(0xf9f2d7,{roughness:.63});
   resources.push(pottery,bell);
   part(glaze,x,y+.023,z,1,1,1,{...opts,g:pottery});
   for(const side of [-1,1]){
    const top=side===1?.251:.241;
    part(stem,x+side*.023,y+.206,z-.008,.008,.118,.008,{...opts,rz:-side*.34,g:cylinder});
    part(stem,x+side*.047,y+.245,z+.002,.068,.018,.030,{...opts,rz:side*.38,g:pillow});
    for(let i=0;i<3;i++){
     const bx=x+side*(.043+i*.019),by=y+top-i*.021,bz=z+.009+i*.013;
     part(stem,bx-side*.009,by+.030,bz-.006,.024,.005,.005,{...opts,rz:side*-.49,g:cylinder});
     part(bloom,bx,by,bz,.84,.89,.84,{...opts,g:bell,rz:side*(.18+i*.10)});
    }
   }
  }
 }
 const pose=new T.Object3D();
 for(const b of batches.values()){
  const inst=new T.InstancedMesh(b.g,b.key,b.items.length);
  for(const [i,[x,py,z,sx,sy,sz,rx,ry,rz]] of b.items.entries()){
   pose.position.set(x,py,z);pose.scale.set(sx,sy,sz);pose.rotation.set(rx,ry,rz);pose.updateMatrix();inst.setMatrixAt(i,pose.matrix);
  }
  inst.computeBoundingSphere?.();inst.receiveShadow=true;b.parent.add(inst);
 }
 const light=new T.PointLight(0xffd393,0,4.7,2);light.position.set(lx-.06,lampY+1e-2,lz-.17);light.visible=false;light.name='WanderReadingLamp';group.add(light);
 let lit=false;
 return {group,wallPhoto,plant,bottle,deskLampObservation:()=>group.visible?{point:[lx,lampY,lz-.17],lit}:null,surfaces:{floor:plank,wall:[lime]},set(on){lit=on===true;glow.emissiveIntensity=lit?.81:.07;},
  setKeepsake(slots){
   const {left,right}=h.displaySpots;
   plant.set(slots);bottle.set(slots);
   deskSlots={left:slots?.left??(typeof slots==='string'?slots:null),right:slots?.right??null,lounge:bedroom?slots?.lounge??null:null};
   nightOn=slots?.lanternOn!==false;
   const onTeaTable=deskSlots.lounge==='teaTray',teaFill=onTeaTable?slots?.loungeTea:null;
   if(teaSurfaceMaterial)teaSurfaceMaterial.color.setHex(teaFill?.color??0xb67432);
   teaSurfaces.forEach((mesh,i)=>{
    mesh.visible=onTeaTable?(teaFill?.partnerOnly===true?i===1:i<(teaFill?.cups??0)):slots?.teaFilled===true;
   });
   recipeMarks.forEach((mesh,i)=>{mesh.visible=i===(slots?.recipePage??0);});
   if(nightShade)nightShade.emissiveIntensity=nightOn?.68:.035;
   for(const [key,item] of collection){
    const place=key===deskSlots.lounge?LOUNGE_DISPLAY:key===slots?.right?right:left;
    item.visible=key===deskSlots.lounge||key===slots?.right||key===slots?.left||key===slots;
    item.position.set(place.x-left.x,place.y-left.y,place.z-left.z);
   }
  },
  showsKeepsake:(slot,id)=>Object.hasOwn(deskSlots,slot)&&deskSlots[slot]===id&&(id==='windowPlant'?plant.shows(slot):id===BOTTLE_ID?bottle.shows(slot):collection.get(id)?.visible===true),
  loungeCup(){
   return group.visible&&deskSlots.lounge==='teaTray'&&collection.get('teaTray')?.visible&&teaSurfaces[0]?.visible?teaCups[0]:null;
  },
  pickDeskControl(slot,id,camera,x,y,ownCup=false){
   const item=collection.get(id);
   if(!group.visible||deskSlots[slot]!==id||!Number.isFinite(x)||!Number.isFinite(y)||
      Math.abs(x)>1||Math.abs(y)>1)return false;
   // Intersect the real meshes at their current furniture slot, only on tap.
   camera.updateMatrixWorld();
   touchRay.setFromCamera(touchPoint.set(x,y),camera);
   if(id==='windowPlant')return plant.pick(slot,touchRay);
   if(!item?.visible||!['lantern','teaTray','cookbook'].includes(id))return false;
   item.updateWorldMatrix(true,true);
   const hit=touchRay.intersectObject(item,true).find(h=>h.object.visible);
   return ownCup?slot==='lounge'&&id==='teaTray'&&teaSurfaces[0]?.visible&&hit?.object.parent===teaCups[0].node:!!hit;
  },
  setTicket(displayed){
   ticketSite=displayed===true||displayed==='desk'?'desk':displayed==='lounge'&&bedroom?'lounge':null;
   ticketGroup.visible=ticketSite!==null;
   if(ticketSite==='lounge'){
    const {x,y,z,scale}=SHELF_TICKET;
    ticketGroup.scale.setScalar(scale);
    ticketGroup.position.set(x-tx*scale,y-ty*scale,z-tz*scale);
   }else{ticketGroup.scale.setScalar(1);ticketGroup.position.set(0,0,0);}
  },
  showsTicket:(site)=>group.visible&&ticketGroup.visible&&(site===undefined||ticketSite===site),
  ticketObservation:(site='desk')=>group.visible&&ticketGroup.visible&&ticketSite===site?
   site==='lounge'?[SHELF_TICKET.x,SHELF_TICKET.y+.18*SHELF_TICKET.scale,SHELF_TICKET.z-.018*SHELF_TICKET.scale]:[tx,ty+.18,tz-.018]:null,
  frame(view){
   const p=view.player,near=p.x>-59&&p.x<-29&&p.z>-.6&&p.z<24;
   group.visible=near;const inside=inHome(p,.07);roof.visible=!(inside||bedroom&&inBedroom(p,.03));
   const shelfOn=!!nightLight&&nightOn&&collection.get('lantern').visible;
   const inLounge=deskSlots.lounge==='lantern';
   const aperture=near&&(lit||shelfOn&&!inLounge)?cottageDeskLight(p,h,bedroom?BEDROOM:null,inside):0;
   light.intensity=lit?4.2*aperture:0;light.visible=light.intensity>0;
   if(nightLight){
    // The same physical light moves with the stand, rather than adding a
    // second light or leaking through the lounge wall to the main room.
    nightLight.intensity=shelfOn?1.2*(inLounge?Number(near&&inHomeLounge(p)):aperture):0;
    nightLight.visible=nightLight.intensity>0;
   }
  },dispose(){plant.dispose();bottle.dispose();wallPhoto.dispose();group.removeFromParent();group.traverse(o=>{if(o.isInstancedMesh)o.dispose();});
   for(const g of resources)g.dispose();for(const m of mats)m.dispose();},
 };
}
