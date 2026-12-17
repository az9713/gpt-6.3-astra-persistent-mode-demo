import {random,bridges} from './route.js'
const rotation=[6,0,7,4,2,8,3,1,5]

// Keep display cases and their rigging out of pedestrian bridge landings,
// the circular footbridge at Yee Wo Street and the Canal Road flyover.
const spans=[...bridges.map(s=>[s,2.29]),[1720,16.55],[2280,9.37]]
export const freeForSign=(s,half=.14)=>spans.every(([at,r])=>Math.abs(s-at)>r+half)
// Temporary bamboo scaffolds are attached to a single side of a building.
// Their elevations begin above the shopfront, in the projecting sign zone.
const scaffold=new Map([
  [2,[1,9,25]],[9,[-1,-19.9,-2.55]],[14,[1,13.6,32]],[31,[1,15.46,33.44]],
  [41,[1,-9,.35]],[46,[1,1.05,14.71]],[63,[-1,-18.8,-1.31]]
])
export function freeForBlade(s,side){
  if(!freeForSign(s))return false
  const i=Math.round(s/80),area=scaffold.get(i)
  if(!area||side!==area[0])return true
  const z=80*i-s
  return z<area[1]-.24||z>area[2]+.24
}

// Reservations shared by shop interiors, projecting signs, screens and
// street-facing fasciae. The two sides use the same storefront coordinates.
export function flagship(ctx,b){
  if(ctx.i===24&&b.side===1)return 'sogo'
  if(ctx.i===23&&b.side===1&&b.z< -19)return 'sogo-east'
  if(ctx.i===24&&b.side===-1&&b.z<0)return 'hysan'
  if(ctx.i===61&&b.side===-1)return 'landmark'
  return ''
}

// [width share, room tile, fascia tile], in shop-local left-to-right order.
export function intervals(b,site){
  const east=11.67/b.width
  const spec={
    'sogo-east':[[east,8,0],[(1-east)*.46,6,6],[(1-east)*.54,7,8]],
    'sogo':b.z<0?[[.28,6,5],[.4,8,0],[.32,7,9]]:
      [[.25,7,10],[.24,6,11],[.25,8,0],[.26,6,7]],
    'hysan':[[.231,8,1],[.213,6,13],[.556,11,3]],
    'landmark':[[.136,6,7],[.132,7,12],[.139,6,6],[.186,8,2],[.135,7,14],[.139,6,15],[.133,7,5]]
  }[site]
  let x=-b.width*.5
  return spec.map(([ratio,kind,panel],j)=>{
    const w=ratio*b.width, item={x:x+w*.5,w,kind,panel,seed:b.seed+257*j}
    x+=w
    return item
  })
}

export function billboardSite(ctx,b){
  if(flagship(ctx,b)||b.width<13||b.height<17||
    (ctx.i===38&&b.side===-1&&b.z>0))return null
  const modern=!['residential','tenement'].includes(b.style)
  const prime=ctx.i>=20&&ctx.i<=28
  const r=random(b.seed^0x875c441)
  const rate=prime?.72:ctx.i>47?.25:modern?.36:.16
  if(r()>=rate&&!(ctx.i===0&&b.side===1&&b.z< -10))return null
  const type=r()
  const direction=r()<.5?-1:1
  // Four possible bays per sector. Adjacent stores and the two sides of a
  // junction should advertise different products even in a busy retail area.
  const order=ctx.blocks.filter(item=>item.side===b.side&&item.z>b.z).length
  const campaign=rotation[((4*ctx.i+order+(b.side===1?4:0))%9+9)%9]
  const wide=type<.52
  const tall=!wide&&type<.815
  let width=wide?Math.min(b.width-.8,8.6+r()*10.3):
    tall?Math.min(b.width-.8,4.1+r()*4):Math.min(b.width-.8,8.4+r()*3.8)
  let x=direction*(r()-.5)*(b.width-width-.6)
  const centre=ctx.s-b.z
  if(!freeForSign(centre-b.side*x,width*.5+.13)){
    // Fit a displaced panel into the larger remaining part of the wall.
    let lo=-b.width*.5+.31,hi=-lo
    for(const [s,r] of spans){
      const a=(centre-s)*b.side,margin=r+.16
      if(a+margin<=lo||a-margin>=hi)continue
      if(a<(lo+hi)*.5)lo=a+margin
      else hi=a-margin
    }
    if(hi-lo<width*.86)return null
    width=Math.min(width,hi-lo)
    x=Math.min(hi-.5*width,Math.max(lo+.5*width,x))
  }
  const h=wide?width/(2.19+r()*.94):tall?width*(1.34+r()*.28):width*.716
  const y=5.06+r()*1.79
  const d=modern?1.18:2.62
  return {x,w:width,h:Math.min(h,b.height-y-.9),y,d,wide,tall,campaign,digital:prime&&r()<.6}
}
