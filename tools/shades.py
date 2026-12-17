"""Bake a bent-arm variation and the left-hand grip in the same pose space."""
from cast import *
records=[]
for gender,eth,age,suit,hair,shoe,height,brow in cast:
 target=np.loadtxt('refs/'+eth+'-'+gender+'-young.target')
 v=V0.copy()
 v[target[:,0].astype(int)]+=target[:,1:]
 shoes=dress(v,asset('clothes','shoes0'+str(shoe)))[0][0]
 offset=np.array([0,shoes[:,1].min(),0])
 scale=height/(v[:13380,1].max()-offset[1])
 j=(joints(v)-offset)*scale
 grip=(jointPos(v,'finger3-1.L')-offset)*scale
 for idle,N in [(False,32),(True,16)]:
  for i in range(N+1):
   pose=posed(j,None,i/N,idle,True)
   hand=apply(pose[2],grip)
   records.append(np.r_[pose.transpose(0,2,1).ravel(),hand,1.].astype('f2'))
out=np.array(records)
assert out.shape==(len(cast)*50,52)
out.tofile('public/people/arms.bin')
print(out[:550:50,-4:-1])

