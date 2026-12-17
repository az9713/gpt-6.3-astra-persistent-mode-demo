// Interactive timing, independent of capture and JPEG encoding. Run with
// Node 22 and Playwright's installed Chrome channel. No timeline override,
// vsync or throughput override. RAF intervals include JS and presentation.
import {chromium} from 'playwright'
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const file=process.env.FILE||'Island-Westbound.html',out=process.env.OUT||'evidence'
const browser=await chromium.launch({channel:'chrome'})
const report={browser:browser.version(),fileSHA256:createHash('sha256').update(await readFile(file)).digest('hex'),runs:[],errors:[],warnings:[]}
await mkdir(out,{recursive:true})
try{
 for(const quality of (process.env.QUALITY||'balanced,high,low').split(',')){
  const p=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
  await p.context().setOffline(true)
  p.setDefaultTimeout(80000)
  p.on('pageerror',e=>report.errors.push(e.message.slice(0,300)))
  p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')report[m.type()+'s'].push(m.text().slice(0,300))})
  p.on('requestfailed',r=>report.errors.push(r.url().split('/').pop().slice(0,100)))
  await p.goto(pathToFileURL(file).href+'?quality='+quality)
  await p.waitForFunction(()=>!!window.walk)
  const info=await p.evaluate(()=>{
   const gl=walk.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
   return {quality:walk.state.quality,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unreported',
    resolution:[gl.drawingBufferWidth,gl.drawingBufferHeight],readyMs:Math.round(performance.now()),
    output:[innerWidth,innerHeight],takes:[]}
  })
  assert.equal(info.quality,quality)
  report.runs.push(info)
  await p.keyboard.press('v')
  await p.waitForFunction(()=>walk.audio.state==='running')
  for(const view of [0,6]){
   if(view){
    await p.keyboard.press('m')
    await p.locator('#stops button').nth(view).click()
    await p.waitForFunction(()=>walk.state.s===1862)
   }
   await p.keyboard.press('Space')
   await p.waitForFunction(()=>walk.state.auto)
   await p.waitForTimeout(1500)
   const result=await p.evaluate(async()=>{
    const round=n=>Math.round(n*100)/100
    const next=()=>new Promise(requestAnimationFrame)
    const intervals=[],start=await next(),at=walk.state.s
    let t=start
    while(t-start<8000){
      const now=await next()
      intervals.push(now-t)
      t=now
    }
    const d=walk.state.s-at,elapsed=(t-start)/1000
    const frames=intervals.length,ordered=[...intervals].sort((a,b)=>a-b)
    const pctl=q=>round(ordered[Math.ceil(frames*q)-1])
    return {s:round(at),end:round(walk.state.s),distance:round(d),frames,seconds:round(elapsed),
     meanFps:round(frames/elapsed),medianMs:pctl(.5),p95ms:pctl(.95),p99ms:pctl(.99),
     peakMs:pctl(1),above50ms:intervals.filter(v=>v>50).length,sound:walk.audio.state}
   })
   await p.keyboard.press('Space')
   info.takes.push(result)
   assert.ok(result.distance>1&&result.frames>15)
  }
  await p.close()
  info.averageFps=Math.round(info.takes.reduce((s,t)=>s+t.frames,0)*100/info.takes.reduce((s,t)=>s+t.seconds,0))/100
  console.log(info.quality,info.resolution,info.averageFps,'fps',info.takes.map(t=>[t.medianMs,t.p95ms,t.peakMs]))
  await writeFile(out+'/benchmark.json',JSON.stringify(report,null,2))
 }
 assert.deepEqual(report.errors,[])
}finally{
 await writeFile(out+'/benchmark.json',JSON.stringify(report,null,2))
 await browser.close()
}

