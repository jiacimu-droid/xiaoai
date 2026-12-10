// Live shapes are painted onto the two measured cabinet screens, not a HUD
// pretending to be a machine. Paint only after an accepted game-state change.
const slots=[44.04,46.13];
const SCREEN_WIDTH=.684,SCREEN_HEIGHT=.363,SCREEN_X=177.702,SCREEN_Y=1.79;
// The actual painted rectangles are 94x96 px on their 384x192 texture.
export function cabinetTile(uv){
 if(!uv||![uv.x,uv.y].every(Number.isFinite))return null;
 const x=uv.x*384,y=(1-uv.y)*192;
 if(y<55||y>151)return null;
 const k=Math.round((x-72)/120);
 return k>=0&&k<3&&Math.abs(x-72-k*120)<=47?k:null;
}
const colors=['#f8d089','#aada7d','#80d8df','#f4d380','#f3acd4','#d0b6f8'];
function emblem(c,k,x,y,size){
 c.save();c.translate(x,y);c.scale(size,size);c.strokeStyle=colors[k];c.fillStyle=colors[k];c.lineWidth=.095;c.lineCap='round';c.lineJoin='round';c.beginPath();
 switch(k){
  case 0:c.arc(0,0,.47,-1.43,1.48,true);c.quadraticCurveTo(-.24,.01,.066,-.47);c.closePath();c.fill();break;
  case 1:c.moveTo(0,.52);c.lineTo(0,.18);c.moveTo(0,.20);c.bezierCurveTo(-.64,.10,-.59,-.48,-.18,-.44);c.quadraticCurveTo(0,-.55,.17,-.44);c.bezierCurveTo(.61,-.53,.68,.04,0,.20);c.stroke();break;
  case 2:for(const j of [-.23,.06,.35]){c.moveTo(-.52,j);c.bezierCurveTo(-.27,j-.37,.27,j+.36,.52,j);}c.stroke();break;
  case 3:for(let i=0;i<10;i++){const a=i*Math.PI*.2-Math.PI/2,r=i%2?.23:.51,x=Math.cos(a)*r,y=Math.sin(a)*r;i?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();c.stroke();break;
  case 4:c.moveTo(-.48,.29);c.lineTo(-.48,.03);c.quadraticCurveTo(0,-.74,.48,.03);c.lineTo(.48,.29);c.moveTo(-.54,.30);c.lineTo(.54,.30);c.stroke();break;
  case 5:c.moveTo(0,-.51);c.lineTo(0,-.34);c.moveTo(-.31,.14);c.quadraticCurveTo(-.37,-.34,0,-.34);c.quadraticCurveTo(.37,-.34,.31,.14);c.lineTo(-.31,.14);c.moveTo(0,.15);c.lineTo(0,.50);c.stroke();break;
 }
 c.restore();
}
export function createArcadeDisplay(T,scene,plan){
 const group=new T.Group();group.name='live arcade displays';scene.add(group);group.visible=false;
 const parts=slots.map((z,i)=>{
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=192;
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshBasicMaterial({map:tex,side:T.FrontSide,toneMapped:false});
  const plate=new T.Mesh(new T.PlaneGeometry(SCREEN_WIDTH,SCREEN_HEIGHT),mat);plate.rotation.y=-Math.PI/2;
  plate.position.set(SCREEN_X,SCREEN_Y,z);group.add(plate);
  const buttons=[0,1,2].map(k=>{
   const q=new T.Mesh(new T.CylinderGeometry(.039,.039,.010,16),new T.MeshBasicMaterial({color:i?0x4caa91:0xc57b86,toneMapped:false}));
   q.position.set(177.57,1.266,z-.18+k*.14);group.add(q);return q;
  });
  return {canvas,tex,buttons,plate};
 });
 const gate=new T.Group();gate.name='locked frosted arcade shutter';scene.add(gate);
 const glass=new T.MeshStandardMaterial({color:0x406a72,roughness:.6,metalness:.24});
 const rail=new T.MeshStandardMaterial({color:0xba906a,roughness:.67,metalness:.1});
 const wall=new T.Mesh(new T.BoxGeometry(.071,2.28,1.51),glass);wall.position.set(173.54,1.35,45.05);gate.add(wall);
 for(const z of [44.34,45.05,45.76]){
  const x=new T.Mesh(new T.BoxGeometry(.092,2.32,.041),rail);x.position.set(173.51,1.38,z);gate.add(x);
 }
 const latch=new T.Mesh(new T.BoxGeometry(.115,.12,.22),rail);latch.position.set(173.49,1.15,45.05);gate.add(latch);
 gate.visible=false;
 let stamp='',frame=null;
 function paint(){
  const key=JSON.stringify(frame);if(key===stamp)return;stamp=key;
  for(const [i,v] of parts.entries()){
   const c=v.canvas.getContext('2d');
   if(!c)continue;
   c.fillStyle='#102938';c.fillRect(0,0,384,192);
   c.fillStyle='#d5ddcd';c.font='600 17px sans-serif';c.textAlign='center';
   if(frame?.kind==='sequence'){
    const step=frame.phase==='preview'?(i?'STANDBY':'READ LEFT TO RIGHT'):
     i?('REPLAY  '+frame.cursor+' / '+(frame.round===0?2:3)):'PATTERN HIDDEN';
    c.fillText(frame.done?'REPLAY COMPLETE':step,192,34);
   }else c.fillText(frame?.done?'TICKET SAVED':frame?('PAIR LIGHTS  '+Math.min(frame.round+1,3)+' / 3'):'PAIR LIGHTS  •  READY',192,34);
   const row=frame?.[i?'rightRow':'leftRow']??(i?[3,5,2]:[0,1,3]);
   const selected=frame?.[i?'right':'left'];
   for(let k=0;k<3;k++){
    const x=72+120*k,on=selected===k;
    c.fillStyle=on?(frame?.feedback==='miss'?'#8b4357':frame?.feedback==='hit'?'#386c5d':'#536a63'):'#233d46';
    c.fillRect(x-47,55,94,96);
    c.strokeStyle=on?'#eadf99':'#577471';c.lineWidth=2;c.strokeRect(x-47,55,94,96);
    if(Number.isInteger(row[k]))emblem(c,row[k],x,102,51);
    c.fillStyle='#bccac2';c.font='14px sans-serif';c.fillText(String(k+1),x,174);
    v.buttons[k].material.color.setHex(on?(frame?.feedback==='miss'?0xff7471:0xffd77c):i?0x4caa91:0xc57b86);
    v.buttons[k].position.y=on?1.247:1.266;
   }
   v.tex.needsUpdate=true;
  }
 }
 paint();
 function set(raw){
  frame=raw?{kind:raw.kind,phase:raw.phase,cursor:raw.cursor,round:raw.round,done:raw.done,left:raw.left,right:raw.right,feedback:raw.feedback,leftRow:raw.leftRow,rightRow:raw.rightRow}:null;
  paint();
 }
 function present(loaded,open){group.visible=!!loaded&&open;gate.visible=!!loaded&&!open;}
 const ray=new T.Raycaster(),location=new T.Vector2();
 function pick(camera,side,x,y){
  if(!group.visible||!frame||frame.done||frame.feedback||!slots[side]||
     ![x,y].every(v=>Number.isFinite(v)&&Math.abs(v)<=1))return null;
  if(frame.kind==='sequence'&&(side!==1||frame.phase!=='input'))return null;
  ray.setFromCamera(location.set(x,y),camera);
  return cabinetTile(ray.intersectObject(parts[side].plate,false)[0]?.uv);
 }
 function aim(camera,side){
  const z=slots[side];
  if(!Number.isFinite(z))return;
  // Fit the same physical screen on horizontal and narrow displays.
  const dist=Math.max(1.10,1.05/Math.max(camera.aspect,.38));
  camera.position.set(SCREEN_X-dist,SCREEN_Y+.008,z);
  camera.lookAt(SCREEN_X,SCREEN_Y-.145,z);
 }
 function dispose(){
  scene.remove(group);scene.remove(gate);
  for(const v of parts)v.tex.dispose();
  for(const root of [group,gate]){
   const mats=new Set();root.traverse(o=>{o.geometry?.dispose();if(o.material)mats.add(o.material);});
   for(const m of mats)m.dispose();
  }
 }
 return {set,present,aim,pick,dispose};
}
