"""Create original tileable road, track bed and sidewalk PBR maps. No downloads."""
import numpy as np, cv2
from pathlib import Path
path=Path('public/ground');path.mkdir(parents=True,exist_ok=True)
rng=np.random.default_rng(1834)
cv2.setNumThreads(3)
def init(w,h):
 global W,H,Y,X
 W,H=w,h
 Y,X=np.indices((h,w),dtype=np.float32)
def noise(f,g=None):
 g=g or f
 if f==W and H==g:return rng.standard_normal((H,W),dtype=np.float32)
 a=rng.standard_normal((g,f),dtype=np.float32)
 return cv2.remap(a,X*f/W,Y*g/H,cv2.INTER_CUBIC,borderMode=cv2.BORDER_WRAP)
def write(name,c,h,r,f=1):
 dx=(np.roll(h,1,1)-np.roll(h,-1,1))*f
 dy=(np.roll(h,-1,0)-np.roll(h,1,0))*f
 l=np.sqrt(dx**2+dy**2+1)
 norm=np.stack([dx/l,dy/l,1/l],2)*127+127.5
 for tag,pix,q in [('',c,94),('_n',norm,91),('_r',r,83)]:
  pix=np.clip(pix,0,255).astype(np.uint8)
  if pix.ndim==3:pix=pix[:,:,::-1]
  cv2.imwrite(str(path/(name+tag+'.jpg')),pix,[cv2.IMWRITE_JPEG_QUALITY,q])
def asphalt():
 init(2048,2048)
 # 8 m tile. Wheel polish, bitumen repairs, ripped seams and stone aggregate.
 base=noise(3)*5+noise(8)*4+noise(18)*3+noise(45)*3+noise(160)*3+noise(440)*3
 wear=noise(68,3)*2+noise(17,2)*4+noise(240,5)*2
 grain=noise(2048);chips=noise(992)
 agg=grain*10+chips*11+np.maximum(chips-1.0,0)*22
 mask=np.zeros_like(Y)
 for i in range(28):
  x,y=rng.uniform(0,W,2);angle=rng.uniform(0,6.28)
  for j in range(rng.integers(8,45)):
   old=(int(x),int(y));angle+=rng.normal()*.28
   x+=np.cos(angle)*9+rng.normal()*3;y+=np.sin(angle)*9+rng.normal()*3
   cv2.line(mask,old,(int(x),int(y)),float(rng.uniform(.36,1)),rng.choice([1,1,1,2]).item())
 tar=np.abs(noise(3,5)+noise(50)*.036+noise(480)*.025)>1.72
 height=chips*.075+grain*.044+base*.006-mask*.5+tar*.035
 color=96+base+wear+agg*(1-tar*.32)-mask*39-tar*13
 write('bitumen',color[:,:,None]+np.array([3,2,0],np.float32),height,202+grain*14+base-wear*1.6-mask*50-tar*32,1.22)
def pavers():
 init(1024,2048)
 # 0.2 x 0.1 m clay pavers in basket weave. Edge bevels, recessed mortar, drips.
 dx=(X+.5)/42.6666667;dy=(Y+.5)/42.6666667
 vert=(np.floor(dx/2)+np.floor(dy/2))%2
 x=np.where(vert,dx,dy);y=np.where(vert,dy,dx)
 a=rng.normal(0,1,(48,48))[np.floor(y/2).astype(int),np.floor(x).astype(int)].astype(np.float32)
 b=rng.normal(0,1,(48,48))[np.floor(y/2).astype(int),np.floor(x).astype(int)].astype(np.float32)
 grain=noise(1024,2048)
 d=np.minimum(.5-np.abs(x%1-.5),1-np.abs(y%2-1))*42.666+grain*.22+noise(220)*.34
 bevel=(np.clip((d-.6)/2.25,0,1))**.62
 dirt=noise(5,10)*7+noise(10,20)*3+noise(65,130)*4+noise(240,480)*4
 c=(a*10+dirt+grain*8+(bevel-1)*52+np.clip(1-np.abs(d-2),0,1)*12)[:,:,None]+np.array([155,111,94],np.float32)+b[:,:,None]*[6,-1,-3]
 c=c*(.74+.26*bevel[:,:,None])+np.maximum(0,1-bevel[:,:,None])*16
 write('clay',c,bevel*.84+grain*.04+dirt*.007+a*.06,193+dirt+grain*15-17*bevel,1)
def slab():
 init(1024,2048)
 grain=noise(W,H)
 a=noise(6,14)*7+noise(16,26)*5+noise(41,80)*4+noise(171,290)*5+noise(560,920)*6
 d=np.minimum(np.abs((X+.5)%128-64),np.abs((Y+64*(X//128)+.5)%256-128))
 d=np.minimum(.5-np.abs((X+.5)/128%1-.5),1-np.abs((Y+64*(X//128)+.5)/128%2-1))*128
 bevel=np.clip((d-.2+grain*.28)/1.6,0,1)
 chip=np.maximum(0,noise(630,1200)-1.3)*34
 color=159+grain*9+a+(bevel-1)*61-chip
 write('stone',color[:,:,None]+np.array([6,3,0],np.float32),.48*bevel+grain*.034+chip*.005+a*.005,192+a+grain*9,1.15)
def concrete():
 init(1024,1024)
 a=noise(5)*6+noise(14)*4+noise(40)*3+noise(160)*4+noise(300)*3
 grain=noise(1024)
 chips=np.maximum(0,noise(591)-1.3)*34
 c=150+a+grain*9-chips
 write('concrete',c[:,:,None]+np.array([5,2,-3],np.float32),grain*.05+chips*.007+a*.008,198+grain*14+a,1)
if __name__=='__main__':asphalt();pavers();slab();concrete()

