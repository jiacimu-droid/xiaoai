import {knownSwatch,SWATCHES,swatchAim} from './tea-swatch.mjs';

// A small tabletop set on the unused north edge of the actual tea table.
// Probe the supplied art before mounting; do not float above edited maps.
export function buildSwatch(T,root){
 const center={x:-44.33,y:.6926,z:-1.736};
 const meshes=[];
 root.updateWorldMatrix(true,true);
 root.traverse(o=>{if(o.isMesh)meshes.push(o);});
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
 for(const dx of [-.34,-.17,0,.17,.34])for(const dz of [-.063,0,.063]){
  ray.set(new T.Vector3(center.x+dx,1.1,center.z+dz),down);
  const hit=ray.intersectObjects(meshes,false)[0];
  if(!hit?.object.name.endsWith('Warm_walnut')||Math.abs(hit.point.y-center.y)>.003)return null;
 }
 const group=new T.Group(), materials=[],geometries=[];
 group.name='WanderCostumeSwatches';group.visible=false;
 group.position.copy(root.worldToLocal(new T.Vector3(center.x,center.y,center.z)));
 root.add(group);
 const mat=(color,roughness=.72)=>{const m=new T.MeshStandardMaterial({color,roughness});materials.push(m);return m;};
 const maple=mat(0x946247),lining=mat(0x4c342e),trim=mat(0xdca458),silk=mat(0x2e545d,.43),
  thread=mat(0xd9a864,.67),paper=mat(0xeddcbb),buttons=mat(0xc6a68d,.25),lampMetal=mat(0x322b2c,.43);
 const box=(w,h,d,x,y,z,m)=>{const g=new T.BoxGeometry(w,h,d);geometries.push(g);
  const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);group.add(mesh);return mesh;};
 box(.668,.013,.123,0,.008,0,maple);box(.644,.002,.101,0,.016,0,lining);
 for(const side of [-1,1])box(.645,.010,.004,0,.02,side*.058,trim);
 // A single continuous 3D piece of fabric, with shallow compressed folds
 // and a turned hem rather than a row of separate solid blocks.
 const folds=(x,z)=>.024+.007*(1+Math.sin(x*103+z*21))+.004*Math.cos(z*64+x*15);
 silk.side=T.DoubleSide;
 const textile=new T.BufferGeometry(),verts=[],faces=[],tones=[];
 const nx=42,nz=11;
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  const u=i/nx,v=j/nz,x=-.16+u*.319+.006*Math.sin(v*Math.PI*1.7),
   z=-.043+v*.082+.004*Math.sin(u*Math.PI*2.4);
  verts.push(x,folds(x,z),z);
  const tint=.96+.045*Math.sin(i*2.5+j*1.9);
  tones.push(tint*.91,tint,tint);
  if(i<nx&&j<nz){
   const k=i+j*(nx+1),d=k+nx+1;
   faces.push(k,d,k+1,k+1,d,d+1);
  }
 }
 textile.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 textile.setAttribute('color',new T.Float32BufferAttribute(tones,3));
 textile.setIndex(faces);textile.computeVertexNormals();geometries.push(textile);
 silk.vertexColors=true;const cloth=new T.Mesh(textile,silk);group.add(cloth);
 const stitchGeometry=new T.BoxGeometry(.006,.0017,.0019);geometries.push(stitchGeometry);
 const stitches=new T.InstancedMesh(stitchGeometry,thread,44),pose=new T.Matrix4();
 let stitch=0;
 for(const z of [-.036,.032])for(let j=0;j<22;j++){
  const x=-.148+j*.014,z1=z+.004*Math.sin(((x+.16)/.319)*Math.PI*2.4);
  stitches.setMatrixAt(stitch++,pose.makeTranslation(x,folds(x,z1)+.002,z1));
 }
 stitches.instanceMatrix.needsUpdate=true;group.add(stitches);
 const card=box(.113,.009,.082,-.242,.027,-.001,paper);card.rotation.y=-.13;
 const weights=[];
 const weightGeo=new T.CylinderGeometry(.021,.030,.020,24);geometries.push(weightGeo);
 for(const x of [-.131,.131]){
  const g=new T.Mesh(weightGeo,buttons);g.position.set(x,.043,.019);g.visible=false;group.add(g);weights.push(g);
 }
 const coverMat=mat(0x788b79,.90);
 // Rounded, draped face using the same fine textile mesh, not a flat sprite.
 const cover=new T.Mesh(textile,coverMat);cover.position.y=.022;cover.scale.set(.54,1.01,.82);cover.visible=false;group.add(cover);
 coverMat.side=T.DoubleSide;
 for(let i=0;i<3;i++){
  const ring=new T.CylinderGeometry(.012,.012,.006,12);geometries.push(ring);
  const o=new T.Mesh(ring,buttons);o.position.set(-.266+.022*i,.037,.008+i*.007);group.add(o);
  box(.009,.002,.0015,o.position.x,.041,o.position.z,lining);
 }
 const lamp=new T.Group();group.add(lamp);
 const stem=box(.014,.14,.014,.246,.082,.020,lampMetal);
 const head=box(.071,.041,.043,.238,.164,.005,lampMetal);head.rotation.z=-.23;
 const face=box(.033,.022,.027,.195,.151,.007,paper);face.rotation.z=-.23;
 const foot=box(.094,.015,.078,.242,.024,.013,lampMetal);
 for(const mesh of [stem,head,face,foot])lamp.attach(mesh);
 const light=new T.PointLight(0xffbc79,.53,.56,2);light.position.set(.178,.138,-.018);lamp.add(light);
 // Moving between the two settings also moves the lamp's visible body.
 const set=(side,visible)=>{
  cloth.scale.set(1,1,1);cloth.position.y=0;stitches.visible=true;cover.visible=false;
  for(const w of weights)w.visible=false;
  const show=visible&&knownSwatch(side);
  group.visible=!!show;if(!show)return;
  lamp.scale.x=side==='left'?1:-1;
  light.color.setHex(SWATCHES[side].color);paper.emissive.copy(light.color);paper.emissiveIntensity=.18;
 };
 const frame=side=>knownSwatch(side)?{eye:SWATCHES[side].eye,aim:swatchAim,stillLife:true}:null;
 function setRain(ending,step){
  set('left',true);
  if(ending==='keep'&&step>=1){
   cloth.scale.set(.50,1.06,.75);cloth.position.y=.01;stitches.visible=false;cover.visible=step===2;
  }else if(ending==='move'){
   cloth.scale.set(step===0?.77:1,step===0?1.35:.88,1);
   stitches.visible=step>0;
   for(const w of weights)w.visible=step===2;
  }
 }
 return {set,setRain,frame,dispose(){group.removeFromParent();stitches.dispose();for(const g of geometries)g.dispose();for(const m of materials)m.dispose();}};
}
