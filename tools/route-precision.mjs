import {route} from '../src/route.js'
import fs from 'node:fs'
const output=process.env.OUT||'evidence'
fs.mkdirSync(output,{recursive:true})
const d=fs.readFileSync('docs/tram-stops.csv','utf8').trim().split(/\r?\n/).slice(1).map(v=>v.split(','))
const L=+d[0][3],P=+d[0][4]
const round=x=>Math.round(x*100)/100
const anchors=d.map(([id,en,tc,lon,lat,s])=>{
 const original=[(+lon-L)*103050,(+lat-P)*110740]
 const rendered=[route.Z(+s)-route.Z(0),route.X(+s)-route.X(0)]
 const residual=Math.hypot(rendered[0]-original[0],rendered[1]-original[1])
 return {id,en,tc,s:+s,original:original.map(round),rendered:rendered.map(round),residual:round(residual)}
})
const totals=[]
for(const q of [-10.52,0,10.52]){
 let dx=0,dz=0,total=0
 for(let s=0;s<=route.length;s+=.125){
  const x=route.X(s)+q*Math.cos(route.yaw(s)),z=route.Z(s)-q*Math.sin(route.yaw(s))
  if(s)total+=Math.hypot(x-dx,z-dz)
  dx=x;dz=z
 }
 totals.push({offset:q,horizontalWalkLength:round(total)})
}
const sorted=anchors.map(v=>v.residual).sort((x,y)=>x-y)
const report={units:'metres',axes:['east','north'],origin:d[0][1],description:'Flat-plane stop chords compared to the smoothed tram centreline with matching station distances. The model uses the route coordinate for speed. The inside and outside pavements follow slightly different arcs around bends.',worst:sorted.at(-1),median:sorted[10],totals,anchors}
console.log(report.median,report.worst,totals,anchors.find(v=>v.residual===report.worst))
fs.writeFileSync(output+'/stop-comparison.json',JSON.stringify(report,null,2))

