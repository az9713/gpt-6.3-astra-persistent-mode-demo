import * as T from 'three'
import {Kit,paint,material} from './mesh.js'
import {random} from './route.js'

// In this module the counter faces local +Z, towards the walker. The lower
// parts sit between the kerb rail and the walkable strip on both pavements.
const sites=new Map([
  [1,[-1,'stall',0]],      // North Point
  [5,[-1,'cart',0]],       // Fortress Hill
  [12,[1,'stall',1]],      // Tin Hau
  [25,[-1,'rack',0]],      // Causeway Bay
  [37,[-1,'stall',2]],     // Wan Chai
  [44,[1,'cart',1]],
  [64,[-1,'stall',3]]      // Central
])
export function kioskSites(i,side){return sites.get(i)?.[0]===side}

const pi=Math.PI,white=0xfffdf4,iron=0x393d39,silver=0xb7b8ae
const lacquer=[0xb03525,0x305883,0x236557,0x8b2825]
const fascia=[0xed532e,0xe6c14b,0x68a365,0xe4dac7]
const magazine=i=>[i%10*204,Math.floor(i/10)*272,204,272]
const tabloid=i=>[i*512,544,512,400]
const sign=i=>[i%2*1024,944+Math.floor(i/2)*112,1024,112]
const poster=i=>[i*512,1168,512,256]
const ticket=i=>[128*i,1424,128,120]
const trim=i=>[i%2*1024,1544+Math.floor(i/2)*72,1024,72]
const parcel=i=>[256*i,1688,256,168]
const edges=[1536,1688,512,168]
const carton=i=>[256*i,1856,256,192]
const prints=new Map()
let gloss,shadow,cloth,steel
function enamel(){
  // Ground-in dust at joins and thin vertical rain tracks on the rolled metal.
  const n=192,pixels=new Uint8Array(n*n*4),r=random(51791)
  const streak=Float32Array.from({length:n},()=>r()**8)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=i/n,v=j/n
    const edge=Math.min(u,v,1-u,1-v)
    const dirty=Math.exp(-27*edge)
    const tracks=(.42+.58*v)*streak[i]
    const tone=253-14*tracks-36*dirty+(r()-.5)*(10+60*dirty)
    const p=(i+j*n)*4
    pixels[p]=Math.min(255,tone)
    pixels[p+1]=Math.min(255,tone-dirty*6)
    pixels[p+2]=Math.min(255,tone-dirty*10)
    pixels[p+3]=255
  }
  const texture=new T.DataTexture(pixels,n,n)
  texture.colorSpace=T.SRGBColorSpace
  texture.generateMipmaps=true
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.needsUpdate=true
  return material({map:texture,roughness:.416,metalness:.49})
}
function prepare(){
  if(gloss)return
  const texture=new T.TextureLoader().load((import.meta.env?.BASE_URL??'./')+'kiosk/print.webp')
  texture.anisotropy=8;texture.colorSpace=T.SRGBColorSpace
  gloss=material({roughness:.52,map:texture,emissiveMap:texture,emissive:0xffffff,emissiveIntensity:.083})
  gloss.name='Kiosk print'
  cloth=material({roughness:.89,side:T.DoubleSide})
  steel=enamel()
  // Soft contact at castor wheels, under shelves, and under newspaper bundles.
  const size=64,bytes=new Uint8Array(size*size*4)
  for(let v=0;v<size;v++)for(let u=0;u<size;u++){
    const a=Math.abs(u*2/(size-1)-1),b=Math.abs(v*2/(size-1)-1)
    bytes[4*(u+v*size)+3]=Math.round(255*(1-a**4)**2*(1-b**4)**2)
  }
  const map=new T.DataTexture(bytes,size,size)
  map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
  shadow=new T.MeshBasicMaterial({map,transparent:true,opacity:.66,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
}
function label(k,uv,x,y,z,w,h,ry=0,rx=0,tint=white){
  const key=uv.join('/')
  let plane=prints.get(key)
  if(!plane){
    const [u,v,width,height]=uv
    plane=new T.PlaneGeometry(1,1)
    const attr=plane.attributes.uv
    for(let j=0;j<4;j++)attr.setXY(j,
      (u+2+attr.getX(j)*(width-4))/2048,1-(v+2+(1-attr.getY(j))*(height-4))/2048)
    prints.set(key,plane)
  }
  const m=k.addGeo(plane,gloss,tint,x,y,z,w,h,1)
  m.rotation.set(rx,ry,0,'YXZ')
  return m
}
function shade(k,x,y,z,w,d){k.plane(x,y+.001,z,w,d,null,shadow,0,-pi/2)}

// Rolled shop awning with panel seams, wind ripples and a loose, sagged hem.
// The forward edge of the canopy is well above pedestrians and their umbrellas.
function canopy(k,index,near){
  const width=[2.89,2.72,3.04,2.63][index],depth=[.79,.63,.868,.687][index]
  const color=lacquer[index],clothColor=[0xde3b24,0x245482,0x206644,0xe0d9cd][index]
  const roll=2.605,top=[2.488,2.511,2.467,2.524][index]
  const nx=near?40:8,nz=near?6:1
  const pos=[],rgb=[],indices=[]
  const lit=new T.Color(clothColor),pale=new T.Color([0xffdfb9,0xffdc79,0xe7e6d1,0x94292c][index])
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const u=i/nx,v=j/nz
    const t=u*10*pi
    const seam=1-Math.cos(t*2)
    const wrinkle=.008*Math.sin(t*2+v)+.002*Math.sin(t*4-.5*v)
    const sag=(near?-.022*seam+wrinkle:0)*Math.sin(pi*v)
    const dy=roll+(top-roll)*v+sag-.016*Math.sin(pi*v)
    pos.push((u-.5)*width,dy,-.19+(depth+.19)*v)
    const tint=(index===3||index===1)&&Math.floor(u*10+.5)%2?pale:lit
    const value=.86+.135*(1-v)+.038*seam
    rgb.push(value*tint.r,value*tint.g,value*tint.b)
    if(i<nx&&j<nz){
      const a=i+j*(nx+1),b=a+nx+1
      indices.push(a,b,a+1,a+1,b,b+1)
    }
  }
  const sheet=new T.BufferGeometry()
  sheet.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  sheet.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  sheet.setIndex(indices);sheet.computeVertexNormals()
  k.addGeo(sheet,cloth,null,0,0,0)
  k.box(0,top-.079,depth,width,.164,.018,color)
  label(k,trim(index),0,top-.079,depth+.011,width-.014,.156)
  k.box(0,roll-.013,-.194,width+.07,.077,.074,silver,steel)
  for(const s of [-1,1]){
    const x=s*1.126
    k.line(x,2.338,-.116,x,roll,-.116,.025,iron,steel)
    k.line(x,2.257,.109,x,top-.038,depth-.043,.019,silver,steel)
    if(!near)continue
    k.line(x,roll-.018,-.175,x,top-.029,depth,.015,iron,steel)
    k.line(s*width*.499,roll,-.19,s*width*.499,top,depth,.011,fascia[index],paint)
    k.line(x-s*.021,2.283,.108,x+s*.021,2.283,.108,.036,iron,steel)
    k.box(x,2.272,.126,.082,.108,.088,silver,steel)
    k.box(x,2.423,-.122,.044,.065,.202,iron)
    for(let j=0;j<2;j++)k.box(x,2.399+.084*j,-.119,.069,.013,.068,silver,steel)
  }
  if(near){
    k.line(-width/2,top-.007,depth,width/2,top-.007,depth,.013,fascia[index],steel)
    k.line(-width/2,top-.161,depth,width/2,top-.161,depth,.008,fascia[index],paint)
    k.box(0,2.353,-.117,2.473,.027,.202,iron)
    for(let x=-1.16;x<=1.18;x+=.29)k.box(x,2.4,-.108,.021,.073,.143,silver,steel)
  }
}

// A front row sits a little forward of the row above, giving the magazine
// rack a shallow stair profile. The pitched covers actually rest in the rails.
function periodicals(k,x,base,z,width,cols,rows,rng,index){
  const cell=width/cols,h=Math.min(.247,cell*1.31)
  const pitch=rows===6?.192:.214
  const editions=[]
  function nextIssue(){
    if(editions.length===0)for(let i=0;i<20;i++)editions.push(i)
    return editions.splice(Math.floor(rng()*editions.length),1)[0]
  }
  for(let row=0;row<rows;row++){
    const y=base+pitch*row
    const front=z-.045*row
    k.box(x,y-.005,front-.012,width+.018,.013,.059,iron,steel)
    k.box(x,y+.024,front+.014,width+.019,.008,.008,silver,steel)
    for(let edge of [-1,1])k.box(x+edge*width*.5,y-.006,front*.5-.054,.014,.022,front+.132,iron,steel)
    for(let col=0;col<cols;col++){
      const offset=(col-(cols-1)/2)*cell
      const size=cell*(.901+rng()*.079),height=h*(.94+rng()*.059)
      const tilt=-.031-.034*rng(),angle=(rng()-.5)*.076
      const px=x+offset+(rng()-.5)*.006
      const py=y+height/2,pz=front-.003
      const edition=nextIssue(),page=magazine(edition)
      const pack=k.box(px,py,pz-.006,size+.001,height,.012,0xc4beb1)
      pack.rotation.set(tilt,0,angle)
      if((row*3+col+index)%4===0&&row!==rows-1){
        const spare=label(k,magazine((edition+12+row+col)%20),px+.004,py+.009,pz-.013,size*.96,height+.019,0,tilt)
        spare.rotation.z=angle-.037
      }
      const m=label(k,page,px,py,pz+.0012,size,height,0,tilt)
      m.rotation.z=angle
    }
    for(let j=0;j<=cols;j+=2){
      const a=x-width/2+j*cell
      k.box(a,y+.014,front+.014,.008,.041,.009,0x929187,steel)
    }
  }
}

// Irregular layers, cover pages and exposed paper edges on the folded dailies.
function newspapers(k,x,y,z,edition,rng,height=.097,width=.292,depth=.227,bound=false){
  const layers=bound?3:4
  const h=height/layers
  shade(k,x,y,z,width*1.39,depth*1.38)
  const colors=[0xe0dacf,0xb8b5ae,0xf4efdf,0xd5d2cc]
  for(let j=0;j<layers;j++){
    const stack=new Kit()
    stack.position.set(x+(rng()-.5)*.012,y+j*h,z+(rng()-.5)*.007)
    stack.rotation.y=(rng()-.5)*(bound?.055:.092)
    stack.box(0,h/2,0,width,h,depth,colors[(edition+j)%4])
    label(stack,edges,0,h/2,depth/2+.0007,width,h)
    for(let s of [-1,1])label(stack,edges,s*(width/2+.0006),h/2,0,depth,h,s*pi/2)
    if(j===layers-1)label(stack,tabloid(edition),0,h+.001,0,width+.001,depth+.003,0,-pi/2)
    else stack.box(0,h-.0013,0,width+.002,.002,depth+.003,0xc0b8a8)
    k.add(stack)
  }
  if(bound)for(let s of [-1,1]){
    const a=x+s*width*.261
    k.box(a,y+height+.002,z,.009,.003,depth+.023,0x9a7d47)
    k.box(a,y+height/2,z+depth/2+.011,.009,height+.003,.003,0x83663b)
  }
}

function price(k,x,y,z,id,rng){
  const a=new Kit()
  a.position.set(x,y,z)
  a.rotation.z=(rng()-.5)*.137
  a.rotation.x=-.055
  a.box(0,.045,0,.129,.095,.004,0xc8b887)
  label(a,ticket(id),0,.045,.0026,.128,.094)
  a.box(.011,.087,.005,.021,.016,.009,0x353530,steel)
  a.line(.006,.094,.007,.006,.114,.008,.002,silver,steel,4)
  a.line(.016,.094,.007,.016,.114,.008,.002,silver,steel,4)
  a.box(.011,.114,.008,.012,.004,.004,silver,steel)
  k.add(a)
}

// Narrow shelves of mobile refill cards, sweets, and gum.
function cards(k,index,rng){
  const x=-.904
  k.box(x,1.449,-.023,.391,1.137,.13,iron)
  for(let row=0;row<8;row++){
    const y=.912+row*.136
    const n=row<4?6:4
    k.box(x,y,.094,.406,.012,.127,silver,steel)
    for(let col=0;col<n;col++){
      const w=.376/n,px=x+(col-(n-1)/2)*w
      const h=row<4?.097:.123
      const id=(row<4?8:4)+((index+row+Math.floor(col*.73))%4)
      k.box(px,y+h*.5+.004,.095,w*.921,h,.077,0xb8bab6)
      label(k,ticket(id),px,y+h*.5+.003,.135,w*.921,h)
      if(row<4){
        for(let j=1;j<3;j++)k.plane(px,y+j*h/3,.136,w*.933,.003,0x332d29)
      }
    }
    k.box(x,y+.024,.154,.399,.006,.011,iron,steel)
  }
  price(k,x+.026,1.212,.168,3,rng)
}

// Stacking produce crates do double duty as lockboxes and counter supports.
function crate(k,x,y,z,w,d,h,tint){
  k.box(x,y+h*.247,z,w,h*.494,d,tint)
  k.box(x,y+h*.492,z,w-.021,.009,d-.021,0x232a29)
  for(let s of [-1,1]){
    k.box(x,y+h-.016,z+s*(d/2-.006),w+.012,.033,.017,tint)
    k.box(x,y+.02,z+s*(d/2-.006),w+.009,.02,.018,tint)
    k.box(x+s*(w/2-.008),y+h*.74,z,.018,.518*h,d,tint)
    for(let t of [-1,1])k.box(x+t*(w/2-.013),y+h*.5,z+s*(d/2-.004),.026,h,.018,tint)
  }
  k.box(x,y+h-.072,z+d/2,.178,.047,.007,0x171d1a)
  for(let j=0;j<10;j++)for(let s of [-1,1]){
    const q=x-w*.49+.098*w*(j+.5)
    const mesh=k.plane(q,y+h*.68,z+d/2+.002,.01,Math.hypot(h*.42,w*.098),tint,cloth)
    mesh.rotation.z=s*Math.atan2(.098*w,h*.42)
  }
}

let bottleGeo
function bottle(k,x,y,z,scale,id){
  if(!bottleGeo){
    // The shoulders, cap and base share a mesh, with rings of coloured PET.
    const rings=[[.022,0,0x87969b],[.031,.008,0xadb8b8],[.031,.037,0xa5b8bb],
      [.029,.04,0xc3d9dc],[.031,.046,0x829698],[.031,.069,0xbdcfd5],
      [.031,.07,0x18438a],[.031,.135,0x2362a7],[.031,.137,0x93bbda],
      [.031,.151,0xa5bfca],[.027,.164,0xc6dadf],[.015,.177,0x678c90],
      [.014,.182,0xb7cbd7],[.017,.183,0x175899],[.017,.198,0x094da3],[0,.198,0x296eb1]]
    bottleGeo=new T.LatheGeometry(rings.map(([r,h])=>new T.Vector2(r,h)),7)
    const colors=[]
    for(let j=0;j<bottleGeo.attributes.position.count;j++){
      const tint=new T.Color(rings[j%rings.length][2])
      colors.push(tint.r,tint.g,tint.b)
    }
    bottleGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  }
  k.addGeo(bottleGeo,steel,null,x,y,z,scale,scale,scale)
  label(k,ticket(id),x,y+.103*scale,z+.032*scale,.046*scale,.044*scale)
}

function drinkStand(k,x,rng,index){
  const color=[0x184e6f,0x813724,0x205139,0x264267][index]
  shade(k,x,0,.018,.72,.5)
  for(let a of [-1,1])for(let b of [-1,1]){
    k.box(x+a*.243,.351,.006+b*.19,.027,.702,.027,iron,steel)
    k.box(x+a*.243,.036,.006+b*.19,.036,.072,.036,0x242924)
  }
  k.box(x,.676,.009,.527,.038,.419,silver,steel)
  k.box(x,.231,.009,.505,.029,.396,iron,steel)
  crate(k,x,.246,.009,.441,.335,.283,color)
  crate(k,x,.695,.007,.505,.37,.142,0x303d40)
  for(let row=0;row<3;row++)for(let j=0;j<4;j++){
    if(row===1&&j===2||row===0&&j===0)continue
    const x0=x+(j-1.5)*.103+(rng()-.5)*.01,z0=.012+(row-1)*.106
    const scale=row===0?1.41:row===1?1.29:1.09
    bottle(k,x0,.768,z0,scale,j===1?15:14)
  }
  price(k,x+.073,.826,.203,0,rng)
}

function shelfBelow(k,index,rng){
  k.box(.224,.355,.086,1.789,.026,.331,0x564234)
  k.box(.224,.067,.086,1.789,.047,.326,0x393929)
  for(let n=0;n<4;n++){
    const x=-.468+.462*n
    crate(k,x,.091,.078,.391,.321,.239,[0x155645,0x1b3e6d,0x60382d,0x194b3a][(index+n)%4])
    if((n+index)%4===1||(n+index)%4===2){
      // A tilted pile faces passers-by. Its folded edge bears on the shelf
      // and the rear end rests on a pair of metal brackets.
      const tray=new Kit()
      tray.position.set(x,.496,.084)
      tray.rotation.x=1.052
      tray.box(0,-.008,0,.374,.016,.283,0x485052,steel)
      newspapers(tray,0,0,0,(n+index+1)%4,rng,.084+rng()*.021,.355,.273)
      k.add(tray)
      for(const s of [-1,1])k.box(x+.124*s,.463,.025,.019,.194,.021,silver,steel)
      k.box(x,.39,.209,.362,.028,.017,iron,steel)
    }else if((n+index)%4===3)newspapers(k,x,.368,.09,(n+index)%4,rng,.116+rng()*.139,.31,.249,true)
    else{
      k.box(x,.467,.102,.37,.198,.285,0xb59a72)
      label(k,carton(index),x,.464,.246,.367,.189)
    }
  }
  k.box(-.9,.369,.127,.366,.65,.188,0x303f45,steel)
  label(k,magazine((index*4+7)%20),-.9,.37,.223,.321,.429)
  drinkStand(k,index%2===0?-1.479:1.479,rng,index)
}

function stool(k,x,index,rng){
  const red=index===0?0xc44226:0x275585
  const stool=new Kit()
  stool.position.set(x,0,.018);stool.rotation.y=-.076
  shade(stool,0,0,0,.443,.445)
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      stool.beam(s*.161,.008,t*.161,s*.115,.392,t*.115,.045,.042,red)
      stool.box(s*.161,.015,t*.161,.047,.03,.049,0x472f22)
    }
    stool.box(s*.126,.297,0,.026,.036,.249,red)
    stool.box(0,.297,s*.126,.249,.036,.026,red)
    stool.box(s*.117,.363,0,.022,.06,.249,red)
    stool.box(0,.363,s*.117,.249,.06,.022,red)
  }
  stool.post(0,.404,0,.203,.036,red,paint,16,.98)
  stool.post(0,.422,0,.173,.006,0xc68959,paint,16)
  newspapers(stool,0,.425,0,index,rng,index===0?.135:.236,.282,.228,index===2)
  k.add(stool)
}

// The face seen first on approach has its own door, hinges, louvres, price
// stickers and the wire clips of the end rack.
function sides(k,index){
  for(const s of [-1,1]){
    k.box(s*1.177,.41,-.024,.009,.564,.318,0x353733)
    k.box(s*1.185,.41,-.024,.012,.549,.307,lacquer[index],steel)
    for(let j=0;j<6;j++)k.box(s*1.194,.219+j*.023,-.031,.011,.008,.189,iron,steel)
    k.box(s*1.199,.518,.096,.017,.096,.012,iron,steel)
    for(let y of [.209,.61])k.box(s*1.196,y,-.173,.017,.068,.018,silver,steel)
    const sticker=label(k,ticket(index%2?13:12),s*1.193,.543,-.035,.132,.096,s*pi/2)
    sticker.rotation.z=.093*s
    for(let j=0;j<3;j++){
      const y=.784+j*.422
      const strip=k.box(s*1.19,y,-.034,.051,.014,.331,iron,steel)
      strip.rotation.z=-s*.068
      k.box(s*1.209,y+.042,-.033,.007,.007,.341,silver,steel)
      for(let a of [-1,1])k.box(s*1.208,y+.023,-.033+a*.161,.006,.046,.008,silver,steel)
    }
  }
}

function stand(k,index,near,rng){
  const color=lacquer[index]
  k.box(0,1.17,-.21,2.32,2.296,.044,color,steel)
  k.box(0,.373,-.146,2.31,.709,.114,0x474b41)
  k.box(0,.737,.021,2.385,.049,.477,silver,steel)
  k.box(0,1.42,-.139,2.26,1.304,.124,0x343230)
  k.box(0,2.189,-.034,2.354,.243,.384,color)
  k.box(0,2.348,-.031,2.491,.081,.415,fascia[index])
  label(k,sign(index),0,2.19,.16,2.315,.224)
  label(k,poster(index),0,1.615,-.234,2.23,1.096,pi)
  for(const s of [-1,1]){
    k.box(s*1.145,1.193,-.037,.056,2.386,.378,color,steel)
    k.box(s*1.145,.036,-.032,.071,.072,.391,iron)
    if(near){
      k.box(s*1.125,1.364,.174,.028,1.374,.031,silver,steel)
      k.box(s*1.135,.381,.106,.065,.72,.214,color,steel)
      k.box(s*1.134,2.021,.188,.031,.081,.067,iron,steel)
      for(let j=0;j<3;j++)label(k,magazine((index*3+j*7+(s<0?6:0))%20),
        s*1.175,.988+j*.422,-.032,.308,.406,s*pi/2)
      for(let j=0;j<3;j++)k.box(s*1.178,.823+j*.422,-.033,.008,.013,.323,silver,steel)
    }
  }
  canopy(k,index,near)
  if(!near){
    label(k,poster(index),0,1.409,.124,2.21,1.263)
    return
  }
  shade(k,0,0,.003,2.96,.556)
  k.box(0,2.052,.024,2.326,.047,.374,iron,steel)
  k.box(0,2.025,.14,2.086,.029,.051,new T.Color(4.7,4.61,4.32))
  k.box(0,.739,.261,2.389,.033,.013,color,steel)
  k.box(0,.106,.057,2.259,.063,.066,iron)
  k.box(-.701,1.467,.061,.024,1.147,.274,color,steel)
  for(let x of [-.686,.221,1.127])k.box(x,.381,.123,.039,.68,.187,color,steel)
  periodicals(k,.21,.913,.131,1.769,9,5,rng,index)
  cards(k,index,rng)
  shelfBelow(k,index,rng)
  sides(k,index)
  for(let j=0;j<7;j++){
    const x=(j-3)*.318
    newspapers(k,x,.7615,.142,(j+index)%4,rng,.048+rng()*.084)
    if(j===2||j===6)price(k,x-.03,.761,.271,j===2?1:2,rng)
  }
  if(index===0||index===2)stool(k,1.455,index,rng)
}

function boxOfGoods(k,x,y,z,w,h,d,angle,id,sticker=true){
  const parcelBox=new Kit(),tape=[0xb2854f,0xd1a869,0xc2a15c][id%3]
  parcelBox.position.set(x,y,z)
  parcelBox.rotation.y=angle
  parcelBox.box(0,h/2,0,w,h,d,id%2?0xb38356:0xbd9264)
  for(let s of [-1,1]){
    label(parcelBox,carton(id),0,h/2,s*(d/2+.001),w-.002,h-.003,s>0?0:pi)
    label(parcelBox,carton(id),s*(w/2+.001),h/2,0,d-.002,h-.003,s*pi/2)
    parcelBox.box(s*(w/2+.002),h-.043,0,.003,.087,.049,tape,steel)
  }
  parcelBox.box(0,h+.001,0,w,.003,.049,tape,steel)
  parcelBox.box(0,h+.003,0,w-.003,.001,.002,0x694d31)
  if(sticker){
    const shipping=label(parcelBox,parcel(id%6),w*.2,h*.31,d/2+.002,.133,.088)
    shipping.rotation.z=angle*1.74
    label(parcelBox,parcel(id%6),-w*.23,h+.0015,d*.211,.14,.082,0,-pi/2)
  }
  k.add(parcelBox)
}

function handcart(k,index,near){
  const color=index?0x314b73:0x375542
  k.box(0,.181,0,.925,.055,.478,color,steel)
  k.box(0,.215,0,.919,.015,.466,0x867058)
  for(const a of [-1,1])for(const b of [-1,1]){
    k.line(a*.363,.078,b*.167,a*.363,.078,b*.214,.078,0x242320,paint,near?16:6)
    if(!near)continue
    k.line(a*.363,.078,b*.163,a*.363,.078,b*.218,.051,0x376485,steel,12)
    k.line(a*.363,.078,b*.211,a*.363,.078,b*.223,.034,iron,steel,12)
    k.line(a*.363,.078,b*.221,a*.363,.078,b*.229,.018,silver,steel,6)
    k.box(a*.363,.131,b*.162,.064,.11,.015,silver,steel)
    shade(k,a*.363,0,b*.187,.195,.157)
  }
  for(const b of [-1,1])k.line(-.391,.171,.19*b,-.586,.92,.19*b,.017,iron,steel)
  k.line(-.586,.92,-.19,-.586,.92,.19,.021,0x232521,paint)
  if(!near){
    k.box(0,.614,0,.829,.783,.421,0xae8057)
    return
  }
  shade(k,0,0,0,1.093,.553)
  k.line(-.482,.492,-.19,-.482,.492,.19,.009,silver,steel)
  for(let s of [-1,1]){
    k.box(0,.177,s*.241,.672,.023,.011,0x838477,steel)
    k.line(-.388,.171,s*.187,-.388,.171,s*.247,.031,silver,steel,10)
    k.line(-.585,.92,s*.16,-.585,.92,s*.193,.024,color,steel,10)
    k.line(-.206,.181,s*.203,-.47,.454,s*.19,.011,iron,steel)
  }
  if(index===0){
    boxOfGoods(k,-.185,.2225,0,.378,.319,.349,.023,1)
    boxOfGoods(k,.221,.2225,0,.393,.319,.397,-.023,4)
    boxOfGoods(k,.005,.5415,.009,.68,.278,.392,.044,0)
    boxOfGoods(k,-.092,.8195,-.006,.512,.226,.352,-.076,5)
    boxOfGoods(k,.738,0,-.021,.431,.342,.357,.093,7)
    shade(k,.738,0,-.021,.559,.508)
  }else{
    boxOfGoods(k,-.174,.2225,0,.422,.366,.376,.058,0)
    boxOfGoods(k,.24,.2225,.012,.359,.366,.327,-.048,3)
    boxOfGoods(k,.025,.5885,-.006,.746,.307,.381,-.04,2,false)
    boxOfGoods(k,-.14,.8955,.014,.468,.285,.401,.044,6)
    boxOfGoods(k,-.194,1.1805,.013,.426,.204,.339,-.034,4,false)
  }
  // Tied through the deck and over the tallest parcel.
  const top=index===0?1.052:1.391,x=index===0?-.144:-.179
  const rope=0x564226
  for(let s of [-1,1]){
    const path=index===0?
      [[.202,.23],[.82,s>0?.221:.204],[top,s>0?.183:.192]]:
      [[.202,.23],[1.181,s>0?.225:.197],[top,s>0?.19:.162]]
    for(let i=1;i<path.length;i++){
      const [y,a]=path[i-1],[Y,b]=path[i]
      k.line(x,y,s*a,x,Y,s*b,.0059,rope,paint,5)
      k.line(x+.01,y,s*a,x+.01,Y,s*b,.003,0x392416,paint,5)
    }
  }
  k.line(x,top,index?-.163:-.193,x,top,index?.19:.184,.0059,rope,paint,5)
  // A worn lashing hangs in loops from the folding push handle.
  for(let j=0;j<3;j++){
    const a=-.576+.005*j,b=.113+j*.009
    let last
    for(let i=0;i<=14;i++){
      const t=i*pi/7
      const p=[a+.032*Math.sin(t),.791+.013*j+(.151-.013*j)*Math.cos(t),
        b+.029*Math.sin(t)+j*.016*Math.sin(2*t)]
      if(last)k.beam(...last,...p,.005,.005,j===2?0x6f3323:rope)
      last=p
    }
  }
}

// A folding street parasol clamped to the magazine trolley. Its footprint
// is slightly elliptical to keep the valance behind the kerb, clear of buses.
function parasol(k,near){
  const u=-.171,z=.158,height=2.719
  const a=new Kit()
  a.position.set(u,height,z)
  a.rotation.z=.032
  const red=0x952125,cream=0xf1e3cc
  const pos=[],colors=[],indices=[]
  const panels=8,n=near?5:2,along=near?4:1
  const sx=.953,sz=.736
  const radius=t=>[sx*Math.cos(t),sz*Math.sin(t)]
  for(let i=0;i<panels;i++){
    const tint=new T.Color(i%2?red:cream)
    const [x1,z1]=radius((i-.5)*pi/4),[x2,z2]=radius((i+.5)*pi/4)
    const x=(x1+x2)/2,v=(z1+z2)/2
    const yaw=Math.atan2(z2-z1,x1-x2)
    const w=Math.hypot(x1-x2,z1-z2)
    for(let step=0;step<=n;step++)for(let m=0;m<=along;m++){
      const f=m/along,t=step/n,fold=4*t*(1-t)
      const sag=-.304*f**1.62-.024*f*fold
      pos.push((x1+(x2-x1)*t)*f,sag,(z1+(z2-z1)*t)*f)
      const light=(.74+.25*fold)*(1-.093*f)
      colors.push(tint.r*light,tint.g*light,tint.b*light)
      if(step<n&&m<along){
        const q=pos.length/3-1,b=q+along+1
        indices.push(q,b,q+1,q+1,b,b+1)
      }
    }
    a.box(x,-.379,v,w-.003,.128,.008,red).rotation.y=yaw
    if(!near)continue
    const [ax,ay]=trim(3)
    label(a,[ax+(i%2?8:513),ay,493,72],x+.005*Math.sin(yaw),-.385,v+.005*Math.cos(yaw),
      w*.945,.09,yaw)
    a.line(x1,-.309,z1,x2,-.309,z2,.011,cream)
    a.line(0,-.383,0,x1*.57,-.145,z1*.57,.008,silver,steel,5)
    a.line(0,-.04,0,x1*.57,-.147,z1*.57,.009,iron,steel,5)
    a.line(x1*.57,-.147,z1*.57,x1,-.316,z1,.009,iron,steel,5)
    a.line(x1,-.438,z1,x2,-.438,z2,.007,cream)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices);g.computeVertexNormals()
  a.addGeo(g,cloth,null,0,0,0)
  a.post(0,.021,0,.04,.081,red,paint,10,.61)
  a.post(0,-.37,0,.041,.101,cream,paint,8,.75)
  a.post(0,-.242,0,.019,.493,silver,steel,8)
  k.add(a)
  k.post(u,1.917,-.038,.024,.405,silver,steel)
  k.post(u,1.769,-.038,.048,.063,iron,steel)
  k.line(u,2.098,-.038,u+.014,2.262,z,.024,silver,steel)
  k.line(u-.042,2.105,-.038,u+.042,2.105,-.038,.037,iron,steel)
}

function rack(k,near,rng){
  const color=0x27473f
  parasol(k,near)
  k.box(0,.848,-.131,1.061,1.603,.07,color,steel)
  k.box(0,1.69,-.029,1.088,.104,.21,0x3e5450,steel)
  label(k,trim(3),0,1.686,.079,1.072,.079)
  for(let s of [-1,1]){
    k.box(s*.527,.822,-.009,.034,1.644,.037,silver,steel)
    k.box(s*.527,.035,.006,.054,.07,.464,iron)
    k.beam(s*.527,.047,.212,s*.527,.716,-.009,.022,.016,iron,steel)
  }
  if(!near){
    label(k,poster(3),0,1.17,.112,.975,.483)
    return
  }
  shade(k,0,0,.014,1.317,.512)
  label(k,poster(1),0,.874,-.168,1.023,.508,pi)
  k.box(0,.156,.042,1.047,.043,.339,silver,steel)
  for(let j=0;j<3;j++)newspapers(k,(j-1)*.326,.1775,.073,j,rng,.155+rng()*.078,.301,.238,true)
  periodicals(k,0,.428,.179,1.014,5,6,rng,7)
  price(k,.33,.471,.199,2,rng)
  boxOfGoods(k,-.847,0,.001,.426,.316,.357,-.062,1)
  newspapers(k,-.84,.316,.044,2,rng,.216,.315,.243,true)
  shade(k,-.845,0,0,.555,.484)
}

export function kiosk(ctx){
  const site=sites.get(ctx.i)
  if(!site||ctx.lod===2)return null
  prepare()
  const [side,kind,index]=site
  const k=new Kit(),near=ctx.lod===0,rng=random(3913+ctx.i*317)
  k.position.set(side*9.031,0,20.38)
  k.rotation.y=side*pi/2
  if(kind==='stall')stand(k,index,near,rng)
  else if(kind==='cart')handcart(k,index,near)
  else rack(k,near,rng)
  return k
}
