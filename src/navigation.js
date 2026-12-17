import {route,junction,clamp,smooth,vergeTree} from './route.js'

// The walkable bands leave a verge for the barriers and a second band for
// shop displays. Allow extra space around the concrete pier feet of the
// circular footbridge. Canal Road and bamboo supports sit outside this band.
export function bounds(s,side){
 const max=11.65
 let min=9.51
 min+=.17*smooth((2.04-Math.abs(Math.abs(s-1720)-12.58))/1.245)
 // Leave room to pass the verge planters, including leaning trunks.
 const i=Math.round(s/80)
 if(vergeTree(i,side))min+=.51*smooth((1.81-Math.abs(s-i*80-1.368))/.86)
 return [min,max]
}
export const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a))

// Spring back to the direction of travel after an unassisted glance.
// Authored look targets are points beside the route, seen while passing.
const sights=[
 [19,1,8,18],[322,1,5,22],[850,-1,6.6,25],
 [1300,1,6.87,33],[1395,1,8,20],[1443,-1,10,28],
 [1720,0,8.8,32],[1886,1,9.7,27],[1940,-1,8,21],
 [2280,0,7,34],[2626,1,6,26],[3006,-1,13.3,30],
 [3127,-1,4.6,27],[3216,1,5.6,20],[3621,1,8.5,26],
 [4085,-1,14,35],[4201,1,9,25],[4559,-1,46,44],
 [4633,1,10,26],[4660,-1,19.5,24],[4975,1,6,28],[5148,-1,6.8,28]
]
export function glance(s,x){
 let yaw=Math.sign(x)*.239+.052*Math.sin(s*.026),pitch=.096+.022*Math.cos(s*.064)
 for(let [at,side,h,r] of sights){
  const ds=at-s
  if(ds>2.37*r||ds<-.45*r)continue
  const dx=side*(side===Math.sign(x)?14:17)-x
  const k=smooth((r*2.37-ds)/(r*1.86))*smooth((ds+.45*r)/(.92*r))
  yaw+=k*(clamp(-Math.atan2(dx,Math.max(3.8,ds)),-1.18,1.18)-yaw)
  pitch+=k*(clamp(Math.atan2(h-1.64,Math.hypot(dx,ds)),.06,.85)-pitch)
 }
 return {yaw,pitch}
}

export function move(state,velS,velX,dt,vehicles){
 let s=clamp(state.s+velS*dt,0,route.length),x=state.x+velX*dt
 const side=Math.sign(x||state.x)||1,mag=Math.abs(x)
 const [edge,limit]=bounds(s,side)
 const i=Math.floor(s/80),J=junction(i)
 const half=i===24?3.23:1.53
 const cross=J.main&&Math.abs(s-J.cross)<half
 if(mag<edge){
  if(Math.abs(state.x)>=9.49){
   // Crossing takes an intentional sideways stride. Small heading changes
   // slide along the pavement even while passing an open zebra crossing.
   if(!cross||Math.abs(velX)<.76*Math.abs(velS))x=side*edge
  }else if(!cross){
   // While in the road, constrain sideways movement to the marked crossing.
   if(J.main)s=clamp(s,J.cross-half+.001,J.cross+half-.001)
   else s=state.s
  }
 }else if(mag>limit)x=side*limit
 if(Math.abs(x)<9.35){
  for(let v of vehicles){
   if(Math.abs(s-v.s-v.speed*.075)<v.length/2+.34+Math.abs(v.speed)*.075&&Math.abs(x-v.x)<v.width/2+.32){
     x=state.x;s=state.s;break
   }
  }
 }
 return {s,x}
}

