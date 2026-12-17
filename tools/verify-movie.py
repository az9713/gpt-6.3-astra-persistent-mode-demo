"""Decode every video and audio packet and inspect the chapter track."""
import sys
import subprocess
from pathlib import Path
import json
import hashlib
import numpy as np

name=sys.argv[1] if len(sys.argv)>1 else 'Island-Westbound-preview.mp4'
def decode(*extra):
    return subprocess.check_output(['ffmpeg','-nostdin','-xerror','-loglevel','error','-threads','4','-i',name,*extra,'-'])

probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries',
    'stream=codec_name,width,height,sample_rate,channels,r_frame_rate,duration,nb_frames:chapter=start_time,end_time:chapter_tags=title:format=size,duration',
    '-of','json',name]))
v,a=probe['streams'][:2]
w,h=128,72
raw=decode('-an','-vf',f'scale={w}:{h}:flags=area,format=gray','-f','rawvideo')
luma=np.frombuffer(raw,dtype=np.uint8).reshape((-1,w*h))
means=luma.mean(axis=1)
step=np.abs(np.diff(luma.astype(np.int16),axis=0)).mean(axis=1)
assert len(luma)==int(v['nb_frames'])
assert np.all(means[:-3]>2),'Unexpected full black frame'
assert np.max(means)<245
assert not np.any(step==0),'Frozen frame'
sample=decode('-vn','-ar','48000','-ac','2','-f','f32le')
pcm=np.frombuffer(sample,dtype='<f4').reshape((-1,2))
assert np.isfinite(pcm).all()
assert len(pcm)/48000>=float(v['duration'])-.045
assert abs(float(v['duration'])-float(a['duration']))<.025
assert len(probe['chapters'])>=1
assert abs(float(probe['chapters'][-1]['end_time'])-float(v['duration']))<.02
def db(x):return float(20*np.log10(max(1e-10,x)))
result=dict(probe)
result['decoded']={'frames':len(luma),'minMeanLumaBeforeFade':float(np.min(means[:-35])),
    'maxMeanLuma':float(np.max(means)),'identicalConsecutiveFrames':int(np.sum(step==0)),
    'medianLumaChange':float(np.median(step)),'samplesPerChannel':len(pcm),
    'peakDbfs':db(np.max(abs(pcm))),'rmsDbfs':[db(v) for v in np.sqrt(np.mean(pcm.astype(np.float64)**2,axis=0))],
    'sideDbfs':db(np.sqrt(np.mean(((pcm[:,0]-pcm[:,1])*.5)**2)))}
assert -8<result['decoded']['peakDbfs']<0
assert result['decoded']['sideDbfs']>-55
with open(name,'rb') as f:result['sha256']=hashlib.file_digest(f,'sha256').hexdigest()
out=Path('evidence')
out.mkdir(exist_ok=True)
(out/'movie.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
print(result['decoded'])

