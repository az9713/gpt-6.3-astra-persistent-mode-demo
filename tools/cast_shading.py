"""Bind-pose sky visibility and garment islands for the pedestrian compiler."""
import numpy as np
from numba import njit
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

def top_islands(pts,f):
 # Label connected garments, so the tint boundary follows the actual hem.
 tri=f.ravel()
 graph=coo_matrix((np.ones(len(tri)),(tri,np.roll(f,-1,axis=1).ravel())),shape=(len(pts),)*2)
 count,labels=connected_components(graph,directed=False)
 if count==1:return np.clip((pts[:,1]-1.)*1.5+.5,0,1)
 out=np.zeros(len(pts))
 for k in range(count):
  ix=labels==k
  if pts[ix,1].mean()>1.1:out[ix]=1
 return out

@njit
def visibility(P,N,faces,rays):
 # Rasterize an orthographic depth field from each of the spherical Fibonacci
 # directions. Compare against a normal-offset surface sample. The final
 # visibility integral is cosine weighted and kept in linear color space.
 A=np.zeros(len(P))
 B=np.full(len(P),1.e-6)
 res=768
 R=np.zeros((len(P),3))
 E=np.empty((res,res))
 for n in range(rays):
  y=(n+.5)*2/rays-1
  t=2.399963229728653*n
  radius=np.sqrt(1-y*y)
  axis0=np.array([np.cos(t),0.,-np.sin(t)])
  axis2=np.array([radius*np.sin(t),y,radius*np.cos(t)])
  axis1=np.cross(axis2,axis0)
  E.fill(-10000.)
  for i in range(len(P)):
   for a in range(3):
    d=0.
    for b in range(3):
     d+=(P[i,b]-(.9 if b==1 else 0))*(axis0[b] if a==0 else axis1[b] if a==1 else axis2[b])
    R[i,a]=res*(.5+d*.441)
  for abc in faces:
   i,j,k=abc
   x0,y0,z0=R[i]
   x1,y1,z1=R[j]
   x2,y2,z2=R[k]
   area=(x1-x0)*(y2-y0)-(y1-y0)*(x2-x0)
   if abs(area)<.01:continue
   for v in range(max(0,int(min(y0,y1,y2))),min(res,int(max(y0,y1,y2))+1)):
    for u in range(max(0,int(min(x0,x1,x2))),min(res,int(max(x0,x1,x2))+1)):
     a=((u-x0)*(y2-y0)-(v-y0)*(x2-x0))/area
     if a<-.001 or a>1.001:continue
     b=((x1-x0)*(v-y0)-(y1-y0)*(u-x0))/area
     if b<-.001 or a+b>1.001:continue
     E[v,u]=max(E[v,u],z0+a*(z1-z0)+b*(z2-z0))
  for i in range(len(P)):
   w=0.
   for b in range(3):w+=N[i,b]*axis2[b]
   if w<=0:continue
   u,v,d=R[i]
   for b in range(3):
    u+=1.14*N[i,b]*axis0[b]
    v+=1.14*N[i,b]*axis1[b]
   z=E[max(0,min(res-1,int(v+.5))),max(0,min(res-1,int(u+.5)))]
   w*=1+.36*y
   if z-d<1.6:A[i]+=w
   B[i]+=w
 return A/B

def shade(parts):
 vertices=[];faces=[];n=0
 for kind,attr,ids in parts:
  vertices.append(attr);faces.append(ids+n);n+=len(attr)
 attrs=np.concatenate(vertices)
 ao=visibility(attrs[:,:3].copy(),attrs[:,3:6].copy(),np.concatenate(faces).reshape(-1,3),74)
 n=0
 for kind,attr,ids in parts:
  occ=1-np.clip(ao[n:n+len(attr)],0,1)
  strength={'eyes':.32,'brow':.26,'skin':.67,'outfit':.78,'hair':.3,'shoes':.6}[kind]
  attr[:,6:9]*=(1-strength*occ**.87)[:,None]
  n+=len(attr)

