import numpy as np, trimesh, fast_simplification, sys, cv2
from PIL import Image
CH='/home/claude/2026-5th-math/s2/u6/detective/assets/characters/'
src, name, out = sys.argv[1], sys.argv[2], sys.argv[3]
target = int(sys.argv[4]) if len(sys.argv)>4 else 70000
TORSO=(float(sys.argv[5]),float(sys.argv[6])) if len(sys.argv)>6 else (-0.4,0.35)
g=list(trimesh.load(src).geometry.values())[0]
v,f=fast_simplification.simplify(g.vertices.astype(np.float32), g.faces.astype(np.int32), target_count=target)
m=trimesh.Trimesh(v,f,process=True); m.fix_normals()
print('faces',len(m.faces),'verts',len(m.vertices))
V=m.vertices; N=m.vertex_normals
def loadimg(fn):
    im=np.array(Image.open(CH+fn).convert('RGBA')).astype(np.float32)
    a=im[:,:,3]; ys,xs=np.where(a>128); return im, (xs.min(),xs.max(),ys.min(),ys.max())
# views: (image, u-axis func, depth func, normal comp, mirror)
views={
 'front':(f'{name}.png', lambda P:P[:,0], lambda P:P[:,2], N[:,2]),
 'back':(f'{name}-back.png', lambda P:-P[:,0], lambda P:-P[:,2], -N[:,2]),
 'rside':(f'{name}-side.png', lambda P:P[:,2], lambda P:-P[:,0], -N[:,0]),       # 오른쪽(-x)에서 본 모습 = 옆 그림
 'lside':(f'{name}-side.png', lambda P:-P[:,2], lambda P:P[:,0], N[:,0]),        # 왼쪽은 옆 그림을 뒤집어 써요
}
cols={}; score={}; FB={}
dense=g.vertices  # 가림 판정은 원본 고밀도 점으로
for k,(fn,uf,df,nc) in views.items():
    im,(x0,x1,y0,y1)=loadimg(fn)
    if k=='lside': im=im[:,::-1].copy(); W=im.shape[1]; x0,x1=W-1-x1,W-1-x0
    u=uf(V); vv=V[:,1]; du=uf(dense); dv=dense[:,1]
    umin,umax=du.min(),du.max(); vmin,vmax=dv.min(),dv.max()
    px=x0+(u-umin)/(umax-umin)*(x1-x0); py=y0+(vmax-vv)/(vmax-vmin)*(y1-y0)
    # 가림: 고밀도 점으로 깊이 버퍼
    R=256; zb=np.full((R,R),-1e9)
    gx=((du-umin)/(umax-umin)*(R-1)).astype(int); gy=((vmax-dv)/(vmax-vmin)*(R-1)).astype(int); dd=df(dense)
    np.maximum.at(zb,(gy,gx),dd)
    zb=cv2.dilate(zb.astype(np.float32),np.ones((3,3)))  # 빈틈 메우기
    vx=((u-umin)/(umax-umin)*(R-1)).astype(int).clip(0,R-1); vy=((vmax-vv)/(vmax-vmin)*(R-1)).astype(int).clip(0,R-1)
    vis=df(V) >= zb[vy,vx]-0.03
    blur=cv2.GaussianBlur(im,(5,5),0)
    xi=px.round().astype(int).clip(0,im.shape[1]-1); yi=py.round().astype(int).clip(0,im.shape[0]-1)
    c=blur[yi,xi]
    ok=(c[:,3]>100)&vis
    w=np.clip(nc,0,1)**1.5*ok
    torso=(V[:,1]>TORSO[0])&(V[:,1]<TORSO[1])
    if k!='front':
        # 옆·뒤 그림은 팔 자세가 모델과 달라요: 몸통 높이에서는 덜 믿고, 손(살색)은 버려요
        cc=c[:,:3]; skin=(cc[:,0]>170)&(cc[:,1]>120)&(cc[:,0]>cc[:,1]+15)&(cc[:,1]>cc[:,2])
        w=np.where(torso&skin,0,w)
        if k=='rside': w=np.where(torso,w*0.3,w)
        if k=='lside': w=np.where(torso,w*0.12,w)
    if k=='lside': w*=0.8   # 거울로 뒤집은 옆 그림은 조금 덜 믿어요
    cols[k]=c[:,:3]; score[k]=w
    if k in ('front','back'): FB[k]=(np.clip(nc,0,1)+0.02)*ok
S=np.stack([score[k] for k in views]); C=np.stack([cols[k] for k in views])
best=S.argmax(0); wsum=S.sum(0)
# 가장 잘 보이는 두 방향을 섞어 이음매를 부드럽게
top=np.sort(S,0)[::-1]
colors=np.einsum('kn,knc->nc',S**3,C)/np.maximum((S**3).sum(0),1e-6)[:,None]
# 잘 안 보인 점은 앞·뒤 그림에서 비스듬히라도 가져와요
miss=wsum<1e-4
fbw=np.stack([FB['front'],FB['back']]); fbc=np.stack([cols['front'],cols['back']])
has=fbw.sum(0)>0
sel=miss&has
colors[sel]=(np.einsum('kn,knc->nc',fbw,fbc)/np.maximum(fbw.sum(0),1e-6)[:,None])[sel]
miss=miss&~has
print('missing',miss.sum())
adj=m.vertex_neighbors
for it in range(30):
    if not miss.any(): break
    newc=colors.copy(); filled=[]
    for i in np.where(miss)[0]:
        nb=[j for j in adj[i] if not miss[j]]
        if nb: newc[i]=colors[nb].mean(0); filled.append(i)
    colors=newc; miss[filled]=False
m.visual=trimesh.visual.ColorVisuals(m, vertex_colors=np.c_[colors.clip(0,255),np.full(len(colors),255)].astype(np.uint8))
m.export(out); print('saved',out)
