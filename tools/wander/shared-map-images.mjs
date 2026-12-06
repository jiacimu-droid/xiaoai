// Three.js owns the GPU handles. Only byte-identical embedded map images
// can share a Source; material, sampling and UV state remain independent.
export async function embeddedMapImageKeys(root,parser,images,subtle=globalThis.crypto?.subtle){
  if(!images||!subtle||!parser?.json||!parser.associations||!parser.getDependency)return null;
  const groups=new Map(),digests=new Map();
  root.traverse(o=>{
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      if(!m)continue;
      for(const t of Object.values(m)){
        if(!t?.isTexture||!images.has(t.image))continue;
        if(!groups.has(t.image))groups.set(t.image,new Set());
        groups.get(t.image).add(t);
      }
    }
  });
  function key(t){
    const index=parser.associations.get(t)?.textures, def=parser.json.textures?.[index];
    if(!def||Object.keys(def.extensions??{}).length)return null;
    const im=parser.json.images?.[def.source],ix=im?.bufferView;
    if(!Number.isSafeInteger(ix)||ix<0||im.uri||!['image/png','image/jpeg'].includes(im.mimeType))return null;
    if(!digests.has(ix))digests.set(ix,Promise.resolve().then(()=>parser.getDependency('bufferView',ix))
      .then(b=>subtle.digest('SHA-256',b)).then(b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('')).catch(()=>null));
    return digests.get(ix).then(d=>d?im.mimeType+':'+d:null);
  }
  const entries=await Promise.all([...groups].map(async ([image,textures])=>{
    const list=[...textures],keys=await Promise.all(list.map(key)),k=keys[0];
    return k&&keys.every(x=>x===k)?[image,list,k]:null;
  }));
  return entries.filter(Boolean);
}
export function createMapImagePool(){
  const byKey=new Map(),byImage=new Map();
  function own(images,entries){
    if(!images||!entries?.length)return images;
    for(const [im,textures,k] of entries){
      const source=textures[0]?.source;
      if(!source||source.data!==im||textures.some(t=>t.image!==im))continue;
      let hit=byKey.get(k);
      if(!hit){
        hit={key:k,source,image:im,refs:1};
        byKey.set(k,hit);byImage.set(im,hit);
        continue;
      }
      if(hit.image===im)continue;
      const already=images.has(hit.image);
      for(const t of textures)t.source=hit.source;
      images.delete(im);im.close();
      if(!already){images.add(hit.image);hit.refs++;}
    }
    return images;
  }
  function release(images){
    if(!images)return;
    for(const im of images){
      const e=byImage.get(im);
      if(e&&--e.refs>0)continue;
      if(e){byImage.delete(im);byKey.delete(e.key);}
      im.close();
    }
    images.clear();
  }
  return {own,release};
}
