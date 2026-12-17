import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {route} from '../src/route.js'

// Endurance test. No jumps, clock substitution, fixed time step or manual
// changes to the camera or route state. Space and optional Shift are sent to
// the browser as keyboard events. Each progress sample is a real screenshot.
const dir=process.env.OUT||'review/traversal'
const file=process.env.FILE
const url=file?pathToFileURL(file).href:(process.env.URL||'http://127.0.0.1:5186/')
const quality=process.env.Q||'balanced'
const end=Math.min(route.length,+(process.env.END||route.length))
const interval=+(process.env.INTERVAL||80)
const timeLimit=+(process.env.LIMIT||0)
const width=+(process.env.W||1280),height=+(process.env.H||720)
const report={protocol:new URL(url).protocol,offline:!!file,quality,width,height,
  errors:[],warnings:[],keyEvents:[],samples:[],completed:false}
if(file)report.fileSHA256=createHash('sha256').update(await fs.readFile(file)).digest('hex')
await fs.mkdir(dir,{recursive:true})
const record=()=>fs.writeFile(dir+'/run.json',JSON.stringify(report,null,2))
const browser=await chromium.launch({channel:'chrome',args:[
 '--enable-gpu','--ignore-gpu-blocklist','--force-high-performance-gpu',
 '--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'
]})
const round=n=>Math.round(n*100)/100
try{
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
 if(file)await p.context().setOffline(true)
 p.setDefaultTimeout(115000)
 p.on('pageerror',e=>report.errors.push(String(e.stack).slice(0,520)))
 p.on('console',m=>{
  if(m.type()==='error')report.errors.push(m.text().slice(0,530))
  if(m.type()==='warning'&&report.warnings.length<120)report.warnings.push(m.text().slice(0,210))
 })
 p.on('requestfailed',r=>report.errors.push(r.url().slice(0,120)))
 await p.goto(url+'?quality='+quality)
 await p.waitForFunction(()=>!!window.walk)
 report.system=await p.evaluate(()=>{
   const gl=walk.renderer.getContext()
   return {renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
    routeLength:walk.route.length,startedAt:walk.state.s,volume:walk.volume,
    guided:walk.state.guided,motion:walk.state.motion,view:document.visibilityState}
 })
 console.log(new Date().toISOString(),report.system)
 assert.equal(report.system.startedAt,0)
 assert(report.system.guided)
 await p.screenshot({path:dir+'/start.jpg',quality:91})
 const start=Date.now()
 report.startUTC=new Date(start).toISOString()
 await p.evaluate(()=>{
  let last=performance.now(),lastS=walk.state.s
  const hist=Array(501).fill(0)
  const log=window.endurance={frames:0,slow:0,max:0,hist,backsteps:0,overspeed:0,peakHeap:0,invalid:0,noChunk:0,peakGeometries:0}
  function tick(now){
   const ms=Math.max(.01,now-last),s=walk.state.s
   if(ms>50)log.slow++
   hist[Math.min(500,Math.floor(ms))]++
   log.max=Math.max(log.max,ms);log.frames++
   if(s<lastS-.00001)log.backsteps++
   if(s-lastS>.313)log.overspeed++
   if(!Number.isFinite(s+walk.camera.position.y+walk.state.x+walk.state.pitch+walk.state.yaw))log.invalid++
   if(walk.area.chunks.get(Math.round(s/80))?.l!==0)log.noChunk++
   log.peakGeometries=Math.max(log.peakGeometries,walk.renderer.info.memory.geometries)
   if(performance.memory&&!(log.frames%180))log.peakHeap=Math.max(log.peakHeap,performance.memory.usedJSHeapSize)
   last=now;lastS=s
   requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
 })
 let fast=!!process.env.FAST
 if(fast){await p.keyboard.down('Shift');report.keyEvents.push({s:0,key:'Shift down'})}
 await p.keyboard.press('Space')
 report.keyEvents.push({s:0,key:'Space'})
 await p.waitForFunction(()=>walk.state.auto&&walk.state.s>.03)
 const points=[]
 for(let i=interval;i<end-2;i+=interval)points.push(i)
 points.push(end)
 for(const goal of points){
   await p.waitForFunction(([d,l])=>walk.state.s>=d&&((d!==l)||!walk.state.auto),[goal,route.length],{polling:167,timeout:130000})
   const v=await p.evaluate(()=>{
    const {state:s,area,route}=walk,q=walk.stats(),r=n=>Math.round(n*1000)/1000
    return {s:r(s.s),x:r(s.x),auto:s.auto,road:route.road(s.s)[1],district:route.district(s.s),
     t:r(s.time),eye:r(walk.camera.position.y),yaw:r(s.yaw),pitch:r(s.pitch),exposure:q.exposure.map(r),
     triangles:q.triangles,calls:q.calls,chunks:area.chunks.size,near:area.chunks.get(Math.round(s.s/80))?.l,
     geometries:q.memory.geometries,textures:q.memory.textures,frames:endurance.frames,slow:endurance.slow}
   })
   v.file=String(goal).padStart(4,'0')+'.jpg'
   v.wallSeconds=round((Date.now()-start)/1000)
   await p.screenshot({path:dir+'/'+v.file,quality:89,timeout:30000})
   report.samples.push(v)
   await record()
   console.log(new Date().toISOString(),v.file,v.s,v.t,v.wallSeconds,v.road,v.geometries,v.frames,v.slow)
   assert.equal(v.near,0)
   assert.ok(Math.abs(v.x)>=9.49&&Math.abs(v.x)<=11.67)
   assert(v.exposure[0]>.03&&v.exposure[0]<5)
   if(goal<end)assert.equal(v.auto,true)
   if(!fast&&timeLimit&&goal<end&&((end-v.s)/1.55+v.wallSeconds)>timeLimit){
     fast=true;await p.keyboard.down('Shift')
     report.keyEvents.push({s:v.s,key:'Shift down'})
   }
 }
 if(fast)await p.keyboard.up('Shift')
 if(end===route.length)await p.locator('#finish').waitFor()
 report.elapsedSec=round((Date.now()-start)/1000)
 report.finishUTC=new Date().toISOString()
 report.metrics=await p.evaluate(()=>{
   const {hist,...m}=endurance
   const percentile=p=>{
     let n=m.frames*p
     for(let i=0;i<hist.length;i++){n-=hist[i];if(n<=0)return i}
   }
   return {...m,p50msFloor:percentile(.5),p95msFloor:percentile(.95),p99msFloor:percentile(.99),max:Math.round(m.max*10)/10}
 })
 for(const k of ['invalid','backsteps','overspeed','noChunk'])assert.equal(report.metrics[k],0,k)
 if(end===route.length){
   assert.equal(report.samples.at(-1).s,route.length)
   assert.equal(report.samples.at(-1).auto,false)
 }
 assert.equal(report.errors.length,0)
 report.completed=true
 console.log('Completed',report.elapsedSec,report.metrics,report.warnings)
}finally{await record();await browser.close()}

