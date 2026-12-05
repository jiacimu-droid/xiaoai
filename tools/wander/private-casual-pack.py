#!/usr/bin/env python3
"""Add the fitted casual outfit to a pinned *private* pack. No model source or external URLs."""
import gzip
import hashlib
import json
import pathlib
import struct
import sys
import zipfile
import zlib

BASE_SHA256 = '104d36583dc6963997df33a8bae250bf5423adc293f2c5e0ec9c2001b87fb5e1'
BASE_ACTOR_SHA256 = '7f913caf39b0b8d8a604ef66bdfb004db9fa76c9d6d793cd5a4c5b39f36b8dd4'
CASUAL_SHA256 = '8a295039216b70e0cd2c961300f299647da591fbe8e756e2f3e40ffd5805a5e5'
PNG = b'\x89PNG\r\n\x1a\n'
def check(stream, sha):
    h = hashlib.sha256()
    for block in iter(lambda: stream.read(1024 * 1024), b''):
        h.update(block)
    if h.hexdigest() != sha:
        raise ValueError('Private wardrobe input digest mismatch')
def png_chunks(src):
    if not src.startswith(PNG): raise ValueError('Expected PNG')
    pos = len(PNG)
    while pos < len(src):
        size, name = struct.unpack_from('>I4s', src, pos)
        end = pos + 12 + size
        if end > len(src): raise ValueError('Truncated PNG')
        data = src[pos + 8:end - 4]
        if zlib.crc32(name + data) != struct.unpack_from('>I', src, end - 4)[0]:
            raise ValueError('Corrupt PNG')
        yield name, data, src[pos:end]
        pos = end
def reduce_png(src):
    chunks = list(png_chunks(src))
    if chunks[0][0] != b'IHDR' or chunks[-1][0] != b'IEND' or any(t in (b'acTL', b'fdAT') for t, _, _ in chunks):
        raise ValueError('Unexpected stock texture format')
    data = b''.join(d for t, d, _ in chunks if t == b'IDAT')
    raw = zlib.decompress(data)
    best = data
    for mem in (8, 9):
        for strategy in (zlib.Z_DEFAULT_STRATEGY, zlib.Z_FILTERED):
            writer = zlib.compressobj(9, zlib.DEFLATED, 15, mem, strategy)
            candidate = writer.compress(raw) + writer.flush()
            if len(candidate) < len(best): best = candidate
    if best == data: return src
    if zlib.decompress(best) != raw: raise ValueError('Stock texture changed')
    result = bytearray(PNG)
    replaced = False
    for tag, _, chunk in chunks:
        if tag != b'IDAT':
            result.extend(chunk)
        elif not replaced:
            result.extend(struct.pack('>I', len(best)) + tag + best + struct.pack('>I', zlib.crc32(tag + best)))
            replaced = True
    return bytes(result)
def read_glb(raw):
    magic, ver, length, meta_size, typ = struct.unpack_from('<5I', raw)
    chunk_length, chunk_type = struct.unpack_from('<2I', raw, 20 + meta_size)
    if (magic, ver, length, typ, chunk_type) != (0x46546c67, 2, len(raw), 0x4e4f534a, 0x004e4942) or 28 + meta_size + chunk_length != len(raw):
        raise ValueError('Invalid local model')
    return json.loads(raw[20:20 + meta_size]), raw[28 + meta_size:]
def serialize(d, payload):
    payload.extend(b'\0' * (-len(payload) % 4))
    d['buffers'][0]['byteLength'] = len(payload)
    j = json.dumps(d,separators=(',',':')).encode()
    j += b' ' * (-len(j) % 4)
    return (struct.pack('<5I',0x46546c67,2,28+len(j)+len(payload),len(j),0x4e4f534a)
            + j + struct.pack('<2I',len(payload),0x004e4942) + payload)
def optimize_stock(stock):
    d, blob = read_glb(stock)
    image = {v['bufferView'] for v in d.get('images', []) if v['mimeType'] == 'image/png'}
    data_views = {a['bufferView'] for a in d['accessors']}
    if image & data_views or len(d['buffers']) != 1: raise ValueError('Unexpected stock buffer layout')
    out = bytearray()
    for _, view in sorted(enumerate(d['bufferViews']),key=lambda row:row[1].get('byteOffset',0)):
        i, v = _, view
        start, n = v.get('byteOffset',0),v['byteLength']
        data=blob[start:start+n]
        if len(data) != n or v['buffer'] != 0: raise ValueError('Invalid stock chunk')
        if i in image: data=reduce_png(data)
        out.extend(b'\0' * (-len(out) % 4))
        v['byteLength'],v['byteOffset']=len(data),len(out)
        out.extend(data)
    return d,out
def graft(stock, extra):
    import io
    check(io.BytesIO(stock), BASE_ACTOR_SHA256)
    check(io.BytesIO(extra), CASUAL_SHA256)
    a, buf = optimize_stock(stock)
    b, payload = read_glb(extra)
    if len(a['skins']) != 1 or len(b['skins']) != 1 or b.get('images') or b.get('animations'): raise ValueError('Unsupported outfit input')
    def joints(d): return [d['nodes'][i]['name'] for i in d['skins'][0]['joints']]
    names = joints(a)
    if len(names) != 216 or len(set(names)) != len(names) or set(names) != set(joints(b)): raise ValueError('Unverified avatar rig')
    remap = [names.index(n) for n in joints(b)]
    parent = {c:i for i,n in enumerate(a['nodes']) for c in n.get('children',[])}
    placed = next(i for i,n in enumerate(a['nodes']) if n.get('name') == 'Body_cut' and 'mesh' in n)
    def binds(d, data):
        ac = d['accessors'][d['skins'][0]['inverseBindMatrices']]
        v = d['bufferViews'][ac['bufferView']]
        start = v.get('byteOffset',0)+ac.get('byteOffset',0)
        return [struct.unpack_from('<16f',data,start+i*v.get('byteStride',64)) for i in range(ac['count'])]
    ref, fitted = binds(a, buf), binds(b, payload)
    if max(abs(u-v) for i,j in enumerate(remap) for u,v in zip(ref[j],fitted[i])) > 0.0001:
        raise ValueError('Outfit must share the verified inverse bind')
    skin = next(i for i,m in enumerate(a['materials']) if m.get('name') == 'Mobile_M_Body')
    visited=set()
    for piece in (n for n in b['nodes'] if 'mesh' in n):
        name=piece['name']
        if name in visited or name not in {'Wardrobe_Body','Wardrobe_Trousers','Wardrobe_Shirt'} or piece.get('skin') != 0 or any(piece.get(k)!=a['nodes'][placed].get(k) for k in ('matrix','rotation','translation','scale')):
            raise ValueError('Unexpected fitted garment')
        visited.add(name)
        mesh=b['meshes'][piece['mesh']]
        for prim in mesh['primitives']:
            if prim.get('targets') or prim.get('extensions'): raise ValueError('Unexpected fitted mesh variant')
            mat=b['materials'][prim['material']]
            if name == 'Wardrobe_Body':
                prim['material']=skin
            else:
                if 'baseColorTexture' in mat['pbrMetallicRoughness']:raise ValueError('Unreviewed garment texture')
                prim['material']=len(a['materials']);a['materials'].append(mat)
            def append(i, semantic):
                ac=b['accessors'][i];v=b['bufferViews'][ac['bufferView']]
                start,n=v.get('byteOffset',0),v['byteLength']
                block=bytearray(payload[start:start+n])
                if len(block)!=n or v['buffer']!=0: raise ValueError('Invalid garment chunk')
                if semantic=='JOINTS_0':
                    fmt={5121:'<4B',5123:'<4H'}[ac['componentType']]
                    width=struct.calcsize(fmt)
                    for j in range(ac['count']):
                        off=ac.get('byteOffset',0)+j*v.get('byteStride',width)
                        struct.pack_into(fmt,block,off,*[remap[k] for k in struct.unpack_from(fmt,block,off)])
                buf.extend(b'\0'*(-len(buf)%4));start=len(buf);buf.extend(block)
                a['accessors'].append({**ac,'bufferView':len(a['bufferViews'])})
                a['bufferViews'].append({**v,'byteOffset':start})
                return len(a['accessors'])-1
            prim['attributes']={k:append(i,k)for k,i in prim['attributes'].items()}
            prim['indices']=append(prim['indices'],'INDEX')
        a['nodes'][parent[placed]]['children'].append(len(a['nodes']))
        a['nodes'].append({**piece,'mesh':len(a['meshes']),'extras':{'wanderOutfit':'casual'}})
        a['meshes'].append(mesh)
    if len(visited)!=3:raise ValueError('Missing fitted garment')
    return serialize(a,buf)
def prepare(base, fitted, out):
    with base.open('rb')as f: check(f,BASE_SHA256)
    limit=1024*1024
    if not fitted.is_file() or fitted.is_symlink() or fitted.stat().st_size>limit or out.exists():raise ValueError('Invalid private outfit path')
    with gzip.open(fitted,'rb') as stream:
        outfit=stream.read(limit+1)
    if len(outfit)>limit:raise ValueError('Outfit exceeds its verified preview budget')
    if hashlib.sha256(outfit).hexdigest()!=CASUAL_SHA256:raise ValueError('Private outfit input digest mismatch')
    with zipfile.ZipFile(base) as old, zipfile.ZipFile(out, 'x', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as new:
        names=old.namelist()
        if len(names)!=len(set(names)) or names.count('models/player.glb')!=1:raise ValueError('Invalid base pack')
        total=0
        for row in old.infolist():
            src=old.read(row)
            result=graft(src,outfit) if row.filename=='models/player.glb' else src
            total+=len(result)
            new.writestr(row.filename,result)
        if total>100*1024*1024:raise ValueError('Private outfit exceeds Android pack limit')
    print('Private outfit embedded in stock player; unpacked bytes:',total)
if __name__=='__main__':
    prepare(*map(pathlib.Path,sys.argv[1:4]))
