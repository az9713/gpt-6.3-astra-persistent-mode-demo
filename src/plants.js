import {archMaterials} from './archSurfaces.js'
import * as T from 'three'
import {Kit,material,steel,paint} from './mesh.js'
import {random,vergeTree} from './route.js'
let foliage,bark,turf
const windClock={value:0}
export function updateLeaves(t){windClock.value=t}
function init(){
 if(foliage)return
 const c=document.createElement('canvas');c.width=c.height=512
 const g=c.getContext('2d'),rnd=random(70121)
 // Branchlets with distinct tapered leaves and glints along bent midribs.
 function spray(x,y,angle,length,depth){
  let tx=x+length*Math.cos(angle),ty=y+length*Math.sin(angle)
  g.strokeStyle=['#8a8e4b','#887a4e','#5b5837','#57563d'][depth];g.lineWidth=depth+1
  g.beginPath();g.moveTo(x,y);g.lineTo(tx,ty);g.stroke()
  if(depth>0){
   for(let j=-1;j<=1;j++)spray(tx,ty,angle+j*(.57+rnd()*.32)+rnd()*.42-.21,length*(.49+rnd()*.37),depth-1)
   return
  }
  for(let j=0;j<12;j++){
   let l=10+rnd()*22,w=l*(.24+.23*rnd()),f=rnd()
   g.save();g.translate(x+(tx-x)*f,y+(ty-y)*f);g.rotate(angle+(-1)**j*(.28+rnd()*1.22))
   const light=19+35*rnd()
   g.fillStyle='hsl('+(75+38*rnd())+' 45% '+light+'%)'
   g.beginPath();g.moveTo(0,0);g.bezierCurveTo(.1*l,-w,.79*l,-w,l,0);g.bezierCurveTo(.74*l,.55*w,.21*l,.71*w,0,0);g.fill()
   g.fillStyle='rgba(21,50,20,.25)';g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(.46*l,.71*w,l,0);g.fill()
   g.restore()
  }
 }
 for(let i=0;i<7;i++)spray(256,256,2*Math.PI*i/7,79+rnd()*22,3)
 const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace
 foliage=material({map:m,side:T.DoubleSide,alphaTest:.41,roughness:.89})
 foliage.alphaToCoverage=true
 foliage.onBeforeCompile=shader=>{
  shader.uniforms.windClock=windClock
  // Batched positions are in world space. Bend a branch as a unit and
  // overlay a quicker flutter near the perimeter of each leaf cluster.
  shader.vertexShader='uniform float windClock;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float wind=windClock*.91-dot(position.xz,vec2(.38,.24));
   float gust=sin(wind)+.27*sin(wind*2.21+position.y*.79);
   float ripple=sin(4.29*wind+dot(position,vec3(3.46,1.27,2.97)))*length(uv-.5);
   transformed+=smoothstep(1.,6.3,position.y)*(vec3(.033,.006,.019)*gust+vec3(.017,.022,-.012)*ripple);`)
  // Keep the broad lobe of a leaf cluster on both faces. A weak
  // transmission approximation keeps back-lit foliage from going black.
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    normal=normalize(normal*faceDirection+vec3(0.,.18,0.));`)
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     totalEmissiveRadiance+=diffuseColor.rgb*.083;`)
 }
 const c2=document.createElement('canvas');c2.width=c2.height=512
 const b=c2.getContext('2d')
 b.fillStyle='#796856';b.fillRect(0,0,512,512)
 for(let i=0;i<25000;i++){
   let x=rnd()*512,y=rnd()*512
   b.fillStyle=rnd()<.56?'rgba(62,50,34,.27)':'rgba(193,185,153,.29)'
   b.fillRect(x,y,.7+rnd()*4,rnd()**3*31)
 }
 const t=new T.CanvasTexture(c2);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping
 bark=material({map:t,bumpMap:t,bumpScale:.017,roughness:1})
 turf=material({map:t,roughness:.94})
}
function crowns(k,clusters,rng,lod){
 let positions=[],normals=[],uv=[],colors=[],ids=[]
 for(let [cx,cy,cz,r,intensity] of clusters){
  let count=lod===0?20:lod===1?7:4
  for(let i=0;i<count;i++){
   let a=rng()*Math.PI*2,e=rng()*1.91-.88
   let w=r*(.74+rng()*.56)*(lod===0?1:1.37)
   let f=i/count
   let x=cx+Math.sin(a)*Math.cos(e)*f*r,y=cy+Math.sin(e)*f*r*.76,z=cz+Math.cos(a)*Math.cos(e)*f*r
   let base=positions.length/3
   let az=a+rng()-.5,el=e+.42
   let cs=Math.cos(az),sn=Math.sin(az),co=Math.cos(el),si=Math.sin(el)
   const val=(.50+rng()*.52+e*.24)*intensity
   for(let j=0;j<4;j++){
    let u=j%2,v=j>>1,xx=(u-.5)*w,yy=(v-.5)*w
    positions.push(x+cs*xx-sn*si*yy,y+co*yy,z-sn*xx-cs*si*yy)
    normals.push(sn*co+cs*(u-.5),si*.67+.39+(v-.5)*.78,cs*co-sn*(u-.5))
    uv.push(u,v);colors.push(val*.62,val*.78,val*.82)
   }
   ids.push(base,base+1,base+2,base+1,base+3,base+2)
  }
 }
 const geo=new T.BufferGeometry()
 for(let [key,ar,count] of [['position',positions,3],['normal',normals,3],['uv',uv,2],['color',colors,3]])geo.setAttribute(key,new T.Float32BufferAttribute(ar,count))
 geo.setIndex(ids)
 k.add(new T.Mesh(geo,foliage))
}
export function tree(k,x,z,h,seed,lod,y=0){
 init()
 const rng=random(seed),clusters=[]
 let radius=h*(.014+rng()*.012)
 let tx=x+(rng()-.5)*.124*h,tz=z+(rng()-.5)*.124*h
 let branch=(a,b,r,ratio,seg=6)=>k.line(...a,...b,r,0xd9d6c9,bark,lod===0?seg:5,ratio)
 let base=[x,y,z],crotch=[tx,y+(.226+rng()*.154)*h,tz]
 branch(base,crotch,radius, .74,10)
 for(let i=0;i<6&&lod===0;i++){
   let a=Math.PI*i/3+rng()*.3
   branch([x+.54*Math.cos(a),y-.061,z+.54*Math.sin(a)],[x,y+radius*2.2,z],radius*.39,1.02)
 }
 const branches=lod<2?7:4
 for(let i=0;i<branches;i++){
   let a=6.28*i/branches+rng()*.57,L=(.18+.113*rng())*h
   let xx=Math.cos(a)*L,zz=Math.sin(a)*L
   let q=[tx+.43*xx,y+(.41+.22*rng())*h,tz+.43*zz]
   let elbow=[tx+.18*xx+.13*zz,(q[1]+crotch[1])*.5,tz+.16*zz-.083*xx]
   if(lod===0){
    branch(crotch,elbow,.53*radius,.79)
    branch(elbow,q,.415*radius,.73)
   }else branch(crotch,q,.46*radius,.65)
   for(let j=0;j<(lod!==2?3:2);j++){
    let f=.60+.53*rng(),X=tx+xx*f-zz*(j-1)*.45,Z=tz+zz*f+xx*(j-1)*.45
    const b=[X,y+h*(.61+rng()*.22),Z]
    if(lod!==2)branch(q,b,.205*radius,.31,5)
    clusters.push([...b,h*(.115+.067*rng())*(lod===2?1.6:1),.67+rng()*.36])
   }
 }
 clusters.push([tx,y+.876*h,tz,.199*h,1.04],[tx,y+.711*h,tz,.185*h,.66])
 crowns(k,clusters,random(seed+77),lod)
}
function hedge(k,x,z,length,lod,seed){
 const rng=random(seed)
 k.box(x,.204,z,1.16,.408,length,0xbeb3a0)
 k.box(x,.403,z,1,.045,length-.22,0x393527)
 const clusters=[]
 for(let i=0;i<length;i+=.46)clusters.push([x+rng()*.24-.12,.788+rng()*.135,z-length/2+i,.776,.65+rng()*.41])
 crowns(k,clusters,rng,lod)
}
function park(k,ctx,square){
 const {i,lod}=ctx
 const r=random(4091+i)
 k.box(64,-.09,0,102,.18,80,0x88ba5d,turf)
 if(!square){
  k.box(20,-.015,0,3.71,.051,80,0xc2b6a4)
  k.box(39,.005,0,25.2,.034,78,0x438574)
  k.box(39,.037,0,11,.012,75,0x488395)
  for(let j=0;j<3;j++){
   const z=j*25-25
   for(let b of [-1,1]){
    k.box(39,.05,z+b*11.4,10.8,.02,.096,0xe2e2db)
    k.box(39+b*5.4,.05,z,.096,.02,22.8,0xe2e2db)
   }
   k.box(39,.546,z,10.82,.97,.018,0x3e5347)
   if(lod<2)for(let x of [25.5,52.6]){
    for(let d=-12;d<12;d+=5)k.post(x,2.04,z+d,.049,4.08,0x2b5040,steel)
    for(let h of [.15,2.15,4.08])k.box(x,h,z,.055,.063,25,0x2b5040)
    if(lod===0)for(let d=-12;d<13;d+=.14)k.box(x,2.04,z+d,.008,4.08,.013,0x456653)
   }
   k.box(39,1.046,z,10.82,.048,.045,0xeeeeee)
  }
 }
 let gap=square?14:i===18?7:1
 for(let d of [-1,1]){
  let len=40-gap
  if(square){
   k.box(29,.009,0,31,.03,79.9,0xbeb6ab)
   k.box(32,.11,d*21,13,.21,20,0x988a7b)
   k.box(32,.223,d*21,12.3,.021,19.5,0x68a0a0,glassy())
   for(let j=0;j<5;j++)k.post(32,.274,d*(14+j*3),.18,.099,0x948778,steel)
  }
  if(lod<2){
   hedge(k,14.26,d*(gap+len/2),len,lod,i*788+75*d)
   if(!square){
    for(let j=gap;j<39.95;j+=1.75)k.post(15,.915,j*d,.032,1.83,0x255249,steel)
    k.box(15,1.826,d*(gap+len/2),.065,.057,len,0x245747)
    if(lod===0)for(let j=gap;j<39.95;j+=.16)k.box(15,1.19,j*d,.026,1.22,.029,0x385f53)
   }
  }
  if(!square)for(let j=0;j<3;j++)tree(k,17.2+r()*1.1,d*(gap+4+j*len/3),8.3+r()*9.2,i*251+j*71+d,lod)
  if(i===18||square){
   k.box(15.5,.014,0,5,.042,gap*2,0xc8c0b2)
   if(lod<2)for(let x of [19,23]){
    let z=d*(gap+4.5)
    for(let a of [-1,1])k.box(x,.27,z+a, .35,.54,.15,0x47534a)
    for(let j=0;j<4;j++)k.box(x+.119*j-.18,.57,z,.103,.063,2.26,0x805233)
    for(let j=0;j<3;j++)k.box(x+.26,.697+.136*j,z,.064,.116,2.26,0x92613b)
    for(let a of [-1,1])k.box(x+.28,.736,z+a,.069,.55,.082,0x454e46)
   }
   k.box(16,1.32,gap*d,.82,2.64,.82,0xbbaf9b)
   k.box(16,2.68,gap*d,.96,.17,.96,0xd6ccbb)
  }
 }
 if(square)for(let j=0;j<6;j++)tree(k,18,-34+j*13,9+r()*4,759+j,lod)
 else for(let j=0;j<6;j++)tree(k,22.5+r()*4.1,j*13-34,11+r()*7,71*i+j,Math.max(lod,1))
 for(let j=0;j<7;j++){
  tree(k,51+r()*12,j*11-34,15+r()*8,811*i+j,2)
  const h=38+r()*84
  let g=new T.BoxGeometry(1,1,1),u=g.attributes.uv
  for(let v=0;v<u.count;v++)u.setXY(v,u.getX(v),u.getY(v)*Math.round(h/23.8))
  let m=archMaterials(),x=113+r()*21
  let mat=[m.home,m.office,m.old][Math.floor(r()*3)]
  k.addGeo(g,mat,[0xd6bcb2,0xc5cdc9,0xb6c0c8,0xe5e1dc][Math.floor(r()*4)],x,h*.5,j*12-36,19,h,11.85)
  k.box(x,h+.6,j*12-36,12,1.2,8,0x949aa0)
  k.box(x+1,h+3.1,j*12-36,6,4,5,0x8e948c)
 }
}
let poolMaterial
function glassy(){return poolMaterial??=material({roughness:.12,metalness:.36})}
export function plants(ctx){
 init()
 const {i,lod,special}=ctx,k=new Kit()
 if(i===38&&lod!==2){
  k.box(-12.56,.016,33.3,.78,.032,1.41,0x60574b)
  tree(k,-12.56,33.3,7.35,1298,lod)
 }
 for(let {feature} of special){
  if(feature==='park'||feature==='square')park(k,ctx,feature==='square')
  if(feature==='playground'){
   k.box(-53,-.06,0,80,.12,80,0x476e5b)
   for(let j=-4;j<5;j++){
    k.post(-14.22,3.6,j*10,.077,7.2,0x377471,steel)
    if(j%2===1||j%2===-1)tree(k,-16,j*9,11,j*81,lod)
   }
   for(let j of [1.44,3.6,7.2])k.box(-14.22,j,0,.065,.051,80,0x377471)
   if(lod===0)for(let j=-40;j<40;j+=.208)k.box(-14.22,3.6,j,.012,7.18,.016,0x366662)
   for(let j=0;j<6;j++)tree(k,-49,j*13-32,17,j*77,2)
  }
 }
 if(lod<2)for(let side of [-1,1]){
  if(special.some(obj=>obj.side===side))continue
  if(vergeTree(i,side)){
   k.box(side*9.147,.032,-1.368,.93,.064,1.43,0x595047)
   tree(k,side*9.147,-1.368,i>=48?7.56:6.72,i*939+side,lod)
  }
 }
 return k.children.length?k:null
}
