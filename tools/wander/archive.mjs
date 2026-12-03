// Wander local asset extraction. Only selected payloads are retained in memory.
const MAX_ENTRY=96*1024*1024,MAX_TOTAL=160*1024*1024,MAX_INDEX=32*1024*1024,MAX_TAR=12*1024*1024*1024;
const decoder=new TextDecoder();
const str=b=>decoder.decode(b).replace(/\0.*$/s,"");
const pathSafe=s=>{const p=s.replace(/\\/g,"/");if(!p||p.startsWith("/")||/^[A-Za-z]:/.test(p)||p.split("/").some(x=>!x||x==="."||x===".."))throw Error("不安全的资源路径："+s);return p};
const suffix=p=>p.toLowerCase().split(".").pop();
export const modelKind=p=>["fbx","obj","glb"].includes(suffix(p))?suffix(p):null;
export const auxiliaryKind=p=>["png","jpg","jpeg","webp","bmp","tga","mtl"].includes(suffix(p));
const u16=(b,o)=>new DataView(b.buffer,b.byteOffset,b.byteLength).getUint16(o,true);
const u32=(b,o)=>new DataView(b.buffer,b.byteOffset,b.byteLength).getUint32(o,true);
const bytes=async(f,a,b)=>new Uint8Array(await f.slice(a,b).arrayBuffer());
const abort=s=>{if(s?.aborted)throw new DOMException("已取消","AbortError");};
const crcTable=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);return n>>>0});
export function crc32(b){let c=0xffffffff;for(const x of b)c=(c>>>8)^crcTable[(c^x)&255];return (c^0xffffffff)>>>0}
function octal(b){const s=str(b).trim();if(!/^[0-7]+$/.test(s))throw Error("TAR 数值损坏");const n=parseInt(s,8);if(!Number.isSafeInteger(n))throw Error("TAR 数值超限");return n}
export function tarHeader(h){
 if(h.every(x=>x===0))return null;
 let sum=0;for(let i=0;i<512;i++)sum+=i>=148&&i<156?32:h[i];
 if(sum!==octal(h.subarray(148,156)))throw Error("TAR 文件头校验失败");
 const name=str(h.subarray(0,100)),prefix=str(h.subarray(345,500));
 return {name:prefix?prefix+"/"+name:name,size:octal(h.subarray(124,136)),type:h[156]};
}
async function walkTar(f,visitor,{signal,progress=()=>{}}={}){
 if(typeof DecompressionStream!=="function")throw Error("当前 WebView 不支持流式 gzip，请更新系统 WebView");
 const reader=f.stream().pipeThrough(new DecompressionStream("gzip")).getReader();
 let b=new Uint8Array(),at=0,total=0,count=0,last=0;
 async function consume(n,keep){
  if(n<0||total+n>MAX_TAR)throw Error("解压数据过大");
  const out=keep?new Uint8Array(n):null;let done=0;
  while(done<n){abort(signal);if(at===b.length){const r=await reader.read();if(r.done)throw Error("TAR 内容截断");b=r.value;at=0;if(!b.length)continue}const k=Math.min(n-done,b.length-at);if(keep)out.set(b.subarray(at,at+k),done);at+=k;done+=k}
  total+=n;if(total-last>=8*1024*1024){progress(total);last=total}return out;
 }
 try{while(true){abort(signal);const h=tarHeader(await consume(512,true));if(!h)break;if(++count>400000)throw Error("资源条目过多");let used=false;await visitor(h,async(limit=MAX_ENTRY)=>{if(used||h.size>limit)throw Error("资源读取超限："+h.name);used=true;return consume(h.size,true)});if(!used)await consume(h.size,false);const pad=(512-h.size%512)%512;if(pad)await consume(pad,false)}}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
}
const member=h=>(h.type===0||h.type===48)?/^(?:\.\/)?([0-9a-f]{32})\/(asset|pathname|asset\.meta)$/i.exec(h.name):null;
async function unityIndex(f,opts){
 const groups=new Map();
 await walkTar(f,async(h,take)=>{const m=member(h);if(!m)return;const r=groups.get(m[1])||{key:m[1]};groups.set(m[1],r);if(m[2]==="pathname")r.path=pathSafe(str(await take(16384)).trim());if(m[2]==="asset")r.size=h.size},opts);
 const items=[...groups.values()].filter(e=>e.path&&Number.isSafeInteger(e.size));
 if(!items.length)throw Error("未找到 UnityPackage GUID 资源");
 return {kind:"unity",items};
}
async function zipIndex(f,opts){
 const tail=await bytes(f,Math.max(0,f.size-65557),f.size);let end=-1;
 for(let i=tail.length-22;i>=0;i--)if(u32(tail,i)===0x06054b50&&i+22+u16(tail,i+20)===tail.length){end=i;break}
 if(end<0)throw Error("ZIP 中央目录未找到，文件可能损坏或缺少分卷");
 const n=u16(tail,end+10),size=u32(tail,end+12),offset=u32(tail,end+16);
 if(u16(tail,end+4)||u16(tail,end+6)||u16(tail,end+8)!==n||n===65535||size===0xffffffff||offset===0xffffffff)throw Error("暂不支持分卷 ZIP 或 ZIP64");
 if(size>MAX_INDEX||offset+size>f.size)throw Error("ZIP 中央目录过大或损坏");
 const c=await bytes(f,offset,offset+size),items=[],seen=new Set();let p=0;
 for(let i=0;i<n;i++){
  abort(opts.signal);if(p+46>c.length||u32(c,p)!==0x02014b50)throw Error("ZIP 中央目录损坏");
  const flags=u16(c,p+8),method=u16(c,p+10),crc=u32(c,p+16),compressed=u32(c,p+20),length=u32(c,p+24),nl=u16(c,p+28),extra=u16(c,p+30),comment=u16(c,p+32),disk=u16(c,p+34),local=u32(c,p+42),next=p+46+nl+extra+comment;
  if(next>c.length)throw Error("ZIP 文件名损坏");const raw=decoder.decode(c.subarray(p+46,p+46+nl));p=next;if(raw.endsWith("/"))continue;
  if(disk||compressed===0xffffffff||length===0xffffffff||local===0xffffffff)throw Error("暂不支持 ZIP64 或分卷");
  const path=pathSafe(raw);if(seen.has(path))throw Error("ZIP 重复路径："+path);seen.add(path);items.push({key:String(i),path,size:length,compressed,local,flags,method,crc});
 }
 return {kind:"zip",items};
}
export async function indexArchive(f,opts={}){
 const b=await bytes(f,0,8);abort(opts.signal);
 if(b[0]===31&&b[1]===139)return unityIndex(f,opts);
 if(b[0]===80&&b[1]===75)return zipIndex(f,opts);
 if(b[0]===82&&b[1]===97&&b[2]===114&&b[3]===33)throw Error("已识别 RAR。当前转换器尚不支持 RAR；请使用手机解压软件先提取其中的模型，或选择 ZIP。");
 if(modelKind(f.name))return {kind:"single",items:[{key:"single",path:pathSafe(f.name),size:f.size}]};
 throw Error("不支持该格式：请选择 UnityPackage、ZIP、FBX、OBJ 或 GLB");
}
export async function extractEntries(f,index,keys,inflateRaw,opts={}){
 if(!keys.length||new Set(keys).size!==keys.length)throw Error("无有效资源选择");
 const byKey=new Map(index.items.map(e=>[e.key,e])),entries=keys.map(k=>byKey.get(k));
 if(entries.some(e=>!e||e.size>MAX_ENTRY)||entries.reduce((s,e)=>s+e.size,0)>MAX_TOTAL)throw Error("资源超过本次手机内存保护上限，请减少选择");
 const out=new Map();
 if(index.kind==="unity"){
  const wanted=new Map(entries.map(e=>[e.key,e]));
  await walkTar(f,async(h,take)=>{const m=member(h);if(!m||m[2]!=="asset"||!wanted.has(m[1]))return;const e=wanted.get(m[1]);if(h.size!==e.size||out.has(e.path))throw Error("Unity 资源索引不一致");out.set(e.path,await take())},opts);
 }else if(index.kind==="zip"){
  for(const e of entries){
   abort(opts.signal);if(e.flags&1||e.compressed>MAX_ENTRY)throw Error("不支持加密或过大 ZIP 条目");
   const h=await bytes(f,e.local,e.local+30);if(h.length!==30||u32(h,0)!==0x04034b50||u16(h,8)!==e.method)throw Error("ZIP 本地文件头损坏");
   const start=e.local+30+u16(h,26)+u16(h,28);if(start+e.compressed>f.size)throw Error("ZIP 条目截断");
   const packed=await bytes(f,start,start+e.compressed);
   const data=e.method===0?packed:e.method===8?inflateRaw(packed,e.size):null;
   if(!data||data.length!==e.size||crc32(data)!==e.crc)throw Error("ZIP 解压或 CRC 校验失败："+e.path);
   out.set(e.path,data);
  }
 }else if(index.kind==="single"){out.set(entries[0].path,await bytes(f,0,f.size))}else throw Error("未知资源类型");
 if(out.size!==entries.length)throw Error("部分资源未能提取");return out;
}
