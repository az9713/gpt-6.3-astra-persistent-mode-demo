import * as T from 'three'
import {context} from './route.js'
import {batches,dispose} from './mesh.js'
import {architecture} from './architecture.js'
import {ground} from './ground.js'
import {billboards} from './billboards.js'
import {shops} from './shops.js'
import {street} from './street.js'
import {civic} from './civic.js'
import {landmarks} from './landmarks.js'
import {plants} from './plants.js'
import {kiosk} from './kiosk.js'
import {wear} from './wear.js'
const layers={architecture,ground,billboards,shops,street,civic,landmarks,plants,kiosk,wear}
export function world(scene,quality){
 const chunks=new Map()
 const near=quality==='low'?92:126,mid=quality==='low'?184:250,far=quality==='low'?340:488
 let job
 function* make(i,lod){
  const ctx=context(i,lod),group=new T.Group()
  group.name='Section '+i+' LOD '+lod
  for(let [name,fn] of Object.entries(layers)){
   if(lod===2&&(name==='street'||name==='shops'))continue
   yield
   let start=performance.now()
   const source=fn({...ctx,rng:context(i,lod).rng})
   if(!source)continue
   const created=performance.now()
   yield
   const layer=yield* batches(source,ctx)
   if(window.profile)window.profile.push([i,lod,name,+(created-start).toFixed(1),+(performance.now()-created).toFixed(1)])
   layer.name=name;group.add(layer)
  }
  return group
 }
 function refresh(s,instant=false){
  const end=performance.now()+2.65
  // During a jump, no partial geometry has been uploaded to the GPU.
  // Abandoning the iterator is enough to release the CPU copies.
  if(instant)job=null
  const center=Math.round(s/80)
  for(let [i,c] of chunks)if(Math.abs(i*80-s)>far+20){dispose(c.g);chunks.delete(i)}
  do{
   if(!job){
    let priority=Infinity
    for(let i=center-7;i<=center+7;i++){
     let d=Math.abs(s-i*80),c=chunks.get(i)
     if(d>far)continue
     let l=d<near?0:d<mid?1:2
     if(c&&(c.l===l||c.l<l&&d<(c.l===0?near:mid)+16))continue
     const p=d+(c&&c.l<l?520:0)
     if(p<priority){priority=p;job={i,l,it:make(i,l)}}
    }
    if(!job)return
   }
   const r=job.it.next()
   if(r.done){
    // One atomic swap. A lower-LOD block stays in place until its full
    // replacement is ready, including wires, shopfronts and road markings.
    const {i,l}=job,g=r.value
    if(chunks.has(i))dispose(chunks.get(i).g)
    scene.add(g);chunks.set(i,{l,g})
    job=null
    if(!instant)return
   }
  }while(instant||performance.now()<end)
 }
 return {refresh,chunks,get pending(){return job!=null}}
}
