import * as T from 'three'
import {phase,walk,walkTime} from './trafficLight.js'
import {route,junction} from './route.js'
import {Kit,paint,steel,batch} from './mesh.js'
const pi=Math.PI,black=0x24282a
function lights(i){
 const group=new T.Group(),k=new Kit()
 const lamps=[]
 let J=junction(i)
 const z=J.s-J.cross
 const base=i===24?4.02:2.51
 for(let side of [-1,1]){
   const x=side*8.996,Z=z-side*base,dir=-side
   k.post(x,1.8,Z,.067,3.6,0x565551,steel,10)
   k.post(x,.21,Z,.085,.42,0x494a49,steel)
   k.box(x,2.97,Z+dir*.13,.37,1.015,.235,black)
   k.box(x,2.97,Z+dir*.21,.43,1.06,.038,0x3b403e)
   for(let l=0;l<3;l++){
    let y=3.28-l*.31
    k.post(x,y,Z+dir*.257,.141,.048,0x111315,paint,16).rotation.x=pi/2
    k.box(x,y+.129,Z+dir*.365,.266,.026,.18,black)
    for(let a of [-1,1])k.box(x+a*.124,y+.047,Z+dir*.35,.02,.172,.185,black)
    lamps.push({x,y,z:Z+dir*.29,angle:side===-1?0:pi,l})
   }
   // Repeater on opposite curb, visible to pedestrians on our side.
   let xp=x-side*.114
   k.box(xp,2.02,Z,.209,.619,.318,0x1b2321)
   k.box(xp-side*.078,2.343,Z,.25,.033,.353,0x202529)
   for(let l=3;l<5;l++)lamps.push({x:xp-side*.12,y:2.17-(l-3)*.289,z:Z,angle:-side*pi/2,l})
   k.box(x-side*.083,1.035,Z,.183,.235,.11,0xf2b422)
   k.post(x-side*.186,1.054,Z,.043,.03,0x212222,paint,10).rotation.z=pi/2
 }
 group.add(batch(k,{s:J.s,lod:0}))
 return {group,lamps}
}
function pedestrian(walking){
 const c=document.createElement('canvas');c.width=c.height=96
 const a=c.getContext('2d')
 a.fillStyle='#070708';a.fillRect(0,0,96,96);a.fillStyle=a.strokeStyle='#ffffff'
 a.beginPath();a.arc(49,16,9,0,Math.PI*2);a.fill();a.lineWidth=9;a.lineCap='round'
 for(let [x,y,X,Y] of [[48,30,48,55],[48,53,walking?30:42,83],[48,55,walking?68:54,83],[43,32,walking?27:34,53],[53,32,walking?72:62,53]]){
  a.beginPath();a.moveTo(x,y);a.lineTo(X,Y);a.stroke()
 }
 const t=new T.CanvasTexture(c)
 return new T.MeshBasicMaterial({map:t})
}
export function createSignals(scene){
 const active=new Map()
 const disc=new T.CircleGeometry(.106,18),panel=new T.PlaneGeometry(.238,.245)
 const colors=[new T.MeshBasicMaterial(),new T.MeshBasicMaterial(),new T.MeshBasicMaterial(),pedestrian(false),pedestrian(true)]
 const orange=new T.Color(4.4,1.56,.04),green=new T.Color(.014,2.8,.99),red=new T.Color(4.8,.025,.014),black=new T.Color(.006,.009,.009)
 const dummy=new T.Object3D()
 const pools=colors.map((m,i)=>{
  const o=new T.InstancedMesh(i<3?disc:panel,m,24)
  o.frustumCulled=false;scene.add(o);return o
 })
 function update(s,time){
  const center=Math.floor(s/80)
  for(let [i,obj] of active)if(Math.abs(i-center)>3){
    obj.group.traverse(o=>o.geometry?.dispose());obj.group.removeFromParent();active.delete(i)
  }
  for(let m of pools)m.count=0
  for(let i=center-3;i<=center+3;i++){
   const J=junction(i)
   if(!J.main)continue
   if(!active.has(i)){
    const item=lights(i)
    active.set(i,item);scene.add(item.group)
   }
   const p=phase(i,time),go=walk(i,time)
   const state=[p==='red'?red:black,p==='amber'?orange:black,p==='green'?green:black,!go?red:black,go&&(walkTime(i,time)<13||time%1<.62)?green:black]
   for(let {x,y,z,angle,l} of active.get(i).lamps){
     route.place(dummy,J.s-z,x,y);dummy.rotation.y+=angle;dummy.updateMatrix()
     const m=pools[l],j=m.count++
     m.setMatrixAt(j,dummy.matrix);m.setColorAt(j,state[l])
   }
  }
  for(let m of pools){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 }
 return {update}
}
