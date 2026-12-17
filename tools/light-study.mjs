import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import sharp from 'sharp'
const directory=process.env.OUT||'evidence/lighting'
const file=process.env.FILE||'Island-Westbound.html'
const first=await readFile(process.env.FIRST||'review/irradiance1.bin')
assert.equal(first.length,2661120)
await mkdir(directory,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--force-high-performance-gpu']})
const variants=['full','field','first','ambient']
const report={variants,frames:[],errors:[]}
try{
 const p=await browser.newPage({viewport:{width:1600,height:900}})
 p.setDefaultTimeout(105000)
 await p.context().setOffline(true)
 p.on('pageerror',e=>report.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,400))})
 await p.goto(pathToFileURL(file).href+'?paused&clean&quality=high')
 await p.waitForFunction(()=>!!window.walk)
 await p.evaluate(base64=>{
   const bin=atob(base64),data=new Uint8Array(bin.length)
   for(let i=0;i<bin.length;i++)data[i]=bin.charCodeAt(i)
   const raw=new Uint16Array(data.buffer)
   const depth=walk.volume.depth,stride=1320/depth
   const packed=new Uint16Array(63*4*depth*4)
   for(let z=0;z<depth;z++)for(let y=0;y<4;y++)for(let x=0;x<9;x++)for(let k=0;k<7;k++){
    const a=((z*stride*4+y)*9+x)*28+k*4,b=((z*4+y)*63+k*9+x)*4
    for(let c=0;c<4;c++)packed[b+c]=raw[a+c]
   }
   // This inspection uses the pinned Three.js WebGL material pool. Keep the
   // exact same camera, frame, PMREM, light directions and colour curve.
   let firstPass
   const selectors=new Map()
   window.study=function(variant){
    walk.scene.traverse(o=>{
      if(!o.isMesh)return
      const mats=Array.isArray(o.material)?o.material:[o.material]
      for(const mat of mats){
       const u=walk.renderer.properties.get(mat)?.uniforms
       if(!u?.hkProbeScale||selectors.has(u))continue
       selectors.set(u,{strength:u.hkProbeScale.value.x,field:u.hkField.value})
       if(!firstPass){
        const model=u.hkField.value
        firstPass=model.clone()
        firstPass.source=new model.source.constructor({...model.image,data:packed})
        firstPass.needsUpdate=true
       }
      }
    })
    for(let [u,base] of selectors){
     u.hkProbeScale.value.x=variant==='ambient'?0:base.strength
     u.hkField.value=variant==='first'?firstPass:base.field
    }
    const {post}=walk
    post.U.amount.value=variant==='full'?1:0
    post.U.ev.value=1.13
    post.reset();walk.frame()
    const auto=post.exposure()[0]
    if(variant==='full')window.exposureLock=auto*post.U.ev.value
    post.U.ev.value=exposureLock/auto
    walk.frame()
    const actual=post.exposure()[0]*post.U.ev.value
    return {materials:selectors.size,auto,actual,reference:exposureLock}
   }
 },first.toString('base64'))
 for(const [key,view] of Object.entries({
   'Arcade':[19.1,-10.54,-.38,-.035,7.4],
   'Newsstand':[59.46,-11.61,-1.44,-.112,4.67],
   'Yee-Wo':[1708.9,10.356,.651,.313,1.394],
   'Hennessy':[2578,10.5,.373,.151,11.6],
   'Central':[4624,-10.48,.608,.139,1.31]
 })){
   await p.evaluate(args=>{walk.jump(...args);walk.frame()},view)
   const record={key,view,results:{}},pixels={}
   for(const variant of variants){
    const data=await p.evaluate(v=>study(v),variant)
    assert(data.materials>5)
    assert(Math.abs(data.actual-data.reference)<.009)
    const input=await p.screenshot({type:'png'})
    const image=sharp(input).removeAlpha()
    pixels[variant]=await image.clone().raw().toBuffer()
    const jpg=key+'-'+variant+'.jpg'
    await image.jpeg({quality:96,chromaSubsampling:'4:4:4'}).toFile(path.join(directory,jpg))
    record.results[variant]={...data,jpg}
   }
   function compare(a,b){
     let sum=0,abs=0,above=0,bright=0,dark=0
     const n=pixels[a].length
     for(let i=0;i<n;i++){
      let d=pixels[a][i]-pixels[b][i]
      sum+=d;abs+=Math.abs(d)
      if(Math.abs(d)>4)above++
      if(d>0)bright++;else if(d<0)dark++
     }
     return {mean:sum/n,absoluteMean:abs/n,above4:above/n,bright:bright/n,dark:dark/n}
   }
   record.fieldVsAmbient=compare('field','ambient')
   record.secondVsFirst=compare('field','first')
   record.screenEffect=compare('full','field')
   record.total=compare('full','ambient')
   for(let key of ['total','secondVsFirst','screenEffect'])assert(record[key].absoluteMean>.01)
   // Undo the experimental switches before the next glossy probe capture.
   await p.evaluate(()=>study('full'))
   report.frames.push(record)
   console.log(key,record.results.full.actual,record.results.full.materials,
               ...['fieldVsAmbient','secondVsFirst','screenEffect','total'].map(k=>record[k].absoluteMean.toFixed(3)))
 }
 assert.equal(report.errors.length,0)
}finally{
 await browser.close()
 await writeFile(path.join(directory,'study.json'),JSON.stringify(report,null,2))
}

