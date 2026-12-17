import {MeshoptSimplifier as simp} from 'meshoptimizer'
import fs from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
await simp.ready
const source='refs/ensemble/',out='public/people/'
const all=JSON.parse(await fs.readFile(source+'list.json','utf8')),binary=[],bones=[],meta=[]
for(let [i,model] of all.entries()){
 const raw=await fs.readFile(source+i+'.bin')
 let cursor=raw.byteOffset
 const data=model.parts.map(([kind,n,m])=>{
  let verts=new Float32Array(raw.buffer,cursor,16*n);cursor+=n*64
  let ids=new Uint32Array(raw.buffer,cursor,m);cursor+=m*4
  return {kind,n,m,verts,ids}
 })
 const base={name:model.name,stride:model.stride,grips:model.grips,eyes:model.eyes,levels:[]}
 for(let [lod,ratio] of [.49,.128,.049].entries()){
  const verts=[],idx=[]
  for(let part of data){
   let {verts:attr,ids,kind}=part
   let rate=ratio*(kind==='hair'?(lod===0?.81:.46):kind==='eyes'?1.3:kind==='brow'?1:1)
   let target=Math.max(21,3*Math.floor(ids.length*rate/3))
   let [faces]=simp.simplify(ids,attr,16,target,.12,lod===0?['RegularizeLight']:['Permissive','RegularizeLight'])
   let remap=new Map()
   for(let j of faces){
    if(!remap.has(j)){
     remap.set(j,verts.length/16)
     let a=attr.subarray(16*j,16*j+16)
     verts.push(...a)
    }
    idx.push(remap.get(j))
   }
  }
  let array=new Float32Array(verts)
  if(array.some(v=>!Number.isFinite(v)))throw Error('Invalid vertex in '+model.name)
  binary.push(Buffer.from(array.buffer),Buffer.from(new Uint32Array(idx).buffer))
  base.levels.push([verts.length/16,idx.length])
 }
 meta.push(base)
 let rest=raw.subarray(cursor-raw.byteOffset)
 if(rest.length!==50*17*16*2)throw Error('pose dimensions')
 bones.push(rest)
 console.log(model.name,base.levels.map(t=>t[1]/3))
}
await fs.mkdir(out,{recursive:true})
await fs.writeFile(out+'poses.pack',gzipSync(Buffer.concat([...binary,...bones]),{level:6}))
await fs.copyFile(source+'cast.webp',out+'cast.webp')
await fs.writeFile(out+'cast.json',JSON.stringify(meta))


