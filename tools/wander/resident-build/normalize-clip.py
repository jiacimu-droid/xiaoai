from pathlib import Path
import json,struct,sys
def ensure_idle(path):
 b=path.read_bytes()
 js_len,kind=struct.unpack_from('<I4s',b,12)
 assert kind==b'JSON'
 d=json.loads(b[20:20+js_len])
 a,=d['animations']
 a['name']='Idle'
 raw=json.dumps(d,separators=(',',':'),ensure_ascii=False).encode()
 raw+=b' '*((-len(raw))%4)
 bin=b[20+js_len:]
 path.write_bytes(struct.pack('<4sII',b'glTF',2,20+len(raw)+len(bin))+struct.pack('<I4s',len(raw),b'JSON')+raw+bin)
if __name__=='__main__':
 for f in sys.argv[1:]:ensure_idle(Path(f))
