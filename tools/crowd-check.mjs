import {chromium} from 'playwright'
import {junction} from '../src/route.js'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--force-high-performance-gpu']})
try{
 const p=await b.newPage()
 p.on('pageerror',e=>console.error(e))
 await p.goto('http://127.0.0.1:'+(process.env.PORT||5186)+'/tools/cast.html')
 await p.waitForFunction(()=>!!window.crowd)
 const samples=Array.from({length:65},(_,i)=>junction(i)).filter(j=>j.main).map(j=>j.cross)
 const output=await p.evaluate(intersections=>{
  const min=[99,99],bad=[0,0],total=[0,0],first=[]
  let peak=0,peakNear=0
  for(let s of intersections)for(let u=0;u<280;u++){
    const x=Math.sin(u*.049)*11.23,time=u*.25
    crowd.update({s,x,time})
    const nearby=crowd.nearby
    peakNear=Math.max(peakNear,nearby.length)
    peak=Math.max(peak,crowd.meshes.flat().reduce((k,m)=>m.count+k,0))
    for(let i=0;i<nearby.length;i++){
      const a=nearby[i]
      const d=Math.hypot(a.s-s,a.x-x)
      if(d>16)continue
      min[0]=Math.min(d,min[0]);total[0]++
      if(d<.475)bad[0]++
      for(let j=0;j<i;j++){
       const b=nearby[j]
       const r=Math.hypot(a.s-b.s,a.x-b.x)
       if(r>=1.3)continue
       min[1]=Math.min(r,min[1]);total[1]++
       if(r<.36){
        bad[1]++
        if(first.length<2)first.push({s,x,time,r,a:{...a},b:{...b}})
       }
      }
    }
  }
  return {intersections:intersections.length,steps:intersections.length*280,min,peak,peakNear,bad,total,first}
 },samples)
 console.log(JSON.stringify(output))
 assert(output.min[0]>.35)
}finally{await b.close()}

