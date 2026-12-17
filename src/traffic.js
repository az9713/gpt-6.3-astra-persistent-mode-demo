import * as THREE from 'three'
import { Vehicle, trafficMaterials, white, dark, sides } from './trafficMesh.js'
import { tram, bus, tramColors, busDisplay } from './trafficTransit.js'
import { sedan, van } from './trafficCars.js'
import { createFlow, dimensions as dims, tramBodyScale } from './trafficFlow.js'
import { movingDetails } from './trafficMotion.js'
import { profiles, finishColor } from './trafficProfiles.js'
import { modern } from './trafficModern.js'

function distant (materials,kind,variant,east) {
  const m=new Vehicle(materials,2)
  const [length,width]=dims[kind], deck=kind==='tram'||kind==='bus'
  const isTram=kind==='tram'
  const color=profiles[kind]?finishColor(kind,variant):kind==='car'?[0x1d262c,0xf3f1ea,0x869099,0x374563,0x524e4f,0xc2c5c7][variant]:
    kind==='taxi'?0xbc1721:kind==='van'?0xd6d9d8:isTram?tramColors[variant]:0xffcf25
  const x=width/2,z=length/2
  if(deck) {
    const sill=isTram?1.42:1.1, top=isTram?4.45:4.33
    const upper=isTram?3.28:3.04, lower=isTram?2.22:2.295
    m.box(0,(sill+.28)/2,0,width,sill-.28,length,color)
    m.box(0,(upper+lower)/2,0,width,upper-lower,length,color)
    m.box(0,top-.116,0,width,.232,length, isTram?color:0xd3d7dd)
    m.box(0,(sill+top-.232)/2,0,width-.049,top-.232-sill,length-.062,0x28343c)
    for(const d of sides) {
      for(let i=0;i<=9;i++) {
        m.side(d,d*(x-.01),2.737,-z+.047+(length-.094)*i/9,.059,2.816,isTram?color:dark)
      }
      if(isTram||variant>0)m.side(d,d*(x+.006),2.723,0,length-.442,.713,white,'campaign'+variant)
      m.end(d,0,2.647,d*(z+.01),1.11,.391,white,isTram?'tram'+(east?'east':'west'):busDisplay(variant,east))
      if(!isTram) {
        m.side(d,d*(x+.009),.421,0,length,.294,0x1568af)
        m.side(d,d*(x+.009),.665,0,length,.195,0xe12c32)
        for (const j of [-3.393,2.678,4.097]) m.disc('x',d*(x+.033),.508,j,.508,dark,'white',9)
        m.end(d,0,.351,d*(z+.006),width,.23,0x1568af)
      } else {
        m.disc('z',0,.724,d*(z+.028),.162,white,'beam')
        m.end(d,0,1.106,d*(z+.008),1.662,.523,white,'tramface'+variant)
      }
    }
    if(isTram) m.rod([0,4.448,-.34],[0,5.696,3.38],.032,dark,4)
  } else {
    const isVan=kind==='van'
    m.box(0,.531,0,width,.662,length,color)
    if(profiles[kind]) {
      const p=profiles[kind],c=kind==='hybrid'?0xd3d7dc:color
      const z1=(p.nose+p.boot)/2, z2=(p.front+p.back)/2
      m.shell([[.809,p.width-.034,(p.boot-p.nose)/2,.134,z1],[p.height-.078,p.width-.129,(p.back-p.front)/2,.179,z2]],0x26333c,1)
      m.box(0,p.height-.055,z2,2*(p.width-.127),.11,p.back-p.front,c)
      if(kind==='hybrid')m.box(0,p.height+.085,.064,.495,.15,.178,white)
    } else if(isVan) {
      m.box(0,1.437,.714,width-.077,1.261,3.487,color)
      m.box(0,1.494,-1.51,width-.08,1.11,1.398,0x313b42)
    } else {
      m.shell([[.853,.798,1.287,.12,.217],[1.43,.668,.839,.175,.323]],0x2c363d,1)
      m.box(0,1.46,.323,1.338,.102,1.621,kind==='taxi'?0xd3d7dc:color)
      if(kind==='taxi') m.box(0,1.58,.062,.496,.176,.178,white)
    }
    for(const d of sides) {
      m.end(d,0,.412,d*(z+.007),width-.039,.209,dark)
      for(const j of sides) {
        m.disc('x',d*(x+.013),.318,1.398*j,.318,dark,'white',8)
        m.end(d,j*.533,.654,d*(z+.016),.401,.162,white,d===1?'stop':'beam')
      }
    }
  }
  const model=m.build(kind+' (distant)',width,length)
  if(isTram)model.scale.x=tramBodyScale
  return model
}

function makeModel (materials,lod,v) {
  const {kind,dir,variant}=v
  if(lod===2) return distant(materials,kind,variant,dir<0)
  if(kind==='tram') return tram(materials,lod,variant,dir<0)
  if(kind==='bus') return bus(materials,lod,variant,dir<0)
  if(kind==='van') return van(materials,lod,variant)
  if(profiles[kind]) return modern(materials,lod,kind,variant)
  return sedan(materials,lod,kind==='taxi',variant)
}

export function createTraffic (scene,route) {
  const materials=trafficMaterials()
  const flow=createFlow(route)
  const vehicles=[], templates=new Map(), pool=new Map()
  const group=new THREE.Group()
  group.name='Island traffic'
  scene.add(group)
  const moving=movingDetails(group,materials)
  function release (v) {
    if(!v.object) return
    group.remove(v.object)
    pool.get(v.key).push(v.object)
    v.object=null
    v.lod=-1
  }
  function acquire (v,lod) {
    release(v)
    const key=[v.kind,v.variant,lod,v.kind==='tram'||v.kind==='bus'?v.dir:0].join('/')
    if(!templates.has(key)) {
      templates.set(key,makeModel(materials,lod,v))
      pool.set(key,[])
    }
    v.key=key
    v.object=pool.get(key).pop()??templates.get(key).clone()
    v.lod=lod
    group.add(v.object)
  }
  function update (s,time,dt,x) {
    vehicles.length=0
    const walker=Math.abs(x)<8.83&&dt>0?{s,x,i:Math.floor(s/80)}:null
    flow.at(time,walker)
    for (const v of flow.fleet) {
      const isTram=v.kind==='tram'
      const dist=Math.abs(v.s-s)
      if (dist>218) {
        release(v)
        continue
      }
      const transit=isTram||v.kind==='bus'
      const lod=dist<(transit?43:30)?0:dist<(transit?96:71)?1:2
      if(v.lod!==lod) acquire(v,lod)
      v.x=-v.dir*(isTram?route.track(v.s):v.lane)
      route.place(v.object,v.s,v.x,-.15)
      if(isTram) {
        const dx=-v.dir*(route.track(v.s+1.3)-route.track(v.s-1.3))
        v.object.rotation.y-=Math.atan2(dx,2.6)
        if(lod===0) {
          const left=v.dwell-time
          const t=Math.min(1,Math.max(0,(Math.min(left,5-left)-.16)/.72))
          const swing=1.439*t*t*(3-2*t)
          for(const child of v.object.children) {
            if(child.userData.swing)child.rotation.y=child.userData.swing*swing
          }
        }
      }
      if(v.dir<0) v.object.rotation.y+=Math.PI
      vehicles.push(v)
    }
    moving.update(vehicles)
  }
  function dispose () {
    scene.remove(group)
    moving.dispose()
    for(const template of templates.values()) template.traverse(o=>o.geometry?.dispose())
    for(const mat of [materials.paint,materials.pane,materials.contact]) {
      mat.map?.dispose()
      mat.emissiveMap?.dispose()
      mat.dispose()
    }
    templates.clear()
    pool.clear()
    vehicles.length=flow.fleet.length=0
  }
  return {update,vehicles,dispose}
}
