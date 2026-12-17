// Walk selected streets in the complete production scene. Exercise keyboard
// steering and automatic walking, and report clipped RGB pixels from the
// captured browser image after grading, exposure, grain and lens distortion.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const directory=join(tmpdir(),'shoprefs')
await mkdir(directory,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:5398,hmr:false,watch:null},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',headless:true,
  args:['--enable-gpu','--use-angle=d3d11','--force-high-performance-gpu','--disable-background-timer-throttling']})
try{
  const p=await browser.newPage({viewport:{width:1344,height:768},deviceScaleFactor:1})
  const errors=[]
  p.on('pageerror',error=>errors.push(error.message))
  p.on('console',message=>{if(message.type()==='error')errors.push(message.text().slice(0,1200))})
  await p.goto('http://127.0.0.1:'+server.config.server.port+'/?clean&quality=balanced')
  await p.waitForFunction(()=>window.walk!==undefined,null,{timeout:90000})
  const shot=async name=>{
    const buffer=await p.screenshot({path:join(directory,'walk-'+name+'.jpg'),type:'jpeg',quality:96})
    const stats=await p.evaluate(async raw=>{
      const bitmap=await createImageBitmap(new Blob([raw],{type:'image/jpeg'}))
      const c=new OffscreenCanvas(bitmap.width,bitmap.height).getContext('2d')
      c.drawImage(bitmap,0,0)
      const {data}=c.getImageData(0,0,bitmap.width,bitmap.height)
      let white=0,black=0
      for(let n=0;n<data.length;n+=4){
        if(Math.min(data[n],data[n+1],data[n+2])>=250)white++
        if(Math.max(data[n],data[n+1],data[n+2])<=5)black++
      }
      const pct=n=>Number((n*400/data.length).toFixed(3))
      const {s,x,yaw,time}=walk.state
      return {s:+s.toFixed(2),x:+x.toFixed(2),yaw:+yaw.toFixed(2),time:+time.toFixed(2),
        height:+walk.camera.position.y.toFixed(3),exposure:+walk.stats().exposure[0].toFixed(3),
        whitePercent:pct(white),blackPercent:pct(black)}
    },new Uint8Array(buffer))
    console.log(name,JSON.stringify(stats))
  }
  const walkTo=s=>p.waitForFunction(s=>walk.state.s>=s,s,{timeout:35000})
  const jump=(...pose)=>p.evaluate(a=>{walk.auto(false);walk.jump(...a)},pose)
  const selected=process.argv.slice(2)
  const check=name=>!selected.length||selected.includes(name)
  if(check('north')){
    await shot('arrive')
    await jump(0,-10.48,0,.076,0)
    await p.keyboard.down('w')
    await walkTo(2.25)
    await p.keyboard.up('w')
    await p.keyboard.down('ArrowLeft')
    await p.waitForFunction(()=>walk.state.yaw>1.12)
    await p.keyboard.up('ArrowLeft')
    await shot('station')
    await p.keyboard.press('Space')
    await walkTo(6.83)
    await shot('bbq')
  }
  const sections=[
    ['market',[20.9,-10.5,.819,.088,2.4],[[23.8,'cases'],[28.2,'market']]],
    ['sogo',[1848,-10.51,-.878,.253,3.4],[[1853,'causeway'],[1858.3,'sogo']]],
    ['hysan',[1938,10.5,1.485,.255,2.7],[[1942.1,'hysan']]],
    ['wan',[3326,10.45,-.798,.081,2.2],[[3330.4,'wanchai']]],
    ['admiralty',[4096,10.38,-.619,.11,.83],[[4100.5,'admiralty']]],
    ['central',[4872,10.55,1.313,.182,4.84],[[4877.8,'landmark']]]
  ]
  for(const [name,pose,views] of sections){
    if(!check(name))continue
    await jump(...pose)
    await p.keyboard.press('Space')
    for(const [s,label] of views){
      await walkTo(s)
      await shot(label)
    }
  }
  if(errors.length)throw Error(errors.join('\n'))
}finally{
  await browser.close()
  await server.close()
}
