import * as T from 'three'
import {Kit,material,steel,paint,glaze} from './mesh.js'
import {plate} from './signs.js'
import {archMaterials,randomStream} from './archSurfaces.js'
import {bridges} from './route.js'
import {block,pillar,leaks,notice,wrap,render,offering} from './bridgeKit.js'
const pi=Math.PI
const bulb=material({emissive:0xfff1cd,emissiveIntensity:1.48})
// Portal local +Z faces the pavement. Tiled walls, map and ticket equipment
// continue into a shadowed vestibule; this is an exterior walking tour.
export function portal(side,z,width,stationIndex,lod){
 const k=new Kit(),w=width*.5
 k.position.set(13.27*side,0,z)
 k.rotation.y=-side*pi*.5; k.scale.set(1,.946,.68)
 const tile=[0xc04925,0x418b75,0x947e51,0x264c87,0x527996,0x2f6592,0xa83228][stationIndex]
 const texture=archMaterials().tile
 k.box(0,3.785,0,width,1.43,.46,tile,texture)
 k.box(0,3.624,.245,Math.min(4.34,width-.33),.987,.175,0x1b2636,steel)
 plate(k,'mtr'+stationIndex,0,3.624,.34,Math.min(4.29,width-.39),.91)
 k.box(0,3.03,.005,width,.195,.536,0x62696a,steel)
 k.box(0,1.45,-3.64,width,2.94,.28,0x16191c)
 k.box(0,.028,-1.762,width,.043,3.62,0x766e63)
 k.box(0,2.911,-1.73,width,.077,3.5,0x514a3d)
 for(let d of [-1,1]){
  k.box(d*(w-.244),1.54,-1.71,.488,3.08,3.89,tile,texture)
  k.box(d*(w-.506),.91,-1.614,.034,.097,3.406,0xacaeac,steel)
  k.box(d*(w-.44),1.49,.248,.023,2.82,.036,0xc4bdb0,steel)
 }
 if(!lod){
  for(let j=0;j<4;j++)k.box(0,2.858,-.416-j*.826,width*.67,.041,.086,0xffffee,bulb)
  for(let d of [-1,1]){
   k.box(d*(w-.754),.516,-2.12,.198,.996,2.37,0x535657,steel)
   k.box(d*(w-.754),1.027,-2.12,.174,.052,2.416,0x161e22)
   k.box(d*(w-.754),.748,-.921,.107,.088,.018,0x55af65)
  }
  for(let j=0;j<9;j++)k.box(0,.056,-.5-j*.295,width-1.5,.009,.025,0xd4c8a6)
  plate(k,'trainMap',0,1.58,-3.474,1.293,1.353)
  plate(k,'mtr'+stationIndex,0,2.594,-3.459,2.134,.45)
 }
 return k
}


// Visual references for the bridge silhouettes and paint colours. The
// photographs are for observation only. All bridge geometry is original.
// https://www.discoverhongkong.com/eng/culture/the-ultimate-midweek-party.html
// https://l39camera.com/20250210-銅鑼灣怡和街圓形天橋-hf85/
// https://www.thestandard.com.hk/news/article/63816/Top-50-things-to-do-in-Causeway-Bay-this-summer
const sides=[-1,1], green=0x235644,soffit=0x829b88,slate=0x55615e
const deckY=7.57
// Sweep a rectangular section around the street. Winding faces the hollow
// centre along the inner parapet and outward at the verge of the bridge.
function band(k,z,R,width,n,path,tint,start=0,end=pi*2){
 const v=[],uv=[],idx=[]
 for(let j=0;j<=n;j++){
  const t=j/n,a=start+t*(end-start),[y,h]=path(t)
  const u=a*Math.round(R*pi*.5)/(pi*2)+.094*Math.cos(a*6)+.28*Math.sin(a*4)
  const baseV=y/3.62+.113*Math.cos(5*a)+.175*Math.sin(3*a)
  for(const r of [R-width/2,R+width/2])for(const b of [0,h]){
   v.push(r*Math.cos(a),y+b,z+r*Math.sin(a))
   uv.push(u,baseV+b/3.62+(r-R)*.29)
  }
  if(!j)continue
  for(const [p,q] of [[0,1],[1,3],[3,2],[2,0]]){
   const x=j*4+p,Y=j*4+q
   idx.push(x-4,x,Y-4,Y-4,x,Y)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx)
 const f=g.toNonIndexed()
 f.computeVertexNormals()
 k.addGeo(f,render(),tint,0,0,0)
}

// A pair of full stair flights and a mid-landing. Downward offset boxes
// share the stair pitch so the stringers, soffit and nosings stay connected.
function steps(k,z,dir,lod){
 const start=17.08,count=22,rise=deckY/(2*count),run=.297
 const flight=count*run,landing=2.13,mid=start+flight+landing*.5
 const end=mid+landing*.5+flight
 const near=!lod,trim=0xd2bda3,render=0xdfccba
 const rail=(a,y,b,Y,q,r=.031)=>k.line(dir*a,y,q,dir*b,Y,q,r,green,steel,6)
 block(k,dir*mid,deckY/2-.241,z,landing+.182,.483,2.94,render)
 block(k,dir*mid,1.54,z,.768,3.46,2.17,0xbfb7a6)
 block(k,dir*mid,3.21,z,1.598,.353,2.577,0xb6ab9b)
 block(k,dir*mid,.115,z,.976,.563,2.343,0x7b7873)
 // The central footway sits on a protective island in the side street.
 block(k,dir*(end+14.09)/2,-.117,z,end-14.09+3.04,.234,4.83,0xada79e)
 for(const [a,y] of [[start,deckY],[start+flight+landing,deckY/2]]){
  const pitch=-dir*Math.atan2(deckY/2,flight)
  const depth=Math.hypot(flight,deckY/2)
  const slab=(q,w,h,offset,c)=>{
   block(k,dir*(a+flight/2),y-deckY/4+offset,q,depth+.087,h,w,c).rotation.z=pitch
  }
  slab(z,2.784,.324,-.203,0xc5b8a0)
  for(let i=0;i<count;i++){
   const x=dir*(a+run*(i+.5)),h=y-i*rise
   if(near){
    k.box(x,h-.106,z,run+.007,.211,2.697,i%4?0x99988d:0x9f9d93)
    k.box(x+dir*.113,h+.005,z,.054,.017,2.686,i===0||i===count-1?0xd7aa47:0xd7ceb4)
   }
   if(i%(near?2:7)===0)for(const d of sides){
    const q=z+d*1.322
    k.post(x,h+.519,q,.031,1.091,green,steel,6)
    if(near){
     k.post(x,h+.12,q,.054,.031,slate,steel)
     for(let j=1;j<4;j++)k.box(x+dir*j*run/2,h+.491-j*rise/2,q,.025,1.016,.025,green,steel)
    }
   }
  }
  for(const d of sides){
   const q=z+d*1.322
   slab(q,.188,.613,-.109,render)
   slab(q,.203,.056,.182,trim)
   for(const h of near?[.233,.852,1.067]:[1.067])rail(a,y+h,a+flight,y-deckY/2+h,q,h>1?.042:.026)
  }
 }
 for(const d of sides){
   const q=z+d*1.322
   block(k,dir*mid,deckY/2-.099,q,landing+.316,.571,.19,trim)
   for(let j=-4;j<=4;j+=near?1:4)k.post(dir*(mid+j*.26),deckY/2+.549,q,.024,1.033,green,steel,5)
   for(const h of near?[.233,.852,1.067]:[1.067]){
    rail(mid-landing/2,deckY/2+h,mid+landing/2,deckY/2+h,q)
    rail(start-.43,deckY+h,start,deckY+h,q)
    rail(end,h,end+.429,h,q)
   }
   k.post(dir*(end+.42),.521,q,.042,1.09,green,steel,6)
   k.post(dir*(start-.43),deckY+.521,q,.042,1.09,green,steel,6)
   if(!near)continue
   for(let a=13;a<end+1.3;a+=2.27){
    k.post(a*dir,.478,z+d*2.223,.036,1.02,slate,steel)
    k.post(a*dir,.031,z+d*2.223,.076,.061,0x777873,steel)
   }
   for(const h of [.247,.703,.985])rail(13,h,end+.83,h,z+d*2.223,.025)
   for(let x of [13.07,end+.74]){
    k.post(x*dir,.41,z+d*1.826,.089,.838,slate,steel)
    k.post(x*dir,.681,z+d*1.826,.091,.134,0xf3e1be)
   }
   const top=deckY-.26
   if(d===dir)for(const h of [0,.076]){
     const p=z+d*1.408
     rail(start,top+h,start+flight,top-deckY/2+h,p,.029)
     rail(start+flight,top-deckY/2+h,mid,top-deckY/2+h,p,.029)
     rail(mid,top-deckY/2+h,mid,.128,p,.029)
   }
 }
 if(near){
  for(let i=0;i<4;i++)k.box(dir*(end+.071+i*.089),.011,z,.042,.019,2.58,0xc8a545)
  for(const d of sides){
   const q=z+d*1.097
   block(k,dir*mid,.212,q,1.04,.325,.25,0x777067)
   k.box(mid*dir,1.181,q,.144,1.71,.117,0x524e4c,steel)
  }
 }
}
function yeeWo(k,z,lod){
 const R=15.45,N=16,pink=0xe8b39d,near=!lod,segments=near?128:lod===1?80:48
 const annulus=(width,bottom,h,c,r=R)=>band(k,z,r,width,segments,()=>[bottom,h],c)
 annulus(3.5,6.9,.67,pink)
 if(lod<2)annulus(2.93,6.824,.083,soffit)
 annulus(3.72,10.742,.47,pink)
 if(lod<2)annulus(3.21,10.688,.068,0x9bae97)
 if(near)for(const d of sides){
  annulus(.168,6.834,.111,0xc3aa91,R+1.63*d)
  annulus(.081,7.49,.078,0xe2ccb3,R+1.741*d)
  annulus(.11,10.801,.078,0xc39582,R+1.838*d)
  annulus(.164,11.18,.104,0x938375,R+1.814*d)
 }
 const at=(a,r)=>[r*Math.cos(a),z+r*Math.sin(a)]
 for(let i=0;i<N;i++){
  // The eastern and western stairheads sit in the middle of clear arches.
  const a=(i-.5)*2*pi/N,b=(i+.5)*2*pi/N,m=(a+b)/2
  for(const d of sides){
   const r=R+d*1.519,rad=r-.228*d
   band(k,z,r,.364,near?14:lod===1?8:4,t=>[
     deckY-.071+4*2.907*t*(1-t),.441+.198*Math.abs(t-.5)],0xffefcd,a,b)
   if(lod===2)continue
   const [X,Z]=at(a,r)
   block(k,X,7.796,Z,.611,.498,.476,0xe3d9bd).rotation.y=pi/2-a
   const opening=t=>d===1&&Math.abs(Math.sin(t)*rad)<1.33
   const bars=near?30:6
   for(let j=0;j<bars;j++){
    const t=a+(b-a)*j/bars
    if(opening(t))continue
    const [x,q]=at(t,rad),primary=j%5===0
    const w=primary?.052:.028
    k.box(x,deckY+.554,q,w,1.119,w,green,steel).rotation.y=pi/2-t
    if(near&&primary)k.post(x,deckY+.911,q,.048,.076,0x897b54,steel,6)
   }
   const panels=d===1&&(i===0||i===8)?10:near?5:3
   for(let j=0;j<panels;j++){
    const t=a+(b-a)*(j+.5)/panels
    if(opening(t))continue
    const [x,q]=at(t,rad-.013)
    for(const h of near?[.145,.897,1.091]:[1.091]){
     k.box(x,deckY+h,q,(b-a)*rad/panels+.018,h>1?.071:.036,h>1?.078:.046,green,steel).rotation.y=pi/2-t
    }
   }
   if(!near)continue
   const [x,q]=at(a,R+1.768*d)
   k.box(x,7.203,q,.04,.521,.051,0x8d7368,steel).rotation.y=pi/2-a
   for(const [y,ext] of [[7.233,1.765],[10.979,1.879]]){
    const [cx,cz]=at(m,R+d*ext)
    leaks(k,cx,y,cz,1.01,y<8?.56:.39,(d===1?pi/2:-pi/2)-m)
   }
  }
  if(near){
   const [x,q]=at(m,R)
   k.post(x,10.292,q,.018,.817,green,steel)
   k.post(x,9.895,q,.328,.17,0x796553,steel,12,.46)
   k.post(x,9.806,q,.244,.027,0xf2e7c7,bulb,12)
   for(const y of [6.813,10.674]){
    const [cx,cz]=at(a,R)
    k.box(cx,y,cz,3.191,.031,.042,0x616c5f,steel).rotation.y=-a
   }
   if(i%2){
    const [cx,cz]=at(m,R)
    k.box(cx,6.819,cz,.62,.067,.238,0x616c5f,steel).rotation.y=pi/2-m
    k.box(cx,6.779,cz,.524,.025,.142,0xd5ceaf,bulb).rotation.y=pi/2-m
   }
  }
 }
 for(const side of sides){
   const px=side*8.966
   for(const d of sides){
    const q=z+d*Math.sqrt(R*R-px*px)
    if(lod){k.post(px,3.365,q,.344,7.164,0xd4cabb,render(),8);continue}
    pillar(k,px,q,.344,6.883,0xd4cabb)
    k.post(px,6.591,q,.344,.517,0xbfab97,archMaterials().plaster,18,1.99)
    k.post(px,.064,q,.39,.578,0x827760,archMaterials().plaster,18)
    for(const h of [.402,5.666,6.31])k.post(px,h,q,.357,.047,0xb29d83,steel,18)
    k.post(px,3.257,q+d*.376,.041,6.748,0x656659,steel)
    for(let h=.41;h<=6;h+=1.125){
     k.box(px,h,q+d*.35,.117,.046,.154,slate,steel)
     k.post(px,h,q+d*.376,.052,.058,0x4c4d42,steel)
    }
    k.box(px,1.412,q-d*.341,.136,.245,.023,slate,steel)
    plate(k,'tag',px,1.412,q-d*.359,.124,.231,d===1?pi:0)
   }
   if(lod===2){k.post(side*R,3.365,z,.44,7.164,0xc4baa4,render(),8);continue}
   pillar(k,side*R,z,.44,6.883,0xc4baa4,lod?8:18)
   k.post(side*R,6.653,z,.49,.413,0xb7a390,archMaterials().plaster,18,1.46)
   k.post(side*R,.295,z,.488,.682,0x938979,archMaterials().plaster,18)
   steps(k,z,side,lod)
   k.box(side*(R-.444),2.672,z,.116,.482,1.58,green,steel)
   notice(k,'ring',side*(R-.506),2.672,z,1.554,.459,-side*pi/2)
 }
}
// References for the Queensway and Central walkway families.
// https://commons.wikimedia.org/wiki/File:HK_Wan_Chai_金鐘道_Queensway_skyway_3_Pacific_Place_July-2012.JPG
// https://bluelapisroad.wordpress.com/2022/03/28/floating-way-central-elevated-walkways-中區行人天橋-central-中環-hong-kong/
// Enclosed lift chambers terminate spans where the road opens to a park,
// the library terrace or a side lane. Other spans enter the adjoining podium.
function lift(k,side,z,lod,modern){
 const c=new Kit()
 c.position.set(side*12.913,0,z)
 c.rotation.y=-side*pi*.5
 k.add(c)
 const trim=modern?0xcdcec8:0xb9ae94
 block(c,0,-.083,-1.206,4.267,.248,3.148,0xabab9e)
 block(c,0,5.506,-1.269,3.966,11.092,2.54,trim)
 block(c,0,11.167,-1.223,4.194,.243,2.861,0xc5c5b8)
 c.box(0,11.326,-1.217,4.236,.082,2.913,0x635f50,steel)
 if(lod===2)return
 c.box(0,4.453,.024,3.397,3.894,.065,0x45616b,glaze)
 for(const d of sides){
  c.box(d*1.985,5.821,-1.341,.042,9.61,1.959,0x547781,glaze)
  for(const x of [.792,1.586]){
   c.box(x*d,4.517,.101,.049,4.497,.097,0x969d97,steel)
  }
  for(const b of sides)c.box(d*2.036,5.828,-1.338+b*.976,.069,9.698,.127,0x8d8e84,steel)
 }
 for(let h=1;h<11;h+=1.361){
  for(const d of sides)c.box(d*2.028,h,-1.338,.052,.068,1.959,slate,steel)
  if(h>3&&h<6.7)c.box(0,h,.088,3.489,.059,.093,0x939e97,steel)
 }
 c.box(0,1.341,.057,3.42,2.623,.121,0x737c7a,steel)
 c.box(0,1.141,.13,1.829,2.204,.048,0x1b1c18)
 c.box(0,2.875,.294,3.859,.151,1.035,0x73796e,steel)
 c.box(0,2.575,.207,1.614,.503,.096,slate,steel)
 notice(c,'lift',0,2.575,.266,1.593,.482)
 if(lod)return
 for(const d of sides){
  c.box(.401*d,1.137,.163,.782,2.19,.069,d===1?0x8e9491:0x9b9e96,steel)
  c.box(.867*d,1.167,.211,.119,2.269,.162,0xc6c2b5,steel)
  c.box(1.235*d,1.125,.148,.179,.543,.054,0x37433f,steel)
  for(const h of [1.031,1.196])c.box(1.235*d,h,.184,.065,.063,.037,0xffefa2,bulb)
  c.box(.986*d,2.792,.513,.357,.019,.089,0xe4ddc1,bulb)
 }
 c.box(0,.058,.183,1.892,.031,.311,0x918f80,steel)
}

let haunchGeo
function haunch(k,x,y,z,dir,col){
 if(!haunchGeo){
  const s=new T.Shape()
  s.moveTo(0,0);s.lineTo(.61,0);s.bezierCurveTo(.181,-.007,.008,-.115,0,-.686)
  s.lineTo(0,0)
  haunchGeo=new T.ExtrudeGeometry(s,{depth:.247,curveSegments:6,bevelEnabled:false})
  haunchGeo.translate(0,0,-.1235)
 }
 const m=k.addGeo(haunchGeo,render(),col,x,y,z)
 if(dir===-1)m.rotation.y=pi
}

function walkwayPier(k,x,z,lod,modern){
 const near=!lod,c=modern?0x969f9c:0xc6bbaa
 if(!near){
  k.post(x,3.371,z,.291,7.107,c,render(),9)
  return
 }
 pillar(k,x,z,.287,6.882,c)
 k.post(x,.212,z,.351,.863,0x777973,render(),16)
 k.post(x,6.425,z,.31,.453,0x9b998d,render(),16,1.35)
 block(k,x,6.704,z,.864,.251,2.817,c)
 k.box(x,6.867,z,.802,.129,2.744,0x424743,steel)
 for(const h of [.647,1.053,5.836,6.143])k.post(x,h,z,.301,.055,0x777b71,steel,14)
 for(const d of sides){
   k.beam(x,6.091,z+d*.174,x,6.639,z+d*1.141,.341,.215,c,render())
   for(const h of [.462,5.232]){
    k.box(x,h,z+d*.326,.063,.074,.116,0x56615f,steel)
   }
 }
 k.post(x,3.183,z+.341,.052,6.705,0x56615f,steel)
 k.line(x,6.398,z+.341,x,6.696,z+.664,.055,0x586059,steel)
 k.box(x,1.63,z-.287,.145,.259,.043,slate,steel)
 plate(k,'tag',x,1.63,z-.315,.134,.243,pi)
 for(let h=.464;h<=6;h+=1.159){
   k.post(x,h,z+.341,.071,.057,0x666856,steel)
   k.box(x,h,z+.302,.12,.056,.124,0x65695e,steel)
 }
}

// At Queensway the end of the gallery steps back from the building line.
// A widened return joins the overpass to its glazing above the forecourt.
function galleryReturn(k,z,lod){
 const x=-15.865,q=z+1.069
 block(k,x,7.267,q,5.154,.743,4.484,0xb8b8b0)
 block(k,x,10.431,q,5.171,.527,4.534,0xe0e0d8)
 k.box(x,8.929,q,5.102,2.631,4.359,0x56707a,glaze)
 pillar(k,-15.69,q+1.082,.334,6.94,0xd5d3c7,12)
 if(lod)return
 for(let j=0;j<=4;j++){
  k.box(-13.412-j*1.225,8.918,q+2.211,.086,2.657,.099,0xc7c5bb,steel)
  k.box(-13.283,8.918,q+2.122-j*1.038,.092,2.657,.072,0xbebdb5,steel)
 }
 k.box(x,8.717,q+2.224,5.123,.063,.067,slate,steel)
 k.box(-13.264,8.718,q,.071,.063,4.467,slate,steel)
 k.post(-15.69,.207,q+1.082,.389,.495,0x788183,steel,12)
 k.post(-15.69,6.811,q+1.082,.39,.221,0x727a76,steel,12)
}

function overpass(k,z,lod,dist){
 const modern=dist>=3830,clad=dist===4120||dist===4820
 const cols=modern?8:10,len=26.937,step=len/cols,near=!lod
 const finish=modern?0xe0e3de:dist===1207||dist===1470?0xd9ccb0:0xcabfad
 const edge=modern?0xaab0aa:0xa69884
 const bar=modern?0x74878a:dist===2575?0x32675b:0x566965
 const deck=modern?0xc9c9c2:0xb7af9d
 // Each underside clears the contact line and its canted tensioning cables.
 block(k,0,7.308,z,len,.639,3.763,finish)
 block(k,0,6.964,z,len,.142,2.91,deck)
 block(k,0,10.494,z,len+.18,.292,3.989,finish)
 k.box(0,10.686,z,len+.251,.151,4.059,edge,steel)
 if(dist===4120&&lod<2)galleryReturn(k,z,lod)
 for(const side of sides){
  const park=side===1&&(dist===1207||dist===1470)
  const terminal=park||side===-1&&dist===1470||side===1&&dist===4120
  if(terminal)lift(k,side,z,lod,modern)
  else if(lod<2){
   k.box(12.853*side,8.961,z,.843,2.753,3.529,0x2a4148,glaze)
   for(const d of sides){
    block(k,12.614*side,8.964,z+d*1.752,1.629,2.786,.205,finish)
    k.box(11.812*side,8.94,z+d*1.772,.101,2.64,.224,bar,steel)
   }
  }
  // One span coincides with a wire suspension point. Offset the shafts
  // along the kerb to either side of that support.
  const pz=z+(dist===1470?.522:0)
  walkwayPier(k,side*8.973,pz,lod,modern)
  const q=z+side*1.742
  if(lod===2){
   k.box(0,8.21,q,len,1.189,.172,modern?0x587684:0x65736e)
   for(let j=0;j<=cols;j++)k.box(j*step-len/2,9.371,q,.184,2.133,.176,finish)
   continue
  }
  block(k,0,7.697,q,len,.438,.198,finish)
  k.box(0,7.942,q,len,.072,.222,bar,steel)
  k.box(0,8.821,q,len,.076,.083,bar,steel)
  k.box(0,10.318,q,len,.133,.234,edge,steel)
  if(clad){
   k.box(0,7.438,z+side*1.895,len,.789,.158,finish,steel)
   k.box(0,10.285,z+side*1.944,len,.678,.137,finish,steel)
   for(const h of [6.968,10.73])k.box(0,h,z+side*1.899,len,.152,.224,edge,steel).rotation.x=side*.69
  }
  for(let i=0;i<=cols;i++){
   const x=-len/2+i*step
   const post=modern?.137:.253
   block(k,x,8.997,q,post,2.81,modern?.171:.249,finish)
   if(i===cols)continue
   const cx=x+step/2
   if(modern){
    if(!clad){
     const rising=i%2===0
     k.beam(x,7.683,q,x+step,10.342,q,rising?.169:.089,.138,rising?finish:0x7d8584,steel)
     k.beam(x+step,7.683,q,x,10.342,q,rising?.089:.169,.138,rising?0x7d8584:finish,steel)
    }
    k.box(cx,8.368,q-side*.063,step-.114,.845,.043,0x587684,glaze)
   }else{
    haunch(k,x+.117,10.269,q,1,finish)
    haunch(k,x+step-.117,10.269,q,-1,finish)
    for(const h of [8.177,8.418,8.663]){
     k.box(cx,h,q,step,.041,.041,bar,steel)
    }
    k.box(cx,8.363,q,.068,.945,.072,bar,steel)
   }
   if(!near)continue
   const corners=modern?2:4
   for(let j=1;j<corners;j++){
    k.box(x+j*step/corners,8.368,q+.038*side,.042,.921,.046,bar,steel)
   }
   for(const h of [7.808,10.285])k.box(x,h,q+side*.112,.272,.092,.078,bar,steel)
   if(!modern)leaks(k,cx,7.318,z+side*1.89,step-.034,.603,side===1?0:pi)
   const Z=z+side*.504
   k.box(cx,10.319,Z,1.738,.078,.211,slate,steel)
   k.box(cx,10.272,Z,1.591,.04,.144,0xf5e5c8,bulb)
   k.box(cx,10.663,z+side*2.031,.03,.173,.04,0x776f65,steel)
   if(clad)for(const [h,v] of [[7.438,1.984],[10.285,2.026]]){
    k.box(cx,h,z+side*v,.019,.679,.025,0x939891,steel)
   }
  }
  const outer=z+side*1.616
  k.box(0,6.927,outer,len,.138,.291,edge,steel)
  k.box(0,6.932,outer+side*.141,len,.06,.07,slate,steel)
  k.box(0,7.041,z+side*1.877,len,.067,.081,edge,steel)
  if(!near)continue
  const tube=z+side*1.264
  for(const h of [6.811,6.854])k.line(-11.984,h,tube,11.984,h,tube,.021,slate,steel,5)
  for(let j=-6;j<=6;j++){
   const x=j*1.938
   k.box(x,6.862,tube,.059,.17,.096,0x625c52,steel)
   if(side===1)k.box(x,6.908,z,.033,.047,3.019,slate,steel)
  }
 }
 if(lod===2)return
 const first=dist<1200?0:dist<2600?1:dist<3250?2:dist<4300?3:4
 const count=first===4?1:2
 const mid=modern?-2.366:.416
 const span=count*2.487+.143
 k.box(mid,7.431,z+1.989,span,1.128,.123,0x31546b,steel)
 for(let d=0;d<count;d++)plate(k,'direction'+(first+d),mid+(d-(count-1)*.5)*2.487,7.431,z+2.063,2.474,1.081)
 if(!near)return
 for(const d of sides){
  const x=mid+d*.374*span
  k.box(x,7.384,z+1.903,.091,1.12,.123,slate,steel)
  k.box(x,7.061,z+1.829,.118,.162,.248,slate,steel)
 }
 for(let j=-3;j<=3;j++){
   const x=j*3.312
   k.box(x,6.862,z,1.037,.084,.195,slate,steel)
   k.box(x,6.805,z,.955,.027,.138,0xf5deae,bulb)
 }
}
// The Canal Road reference views show cylindrical piers, decorated sleeves,
// the separate beam webs and small altars under the flyover.
// https://commons.wikimedia.org/wiki/File:Canal_Road_Flyover_Villain_hitting_13-04-2024(1).jpg
// https://the-sun.on.cc/cnt/news/20110702/00407_038.html
// Keep the small sheltered altars and stools on the median,
// out of the central tram reservation and the playable pedestrian strips.
function altar(k,x,z,side){
 const a=new Kit()
 a.position.set(x,0,z)
 a.rotation.y=-side*pi/2
 k.add(a)
 const red=0x9f1e11,painted=0xb52516,gold=0xd9a33e
 a.box(0,.502,0,1.774,.979,.536,red)
 a.box(0,1.586,-.183,1.862,1.222,.203,0x782317)
 a.box(0,.997,.1,2.008,.078,.763,0x8b2a1a)
 a.box(0,2.192,-.101,1.955,.079,.419,red)
 for(let j=-1;j<=1;j++){
  const p=j*.575
  a.box(p,1.592,-.042,.547,1.029,.094,gold,steel)
  a.box(p,1.592,.008,.488,.984,.036,painted)
  for(const b of sides)a.box(p+b*.219,1.594,.035,.02,.91,.034,gold,steel)
  a.box(p,1.594,.034,.431,.923,.031,0x75230b)
  offering(a,j+1,p)
  a.box(p,.481,.282,.515,.684,.054,0xa73321)
  a.box(p,.638,.318,.244,.179,.018,0xf7c979)
  a.post(p,1.135,.299,.084,.193,0xa46729,steel,9,1.28)
  a.post(p,1.221,.299,.116,.038,gold,steel,9)
  if(!j)for(let i=-4;i<5;i++){
    a.line(i*.011,1.229,.3,i*.03,1.59-.009*Math.abs(i),.314,.006,0xae5e23,paint,4)
  }
 }
 for(const d of sides){
   a.post(d*.884,1.592,.032,.04,1.141,red)
   a.post(d*.884,2.061,.032,.059,.046,gold,steel)
   a.post(d*.695,1.234,.334,.043,.393,gold,steel)
   a.post(d*.695,1.464,.334,.075,.161,0xbb2513,steel,10,.79)
   a.ball(d*.695,1.555,.334,.067,.079,.067,0xe65a15,bulb,6)
   a.post(d*.298,1.075,.334,.156,.061,0xd1952d,steel)
   for(let j=-1;j<3;j++){
     a.ball(d*.298+.058*(j%2),1.171+(j===2?.081:0),.324+.052*j,
       .076,.068,.077,j===2?0xe98418:0xd66119,paint,6)
   }
   for(let j=0;j<4;j++)a.box(d*.867,1.054+j*.038,.237,.182,.043,.243,j%2?0xbd281a:0xf4b74e)
 }
 const stool=(u,v,c)=>{
  a.box(u,.408,v,.385,.081,.336,c)
  for(const d of sides)for(const e of sides)a.box(u+d*.137,.193,v+e*.111,.057,.405,.063,c).rotation.z=d*.065
  for(const d of sides)a.box(u+d*.14,.182,v,.053,.046,.224,c)
 }
 stool(.514,1.024,0xd52d18);stool(-.736,.905,0x96301b);stool(1.338,.141,0x31537d)
 a.post(-1.218,.261,.026,.225,.565,0x847260,steel,11,1.117)
 a.post(-1.218,.545,.026,.267,.026,0x4d4033,steel,11)
 a.post(-1.218,.559,.026,.224,.012,0x31271e,paint,11)
}

function pier(k,x,z,lod){
 const close=Math.abs(x)<20,near=!lod&&close,s=Math.sign(x)
 const r=close?1.046:.939
 if(near)pillar(k,x,z,r,7.804,0xcac8ba,24)
 else k.post(x,3.809,z,r,7.96,0xcac8ba,render(),12)
 k.post(x,7.38,z,r,.473,0xbab7ab,render(),18,1.162)
 block(k,x,8.012,z,2.148,.868,7.868,0xc5c2b5)
 for(const d of sides){
   k.beam(x,6.803,z+d*.73,x,7.91,z+d*2.908,1.44,.665,0xb1afa3,render())
   k.box(x+d*1.095,7.742,z,.074,.152,7.884,0x7c7a70)
 }
 for(let j=-3;j<=3;j++){
   k.box(x,8.484,z+1.166*j,1.364,.153,.601,0x494b46,steel)
   if(near)for(const d of sides){
     k.box(x+d*.499,8.49,z+1.166*j,.15,.219,.647,0x696962,steel)
   }
 }
 if(!close)return
 k.post(x,.185,z,1.164,.42,0x7b7972,render(),28)
 k.post(x,1.271,z,1.078,1.849,0xede8db,archMaterials().tile,32)
 k.post(x,2.195,z,1.122,.103,0xb4a897,steel,32)
 wrap(k,x,z,1.06,3.31,2.16,-s*.53)
 k.post(x,4.468,z,1.235,.169,0xb6a992,render(),28)
 k.post(x,4.581,z,1.16,.078,0xe7d7b9,steel,28)
 if(!near)return
 // Wiring riser, downpipe shoes, straps and removable service covers.
 for(const d of sides){
   const wx=x+d*1.127
   k.box(wx,5.717,z,.201,.95,.428,0x776f62,steel)
   k.box(wx+d*.111,5.712,z,.037,.869,.39,0x918b80,steel)
   k.post(x+d*1.096,4.958,z,.042,.766,0x53524d,steel)
   k.post(x+d*1.096,6.746,z,.037,1.33,0x625f58,steel)
   k.box(x+d*1.094,7.467,z,.078,.052,7.67,0x4d4b43,steel)
   for(const v of [-.314,.314])k.box(wx+d*.134,5.717+v,z-.194,.033,.111,.035,0x383831,steel)
 }
 const px=x+s*1.349
 k.post(px,3.82,z,.094,7.672,0x827c70,steel)
 for(let y=.46;y<7.4;y+=1.059){
   k.post(px,y,z,.113,.071,0x56524c,steel)
   k.box(x+s*1.181,y,z,.298,.083,.081,0x575652,steel)
 }
 k.line(px,7.628,z,px,7.628,z+4.258,.091,0x726d61,steel)
 k.box(px,7.893,z+4.269,.256,.608,.268,0x716c62,steel)
 k.post(px,8.777,z+4.269,.106,1.435,0x756e61,steel)
}

function median(k,s,z,lod){
 const x=s*15.54
 // Reddish paving islands and grilles at the feet of the paired piers.
 block(k,x,-.108,z,6.244,.216,16.674,0x968676)
 k.box(x,.006,z,5.974,.017,16.39,0xae805c,archMaterials().tile)
 for(const d of sides){
  block(k,x+d*3.051,-.053,z,.144,.203,16.59,0xc4baab)
  block(k,x,.028,z+d*8.234,6.234,.09,.124,0xb7ae9e)
  if(lod)continue
  for(let j=-4;j<=4;j++){
   const q=z+j*1.966
   k.post(x+d*2.934,.505,q,.042,1.019,0x343b38,steel,6)
   k.post(x+d*2.934,.082,q,.078,.149,0x373932,steel,6)
   if(j===4)break
   if(d===-s&&(j===-1||j===0))continue
   for(const h of [.194,.814,.994])k.box(x+d*2.934,h,q+.983,.044,.048,1.988,0x3d4643,steel)
   for(let i=1;i<12;i++)k.box(x+d*2.934,.509,q+1.966*i/12,.019,.618,.021,0x3c4742,steel)
  }
  for(const t of sides){
   const X=x+t*1.754,q=z+d*7.833
   k.post(X,.434,q,.082,.831,0x393d38,steel)
   k.post(X,.689,q,.087,.135,0xf6dc95)
   k.box(X,.027,q-d*.503,.465,.028,.468,0x524d40,steel)
   for(let i=-3;i<=3;i++)k.box(X+.055*i,.048,q-d*.503,.033,.028,.414,0x807369,steel)
  }
 }
 if(!lod)altar(k,x-s*1.312,z+s*4.53,s)
}

function flyover(k,z,lod){
 const near=lod===0,piers=[-56.15,-33,-15.54,15.54,33,56.15]
 for(const d of sides){
  const q=z+d*4.53
  if(lod===2){
   k.box(0,10.265,q,145,2.905,8.46,0xbcb6a9)
   for(const x of piers){
    k.post(x,3.79,q,1.034,7.963,0xcac8ba,paint,9)
    k.box(x,8.158,q,2.175,1.349,7.889,0xb4b1a9)
   }
   continue
  }
  block(k,0,10.349,q,145,1.362,8.45,0xbfbaad)
  k.box(0,11.05,q,145,.128,8.51,0x5d5853)
  for(const j of sides){
   const edge=q+4.118*j
   block(k,0,11.382,edge,145,.735,.336,0xc6beac)
   k.box(0,11.947,edge,145,.074,.073,0x51725a,steel)
   for(let x=-68;x<70;x+=2.55)k.box(x,11.799,edge,.057,.407,.071,0x777970,steel)
   k.box(0,10.991,edge+j*.159,145,.074,.133,0x847c71,steel)
   k.box(0,9.696,edge+j*.091,145,.111,.207,0xaeaa98)
   if(j!==d)continue
   // Outer face. Drainage channels, gasket breaks and catch-tanks.
   k.box(0,10.883,q+j*4.232,145,.105,.109,0xbbaf9c)
   for(let x of piers){
    const Z=q+j*4.268
    k.box(x,10.695,Z,.077,1.922,.068,0x716a59)
    k.box(x,10.064,Z+j*.058,.345,.596,.181,0x9c9181,steel)
    k.post(x,9.873,Z+j*.099,.079,.615,0x77746a,steel)
    if(near)for(const s of sides)leaks(k,x+s*1.835,10.313,q+j*4.238,3.566,1.127,j>0?0:pi)
   }
   if(!near)continue
   for(let x=-28;x<30;x+=6.129)leaks(k,x,11.401,q+j*4.292,6.113,.666,j>0?0:pi)
   for(const s of sides){
    const X=s*14.937
    k.post(X,15.032,edge,.078,7.408,0x929791,steel,8,.69)
    k.line(X,18.702,edge,X,19.162,edge-d*1.573,.045,0x7c837c,steel,7)
    k.box(X,19.178,edge-d*1.636,.366,.178,.933,0x595e56,steel)
    k.box(X,19.081,edge-d*1.648,.297,.039,.716,0xbfc3b7)
   }
  }
  for(let j=-3;j<=3;j++){
   const Z=q+j*1.166
   block(k,0,9.166,Z,145,1.069,.36,0xbdb7a8)
   block(k,0,8.649,Z,145,.181,.541,0xafa895)
   k.box(0,9.673,Z,145,.146,.529,0xbfbbaa)
  }
  for(const x of piers)pier(k,x,q,lod)
  median(k,d,z,lod)
  // Intermediate cross diaphragms sit between the webs.
  for(const x of [-42,-33,-23,-15.54,-7.72,0,7.72,15.54,23,33,42]){
    block(k,x,9.239,q,.259,.924,8.207,0xb4b2a2)
  }
  const x=d*5.327,Z=q+d*4.341
  k.box(x,10.287,Z,3.551,1.011,.096,0x383834,steel)
  notice(k,'canal',x,10.287,Z+d*.057,3.494,.952,d===1?0:pi)
  if(!near)continue
  for(const side of sides){
   k.box(x+side*1.226,10.351,Z-d*.092,.056,1.381,.066,0x817c70,steel)
   const tray=q+side*4.019
   for(let j=0;j<3;j++){
    const Y=9.35-.121*j
    k.line(-50,Y,tray,50,Y,tray,.047,j===0?0x8a7753:0x403b32,steel,6)
   }
   for(let p=-42;p<43;p+=2.867){
    k.box(p,9.348,tray+side*.078,.052,.654,.032,0x5a594e,steel)
    k.box(p,9.037,tray,.063,.036,.193,0x6d655c,steel)
   }
  }
  for(let x=-30;x<=30;x+=6){
   const Z=q-d*.584
   k.box(x,8.975,Z,.057,1.425,.062,0x555348,steel)
   k.box(x,8.326,Z,1.447,.172,.292,0x626357,steel)
   k.box(x,8.222,Z,1.312,.071,.244,0xffe4aa,bulb)
   for(const s of sides)k.box(x+s*.676,8.259,Z,.078,.202,.297,0x756e61,steel)
  }
 }
 if(near){
  k.box(0,9.04,z,138,.51,.413,0x5a5550,steel)
  for(const d of sides)k.box(0,8.815,z+d*.213,138,.072,.052,0x373634,steel)
  for(let x=-61;x<62;x+=2.762)k.box(x,9.298,z,.103,1.155,.688,0x6b6559,steel)
 }
}
// Scaffolding limits are local Z values. They leave room for bridgeheads,
// projecting signs, the busy bus stops and the side street entrances.
const works=new Map([
 [2,[1,9,25,31.66]],[9,[-1,-19.9,-2.55,27.8]],
 [14,[1,13.6,32,26.7]],[31,[1,15.46,33.44,24.6]],
 [41,[1,-9,.35,32.31]],[46,[1,1.05,14.71,21.6]],
 [63,[-1,-18.8,-1.31,26.75]]
])

function screen(k,r,x,y,a,b,h,side,cells,levels,color){
 const v=[],uv=[],col=[],ids=[]
 const nx=cells*2,ny=levels*2
 for(let j=0;j<=ny;j++){
  for(let i=0;i<=nx;i++){
   const u=i/nx,t=j/ny
   const dt=.25+.66*r(),d=i%2&&j%2?.144*dt:j%2?.046*dt:i%2?.025*dt:0
   const sag=i%2?.043*dt:0
   const edge=i===0||i===nx
   const X=x-side*(d+(edge?.047:0))
   v.push(X,y+t*h-sag,a+u*(b-a))
   uv.push((b-a)*u/3.2,t*h/2.581)
   const light=.82+r()*.152-(j%2?d:.18)
   col.push(light,light,light)
   if(!i||!j)continue
   const n=(nx+1)*j+i
   ids.push(n-nx-2,n-1,n,n-nx-2,n,n-nx-1)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 g.setIndex(ids)
 g.computeVertexNormals()
 k.addGeo(g,archMaterials().net,color,0,0,0)
}

function scaffold(k,i,near){
 const [s,a,b,height]=works.get(i),L=b-a,z=(a+b)/2
 const r=randomStream(i*7519)
 const pole=9.119*s,front=9.843*s,back=11.068*s
 const net=[0x38806c,0x4e9873,0x619576,0x439084,0x367e73,0x577567][i%6]
 const bamboo=()=>[0xd1ad79,0xc99558,0x97754b,0x856b4c,0xd7b588,0xc2a375][Math.floor(r()*6)]
 const steelwork=0x70705e,strap=0x3b3126
 const cells=Math.ceil(L/1.12),levels=Math.ceil((height-4.52)/1.611)
 const step=L/cells,H=(height-4.52)/levels
 // A cantilevered corrugated pavement canopy is braced into the facade.
 block(k,s*11.074,4.325,z,4.427,.147,L,0x827b69)
 for(let j=0;j<3;j++){
   k.box(s*(9.061+1.904*j),4.188,z,.139,.148,L,steelwork,steel)
 }
 k.box(s*8.903,4.324,z,.147,.379,L,0x53645b,steel)
 k.box(s*8.903,4.52,z,.184,.059,L,0x938668,steel)
 const n=Math.ceil(L/3.26)
 for(let j=0;j<=n;j++){
  let t=a+.139+(L-.278)*j/n
  // Keep the foot plates out of the kerb utility cabinets, litter bins,
  // lamp standards, hydrants and bus-stop signs on this section.
  for(const [p,gap] of [[21.53,1.03],[-5.87,.579],[14.18,.484],[-16.38,.289],[-10,.387],[10,.387],[4,.439]]){
   if(Math.abs(t-p)<gap)t+=t>p?gap-(t-p):-gap-(t-p)
  }
  t=Math.min(b-.073,Math.max(a+.073,t))
  k.post(pole,2.054,t,.068,4.232,steelwork,steel)
  k.box(s*11.08,4.103,t,4.239,.135,.118,0x60615a,steel)
  k.beam(pole,3.269,t,s*10.071,4.094,t,.093,.097,0x59594d,steel)
  k.post(pole,.678,t,.089,1.398,0xdba933)
  if(!near)continue
  k.box(pole,.039,t,.234,.082,.242,0x5a5550,steel)
  for(let p=0;p<5;p++)k.post(pole,.156+.267*p,t,.094,.132,0x232322,paint,8)
  for(const h of [1.356,3.282,4.044])k.post(pole,h,t,.094,.082,0x656053,steel)
  if(j<n){
   const mid=a+(j+.5)*L/n
   k.box(10.837*s,4.183,mid,.282,.122,1.772,0x595c51,steel)
   for(const d of sides){
    k.box(s*10.837+d*.074,4.089,mid,.075,.075,1.609,0xc9cfcd,bulb)
    k.box(10.837*s,4.108,mid+d*.833,.279,.151,.077,0x6e706b,steel)
   }
  }
 }
 if(near){
  for(let j=0;j<22;j++){
   const x=s*(8.991+j*.191)
   k.box(x,4.241,z,.039,.043,L,0x767261,steel)
  }
  for(const d of sides){
   const t=z+d*(L/2-.143)
   k.box(10.799*s,3.746,t,1.807,.569,.085,0x3d413b,steel)
   notice(k,'work',10.799*s,3.746,t+d*.052,1.772,.539,d>0?0:pi)
   notice(k,'work',10.799*s,3.746,t-d*.052,1.772,.539,d>0?pi:0)
   for(const v of sides)k.box(10.799*s+v*.634,4.052,t,.033,.431,.055,slate,steel)
   k.box(9.054*s,4.624,t,.237,.196,.291,0xa36a30,steel)
   k.post(9.054*s,4.78,t,.078,.137,0xa43b14,bulb,9,.763)
  }
 }
 const positions=[]
 for(let j=0;j<=cells;j++){
  const t=a+step*j+(j===0||j===cells?0:(r()-.5)*.056)
  positions.push(t)
  const h=height+r()*.329
  k.line(front,4.382,t,front+.052*s,h,t,.037,bamboo(),paint,6,.791)
  if(near)k.line(back,4.388,t,back,h-.15,t,.039,bamboo(),paint,6,.821)
  // Outward sloping debris fan at the first working platform.
  k.line(front,4.49,t,8.938*s,5.317,t,.042,bamboo(),paint,5)
  if(!near)continue
  k.line(front,6.16,t,8.938*s,5.317,t,.014,strap,steel,4)
  for(let y=4.595;y<height;y+=H){
   const lower=y<10
   if(j%3===0||lower){
    k.line(front-s*.126,y,t,back+s*.098,y,t,.031,bamboo(),paint,5)
    k.post(front,y,t,.055,.127,strap,paint,5)
   }
   if(lower){
    for(let knot=y+.339;knot<y+H-.13;knot+=.41){
     k.post(front,knot,t,.042,.031,0x8b6b40,paint,5)
    }
   }
  }
 }
 for(let j=0;j<=levels;j++){
  const y=4.52+j*H
  k.line(front-.048*s,y,a-.124,front-.048*s,y,b+.097,.036,bamboo(),paint,5)
  if(near)k.line(back-.042*s,y,a-.066,back-.042*s,y,b+.135,.033,bamboo(),paint,5)
  if(j%3||j===levels)continue
  for(let m=0;m<cells;m+=4){
   const lo=positions[m],hi=positions[Math.min(cells,m+4)],top=Math.min(height,y+3*H)
   for(const d of sides)k.line(front-s*.101,y,d===1?lo:hi,front-s*.101,top,d===1?hi:lo,.034,bamboo(),paint,5)
   if(near){
    k.box(front+s*.575,y+.033,(lo+hi)/2,1.104,.074,hi-lo-.019,0x735f43)
    for(const t of [lo,hi])k.line(back,y-.27,t,13.34*s,y+.01,t,.042,steelwork,steel,5)
   }
  }
 }
 screen(k,r,front-s*.135,4.45,a,b,height-4.442,s,cells,levels,net)
 const mat=archMaterials().net
 const outer=k.plane((front+s*8.938)/2,4.91,z,L,1.232,net,mat,-s*pi/2,.839)
 // Repeat the weave at the same spacing across the angled catch and returns.
 function textile(plane,w,h){
  const g=new T.PlaneGeometry(w,h),u=g.attributes.uv
  for(let j=0;j<u.count;j++)u.setXY(j,u.getX(j)*w/3.2,u.getY(j)*h/2.581)
  plane.geometry=g;plane.scale.set(1,1,1)
 }
 textile(outer,L,1.232)
 for(const d of sides){
  const pad=k.plane(s*10.429,(height+4.42)/2,z+d*L/2,1.483,height-4.42,net,mat,d>0?0:pi)
  textile(pad,1.483,height-4.42)
 }
 k.line(s*8.938,5.317,a-.119,s*8.938,5.317,b+.126,.045,bamboo(),paint,6)
 if(near){
  const q=a+step*2
  k.box(9.462*s,7.46,q,.117,.991,3.191,0x31483b,steel)
  for(const d of sides)k.box(9.628*s,7.525,q+d*1.144,.517,2.943,.066,0x424839,steel)
  notice(k,'repair',9.394*s,7.46,q,3.134,.951,-s*pi/2)
 }
}
export function landmarks(ctx){
 const {i,s,lod}=ctx,k=new Kit()
 if(i===21)yeeWo(k,s-1720,lod)
 if(i===28)flyover(k,s-2280,lod)
 for(let a of bridges){
   if(Math.abs(s-a)<40||s-a===-40)overpass(k,s-a,lod,a)
 }
 if(lod<2&&works.has(i))scaffold(k,i,lod===0)
 return k.children.length?k:null
}

