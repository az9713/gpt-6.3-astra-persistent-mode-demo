import {asset} from './resources.js'
import * as T from 'three'
import {route,junction,random,clamp,smooth} from './route.js'
import {groundY} from './ground.js'
import {untilWalk} from './trafficLight.js'
import {parcels} from './parcels.js'
import {parasols} from './parasol.js'
import {eyewear} from './eyewear.js'
import {bounds} from './navigation.js'

// Linear filtering along the rows of the pose texture interpolates frames.
// Each instance has its own clip, cadence, clothing tint, build and position.
function skin(mat,bones,depth=false){
 mat.onBeforeCompile=shader=>{
  shader.uniforms.poses={value:bones}
  shader.vertexShader=`
   uniform highp sampler2D poses;
   attribute vec4 walkData;
   attribute vec4 clothing;
   attribute float cell;
   varying vec2 tile;
   varying vec4 knit;
   mat4 joint(float j){
    float index=clothing.w<0.&&j>=5.&&j<=7.?j+12.:j;
    vec2 a=vec2((index*4.+.5)/80.,abs(clothing.w));
    vec2 u=vec2(1./80.,0.);
    return mat4(texture2D(poses,a),texture2D(poses,a+u),texture2D(poses,a+2.*u),texture2D(poses,a+3.*u));
   }
  `+shader.vertexShader.replace('void main() {',`void main() {
    mat4 pose=joint(walkData.x)*(1.-walkData.z)+joint(walkData.y)*walkData.z;
    tile=vec2(mod(cell,8.),floor(cell/8.));
    knit=vec4(position.xy,walkData.w,fract(clothing.x*53.7+clothing.z*9.21));
  `).replace('#include <beginnormal_vertex>','vec3 objectNormal=mat3(pose)*normal;')
    .replace('#include <begin_vertex>','vec3 transformed=(pose*vec4(position,1.)).xyz;')
    .replace('#include <color_vertex>',`#include <color_vertex>
     vColor.rgb*=mix(vec3(1.),clothing.rgb,min(1.,walkData.w));`)
  if(!depth)shader.fragmentShader='varying vec2 tile; varying vec4 knit;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 tUV=(tile+(clamp(vMapUv,0.,1.)*.9921875+.00390625))/vec2(8.,5.);
    vec4 texel=texture2D(map,tUV);
    if(texel.a<.17)discard;
    if(knit.z>1.5){
      float crease=sin(26.*knit.x)*.006+.023*knit.x*knit.x;
      float seam=abs(fract((knit.y+crease)*18.5)-.5);
      float stripe=(1.-smoothstep(.129,.157,seam))*(1.-smoothstep(.02,.051,fwidth(knit.y)));
      float fiber=sin(1053.*knit.x)*.024+sin(863.*knit.y)*.028;
      diffuseColor.rgb*=.64+fiber;
      if(knit.w<.32) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.49,.46,.44),stripe*.59);
    }else if(tile.y>=0.)diffuseColor.rgb*=texel.rgb;`)
 }
 mat.customProgramCacheKey=()=>depth?'hk-walk-shadow':'hk-walk'
 return mat
}
function footShadow(){
 const data=new Uint8Array(64*64*4)
 for(let x=0;x<64;x++)for(let y=0;y<64;y++){
   let i=4*(x+y*64),d=((x-31.5)**2+(y-31.5)**2)/1024
   data[i]=9;data[i+1]=8;data[i+2]=6;data[i+3]=Math.round(185*Math.exp(-5.8*d))
 }
 let tex=new T.DataTexture(data,64,64);tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 return new T.InstancedMesh(new T.PlaneGeometry(.56,.81).rotateX(-Math.PI*.5),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:tex}),512)
}
export async function createCrowd(scene,quality){
 const path=import.meta.env.BASE_URL+'people/'
 const [models,bytes,map,arms]=await Promise.all([
  fetch(asset(path+'cast.json')).then(r=>r.json()),
  fetch(asset(path+'poses.pack')).then(r=>new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),
  new T.TextureLoader().loadAsync(path+'cast.webp'),
  fetch(asset(path+'arms.bin')).then(r=>r.arrayBuffer()).then(b=>new Uint16Array(b))
 ])
 let cursor=0
 const rows=models.length*50
 const array=models.map(model=>model.levels.map(([v,i])=>{
   let g=new T.BufferGeometry(),b=new T.InterleavedBuffer(new Float32Array(bytes,cursor,v*16),16)
   cursor+=v*64
   for(let [name,size,offset] of [['position',3,0],['normal',3,3],['color',3,6],['uv',2,9],['cell',1,11],['walkData',4,12]]){
     g.setAttribute(name,new T.InterleavedBufferAttribute(b,size,offset))
   }
   g.setIndex(new T.BufferAttribute(new Uint32Array(bytes,cursor,i),1));cursor+=i*4
   g.setAttribute('clothing',new T.InstancedBufferAttribute(new Float32Array(64*4),4))
   return g
 }))
 const basePose=new Uint16Array(bytes,cursor),extended=new Uint16Array(rows*320)
 for(let i=0;i<rows;i++){
  extended.set(basePose.subarray(272*i,272*i+272),i*320)
  extended.set(arms.subarray(i*52,i*52+48),i*320+272)
 }
 let bones=new T.DataTexture(extended,80,rows,T.RGBAFormat,T.HalfFloatType)
 bones.magFilter=bones.minFilter=T.LinearFilter;bones.needsUpdate=true
 map.flipY=false;map.colorSpace=T.SRGBColorSpace
 const mat=skin(new T.MeshStandardMaterial({vertexColors:true,map,roughness:.88,side:T.DoubleSide}),bones)
 const shadow=skin(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),bones,true)
 const meshes=array.map(group=>group.map((g,lod)=>{
   let inst=new T.InstancedMesh(g,mat,64)
   inst.count=0;inst.castShadow=lod<2;inst.receiveShadow=true;inst.frustumCulled=false
   inst.customDepthMaterial=shadow;scene.add(inst)
   return inst
 }))
 const foot=footShadow(),bags=parcels(scene);foot.frustumCulled=false;scene.add(foot)
 const anchor=new T.Vector3(),canopies=parasols(scene,arms),details=eyewear(scene,models,basePose)
 const dummy=new T.Object3D(),palette=[0x22354d,0x6eaaa6,0xc1684e,0xebe6df,0x344e5b,0xe0daab,0x9da5ad,0xc8ddf7,0x323030,0xb18d6b,0xfad2d7,0xffffff,0xadabc6,0x426b6c,0x243046,0x878885,0x546b95]
 const variation=Array.from({length:193},(_,i)=>{
  let r=random(i*79471+246)
  let tint=new T.Color(palette[Math.floor(r()*palette.length)]).multiplyScalar(1.48)
  const model=Math.floor(r()*models.length)
  const actor={model,tint,scale:.928+.121*r(),width:.845+.24*r(),phase:r(),offset:r()-.5,bag:r()<.245,shade:r()<([1,3,5,7,9].includes(model)?.203:.058)}
  const p=r()
  actor.frames=p<.092?2:model===3?-1:p<.297?0:p<.412?1:-1
  return actor
 })
 let t,pos,viewer,count=0,active=0
 const local=Array.from({length:160},()=>({}))
 function person(id,s,x,yaw,speed,phase,floor){
  if(Math.abs(s-pos)>108)return
  if(floor!=null||Math.abs(s-pos)>31||active===local.length){
   draw(id,s,x,yaw,speed,phase,floor);return
  }
  const a=local[active++],actor=variation[(id%193+193)%193]
  const edge=Math.sign(x),distance=Math.abs(x)
  a.id=id;a.s=s;a.x=x;a.yaw=yaw;a.phase=phase;a.speed=speed
  a.shade=actor.shade
  a.road=distance<9.46
  const [lo,hi]=a.road?[distance-.18,distance+.18]:bounds(s,edge)
  a.low=a.road?x-.18:edge>0?lo+.09:-hi+.076
  a.high=a.road?x+.18:edge>0?hi-.076:-lo-.09
  a.start=s
 }
 function separate(){
  // A small, camera-local positional solver makes neighbours give way at
  // the curb. Crossing walkers mostly move sideways within the painted area.
  for(let iter=0;iter<4;iter++)for(let i=0;i<active;i++){
   const a=local[i]
   for(let j=0;j<i;j++){
    const b=local[j],ds=a.s-b.s,dx=a.x-b.x
    if(Math.abs(ds)>1||Math.abs(dx)>1)continue
    const r=a.shade&&b.shade?.956:.597
    const d2=ds*ds+dx*dx
    if(d2>=r*r)continue
    const d=Math.sqrt(d2)||.0001
    const f=(r-d)*.51/d
    a.s+=ds*f;a.x+=dx*f;b.s-=ds*f;b.x-=dx*f
   }
   a.x=clamp(a.x,a.low,a.high)
   a.s=clamp(a.s,a.start-.53,a.start+.53)
   const ds=a.s-pos,dx=a.x-viewer
   if(Math.abs(ds)<.865&&Math.abs(dx)<.865){
    const r=a.shade?.835:.727
    const d=Math.sqrt(ds*ds+dx*dx)
    if(d<r){
     const f=(r-d)/(d||.001)
     if(!a.road)a.x=clamp(a.x+dx*f,a.low,a.high)
     const x=a.x-viewer
     if(x*x+ds*ds<r*r)a.s=pos+Math.sign(ds||1)*Math.sqrt(r*r-x*x)
    }
   }
  }
  for(let i=0;i<active;i++){
    const a=local[i]
    draw(a.id,a.s,clamp(a.x,a.low,a.high),a.yaw,a.speed,a.phase)
  }
 }
 function draw(id,s,x,yaw,speed,phase,floor){
  let d=Math.hypot(s-pos,x-viewer)
  if(d>108||count>=250||d<.34)return
  let actor=variation[(id%193+193)%193],{model,tint,scale,width}=actor
  const lod=d<(quality==='low'?6:13)?0:d<(quality==='low'?21:38)?1:2
  const inst=meshes[model][lod]
  if(inst.count>=64)return
  const sy=scale,sx=scale*width,y=floor??groundY(s,x)
  route.place(dummy,s,x,y+.003);dummy.rotation.y+=yaw;dummy.scale.set(sx,sy,scale)
  dummy.updateMatrix()
  let k=inst.count++
  inst.setMatrixAt(k,dummy.matrix)
  let frame=speed?((t*speed/(scale*models[model].stride)+actor.phase+phase)%1)*32:33+((t*.25+actor.phase)%1)*16
  const shaded=actor.shade&&floor==null
  inst.geometry.attributes.clothing.setXYZW(k,tint.r,tint.g,tint.b,(shaded?-1:1)*(model*50+frame+.5)/rows)
  if(shaded)canopies.add(model,frame,actor,dummy,d)
  if(actor.frames>=0&&d<(quality==='low'?9:19))details.add(model,frame,actor.frames,dummy)
  if(lod!==2){
   if(actor.bag&&!shaded)bags.add(models[model],frame,actor,dummy)
   anchor.copy(dummy.position)
   // Follow the planted sole and the airborne foot separately, using the
   // same cubic stride as the offline leg IK. The contact remains stationary
   // during stance and moves forward on the swing.
   for(let sign of [-1,1]){
    let u=(frame/32+(sign===1?0:.5))%1,f=(u-.52)/.48
    let z=speed?models[model].stride*(u<.52?.26-u:-.26-.48*f+f*f*(3-2*f)):0
    dummy.position.copy(anchor);dummy.translateZ((z+.015)*sy)
    dummy.translateX(sign*(speed?.073:.105)*sx)
    dummy.position.y+=.01
    dummy.scale.setScalar(sy*(speed&&u>.52?.86:1))
    dummy.updateMatrix();foot.setMatrixAt(foot.count++,dummy.matrix)
   }
  }
  count++
 }
 function update(state){
  for(let list of meshes)for(let obj of list)obj.count=0
  count=active=foot.count=0;bags.clear();canopies.clear();details.clear()
  t=state.time;pos=state.s;viewer=state.x
  for(let side of [-1,1])for(let dir of [-1,1]){
    // Opposing streams keep left. The outer strip holds bins, trees and poles.
    let speed=dir===1?1.29:1.18
    let off=t*dir*speed
    for(let i=Math.floor((pos-off-109)/7);i<=Math.ceil((pos-off+109)/7);i++){
      let id=i*11+dir*41+side*34+98000,p=variation[(id%193+193)%193],s=7*i+off+p.offset*4.8+side*2
      if(p.phase<.16)continue
      let avoid=1-smooth((Math.abs(s-pos)-1)/3)
      let x=side*10.59-dir*(.491+.125*Math.sin(id+t*.65)+.24*avoid)
      if(side===Math.sign(viewer)&&Math.abs(x-viewer)<.62&&avoid>0)x+=Math.sign(x-viewer||1)*(.62-Math.abs(x-viewer))*avoid
      person(id,s,x,dir>0?Math.PI:0,speed,0)
      if(p.phase>.91)person(id+101,s-1.28*dir,x+.18*side,dir>0?Math.PI:0,speed,.23)
    }
  }
  const center=Math.round(pos/80)
  for(let i=center-3;i<=center+2;i++){
    const J=junction(i)
    if(!J.main||Math.abs(J.cross-pos)>181)continue
    // Overlap consecutive waves, including the approaching and departing
    // walkers, so a change of light never spawns a crowd at the kerb.
    const elapsed=-untilWalk(i,t)
    for(let wave=-2;wave<=2;wave++)for(let side of [-1,1]){
     const n=i===24?8:i>=22&&i<=28?4:3
     const age=elapsed+wave*70,cycle=Math.round((t-age)/70)
     if(age>106||age< -108)continue
     for(let j=0;j<n;j++){
       let id=2113+i*38+j*5+side*11+cycle*43,p=variation[(id%193+193)%193]
       const rank=j%2,row=j>>1,span=i===24?.676:.714
       const wait=9.5+.672*rank,exit=10.16+.57*rank
       const u=age-.46*rank-.14*p.phase
       const dx=1.39*u,precede=Math.max(0,-u-4.6-p.phase*12)*1.25
       const depart=Math.max(0,dx-wait-exit)
       const dir=(j%2?1:-1)*side
       const turnIn=smooth(precede/1.94),turnOut=smooth(depart/1.72)
       const heading=dir>0?Math.PI:0
       let s=J.cross+side*((row+.59)*span+.15*p.offset)+dir*(depart-precede)
       let x=side*(wait+(10.77-wait)*turnIn-clamp(dx,0,wait+exit))
       let yaw=-side*Math.PI*.5
       let turn=turnIn+turnOut
       yaw+=Math.atan2(Math.sin(heading-yaw),Math.cos(heading-yaw))*turn
       let speed=precede>0?1.25:u>0?1.39:0
       if(!speed)yaw+=.63*p.offset
       if(Math.abs(x)>9.45&&Math.abs(pos-s)<2.2&&Math.abs(x-viewer)<.72){
        x+=Math.sign(x-viewer||side)*(.72-Math.abs(x-viewer))*smooth((2.2-Math.abs(pos-s))/1.56)
       }
       person(id,s,x,yaw,speed,.13)
     }
    }
  }
  separate()
  // Waiting passengers stand on the raised safety islands between the rails
  // and the inner traffic lane, inside the shelter's protective screen.
  const station=route.stop(pos)
  if(Math.abs(station[0]-pos)<96)for(let side of [-1,1])for(let a=0;a<5;a++){
    let id=side*59+station[0]+a*14,act=variation[(id%193+193)%193]
    if(act.phase<.19)continue
    person(id,station[0]+(a-2)*2.59+act.offset*.95,side*2.792,-side*1.48+act.offset*.78,0,0,0)
  }
  for(let list of meshes)for(let o of list){
    o.visible=o.count>0
    o.instanceMatrix.needsUpdate=true;o.geometry.attributes.clothing.needsUpdate=true
  }
  foot.instanceMatrix.needsUpdate=true;bags.finish();canopies.finish();details.finish()
 }
 return {update,meshes,models,foot,details,get nearby(){return local.slice(0,active)}}
}



