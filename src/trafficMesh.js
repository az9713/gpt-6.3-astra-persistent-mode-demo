import * as THREE from 'three'
import { trafficAtlas } from './trafficAtlas.js'

export const trim = 0x22272a
export const dark = 0x16181a
export const chrome = 0xbac4c5
export const white = 0xffffff
export const glass = 0x354c55
export const sides = [-1,1]
const tau = Math.PI*2
const rgb = new Map()

function contactTexture () {
  const N=128, pixels=new Uint8Array(N*N*4)
  for(let i=0;i<N*N;i++){
    const x=(i%N+.5)/N*2-1, z=(Math.floor(i/N)+.5)/N*2-1
    const d=(x**6+z**6)**(1/6)
    const alpha=Math.min(1,Math.max(0,(1-d)/.375))
    pixels.set([0,0,1,Math.round(239*alpha*alpha*(3-2*alpha))],i*4)
  }
  const map=new THREE.DataTexture(pixels,N,N)
  map.magFilter=THREE.LinearFilter
  map.minFilter=THREE.LinearFilter
  map.needsUpdate=true
  return map
}
export function trafficMaterials () {
  const {map,emissiveMap,atlas}=trafficAtlas()
  const paint = new THREE.MeshStandardMaterial({
    vertexColors:true,map,emissiveMap,emissive:0xffffff,emissiveIntensity:2.5,
    roughness:.27,metalness:.18,side:THREE.DoubleSide
  })
  const pane = new THREE.MeshStandardMaterial({
    vertexColors:true,roughness:.095,metalness:.31,envMapIntensity:1.83,
    transparent:true,opacity:.61,side:THREE.DoubleSide,depthWrite:false
  })
  // The same batched material contains tyre rubber, paint and brightwork.
  // Dark, low-albedo trim gets a broader highlight than the enamel panels.
  paint.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',[
      '#include <roughnessmap_fragment>',
      'float albedoMax=max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b);',
      'roughnessFactor=mix(.55,.216,smoothstep(.015,.17,albedoMax));'
    ].join('\n'))
  }
  pane.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',[
      'float grazing=pow(1.0-clamp(abs(dot(normal,normalize(vViewPosition))),0.0,1.0),2.5);',
      'diffuseColor.a=mix(opacity,.96,grazing);',
      'outgoingLight=totalDiffuse*.47 + totalSpecular/max(.28,diffuseColor.a);',
      '#include <opaque_fragment>'
    ].join('\n'))
  }
  pane.forceSinglePass=true
  const contact = new THREE.MeshBasicMaterial({
    map:contactTexture(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-1
  })
  paint.name='Vehicle paint and printed liveries'
  pane.name='Transit window glass'
  contact.name='Traffic contact shadows'
  return {atlas,paint,pane,contact}
}

// The builders emit indexed triangle batches directly. Every complete vehicle
// uses one opaque mesh, one glass mesh and one soft patch of ambient occlusion.
class Surface {
  constructor (atlas) {
    this.atlas=atlas
    this.pos=[]
    this.color=[]
    this.uv=[]
    this.index=[]
  }
  vertex (v,tint,u,vv) {
    if (!rgb.has(tint)) rgb.set(tint,new THREE.Color(tint))
    const color=rgb.get(tint)
    this.pos.push(v[0],v[1],v[2])
    this.color.push(color.r,color.g,color.b)
    this.uv.push(u,vv)
  }
  quad (a,b,c,d,tint,patch='white') {
    const [u,v,r,t]=this.atlas[patch], i=this.pos.length/3
    this.vertex(a,tint,u,v)
    this.vertex(b,tint,r,v)
    this.vertex(c,tint,r,t)
    this.vertex(d,tint,u,t)
    this.index.push(i,i+2,i+1,i,i+3,i+2)
  }
  // Indexed grid for curved sheet metal. Sharing vertices across sections
  // makes the highlights travel continuously over a fender or roof crown.
  grid(rows,tint,flip=false) {
    const count=rows[0].length
    const [u,v]=this.atlas.white
    for(let i=0;i<rows.length;i++) for(let j=0;j<count;j++) {
      const k=this.pos.length/3
      this.vertex(rows[i][j],tint,u,v)
      if(i&&j) {
        if(flip)this.index.push(k-count-1,k,k-count,k-count-1,k-1,k)
        else this.index.push(k-count-1,k-count,k,k-count-1,k,k-1)
      }
    }
  }
  side (dir,x,y,z,w,h,tint,patch) {
    const a=z+dir*w/2,b=z-dir*w/2,t=y+h/2,k=y-h/2
    this.quad([x,t,a],[x,t,b],[x,k,b],[x,k,a],tint,patch)
  }
  end (dir,x,y,z,w,h,tint,patch) {
    const a=x-dir*w/2,b=x+dir*w/2,t=y+h/2,k=y-h/2
    this.quad([a,t,z],[b,t,z],[b,k,z],[a,k,z],tint,patch)
  }
  box (x,y,z,w,h,l,c) {
    for (const d of sides) {
      this.end(d,x,y,z+d*l/2,w,h,c)
      this.side(d,x+d*w/2,y,z,l,h,c)
      const a=y+d*h/2
      this.quad([x-w/2,a,z-d*l/2],[x+w/2,a,z-d*l/2],[x+w/2,a,z+d*l/2],[x-w/2,a,z+d*l/2],c)
    }
  }
  // Connect rounded rectangular sections. Section order is bottom to top.
  shell (sections,c,steps=3,openLeft=false) {
    const rings=sections.map(([y,x,z,r,zc=0])=>{
      const points=[]
      for(let k=0;k<4;k++) {
        const sx=k===0||k===3 ? 1 : -1, sz=k<2?1:-1
        for(let j=0;j<=steps;j++){
          const a=(k+j/steps)*Math.PI/2
          points.push([sx*(x-r)+r*Math.cos(a),y,zc+sz*(z-r)+r*Math.sin(a)])
        }
      }
      return points
    })
    for (let k=0;k<rings.length-1;k++) {
      const a=rings[k], b=rings[k+1]
      // Per-band vertices retain an intentional crease between paint bands,
      // but share normals around the curved ends and through the seam.
      const base=this.pos.length/3, n=a.length
      const [u,v]=this.atlas.white, tint=Array.isArray(c)?c[k]:c
      for(let j=0;j<n;j++) {
        this.vertex(b[j],tint,u,v)
        this.vertex(a[j],tint,u,v)
        if(openLeft&&j===2*(steps+1)-1)continue
        const l=base+2*j,r=base+2*((j+1)%n)
        this.index.push(l,r,r+1,l,r+1,l+1)
      }
    }
    for(const d of sides) {
      if(openLeft&&d===1)continue
      const ring=rings[d===1?rings.length-1:0]
      const i=this.pos.length/3
      const [u,v]=this.atlas.white
      for (const p of ring) this.vertex(p,Array.isArray(c)?c[d===1?c.length-1:0]:c,u,v)
      for(let j=1;j<ring.length-1;j++) {
        if(d===1) this.index.push(i,i+j+1,i+j)
        else this.index.push(i,i+j,i+j+1)
      }
    }
  }
  rod (a,b,r,tint,n=5,caps=false) {
    const line=new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a)).normalize()
    const u=new THREE.Vector3(Math.abs(line.x)<.7?1:0,Math.abs(line.x)<.7?0:1,0)
    const v=new THREE.Vector3().crossVectors(line,u).normalize()
    u.crossVectors(v,line).normalize()
    const p=new THREE.Vector3(), first=this.pos.length/3
    const [tu,tv]=this.atlas.white
    for(let j=0;j<n;j++) {
      const theta=tau*j/n
      for(const from of [a,b]) {
        p.fromArray(from).addScaledVector(u,r*Math.cos(theta)).addScaledVector(v,r*Math.sin(theta))
        this.vertex([p.x,p.y,p.z],tint,tu,tv)
      }
      const k=first+2*j, l=first+2*((j+1)%n)
      this.index.push(k,l,l+1,k,l+1,k+1)
    }
    if(caps)for(let j=1;j+1<n;j++){
      const k=first+2*j
      this.index.push(first,k+2,k,first+1,k+1,k+3)
    }
  }
  disc (axis,x,y,z,r,tint,patch='white',n=12,angle=0) {
    const k=this.pos.length/3
    const [u,v,a,b]=this.atlas[patch]
    this.vertex([x,y,z],tint,(u+a)/2,(v+b)/2)
    for(let j=0;j<n;j++) {
      const co=Math.cos(tau*j/n),si=Math.sin(tau*j/n)
      const p=axis==='x'?[x,y+si*r,z+co*r]:[x+co*r*Math.cos(angle),y+si*r,z+co*r*Math.sin(angle)]
      this.vertex(p,tint,(u+a+co*(a-u))/2,(v+b+si*(v-b))/2)
      this.index.push(k,k+j+1,k+1+(j+1)%n)
    }
  }
  arch (dir,x,y,z,r) {
    const k=this.pos.length/3
    const [u,v]=this.atlas.white
    this.vertex([dir*x,y,z],dark,u,v)
    for(let j=0;j<=14;j++) {
      const a=Math.PI*j/14
      this.vertex([dir*x,y+Math.sin(a)*r,z+Math.cos(a)*r],dark,u,v)
      if (j) this.index.push(k,k+j,k+j+1)
    }
    this.side(dir,dir*x,(y+.201)/2,z,2*r,y-.201,dark)
  }
  oval (x,y,z,w,h,l,tint,n=7) {
    const [u,v]=this.atlas.white
    const k=this.pos.length/3
    for(let ring=0;ring<=4;ring++) {
      const angle=ring*Math.PI/4
      const a=Math.sin(angle), b=Math.cos(angle)
      for(let j=0;j<n;j++) {
        const phi=tau*j/n
        this.vertex([x+w*a*Math.cos(phi),y+h*b,z+l*a*Math.sin(phi)],tint,u,v)
        if (ring>0) {
          const i=k+ring*n+j, m=k+ring*n+(j+1)%n
          if(ring>1) this.index.push(i-n,m-n,m)
          if(ring<4) this.index.push(i-n,m,i)
        }
      }
    }
  }
  mesh (material) {
    const geom=new THREE.BufferGeometry()
    for(const [name,data,n] of [['position',this.pos,3],['color',this.color,3],['uv',this.uv,2]]) {
      geom.setAttribute(name,new THREE.Float32BufferAttribute(data,n))
    }
    geom.setIndex(this.index)
    geom.computeVertexNormals()
    geom.computeBoundingSphere()
    const mesh=new THREE.Mesh(geom,material)
    mesh.receiveShadow=true
    mesh.castShadow=!material.transparent
    return mesh
  }
}

export class Vehicle extends Surface {
  constructor(materials,lod=0) {
    super(materials.atlas)
    this.glazing=new Surface(materials.atlas)
    this.materials=materials
    this.fine=lod===0
    this.far=lod===2
  }
  tyre (dir,x,z,r,w,bus=false,face='wheel') {
    const n=this.fine?24:12
    const end=dir*x
    const axis=(d)=>end-dir*d
    const rows=this.fine?
      [[w,.95],[w*.85,1],[w*.25,1],[w*.06,.96],[0,.85],[w*.045,.65],[w*.07,.62]]:
      [[w,1],[0,1],[0,.62]]
    const [u,v]=this.atlas.white
    const base=this.pos.length/3
    for(let k=0;k<rows.length;k++) {
      const [d,f]=rows[k]
      for(let j=0;j<n;j++) {
        const a=tau*j/n
        this.vertex([axis(d),r+r*f*Math.sin(a),z+r*f*Math.cos(a)],k===rows.length-1?0x636a68:0x1a1d20,u,v)
        if(k) {
          const i=base+k*n+j, m=base+k*n+(j+1)%n
          this.index.push(i-n,m-n,m,i-n,m,i)
        }
      }
    }
    this.disc('x',axis(this.fine?w*.085:0),r,z,r*.65,white,bus?'busWheel':face,n)
    if(this.fine) {
      this.disc('x',axis(w),r,z,r*.95,dark,'white',12)
      if (bus) {
        this.rod([axis(.018),r,z],[axis(-.017),r,z],r*.23,chrome,10)
        this.disc('x',axis(-.017),r,z,r*.23,0x747f82)
      }
    }
  }
  passenger (x,y,z,style,driving=false) {
    const shirt=[0xebe3db,0x302b2a,0x647792,0x28383c,0x96412f,0x295878][style%6]
    const skin=[0xbf8462,0xdcab8b,0xce9977,0xca8864,0xd49a7c,0xa87053][style%6]
    if(!this.fine) {
      this.oval(x,y-.307,z,.219,.237,.126,shirt,5)
      this.oval(x,y,z,.092,.13,.099,0x624b3e,5)
      return
    }
    this.grid([[-.528,.18,.092],[-.284,.22,.13],[-.206,.208,.108],[-.156,.093,.083],[-.142,.045,.046]]
      .map(([h,w,l])=>Array.from({length:8},(_,i)=>[x+w*Math.sin(tau*i/7),y+h,z+.006-l*Math.cos(tau*i/7)])),shirt,true)
    this.rod([x,y-.18,z],[x,y-.075,z-.006],.055,skin,6)
    const [u,v,r,b]=this.atlas['portrait'+style%6]
    const n=driving?12:8
    const yaw=driving?0:Math.sin(style*4.25+z)*.61
    const tilt=driving ? .045 : .17*Math.cos(style*4.17+z)-.09
    const section=[
      [.142,.006,.009,.013],[.111,.076,.086,.009],[.052,.093,.107,.005],
      [-.019,.089,.098,.001],[-.076,.073,.081,-.017],[-.11,.047,.053,-.037],[-.124,.007,.008,-.055]
    ]
    for(let row=0;row<section.length;row++) for(let j=0;j<=n;j++) {
      const [h,w,l,shift]=section[row]
      const a=tau*(j/n-.5), dx=w*Math.sin(a)
      const dz=shift-l*Math.cos(a)-(j===n/2&&row===3 ? .02 : 0)
      const dy=h*Math.cos(tilt)-dz*Math.sin(tilt)
      const depth=h*Math.sin(tilt)+dz*Math.cos(tilt)
      const k=this.pos.length/3
      this.vertex([x+dx*Math.cos(yaw)+depth*Math.sin(yaw),y+dy,z+depth*Math.cos(yaw)-dx*Math.sin(yaw)],
        white,u+(r-u)*j/n,v+(b-v)*(.142-h)/.266)
      if(row&&j) this.index.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
    }
    if (driving) {
      if(driving!=='tram') {
        // Steering rim is tilted towards the driver. The lower half is inside
        // the instrument binnacle and only the upper arc is exposed.
        const rim=a=>[x+.157*Math.cos(a),y-.41+.125*Math.sin(a),z-.287-.067*Math.sin(a)]
        for(let k=0;k<10;k++) this.rod(rim(k*Math.PI/10),rim((k+1)*Math.PI/10),.015,dark,4)
        this.rod([x,y-.398,z-.294],[x,y-.466,z-.374],.052,dark,7)
        this.rod([x+.142,y-.16,z-.041],[x-.123,y-.498,z-.102],.019,trim,4)
      }
      for(const d of sides) {
        this.rod([x+d*.173,y-.225,z],[x+d*.157,y-.38,z-.11],.06,shirt)
        this.rod([x+d*.157,y-.38,z-.11],[x+d*.122,y-.333,z-.327],.035,skin)
        this.oval(x+d*.122,y-.333,z-.327,.042,.04,.047,skin,5)
      }
    }
  }
  build (name,w,l) {
    const obj = new THREE.Group()
    obj.name=name
    obj.add(this.mesh(this.materials.paint))
    if(this.glazing.pos.length) obj.add(this.glazing.mesh(this.materials.pane))
    if (!this.far&&w&&l) {
      const patch=new THREE.Mesh(new THREE.PlaneGeometry(w*1.58,l*1.29),this.materials.contact)
      patch.rotation.x=-Math.PI/2
      patch.position.y=.016
      patch.renderOrder=-2
      obj.add(patch)
    }
    return obj
  }
}
