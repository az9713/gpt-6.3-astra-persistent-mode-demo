// Optional film. Uses the production scene offline. The only difference from
// normal play is stepping both the WebGL camera and Web Audio at a fixed rate.
import {chromium} from 'playwright'
import path from 'node:path'
import fs from 'node:fs/promises'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {pathToFileURL} from 'node:url'
import sharp from 'sharp'
const E=process.env, scout=E.MODE==='scout'
const dir=E.OUT||'review/reel',W=+(E.W||(scout?960:1920)),H=+(E.H||(scout?540:1080))
const fps=+(E.FPS||(scout?15:60)),q=E.Q||(scout?'balanced':'high')
const file=E.FILE||'Island-Westbound.html'
const output=E.MOVIE||'Island-Westbound-preview.mp4'
const pi=Math.PI
// Name, take length, route position, viewing angles, time in the traffic
// cycle, end angles. Crossings use actual W input, like the keyboard test.
const all=[
 ['North Point',6.5,0,-10.62,-.382,.153,0,-.575,.2],
 ['Daily press',3.5,53.9,-11.23,-.326,.018,1.22,-1.26,-.14],
 ['Tin Hau',5,868.2,-10.41,-.45,.15,7.95,-.903,.112],
 ['Victoria Park',4.5,1354,-10.38,-.79,.16,.87,-1.16,.256],
 ['Central Library',4,1419.7,10.35,.911,.252,.985,1.45,.479],
 ['Yee Wo Street',5,1708.6,10.37,.597,.265,.89,.782,.456],
 ['Causeway Bay',5.5,1860.7,-10.33,-1.09,.285,0,-1.39,.366],
 ['Yellow crossing',13.5,1950.5,-10.51,-pi/2,-.031,45.2,-1.06,.069,'cross'],
 ['Hennessy Road',5.5,2576.1,10.45,.316,.165,10,.548,.18],
 ['Johnston Road',5,2993.35,10.37,.972,.457,10.9,1.35,.577],
 ['Queensway',4,4043.8,10.24,.815,.22,7.4,.42,.19],
 ['HSBC lions',3.5,4620.9,-10.58,.707,.211,.34,.238,.147],
 ['Court of Final Appeal',4,4622.3,-10.57,-1.044,.19,4.14,-1.229,.273],
 ['Pottinger Street',6,5167.93,-10.65,-.477,.194,16.03,-.376,.149]
]
let takes=E.CUTS?E.CUTS.split(',').map(i=>all[+i-1]):all
const full=takes.reduce((n,t)=>n+Math.round(t[1]*fps),0)
const seconds=full/fps
await fs.mkdir(dir,{recursive:true})
const report={width:W,height:H,fps,seconds,quality:q,takes:[],errors:[]}
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--force-high-performance-gpu','--disable-background-timer-throttling']})
const silent=path.join(dir,'silent.mp4'),rawSound=path.join(dir,'street.pcm')
let encoding,done
const ff=args=>spawn('ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{stdio:['pipe','ignore','inherit'],windowsHide:true})
const fail=code=>{if(code!==0)throw Error('FFmpeg failed '+code)}
try{
 const page=await browser.newPage({viewport:{width:W,height:H},deviceScaleFactor:1})
 page.setDefaultTimeout(105000)
 await page.context().setOffline(true)
 page.on('pageerror',e=>report.errors.push(String(e.stack).slice(0,600)))
 page.on('console',m=>{if(m.type()==='error'){report.errors.push(m.text().slice(0,600));console.log(m.text().slice(0,200))}})
 // Use the same engine nodes and signal/step events. Only the audio
 // destination changes. Schedule one exact render interval per frame.
 if(!scout)await page.addInitScript(({seconds,fps})=>{
  const mix=new OfflineAudioContext(2,Math.round(seconds*48000),48000)
  let result
  window.AudioContext=function(){return new Proxy(mix,{get(o,k){
    if(k==='resume'||k==='suspend')return async()=>{}
    if(k==='state')return 'running'
    const v=Reflect.get(o,k,o)
    if(typeof v==='function')return v.bind(o)
    return v
  }})}
  window.mixFrame=async(n,last)=>{
   const hold=last?null:mix.suspend((n+1)/fps)
   if(!n)result=mix.startRendering()
   else await mix.resume()
   if(last)window.recording=await result
   else await hold
  }
 },{seconds,fps})
 await page.goto(pathToFileURL(file).href+'?paused&quality='+q+'&clean')
 await page.waitForFunction(()=>window.walk)
 if(!scout){
  await page.evaluate(async()=>await walk.audio.toggle())
  encoding=ff(['-f','image2pipe','-r',String(fps),'-vcodec','mjpeg','-i','pipe:0','-an',
   '-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,fade=t=out:st='+(seconds-.56)+':d=0.56',
   '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264',
   '-threads','4','-crf',E.CRF||'19','-maxrate','20M','-bufsize','30M','-preset','fast','-movflags','+faststart',silent])
  done=once(encoding,'close')
 }
 let frame=0,start=Date.now()
 const index=[]
 for(const take of takes){
  const [name,duration,s,x,yaw,pitch,t,lastYaw,lastPitch,how]=take
  const n=Math.round(duration*fps)
  const number=String(all.indexOf(take)+1).padStart(2,'0')
  const entry={name,start:frame/fps,duration,s,x,yaw,pitch,t,lastYaw,lastPitch,method:how||'walk'}
  report.takes.push(entry)
  const snaps=new Set([0,.25,.5,.75,1].map(i=>Math.round(i*(n-1))))
  await page.evaluate(([s,x,yaw,pitch,t,how])=>{
    walk.state.guided=false;walk.state.motion=true
    walk.auto(false);walk.jump(s,x,yaw,pitch,t)
    if(how!=='cross')walk.auto(true)
  },[s,x,yaw,pitch,t,how])
  if(how==='cross')await page.keyboard.down('w')
  let images=[]
  for(let i=0;i<n;i++,frame++){
   const progress=i/(n-1),a=how==='cross'?Math.max(0,progress*5-4):progress,ease=a*a*(3-2*a)
   const params=[yaw+(lastYaw-yaw)*ease,pitch+(lastPitch-pitch)*ease,1/fps,frame,frame+1===full,scout,snaps.has(i)]
   const shot=await page.evaluate(async([yaw,pitch,dt,n,last,scout,save])=>{
     walk.state.yaw=yaw;walk.state.pitch=pitch;walk.advance(dt)
     const jpeg=(!scout||save)?walk.renderer.domElement.toDataURL('image/jpeg',scout?.9:.954).split(',')[1]:null
     if(!scout)await window.mixFrame(n,last)
     return jpeg
   },params)
   if(shot){
    const jpg=Buffer.from(shot,'base64')
    if(jpg.length<5000)throw Error('Empty frame')
    if(!scout&&!encoding.stdin.write(jpg))await once(encoding.stdin,'drain')
    if(snaps.has(i)){
      const image=number+'-'+images.length+'.jpg'
      await fs.writeFile(path.join(dir,image),jpg)
      const preview=await sharp(jpg).resize(332,187).toBuffer()
      images.push({input:preview,left:images.length*334,top:0})
    }
   }
   if(!scout&&frame%180===0)console.log('Frame',frame,'of',full,'rate',(1000*frame/(Date.now()-start)).toFixed(2))
  }
  if(how==='cross')await page.keyboard.up('w')
  const state=await page.evaluate(()=>({s:walk.state.s,x:walk.state.x,e:walk.stats().exposure[0]}))
  entry.end=state
  const thumbnails=await sharp({create:{width:1670,height:188,channels:3,background:'#17171a'}}).composite(images).jpeg({quality:94}).toBuffer()
  await fs.writeFile(path.join(dir,number+'.jpg'),thumbnails)
  index.push({input:thumbnails,top:index.length*189,left:0})
  console.log(number,name,state,frame,Math.round((Date.now()-start)/1000),'seconds')
  await fs.writeFile(path.join(dir,'takes.json'),JSON.stringify(report,null,2))
  if(report.errors.length)throw Error(report.errors[0])
 }
 await sharp({create:{width:1670,height:189*index.length,channels:3,background:'#17171a'}}).composite(index).jpeg({quality:92}).toFile(path.join(dir,'overview.jpg'))
 if(!scout){
   encoding.stdin.end()
   const size=await page.evaluate(()=>recording.length)
   const blocks=[]
   for(let offset=0;offset<size;offset+=48000){
     const encoded=await page.evaluate(offset=>{
       const L=recording.getChannelData(0),R=recording.getChannelData(1)
       const count=Math.min(48000,L.length-offset)
       const data=new Int16Array(count*2)
       for(let i=0;i<count;i++){
        data[2*i]=Math.round(Math.max(-1,Math.min(1,L[i+offset]))*32766)
        data[2*i+1]=Math.round(Math.max(-1,Math.min(1,R[i+offset]))*32766)
       }
       const bytes=new Uint8Array(data.buffer)
       let s=''
       for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192))
       return btoa(s)
     },offset)
     blocks.push(Buffer.from(encoded,'base64'))
   }
   await fs.writeFile(rawSound,Buffer.concat(blocks))
   fail((await done)[0]);encoding=null
   const cn=['北角','報紙檔','天后','維多利亞公園','中央圖書館','怡和街','銅鑼灣','行人過路處','軒尼詩道','莊士敦道','金鐘道','滙豐銅獅','終審法院','砵甸乍街']
   const metadata=path.join(dir,'chapters.txt')
   const sections=report.takes.map((t,i)=>['[CHAPTER]','TIMEBASE=1/1000','START='+Math.round(t.start*1000),
    'END='+Math.round((t.start+t.duration)*1000),'title='+t.name+'  '+cn[all.indexOf(takes[i])]].join('\n'))
   await fs.writeFile(metadata,[';FFMETADATA1','title=Island Westbound · North Point to Central','comment=Three.js browser walk · Hong Kong Island · fixed-step capture',...sections].join('\n')+'\n')
   const encodeAudio=ff(['-i',silent,'-f','s16le','-ar','48000','-ac','2','-i',rawSound,
    '-f','ffmetadata','-i',metadata,'-map','0:v:0','-map','1:a:0','-map_metadata','2','-map_chapters','2',
    '-af','highpass=f=46,equalizer=f=2400:t=q:w=0.67:g=-3.6,loudnorm=I=-17:TP=-2:LRA=10,afade=t=in:d=0.18,afade=t=out:st='+(seconds-.68)+':d=0.68',
    '-c:a','aac','-ar','48000','-b:a','192k','-c:v','copy','-movflags','+faststart','-shortest',output])
   fail((await once(encodeAudio,'close'))[0])
 }
}finally{
 if(encoding)encoding.stdin.end()
 await browser.close()
}

