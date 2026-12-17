import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {DataUtils} from 'three'
import {stops,route} from '../src/route.js'
const out=process.env.OUT||'review'
await mkdir(out,{recursive:true})
const raw=await readFile('docs/tram-stops.csv','utf8')
const rows=raw.trim().split(/\r?\n/).slice(1).map(s=>s.split(','))
assert.equal(rows.length,21)
let sum=0,previous
for(const [i,row] of rows.entries()){
 const [id,en,tc,lon,lat,d,yaw]=row
 const [s,a,nm,cn]=stops[i+1]
 assert.deepEqual([s,a],[+d,+yaw])
 assert.equal(nm.replace('’',"'"),en.replace(' MTR Station',''))
 assert.equal(cn,tc.replace('港鐵站',''))
 let x=+lon*103050,y=+lat*110740
 if(previous){
  const dx=x-previous.x,dy=y-previous.y
  sum+=Math.hypot(dx,dy)
  assert.equal(Math.round(sum),s,'Distance changed at '+en)
  assert.equal(Math.round(Math.atan2(-dy,-dx)*180/Math.PI),a)
 }
 previous={x,y}
}
assert.equal(route.length,Math.round(sum))
const count=1320*9*4
const from=DataUtils.fromHalfFloat
const round=x=>Math.round(x*1e6)/1e6
const clamp=x=>Math.max(.012,Math.min(1.65,x))
const median=function(data){
 const q=Array.from(data).sort((a,b)=>a-b)
 return round(q[Math.floor(q.length/2)])
}
const describe=values=>{
 let q=Array.from(values).sort((a,b)=>a-b)
 return [q[0],q[Math.floor(.05*q.length)],q[Math.floor(.50*q.length)],q[Math.floor(.95*q.length)],q.at(-1)].map(round)
}
async function coefficients(file){
 const buffer=await readFile(file)
 assert.equal(buffer.length,56*count)
 const bytes=new Uint16Array(buffer.buffer,buffer.byteOffset,buffer.length/2)
 const coeffs=Float32Array.from(bytes,from)
 assert.ok(coeffs.every(Number.isFinite))
 const dc=new Float32Array(count),up=new Float32Array(count)
 for(let i=0;i<count;i++){
  const k=28*i
  assert.equal(coeffs[k+27],1,'Packing check failed at '+i)
  for(const [j,w] of [.2126,.7152,.0722].entries()){
   // Normal (0,1,0) reduces the second-order convolution to four terms.
   const a=coeffs[k+4*j]
   const value=a+coeffs[k+4*j+2]-coeffs[k+12+4*j+2]-coeffs[k+24+j]
   dc[i]+=a*w
   up[i]+=clamp(value)*w
  }
  assert.ok(dc[i]>0&&dc[i]<=11)
 }
 const summary={sha256:createHash('sha256').update(buffer).digest('hex'),probes:count,bytes:buffer.length,
  dcLuminance:describe(dc),upLuminance:describe(up)}
 return {summary,dc,up}
}
const second=await coefficients('public/irradiance.bin')
const first=await coefficients(process.env.FIRST||'review/irradiance1.bin').catch(err=>{if(err.code!=='ENOENT')throw err})
const output={stops:rows.length,distance:round(sum),summaryOrder:['min','p05','median','p95','max'],second:second.summary}
if(first){
 output.first=first.summary
 const delta=second.dc.map((v,i)=>v-first.dc[i])
 output.secondMinusFirst={dcDifference:describe(delta),medianAbsolute:median(delta.map(Math.abs)),
   higher:delta.filter(v=>v>0).length,lower:delta.filter(v=>v<0).length}
 assert(output.secondMinusFirst.medianAbsolute>.0001)
}
const profiles=[]
for(let z=0;z<1320;z++){
 const s=z*4-38
 if(s<0||s>route.length)continue
 const sample=pass=>[1,4,7].map(x=>round(pass.up[z*36+x]))
 profiles.push([s,...sample(second),...(first?sample(first):[])])
}
output.crossSection={labels:['m','south side','centre','north side'],heightM:1.54,offsets:[-10.17,0,10.17],
 stats:[1,2,3].map(i=>describe(profiles.map(v=>v[i])))}
console.log(JSON.stringify(output,null,2))
output.profiles=profiles
await writeFile(out+'/light-field.json',JSON.stringify(output))

