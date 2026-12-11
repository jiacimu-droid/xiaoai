import {isRiverTurned} from './lounge-return-puzzle.mjs';
import {BOOK_POINT,BOOK_PAGES,RIVER_TILES} from './lounge-book.mjs';

// Reuse the original book's place, colors and size on the low table.
// Two hinged paper leaves, neither geometry nor shadow is part of collision.
export function buildLoungeBook(T,wood,linen,seam){
 const group=new T.Group();group.name='RiverLoungeBook';group.position.set(BOOK_POINT[0],.581,BOOK_POINT[2]);group.rotation.y=.23;
 const cube=new T.BoxGeometry(1,1,1),folio=new T.Group();folio.name='OpenBookPages';group.add(folio);
 const mesh=(p,m,x,y,z,w,h,d)=>{
  const o=new T.Mesh(cube,m);o.position.set(x,y,z);o.scale.set(w,h,d);p.add(o);return o;
 };
 const closed=new T.Group();closed.name='ClosedBookCover';group.add(closed);
 mesh(closed,wood,0,.021,0,.28,.042,.203);
 mesh(closed,seam,0,.041,0,.263,.006,.192);
 const anchor=new T.Group();folio.add(anchor);
 const movingLeaf=new T.Group();movingLeaf.name='TurningBookPage';movingLeaf.position.set(0,.041,0);folio.add(movingLeaf);
 for(const sign of [-1,1]){
  mesh(folio,wood,sign*.105,.011,0,.212,.018,.197);
  mesh(folio,linen,sign*.102,.030,0,.205,.023,.186);
 }
 mesh(folio,seam,0,.025,0,.012,.020,.19);
 mesh(movingLeaf,linen,.10,.002,0,.199,.006,.177);
 const rows=[];
 for(const sign of [-1,1])for(let k=0;k<6;k++){
  const width=k===5?.061:.118-(k%3)*.013;
  rows.push(mesh(anchor,seam,sign*.106,.043,.055-k*.021,width,.0012,.0019));
 }
 // Fold-out tray with independent physical pieces; safe above the existing
 // tabletop and entirely outside the navigation/collision scene.
 const tray=new T.Group();tray.name='RiverInlayTray';group.add(tray);tray.position.set(.035,0,-.045);tray.visible=false;
 mesh(tray,wood,0,.017,0,.36,.034,.53);
 mesh(tray,linen,0,.035,0,.338,.006,.507);
 const dark=new T.MeshStandardMaterial({color:0x364250,roughness:.72});
 const blue=new T.MeshStandardMaterial({color:0x37768d,roughness:.59});
 const white=new T.MeshStandardMaterial({color:0xcee4dc,roughness:.78});
 const paints=RIVER_TILES.map(tile=>new T.MeshStandardMaterial({color:tile.color,roughness:.62}));
 const step=.150,lx=-.086,rx=.096;
 const slots=Array.from({length:3},(_,i)=>mesh(tray,dark,lx,.043,(1-i)*step,.136,.008,.142));
 let placedIds=null;
 const parts=RIVER_TILES.map((tile,i)=>{
  const key=new T.Group();key.name='RiverTile_'+tile.id;tray.add(key);
  mesh(key,paints[i],0,.013,0,.128,.026,.148);
  // River flows from positive Z to negative Z. Ends of neighboring
  // pieces agree only in the correct arrangement.
  const x1=tile.inlet*.038,x2=tile.outlet*.038;
  mesh(key,blue,x1,.029,.053,.023,.004,.040);
  mesh(key,blue,x2,.029,-.053,.023,.004,.040);
  const middle=mesh(key,blue,(x1+x2)/2,.029,0,.023,.004,Math.hypot(x2-x1,.107));
  middle.rotation.y=Math.atan2(x1-x2,.107);
  if(tile.id==='bridge'){
   mesh(key,wood,0,.035,0,.119,.008,.027);
   for(const z of [-.013,.013])mesh(key,linen,0,.042,z,.116,.010,.004);
  }else if(tile.id==='spring'){
   for(const x of [-.047,.04])mesh(key,white,x,.032,.045,.019,.010,.018).rotation.y=.45;
  }else{
   for(const z of [-.043,-.057])mesh(key,white,.002,.032,z,.038,.002,.003);
  }
  return key;
 });
 function setPuzzle(puzzle){
  tray.visible=puzzle!==null;placedIds=puzzle?.slots??null;
  if(puzzle===null)return;
  folio.visible=false;movingLeaf.visible=false;
  const spare=['mouth','spring','bridge'];
  RIVER_TILES.forEach(({id},i)=>{
   const slot=puzzle.slots.indexOf(id),z=(1-(slot<0?spare.indexOf(id):slot))*step;
   parts[i].position.set(slot<0?rx:lx,.043,z);
   parts[i].rotation.y=slot>=0&&isRiverTurned(puzzle,id)?Math.PI:0;
  });
 }
 let active=null,prior=null,turnAt=0;
 function choose(page,now){
  const wasTray=tray.visible;setPuzzle(null);
  if(page!==null&&(!Number.isInteger(page)||page<0||page>=BOOK_PAGES.length))return false;
  if(page===active&&!wasTray)return true;
  prior=active;active=page;turnAt=Number.isFinite(now)?now:0;
  closed.visible=active===null;folio.visible=active!==null;
  for(let i=0;i<rows.length;i++)rows[i].visible=(i+active)%6!==(active+4)%6||i%3===0;
  movingLeaf.visible=prior!==null&&active!==null;
  return true;
 }
 function selectPiece(id){
  for(const [i,part] of parts.entries()){
   const key=RIVER_TILES[i].id;
   part.position.y=.043+(placedIds&&!placedIds.includes(key)&&id===key ? .018 : 0);
  }
 }
 function hitPiece(ray,root=tray){
  if(!tray.visible||!placedIds)return null;
  const object=ray.intersectObject(root,true).find(({object})=>{
   for(let n=object;n;n=n.parent)if(!n.visible)return false;
   return true;
  })?.object;
  for(let n=object;n&&n!==tray;n=n.parent){
   const i=slots.indexOf(n);
   if(i!==-1)return {slot:i};
   const piece=parts.indexOf(n);
   if(piece!==-1){
    const id=RIVER_TILES[piece].id,placed=placedIds.indexOf(id);
    return placed<0?{id}:{slot:placed};
   }
  }
  return null;
 }
 function frame(now){
  if(!movingLeaf.visible)return;
  const t=Math.min(1,Math.max(0,(now-turnAt)/340));
  const smooth=t*t*(3-2*t);
  movingLeaf.rotation.z=Math.PI*(active>prior?smooth:1-smooth);
  if(t===1)movingLeaf.visible=false;
 }
 folio.visible=movingLeaf.visible=false;
 return {group,choose,frame,setPuzzle,selectPiece,hitPiece,get page(){return active;},dispose(){group.removeFromParent();cube.dispose();[dark,blue,white,...paints].forEach(material=>material.dispose());}};
}
