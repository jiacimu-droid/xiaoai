"""Add verified residents to the existing v21 city without rewriting any
original asset or raising the Android package limits."""
import copy,sys,zipfile,shutil,json,hashlib,re,struct
from pathlib import Path
base, models, sites, target = map(Path,sys.argv[1:])
with zipfile.ZipFile(base) as source:
 files=source.infolist()
 meta=source.getinfo("manifest.json")
 idx=files.index(meta)
 prefix=files[:idx]
 assert idx>0 and not source.comment
 assert all(not x.flag_bits for x in files)
 m=json.loads(source.read(meta))
 assert len(m["layout"]["chunks"])==20 and m["packRevision"]=="private-tofu-v21"
 assert "residents" not in m["appearance"]
 choices=json.loads(sites.read_text())
 ids=[o["id"] for o in choices]
 assert ids==["xiaohua","xiaoyan","ximen","yeyan"]
 for o in choices:
  assert re.fullmatch(r"[a-z]{4,9}",o["id"])
  o.pop("score");o.pop("clearance")
  o["url"]=f"models/resident-{o['id']}.glb"
 m["packRevision"]="private-tofu-v22-residents"
 m["appearance"]["residents"]=choices
 raw=json.dumps(m,ensure_ascii=False,separators=(',',':')).encode()
 assert len(raw)<128*1024
 with base.open("rb") as inp,target.open("wb") as dest:
  size=meta.header_offset
  while size:
   data=inp.read(min(size,1024*1024))
   if not data:raise EOFError()
   dest.write(data);size-=len(data)
 with zipfile.ZipFile(target,'a',allowZip64=False) as result:
  result.filelist.extend(prefix)
  result.NameToInfo.update((f.filename,f) for f in prefix)
  result.writestr(copy.copy(meta),raw,compress_type=zipfile.ZIP_DEFLATED,compresslevel=8)
  for f in files[idx+1:]:
   result.writestr(copy.copy(f),source.read(f),compress_type=f.compress_type,compresslevel=8)
  for o in choices:
   b=(models/(o['id']+'.glb')).read_bytes()
   assert b[:4]==b"glTF"
   n,fmt=struct.unpack_from('<I4s',b,12)
   gltf=json.loads(b[20:20+n]);assert fmt==b'JSON'
   assert [a["name"] for a in gltf["animations"]]==["Idle"]
   assert gltf["skins"] and len(gltf["images"])>=3
   info=zipfile.ZipInfo(o["url"],(2026,12,4,15,48,0))
   result.writestr(info,b,compress_type=zipfile.ZIP_DEFLATED,compresslevel=8)
 with zipfile.ZipFile(target) as result:
  assert result.testzip() is None
  for f in files:
   if f==meta: continue
   o=result.getinfo(f.filename)
   assert source.read(f)==result.read(o)
  assert len(result.filelist)==len(files)+4 and len(result.NameToInfo)==len(result.filelist)
  total=sum(x.file_size for x in result.infolist())
  assert total<=100*1024*1024
  print(target,target.stat().st_size,total,hashlib.file_digest(target.open('rb'),'sha256').hexdigest())
out=target.parent/'parts';out.mkdir(exist_ok=True)
with target.open('rb') as r,base.open('rb') as old:
 part=0
 while (piece:=r.read(3_000_000)):
  original=old.read(3_000_000)
  if original!=piece:
   p=out/f"part-{part:02}"
   p.write_bytes(piece);print(p,len(piece))
  part+=1
(out/"parts.count").write_text(str(part)+"\n")
(out/"pack.sha256").write_text(hashlib.file_digest(target.open('rb'),'sha256').hexdigest()+"\n")
