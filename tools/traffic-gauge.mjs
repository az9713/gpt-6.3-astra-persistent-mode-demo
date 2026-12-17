import { route, stops } from '../src/route.js'
import { laneCentres, tramBodyScale } from '../src/trafficFlow.js'
// Sweep the vehicle envelopes along the same curved spine that positions the
// platform geometry. Resolve world coordinates back into the local road frame.
const {inner:bus,outer:car}=laneCentres
const output={}
function report(name,gap,s,z) {
   if(!output[name]||gap<output[name].gap)output[name]={gap,s,z}
}
function edge (s,d,lane,x,z,tram=false) {
   const a=route.yaw(s), t=d*lane
   const u=tram?a-Math.atan2(d*(route.track(s+1.3)-route.track(s-1.3)),2.6):a
   const X=route.X(s)+Math.cos(a)*t+d*x*Math.cos(u)+Math.sin(u)*z
   const Z=route.Z(s)-Math.sin(a)*t-d*x*Math.sin(u)+Math.cos(u)*z
   let r=s-z
   for(let k=0;k<3;k++)r-=(X-route.X(r))*Math.sin(route.yaw(r))+(Z-route.Z(r))*Math.cos(route.yaw(r))
   return [d*((X-route.X(r))*Math.cos(route.yaw(r))-(Z-route.Z(r))*Math.sin(route.yaw(r))),r]
}
// Ignore the two virtual end stations, both outside the fleet's loop.
for(const [stop] of stops.slice(1,-1))for(const d of [-1,1]) {
  for(let j=-160;j<=160;j++) {
    const s=stop+j*.1
    for(const z of [-4.33,-3.56,-2.7,-1.65,0,1.65,2.7,3.56,4.33]){
      const [x,r]=edge(s,d,route.track(s),1.016*tramBodyScale,z,true)
      const dist=Math.abs(r-stop)
      if(dist<8.43) report('tram roof',2.272-x,s,z)
      if(dist<10)report('tram platform',2.388-x,s,z)
    }
    for(const [x,z,obstacle] of [[1.248,-5.81,3.392],[1.248,5.81,3.392],[1.46,d*5.99,3.247],[1.331,4.097,3.276],[1.331,-3.393,3.276]]) {
       const [p,r]=edge(s,d,bus,-x,z)
       if(Math.abs(r-stop)<10)report(obstacle===3.392?'bus panel':obstacle===3.276?'bus tyre':'bus mirror',p-obstacle,s,z)
    }
  }
}
for(let s=-200;s<=5500;s++) for(const d of [-1,1]) {
   let inner=0,outer=1e3
   for(const z of [-5.81,0,5.81])inner=Math.max(inner,edge(s,d,bus,1.248,z)[0])
   for(const z of [-2.41,0,2.41])outer=Math.min(outer,edge(s,d,car,-.923,z)[0])
   report('body gap',outer-inner,s,0)
   report('mirror gap',edge(s,d,car,-1.059,d*1.42)[0]-inner,s,0)
}
console.table(output)
if(Object.values(output).some(({gap})=>gap<=0)) throw Error('Vehicle clearance failed')
