import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// All dimensions relative to the midpoint of the eye sockets. Attach these
// to the same interpolated head joint used by the body vertex shader.
function design(sun,mask=false){
 const pieces=[]
 function add(g,tint){
  const c=new T.Color(tint),n=g.attributes.position.count
  const colors=new T.BufferAttribute(new Float32Array(n*3),3)
  for(let i=0;i<n;i++)colors.setXYZ(i,c.r,c.g,c.b)
  g.setAttribute('color',colors)
  g.deleteAttribute('uv')
  pieces.push(g)
 }
 function edge(points,r,tint,close=false){
   const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),close,'centripetal')
   add(new T.TubeGeometry(curve,close?24:10,r,5,close),tint)
 }
 const resin=sun?0x291f1b:0x363330,hinge=0xb8a282
 if(!mask){
  for(let s of [-1,1]){
   const verts=[],tri=[]
   for(let i=0;i<24;i++){
    let t=i*Math.PI/12,m=Math.cos(t),p=Math.sin(t)
    const q=x=>Math.sign(x)*Math.abs(x)**.71
    let y=q(p)*(sun?.0221:.0182),x=(.034+q(m)*(.0258+.17*y))*s
    const z=.0295-.005*m+.08*y
    verts.push([x,y-(sun?.003:0),z])
    if(s<0)tri.push(24,(i+1)%24,i)
    else tri.push(24,i,(i+1)%24)
   }
   if(sun){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute([...verts.flat(),s*.034,-.003,.032],3));g.setIndex(tri)
    g.computeVertexNormals();add(g,0x252e35)
   }
   edge(verts,sun?.0029:.00165,resin,true)
   edge([[.058*s,.009,.025],[.068*s,.009,.021],[.074*s,.007,-.007],[.075*s,.003,-.068],[.073*s,-.017,-.091]],sun?.0027:.00184,resin)
   add(new T.SphereGeometry(.0023,5,4).translate(.064*s,.01,.025),hinge)
  }
  edge([[-.01,.004,.034],[0,.009,.036],[.01,.004,.034]],sun?.0031:.00155,resin)
 }else{
  // Pleated summer face covering folded over the nose and under the jaw.
  const g=new T.PlaneGeometry(.13,.082,14,16),p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const u=i%15/7-1,v=Math.floor(i/15)/16,r=Math.abs(u)
   const y=-.017-.082*v-.006*Math.sin(Math.PI*r)+.02*r*r*v
   const z=.041+.009*Math.sin(Math.PI*v)-.017*v**4-.055*r**1.82-.011*Math.sin(v*25)*Math.min(.24,.9*v,1-v)
   p.setXYZ(i,u*(.067-.006*v),y,z)
  }
  g.computeVertexNormals();add(g,0xc5e0e2)
  for(let s of [-1,1]){
   edge([[.065*s,-.019,-.019],[.077*s,-.006,-.053],[.076*s,-.011,-.083],[.071*s,-.035,-.073],[.062*s,-.079,-.036]],.0014,0xe9e5e0)
  }
 }
 return mergeGeometries(pieces)
}
export function eyewear(scene,models,poses){
 const variants=[design(false),design(true),design(false,true)].map((g,i)=>{
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:[.38,.15,.81][i],metalness:[.32,.29,0][i]})
  const o=new T.InstancedMesh(g,mat,88)
  o.frustumCulled=false;o.count=0;o.receiveShadow=true;o.castShadow=true
  scene.add(o)
  return o
 })
 const bone=new T.Matrix4(),local=new T.Matrix4(),world=new T.Matrix4()
 const heads=Float32Array.from({length:models.length*50*16},(_,i)=>T.DataUtils.fromHalfFloat(poses[Math.floor(i/16)*272+64+i%16]))
 return {
  clear(){for(const m of variants)m.count=0},
  add(model,frame,style,dummy){
   const mesh=variants[style]
   if(!mesh||mesh.count>=88)return
   const [half,y,z]=models[model].eyes
   const f=Math.floor(frame),j=(model*50+f)*16,mix=frame-f
   for(let n=0;n<16;n++)bone.elements[n]=heads[j+n]*(1-mix)+heads[j+n+16]*mix
   let sc=half/.031
   local.makeScale(sc,sc,sc);local.setPosition(0,y,z+(model===8||model===9?.007:0))
   world.multiplyMatrices(dummy.matrix,bone).multiply(local)
   mesh.setMatrixAt(mesh.count++,world)
  },
  finish(){for(const m of variants){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true}}
 }
}

