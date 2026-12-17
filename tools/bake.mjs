import {chromium} from 'playwright'
import fs from 'node:fs/promises'
import path from 'node:path'
const pass=process.env.SECOND?2:1
const dir='review/bounce-pass-'+pass
await fs.mkdir(dir,{recursive:true})
const file=i=>path.join(dir,'light'+String(i).padStart(2,'0')+'.bin')
const blocks=process.argv.slice(2).map(Number)
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--force-high-performance-gpu','--disable-background-timer-throttling']})
try{
 const p=await browser.newPage({viewport:{width:420,height:280}})
 p.on('pageerror',e=>console.error(e));p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,1800))})
 await p.goto('http://127.0.0.1:'+(process.env.PORT||5186)+'/tools/probes.html?pass='+pass)
 await p.waitForFunction(()=>!!window.bake,null,{timeout:65000})
 const all=Array.from({length:66},(_,i)=>i)
 for(let i of blocks.length?blocks:all){
  if(!blocks.length&&(await fs.stat(file(i)).catch(()=>false))?.size===40320)continue
  const {data,times,light}=await p.evaluate(i=>window.bake(i),i)
  const bytes=Buffer.from(data,'base64')
  if(bytes.length!==40320)throw Error('Requested 720 probes. Expected 40320 bytes.')
  await fs.writeFile(file(i),bytes)
  console.log(i,...times,light.map(v=>v.toFixed(4)).join(' '))
 }
 const current=await Promise.all(all.map(i=>fs.readFile(file(i)).catch(()=>null)))
 if(current.every(Boolean)){
  await fs.writeFile(pass===1?'review/irradiance1.bin':'public/irradiance.bin',Buffer.concat(current))
  console.log('Stored',all.length*720,'probes')
 }
}finally{await browser.close()}



