// Extra residents use only local avatars already installed by the Android host.
import {createWalkSurface} from './world-core.mjs';
const catalog=[
 ['sanemi','不死川实弥','老街西口',['n2','s2','n3','s3'],'沿街走吧，路口看清了再过。'],
 ['obanai','伊黑小芭内','旧鸟居',['s12','n13','s13','n11'],'鸟居这边窄，给经过的人留一点空。'],
 ['tengen','宇髄天元','银灯街',['newstreet_6_side','newstreet_10_side','newstreet_4_side','n14'],'再往前走，街灯亮起来会更好看。'],
 ['giyu','富冈义勇','河畔步道',['river_path_3','river_turn','river_view','river_landing'],'河边安静。想坐一会儿的话，前面有长椅。'],
 ['gyomei','悲鸣屿行冥','西边茶间外',['tea_street','river_entrance','river_landing','n0'],'不用赶。把脚步放慢一点，留心身边的人。'],
 ['muichiro','时透无一郎','地铁西口外',['metro_mouth','newstreet_24_side','newstreet_23','n10'],'刚才望着天空走了神。你也是来认路的吗？'],
 ['kyojuro','炼狱杏寿郎','街角店外',['newstreet_20_side','newstreet_22_side','newstreet_19','n13'],'沿着灯亮的地方走吧。走一圈回来，再找点东西吃。'],
 ['mitsuri','甘露寺蜜璃','雾汀百货附近',['river_west_2','river_west_1','mall_lobby','river_path_2'],'那边的柜台有小摆件！如果带回家，放在书桌上一定很好看。'],
 ['shinobu','蝴蝶忍','东广场长街',['east_avenue_s2','east_avenue_s3','east_avenue_n3','n9'],'广场另一侧还有条能走回来的路。要不要换个方向逛逛？'],
];
const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const closeToSegment=(p,a,b)=>{
 const x=b.x-a.x,z=b.z-a.z,q=x*x+z*z;
 if(!q)return d(p,a);
 const t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.z-a.z)*z)/q));
 return Math.hypot(p.x-a.x-x*t,p.z-a.z-z*t);
};
export function withHashiraResidents(manifest){
 if(manifest?.hashiraLocal!==true||manifest.hashiraPlaced||!manifest.layout?.terrain)return manifest;
 const {layout}=manifest,listed=manifest.residentPlan??[],by=new Map(layout.nodes.map(n=>[n.id,n])),
  edges=layout.edges.map(([a,b])=>[by.get(a),by.get(b)]).filter(x=>x.every(Boolean));
 const used=new Set(Object.values(manifest.actors??{}).map(a=>a.url));
 let obstacles=[...(layout.terrain.obstacles??[])];
 const added=[];
 for(const [key,name,area,anchors,line] of catalog){
  const id='hashira_'+key,url='avatars/'+key+'.glb',meetId=id+'_meet';
  if(used.has(url)||by.has(meetId)||listed.some(x=>x.id===id))continue;
  const ground=createWalkSurface({...layout.terrain,obstacles});
  let chosen=null;
  find:for(const anchor of anchors.map(k=>by.get(k)).filter(Boolean)){
   for(const radius of [2.1,2.6,3.1,3.55])for(let step=0;step<24;step++){
    const angle=step*Math.PI/12,x=anchor.x+radius*Math.cos(angle),z=anchor.z+radius*Math.sin(angle);
    if(!ground.allowed(x,z))continue;
    const p={x,z,y:ground.heightAt(x,z)??anchor.y};
    if(Math.abs(p.y-anchor.y)>.16)continue;
    const mx=x-1.34*Math.cos(angle),mz=z-1.34*Math.sin(angle),y=ground.heightAt(mx,mz)??anchor.y;
    const meet={id:meetId,x:mx,z:mz,y};
    if(Math.abs(y-p.y)>.16||d(anchor,meet)<.56||
     !ground.clearLine(anchor,meet)||!ground.clearLine(p,meet)||
     edges.some(([a,b])=>closeToSegment(p,a,b)<.92)||
     [...listed,...added].some(o=>d(o.p,p)<2.25||d(o.meet,meet)<1.12))continue;
    const rect=[x-.32,x+.32,z-.32,z+.32];
    const next=createWalkSurface({...layout.terrain,obstacles:[...obstacles,rect]});
    if(!next.clearLine(anchor,meet)||!next.clearLine(meet,anchor))continue;
    chosen={id,name,area:anchor.id===anchors[0]||anchor.id===anchors[1]?area:'东京街区',
     url,p,yaw:Math.atan2(mx-x,mz-z),meet,anchor:anchor.id,zone:'visitor',visitor:true,line,standingCollider:rect};
    obstacles.push(rect);edges.push([anchor,meet]);break find;
   }
  }
  if(chosen)added.push(chosen);
 }
 if(!added.length)return manifest;
 return {...manifest,hashiraPlaced:true,residentPlan:[...listed,...added],
  layout:{...layout,terrain:{...layout.terrain,obstacles},nodes:[...layout.nodes,...added.map(r=>r.meet)],
   edges:[...layout.edges,...added.map(r=>[r.anchor,r.meet.id])]}};
}
