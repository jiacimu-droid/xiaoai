import {REHEARSAL as R} from './street-rehearsal.mjs';

export function buildRehearsal(T){
 const group=new T.Group(),marks=new T.Group(),slate=new T.Group(),jib=new T.Group(),arm=new T.Group();
 group.name='OldStreetRehearsal';group.add(slate,jib,marks);
 const box=new T.BoxGeometry(1,1,1),tube=new T.CylinderGeometry(1,1,1,24),sphere=new T.SphereGeometry(1,16,10);
 const shapes=[box,tube,sphere],mats=[],textures=[];
 const mat=(color,extra={})=>{const m=new T.MeshStandardMaterial({color,roughness:.8,...extra});mats.push(m);return m;};
 const iron=mat(0x303d40),aluminum=mat(0x959b91,{metalness:.28}),rubber=mat(0x22282c),ivory=mat(0xece0bd),
  ink=mat(0x283238),wood=mat(0x8f5536),yellow=mat(0xffd18e),cyan=mat(0x76d2ce),umber=mat(0x523b30),
  lamp=mat(0xffc991,{emissive:0xffbb77,emissiveIntensity:.10}),
  glass=mat(0x335c65,{emissive:0x163641,emissiveIntensity:.20,roughness:.23});
 const p=R.slate;
 const part=(m,x,y,z,sx,sy,sz,node=group,geometry=box)=>{
  const o=new T.Mesh(geometry,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);node.add(o);return o;
 };
 const strut=(a,b,w,m)=>{
  const p=new T.Vector3(...a),v=new T.Vector3(...b).sub(p);
  const q=part(m,p.x+v.x*.5,p.y+v.y*.5,p.z+v.z*.5,w,v.length(),w,group,tube);
  q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
 };
 for(const [dx,dz] of [[-.27,.20],[.27,.20],[0,-.265]]){
  strut([p.x,p.y+.94,p.z],[p.x+dx,p.y+.04,p.z+dz],.027,aluminum);
  part(rubber,p.x+dx,p.y+.035,p.z+dz,.073,.052,.076);
 }
 part(iron,p.x,p.y+1.01,p.z,.12,.165,.12,group,tube);
 jib.position.set(p.x,p.y+1.156,p.z-.025);
 part(iron,0,.015,0,.39,.28,.32,jib);
 const lens=part(aluminum,0,.007,.225,.113,.163,.113,jib,tube);lens.rotation.x=Math.PI*.5;
 const lensFace=part(glass,0,.007,.31,.084,.021,.084,jib,tube);lensFace.rotation.x=Math.PI*.5;
 part(wood,0,.182,-.018,.17,.051,.21,jib);
 part(lamp,-.122,.10,.167,.022,.026,.015,jib);
 part(umber,p.x+.217,p.y+.256,p.z-.109,.237,.42,.20);
 part(wood,p.x+.217,p.y+.482,p.z-.109,.265,.037,.222);
 slate.position.set(p.x-.143,p.y+.795,p.z+.186);
 part(ink,0,.05,0,.49,.265,.070,slate);
 part(ivory,0,-.035,.039,.426,.012,.006,slate);
 part(ivory,0,.020,.039,.426,.010,.006,slate);
 const label=typeof document!=='undefined'?document.createElement('canvas'):null;
 if(label){
  label.width=220;label.height=104;
  const ctx=label.getContext('2d');
  if(ctx){
   ctx.fillStyle='#26323a';ctx.fillRect(0,0,label.width,label.height);
   ctx.fillStyle='#ffe2b0';ctx.font='bold 26px sans-serif';ctx.textAlign='center';ctx.fillText('老 街 试 排',110,42);
   ctx.font='14px sans-serif';ctx.fillText('BLOCKING ONLY / NO REC',110,76);
   const tex=new T.CanvasTexture(label);tex.colorSpace=T.SRGBColorSpace;textures.push(tex);
   const o=part(mat(0xffffff,{map:tex}),0,.056,.038,.453,.215,.006,slate);
   o.name='RehearsalSlateInscription';
  }
 }
 arm.position.set(-.24,.188,.007);slate.add(arm);
 part(ink,.24,.022,0,.48,.047,.074,arm);
 for(let k=0;k<5;k++){
  const s=part(ivory,.032+k*.096,.022,.038,.042,.046,.007,arm);s.rotation.z=-.31;
 }
 for(const [mark,m,symbol] of [[R.left,yellow,'A'],[R.partner,ivory,'S'],[R.right,cyan,'B']]){
  const v=part(m,mark.x,mark.y+.006,mark.z,.49,.012,.36,marks);v.name='BlockingMark'+symbol;
  part(umber,mark.x,mark.y+.015,mark.z,.36,.010,.23,marks);
  if(symbol==='S'){part(ivory,mark.x,mark.y+.023,mark.z,.104,.008,.050,marks);}
  else{
   for(const dx of [-.102,.102])part(m,mark.x+dx,mark.y+.023,mark.z,.046,.008,.122,marks);
   part(m,mark.x,mark.y+.023,mark.z+(symbol==='B'?.041:0),.122,.008,.031,marks);
  }
 }
 const key=new T.SpotLight(0xffc38d,0,4.6,.55,.7,1.9);key.position.set(p.x+.29,p.y+1.53,p.z+.17);
 key.target.position.set(R.partner.x,.95,R.partner.z);key.visible=false;group.add(key,key.target);
 let mode=null;
 function frame(player,status,plan){
  group.visible=Math.hypot(player.x-p.x,player.z-p.z)<21;marks.visible=!!plan;
  const run=status?.run;const busy=group.visible&&!!run,t=run?.elapsed??0;
  if(plan!==mode){mode=plan;lamp.color.setHex(mode==='wait'?0x8ccbd5:0xffc38d);lamp.emissive.copy(lamp.color);}
  // Lift, clap once, and hold. No flashes or repeated automatic cues.
  arm.rotation.z=t<.83?.54*Math.min(1,.58+t*1.1):.54*(1-Math.min(1,(t-.83)/.19));
  if(!busy)arm.rotation.z=.32;
  jib.rotation.y=busy?(run.side==='left'?-.34:.34)*Math.min(1,t/.57):0;
  key.visible=busy;key.color.setHex(run?.side==='right'?0xadd5fa:0xffc780);
  key.intensity=busy?9*Math.min(1,t/.40):0;
  lamp.emissiveIntensity=busy?.58:.10;
 }
 return {group,frame,dispose(){
  group.removeFromParent();for(const t of textures)t.dispose();for(const m of mats)m.dispose();for(const a of shapes)a.dispose();
 }};
}
