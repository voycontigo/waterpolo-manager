exec(open('/home/claude/p3/rd.py').read())
import numpy as np, base64, io, json, math
from PIL import Image
S=1.0
names=[g['nodes'][j]['name'] for j in g['skins'][0]['joints']]
jn=g['skins'][0]['joints']; idx_of={n:i for i,n in enumerate(jn)}
# parent index within joints
par=[-1]*len(jn)
for i,n in enumerate(jn):
    for c in g['nodes'][n].get('children',[]):
        if c in idx_of: par[idx_of[c]]=i
bones=[]
for i,n in enumerate(jn):
    nd=g['nodes'][n]; bones.append({'n':nd['name'],'p':par[i],'t':nd.get('translation',[0,0,0]),'r':nd.get('rotation',[0,0,0,1]),'s':nd.get('scale',[1,1,1])})
# root node (non-joint parent of 'root'?) check
root_node=[i for i,n in enumerate(g['nodes']) if n['name']=='root'][0]
print('root is joint', root_node in idx_of)
ibm=acc(g['skins'][0]['inverseBindMatrices']).astype(np.float32)
def b64(a): return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def prim(mi):
    p=g['meshes'][mi]['primitives'][0]; A=p['attributes']
    P=acc(A['POSITION']).astype(np.float32); N=acc(A['NORMAL']).astype(np.float32); UV=acc(A['TEXCOORD_0']).astype(np.float32)
    J=acc(A['JOINTS_0']).astype(np.uint8); W=acc(A['WEIGHTS_0']).astype(np.float32); W=W/W.sum(1,keepdims=True)
    I=acc(p['indices']).astype(np.uint32)
    return P,N,UV,J,W,I
out={'bones':bones,'ibm':b64(ibm)}
def pack(P,N,UV,J,W,I):
    return {'n':len(P),'P':b64(P),'N':b64(N),'UV':b64(UV),'J':b64(J),'W':b64((W*255+0.5).clip(0,255).astype(np.uint8)),'I':b64(I.astype(np.uint16)),'ni':len(I)}
P,N,UV,J,W,I=prim(2)
# --- adelgazar la complexión 'superhéroe' a complexión de nadador: acercar cada vértice al eje de su hueso
BW=[np.linalg.inv(ibm[i].reshape(4,4).T)[:3,3] for i in range(len(jn))]
kids={}
for i,b in enumerate(bones):
    if b['p']>=0: kids.setdefault(b['p'],[]).append(i)
KS={'pelvis':0.95,'spine_01':0.9,'spine_02':0.9,'spine_03':0.9,'neck_01':0.94,'clavicle_l':0.86,'clavicle_r':0.86,'upperarm_l':0.85,'upperarm_r':0.85,'lowerarm_l':0.88,'lowerarm_r':0.88,'thigh_l':0.9,'thigh_r':0.9,'calf_l':0.9,'calf_r':0.9}
NX={'pelvis':'spine_01','spine_01':'spine_02','spine_02':'spine_03','spine_03':'neck_01','neck_01':'Head','clavicle_l':'upperarm_l','clavicle_r':'upperarm_r','upperarm_l':'lowerarm_l','upperarm_r':'lowerarm_r','lowerarm_l':'hand_l','lowerarm_r':'hand_r','thigh_l':'calf_l','thigh_r':'calf_r','calf_l':'foot_l','calf_r':'foot_r'}
NM=[b['n'] for b in bones]
def seg(i):
    a=np.array(BW[i]); n=NX.get(NM[i]); return (a, np.array(BW[NM.index(n)]) if n else a)
SEG=[seg(i) for i in range(len(jn))]
def slim(P):
    Q=P.copy()
    for vi in range(len(P)):
        acc_q=np.zeros(3); acc_k=0
        for t in range(4):
            w=W[vi,t]
            if w<=0: continue
            bi=J[vi,t]; a,b=SEG[bi]; ab=b-a; L=ab.dot(ab)
            tt=0 if L<1e-8 else np.clip((P[vi]-a).dot(ab)/L,0,1); q=a+ab*tt
            k=KS.get(bones[bi]['n'],1.0); acc_q+=w*q; acc_k+=w*k
        Q[vi]=acc_q+(P[vi]-acc_q)*acc_k
    return Q.astype(np.float32)
P=slim(P); out['body']=pack(P,N,UV,J,W,I)
out['brows']=pack(*prim(0)); out['eyes']=pack(*prim(1))
# ---- derived clothing (non-indexed, own UVs)
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
T=I.reshape(-1,3)
def derive(mask_fn, uv_fn, off):
    vm=mask_fn(P); tm=vm[T].all(1); tris=T[tm]; ids=tris.reshape(-1)
    PP=P[ids]+N[ids]*off; UVv=uv_fn(P[ids]); UVv=UVv.reshape(-1,3,2)
    du=UVv[:,:,0].max(1)-UVv[:,:,0].min(1); fix=du>0.5
    U=UVv[:,:,0]; U[fix]=np.where(U[fix]<0.5,U[fix]+1,U[fix]); UVv[:,:,0]=U
    return pack(PP.astype(np.float32),N[ids],UVv.reshape(-1,2).astype(np.float32),J[ids],W[ids],np.arange(len(ids)))
# brief
def bmask(P):
    y=P[:,1]; return (y>0.76)&(y<1.05)&(np.abs(P[:,0])<0.3)
def buv(P):
    u=np.arctan2(P[:,0],P[:,2]+0.04)/(2*np.pi)+0.5; v=(P[:,1]-0.76)/(1.05-0.76); return np.stack([u,v],1)
out['brief']=derive(bmask,buv,0.0045)
# cap
HC=np.array([0,1.66,0.0])
def capY(a): return 1.745+(1.615-1.745)*(1-np.cos(a))/2
def cmask(P):
    a=np.arctan2(P[:,0]-HC[0],P[:,2]-HC[2]); return (P[:,1]>capY(a))&(P[:,1]>1.55)
def cuv(P):
    a=np.arctan2(P[:,0]-HC[0],P[:,2]-HC[2]); u=a/(2*np.pi)+0.5; top=1.815; lo=capY(a); v=1-(top-P[:,1])/(top-lo); return np.stack([u,np.clip(v,0,1)],1)
out['cap']=derive(cmask,cuv,0.007)
print('brief tris',out['brief']['n']//3,'cap tris',out['cap']['n']//3)
# head bone world pos for ear guards
hb=np.linalg.inv(ibm[names.index('Head')].reshape(4,4).T)
out['headPos']=hb[:3,3].tolist()
# ear positions: side-most head verts near y 1.66
side=P[(P[:,1]>1.62)&(P[:,1]<1.71)&(np.abs(P[:,2]+0.01)<0.06)]
out['earX']=float(np.abs(side[:,0]).max()); print('earX',out['earX'])
# textures
def noboxers(im):
    import cv2
    a=np.array(im.convert('RGB')); hsv=cv2.cvtColor(a,cv2.COLOR_RGB2HSV)
    m=((hsv[:,:,1]<40)&(hsv[:,:,2]>70)).astype(np.uint8)*255
    m=cv2.dilate(m,np.ones((7,7),np.uint8))
    small=cv2.resize(a,(512,512)); ms=cv2.resize(m,(512,512),interpolation=cv2.INTER_NEAREST)
    fill=cv2.inpaint(small,ms,9,cv2.INPAINT_TELEA); fill=cv2.GaussianBlur(fill,(9,9),0); fill=cv2.resize(fill,(a.shape[1],a.shape[0]))
    out=np.where(m[:,:,None]>0,fill,a); return Image.fromarray(out)
def img64(path,size,fmt,q=85,mode='RGB',fix=False):
    im=Image.open(path).convert(mode)
    if fix: im=noboxers(im)
    im=im.resize((size,size),Image.LANCZOS); b=io.BytesIO()
    if fmt=='JPEG': im.save(b,'JPEG',quality=q)
    else: im.save(b,'PNG')
    return 'data:image/'+('jpeg' if fmt=='JPEG' else 'png')+';base64,'+base64.b64encode(b.getvalue()).decode()
TX="/home/claude/ubc_raw/x/Universal Base Characters[Standard]/Base Characters/Textures/"
out['texLight']=img64(TX+'T_Superhero_Male_Ligh.png',1024,'JPEG',86,fix=True)
out['texDark']=img64(TX+'T_Superhero_Male_Dark.png',1024,'JPEG',86,fix=True)
out['texNormal']=img64(TX+'T_Superhero_Male_Normal.png',1024,'JPEG',90)
out['texEye']=img64(TX+'T_Eye_Brown.png',128,'PNG',mode='RGBA')
out['texHair']=img64(TX+'T_Hair_1_BaseColor.png',256,'JPEG',85)
js='// Datos del modelo "Universal Base Characters" de Quaternius (CC0) preprocesados para el juego\nvar PLAYER3_DATA = '+json.dumps(out,separators=(',',':'))+';\n'
open('/home/claude/game/player3data.js','w').write(js); print('size KB',len(js)//1024)
