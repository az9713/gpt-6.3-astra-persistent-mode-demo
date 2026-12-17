import { createFlow } from '../src/trafficFlow.js'
import { walk, phase } from '../src/trafficLight.js'
import { route } from '../src/route.js'

const duration=Number(process.argv[2]||900)
const start=performance.now()
const sim=createFlow(route)
let overlaps=0,onWalk=0,redEntries=0,blocked=0,brakes=0
const examples=[]
const report=(kind,v,l,t,...details)=>{
  if(examples.length<12) examples.push([kind,v.kind,l?.i,v.dir,+v.s.toFixed(2),t,...details])
}
for (const lane of sim.lanes) {
  lane.stats={gap:Infinity,avg:0,acc:0,brake:0,samples:0,dwell:0,waiting:0,traffic:0}
  for(const v of lane.list) v.lastV=v.v
}
for (let frame=0;frame<duration*24;frame++) {
  const t=frame/24
  sim.at(t)
  for(const lane of sim.lanes) {
    const {list,lights,stats,span}=lane
    for(let k=0;k<list.length;k++) {
      const v=list[k], lead=list[(k+1)%list.length]
      const gap=(lead.p-v.p+span)%span-(lead.length+v.length)/2
      const accel=(v.v-v.lastV)*24
      const front=v.p+v.length/2, rear=v.p-v.length/2
      stats.gap=Math.min(gap,stats.gap)
      stats.avg+=v.v
      stats.samples++
      stats.acc=Math.max(stats.acc,accel)
      stats.brake=Math.min(stats.brake,accel)
      if(accel< -4.75) {brakes++;report('decel',v,lights[v.signal],t,accel)}
      if(gap<0){overlaps++;report('overlap',v,lights[v.signal],t,gap)}
      if(v.dwell>0)stats.dwell++
      if(v.v<.01)stats.waiting++
      for(const l of [lights[v.signal],lights[v.signal-1]]) {
        if(!l)continue
        if(v.lastFront<l.near&&front>=l.near) {
          stats.traffic++
          if(phase(l.i,t)==='red') {redEntries++;report('red',v,l,t)}
        }
        if(front<l.near||rear>l.far)continue
        const half=l.i===24?3.4:1.75
        if(front>l.centre-half&&rear<l.centre+half&&walk(l.i,t)){
          onWalk++
          report('walk',v,l,t)
        }
        if(v.v<.01&&v.dwell===0) {
          blocked++
          report('blocked',v,l,t)
        }
      }
      v.lastV=v.v
      v.lastFront=front
    }
  }
}
console.log({duration,elapsed:(performance.now()-start)*.001,overlaps,onWalk,redEntries,blocked,brakes,examples})
console.table(sim.lanes.map(l=>{
  const {avg,samples,acc,brake,gap,dwell,waiting,traffic}=l.stats
  return {dir:l.dir,lane:l.list[0].lane,mean:avg/samples,acc,brake,gap,dwell:dwell/samples,waiting:waiting/samples,traffic}
}))
if(overlaps||onWalk||redEntries||blocked||brakes)process.exitCode=1
