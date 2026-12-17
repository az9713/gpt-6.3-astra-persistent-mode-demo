import {chromium} from 'playwright'
import {DataUtils} from 'three'
import sharp from 'sharp'
import fs from 'node:fs/promises'
import {chapters} from '../src/route.js'
import {pathToFileURL} from 'node:url'
const dir=process.env.OUT||'review/grade'
const url=process.env.FILE?pathToFileURL(process.env.FILE).href:(process.env.URL||'http://127.0.0.1:5186/')
const expression=process.env.SEARCH||''
await fs.mkdir(dir,{recursive:true})
const views={
 'kings-road':[0,-10.62,-.382,.153,0],
 'under-cover':[19.1,-10.54,-.38,-.035,7.4],
 'tram-line':[872,-10.1,-.69,.083,10.3],
 'park':[1358,-10.53,-.962,.227,3],
 'crossing':[1950.5,-10.48,-1.57,-.02,52],
 'johnston':[2994,10.34,1.015,.505,11.3],
 'shopfront':[2578,10.5,.373,.151,11.6],
 'admiralty':[4047,9.86,.735,.231,9.3],
 'court':[4627,-10.24,-1.17,.23,5.3],
 'sky':[4617,10.48,1.114,.954,13]
}
if(process.env.ALL){
 for(const key of Object.keys(views))delete views[key]
 chapters.forEach(([s,en,tc,...params],i)=>views[String(i+1).padStart(2,'0')+'-'+en.toLowerCase().replaceAll(' ','-')]=[s,...params])
 Object.assign(views,{
  '20-two-towers':[4617,10.48,1.114,.954,13],
  '21-hsbc-lion':[4624,-10.48,.608,.139,1.31],
  '22-yellow-crossing':[1950.5,-10.48,-1.57,-.02,52],
  '23-kings-road-arcade':[19.1,-10.54,-.38,-.035,7.4],
  '24-newsstand':[59.46,-11.61,-1.44,-.112,4.67],
  '25-tram-rails':[30.5,-2.1,-.17,-.49,29],
  '26-bus-stop':[71.1,-9.8,-.78,-.55,41.1],
  '27-yee-wo-approach':[1693,-10.37,-.58,.23,8.9]
 })
}
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--force-high-performance-gpu']})
const errors=[],warnings=[],report={errors,warnings,frames:[]}
try{
 const width=+(process.env.W||1440),height=+(process.env.H||810)
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
 if(process.env.FILE)await p.context().setOffline(true)
 p.on('pageerror',e=>errors.push(e.stack?.slice(0,460)))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,550));if(m.type()==='warning')warnings.push(m.text().slice(0,400))})
 p.on('requestfailed',req=>errors.push(req.url().slice(0,130)))
 await p.goto(url+'?paused&clean&quality='+(process.env.Q||'balanced')+expression)
 await p.waitForFunction(()=>!!window.walk,null,{timeout:82000})
 report.device=await p.evaluate(()=>{const gl=walk.renderer.getContext();return {name:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),quality:walk.state.quality,width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,GI:walk.volume}})
 for(let [name,pose] of Object.entries(views)){
  const frame=await p.evaluate(pose=>{
    const t=performance.now()
    walk.jump(...pose)
    walk.frame()
    const r=walk.renderer,rt=walk.post.screen,buf=new Uint16Array(4*rt.width)
    let max=0,above=0,size=0,invalid=0
    for(let row=6;row<rt.height;row+=37){
      r.readRenderTargetPixels(rt,0,row,rt.width,1,buf)
      for(let i=0;i<buf.length;i+=4){
       for(let j=i;j<i+3;j++){
         const x=buf[j]
         if(x>0x3c00&&x<0x7c00)above++
         if(x<0x7c00)max=Math.max(max,x)
         if((x&0x7c00)===0x7c00)invalid++
         size++
       }
      }
    }
    const hdr={max,above,size,invalid}
    return {pose,hdr,eye:walk.camera.position.y,exposure:walk.stats().exposure[0],ms:Math.round(performance.now()-t)}
  },pose)
  frame.hdr.max=DataUtils.fromHalfFloat(frame.hdr.max)
  const input=await p.screenshot({type:'png'})
  const raw=await sharp(input).removeAlpha().raw().toBuffer()
  const y=new Uint32Array(256)
  let a=0,b=0,n=raw.length/3
  for(let i=0;i<raw.length;i+=3){
    let r=raw[i],g=raw[i+1],u=raw[i+2]
    const l=Math.round(.2126*r+.7152*g+.0722*u);y[l]++
    if(r>=250&&g>=250&&u>=250)a++
    if(r<=5&&g<=5&&u<=5)b++
  }
  const cdf=q=>{let sum=0;for(let i=0;i<256;i++){sum+=y[i];if(sum>=n*q)return i}}
  const luminance=[.01,.05,.50,.95,.99].map(cdf)
  const shadows=+(b/n*100).toFixed(4),highlights=+(a/n*100).toFixed(4)
  report.frames.push({name,...frame,luminance,shadows,highlights})
  console.log(name,frame.exposure.toFixed(2),frame.hdr.max.toFixed(2),...luminance,shadows,highlights)
  await sharp(input).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile(dir+'/'+name+'.jpg')
 }
 if(errors.length||report.frames.some(f=>f.hdr.invalid))throw Error(JSON.stringify(errors))
}finally{
 await fs.writeFile(dir+'/metrics.json',JSON.stringify(report,null,2))
 await browser.close()
}

