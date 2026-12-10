export function makePlateProps(T,scene,plan){
 if(!plan)return null;
 const group=new T.Group();group.name='NeighborhoodLanternPlates';group.visible=false;scene.add(group);
 const geometry=new T.BoxGeometry(1,1,1),mat=(color,options={})=>new T.MeshStandardMaterial({color,roughness:.76,...options});
 const cedar=mat(0x70462e),gold=mat(0xc49043),chalk=mat(0xfde8b9),dark=mat(0x4b3426);
 const amber=mat(0xf4ac40,{emissive:0xa45310,emissiveIntensity:.53});
 const teal=mat(0x73d5ca,{emissive:0x267b78,emissiveIntensity:.45});
 const materials=[cedar,gold,chalk,dark,amber,teal];
 function piece(parent,m,x,y,z,width,height,depth){
  const mesh=new T.Mesh(geometry,m);mesh.scale.set(width,height,depth);mesh.position.set(x,y,z);parent.add(mesh);
  return mesh;
 }
 function plate(parent,id,color){
  const plaque=new T.Group();plaque.name=id;parent.add(plaque);
  piece(plaque,cedar,0,0,0,.32,.23,.035);
  piece(plaque,color,0,0,.021,.281,.194,.012);
  for(let i=0;i<3;i++)piece(plaque,chalk,0,.049-i*.048,.029,.153+(i===1?.046:0),.014,.009);
  for(const x of [-.135,.135])piece(plaque,gold,x,.094,.027,.024,.021,.014);
  return plaque;
 }
 const board=new T.Group();board.name='XiaohuaStreetBoard';board.position.set(plan.board.x,plan.board.y,plan.board.z);group.add(board);
 const peg=piece(board,cedar,0,.43,0,.11,.86,.11);
 peg.name='WoodenStreetBoardPost';
 piece(board,dark,0,.035,0,.35,.07,.31);
 piece(board,cedar,0,.96,0,.80,.43,.075);
 piece(board,chalk,0,1.10,.043,.72,.105,.02);
 for(const x of [-.208,.194])piece(board,dark,x,.91,.042,.33,.242,.016);
 piece(board,gold,0,1.19,0,.91,.062,.16);
 const windowWarm=plate(board,'ReturnedWarmPlate',amber),windowBlue=plate(board,'ReturnedBluePlate',teal);
 windowWarm.position.set(-.208,.91,.065);windowBlue.position.set(.194,.91,.065);
 const warm=plate(group,'DroppedWarmPlate',amber),blue=plate(group,'DroppedBluePlate',teal);
 for(const [piece,p,turn] of [[warm,plan.warm,-.18],[blue,plan.blue,.28]]){
  piece.rotation.set(-Math.PI/2,0,turn);
  piece.position.set(p.x,p.y+.059,p.z);
 }
 const pointer=new T.Vector2(),ray=new T.Raycaster();
 function pickWarm(camera,x,y){
  if(!group.visible||!warm.visible||!camera||![x,y].every(Number.isFinite)||
     Math.abs(x)>1||Math.abs(y)>1)return false;
  pointer.set(x,y);ray.setFromCamera(pointer,camera);
  warm.updateWorldMatrix(true,true);
  return ray.intersectObject(warm,true).length>0;
 }
 function warmLens(camera){
  if(!group.visible||!warm.visible)return false;
  const {x,y,z}=plan.warm;
  camera.position.set(x-.44,y+1.07,z+.75);
  camera.lookAt(x,y+.09,z);
  return true;
 }
 let elapsed=0;
 function set(o){
  warm.visible=o?.phase==='search'&&!(o.mask&1);blue.visible=o?.phase==='search'&&!(o.mask&2);
  windowWarm.visible=windowBlue.visible=o?.phase==='done';
 }
 set(null);
 return {group,set,pickWarm,warmLens,frame(p,dt){
  group.visible=Math.abs(p.x)<24&&Math.abs(p.z)<18;
  if(!group.visible)return;
  elapsed=(elapsed+dt)%12;
  for(const [mesh,site,offset] of [[warm,plan.warm,0],[blue,plan.blue,1.1]])
   if(mesh.visible)mesh.position.y=site.y+.078+.024*Math.sin(elapsed*2.09+offset);
 },dispose(){group.removeFromParent();geometry.dispose();for(const m of materials)m.dispose();}};
}
