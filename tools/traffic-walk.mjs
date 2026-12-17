import {createFlow} from '../src/trafficFlow.js'
import {route,junction} from '../src/route.js'
import {walk} from '../src/trafficLight.js'

// Replay crossings, including a player who stops on the road and an attempt
// to enter during the vehicle phase. Match the controller's swept clearance.
const flow=createFlow(route)
const lights=Array.from({length:65},(_,i)=>({i,...junction(i)})).filter(j=>j.main)
let t=0, attempts=0, blocked=0, overlap=0, drift=0, underWalk=0, queues=0
const first=[]
for(let round=0;round<Number(process.argv[2]||1);round++)for(const hz of [60,19,12.5]) for(const j of lights) {
  if(round){t+=Math.abs(Math.sin(attempts*1.71))*27;flow.at(t)}
  const dt=1/hz
  const side=attempts%2?1:-1
  const s=j.cross+(round?Math.sin(attempts*1.73):(attempts%3-1))*(j.i===24?3.13:1.48)
  const velocity=attempts%3?1.55:3.9
  const hold=attempts%4===1?33:0
  const waitGreen=attempts%3===1
  const start=t
  let x=9.52*side, release=0, warning=false
  while(t-start<180&&x*side> -9.5) {
    const next=x-side*velocity*dt
    let off=false
    if(waitGreen && Math.abs(x)>8.85 && x*side>0&&!walk(j.i,t))off=true
    if(hold&&Math.abs(x)<2&&!release)release=t+hold
    if(t<release)off=true
    for(const v of flow.fleet) {
      if(Math.abs(v.s-s)>24)continue
      const xLane=-v.dir*(v.kind==='tram'?route.track(v.s):v.lane)
      if(Math.abs(s-v.s-v.speed*.075)<v.length/2+.34+Math.abs(v.speed)*.075&&
        Math.abs(next-xLane)<v.width/2+.32)off=true
    }
    if(!off)x=next
    t+=dt
    flow.at(t,Math.abs(x)<8.83?{x,s,i:j.i}:null)
    for(const lane of flow.lanes) {
      const {list,span}=lane
      for(let i=0;i<list.length;i++) {
        const v=list[i]
        if(Math.abs(v.s-s)>44)continue
        const lead=list[(i+1)%list.length]
        if((lead.p-v.p+span)%span<(lead.length+v.length)*.5)queues++
        const xLane=-v.dir*(v.kind==='tram'?route.track(v.s):v.lane)
        if(Math.abs(s-v.s)<v.length/2+.16 && Math.abs(x-xLane)<v.width/2+.14) {
          overlap++
          if(first.length<6)first.push([j.i,hz,v.kind,s,x,v.s,xLane,t])
        }
        if(Math.abs(v.s-j.cross)<v.length/2+(j.i===24?3.4:1.72)&&walk(j.i,t)) {
          underWalk++
          if(!warning) console.log('walk',j.i,v.kind,hz,+t.toFixed(2),+x.toFixed(2),v.dir,+(v.s-j.cross).toFixed(2),v.v,v.committed)
          warning=true
        }
        if(v.v<0||!Number.isFinite(v.s))drift++
      }
    }
  }
  if(x*side> -9.5){blocked++;console.log('failed',j.i,hz,x,flow.fleet.filter(v=>Math.abs(v.s-s)<9).map(v=>[v.kind,v.s-s,v.dir,v.v]))}
  attempts++
}
console.log({attempts,blocked,overlap,queues,underWalk,drift,first,elapsed:t})
if(overlap||blocked||queues||underWalk||drift)process.exitCode=1
