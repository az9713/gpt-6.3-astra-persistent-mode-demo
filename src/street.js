import * as T from 'three'
import {Kit,paint,steel,glaze,material} from './mesh.js'
import {plate} from './signs.js'
import {route,opening,random,stops,junction,bridges} from './route.js'
import {curb} from './ground.js'
import {kioskSites} from './kiosk.js'
import {foot} from './wear.js'
const gray=0xa1998b,iron=0x41474b,post=0x293c3a,dark=0x1a2021,cream=0xd6d4c8,al=0xd0ccc2,pi=Math.PI
const wire=material({color:0x43403a,roughness:.6,metalness:.2})
wire.userData.noShadow=true
function lamp(k,z,side,near,style,tag){
 const x=side*8.927
 if(near)foot(k,x,z,.862)
 const paintwork=style===0?0x445153:style===1?0x2c4640:0x313736
 k.post(x,4.33,z,.103,8.66,paintwork,steel,10,.64)
 k.post(x,.507,z,.153,1.014,paintwork,steel,12,.89)
 k.post(x,1.093,z,.136,.166,paintwork,steel,10,.78)
 k.post(x,.05,z,.196,.10,0x515352,steel,10)
 for(let h of [.13,.95,1.19,8.19,8.54])k.post(x,h,z,h<1.2?.153:.098,.05,0x797971,steel,10)
 if(near){
  k.box(x-side*.143,.516,z,.015,.423,.154,0x60605c,steel)
  plate(k,'tag',x-side*.102,1.854,z,.087,.16,-side*pi/2)
 }
 // Arched brackets with the characteristic large, downturned lantern shade
 for(let dir of (style===1?[1,-1]:[1])){
  const l=dir===1?2.7:1.68, end=x-side*l*dir,hh=dir===1?8.27:7.22
  k.line(x,hh-.25,z,x-side*dir*l*.47,hh+.31,z,.059,paintwork,steel)
  k.line(x-side*dir*l*.47,hh+.31,z,end,hh+.31,z,.049,paintwork,steel)
  k.post(end,hh+.17,z,.045,.28,paintwork,steel)
  k.line(x,hh+.018,z,end,hh+.31,z,.025,paintwork,steel)
  k.post(end,hh-.092,z,.42,.247,iron,steel,14,.42)
  k.post(end,hh-.22,z,.44,.048,0x848377,steel,14)
  k.post(end,hh-.308,z,.29,.147,0xf5f1da,glaze,14,1.28)
 }
 if(near&&tag){
  k.box(x,5.95,z,.22,.32,.19,0x777a73,steel)
  k.line(x,7.22,z,x,8.52,z,.024,0xb0aeaa,steel)
  k.ball(x,8.72,z,.084,.126,.084,post)
 }
}
function catenary(k,s,near,ctx){
 // Tramway contact wire and its droppers, tensioning spans and insulators.
 for(let side of [-1,1]){
  for(let z=-40;z<40;z+=2){
   let x=side*route.track(s-z),X=side*route.track(s-z-2)
   let h=t=>5.575+.035*Math.cos(pi*t/10)
   k.line(x,h(z),z,X,h(z+2),z+2,.014,0xffffff,wire,4)
  }
 }
 for(let z of [-30,-10,10,30]){
  let q=s-z,x=route.track(q)
  k.line(-x,5.89,z,x,5.89,z,.013,0xffffff,wire,4)
  for(let d of [-1,1]){
   const X=x*d
   k.line(X,5.89,z,d*13.46,6.73,z,.014,0xffffff,wire,4)
   if(ctx.special.some(b=>b.side===d)||!ctx.blocks.some(b=>b.side===d&&Math.abs(b.z-z)<b.width/2)){
     k.post(d*13.18,3.39,z,.092,7.14,post,steel,8,.81)
     k.post(d*13.18,.41,z,.136,1.18,iron,steel,8,.83)
   }
   k.post(X,5.714,z,.016,.34,0xffffff,wire,4)
   k.box(X,5.594,z,.098,.078,.208,dark)
   if(near){
    k.box(d*13.25,6.71,z,.27,.345,.364,iron,steel)
    k.line(X-.196,5.612,z,X+.196,5.612,z,.016,0xffffff,wire,5)
    k.line(d*3.82,6.033,z,d*4.24,6.064,z,.046,dark,steel,8)
    for(let j=0;j<4;j++)k.line(d*(3.86+j*.087),6.033+j*.006,z,d*(3.89+j*.087),6.035+j*.006,z,.084,0x443932,steel,8)
   }
  }
 }
}
function rail(k,x,a,b,near,bars=false,color=0xb8b6ac){
 if(b-a<.6)return
 let count=Math.ceil((b-a)/2.65),d=(b-a)/count
 for(let i=0;i<=count;i++){
  const z=a+i*d
  k.post(x,.535,z,.029,1.07,color,steel,near?8:5)
  if(near){
   foot(k,x,z,.318)
   k.post(x,.031,z,.067,.062,0x797a75,steel)
   k.post(x,.948,z,.034,.12,i%4===2?0x1d875f:0x959692,steel)
  }
  if(i===count)break
  for(let h of [1.074,.163,...(bars?[]:[.616])])k.line(x,h,z,x,h,z+d,h===1.074?.032:.019,color,steel,near?7:4)
  if(near&&bars){
   for(let j=1;j<16;j++)k.box(x,.608,z+j*d/16,.021,.897,.017,color,steel)
  }
 }
}
function tramStop(k,s,station,near){
 const [dist]=station,Z=s-dist
 for(let side of [-1,1]){
  const x=side*2.832
  k.box(x,-.083,Z,.888,.166,19.93,0xaca89c)
  k.box(x-side*.37,.003,Z,.093,.009,19.64,0xe8cf6a)
  k.box(x,2.816,Z,1.05,.128,16.5,0xb2b8ae,steel)
  k.box(x,2.892,Z,1.12,.06,16.86,cream)
  k.box(x+side*.467,2.695,Z,.118,.208,16.15,post,steel)
  k.box(x+side*.395,.54,Z,.041,1.079,18.44,0x404643)
  for(let j=-2;j<=2;j++){
   k.box(x+side*.347,1.387,Z+j*3.85,.135,2.774,.125,post,steel)
   k.box(x,2.716,Z+j*3.85,.89,.121,.081,iron,steel)
   if(near)k.box(x,2.747,Z+j*3.63,.137,.083,1.35,0xf7f0dc)
  }
  for(let j=-1;j<=1;j++){
   plate(k,side<0?'TR'+dist:'east',x+side*.535,2.714,Z+j*6,1.36,.323,side*pi/2)
   plate(k,'ad',x+side*.42,.61,Z+j*5,1.67,.815,side*pi/2)
   plate(k,'ad',x+side*.362,.61,Z+j*5,1.67,.815,-side*pi/2)
  }
  for(let j of [-1,1]){
   k.post(x,1.414,Z+j*7.88,.037,2.84,iron,steel)
   k.box(x,3.145,Z+j*7.88,1.01,.53,.054,0xf9f8ef)
   plate(k,side<0?'TR'+dist:'east',x,3.16,Z+j*7.914,.988,.24,j>0?0:pi)
   k.post(x,.525,Z+j*9.56,.057,1.05,iron,steel)
   k.post(x,.66,Z+j*9.56,.215,.72,0xfab722,paint,8,.94)
   plate(k,'keepLeft',x,.76,Z+j*9.789,.34,.34,j>0?0:pi)
   if(near){
    plate(k,'tramMap',x+side*.28,1.81,Z+j*7.71,.292,.647,-side*pi/2)
    for(let l=0;l<9;l++)k.box(x-side*.37,.009,Z+j*(6+l*.38),.078,.01,.192,0x382f22)
   }
  }
 }
}
function busStop(k,side,z,near){
 const x=side*9.065
 k.post(x,1.49,z,.041,2.98,0xddad2a,steel,8)
 k.post(x,.132,z,.109,.264,0x685d4a)
 k.box(x,2.64,z,.502,.684,.085,0x712f28)
 for(let m of [-1,1]){
  plate(k,'bus',x,2.64,z+m*.045,.487,.654,m===1?0:pi)
  k.box(x,1.532,z+m*.075,.328,.751,.043,0x604e42,steel)
  plate(k,'table',x,1.53,z+m*.103,.302,.72,m===1?0:pi)
 }
 if(!near)return
 foot(k,x,z,.56)
 plate(k,'busPaint',side*7.02,-.141,z,1.43,7.8,side<0?0:pi,-pi/2)
 for(let t of [-1,1]){
  foot(k,x,z+t*2.625,.327)
  k.post(x,1.361,z+t*2.625,.052,2.72,0x656660,steel)
  k.box(x-side*.34,2.688,z+t*2.625,1.39,.09,.091,iron,steel)
 }
 k.box(x-side*.34,2.78,z,1.58,.105,5.73,0xb0b1a3,steel)
 k.box(x-side*1.148,2.72,z,.065,.27,5.798,0xae3533)
 for(let t of [-1,1]){
  k.box(x,1.525,z+t*2.02,.075,1.728,.85,0x928c80,steel)
  plate(k,'table',x-side*.043,1.519,z+t*2.02,.762,1.624,-side*pi/2)
 }
}
function litterBin(k,side,z){
 const x=9.084*side
 foot(k,x,z,1.264)
 k.post(x,.056,z,.289,.112,0x383632,steel,18)
 k.post(x,.438,z,.305,.727,0xe65317,paint,20,1.054)
 k.post(x,.824,z,.325,.06,0xfa9e3a,paint,20)
 k.post(x,.956,z,.27,.215,0x322d29,paint,20)
 k.post(x,1.068,z,.331,.107,0xf06817,paint,20,.82)
 k.post(x,1.133,z,.276,.03,0x70614c,steel,20)
 k.post(x,1.15,z,.219,.019,0x403c31,steel,20)
 for(let j of [-1,1]){
  k.box(x,.949,z+.287*j,.139,.209,.066,0xe05718)
  k.box(x,.949,z+.32*j,.065,.21,.013,0xf8ae36)
 }
 for(let d of [0,pi,-side*pi/2])plate(k,'bin',x+Math.sin(d)*.318,.446,z+Math.cos(d)*.318,.216,.222,d)
}
function hydrant(k,side,z){
 const x=side*9.077
 foot(k,x,z,.888)
 k.post(x,.37,z,.112,.74,0xbc3428,steel,12)
 k.post(x,.051,z,.214,.102,iron,steel,14)
 k.post(x,.686,z,.155,.053,0xdf3727,steel,12)
 k.ball(x,.738,z,.135,.087,.135,0xca3b24,steel,12)
 k.post(x,.851,z,.045,.088,0xe4c793,steel,6)
 k.line(x,.514,z-.184,x,.514,z+.184,.088,0xe33123,steel,10)
 for(let j of [-1,1]){
  k.line(x,.514,z+.17*j,x,.514,z+.227*j,.101,0x706246,steel,10)
  k.line(x,.514,z+.22*j,x,.514,z+.26*j,.052,0xa8905b,steel,6)
  k.line(x,.482,z+.224*j,x,.285,z+.116*j,.008,iron,steel,4)
 }
}
function utility(k,side,z,near){
 const x=9.022*side
 foot(k,x,z,1.6,2.51)
 k.box(x,.129,z,.61,.258,1.396,0x6b655b)
 k.box(x,.805,z,.545,1.199,1.326,0x67746d,steel)
 k.box(x,1.457,z,.579,.144,1.37,0x56675c,steel)
 for(let j of [-1,1]){
  k.box(x-side*.273,.808,z+.313*j,.027,1.12,.59,0x768176,steel)
  k.box(x-side*.294,.87,z+.075*j,.037,.181,.032,iron)
  if(near)for(let a=0;a<10;a++)k.box(x-side*.293,.39+a*.032,z+.313*j,.015,.012,.403,iron)
 }
 plate(k,'notice',x-side*.296,1.124,z+.312,.197,.183,-side*pi/2)
}
function roadSigns(k,s,i,side,near){
 const J=junction(i),z=s-J.cross,x=side*8.923,q=z+side*(i===24?4.08:2.478)
 k.post(x,1.385,q,.046,2.77,gray,steel)
 const id=route.road(J.s)[1]
 k.box(x,2.792,q,1.37,.404,.102,gray,steel)
 for(let dir of [-1,1])plate(k,id,x,2.792,q+dir*.057,1.356,.37,dir>0?0:pi)
 if(!near)return
 plate(k,'look',side*7.494,-.142,z,2.47,.777,side>0?pi/2:-pi/2,-pi/2)
}
export function street(ctx){
 const {i,s,lod}=ctx,k=new Kit(),near=lod===0
 const rng=random(781287*i+173)
 catenary(k,s,near,ctx)
 for(let station of stops)if(station[0]>s-40&&station[0]<=s+40)tramStop(k,s,station,near)
 for(let side of [-1,1]){
  let a=-40,b=40
  const ja=junction(i),jb=junction(i-1)
  if(ja.main){roadSigns(k,s,i,side,near);a=Math.max(-40+ja.w+1,s-ja.cross+(i===24?4.35:2.98))}
  else if(opening(i,side)>1)a+=opening(i,side)+.21
  if(jb.main)b=Math.min(40-jb.w-.23,s-jb.cross-(i===25?4.35:3))
  else if(opening(i-1,side)>1)b-=opening(i-1,side)+.21
  const bus=i%3===(side>0?2:1)
  const gap=bus?5.6:2.6
  let bars=i>47||i%5===2
  if(rng()<.87){
    if(i%3===0&&!bus)rail(k,side*8.691,a,b,near,bars)
    else{
     rail(k,side*8.691,a,4-gap,near,bars)
     rail(k,side*8.691,4+gap,b,near,bars)
    }
  }
  for(let z of [-10,10]){
   if(bridges.some(q=>Math.abs(s-z-q)<2.93)||Math.abs(s-z-1720)<17)continue
   lamp(k,z,side,near,i>=20&&i<=44?1:i>44?2:0,z>0)
  }
  if(bus)busStop(k,side,4,near)
  if(!near)continue
  if((ja.main&&side<0)||(jb.main&&side>0))
   plate(k,'slowPaint',side*7.02,-.141,side*16.5,1.37,3.64,side<0?0:pi,-pi/2)
  if(i%2===0||side>0)litterBin(k,side,-5.87)
  if(i%2===1||side<0)hydrant(k,side,14.18)
  if((i%3!==0||side>0)&&!kioskSites(i,side)&&i!==65)
   utility(k,side,21.53+1.47*Math.sin(i*7.94+side*1.76),near)
  if(i%3!==2){
   foot(k,9.042*side,-16.38,.28)
   k.post(9.042*side,1.53,-16.38,.036,3.06,gray,steel)
   k.box(9.042*side,2.58,-16.38,.421,.677,.082,gray,steel)
   plate(k,i%5===2?'taxi':'stop',9.042*side,2.58,-16.38-side*.046,.416,.672,side===-1?0:pi)
  }
  if(side===-1&&i%4===0){
   const z=-22.5,kx=-8.975
   foot(k,kx,z,.42)
   k.post(kx,2.749,z,.083,5.5,0x555b5a,steel)
   k.box(kx+.83,4.682,z+.061,2.67,1.253,.116,0x465153,steel)
   plate(k,'direction'+(s<900?0:s<1680?1:s<2700?2:s<4100?3:4),kx+.83,4.682,z+.127,2.641,1.226)
   k.line(kx,3.617,z,kx+1.35,4.054,z,.032,0x4b5654,steel)
  }
 }
 return k
}
