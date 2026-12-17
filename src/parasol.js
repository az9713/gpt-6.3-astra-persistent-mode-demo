import * as T from 'three'

// Stitched fabric gores, scalloped tips and folding stretchers. One shared
// canopy mesh and one shared frame mesh for all of the sun umbrellas.
function makeCanopy(){
 const p=[],col=[],index=[]
 const radius=.496,rings=6,panels=8,divisions=5,step=Math.PI*2/panels
 for(let i=0;i<panels;i++){
  const start=p.length/3
  for(let j=0;j<=divisions;j++)for(let n=0;n<=rings;n++){
   const f=n/rings,v=j/divisions,t=(i+v)*step
   const rim=4*v*(1-v)
   const r=f*radius*(1-.072*rim)
   const d=.869-.191*(.11*f+.89*f*f)+.013*rim*f*f
   p.push(r*Math.cos(t),d,r*Math.sin(t))
   let c=(.82+.16*rim)*(1-.11*f)*(n===rings?.83:1)
   col.push(c,c,c)
   if(n&&j){
    let a=start+j*(rings+1)+n,b=a-rings-1
    index.push(b-1,a-1,a,b-1,a,b)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 g.setIndex(index);g.computeVertexNormals()
 return g
}
function makeRibs(){
 const g=new T.BufferGeometry(),p=[],index=[]
 const unit=new T.Vector3(0,1,0)
 function tube(x,y,z,u,v,w,r){
  const a=new T.Vector3(x,y,z),b=new T.Vector3(u,v,w)
  const stem=new T.CylinderGeometry(r,r,b.distanceTo(a),5,1,true)
  const q=new T.Quaternion().setFromUnitVectors(unit,b.clone().sub(a).normalize())
  stem.applyQuaternion(q);a.lerp(b,.5);stem.translate(a.x,a.y,a.z)
  const k=p.length/3
  for(const i of stem.index.array)index.push(k+i)
  p.push(...stem.attributes.position.array)
 }
 tube(0,-.12,0,0,.896,0,.0072);tube(0,-.12,0,0,.07,0,.014)
 tube(0,.863,0,0,.913,0,.014)
 for(let i=0;i<8;i++){
  const t=i*Math.PI*.25,x=.496*Math.cos(t),z=.496*Math.sin(t)
  tube(0,.467,0,x*.58,.796,z*.58,.003)
  for(let j=0;j<3;j++){
    const f=j/3,d=(j+1)/3,h=r=>.865-.191*(.11*r+.89*r*r)
    tube(f*x,h(f),f*z,d*x,h(d),d*z,.0038)
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setIndex(index);g.computeVertexNormals();return g
}
export function parasols(scene,source){
 const frame=new T.InstancedMesh(makeRibs(),new T.MeshStandardMaterial({color:0x42403b,metalness:.54}),64)
 const umbrella=new T.InstancedMesh(makeCanopy(),new T.MeshStandardMaterial({vertexColors:true,roughness:.78,side:T.DoubleSide}),64)
 const list=[umbrella,frame]
 for(let m of list){m.count=0;m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;scene.add(m)}
 const colors=[0xe4c0d0,0xbbbedd,0x323648,0x244e77,0xaca6ae,0xeddace,0xc1d9cd,0xefb1a1]
 const hand=new T.Object3D(),c=new T.Color()
 const anchors=Array.from({length:source.length/52},(_,i)=>new T.Vector3(...Array.from(source.subarray(i*52+48,i*52+51),T.DataUtils.fromHalfFloat)))
 return {
  clear(){umbrella.count=frame.count=0},
  add(model,pose,actor,dummy,distance){
   if(umbrella.count===64)return
   let i=model*50+Math.floor(pose)
   hand.position.copy(anchors[i]).lerp(anchors[i+1],pose%1).applyMatrix4(dummy.matrix)
   hand.rotation.set(-.235+.038*Math.cos(pose*.196),dummy.rotation.y,.174+actor.offset*.079,'YXZ')
   hand.scale.setScalar(actor.scale*(model===4||model===8?1.056:1))
   hand.updateMatrix()
   umbrella.setColorAt(umbrella.count,c.set(colors[Math.floor(actor.phase*colors.length)]))
   umbrella.setMatrixAt(umbrella.count++,hand.matrix)
   if(distance<27)frame.setMatrixAt(frame.count++,hand.matrix)
  },
  finish(){
    for(let m of list){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true}
    if(umbrella.instanceColor)umbrella.instanceColor.needsUpdate=true
  }
 }
}

