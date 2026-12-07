// Shared deterministic story. The host may decide where its own role goes, but
// only real map positions plus a player interaction advance the journal.
export const LETTER = Object.freeze({entrance:'newstreet_0',playerClue:'newstreet_24',partnerClue:'newstreet_22',gate:'n12',partnerGates:Object.freeze(['s12','north_12'])});
export const storyLabels=Object.freeze([
 '鸟居旁的旧纪念册夹着一张便签。靠近鸟居，读读它。',
 '沿新街走到尽头，找便签上提到的夹页。',
 '还有半张夹页。你在街尾，请同伴到街尾前的落脚点，一起拼合。',
 '把拼好的夹页带回鸟居，两个人到齐后，把今晚写进纪念册。',
 '「第一盏为你留的灯」已收入纪念册。今晚的街仍然可以自由散步。',
]);
export const storyText=Object.freeze([
  '便签：如果今晚有人找到这页，请沿路走到最后一盏灯下。别一个人来。',
  '信纸从中间撕开了。另一半就在不远处，可以分头找。',
  '两张纸合在一起：「以后有谁经过这里，我都想给你留一盏灯。」',
  '你们在纪念册写下了今晚的经过。街灯还亮着，要不要再走一会儿？',
 ]);
const collectedNotes=Object.freeze([0,1,2,3].map(n=>Object.freeze(storyText.slice(0,n))));
export function openingNotes(index){
 return Number.isInteger(index)&&index>=1&&index<=3?collectedNotes[index]:collectedNotes[0];
}
const verbs=['读便签','拾起夹页','一起拼合','写入纪念册'];
export function createStreetStory(nodes, initial=0){
 const byId=new Map(nodes.map(n=>[n.id,n]));
 const available=Object.values(LETTER).flat().every(id=>byId.has(id));
 let progress=Number.isInteger(initial)&&initial>=0&&initial<=4?initial:0;
 const at=(actor,id,r=.68)=>{
  const n=byId.get(id);
  return n&&actor&&!actor.moving&&actor.target===null&&Math.hypot(n.x-actor.x,n.z-actor.z)<r;
 };
 function inspect(view,lanternStage){
  if(!available||lanternStage!==2)return null;
  const p=view.player,c=view.companion,index=progress;
  const node=index===1||index===2?LETTER.playerClue:LETTER.gate;
  const playerReady=at(p,node);
  const partnerReady=index===2?at(c,LETTER.partnerClue):index===3?LETTER.partnerGates.some(id=>at(c,id)):true;
  return {index,node:index<4?node:null,verb:verbs[index]||null,label:storyLabels[index],canAct:index<4&&playerReady&&partnerReady,
   needsPartner:playerReady&&!partnerReady,partnerNode:index===2?LETTER.partnerClue:index===3?LETTER.partnerGates[0]:null};
 }
 return {inspect,advance(view,lanternStage,persist){
   const state=inspect(view,lanternStage);
   if(!state?.canAct)return null;
   const next=progress+1;
   // Persist the exact next beat before exposing it to props, navigation,
   // unlocks or a role's memory receipt. A failed write remains retryable.
   persist?.({progress:next});
   progress=next;
   return inspect(view,lanternStage);
 },serialize:()=>({progress})};
}

// The two halves in the street are the things the story actually asks you
// to find. Render them only after the correct chapter has made them real.
export function makeOpeningLetterProps(T,scene,nodes){
 const by=new Map(nodes.map(n=>[n.id,n]));
 const sites=[LETTER.gate,LETTER.playerClue,LETTER.partnerClue].map(id=>by.get(id));
 if(sites.some(p=>!p||![p.x,p.y,p.z].every(Number.isFinite)))return null;
 const group=new T.Group();group.name='OpeningLetterProps';group.visible=false;scene.add(group);
 const paper=new T.MeshStandardMaterial({color:0xffdea2,roughness:.92,emissive:0x43250f,emissiveIntensity:.2,side:T.DoubleSide});
 const ink=new T.MeshBasicMaterial({color:0x694938,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1});
 const stroke=new T.PlaneGeometry(1,1);
 function sheet(name,site,angle,width,ripped){
  const shape=new T.Shape();
  shape.moveTo(-width/2,-.153);shape.lineTo(width/2,-.153);
  if(ripped){shape.lineTo(width/2-.036,-.07);shape.lineTo(width/2,.025);shape.lineTo(width/2-.043,.090);}
  shape.lineTo(width/2,.153);shape.lineTo(-width/2,.153);shape.closePath();
  const mesh=new T.Mesh(new T.ShapeGeometry(shape),paper),own=new T.Group();own.name=name;own.add(mesh);group.add(own);
  for(let i=0;i<4;i++){
   const mark=new T.Mesh(stroke,ink);mark.position.set(-.008,.079-i*.048,.003);
   mark.scale.set(width*(i===3?.52:.69),.012,1);own.add(mark);
  }
  // The old street's node lies just under the visible asphalt.
  own.position.set(site.x-.46,site.y+(site.id===LETTER.gate?.103:.082),site.z-.30);
  own.rotation.set(-Math.PI/2,0,angle);
  return own;
 }
 // The returned letter belongs in a book, not on the original scrap.
 const book=new T.Group();book.name='ToriGateJournal';group.add(book);
 book.position.copy(new T.Vector3(sites[0].x-.50,sites[0].y+.087,sites[0].z-.31));
 book.rotation.y=-.18;
 const cover=new T.MeshStandardMaterial({color:0x753638,roughness:.88});
 const binding=new T.MeshStandardMaterial({color:0xbc8952,roughness:.78});
 const bookParts=[];
 function slab(w,h,d,x,y,z,material){
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);
  mesh.position.set(x,y,z);book.add(mesh);bookParts.push(mesh);return mesh;
 }
 slab(.80,.034,.47,0,.021,0,cover);
 slab(.035,.050,.45,0,.029,0,binding);
 for(const side of [-1,1]){
  const page=slab(.366,.024,.426,side*.193,.041,0,paper);
  page.rotation.z=side*.023;
  for(let i=0;i<4;i++)slab(.22-(i===3?.065:0),.001,.009,side*.193,.061,-.102+i*.056,ink);
 }
 const seal=slab(.073,.005,.076,.27,.065,.12,binding);seal.rotation.y=.22;
 const pieces=[sheet('ToriGateNote',sites[0],.18,.45,false),sheet('NearHalfLetter',sites[1],-.3,.40,true),
  sheet('FarHalfLetter',sites[2],.43,.38,true)];
 let stage=null,progress=null;
 function show(s,n){
  if(stage===s&&progress===n)return;stage=s;progress=n;
  pieces[0].visible=s===2&&n===0;book.visible=s===2&&(n===3||n===4);seal.visible=n===4;
  pieces[1].visible=s===2&&n===1;
  pieces[2].visible=s===2&&(n===1||n===2);
 }
 show(-1,null);
 return {group,show,frame(p){group.visible=(book.visible&&Math.hypot(p.x-sites[0].x,p.z-sites[0].z)<24)||pieces.some((mesh,i)=>mesh.visible&&Math.hypot(p.x-sites[i].x,p.z-sites[i].z)<24);},
  dispose(){group.removeFromParent();for(const root of pieces)root.children[0].geometry.dispose();for(const mesh of bookParts)mesh.geometry.dispose();cover.dispose();binding.dispose();paper.dispose();ink.dispose();stroke.dispose();}};
}
