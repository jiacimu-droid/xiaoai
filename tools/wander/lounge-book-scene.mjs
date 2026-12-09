import {BOOK_POINT,BOOK_PAGES} from './lounge-book.mjs';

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
 let active=null,prior=null,turnAt=0;
 function choose(page,now){
  if(page!==null&&(!Number.isInteger(page)||page<0||page>=BOOK_PAGES.length))return false;
  if(page===active)return true;
  prior=active;active=page;turnAt=Number.isFinite(now)?now:0;
  closed.visible=active===null;folio.visible=active!==null;
  for(let i=0;i<rows.length;i++)rows[i].visible=(i+active)%6!==(active+4)%6||i%3===0;
  movingLeaf.visible=prior!==null&&active!==null;
  return true;
 }
 function frame(now){
  if(!movingLeaf.visible)return;
  const t=Math.min(1,Math.max(0,(now-turnAt)/340));
  const smooth=t*t*(3-2*t);
  movingLeaf.rotation.z=Math.PI*(active>prior?smooth:1-smooth);
  if(t===1)movingLeaf.visible=false;
 }
 folio.visible=movingLeaf.visible=false;
 return {group,choose,frame,get page(){return active;},dispose(){group.removeFromParent();cube.dispose();}};
}
