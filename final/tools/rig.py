# 색 입힌 메시에 간단한 뼈대(엉덩이·허리·머리·두 다리)와 Idle/Walk 동작을 넣어 GLB로 저장
import numpy as np, trimesh, json, sys, struct
from pygltflib import *
src,out=sys.argv[1],sys.argv[2]
P=json.loads(sys.argv[3])  # {"hipY":..,"legL":x,"legR":x,"split":x,"legTop":y,"legFull":y,"neck":y,"headFull":y,"pencilZ":z}
m=list(trimesh.load(src).geometry.values())[0]
V=m.vertices.astype(np.float32); F=m.faces.astype(np.uint16 if len(V)<65535 else np.uint32); N=m.vertex_normals.astype(np.float32)
C=np.clip(m.visual.vertex_colors[:,:3].astype(np.float32)/255*1.1,0,1)**2.2
ss=lambda a,b,x: np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
y=V[:,1]; x=V[:,0]; z=V[:,2]
wLeg=ss(P['legTop'],P['legFull'],y)            # 아래로 갈수록 다리
wHead=ss(P['neck'],P['headFull'],y)*(z<P['pencilZ'])
wSpine=ss(P['hipY']+0.1,P['hipY']+0.4,y)*(1-wHead)
legL=(x>P['split'])*wLeg; legR=(x<=P['split'])*wLeg
rest=1-wLeg
W=np.stack([rest*(1-wSpine)-0*wHead, rest*wSpine, wHead, legL, legR],1)   # Hips, Spine, Head, LegL, LegR
W[:,0]=np.clip(rest-W[:,1]-W[:,2],0,1)
W=W/np.maximum(W.sum(1,keepdims=True),1e-6)
J=np.tile(np.arange(4,dtype=np.uint8),(len(V),1)); Wt=np.zeros((len(V),4),np.float32)
idx=np.argsort(-W,1)[:,:4]; J=idx.astype(np.uint8); Wt=np.take_along_axis(W,idx,1).astype(np.float32); Wt/=Wt.sum(1,keepdims=True)
# 뼈 위치 (월드)
hip=np.array([0,P['hipY'],0]); spine=np.array([0,P['hipY']+0.3,0]); head=np.array([0,P['neck'],0])
lL=np.array([P['legL'],P['hipY'],0]); lR=np.array([P['legR'],P['hipY'],0])
world=[hip,spine,head,lL,lR]
def ibm(p): M=np.eye(4); M[:3,3]=-p; return M.T.flatten().astype(np.float32)  # 열 우선
# 동작
def quat_x(a): return [np.sin(a/2),0,0,np.cos(a/2)]
def quat_z(a): return [0,0,np.sin(a/2),np.cos(a/2)]
def quat_xz(ax,az):
    qx=np.array(quat_x(ax)); qz=np.array(quat_z(az))
    x1,y1,z1,w1=qz; x2,y2,z2,w2=qx
    return [w1*x2+x1*w2+y1*z2-z1*y2, w1*y2-x1*z2+y1*w2+z1*x2, w1*z2+x1*y2-y1*x2+z1*w2, w1*w2-x1*x2-y1*y2-z1*z2]
T=0.8; n=17; tw=np.linspace(0,T,n); ph=2*np.pi*tw/T
walk={'LegL_r':[quat_x(np.radians(26)*np.sin(p)) for p in ph],'LegR_r':[quat_x(-np.radians(26)*np.sin(p)) for p in ph],
      'Hips_t':[[0,P['hipY']+0.03*abs(np.cos(p)),0] for p in ph],
      'Spine_r':[quat_xz(np.radians(4),np.radians(3)*np.sin(p)) for p in ph],'Head_r':[quat_x(0) for p in ph]}
Ti=2.4; ti=np.linspace(0,Ti,13); pi_=2*np.pi*ti/Ti
idle={'Spine_r':[quat_x(np.radians(1.4)*np.sin(p)) for p in pi_],'Hips_t':[[0,P['hipY']+0.006*np.sin(p),0] for p in pi_],
      'LegL_r':[quat_x(0) for p in pi_],'LegR_r':[quat_x(0) for p in pi_],'Head_r':[quat_x(0) for p in pi_]}
# 버퍼 만들기
blob=b''; views=[]; accs=[]
def add(arr, comp, ctype, target=None, minmax=False, normalized=False):
    global blob
    a=np.ascontiguousarray(arr); off=len(blob); data=a.tobytes(); blob+=data+b'\0'*((4-len(data)%4)%4)
    views.append(BufferView(buffer=0,byteOffset=off,byteLength=len(data),target=target))
    acc=Accessor(bufferView=len(views)-1,componentType=ctype,count=len(a),type=comp,normalized=normalized or None)
    if minmax: acc.min=a.min(0).tolist() if a.ndim>1 else [float(a.min())]; acc.max=a.max(0).tolist() if a.ndim>1 else [float(a.max())]
    accs.append(acc); return len(accs)-1
aP=add(V,'VEC3',FLOAT,ARRAY_BUFFER,True); aN=add(N,'VEC3',FLOAT,ARRAY_BUFFER); aC=add(C.astype(np.float32),'VEC3',FLOAT,ARRAY_BUFFER)
aJ=add(J,'VEC4',UNSIGNED_BYTE,ARRAY_BUFFER); aW=add(Wt,'VEC4',FLOAT,ARRAY_BUFFER)
aI=add(F.flatten(),'SCALAR',UNSIGNED_SHORT if F.dtype==np.uint16 else UNSIGNED_INT,ELEMENT_ARRAY_BUFFER)
aIBM=add(np.stack([ibm(p) for p in world]),'MAT4',FLOAT)
# 노드: 0 Armature, 1 Hips, 2 Spine, 3 Head, 4 LegL, 5 LegR, 6 Mesh
nodes=[Node(name='Armature',children=[1,6]),
 Node(name='Hips',translation=hip.tolist(),children=[2,4,5]),
 Node(name='Spine',translation=(spine-hip).tolist(),children=[3]),
 Node(name='Head',translation=(head-spine).tolist()),
 Node(name='LegL',translation=(lL-hip).tolist()),
 Node(name='LegR',translation=(lR-hip).tolist()),
 Node(name='Body',mesh=0,skin=0)]
nodeOf={'Hips':1,'Spine':2,'Head':3,'LegL':4,'LegR':5}
anims=[]
for name,data,dur,tt in [('Idle',idle,Ti,ti),('Walk',walk,T,tw)]:
    aT=add(tt.astype(np.float32),'SCALAR',FLOAT,None,True); ch=[]; sm=[]
    for key,vals in data.items():
        bone,kind=key.split('_'); arr=np.array(vals,np.float32)
        aO=add(arr,'VEC4' if kind=='r' else 'VEC3',FLOAT)
        sm.append(AnimationSampler(input=aT,output=aO,interpolation='LINEAR'))
        ch.append(AnimationChannel(sampler=len(sm)-1,target=AnimationChannelTarget(node=nodeOf[bone],path='rotation' if kind=='r' else 'translation')))
    anims.append(Animation(name=name,channels=ch,samplers=sm))
g=GLTF2(asset=Asset(version='2.0',generator='final-escape rig'),scene=0,scenes=[Scene(nodes=[0])],nodes=nodes,
  meshes=[Mesh(primitives=[Primitive(attributes=Attributes(POSITION=aP,NORMAL=aN,COLOR_0=aC,JOINTS_0=aJ,WEIGHTS_0=aW),indices=aI,material=0)])],
  materials=[Material(pbrMetallicRoughness=PbrMetallicRoughness(baseColorFactor=[1,1,1,1],metallicFactor=0,roughnessFactor=0.85))],
  skins=[Skin(joints=[1,2,3,4,5],inverseBindMatrices=aIBM,skeleton=1)],animations=anims,accessors=accs,bufferViews=views,buffers=[Buffer(byteLength=len(blob))])
g.set_binary_blob(blob); g.save_binary(out); import os; print(out, os.path.getsize(out)//1024,'KB')
