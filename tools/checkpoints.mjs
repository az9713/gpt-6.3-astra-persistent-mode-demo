import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
const directory=process.env.OUT||'evidence/traversal'
const report=JSON.parse(await fs.readFile(path.join(directory,'run.json'),'utf8'))
const samples=report.samples
const sheets=process.env.SHEETS||'review/checkpoints'
await fs.mkdir(sheets,{recursive:true})
for(let j=0;j<samples.length;j+=9){
 const frames=await Promise.all(samples.slice(j,j+9).map(async(v,i)=>({
  input:await sharp(path.join(directory,v.file)).resize(454,256).jpeg({quality:91}).toBuffer(),
  left:(i%3)*456,top:Math.floor(i/3)*258
 })))
 await sharp({create:{width:1368,height:774,channels:3,background:'#181b22'}}).composite(frames)
   .jpeg({quality:93}).toFile(path.join(sheets,'group'+(j/9+1)+'.jpg'))
}
console.log(samples.length,samples.at(-1)?.s,report.errors,report.warnings,report.completed)

