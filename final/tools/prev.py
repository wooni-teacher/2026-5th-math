import numpy as np, trimesh, sys, cv2
from PIL import Image
def rast(g, cols, view, res=420):
    V=g.vertices; F=g.faces; FN=g.face_normals
    if view=='front': u,v,d,n=V[:,0],V[:,1],V[:,2],FN[:,2]
    elif view=='back': u,v,d,n=-V[:,0],V[:,1],-V[:,2],-FN[:,2]
    elif view=='right': u,v,d,n=-V[:,2],V[:,1],V[:,0],FN[:,0]
    else: u,v,d,n=V[:,2],V[:,1],-V[:,0],-FN[:,0]
    s=res/2.1; P=np.c_[u*s+res/2, res/2-v*s]*8
    img=np.zeros((res,res,3),np.uint8)
    fd=d[F].mean(1); order=np.argsort(fd)
    fc=cols[F].mean(1)*(0.5+0.5*np.clip(n,0,1))[:,None]
    for i in order:
        if n[i]<=0: continue
        cv2.fillConvexPoly(img,P[F[i]].astype(np.int32),fc[i].clip(0,255).tolist(),lineType=cv2.LINE_8,shift=3)
    return img
if __name__=='__main__':
    s=trimesh.load(sys.argv[1]); g=list(s.geometry.values())[0]
    c=g.visual.vertex_colors[:,:3].astype(float)
    Image.fromarray(np.hstack([rast(g,c,v) for v in ['front','right','back','left']])).save(sys.argv[2])
