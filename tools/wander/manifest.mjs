// Validate the local resource pack before constructing the simulation or loading GPU assets.
export function validateWanderManifest(m){
  const err=message=>{throw new Error(message)};
  const obj=x=>x&&typeof x==="object"&&!Array.isArray(x);
  const id=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,96}$/.test(x);
  const local=x=>typeof x==="string"&&/^[A-Za-z0-9_./-]+\.glb$/i.test(x)&&!x.startsWith("/")&&!x.split("/").some(p=>p===".."||p==="."||p==="");
  const finite=Number.isFinite;
  if(!obj(m)||m.version!==1||!obj(m.layout)||!obj(m.actors))err("Expected Wander resource manifest v1");
  const l=m.layout;
  if(!Array.isArray(l.nodes)||!l.nodes.length||!Array.isArray(l.edges)||!Array.isArray(l.chunks)||!l.chunks.length||!obj(l.spawn))err("Missing map or navigation data");
  const nodes=new Set(),chunks=new Set();
  for(const n of l.nodes){if(!obj(n)||!id(n.id)||nodes.has(n.id)||![n.x,n.y,n.z].every(finite))err("Invalid navigation node");nodes.add(n.id);}
  for(const e of l.edges)if(!Array.isArray(e)||e.length!==2||!nodes.has(e[0])||!nodes.has(e[1])||e[0]===e[1])err("Invalid navigation edge");
  for(const c of l.chunks){
    if(!obj(c)||!id(c.id)||chunks.has(c.id)||!local(c.url)||![c.minX,c.maxX,c.minZ,c.maxZ].every(finite)||c.maxX<c.minX||c.maxZ<c.minZ)err("Invalid map chunk");
    chunks.add(c.id);
  }
  for(const role of ["player","companion"]){
    if(!nodes.has(l.spawn[role]))err("Missing spawn "+role);
    const a=m.actors[role];
    if(!obj(a)||!local(a.url)||!finite(a.scale??1)||(a.scale??1)<=0||!finite(a.yawOffset??0)||!obj(a.clips))err("Invalid actor "+role);
    for(const state of ["idle","walk","run"])if(typeof a.clips[state]!=="string"||!a.clips[state].trim())err("Missing "+role+" "+state+" animation mapping");
  }
  const nodesById=new Map(l.nodes.map(n=>[n.id,n]));
  const neighbors=new Map(l.nodes.map(n=>[n.id,[]]));
  for(const [a,b] of l.edges){const u=nodesById.get(a),v=nodesById.get(b);if(Math.hypot(u.x-v.x,u.y-v.y,u.z-v.z)<.000001)err("Zero length edge");neighbors.get(a).push(b);neighbors.get(b).push(a);}
  const visited=new Set([l.spawn.player]),q=[l.spawn.player];
  for(let i=0;i<q.length;i++)for(const b of neighbors.get(q[i]))if(!visited.has(b)){visited.add(b);q.push(b);}
  if(!visited.has(l.spawn.companion))err("Player and companion spawn in disconnected areas");
  for(const role of ["player","companion"]){const n=nodesById.get(l.spawn[role]);if(!l.chunks.some(c=>n.x>=c.minX&&n.x<=c.maxX&&n.z>=c.minZ&&n.z<=c.maxZ))err("Spawn outside map chunks: "+role);}
  return m;
}
