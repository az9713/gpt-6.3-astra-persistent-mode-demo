import { junction, stops } from './route.js'
import { untilRed, untilWalk } from './trafficLight.js'
import { profiles } from './trafficProfiles.js'

export const dimensions = {
  tram:[9.16,2.05], bus:[12.07,2.52], van:[4.962,1.792], taxi:[4.695,1.695], car:[4.695,1.695]
}
for(const [kind,p] of Object.entries(profiles))dimensions[kind]=[p.extent*2+.122,p.width*2]
const wrap=(x,n)=>x-n*Math.floor(x/n)
const hash=i=>wrap(Math.sin(i*923.651+132.74)*21344.6435,1)
const step=1/24
export const laneCentres={tram:1.65,inner:4.85,outer:7.28}
// Allow for the rigid body projecting beyond the rails around platform curves.
export const tramBodyScale=.961

// Work in each lane's own increasing distance p. Local clocks are unnecessary
// because the vehicles, crossings and walkers read the same simulation time.
function crossings (dir,origin,span,route) {
  const lights=[]
  for (let i=-3;i<=Math.ceil(route.length/80)+2;i++) {
    const {main,cross,s,w}=junction(i)
    if(!main) continue
    const centre=dir*(cross-origin)
    if(centre<0||centre>span) continue
    const line=i===24?4.75:3.02
    let near=centre-line, far=centre+line
    // Keep the yellow box clear, whichever side the crosswalk is on.
    if(w>5 && Math.abs(s-route.stop(s)[0])>12) {
      const box=dir*(s-origin)
      near=Math.min(near,box-w-.67)
      far=Math.max(far,box+w+.67)
    }
    lights.push({i,near,far,centre,clear:centre+line})
  }
  return lights.sort((a,b)=>a.near-b.near)
}

function laneData (route,dir,lane,first,last) {
  const origin=dir===1?first:last, span=last-first
  const trams=lane===laneCentres.tram, inner=lane===laneCentres.inner
  const lights=crossings(dir,origin,span,route)
  const stations=trams?stops.map(v=>dir*(v[0]-origin)).filter(x=>x>=0&&x<span).sort((a,b)=>a-b):[]
  const count=Math.round(span/(trams?217:inner?45:34))
  const start=trams?(dir===-1?32:-101):inner?(dir===1?79:68):(dir===1?12:22)
  const list=[]
  for(let i=0;i<count;i++) {
    const seed=i*873+dir*143+(inner?73:1728)
    const q=hash(seed)
    let kind=trams?'tram':inner?(q<.24?'bus':q<.58?'van':q<.73?'taxi':'car'):(q<.41?'taxi':'car')
    if(!trams&&i===0) kind=inner?'bus':'taxi'
    if(i===count-1&&inner) kind='car'
    if(kind==='taxi'&&i!==0&&hash(seed+79)<.31)kind='hybrid'
    if(kind==='car') {
      const model=hash(seed+176)
      if(model<.49)kind='saloon'
      else if(model<.89)kind='mpv'
    }
    let variant=Math.floor(hash(seed+31)*(kind==='van'?2:kind==='bus'?5:kind==='taxi'||kind==='hybrid'?4:6))
    if(trams) variant=(i+(dir===-1?0:1))%5
    if(!trams&&!inner&&i===0) variant=dir===1?2:1
    const jitter=i===0?0:(hash(seed-925)-.5)*(trams?44:inner?14:11)
    const s0=first+wrap(start+i*span/count+jitter-first,span)
    const [length,width]=dimensions[kind], heavy=kind==='bus'
    const cruise=trams?6.17:(inner?6.93:8.81)+1.22*(hash(seed*11)-.5)
    const brake=trams?1.45:heavy?1.96:2.52
    const accel=trams ? .97 : heavy?1.29 : 1.95
    const rest=trams?3.61:heavy?2.58:1.82
    const tau=trams?2.11:heavy?1.21:1.02
    list.push({
      kind,variant,dir,lane,length,width,cruise,brake,accel,rest,tau,origin,span,
      initial:dir*(s0-origin),x:-dir*lane,s:s0,speed:0,object:null,lod:-1,
      p:0,v:0,nextP:0,nextV:0,dwell:0,station:0,signal:0,committed:false,braking:false
    })
  }
  list.sort((a,b)=>a.initial-b.initial)
  return {list,lights,stations,span,dir,origin}
}

function reset ({list,lights,stations}) {
  for (const v of list) {
    v.p=v.nextP=v.initial
    v.dwell=0
    v.braking=false
    v.committed=false
    v.station=0
    v.signal=0
    while(stations[v.station]<v.p) v.station++
    while(lights[v.signal]?.near<v.p+v.length/2) v.signal++
    const gap=(stations[v.station]??Infinity)-v.p
    v.v=v.nextV=Math.min(v.cruise,Math.sqrt(2*v.brake*gap))
    const line=lights[v.signal]?.near??Infinity
    v.committed=line-v.p-v.length/2 < v.v*v.v/(2*v.brake)+.56
  }
  for(let pass=0;pass<2;pass++) for(let i=0;i<list.length;i++) {
    const car=list[i], lead=list[(i+1)%list.length]
    const gap=wrap(lead.p-car.p,car.span)-(car.length+lead.length)/2-car.rest
    const lag=car.brake*car.tau
    car.v=Math.min(car.v,Math.sqrt(lag*lag+lead.v*lead.v+2*car.brake*gap)-lag)
  }
}

function transitTime (distance,speed,accel,cruise) {
  const run=(cruise*cruise-speed*speed)/(2*accel)
  return distance<run?(Math.sqrt(speed*speed+2*accel*distance)-speed)/accel:
    (cruise-speed)/accel+(distance-run)/cruise
}

function tick ({list,lights,stations,span,dir,origin},time,walker) {
  // Every follower reads the same previous state. Do not update leaders
  // in-place, which would bias results according to lane direction.
  for(let i=0;i<list.length;i++) {
    const car=list[i], lead=list[(i+1)%list.length]
    const {p,v,brake,accel,cruise,length,rest,tau}=car
    const front=p+length/2
    const leadRear=lead.p+(lead.p<p?span:0)-lead.length/2
    const gap=Math.max(0,leadRear-front-rest)
    // Safe following speed from equal braking distances plus time headway.
    const lag=brake*tau
    const follow=Math.sqrt(lag*lag+lead.v*lead.v+2*brake*gap)-lag
    let speed=Math.min(cruise,follow)
    let stopAt=Infinity
    if(stations[car.station]!==undefined){
      const d=stations[car.station]-p
      if(d<.0005 && v<.03) {
        if(car.dwell===0)car.dwell=time+5
        if(time>=car.dwell) {
          car.station++
          car.dwell=0
        } else stopAt=0
      } else stopAt=Math.max(0,d)
    }
    const light=lights[car.signal]
    // If a human player lingers in the carriageway, keep the approach clear
    // after the pedestrian phase ends. A vehicle that is already beyond its
    // stop line can continue out of the box unless directly in their path.
    if(walker) {
      const d=dir*(walker.s-origin)-front
      if(d>0 && d<46) {
        if(light?.i===walker.i&&front<light.near) {
          car.committed=false
          stopAt=Math.min(stopAt,Math.max(0,light.near-front-.45))
        } else if(Math.abs(walker.x+dir*(car.kind==='tram'?walker.track:car.lane))<car.width/2+.3) {
          stopAt=Math.min(stopAt,Math.max(0,d-.815))
        }
      }
    }
    if(light) {
      const distance=light.near-front-.45
      if(front>light.near+.02) {
        car.signal++
        car.committed=false
      } else if(!car.committed&&distance<stopAt&&distance<=v*v/(2*brake)+.27*v+1.17) {
        // Once braking is necessary, decide whether this vehicle can clear
        // the crossing. Include its rear overhang and the leader's queue.
        const entry=transitTime(Math.max(0,distance+.48),v,accel,cruise)
        const leave=transitTime(light.clear-front+length+.8,v,accel,cruise)
        const downstream=leadRear+lead.v*lead.v/(2*lead.brake)
        if(untilRed(light.i,time)>entry+.15 && untilWalk(light.i,time)>leave+.76 &&
          downstream>light.far+length+rest+.27) {
          car.committed=true
        } else {
          stopAt=Math.max(0,distance)
        }
      }
    }
    // Choose the largest speed that can still stop at the line when the
    // present tick's trapezoidal displacement is included.
    if(stopAt<Infinity) {
      const h=brake*step*.5
      const safe=Math.sqrt(Math.max(0,h*h+2*brake*stopAt-2*h*v))-h
      speed=Math.min(speed,Math.max(0,safe))
    }
    const nextV=Math.max(0,Math.min(v+accel*step,speed))
    const dx=Math.min(.5*(v+nextV)*step,stopAt,gap+.5*lead.v*step)
    car.nextP=p+dx
    car.nextV=dx<.00001?0:Math.min(nextV,2*dx/step)
    car.braking=car.nextV<.32 || car.nextV<v-.45*step
  }
  for(const v of list) {
    if(v.nextP>=span) {
      v.nextP-=span
      v.station=0
      v.signal=0
      v.dwell=0
      v.committed=false
    }
    v.p=v.nextP
    v.v=v.nextV
  }
}

export function createFlow (route) {
  const lanes=[]
  for(const dir of [1,-1]) for(const lane of Object.values(laneCentres))
    lanes.push(laneData(route,dir,lane,-250,route.length+286))
  const fleet=lanes.flatMap(l=>l.list)
  let frame=-1
  function at(time,walker) {
    const t=Math.max(0,time)
    const target=Math.floor(t/step)
    if(walker) walker.track=route.track(walker.s)
    if(frame<0||target<frame) {
      for(const lane of lanes) reset(lane)
      frame=0
    }
    while(frame<target) {
      for(const lane of lanes) tick(lane,frame*step,walker)
      frame++
    }
    const dt=t-frame*step
    for(const v of fleet) {
      v.s=v.origin+v.dir*(v.p+v.v*dt)
      v.speed=v.dir*v.v
    }
  }
  at(0)
  return {at,fleet,lanes}
}
