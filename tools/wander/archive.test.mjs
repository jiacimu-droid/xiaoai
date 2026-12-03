import test from "node:test";
import assert from "node:assert/strict";
import {gzipSync,deflateRawSync,inflateRawSync} from "node:zlib";
import {crc32,tarHeader,indexArchive,extractEntries} from "./archive.mjs";
const enc=s=>Buffer.from(s,"utf8");
function tarEntry(name,data){
 const h=Buffer.alloc(512);h.write(name);h.write("0000644\0",100);h.write(data.length.toString(8).padStart(11,"0")+"\0",124);h.fill(32,148,156);h[156]=48;h.write("ustar\0",257);
 const sum=h.reduce((s,b)=>s+b,0);h.write(sum.toString(8).padStart(6,"0")+"\0 ",148);
 return Buffer.concat([h,data,Buffer.alloc((512-data.length%512)%512)]);
}
function unity(path="Assets/城市/Model.fbx"){
 const id="1234567890abcdef1234567890abcdef",other="abcdef1234567890abcdef1234567890";
 return new File([gzipSync(Buffer.concat([
 tarEntry(id+"/asset",enc("real bytes")),tarEntry(other+"/pathname",enc("Assets/Texture.png")),
 tarEntry(id+"/pathname",enc(path)),tarEntry(other+"/asset",enc("texture")),Buffer.alloc(1024)]))],"map.unitypackage");
}
function zip(path="Model.obj",{method=8,badCrc=false}={}){
 const name=enc(path),data=enc("v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3"),packed=method===8?deflateRawSync(data):data,crc=(crc32(data)+(badCrc?1:0))>>>0;
 const h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50);h.writeUInt16LE(20,4);h.writeUInt16LE(0x800,6);h.writeUInt16LE(method,8);h.writeUInt32LE(crc,14);h.writeUInt32LE(packed.length,18);h.writeUInt32LE(data.length,22);h.writeUInt16LE(name.length,26);
 const local=Buffer.concat([h,name,packed]),c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(0x800,8);c.writeUInt16LE(method,10);c.writeUInt32LE(crc,16);c.writeUInt32LE(packed.length,20);c.writeUInt32LE(data.length,24);c.writeUInt16LE(name.length,28);
 const dir=Buffer.concat([c,name]),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(1,8);end.writeUInt16LE(1,10);end.writeUInt32LE(dir.length,12);end.writeUInt32LE(local.length,16);
 return {file:new File([local,dir,end],"model.zip"),data};
}
test("CRC32 standard vector",()=>assert.equal(crc32(enc("123456789")),0xcbf43926));
test("TAR header validates checksum and size",()=>{const h=tarEntry("asset",enc("abc")).subarray(0,512);assert.equal(tarHeader(h).size,3);h[0]^=1;assert.throws(()=>tarHeader(h),/校验/)});
test("Unity streams real GUID entries even when asset precedes pathname",async()=>{const f=unity(),idx=await indexArchive(f);assert.equal(idx.kind,"unity");assert.equal(idx.items.length,2);const model=idx.items.find(e=>e.path.endsWith(".fbx"));const data=await extractEntries(f,idx,[model.key]);assert.equal(new TextDecoder().decode(data.get(model.path)),"real bytes");assert.equal(data.size,1)});
test("Unity path traversal rejected",async()=>assert.rejects(indexArchive(unity("Assets/../evil.fbx")),/不安全/));
test("ZIP deflate and stored entries extract correctly",async()=>{for(const method of [0,8]){const z=zip("模型.obj",{method}),idx=await indexArchive(z.file);const data=await extractEntries(z.file,idx,[idx.items[0].key],b=>inflateRawSync(b));assert.deepEqual(Buffer.from(data.values().next().value),z.data)}});
test("ZIP corrupt CRC rejected",async()=>{const z=zip("m.obj",{badCrc:true}),idx=await indexArchive(z.file);await assert.rejects(extractEntries(z.file,idx,[idx.items[0].key],b=>inflateRawSync(b)),/CRC/)});
test("ZIP traversal rejected",async()=>assert.rejects(indexArchive(zip("../bad.obj").file),/不安全/));
test("RAR detected by signature regardless of filename",async()=>assert.rejects(indexArchive(new File([Buffer.from([82,97,114,33,26,7,0])],"万叶.rar1")),/RAR/));
test("cancelled scan and oversized selection fail safely",async()=>{const c=new AbortController();c.abort();await assert.rejects(indexArchive(unity(),{signal:c.signal}),{name:"AbortError"});const z=zip(),idx=await indexArchive(z.file);idx.items[0].size=200*1024*1024;await assert.rejects(extractEntries(z.file,idx,[idx.items[0].key],b=>inflateRawSync(b)),/上限/)});
