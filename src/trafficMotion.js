import * as THREE from 'three'
import { sides } from './trafficMesh.js'
import { profiles } from './trafficProfiles.js'

// Wheel faces and stop lamps move independently of the batched coachwork.
// One instance buffer per part type serves the entire active fleet.
export function movingDetails (parent,materials) {
  const pools=[]
  const red=new THREE.MeshBasicMaterial({
    color:new THREE.Color(4.7,1.93,1.24),map:materials.paint.map,toneMapped:false
  })
  function batch (name,geometry,material,max,patch) {
    const [left,top,right,bottom]=materials.atlas[patch]
    const uv=geometry.attributes.uv
    for(let i=0;i<uv.count;i++) {
      uv.setXY(i,left+(right-left)*uv.getX(i),bottom+(top-bottom)*uv.getY(i))
    }
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(uv.count*3).fill(1),3))
    const o=new THREE.InstancedMesh(geometry,material,max)
    o.name=name
    o.frustumCulled=false
    o.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    o.count=0
    o.receiveShadow=material===materials.paint
    parent.add(o)
    pools.push(o)
    return o
  }
  const caps=batch('Car hubcaps',new THREE.CircleGeometry(1,22),materials.paint,192,'wheel')
  const alloy=batch('Alloy wheels',new THREE.CircleGeometry(1,22),materials.paint,192,'alloy')
  const hubs=batch('Bus hubcaps',new THREE.CircleGeometry(1,22),materials.paint,96,'busWheel')
  const brakes=batch('Brake lamps',new THREE.PlaneGeometry(1,1),red,176,'stop')
  const round=batch('Circular stop lamps',new THREE.CircleGeometry(1,12),red,120,'stop')
  const local=new THREE.Object3D(),matrix=new THREE.Matrix4()

  function place (o,v,x,y,z,w,h,angle=0,dir=0) {
    if(o.count>=o.instanceMatrix.count) return
    local.position.set(x,y,z)
    local.scale.set(w,h,1)
    local.rotation.set(angle,dir*Math.PI/2,0)
    local.updateMatrix()
    matrix.multiplyMatrices(v.object.matrix,local.matrix)
    o.setMatrixAt(o.count++,matrix)
  }
  const carAxles=[-1.4,1.385],vanAxles=[-1.46,1.5],busAxles=[-3.393,2.678,4.097]
  function update (vehicles) {
    for(const o of pools)o.count=0
    for(const v of vehicles) {
      if (v.lod===2)continue
      const bus=v.kind==='bus',tram=v.kind==='tram',van=v.kind==='van'
      const p=profiles[v.kind]
      v.object.updateMatrix()
      if(v.lod===0&&!tram) {
        const r=p?p.radius : bus ? .508 : van ? .345 : .308
        const x=p?p.width-.016 : bus?1.305 : van ? .877 : .832
        const axles=p?p.axles:bus?busAxles:van?vanAxles:carAxles
        const angle=-v.s*v.dir/r
        for(const d of sides)for(const z of axles)
          place(p?alloy:bus?hubs:caps,v,d*x,r,z,r*.645,r*.645,angle,d)
      }
      if(!v.braking) continue
      for(const d of sides) {
        if(tram) {
          place(round,v,d*.778,.53,4.497,.044,.044)
          place(round,v,d*.66,.53,4.497,.044,.044)
        } else if(bus) {
          place(round,v,d*1.014,.923,6.033,.058,.058)
          place(round,v,d*1.018,2.841,6.033,.058,.058)
        } else if (p) {
          place(brakes,v,d*p.lampX,p.lampY,p.extent+.044,p.lampW,p.lampH)
        } else {
          place(brakes,v,d*.473,.675,van?2.452:2.336,.187,.12)
        }
      }
      if(v.kind==='taxi')place(brakes,v,0,.998,1.35,.169,.028)
      if(van)place(brakes,v,0,1.912,2.387,.341,.04)
    }
    for(const o of pools){
      o.visible=o.count>0
      if(o.visible) {
        o.instanceMatrix.clearUpdateRanges()
        o.instanceMatrix.addUpdateRange(0,o.count*16)
        o.instanceMatrix.needsUpdate=true
      }
    }
  }
  function dispose () {
    for(const o of pools){o.geometry.dispose();o.dispose();parent.remove(o)}
    red.dispose()
  }
  return {update,dispose}
}
