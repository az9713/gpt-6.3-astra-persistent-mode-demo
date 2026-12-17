"""Compile fully dressed adult pedestrians from the CC0 MakeHuman system assets.
Geometry, skin weights and UVs are processed offline. No Blender or services at runtime.
Input paths and asset provenance are described in README.md.
"""
from pathlib import Path
import sys,io,re,zipfile,json,functools
import numpy as np
from PIL import Image
import cv2
from scipy.spatial.transform import Rotation
from cast_shading import shade,top_islands
Z=zipfile.ZipFile('refs/mh.zip')
D=Path('refs/ensemble')
D.mkdir(exist_ok=True)
def read(n):
 return Z.read(n).decode('utf-8-sig')
@functools.lru_cache(None)
def parse(stem):
 text=read(stem+'.obj') if stem!='base' else Path('refs/base.obj').read_text()
 vertices=[];uv=[];faces=[];grp='body'
 for line in text.splitlines():
  if line.startswith('g '):grp=line[2:].strip()
  if line.startswith('v '):vertices.append([float(x) for x in line.split()[1:4]])
  if line.startswith('vt '):uv.append([float(x) for x in line.split()[1:3]])
  if not line.startswith('f ') or stem=='base' and grp!='body':continue
  f=[[int(x)-1 for x in chunk.split('/')[:2]] for chunk in line.split()[1:]]
  faces.append(f[:3])
  if len(f)==4:faces.append([f[0],f[2],f[3]])
 return np.asarray(vertices),np.asarray(uv),np.asarray(faces)
V0,UV0,F0=parse('base')
rig=json.loads(Path('refs/default.mhskel').read_text())
wData=json.loads(Path('refs/default_weights.mhw').read_text())
assert rig['license']==wData['license']=='CC0'
def index(name):
 s=3 if name.endswith('.R') else 0
 if name.startswith('upperarm'):return 5+s
 if name.startswith('lowerarm'):return 6+s
 if name.startswith(('finger','wrist','metacarpal')):return 7+s
 if name.startswith('upperleg'):return 11+s
 if name.startswith('lowerleg'):return 12+s
 if name.startswith(('foot','toe')):return 13+s
 if name.startswith(('root','pelvis','spine05','spine04')):return 0
 if name.startswith(('spine02','spine03')):return 1
 if name.startswith(('spine01','clavicle','breast','shoulder')):return 2
 if name.startswith('neck'):return 3
 return 4
W=np.zeros((len(V0),17))
for name,arr in wData['weights'].items():
 for i,w in arr:W[i,index(name)]+=w
def unit(v):return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-10)
def align(a,b):
 u,v=unit(a),unit(b); n=np.cross(u,v)
 return Rotation.from_rotvec(unit(n)*np.arccos(np.clip(np.dot(u,v),-1,1))).as_matrix()
def rot(x=0,y=0,z=0):return Rotation.from_euler('xyz',[x,y,z]).as_matrix()
def length(v):return np.linalg.norm(v)
def apply(m,v):return m[:3,:3]@v+m[:3,3]
def move(a,b,r):
 m=np.eye(4);m[:3,:3]=r;m[:3,3]=b-r@a;return m
def trans(v):return move(np.zeros(3),v,np.eye(3))
def pivot(v,r):return move(v,v,r)
def jointPos(v,name):
 return v[rig['joints'][rig['bones'][name]['head']]].mean(axis=0)
def joints(v):
 return np.array([jointPos(v,n) for n in ['spine05','spine03','spine01','neck01','head']+[s+k for k in ['.L','.R'] for s in ['upperarm01','lowerarm01','wrist']]+[s+k for k in ['.L','.R'] for s in ['upperleg01','lowerleg01','foot']]])
def posed(j,shoe,frame,idle=False,parasol=False):
 # Body in metres, +Y up, stepping toward +Z. The stance ankle travels
 # backwards by exactly the stride speed. The free ankle follows a smooth arc.
 t=frame; a=t*np.pi*2
 L=length(j[11]-j[12])+length(j[12]-j[13])
 stride=1.37*L/.82
 h=j[11,1]-j[13,1]
 bounce=.976*L-h if idle else (.927-.039*np.cos(2*a-.11))*L-h
 dx=(.009 if idle else .021)*np.sin(a-.3)
 hip=trans([dx,bounce,0])@pivot(j[0],rot(y=0 if idle else -.093*np.cos(a),z=.023*np.sin(a)))
 spine=hip@pivot(j[1],rot(.017,.052*np.cos(a) if not idle else .01*np.sin(a),-.024*np.sin(a)))
 chest=spine@pivot(j[2],rot(.013+.007*np.cos(a),.139*np.cos(a) if not idle else .018*np.sin(a),.026*np.sin(a)))
 neck=chest@pivot(j[3],rot(-.037,-.065*np.cos(a) if not idle else .092*np.sin(a)))
 head=neck@pivot(j[4],rot(.027+.014*np.cos(2*a),-.043*np.cos(a)))
 mats=[hip,spine,chest,neck,head]
 for side,k in [(1,5),(-1,8)]:
  A,B,C=j[k:k+3]
  swing=(.36 if not idle else .033)*side*np.cos(a-.08)
  R=rot(swing)
  elbow=R@unit(np.array([side*.215,-1.,-.061]))
  wrist=R@unit(np.array([side*.006,-1.,.236+.125*max(-swing,0.)]))
  if parasol and side==1:
   elbow=unit(np.array([.263,-1.,.103+.065*np.cos(a)]))
   wrist=unit(np.array([-.083,.435+.115*np.sin(a),.83]))
  targetA=apply(chest,A)
  targetB=targetA+length(B-A)*elbow
  targetC=targetB+length(C-B)*wrist
  # Align the entire arm frame, including twist around the upper arm.
  def basis(v,w):
   normal=unit(np.cross(v,w))
   return np.column_stack([unit(v),np.cross(normal,unit(v)),normal])
  upper=basis(elbow,wrist)@basis(B-A,C-B).T
  lower=basis(wrist,-elbow)@basis(C-B,A-B).T
  mats.extend([move(A,targetA,upper),move(B,targetB,lower),move(C,targetC,rot(.14,side*.41,-side*.075)@lower)])
  if parasol:
   mats[-1]=move(C,targetC,rot(-.51,.13,-.1)@lower)
   return np.array(mats[5:8])
 for side,k in [(1,11),(-1,14)]:
  A,B,C=j[k:k+3];u=(t+(0 if side>0 else .5))%1
  sx=shoe[side*shoe[:,0]>0]
  if idle:dz=lift=tilt=0.
  elif u<=.52:
   dz=(.26-u)*stride;lift=0
   tilt=-.116*max(1-u/.105,0)+.275*max((u-.43)/.09,0)**1.7
  else:
   f=(u-.52)/.48
   # Cubic Hermite return, with continuous velocity at toe-off and heel strike.
   dz=stride*(-.26-.48*f+(3*f**2-2*f**3))
   lift=.068*np.sin(np.pi*f)
   tilt=(.275*(1-f)-.116*f)+.39*np.sin(2*np.pi*f)*np.sin(np.pi*f)
  footRot=rot(tilt,side*.025)
  contact=-np.min(((sx-C)@footRot.T)[:,1])
  heel=np.array([side*(.105 if idle else .073),contact+lift,C[2]+dz])
  top=apply(hip,A)
  upper=length(B-A);lower=length(C-B)
  d=length(heel-top)
  direction=unit(heel-top);forward=np.array([.028*side,0,1.])
  perp=unit(forward-direction*np.dot(direction,forward))
  e=(upper*upper-lower*lower+d*d)/(2*d)
  knee=top+e*direction+np.sqrt(max(0,upper*upper-e*e))*perp
  mats.extend([move(A,top,align(B-A,knee-top)),move(B,knee,align(C-B,heel-knee)),move(C,heel,footRot)])
 return np.array(mats)
def dress(v,stem):
 _,uv,faces=parse(stem)
 text=read(stem+'.mhclo')
 pre,t=re.split(r'\nverts\s+0',text,maxsplit=1)
 t,_,hidden=t.partition('delete_verts')
 delete=set()
 for start,end in re.findall(r'(\d+)(?:\s*-\s*(\d+))?',hidden):
  delete.update(range(int(start),int(end or start)+1))
 scale=np.ones(3)
 for axis,a,b,d in re.findall(r'([xyz])_scale\s+(\d+)\s+(\d+)\s+([.\d]+)',pre):
  n='xyz'.index(axis);scale[n]=abs(v[int(a),n]-v[int(b),n])/float(d)
 rows=[l for l in t.splitlines() if re.match(r'^\s*\d',l)]
 binding=np.loadtxt(io.StringIO('\n'.join(rows)),ndmin=2)
 idx=binding[:,:3].astype(int)
 if binding.shape[1]==1:
  points=v[idx[:,0]];w=W[idx[:,0]]
 else:
  points=np.einsum('ijk,ij->ik',v[idx],binding[:,3:6])+binding[:,6:9]*scale
  w=np.einsum('ijk,ij->ik',W[idx],binding[:,3:6])
 if stem.startswith(('hair','eyes','eyebrows')):w[:]=0;w[:,4]=1
 if stem.startswith('clothes/shoes'):
  w[:]=0
  for bone,values in json.loads(read(stem+'.mhw'))['weights'].items():
   for a,b in values:w[a,index(bone)]+=b
 return (points,uv,faces,w),delete
textures={}
atlas=Image.new('RGBA',(4096,4096),(90,92,88,255))
def texture(name):
 if name in textures:return textures[name]
 url=name+'.mhmat'
 if name.startswith('eyes/'):url='eyes/materials/brown.mhmat'
 mat=read(url)
 file=re.search(r'^diffuseTexture\s+(.+)',mat,re.M)[1].strip()
 src=url.rsplit('/',1)[0]+'/'+file
 im=Image.open(io.BytesIO(Z.read(src))).convert('RGBA').resize((508,508),Image.Resampling.LANCZOS)
 if name.startswith('skins/'):
  # Only exposed head, hands, arms and shins are rendered. Restrict the
  # generated UV atlas to visible areas of the dressed models.
  mask=np.zeros((508,508),np.uint8)
  for face in F0:
   v=face[:,0];p=V0[v]
   if np.any((p[:,1]>4.26)|(np.abs(p[:,0])>2.15)|(p[:,1]<-1.27)):
    q=UV0[face[:,1]];q[:,1]=1-q[:,1];cv2.fillConvexPoly(mask,(q*507).astype(np.int32),255)
  mask=cv2.dilate(mask,np.ones((7,7),np.uint8))
  im=Image.composite(im,Image.new('RGBA',im.size,(167,109,83,255)),Image.fromarray(mask))
 idx=len(textures);textures[name]=idx
 atlas.paste(im,((idx%8)*512+2,(idx//8)*512+2))
 return idx
def serialize(kind,stem,mesh,scale,offset):
 pts,uv,faces,weights=mesh
 f=faces[:,:,0]
 p=pts[f]
 N=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0])
 norm=np.zeros_like(pts)
 for i in range(3):np.add.at(norm,f[:,i],N)
 norm=unit(norm)
 pairs,ids=np.unique(faces.reshape(-1,2),axis=0,return_inverse=True)
 idx=pairs[:,0];U=uv[pairs[:,1]]
 U[:,1]=1-U[:,1]
 P=(pts[idx]-offset)*scale
 ww=np.maximum(0,weights[idx]);bones=np.argsort(-ww,axis=1)[:,:2]
 val=np.take_along_axis(ww,bones,axis=1)
 w=val[:,1]/np.maximum(.0001,val.sum(axis=1))
 tex=texture(stem)
 color=np.ones_like(P)
 if kind=='hair': color[:]=[.35,.31,.29]
 if kind=='skin':
  color[:]=[1,.909,.846]
  # Contact darkening where exposed skin meets clothing, in the ears and under the chin.
  shade=1-.18*np.clip(-norm[idx,1],0,1)
  color*=shade[:,None]
 if kind=='shoes':
  color[P[:,1]>.117]=[.26,.24,.23]
 if kind=='brow': color[:]=[.51,.42,.39]
 if kind=='outfit':
  # Follow the connected blouse or jacket instead of a horizontal cutoff.
  tint=top_islands(pts,f)[idx]
  P+=norm[idx]*.0024
  if 'female_casual' in stem or 'casualsuit04' in stem or 'sportsuit' in stem:
   tint*=2
   hem=np.sin(P[:,1]*83+np.sin(P[:,0]*26+P[:,2]*14)*1.03)
   color+=tint[:,None]*hem[:,None]*.033
  if 'worksuit' in stem:tint*=0
 else:tint=np.zeros(len(P))
 attr=np.column_stack([P,norm[idx],color,U,np.full(len(idx),tex),bones,w,tint]).astype('f4')
 return attr,ids.flatten().astype('uint32')
def asset(folder,name):return folder+'/'+name+'/'+name
def build(n,gender,eth,age,suit,hair,shoe,height,brow):
 target=np.loadtxt('refs/'+eth+'-'+gender+'-young.target')
 v=V0.copy();v[target[:,0].astype(int)]+=target[:,1:]
 outfit=asset('clothes',gender+'_'+suit)
 items=[('outfit',outfit),('shoes',asset('clothes','shoes0'+str(shoe))),('hair',asset('hair',hair)),('eyes',asset('eyes','low-poly')),('brow',asset('eyebrows','eyebrow00'+str(brow)))]
 hidden=set();parts=[]
 for kind,name in items:
  mesh,d=dress(v,name);parts.append((kind,name,mesh));hidden.update(d)
 faces=F0[np.logical_not(np.all(np.isin(F0[:,:,0],list(hidden)),axis=1))]
 skin=asset('skins',age+'_'+eth+'_'+gender)
 parts.append(('skin',skin,(v,UV0,faces,W)))
 shoe=parts[1][2][0];offset=np.array([0,shoe[:,1].min(),0])
 scale=height/(v[:13380,1].max()-offset[1]);j=(joints(v)-offset)*scale;shoe=(shoe-offset)*scale
 records=[];ready=[];grips=[]
 grip=(jointPos(v,'finger3-1.L')-offset)*scale
 for kind,name,mesh in parts:
  attr,ids=serialize(kind,name,mesh,scale,offset)
  if n==5 and kind=='skin':
   # A matching stretch panel from waistband to the running top.
   m=(attr[:,1]>.78)&(attr[:,1]<1.21)&(abs(attr[:,0])<.196)
   attr[m,15]=2.
  ready.append((kind,attr,ids))
 shade(ready)
 with (D/(str(n)+'.bin')).open('wb') as file:
  for kind,attr,ids in ready:
   records.append([kind,len(attr),len(ids)]);attr.tofile(file);ids.tofile(file)
  for idle,N in [(False,32),(True,16)]:
   for i in range(N+1):
    matrices=posed(j,shoe,i/N,idle)
    grips.append(np.round(apply(matrices[7],grip),4).tolist())
    matrices.transpose(0,2,1).astype('f2').tofile(file)
 stride=1.37*(length(j[11]-j[12])+length(j[12]-j[13]))/.82
 print(n,outfit,height,round(stride,3),sum(k[2] for k in records)//3,flush=True)
 eyes=(parts[3][2][0]-offset)*scale
 return dict(name=outfit,parts=records,stride=stride,grips=grips,eyes=eyes[eyes[:,0]>0].mean(axis=0).round(6).tolist())
cast=[
 ('male','asian','young','casualsuit06','short01',5,1.754,2),
 ('female','asian','young','casualsuit01','ponytail01',6,1.63,4),
 ('male','asian','middleage','casualsuit03','short01',1,1.718,6),
 ('female','asian','middleage','elegantsuit01','bob01',4,1.64,5),
 ('male','asian','young','elegantsuit01','short02',4,1.793,3),
 ('female','asian','young','sportsuit01','ponytail01',5,1.675,3),
 ('male','asian','old','casualsuit01','short01',1,1.72,7),
 ('female','asian','young','casualsuit02','short03',5,1.671,5),
 ('male','caucasian','young','casualsuit04','short02',2,1.811,5),
 ('female','caucasian','young','casualsuit01','long01',6,1.72,2),
 ('male','asian','young','worksuit01','short02',3,1.735,3)]
if __name__=='__main__':
 people=[build(i,*p) for i,p in enumerate(cast)]
 (D/'list.json').write_text(json.dumps(people))
 print(textures)
 atlas.crop((0,0,4096,2560)).save(D/'cast.webp',quality=92,method=4)

