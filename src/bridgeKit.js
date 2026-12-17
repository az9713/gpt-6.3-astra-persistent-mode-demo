// Exterior details shared by the pedestrian bridges and the road viaduct.
// All surfaces are generated locally. Distances, including UV repeats, are metres.
import * as T from 'three'
import {material,steel} from './mesh.js'
import {archMaterials,randomStream} from './archSurfaces.js'

function canvas(w,h){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 return c.getContext('2d')
}
function texture(c){
 const map=new T.CanvasTexture(c.canvas)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 return map
}

// Vertical run-off deposits from the expansion joints and darker splashes
// at pavement level. Bake some occlusion into the sides of slender beams.
let concrete
export function render(){
 if(!concrete){
   const source=archMaterials().plaster
   const c=canvas(source.map.image.width,source.map.image.height)
   c.drawImage(source.map.image,0,0)
   c.fillStyle='#dddcd53d';c.fillRect(0,0,c.canvas.width,c.canvas.height)
   concrete=source.clone()
   const map=texture(c)
   map.wrapS=map.wrapT=T.RepeatWrapping
   concrete.map=map;concrete.bumpScale=.005
   concrete.name='Bridge / concrete'
 }
 return concrete
}
const forms=new Map()
function stain(g,kind){
 const {normal:n,position:p,uv}=g.attributes
 const col=new Float32Array(p.count*3)
 for(let i=0;i<p.count;i++){
   const v=uv.getY(i),x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   let a=.97
   if(n.getY(i)<-.5)a=.65
   else if(Math.abs(n.getY(i))<.5){
     a=kind==='pier'? .88-.58*Math.exp(-14*v)-.38*Math.exp(-12*(1-v)) :
       .95-.25*Math.exp(-9*v)-.13*Math.exp(-9*(1-v))
     a-=.028*Math.sin(x*3.49+y+z)
   }
   col.set([a,a,a*.985],i*3)
 }
 g.setAttribute('color',new T.BufferAttribute(col,3))
 return g
}
export function block(k,x,y,z,w,h,d,tint){
 const key=[w,h,d].join(',')
 let geo=forms.get(key)
 if(!geo){
   geo=stain(new T.BoxGeometry(w,h,d,1,h>1.4?4:h>.24?3:1,1),'slab')
   const {normal:n,uv}=geo.attributes
   for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*(Math.abs(n.getX(j))>.5?d:w)/4.3,
     uv.getY(j)*(Math.abs(n.getY(j))>.5?d:h)/3.9)
   forms.set(key,geo)
 }
 return k.addGeo(geo,render(),tint,x,y,z)
}
export function pillar(k,x,z,r,h,tint,seg=18){
 const key='p'+[r,h,seg].join(',')
 let geo=forms.get(key)
 if(!geo){
   geo=stain(new T.CylinderGeometry(r,r,h+.225,seg,8),'pier')
   const uv=geo.attributes.uv
   for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*Math.ceil(r*2),uv.getY(j)*h/3.95)
   forms.set(key,geo)
 }
 k.addGeo(geo,render(),tint,x,(h-.225)*.5,z)
}

// Dark bleeds from fasteners and the free edge. The height of each stain
// follows the actual thickness of its beam, even on a curved section.
let runoff
export function leaks(k,x,y,z,w,h,yaw=0){
 if(!runoff){
   const c=canvas(512,128),r=randomStream(550)
   const streak=(a,b,width,deep,ink)=>{
     const g=c.createLinearGradient(a,b,a,b+deep)
     g.addColorStop(0,ink);g.addColorStop(1,'#57463700')
     c.fillStyle=g;c.fillRect(a,b,width,deep)
   }
   streak(0,0,512,12,'#28252296')
   for(let n=0;n<28;n++){
    const x=r()*512,s=r()**2
    for(let j=0;j<18;j++){
     streak(x+(r()-.5)*25,0,.35+r()*3.95,18+r()*99*s,'#45372335')
     streak(x+(r()-.5)*36,128,.18+r()*5.91,-5-r()*36*s,'#3f3a3722')
    }
   }
   for(let i=0;i<5200;i++){
    c.fillStyle=r()<.2?'#0806056d':'#70594645'
    c.fillRect(r()*512,r()**2*128,.2+r(),.3+1.5*r())
   }
   runoff=material({map:texture(c),transparent:true,depthWrite:false,roughness:.96,
     polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 }
 k.plane(x,y,z,w,h,0xffffff,runoff,yaw)
}

// A small set of original enamel and printed notices. The blue plates are
// wayfinding aids, the yellow sheets are attached to the bamboo hoardings.
const signs=new Map()
export function notice(k,id,x,y,z,w,h,yaw=0){
 let sign=signs.get(id)
 if(!sign){
   const specs={
    lift:['#14445d','#ecf4ea','升降機','LIFT'],
    work:['#ecc84d','#342b25','上有工程　小心墮物','CAUTION   •   WORKS ABOVE'],
    repair:['#234d45','#f3ece1','外牆維修工程','BUILDING REPAIRS'],
    ring:['#285547','#f1ebdc','怡和街行人天橋','YEE WO STREET FOOTBRIDGE'],
    canal:['#215579','#fffefa','堅拿道天橋','CANAL ROAD FLYOVER']
   }
   const [bg,ink,tc,en]=specs[id]
   const g=canvas(640,194)
   g.fillStyle=bg;g.fillRect(0,0,640,194)
   g.lineWidth=4;g.strokeStyle=ink;g.strokeRect(7,7,626,180)
   g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle'
   g.font='bold 82px "Microsoft JhengHei",sans-serif';g.fillText(tc,320,68,559)
   g.font='bold 45px Arial,sans-serif';g.fillText(en,320,146,568)
   sign=material({map:texture(g),roughness:.46})
   signs.set(id,sign)
 }
 k.plane(x,y,z,w,h,0xffffff,sign,yaw)
}

// Vertical good-wish slips for the small roadside offerings tables. One
// texture holds all three designs and the narrow gold paper borders.
let slips
export function offering(k,id,x){
 if(!slips){
  const g=canvas(720,504),r=randomStream(4561)
  for(let i=0;i<3;i++){
   g.save();g.translate(i*240,0)
   const wishes=['風調雨順','出入平安','萬事如意']
   const ink=i===1?'#ffc449':'#ecd17e'
   const grad=g.createLinearGradient(0,0,238,503)
   grad.addColorStop(0,'#853729');grad.addColorStop(.43,'#d13c22');grad.addColorStop(1,'#7b291d')
   g.fillStyle=grad;g.fillRect(0,0,240,504)
   g.strokeStyle=ink;g.lineWidth=3
   g.strokeRect(5,5,230,494);g.strokeRect(13,13,214,478)
   g.fillStyle=ink
   for(const x of [30,210])for(const y of [31,473]){
     g.beginPath();g.arc(x,y,9,0,Math.PI*2);g.fill()
   }
   for(let j=0;j<24;j++)for(const x of [28,212]){
    g.save();g.translate(x,j*17.2+55);g.rotate(Math.PI*.25)
    g.fillRect(-4,-4,8,8);g.restore()
   }
   g.textAlign='center';g.textBaseline='middle'
   g.font='bold 93px DFKai-SB, KaiTi, "Microsoft JhengHei",serif'
   for(let j=0;j<4;j++){
    const txt=wishes[i][j],y=94+j*107
    g.fillStyle='#571e10';g.fillText(txt,124,y+5,142)
    g.fillStyle=ink;g.fillText(txt,120,y,142)
   }
   for(let j=0;j<450;j++){
    g.fillStyle=r()<.5?'#ffedbd3f':'#591c1446'
    g.fillRect(r()*237,r()*500,.3+r()*3,.3+r()*4)
   }
   g.restore()
  }
  slips=material({map:texture(g),roughness:.43,metalness:.11})
 }
 const geo=new T.PlaneGeometry(.427,.921)
 const uv=geo.attributes.uv
 for(let j=0;j<uv.count;j++)uv.setX(j,(uv.getX(j)*.983+id+.008)*.3333333)
 k.addGeo(geo,slips,0xffffff,x,1.597,.054)
}

let paper
export function wrap(k,x,z,r,y,h,rotation){
 if(!paper){
   // A cut-paper peony pattern around the piers below Canal Road.
   const g=canvas(1216,448),random=randomStream(113)
   const gold='#fae5a4',warm='#eead53'
   const bg=g.createLinearGradient(0,0,0,448)
   bg.addColorStop(0,'#641d28');bg.addColorStop(.4,'#b62629');bg.addColorStop(.7,'#9a1828');bg.addColorStop(1,'#6c181e')
   g.fillStyle=bg;g.fillRect(0,0,1216,448)
   for(let i=0;i<210;i++){
     g.fillStyle='rgba(40,16,12,'+random()*.21+')';g.fillRect(random()*1216,0,.35+4*random(),448)
   }
   for(let x=0;x<=1216;x+=304){
    g.save();g.translate(x,191)
    for(let j=0;j<8;j++){
      g.rotate(Math.PI/4)
      g.beginPath();g.moveTo(0,-22)
      g.bezierCurveTo(-37,-65,-64,-136,-13,-117)
      g.quadraticCurveTo(0,-150,13,-117)
      g.bezierCurveTo(64,-136,37,-65,0,-22)
      g.lineWidth=4.2;g.strokeStyle=warm;g.stroke()
      g.beginPath();g.moveTo(0,-35);g.lineTo(14,-91);g.lineTo(0,-79);g.lineTo(-14,-91);g.closePath()
      g.fillStyle=gold;g.fill()
    }
    g.beginPath();g.arc(0,0,16,0,Math.PI*2)
    g.fill()
    g.restore();g.fillStyle=gold
    g.textAlign='center';g.font='bold 36px "Microsoft JhengHei",sans-serif'
    g.fillText('銅  鑼  灣',x,375)
    g.font='21px Arial,sans-serif';g.fillText('CAUSEWAY BAY',x,409)
    g.save();g.translate(x+152,197);g.rotate(Math.PI/4)
    g.lineWidth=2;g.strokeStyle=gold;g.strokeRect(-18,-18,36,36);g.fillRect(-12,-12,24,24)
    g.restore()
   }
   for(let y of [5,12,428,435])g.fillRect(0,y,1216,3)
   paper=material({map:texture(g),roughness:.52})
 }
 k.addGeo(new T.CylinderGeometry(r,r,h,32,1,true),paper,0xffffff,x,y,z).rotation.y=rotation
 for(const d of [-1,1])k.post(x,y+d*h/2,z,r+.031,.048,0x8a806e,steel,32)
}

