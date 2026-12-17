import assert from 'node:assert/strict'
import {route,junction} from '../src/route.js'
import {bounds,glance,move} from '../src/navigation.js'
const crossings=Array.from({length:65},(_,i)=>junction(i)).filter(j=>j.main)
let count=0
for(let side of [-1,1])for(let dt of [1/60,1/24,1/12.5])for(let v of [1.55,3.9]){
 for(let J of crossings){
  let state={s:J.cross,x:side*10.52}
  for(let t=0;t<30/v;t+=dt)state=move(state,0,-side*v,dt,[])
  assert.ok(state.x*side<=-9.51,'Could not traverse '+J.cross)
  count++
 }
 for(let drift of [-.48,0,.48]){
  let state={s:0,x:side*10.52}
  for(let i=0;state.s<route.length&&i<300000;i++){
   state=move(state,v,drift*v,dt,[])
   const [lo,hi]=bounds(state.s,side)
   assert.ok(state.x*side>=lo-1e-6&&state.x*side<=hi+1e-6,'Verge conflict at '+state.s)
  }
  assert.equal(state.s,route.length)
 }
}
for(let x of [-10.52,10.52]){
 let prev=glance(0,x)
 for(let i=1;i<=route.length*4;i++){
  let g=glance(i/4,x)
  assert.ok(Math.abs(prev.yaw-g.yaw)<.10&&Math.abs(prev.pitch-g.pitch)<.10,'Discontinuous camera path at '+i/4)
  prev=g
 }
}
console.log({length:route.length,crossings:crossings.length,traversals:count,pavementRuns:36,guideSamples:route.length*8})

