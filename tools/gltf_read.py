import json, numpy as np, os
D="/home/claude/ubc_raw/x/Universal Base Characters[Standard]/Base Characters/Godot - UE/"
g=json.load(open(D+'Superhero_Male_FullBody.gltf')); B=open(D+g['buffers'][0]['uri'],'rb').read()
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def acc(i):
    a=g['accessors'][i]; bv=g['bufferViews'][a['bufferView']]; off=bv.get('byteOffset',0)+a.get('byteOffset',0)
    dt=CT[a['componentType']]; n=NC[a['type']]; cnt=a['count']; stride=bv.get('byteStride',0); isz=np.dtype(dt).itemsize*n
    if stride and stride!=isz:
        raw=np.frombuffer(B,np.uint8,count=stride*(cnt-1)+isz,offset=off)
        out=np.stack([np.frombuffer(raw[k*stride:k*stride+isz].tobytes(),dt) for k in range(cnt)])
    else: out=np.frombuffer(B,dt,count=cnt*n,offset=off).reshape(cnt,n) if n>1 else np.frombuffer(B,dt,count=cnt,offset=off)
    if a.get('normalized'): out=out.astype(np.float32)/np.iinfo(dt).max
    return out
