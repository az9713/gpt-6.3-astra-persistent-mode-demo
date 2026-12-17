import * as T from 'three'
import {Kit,paint,steel,material} from './mesh.js'
import {route,opening,clamp,random,smooth} from './route.js'
const tex=new T.TextureLoader()
function pbr(name,ns=.85){
 const load=(suffix='')=>{
  const t=tex.load(import.meta.env.BASE_URL+'ground/'+name+suffix+'.jpg')
  if(!suffix)t.colorSpace=T.SRGBColorSpace
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t
 }
 return material({map:load(),normalMap:load('_n'),normalScale:new T.Vector2(ns,ns),roughnessMap:load('_r'),roughness:1})
}
const road=pbr('bitumen',.58),clay=pbr('clay'),stone=pbr('stone'),concrete=pbr('concrete',.72)
// A tram's flangeway is only a few centimetres wide. Rasterising each metal
// strip as a separate triangle pair made it flicker in the middle distance.
// Integrate its exact lateral profile over the pixel footprint instead.
const trackBed=concrete.clone()
trackBed.onBeforeCompile=shader=>{
 shader.fragmentShader=`
  float railBand(float d,float halfWidth,float p){
    return clamp((halfWidth-d)/p+.5,0.,1.)-clamp((-halfWidth-d)/p+.5,0.,1.);
  }
 `+shader.fragmentShader.replace('#include <color_fragment>',`
  // Red/green hold the dirty cement tone. Blue carries the centreline
  // separation. UVs are metric road coordinates before the road is bent.
  diffuseColor.rgb*=vec3(vColor.rg,.863*vColor.g);
  float offsetFromTrack=abs(vMapUv.x*4.)-vColor.b;
  float pix=max(.0001,fwidth(offsetFromTrack));
  float dRail=abs(offsetFromTrack)-.5335;
  float bed=railBand(dRail,.126,pix);
  float slot=railBand(dRail,.074,pix);
  float crown=railBand(dRail-.024,.034,pix);
  float mottling=.79+.29*diffuseColor.r;
  diffuseColor.rgb=diffuseColor.rgb*(1.-bed)+mottling*(
    vec3(.124,.101,.077)*(bed-slot)+vec3(.019,.015,.013)*(slot-crown)+
    vec3(.64,.602,.55)*crown);
 `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
  roughnessFactor=mix(roughnessFactor,.32,crown);`)
 .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
  metalnessFactor=.68*crown;`)
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  normal=normalize(mix(normal,nonPerturbedNormal,.89*crown));`)
}
const ink=material({map:road.map,roughnessMap:road.roughnessMap,normalMap:road.normalMap,normalScale:new T.Vector2(.4,.4),color:new T.Color(7.5,7.5,7.5),polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
ink.userData.noShadow=true
ink.userData.railStencil=true
ink.onBeforeCompile=shader=>{
 shader.vertexShader='attribute vec2 railPosition; varying vec2 railCoord;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrailCoord=railPosition;')
 shader.fragmentShader='varying vec2 railCoord;\n'+shader.fragmentShader.replace('void main() {',`void main() {
   if(abs(abs(abs(railCoord.x)-railCoord.y)-.5335)<.103)discard;`)
}
const marking=0xffcf39,white=0xeee8db
import {junction} from './route.js'
export {junction}
const junctions=Array.from({length:100},(_,i)=>junction(i-15))
export function curb(s,side,x=10.5){
 const i=Math.floor(s/80),J=junctions[i+15]??junction(i)
 const d=Math.abs(s-J.s),w=side<0?J.a:J.b
 const drop=J.main?smooth(((i===24?4.10:2.48)-Math.abs(s-J.cross))/.77)*clamp(9.5-Math.abs(x),0,1):0
 return -.15*Math.max(drop,w<4?0:smooth((w-.45-d)/1.2))
}
export function groundY(s,x){
 if(Math.abs(x)>=8.5)return curb(s,Math.sign(x),x)
 if(Math.abs(x)>2.39&&Math.abs(x)<3.28&&Math.abs(s-route.stop(s)[0])<10)return 0
 return -.15
}
// Quad with repeating, metric UVs. Vertex colors capture wheel scour and dirt under curbs.
function strip(k,z0,z1,samples,xs,fn,mat,uw=4,vw=4,offset=0){
 const v=[],c=[],uv=[],idx=[]
 let color=new T.Color()
 for(let j=0;j<=samples;j++){
  let z=z0+(z1-z0)*j/samples
  for(let l=0;l<xs.length;l++){
   let [x,y,tint,mul=1]=fn(xs[l],z,l)
   v.push(x,y,z);color.set(tint).multiplyScalar(mul);c.push(color.r,color.g,color.b)
   uv.push(x/uw+offset,-z/vw)
   if(j&&l){let i=v.length/3-1,n=xs.length;idx.push(i-n-1,i-1,i,i-n-1,i,i-n)}
  }
 }
 const g=new T.BufferGeometry()
 for(const [key,ar,size] of [['position',v,3],['color',c,3],['uv',uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(ar,size))
 g.setIndex(idx);g.computeVertexNormals();k.add(new T.Mesh(g,mat))
}
function flat(k,x,y,z,w,d,tint,mat=ink,ang=0){
 const m=k.plane(x,y,z,w,d,tint,mat,ang,-Math.PI/2);return m
}
function grate(k,x,z,y,w,d,detail){
 flat(k,x,y+.002,z,w,d,0x373532,steel)
 for(let dx of [-1,1])k.box(x+dx*(w*.5-.019),y+.004,z,.035,.009,d,0x716858,steel)
 for(let dz of [-1,1])k.box(x,y+.004,z+dz*(d*.5-.018),w,.009,.033,0x665e54,steel)
 if(detail)for(let t=.067;t<d-.02;t+=.051)k.box(x,y+.004,z+t-d/2,w-.066,.009,.024,0x6d6454,steel)
}
function manhole(k,x,z,y,detail,scale=1){
 k.post(x,y+.001,z,.375*scale,.006,0x34322f,steel,detail?24:10)
 k.post(x,y+.004,z,.344*scale,.004,0x625d56,steel,detail?24:10)
 if(detail){
  k.post(x,y+.006,z,.31*scale,.003,0x524d45,steel,20)
  for(let j=-5;j<=5;j++){
   let l=Math.sqrt(.097-(.053*j)**2)*scale
   for(let d of [-1,1])k.box(x+j*.053*scale*(d<0),y+.008,z+j*.053*scale*(d>0),d>0?2*l:.011,.004,d<0?2*l:.011,0x736a5e,steel)
  }
  k.box(x,y+.012,z,.27,.008,.098,0x534d47,steel)
 }
}
function crossing(k,ctx,i){
 const {s,w,main,cross,sign}=junction(i),z=ctx.s-cross
 if(!main)return
 let stripe= i===24?6.8:3.45
 for(let j=-6;j<=6;j++)flat(k,j*1.105,-.146,z,.471,stripe,marking)
 // Edge reflectors on both sides of the yellow bars.
 for(let d of [-1,1])for(let j=-11;j<=11;j++){
  const x=j*.717
  if(Math.abs(Math.abs(x)-route.track(cross))<.62)continue
  flat(k,x,-.142,z+d*(stripe*.5+.157),.121,.082,white)
 }
 for(let side of [-1,1]){
  let x=side*8.98
  if(ctx.lod===0){
   // Cast tactile warning dots on colored cut granite
   let edge=i===24?9:4
   for(let j=-edge;j<=edge;j++){
    let zz=z+j*.35
    let y=groundY(ctx.s-zz,x)
    let tile=flat(k,x,y+.008,zz,.61,.344,0xe0b34d,paint)
    tile.rotation.order='ZXY';tile.rotation.z=side*Math.atan(.15)
    for(let u=0;u<8;u++)for(let v=0;v<4;v++){
     const dx=(u-3.5)*.074
     k.post(x+dx,y+.013+side*dx*.15,zz+(v-1.5)*.08,.022,.012,0xe8be5d,paint,5,.75)
    }
   }
  }
  flat(k,side*5.68,-.145,z-side*(i===24?4.75:3.02),4.45,.32,white)
 }
 if(w>5&&Math.abs(s-route.stop(s)[0])>12){
  // Fit a yellow box junction between the kerbs.
  let a=8.2,b=w-1
  for(let d of [-1,1]){
   flat(k,d*a,-.146,ctx.s-s,.126,2*b,marking)
   flat(k,0,-.146,ctx.s-s+d*b,2*a,.126,marking)
   for(let t=-12;t<=12;t+=3){
    let lo=Math.max(-a,t-b),hi=Math.min(a,t+b)
    if(hi-lo<.1)continue
    let x=(lo+hi)/2
    flat(k,x,-.145,ctx.s-s+(x-t)*d,.115,Math.SQRT2*(hi-lo),marking,d*Math.PI/4)
   }
  }
 }
}
function directionArrow(k,x,z,dir){
 flat(k,x,-.145,z,.18,3.2,white)
 for(const dx of [-1,1])flat(k,x+.26*dx,-.145,z+.99*dir,.18,1.37,white,-dir*dx*.42)
}
export function ground(ctx){
 const {i,s,lod}=ctx,k=new Kit(),near=lod===0,rng=random(17341*i+793)
 const marks=[0,.7,1.2,2.1,2.98,3.18,3.42,3.95,4.67,5.62,5.98,6.35,7.2,7.86,8.24,8.5,9,13,22,40,80,145]
 const polish=[1,.91,1,.9,1,.98,.94,.68,1,.72,.92,.7,.96,.69,.63,.34,.63,.87,.75,.91,.82,.87]
 let lanes=[...marks.slice(1).reverse().map(x=>-x),...marks]
 strip(k,-40,40,near?80:20,lanes,(x,z,l)=>[x,-.151,0xffffff,polish[Math.abs(l-marks.length+1)]*(.89+rng()*.18)],road,8,8)
 if(lod===2)return k
 strip(k,-40,40,80,[-3.15,-3.05,-2.5,-1.5,-.08,0,.08,1.5,2.5,3.05,3.15],
  (x,z)=>[x,-.149,0xd3c9bc,(.82+.15*rng())*(Math.abs(x)>3.1||x===0?.43:1)],concrete,4,4)
 const bed=k.children.at(-1)
 bed.material=trackBed
 const pos=bed.geometry.attributes.position,info=bed.geometry.attributes.color
 for(let n=0;n<pos.count;n++)info.setZ(n,route.track(s-pos.getZ(n)))
 for(let side of [-1,1]){
  let border=side===1?[8.5,8.57,8.76,8.9,9.2,9.8,10.5,11.25,11.8,12.4,13.5]:[-13.5,-12.4,-11.8,-11.25,-10.5,-9.8,-9.2,-8.9,-8.76,-8.57,-8.5]
  const gray=i>=47||i===24||i===18
  let left=opening(i,side),right=opening(i-1,side)
  let start=left>=4?-40+left-1.65:-40,end=right>=4?40-right+1.65:40
  strip(k,start,end,near?216:80,border,(x,z)=>{
   let d=Math.abs(x)
   return [x,curb(s-z,side,x),0xffffff,(.9+.17*rng())*(d>11?clamp((13.66-d)*.5,.27,1):d<8.9?.72:1)]
  },gray?stone:clay,4.8,9.6)
  // Close the edge on the street-facing side; avoid visible cracks between stones.
  for(let z=start;z<end-.005;z+=1){
   const d=Math.min(end-z,1),a=curb(s-z,side,8.55),b=curb(s-z-d,side,8.55)
   let m=k.box(8.575*side,(a+b)/2-.077,z+d/2,.196,.16,d+.002,0xd0cbc2,concrete)
   m.rotation.x=-Math.atan((b-a)/d)
   flat(k,side*8.355,-.147,z+d/2,.24,d-.015,0x9f998e,concrete)
  }
  for(let z=-40;z<40;z+=.5){
   let Z=z+.25,ad=s-Z,J=junction(Math.floor(ad/80))
   if(Math.abs(ad-J.s)<(side===1?J.b:J.a)-.4)continue
   for(let x of [8.17,7.98])flat(k,side*x,-.145,Z,.086,.504,marking)
  }
  for(let z=-35;z<35;z+=5){
   const J=junction(i+(z>0?-1:0))
   if(J.main&&(Math.abs(z)>28||Math.abs(s-z-J.cross)<4.6))continue
   if(i%3===(side>0?2:1)&&Math.abs(z-4)<=9)continue
   flat(k,side*6.04,-.145,z,.112,2.15,white)
  }
  if(i%3===(side>0?2:1)){
   for(let z=-4;z<=12;z+=2)flat(k,side*6.04,-.145,z,.106,1.06,white)
   for(const z of [-5,13])for(const x of [6.41,7.48])flat(k,side*x,-.145,z,.69,.10,white)
  }
  for(let z=-37.5;z<40;z+=5){
   const J=junction(i+(z>0?-1:0))
   if(J.main&&(Math.abs(s-z-J.cross)<5.68||Math.abs(z)>40-J.w-1.8))continue
   flat(k,side*3.19,-.146,z,.092,4.45,white)
  }
  directionArrow(k,side*4.67,side*17,side)
  if(i%2===0)directionArrow(k,side*7.04,-side*14,side)
  for(let j of [-1,1]){
    manhole(k,(4.13+rng()*3.2)*side,15*j+rng()*7,-.149,near)
    if(near){
     // Keep the entire utility group on level paving, including the two
     // small covers 2.43 m beyond its centre at wide side streets.
     let t=Math.min(20*j+rng()*6,40-right-2.7)
     manhole(k,(9.3+rng()*1.9)*side,t,0,true,.86)
     for(let h=0;h<2;h++){
      let x=(9.28+.5*h)*side
      flat(k,x,.003,t+2,.49,.86,0x3a3936,steel)
      flat(k,x,.006,t+2,.45,.82,0x837d73,steel)
      for(let a=0;a<9;a++)flat(k,x,.009,t+1.64+a*.09,.34,.012,0x484840,steel)
     }
    }
  }
  for(let z=-27;z<30;z+=11)grate(k,side*8.28,z,-.145,.37,.68,near)
 }
 crossing(k,ctx,i)
 return k
}
