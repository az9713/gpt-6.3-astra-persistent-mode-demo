import * as THREE from 'three'
import {random} from './route.js'
import {flagship,intervals,billboardSite,freeForBlade} from './shop-sites.js'
import { portal } from './landmarks.js'
import { cityReflection } from './archReflections.js'
import { archMaterials } from './archSurfaces.js'

// One metre per unit. Inside each bay +x runs to the viewer's right, +z
// projects toward the road. Work in this frame until the block is complete.
const halfPi=Math.PI*.5, pi=Math.PI, white=0xffffff
const slot=(a,r)=>a[Math.floor(r()*a.length)]
const atlas=(x,y,w,h,W=3072,H=W,pad=2)=>[(x+pad)/W,1-(y+h-pad)/H,(x+w-pad)/W,1-(y+pad)/H]
const fasciaUV=i=>atlas((i%6)*512,Math.floor(i/6)*112,512,112)
const bladeUV=i=>atlas((i%24)*128,1344+Math.floor(i/24)*416,128,416)
const posterUV=i=>atlas((i%16)*192,2592+Math.floor(i/16)*240,192,240)
const roomUV=(i,x=0,y=0,w=1,h=1)=>i<12
  ?atlas((i%3+x)*512,(Math.floor(i/3)+y)*256,w*512,h*256,1536,3072,3)
  :atlas((i%2+x)*768,1024+(Math.floor((i-12)/2)+y)*1024/3,w*768,h*1024/3,1536,3072,4)
const shelfUV=(i,flip=false)=>{
  const [a,b,c,d]=atlas(i%4*384,2048+Math.floor(i/4)*1024/3,384,1024/3,1536,3072,5)
  return flip?[c,b,a,d]:[a,b,c,d]
}
function roomIndex({kind,brand,panel}){
  const business=brand%6
  if(kind===7&&(panel!==undefined?[8,10,14].includes(panel):business%2))return 12
  if(kind===6&&(panel!==undefined?[6,11,13].includes(panel):business%2))return 13
  if(kind===0&&[1,2,3,5].includes(business))return 14
  if(kind===4&&![2,4].includes(business))return 15
  if(kind===1&&[0,1,3,5].includes(business))return 16
  if(kind===3&&[2,4,5].includes(business))return 17
  return kind
}
const plainUV=[0,0,1,1]
const skin=new THREE.Color()
const allMats={}
// Fine beech grain on the technology benches, market trays and shelves.
// Generate once in linear time. The same ridges catch grazing light.
function beechMap(){
  const w=384,h=192,r=random(384721),data=new Uint8Array(w*h*4)
  const fibres=Float32Array.from({length:512},()=>r()**3)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const u=i/w,v=j/h
    const a=v+.0057*Math.sin(23*v+6.283*u)+.002*Math.cos(13*u+39*v)
    const b=(Math.floor(a*417)+512)%512
    const ray=.55*Math.cos(a*61)+.45*Math.cos(a*167)
    const value=236+8.8*ray+12*(r()-.5)-24*fibres[b]
    const offset=4*(i+j*w)
    data[offset]=value
    data[offset+1]=value-2
    data[offset+2]=value-7
    data[offset+3]=255
  }
  const t=new THREE.DataTexture(data,w,h)
  t.colorSpace=THREE.SRGBColorSpace
  t.magFilter=THREE.LinearFilter
  t.minFilter=THREE.LinearMipmapLinearFilter
  t.generateMipmaps=true
  t.anisotropy=4
  t.needsUpdate=true
  return t
}
function contactMap(){
  const size=64,data=new Uint8Array(size*size*4)
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=2*i/(size-1)-1,y=2*j/(size-1)-1
    const k=4*(i+j*size)
    data[k]=data[k+1]=data[k+2]=255
    data[k+3]=255*Math.max(0,1-x*x-y*y)**1.9
  }
  const t=new THREE.DataTexture(data,size,size)
  t.magFilter=t.minFilter=THREE.LinearFilter
  t.needsUpdate=true
  return t
}
function materials(){
  if (allMats.stone) return allMats
  const bitmap=file=>{
    const t=new THREE.TextureLoader().load((import.meta.env?.BASE_URL??'./')+'shops/'+file)
    t.colorSpace=THREE.SRGBColorSpace
    t.anisotropy=8
    return t
  }
  const lightbox=bitmap('signs.webp'), interior=bitmap('retail.webp')
  const surface=(params)=>new THREE.MeshStandardMaterial({vertexColors:true,...params})
  const basic=(params)=>new THREE.MeshBasicMaterial({vertexColors:true,...params})
  const timber=beechMap()
  Object.assign(allMats,{
    stone:surface({roughness:.79}),
    wood:surface({map:timber,bumpMap:timber,bumpScale:.00063,roughness:.46}),
    metal:surface({roughness:.33,metalness:.52}),
    fabric:surface({roughness:.94,side:THREE.DoubleSide}),
    sign:surface({map:lightbox,emissive:0xffffff,emissiveMap:lightbox,emissiveIntensity:.29,roughness:.49}),
    room:basic({map:interior}),
    glass:surface({transparent:true,opacity:.295,depthWrite:false,metalness:.46,roughness:.09}),
    shade:basic({map:contactMap(),transparent:true,opacity:.79,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),
    light:basic({color:new THREE.Color(3.25,3.25,3.25)})
  })
  for(const key in allMats) allMats[key].name='Shop '+key
  const architecture=archMaterials()
  allMats.tile=architecture.tile
  allMats.plaster=architecture.plaster
  // The radiance probe supplies real, view-dependent reflections of the street.
  // Raise glass reflectance toward grazing incidence without obscuring the room.
  cityReflection(allMats.glass,1.61,24.6)
  const reflect=allMats.glass.onBeforeCompile
  allMats.glass.onBeforeCompile=shader=>{
    reflect(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float facing=clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
      diffuseColor.a+=.72*pow(1.-facing,3.2);
      #include <opaque_fragment>
    `)
  }
  allMats.glass.customProgramCacheKey=()=> 'Retail / street glass v2'
  // Homogeneous projective texture coordinates. The mesh batcher preserves
  // the third coordinate in colour.r. Recover it per pixel to keep the room
  // projection straight across triangles and across curved route sectors.
  allMats.room.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <map_fragment>', 'diffuseColor *= texture2D(map, vMapUv / max(vColor.r, .0001));')
      .replace('#include <color_fragment>', 'diffuseColor.rgb *= vec3(vColor.g, vColor.g, vColor.b);')
  }
  allMats.room.userData.noShadow=true
  allMats.light.userData.noShadow=true
  return allMats
}
export { materials as shopMaterials }

// Pack hundreds of individual fittings directly into a few indexed meshes.
// This avoids thousands of transient Object3Ds on each sector change.
class Parts {
  constructor(){
    this.m=materials()
    this.batches={}
    for(const key in this.m) this.batches[key]={p:[],n:[],c:[],u:[],i:[]}
    this.ox=0
  }
  // Quad with explicitly chosen tangent and bitangent, dimensions included.
  quad(x,y,z,ax,ay,az,bx,by,bz,color,key='stone',uv=plainUV,q){
    const {p,n,c,u,i}=this.batches[key]
    const first=p.length/3
    let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx
    const inv=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1)
    nx*=inv;ny*=inv;nz*=inv
    skin.set(color)
    x+=this.ox
    if(key==='tile'||key==='plaster'){
      const scale=key==='tile'?.118:.227
      const a=Math.hypot(ax,ay,az)*scale,b=Math.hypot(bx,by,bz)*scale
      const u=(x+z)*scale,v=y*scale
      uv=[u-a*.5,v-b*.5,u+a*.5,v+b*.5]
    }
    p.push(x-.5*(ax+bx),y-.5*(ay+by),z-.5*(az+bz),
      x+.5*(ax-bx),y+.5*(ay-by),z+.5*(az-bz),
      x+.5*(ax+bx),y+.5*(ay+by),z+.5*(az+bz),
      x+.5*(bx-ax),y+.5*(by-ay),z+.5*(bz-az))
    for(let j=0;j<4;j++){
      n.push(nx,ny,nz)
      c.push(key==='room'?(q?q[j]:1):skin.r,skin.g,skin.b)
      if(q)u.push(uv[2*j]*q[j],uv[2*j+1]*q[j])
    }
    if(!q)u.push(uv[0],uv[1],uv[2],uv[1],uv[2],uv[3],uv[0],uv[3])
    i.push(first,first+1,first+2,first,first+2,first+3)
  }
  plane(x,y,z,w,h,color,key='stone',uv=plainUV,yaw=0,pitch=0){
    const sn=Math.sin(yaw),cs=Math.cos(yaw),s=Math.sin(pitch),t=Math.cos(pitch)
    this.quad(x,y,z,cs*w,0,-sn*w,sn*s*h,t*h,cs*s*h,color,key,uv)
  }
  shade(x,z,w,d,y=.006){
    this.plane(x,y,z,w,d,0x1d1410,'shade',plainUV,0,-halfPi)
  }
  // Revolve a profile of (height, radius) pairs. Continuous normals along
  // each ring keep small fruit, lamp shades and plant pots economical.
  lathe(x,y,z,profile,color,key='stone',segments=9,aspect=1,ambient=1){
    const {p,n,c,u,i}=this.batches[key]
    const base=p.length/3
    skin.set(color)
    for(let row=0;row<profile.length;row++){
      const [dy,r]=profile[row]
      const a=profile[Math.max(0,row-1)],b=profile[Math.min(profile.length-1,row+1)]
      const slope=a[1]-b[1],run=b[0]-a[0]
      const k=1/(Math.hypot(slope,run)||1)
      for(let j=0;j<segments;j++){
        const th=2*pi*j/segments,s=Math.sin(th),v=Math.cos(th)
        p.push(x+this.ox+s*r,y+dy,z+aspect*v*r)
        n.push(s*run*k,slope*k,v*run*k/aspect)
        u.push(0,0)
        const value=ambient+(1-ambient)*row/(profile.length-1)
        c.push(skin.r*value,skin.g*value,skin.b*value)
        if(!row)continue
        const id=base+(row-1)*segments,lo=id+j,ri=id+(j+1)%segments
        if(a[1]>0)i.push(lo,ri,ri+segments)
        if(r>0)i.push(lo,ri+segments,lo+segments)
      }
    }
  }
  leaf(x,y,z,theta,len,rise,width,fall,color){
    const {p,n,c,u,i}=this.batches.fabric
    const base=p.length/3,cs=Math.cos(theta),sn=Math.sin(theta)
    skin.set(color)
    for(let j=0;j<=4;j++){
      const q=j/4,k=Math.sin(pi*q)**.82
      const r=.043+len*q*q, h=(rise*2*q-rise*q*q)-fall*q*q*q
      const dr=Math.max(.001,2*q*len),dy=2*rise*(1-q)-3*fall*q*q
      const inv=1/Math.hypot(dr,dy),a=width*(.049+.954*k)
      for(let v=-1;v<=1;v++){
        const shade=(.29+.71*q)*(v===0?1:.74)
        p.push(this.ox+x+cs*r-sn*a*v,y+h+(v===0?.018:0)*k,z+sn*r+cs*a*v)
        n.push(-cs*dy*inv-.31*sn*v,dr*inv,-sn*dy*inv+.31*cs*v)
        c.push(skin.r*shade,skin.g*shade,skin.b*shade)
        u.push((v+1)*.5,q)
        if(j&&v<1){
          const k=base+(j-1)*3+v+1
          i.push(k,k+1,k+4,k,k+4,k+3)
        }
      }
    }
  }
  // A retractable canvas awning. Separate seams keep neighbouring panels
  // crisp, while the catenary-like sag and valance continue across them.
  awning(w,y,depth,drop,color,stripes,scallop){
    const {p,n,c,u,i}=this.batches.fabric
    const panels=stripes?2*Math.round(w/.67)+1:Math.max(5,Math.round(w/.59))
    for(let panel=0;panel<panels;panel++){
      skin.set(stripes&&panel%2?0xe4d6b9:color)
      const base=p.length/3
      for(let row=0;row<=5;row++)for(let j=0;j<=3;j++){
        const q=j/3,t=(panel+q)/panels,k=Math.min(row/3,1)
        const sag=Math.sin(k*pi),rib=Math.sin(pi*q),v=row===5
        const dx=w*(t-.5)
        const bow=(.057+.027*rib+.022*Math.sin(pi*t))*sag
        const edge=v?.171+(scallop?.047*rib:0):0
        const overhang=v?.009*Math.sin(23*t+3*panel/panels):0
        p.push(this.ox+dx,y-drop*k-bow-edge,depth*k+overhang)
        const slant=(drop+.235*Math.cos(pi*k))/depth
        if(row>3)n.push(-overhang*3,v?-.047:.167,1)
        else n.push(.094*Math.cos(pi*q)*sag,1,slant)
        const stain=(.82+.18*k)*(.93+.07*rib)*(.98+.025*Math.cos(84*t))
        c.push(skin.r*stain,skin.g*stain,skin.b*stain)
        u.push(t,k)
        if(row>0&&row!==4&&j>0){
          const a=base+4*(row-1)+j-1
          i.push(a,a+4,a+1,a+1,a+4,a+5)
        }
      }
    }
  }
  box(x,y,z,w,h,d,color,key='stone',omitBack=false) {
    this.quad(x,y,z+d/2,w,0,0,0,h,0,color,key)
    if(!omitBack) this.quad(x,y,z-d/2,-w,0,0,0,h,0,color,key)
    this.quad(x+w/2,y,z,0,0,-d,0,h,0,color,key)
    this.quad(x-w/2,y,z,0,0,d,0,h,0,color,key)
    this.quad(x,y+h/2,z,w,0,0,0,0,-d,color,key)
    this.quad(x,y-h/2,z,w,0,0,0,0,d,color,key)
  }
  // Slender extrusions for brackets and awning arms, in the y/z plane.
  strut(x,y,z,Y,Z,t,color,key='metal'){
    const dy=Y-y,dz=Z-z,k=t/Math.hypot(dy,dz),a=-dz*k,b=dy*k
    for(const sign of [-1,1]){
      this.quad(x,(y+Y+sign*a)*.5,(z+Z+sign*b)*.5,sign*t,0,0,0,dy,dz,color,key)
      this.quad(x+.5*sign*t,(y+Y)*.5,(z+Z)*.5,0,dy,dz,0,a*sign,b*sign,color,key)
    }
  }
  finish(root,b){
    const group=new THREE.Group()
    group.rotation.y=-b.side*halfPi
    group.position.set(b.side*13.3,0,b.z)
    group.name='Retail · '+b.style
    for(const [key,{p,n,c,u,i}] of Object.entries(this.batches)){
      if(!i.length) continue
      const geo=new THREE.BufferGeometry()
      geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3))
      geo.setAttribute('normal',new THREE.Float32BufferAttribute(n,3))
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(u,2))
      geo.setAttribute('color',new THREE.Float32BufferAttribute(c,3))
      geo.setIndex(i)
      const mat=this.m[key], mesh=new THREE.Mesh(geo,mat)
      mesh.castShadow=!mat.transparent&&!mat.userData.noShadow
      mesh.receiveShadow=true
      group.add(mesh)
    }
    root.add(group)
  }
}

const steel=0xbabcb8, chrome=0xd1d2cd, edge=0x3c4240, seal=0x272c2a, brass=0xba9259
const amber=0xffd393, tube=0xe9f8ff
const local=[0,0,1,1,2,2,3,3,3,4,4,5,5,6,7,9,10,11]
const retail=[0,1,2,3,6,6,6,7,7,9,9,10,11,11]
const prime=[1,6,6,7,7,9,10,11]
const wallColors=[0xbcb9a8,0xc9beb4,0xc6c5bd,0xc9c2ab,0xa8b6ae,0xd6ccbb]
const granite=[0x413e3d,0x65655f,0x3f4645,0xaba59a,0x9f998d,0x938475]
const awningTones=[0x92352a,0xcd5837,0xb93726,0x38695d,0x537661,0x245349,0x344d64]
const sashes=[0x494a47,0x959a98,0xd8d4c9,0x8b8d86,0x29322f]
const blinds=[0x626c68,0xadafa5,0x878679,0x698380]

// Fixed seed per tenancy keeps each business unchanged between detail levels.
function plan(b,ctx,used){
  const r=random(b.seed^0x5eed)
  const site=flagship(ctx,b)
  if(site){
    const stone=site==='landmark'?0x706a5e:site==='hysan'?0x939489:0xb9b8ae
    const frontages=intervals(b,site).map(bay=>({
      ...bay,site,stone,modern:true,signH:.83,signY:3.47,brand:bay.kind*6
    }))
    return {stone,modern:true,arcade:false,frontages}
  }
  const ad=billboardSite(ctx,b)
  const modern=!['residential','tenement'].includes(b.style)
  const shops=Math.max(1,Math.round(b.width/(modern?7.9+r()*1.3:4.85+r()*1.05)))
  const stone=slot(modern?granite:wallColors,r)
  const arcade=modern?r()<.65:r()<.28
  let x=-b.width/2,last=-1,frontages=[]
  for(let j=0;j<shops;j++){
    const w=(b.width/2-x)/(shops-j)*(j===shops-1?1:.84+.32*r())
    const isEntry=j===Math.floor(shops/2)
    const pool=modern?(ctx.s>=3800?prime:retail):local
    let kind=slot(pool,r)
    if(kind===last) kind=slot(pool,r)
    if(isEntry){
      if(['hotel','landmark','office'].includes(b.style)) kind=8
      else if(b.style==='bank') kind=10
    }
    // Give the opening stretch the character of North Point's older low shops.
    if(ctx.i===0){
      const z=b.z+b.side*(x+w/2)
      const sequence=b.side===1?[3,1,0,4,2,5,11,3,5,2,0,3,1,7]:[4,3,1,0,2,3,4,5,1,0,3,10,9,7]
      kind=sequence[Math.min(sequence.length-1,Math.max(0,Math.floor((z+34)/5.1)))]
    }
    let idx=Math.floor(r()*6)
    if(kind===8) idx=b.style==='hotel'?5:Math.floor(r()*5)
    if(kind===10&&b.style==='bank') idx=Math.floor(r()*4)
    for(let k=0;k<6&&used.has(kind*6+idx)&&kind!==8;k++) idx=(idx+1)%6
    const brand=kind*6+idx
    used.add(brand)
    const market=kind===4
    const signH=modern?.82+r()*.32:.81+r()*.43
    const signY=modern?4.34-signH:3.86+r()*.35-signH
    const shut=!modern&&!market&&r()<.052&&ctx.i!==0
    const sunshade=!arcade&&!modern&&(market||r()<.25)&&!shut
    let blade=r()<(modern?.115:.39)
    if(ad&&Math.abs(ad.x-x-w/2)<ad.w*.5+w*.5+.445)blade=false
    const wide=r()<.25
    const projecting=!arcade&&!sunshade&&r()<(modern?.12:.26)
    frontages.push({x:x+.5*w,w,kind,brand,modern,stone,arcade,signY,signH,sunshade,blade,wide,projecting,shut,
      tenement:b.style==='tenement',
      seed:Math.floor(r()*2e9),end:j===shops-1})
    x+=w;last=kind
  }
  return {frontages,stone,modern,arcade}
}

function shell(p,b,layout,near){
  const w=b.width,{stone,modern,arcade}=layout
  const finish=modern?'stone':b.seed%3?'tile':'plaster'
  p.finishKey=finish
  // Sealed party walls to meet the service alleys and the tower behind.
  p.box(0,2.18,-3.51,w,4.66,1.62,stone,finish,true)
  for(const side of [-1,1]){
    const x=side*(w/2-.081)
    p.box(x,2.14,-1.38,.162,4.7,2.77,stone,finish)
    if(near){
      p.box(x,.16,-2.08,.184,.34,4.15,edge)
      for(let k=0;k<3;k++){
        p.box(x,1.1+k*1.1,-2.1,.169,.017,4.15,0x756d65)
      }
      p.plane(side*(w/2+.013),1.44,-.74,.54,.76,0xe4e4db,'sign',posterUV(modern?8:14),side*halfPi)
    }
  }
  p.box(0,4.375,-1.23,w,.25,3.1,stone,finish)
  p.box(0,-.04,-1.38,w,.14,3.05,stone)
  if(!arcade)return
  const d=modern?2.48:1.94
  const soffit=modern?0x676662:0xc7c5b9
  p.box(0,4.32,d*.5,w,.18,d,soffit)
  p.box(0,4.35,d,w+.02,.285,.085,modern?edge:0xb2a99a,'metal')
  p.box(0,4.46,d+.01,w+.02,.035,.097,steel,'metal')
  if(!near)return
  const n=Math.ceil(w/1.77)
  for(let k=0;k<n;k++){
    const x=w*((k+.5)/n-.5)
    p.box(x,4.225,d/2,.022,.018,d,0x484940,'metal')
    for(let f=1;f<=2;f++){
      const xx=x-w/n*.24,zz=d*(f/3)
      p.box(xx,4.207,zz,.16,.033,.16,seal,'metal')
      p.box(xx,4.185,zz,.113,.018,.114,modern?tube:amber,'light')
    }
    if(k%2===0)for(const side of [-1,1])
      p.strut(x+.06*side,4.46,d-.24,5.29,-.06,.032,steel)
  }
}

function frontage(p,t,near,r){
  const {signH:h,signY:y,w,brand,modern,stone,kind}=t
  const frame=modern?slot([seal,edge,steel,brass],r):slot(sashes,r)
  const yTop=y+h,f=.2+r()*.17
  p.box(0,.5*(4.48+y),-.95,w,4.51-y,2.1,stone,p.finishKey,true)
  p.box(0,y+h/2,.5*f,w-.036,h,f,frame,'metal',true)
  if(!t.site)p.plane(0,y+h/2,f+.014,w-.107,h-.072,white,'sign',fasciaUV(brand))
  if(near){
    p.box(0,y-.006,f*.5,w-.058,.041,f+.06,seal,'metal')
    p.box(0,yTop+.012,f*.5,w-.021,.042,f+.083,steel,'metal')
    if(!t.sunshade&&!t.shut) {
      p.box(0,y-.048,.079,w*.7,.023,.048,kind===1||kind===3?amber:tube,'light')
    }
    if(!modern&&yTop<4.17){
      // Recessed return-air slots over the older shop signs.
      p.plane(0,(yTop+4.44)*.5,.111,w-.33,4.34-yTop,edge)
      for(let k=0;k<4;k++)
        p.box(0,yTop+.061+k*(4.34-yTop)*.25,.136,w-.31,.022,.073,steel,'metal')
      for(let k=-1;k<=1;k++)p.box(k*w*.3,(yTop+4.44)*.5,.154,.027,4.35-yTop,.039,frame,'metal')
    }
  }
  // Shared masonry and stainless kick plates are continuous through the level switch.
  for(const side of [-1,1]){
    const x=side*(w/2-.101)
    p.box(x,y*.5,-.31,.201,y+.02,.92,stone,p.finishKey,true)
    if(!near)continue
    p.box(x,.148,.153,.202,.295,.035,frame,'metal')
    p.box(x+side*.064,y*.5,.164,.021,y,.04,frame,'metal')
    p.box(x,y-.079,.158,.202,.079,.025,frame,'metal')
    if(modern){
      for(let k=1;k<=3;k++)p.box(x,k*.72,.151,.201,.012,.016,edge,'metal')
    }else if(side===-1&&r()<.58){
      p.plane(x,1.58,.176,.124,.19,white,'sign',posterUV(15))
    }
  }
  return frame
}

// Principal points of the source rooms, in bottom-left coordinates.
// Use a pinhole camera to unfold each interior onto four returns and a rear
// wall. The apron, jambs, fittings and display cases sit in front of these.
const centres=[
  [.505,.47],[.52,.47],[.513,.46],[.485,.48],[.55,.455],[.535,.49],
  [.494,.46],[.50,.47],[.52,.43],[.499,.46],[.52,.43],[.522,.48],
  [.506,.509],[.498,.508],[.5,.48],[.518,.52],[.508,.485],[.513,.477]
]
// Calibrated unoccluded patches of floor, in normalized texture coordinates.
// The narrow aisle field avoids projecting shelves onto the floor at oblique
// angles while preserving the colour and material of each individual shop.
const aisles=[
  [.56,.082,.19],[.454,.085,.22],[.567,.052,.23],[.504,.058,.225],null,
  [.576,.049,.197],[.698,.065,.182],[.284,.048,.195],[.519,.143,.246],
  [.691,.061,.244],[.474,.05,.223],[.506,.075,.211],[.521,.079,.177],
  [.389,.036,.158],[.512,.035,.134],null,[.503,.047,.154],[.505,.046,.157]
]
function projectRoom(p,kind,w,h,depth,tint,door){
  const [l,b,r,t]=roomUV(kind)
  const [cx,cy]=centres[kind]
  const focus=w*([0,1,2,5,7,14,16].includes(kind)?.94:.68)
  const front=.106, bottom=.042, top=h-.022
  const dz=depth-front, z=-front-dz*.5
  const mid=(top+bottom)*.5,dy=top-bottom
  if(kind===4||kind===15){
    // The market has modelled racks along both sides. Keeping the image
    // behind those racks prevents the foreground produce from stretching
    // across the aisle when the camera walks beside the open entrance.
    p.plane(0,mid,-depth,w,dy,tint,'room',roomUV(kind))
    for(let s of [-1,1])p.quad(s*w*.5,mid,z,0,0,s*dz,0,dy,0,0x736352,'tile')
    p.quad(0,bottom,z,w,0,0,0,0,-dz,kind===4?0x85766b:0x415844,'plaster')
    p.quad(0,top,z,w,0,0,0,0,dz,0xc1b197)
    const n=Math.ceil(w/.44)
    for(let j=1;j<n;j++)p.quad(w*(j/n-.5),bottom+.003,z,.006,0,0,0,0,-dz,0x384239)
    for(let j=1;j<5;j++)p.quad(0,bottom+.003,-front-dz*.2*j,w,0,0,0,0,-.006,0x384239)
    p.shade(0,-depth,w*1.71,1.134,.05)
    return
  }
  function slice(d){
    const q=focus/(focus+d)
    const u=l+(r-l)*cx*(1-q)
    const v=b+(t-b)*cy*(1-q)
    return [u,v,u+(r-l)*q,v+(t-b)*q]
  }
  if(kind===9){
    // A café can have a much wider tenancy than the individual counter.
    // Keep the rear aisle near its real scale and return it into oak shelving.
    const opening=Math.min(w,dy*1.192)
    const shift=(w-opening)*.5
    const x=Math.max(-shift,Math.min(shift,door))
    p.plane(x,mid,-depth,opening,dy,tint,'room',roomUV(9,.369,.02,.627,.972))
    for(let side of [-1,1]){
      const size=shift-side*x
      if(size<.002)continue
      const center=side*(w-size)*.5
      p.box(center,mid,-depth+.044,size,dy,.079,0x77442a,'wood')
      if(size<.51)continue
      const cases=Math.ceil(size/1.97)
      for(let j=0;j<cases;j++){
        const u=center+size*((j+.5)/cases-.5)
        const width=size/cases-.11
        p.plane(u,1.761,-depth+.087,width,1.153,0xb1a483,'room',roomUV(9,.041,.082,.367,.271))
        p.box(u,1.183,-depth+.158,width,.041,.183,brass,'metal')
        p.box(u,2.352,-depth+.137,width,.03,.128,amber,'light')
      }
    }
  }else p.plane(0,mid,-depth,w,dy,tint,'room',slice(depth-front))
  const a=slice(0), c=slice(dz), q=1+dz/focus
  if([0,1,2,9,14,16].includes(kind)){
    const bakery=kind===1||kind===9||kind===16
    for(let side of [-1,1]){
      const x=side*w*.5
      p.quad(x,mid,z,0,0,side*dz,0,dy,0,bakery?0xd0b17e:0xc5caba,'tile')
      p.quad(x-side*.015,2.181,z,0,0,side*dz,0,.11,0,bakery?0x875021:0x246962)
      p.quad(x-side*.015,2.265,z,0,0,side*dz,0,.017,0,bakery?0x7c491d:0x4c7371)
      if(kind===9){
        p.plane(x-side*.03,1.656,z,.493,.653,white,'sign',posterUV(side>0?9:25),-side*halfPi)
        p.box(x-side*.045,.457,z,.136,.827,dz,0x75482d,'wood')
      }
    }
  }else{
    p.quad(-w*.5,mid,z,0,0,-dz,0,dy,0,tint,'room',[a[0],a[1],c[0],c[1],c[0],c[3],a[0],a[3]],[1,q,q,1])
    p.quad(w*.5,mid,z,0,0,dz,0,dy,0,tint,'room',[c[2],c[1],a[2],a[1],a[2],a[3],c[2],c[3]],[q,1,1,q])
  }
  const bright=kind===0||kind===10||kind===11||kind===14||kind===17
  const [aisle,radius,coverage]=aisles[kind]
  const center=l+aisle*(r-l),margin=radius*(r-l),rear=b+coverage*(t-b)
  if(kind===3||kind===17||kind===1){
    p.quad(0,bottom,z,w,0,0,0,0,-dz,0xa99e8a,'tile')
  }else{
    p.quad(0,bottom,z,w,0,0,0,0,-dz,tint,'room',
      [center-margin,b,center+margin,b,center+margin/q,rear,center-margin/q,rear],[1,1,q,q])
  }
  p.shade(0,-depth,w*1.8,.814,.047)
  const columns=Math.ceil(w/.758)
  for(let j=1;j<columns;j++)p.quad(w*(j/columns-.5),bottom+.002,z,.004,0,0,0,0,-dz,0x4d4539)
  for(let j=1;j<4;j++)p.quad(0,bottom+.002,-front-dz*.25*j,w,0,0,0,0,-.004,0x4d4539)
  p.quad(0,top,z,w,0,0,0,0,dz,bright?0xa8aea8:0xc6ae94)
  if(bright)p.quad(0,bottom+.002,-front-.08,w,0,0,0,0,-.14,0x978e83,'metal')
}

function dinerBooth(p,image,x,width){
  const fabric=image===17?0x2c644b:0x8a2726
  const base=image===17?0x3b2920:0x423f37
  const z=-1.159
  for(const s of [-1,1]){
    const mid=z+s*.661
    p.shade(x,mid,width*1.56,.9,.048)
    p.box(x,.238,mid,width-.054,.386,.397,base)
    p.box(x,.465,mid,width,.099,.476,fabric)
    p.box(x,.743,mid+s*.192,width,.486,.093,fabric)
    p.box(x,.989,mid+s*.192,width-.025,.039,.082,fabric)
    p.box(x,.546,mid+s*.143,width-.05,.009,.016,0x422110)
    p.plane(x,.152,mid+s*.207,width-.055,.076,steel,'metal',plainUV,s>0?0:pi)
    p.plane(x,.341,mid+s*.202,width-.056,.01,0x232321,'stone',plainUV,s>0?0:pi)
  }
  const surface=width*.907
  p.box(x,.778,z,surface,.053,.674,0xccc0a9)
  p.box(x,.749,z,surface+.015,.03,.698,0xb4b2ab,'metal')
  p.box(x,.398,z,.146,.709,.137,0x817d76,'metal')
  p.box(x,.072,z,.437,.058,.34,0x414241,'metal')
  const side=x<0?-1:1
  const a=x+side*surface*.296
  p.box(a,.844,z,.222,.087,.122,0x806348,'wood')
  for(let i=0;i<2;i++){
    p.lathe(a+side*(i-.5)*.085,.856,z,[[0,.029],[.078,.028],[.094,.021],[.101,0]],i?steel:0x913523,'metal',7)
  }
  p.lathe(x-side*.161,.803,z+.13,[[0,.061],[.075,.099],[.084,.097],[.08,.085],[.046,0]],0xe3dace,'stone',10)
}

// The side cabinets stand just inside the glazing. Original photographs of
// individual merchandise trays avoid an enlarged perspective along the jambs.
function sideCabinets(p,t,door,span,depth){
  const products={0:0,1:1,2:2,5:4,7:5}
  if(products[t.kind]===undefined)return
  const displaySide=door>0?-1:1
  for(let side of [-1,1]){
    const front=side===displaySide?.931:.259
    const x=side*(span*.5-.148)
    const length=depth-front-.036,z=-front-length*.5
    const retail=t.kind===7||t.kind===5
    const h=retail?1.81:1.987
    p.box(x,h*.5+.027,z,.242,h,length,retail?0x624128:0x828276,retail?'wood':'metal')
    const columns=length>1.55?2:1
    const panelWidth=(length-.064)/columns
    for(let j=0;j<columns;j++)for(let row=0;row<2;row++){
      const yy=.193+(row+.5)*(h-.216)*.5,zz=z+panelWidth*(j-.5*(columns-1))
      const id=t.kind===2&&(row+j)%2?3:products[t.kind]
      p.plane(x-side*.132,yy,zz,panelWidth-.031,(h-.216)*.5-.038,retail?0x998f82:0xa5a399,
        'room',shelfUV(id,(j+row)%2),-side*halfPi)
    }
    p.box(x-side*.128,h+.011,z,.094,.029,length,retail?amber:tube,'light')
    p.box(x-side*.139,.193+(h-.216)*.5,z,.105,.041,length,retail?brass:chrome,'metal')
    p.shade(x,-front-.158,.881,.61,.047)
  }
}

function coffeeMachine(p,x,h){
  // Double-group espresso machine and porcelain cups, in physical scale.
  p.box(x,h+.036,-.611,.706,.072,.406,0x373333,'metal')
  p.box(x,h+.218,-.737,.702,.392,.194,0x474444,'metal')
  p.box(x,h+.366,-.597,.753,.183,.435,0x352d2b,'metal')
  p.box(x,h+.285,-.394,.751,.023,.029,brass,'metal')
  p.box(x,h+.071,-.537,.696,.026,.228,chrome,'metal')
  for(const side of [-1,1]){
    const a=x+side*.166
    p.lathe(a,h+.207,-.507,[[0,.026],[.021,.046],[.094,.056]],steel,'metal',7)
    p.box(a,h+.242,-.433,.022,.024,.18,edge)
    p.box(a,h+.372,-.372,.172,.066,.026,0x1b2323)
    p.plane(a,h+.374,-.357,.071,.018,0x62a49d,'light')
    p.lathe(a,h+.079,-.507,[[0,.031],[.064,.044],[.066,.034],[.03,0]],0xe6dcc9,'stone',8)
  }
  for(let i=0;i<4;i++){
    p.lathe(x+(i-1.5)*.121,h+.454,-.534,[[0,.048],[.074,.031],[.075,0]],0xe1d6c5,'stone',7)
  }
}

function room(p,t,near,frame,r){
  const {w,kind,signY:y,modern}=t
  const image=roomIndex(t)
  const span=w-.35,industry=kind===10||kind===11||kind===0||kind===2
  const light=industry?tube:amber
  const depth=kind===4?2.167:modern?2.59:2.16+r()*.42
  const glassZ=-.082
  const lightLevel=modern?0x9e9990:slot([0xa7a49f,0x918b86,0xa4a5a3,0xb2afa9],r)
  if(!near){
    p.plane(0,y*.5+.012,-.12,span,y-.012,lightLevel,'room',roomUV(image))
    for(let side of [-1,1])p.plane(side*.72,y*.5,-.044,.054,y,frame,'metal')
    return
  }
  const door=kind===4?0:(r()-.5)*Math.max(0,span-2.7)
  projectRoom(p,image,w-.415,y,depth,lightLevel,door)
  for(const side of [-1,1]){
    const x=side*(w*.5-.218)
    p.box(x,.121,-depth*.5,.044,.19,depth,edge)
    p.box(x,y*.5,-.083,.048,y,.168,frame,'metal')
  }
  p.box(0,.046,.021,span,.049,.228,steel,'metal')
  p.box(0,.051,.134,span,.017,.034,edge,'metal')
  const lighting=Math.max(2,Math.round(span/1.4))
  for(let j=0;j<lighting;j++){
    const x=span*((j+.5)/lighting-.5)
    p.box(x,y-.06,-.56,modern?.16:.73,.054,modern?.16:.103,light,'light')
  }
  if(kind===4)return
  const halfDoor=modern?.89:.698
  const doorH=Math.min(y-.16,modern?2.58:2.27)
  const open=(!modern&&r()<.41)
  p.box(0,doorH,glassZ,span,.062,.079,frame,'metal')
  p.box(0,y-.061,glassZ,span,.112,.106,frame,'metal')
  p.plane(0,(y+doorH)*.5,glassZ-.024,span,y-doorH,0x607c81,'glass')
  p.box(door,.061,-.405,halfDoor*1.87,.024,.57,0x362e2a)
  for(const side of [-1,1]){
    const jamb=door+side*halfDoor
    const paneW=span*.5-side*jamb, paneX=jamb+side*paneW*.5
    p.box(jamb,doorH*.5,glassZ,.062,doorH,.111,frame,'metal')
    if(paneW>.01){
      p.plane(paneX,doorH*.5,glassZ,paneW,doorH,0x638288,'glass')
      p.box(paneX,.116,glassZ,paneW,.146,.109,frame,'metal')
      if(modern&&paneW>1.85)for(let k=1;k<Math.ceil(paneW/1.75);k++)
        p.box(jamb+side*k*paneW/Math.ceil(paneW/1.75),doorH*.5,glassZ,.021,doorH,.049,frame,'metal')
      if(industry||kind===3){
        p.box(paneX,.91,glassZ+.011,paneW,.043,.018,kind===3?0x8a3328:0xd7dbce)
        p.box(paneX,.965,glassZ+.011,paneW,.014,.018,0xd7dbce)
      }
      if(!t.site&&paneW>.44&&kind!==8&&(!modern||r()<.54)){
        const pw=Math.min(paneW*.66,.41+r()*.36)
        const poster=side===1?kind:kind===3?(image===17?19:13):kind===10?26:
          slot([12,28,14,28,15,12,kind===1?31:kind===11?27:0],r)
        const height=1.39+r()*.35
        p.plane(paneX,height,glassZ+.027,pw,pw*1.29,white,'sign',posterUV(poster))
        if(!modern&&paneW>1.38&&side<0){
          const decal=kind===3?25:kind===10?10:poster===28?15:28
          p.plane(paneX+(.5*pw+.169)*side,height-.16,glassZ+.03,.245,.35,white,'sign',posterUV(decal))
        }
      }
    }
    if(!open){
      p.plane(door+side*.5*halfDoor,doorH*.5,glassZ-.018,halfDoor,doorH,0x749399,'glass')
      p.box(door+.018*side,doorH*.5,glassZ,.028,doorH,.067,frame,'metal')
      p.box(door+.103*side,1.08,glassZ+.107,.026,.62,.034,chrome,'metal')
      for(const y of [.795,1.365])p.box(door+.103*side,y,glassZ+.065,.024,.031,.108,chrome,'metal')
      p.box(door+side*halfDoor*.5,.108,glassZ,halfDoor,.131,.084,frame,'metal')
    }
  }
  if(!open&&!modern&&r()<.75)
    p.plane(door-halfDoor*.54,1.62,glassZ+.028,.206,.235,white,'sign',posterUV(15))
  if(kind===3){
    for(const side of [-1,1]){
      const available=span*.5-side*door-halfDoor-.114
      if(available>.755){
        const width=Math.min(1.14,available-.076)
        dinerBooth(p,image,side*(span*.5-.146-width*.5),width)
      }
    }
  }else sideCabinets(p,t,door,span,depth)
  // Lit pastry cases and coolers stand forward of the back wall.
  if(kind===1||kind===5||kind===0||kind===2||kind===7||kind===9){
    const side=door>0?-1:1
    const sw=span*.5-side*door-halfDoor-.13
    if(sw>.56){
      const x=side*(span*.5-.065-sw*.5)
      const tall=kind===2||kind===0,h=tall?1.93:1.105
      p.box(x,h*.5,-.634,sw,h,.477,kind===7?brass:frame,'metal')
      const count=Math.max(1,Math.round(sw/(tall?.85:1.42)))
      for(let k=0;k<count;k++){
        const dx=x+(sw-.09)*((k+.5)/count-.5)
        const id=kind===0?0:kind===2?2:kind===5?4:kind===7?5:1
        const rows=tall?2:1
        for(let j=0;j<rows;j++){
          const centre=h*.5+.062+(j+.5-rows*.5)*(h-.215)/rows
          const slot=kind===2&&(k+j)%2===1?3:id
          p.plane(dx,centre,-.388,(sw-.09)/count,(h-.215)/rows,
            k%2?0xb3ada1:0xaea998,'room',shelfUV(slot,(k+j)%2))
        }
        if(k)p.box(dx-.5*(sw-.09)/count,h*.5,-.373,.042,h,.039,chrome,'metal')
      }
      if(tall)p.box(x,h*.5+.063,-.38,sw,.022,.058,chrome,'metal')
      p.box(x,.146,-.378,sw,.035,.048,chrome,'metal')
      p.box(x,h-.041,-.374,sw-.07,.022,.058,light,'light')
      if(kind===9&&sw>.91)coffeeMachine(p,x-side*(sw*.5-.483),h)
    }
  }
}

function shutter(p,t,near,r){
  const tone=slot(blinds,r),h=t.signY,w=t.w-.36
  p.plane(0,h*.5,.007,w,h,tone,'metal')
  if(!near)return
  for(let y=.085;y<h;y+=.078){
    p.box(0,y,.015,w,.016,.02,tone,'metal',true)
    p.plane(0,y-.012,.018,w,.008,0x414343)
  }
  p.box(0,.054,.02,w,.098,.06,edge,'metal')
  for(const side of [-1,1])p.box(side*(w/2-.06),h/2,.036,.065,h,.08,steel,'metal')
  p.plane(-w*.29,1.5,.047,.35,.45,white,'sign',posterUV(30))
}

function blade(p,t,near,r,distance,bank){
  const w=t.w,modern=t.modern,wide=t.wide
  let x=(r()<.5?1:-1)*(w*.5-.43)
  if(!freeForBlade(distance-bank*x,bank)){
    x=-x
    if(!freeForBlade(distance-bank*x,bank))return
  }
  const width=wide?2.99+r()*1.36:.84+r()*.54
  const h=wide?.94+r()*.63:width*(2.5+r()*.85)
  const offset=wide?1.15:1.15+r()*.83
  let y=4.61+r()*(wide?1.89:.76)+h*.5
  // A tenement bay can project 2.55 m above 7.3 m. Keep large horizontal
  // boards under the bay, and mount tall signs on extended steel brackets.
  if(t.tenement&&wide)y=Math.min(y,7.23-h*.5)
  const standOff=t.tenement&&y+h*.5>7.22?2.61:offset
  const z=standOff+width*.5
  const frame=modern?0x34393a:slot([0xa09b86,0x575650,0xada995,0x36413b],r)
  const uv=wide?fasciaUV(t.brand):bladeUV(t.brand)
  p.box(x,y,z,.211,h,width,frame,'metal')
  for(const side of [-1,1]){
    p.plane(x+side*.114,y,z,width-.07,h-.079,white,'sign',uv,side*halfPi)
  }
  for(const side of [-1,1]){
    const yy=y+side*(h*.5-.118)
    p.box(x,yy,(z-width*.5-.19)*.5,.081,.073,z-width*.5+.37,frame,'metal')
    if(!near)continue
    p.box(x,yy,.092,.265,.257,.24,frame,'metal')
    p.box(x,yy,z+width*.5,.218,.028,.033,steel,'metal')
  }
  if(!near)return
  for(const s of [-1,1]){
    const xx=x+s*.06
    p.strut(xx,y+h/2+.91,-.11,y+h/2-.05,z+width*.37,.028,edge)
    p.strut(xx,y-h/2+.25,-.1,y+h/2-.11,z-width*.5,.027,frame)
  }
  if(!wide)for(let k=1;k<4;k++)
    p.box(x,y+h*(k*.25-.5),z+width*.5,.211,.014,.019,edge,'metal')
}

function fabric(p,t,near,r){
  const w=t.w-.11,y=t.signY-.08
  const depth=1.27+r()*.74,drop=.32+r()*.17
  const col=slot(awningTones,r),stripe=r()<.44
  if(!near){
    p.quad(0,y-drop*.5,depth*.5,w,0,0,0,drop,-depth,col,'fabric')
    p.plane(0,y-drop-.088,depth,w,.178,col,'fabric')
    return
  }
  const scallop=stripe||r()<.52
  p.awning(w,y,depth,drop,col,stripe,scallop)
  p.box(0,y-drop-.028,depth-.038,w,.038,.039,seal,'metal')
  p.box(0,y,.035,w,.09,.129,steel,'metal')
  if(!scallop)p.box(0,y-drop-.17,depth+.014,w,.017,.023,0xe1c596,'fabric')
  for(let side of [-1,1]){
    const x=side*(w*.5-.085)
    p.strut(x,y-.086,.029,y-drop-.138,depth-.1,.034,steel)
    p.strut(x,y-.58,.023,y-drop-.138,depth-.1,.036,steel)
    p.strut(x,y-drop-.138,depth-.1,y-drop-.028,depth-.039,.028,steel)
    p.strut(x,y+.31,.068,y-drop,depth-.12,.013,edge)
  }
}

function littleSign(p,t,r){
  const z=.76,y=2.78+r()*.22,w=.81+r()*.25,h=.71
  const x=-t.w*.5+.21
  p.box(x,y,z,.116,h,w,seal,'metal')
  const id=t.brand
  const [u,v,U,V]=bladeUV(id)
  for(const side of [-1,1]){
    p.plane(x+side*.063,y,z,w-.04,h-.05,white,'sign',[u,V-(V-v)*.219,U,V],side*halfPi)
  }
  for(const side of [-1,1])p.box(x,y+side*.19,.174,.062,.032,.38,steel,'metal')
}

function pavementBoard(p,x,id,r){
  const h=.927,w=.564,z=.661
  const col=r()<.4?0x714931:0x424844
  p.shade(x,z,w*1.89,.85)
  for(const s of [-1,1]){
    const y=.536
    p.plane(x,y,z+s*.09,w,h,col,'stone',plainUV,s>0?0:pi,-.185)
    p.plane(x,y,z+s*.101,w-.054,h-.128,white,'sign',posterUV(id),s>0?0:pi,-.185)
    for(const j of [-1,1])p.strut(x+j*(w*.5-.004),.006,z+s*.19,1,z,.033,col)
  }
  p.box(x,1,z,w+.04,.041,.049,steel,'metal')
}

const fruitColors=[
  [0xfb8f19,0xffa21f,0xe47a0d,0xffba30],
  [0x8fb33a,0xa7b93f,0xb6c550,0x9ab14b],
  [0xb22819,0xc1361b,0xe4431e,0xdf271b],
  [0xfec032,0xffd054,0xf5b329,0xfbc746],
  [0x689447,0x82a23c,0x9ab037,0x537835]
]
function produce(p,t,r){
  const count=t.w>5.22?2:1
  const width=Math.min(.737,(t.w-1.84)/(2*count))
  for(const side of [-1,1]){
    const cx=side*(t.w*.5-.28-width*count*.5)
    const n=count*width
    // The counter continues into the recessed front, anchored at the wall.
    p.box(cx,.416,-1.12,n,.75,2.03,side===1?0x754d32:0x715c49,'wood')
    p.box(cx,.813,-1.12,n+.039,.066,2.038,0xc5a47b,'wood')
    p.shade(cx,-1.12,n*2.8,3.72,.052)
    // Different piles cover the angled trays and the high racks along each
    // party wall. The rest of the fruit stall is visible between the racks.
    const item=(row,col)=>6+(t.brand+row*2+col+(side>0?3:0))%6
    const end=side*(t.w*.5-.25)
    for(let row=0;row<4;row++){
      const z=-.36-row*.475
      const height=.048+row*.097
      p.box(cx,.792+.5*height,z,n-.045,height,.472,0x896549,'wood')
      for(let col=0;col<count;col++){
        const x=cx+width*(col+.5-.5*count)
        p.quad(x,.905+row*.097,z,width-.019,0,0,0,.096,-.471,
          0xbab5af,'room',shelfUV(item(row,col),row%2))
      }
      const x=cx-side*(n*.5+.123)
      p.plane(x,.449,z,.465,.645,0x928a7d,'room',shelfUV(item(row,1),row%2),-side*halfPi,-.353)
      p.box(x,.166,z,.303,.101,.473,0x996746,'wood')
      p.box(x-side*.016,.447,z,.061,.037,.476,0x855434,'wood')
      p.box(x+side*.076,.704,z,.112,.057,.473,0x775037,'wood')
      for(let level=0;level<2;level++){
        const y=1.529+level*.454
        p.plane(end-side*.147,y,z,.469,.518,0xa59e8b,'room',shelfUV(item(row,level+2)),-side*halfPi,-.56)
        p.box(end-side*.153,y-.219,z,.336,.063,.48,0x916b4d,'wood')
        if((level+row)%3===0)p.plane(end-side*.331,y-.215,z,.156,.097,white,'sign',posterUV(20+item(row,level+2)%5),-side*halfPi)
      }
    }
    p.box(end-side*.156,2.208,-1.072,.34,.07,1.957,0x785735,'wood')
    for(let j=0;j<=4;j++){
      const z=-.122-.475*j
      p.box(end-side*.148,1.637,z,.307,1.127,.033,0x604731,'wood')
      p.box(end-side*.027,1.073,z,.062,.491,.038,0x846144,'wood')
      p.box(cx-side*(n*.5+.116),.429,z,.289,.785,.033,0x885833,'wood')
    }
    for(const s of [-1,1]){
      const x=cx+s*(n*.5-.012)
      p.strut(x,.87,-.113,1.26,-2.03,.048,0xa77a57,'wood')
      for(let j=0;j<4;j++){
        const delta=.385*j
        p.box(x,.86+delta*.099,-.31-delta,.035,.085+.206*delta,.046,0x84644c)
      }
    }
    for(let j=0;j<=4;j++)p.box(cx,.881+.097*j,-.119-.475*j,n+.032,.055,.041,0xa87a4e,'wood')
    if(count===2)p.strut(cx,.876,-.116,1.266,-2.02,.025,0x9d714b,'wood')
    for(let m=0;m<count;m++){
      const x=cx+side*((m+.5)-.5*count)*width
      const z=.405+r()*.126
      const h=.711+r()*.122
      const plastic=slot([0x9b2920,0x27583b,0x2c6950,0xb5afa0,0xac3526,0x386580],r)
      p.shade(x,z,width*2.24,1.367)
      for(let level=0;level<3;level++){
        const col=level===2?plastic:slot([0xc2afa0,0xa59177,0xdac59d,0x955639],r)
        const y=h*(level+.5)/3
        p.box(x,y,z,width-.018,h/3-.013,.62,col)
        p.box(x,y+.141*h,z,width-.004,h*.046,.657,col)
        p.plane(x,y+.018,z+.314,.169,.042,0x252321)
        p.plane(x,y+.031,z+.32,.141,.011,col)
        if(level===2){
          for(let k=-3;k<=3;k++)p.plane(x+k*width*.12,y-.063,z+.315,.045,.025,0x542914)
        }else {
          p.box(x-width*.31,y,z+.317,.048,h/3-.013,.011,0xbd9666)
          p.plane(x+width*.21,y-.027,z+.321,.116,.079,white,'sign',posterUV(5))
        }
      }
      const type=(t.brand+m+(side===1?2:0))%fruitColors.length
      const family=fruitColors[type]
      const size=Math.min(.075,width*.099)
      const cols=5,rows=4
      p.box(x,h-.008,z,width-.062,.018,.568,0x523a25)
      for(const s of [-1,1]){
        p.box(x+s*(width*.5-.036),h+.012,z,.035,.069,.62,plastic)
        p.box(x,h+.012,z+s*.294,width-.018,.069,.034,plastic)
      }
      for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
        const dx=(k-2)*size*1.82+(r()-.5)*.021,dz=(j-1.5)*.132+(r()-.5)*.025
        const scale=size*(.92+r()*.135)
        const yy=h+scale*.861
        const profile=[[-scale,0],[-scale*.59,scale*.83],[0,scale],[scale*.69,scale*.72],[scale*.872,0]]
        p.lathe(x+dx,yy,z+dz,profile,slot(family,r),'stone',j<2?6:7,.94,.21)
        if(j===1&&k>0){
          p.lathe(x+dx-size*.9,yy+scale*1.257,z+dz+.064,profile,slot(family,r),'stone',8,.94,.41)
        }
      }
      p.box(x,h+.129,z+.269,.018,.31,.024,0x8b6c48)
      p.plane(x,h+.241,z+.285,.245,.198,white,'sign',posterUV(20+type),0,-.13)
    }
    // Red spun-metal pendant over the fresh produce.
    const py=t.signY-.516-r()*.116
    p.box(cx,(py+t.signY)*.5,-.24,.016,t.signY-py,.018,edge)
    p.lathe(cx,py,-.24,[[0,.208],[.082,.177],[.142,.095],[.165,.033],[.212,.033]],0xb22516,'metal',12)
    p.lathe(cx,py,-.24,[[-.051,0],[-.017,.092],[0,.199]],0xffcd8f,'light',10)
  }
}

function planter(p,x,z,r,formal){
  const col=formal?0x3f4442:slot([0x824829,0x9d5334,0x744536,0x315748,0x686858],r)
  const h=formal?.53:.331+r()*.102,w=formal?.203:.159+r()*.078
  p.shade(x,z,w*4.57,w*4.62)
  p.lathe(x,0,z,[[.001,w*.69],[.044,w*.72],[h-.058,w],[h-.052,w*1.08],[h,w*1.1],[h,w*.91]],col,'stone',16,1,.37)
  p.lathe(x,h-.01,z,[[0,w*.97],[.002,0]],0x281f17,'stone',11)
  const leafTones=[0x274f27,0x246039,0x416926,0x648238,0x389044,0x426630,0x648d40,0x336538]
  for(let j=0;j<20;j++){
    const th=j*2.4+r()*.2,q=j/20
    const len=w*(.31+1.1*q+r()*.39),rise=(.28+(1-q)*.44+r()*.121)*(formal?1.37:1)
    p.leaf(x,h-.036,z,th,len,rise,.027+r()*.033,.083+r()*.251,slot(leafTones,r))
  }
}

function rack(p,t,r){
  const x=-t.w*.5+.667,z=.452,w=.73,h=1.42+r()*.342,d=.406
  const col=slot([0x872820,0x1b654c,0x2b5780,0x62655e],r)
  p.shade(x,z,w*1.8,d*2.24)
  p.box(x,h*.5,z,w,h,d,col)
  for(let j=0;j<2;j++){
    const a=t.kind===0?0:2+j
    p.plane(x,h*.5+(j-.5)*(h-.176)*.5,z+d*.5+.009,w-.06,(h-.176)*.5,0xdcd9cf,'room',shelfUV(a,j))
  }
  for(let j=0;j<3;j++){
    const y=.087+j*(h-.175)*.5
    p.box(x,y,z+d*.5+.012,w,.042,.059,chrome,'metal')
    if(j===2)continue
    for(let k=0;k<3;k++)
      p.plane(x+w*(k-1)*.321,y-.012,z+d*.5+.047,.094,.052,white,'sign',posterUV(t.kind===2?18:16))
  }
  p.box(x,h+.049,z,w+.028,.209,d+.017,col)
  p.plane(x,h+.053,z+d*.5+.021,w,.167,white,'sign',fasciaUV(t.brand))
  for(const s of [-1,1])p.plane(x+s*(w*.5+.007),h*.619,z,d*.793,h*.345,white,'sign',posterUV(t.kind),s*halfPi)
}

export const mtrOffset=(b,t)=>b.z+b.side*t.x

export function shops(ctx) {
  const root=new THREE.Group()
  if(ctx.lod===2)return root
  const used=new Set(),near=ctx.lod===0
  for(const b of ctx.blocks){
    const p=new Parts(),layout=plan(b,ctx,used)
    shell(p,b,layout,near)
    if(b.station!==undefined){
      const opening=layout.frontages.find(t=>t.w>3.6)
      if(opening)opening.mtr=true
    }
    for(const t of layout.frontages){
      if(t.site==='hysan'&&t.kind===11)continue
      if(t.mtr){
        root.add(portal(b.side,mtrOffset(b,t),t.w,b.station,ctx.lod))
        continue
      }
      p.ox=t.x
      const r=random(t.seed)
      const frame=frontage(p,t,near,r)
      if(t.shut)shutter(p,t,near,r)
      else room(p,t,near,frame,r)
      if(t.blade)blade(p,t,near,random(t.seed^114),ctx.s-mtrOffset(b,t),b.side)
      if(t.sunshade)fabric(p,t,near,random(t.seed^817))
      if(near){
        p.shade(0,.086,t.w*1.45,.719)
        if(t.projecting)littleSign(p,t,r)
        if(t.kind===4)produce(p,t,r)
        else if(!t.shut&&[0,2].includes(t.kind)&&r()<.64)rack(p,t,r)
        else if(!t.shut&&r()<(t.kind===8?.845:t.modern?.32:.29)) {
          planter(p,-t.w*.5+.51,.521,r,t.modern)
          if(t.kind===8)planter(p,t.w*.5-.51,.52,r,true)
        }
        if(!t.site&&!t.shut&&t.kind!==8&&t.kind!==4&&r()<(t.modern?.14:.44))
          pavementBoard(p,t.w*.5-.692,[0,31,12,29,4,5,6,7,8,25,26,27][t.kind],r)
      }
    }
    p.finish(root,b)
  }
  return root
}
