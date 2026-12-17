import * as T from 'three'
import {roads,stops,visits,random} from './route.js'
import {material} from './mesh.js'
// All street furniture graphics share a single locally drawn atlas.
let sheet
const panels=new Map(),W=2048,H=4096
let gx=0,gy=0,rh=0
function make(){
 const page=document.createElement('canvas');page.width=W;page.height=H
 const c=page.getContext('2d')
 c.textAlign='center';c.textBaseline='middle'
 function text(s,x,y,size,color='#151f27',max=900,weight=700){
  c.fillStyle=color;c.font=weight+' '+size+'px Arial, "Microsoft JhengHei", "PingFang TC", sans-serif'
  c.fillText(s,x,y,max)
 }
 function panel(id,w,h,bg,draw){
  if(gx+w+4>W){gy+=rh+4;rh=0;gx=0}
  if(gy+h>H)throw Error('street atlas too small '+id)
  c.save();c.translate(gx,gy);c.fillStyle=bg;c.fillRect(0,0,w,h)
  c.beginPath();c.rect(0,0,w,h);c.clip()
  draw(w,h)
  c.restore();panels.set(id,[gx,gy,w,h]);gx+=w+4;rh=Math.max(rh,h)
 }
 function ring(x,y,r,bg){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=bg;c.fill()
 }
 const black='#131d25',red='#d62532',white='#fffdf4',green='#00734c',navy='#135089'
 for(let [,en,tc] of roads){
  panel(en,512,138,white,(w,h)=>{
   c.strokeStyle=black;c.lineWidth=7;c.strokeRect(6,6,w-12,h-12)
   text(en,w/2,43,48,black,455);text(tc,w/2,99,47,black,406)
   text('‹',36,93,62);text('›',w-36,93,62)
  })
 }
 stops.forEach(([s,_,en,tc],i)=>{
  panel('TR'+s,426,105,green,(w,h)=>{
   ring(52,52,43,white);text(30+i*2+'W',52,54,33,green,78)
   text(tc,256,32,38,white,306);text(en,256,78,30,white,307)
  })
 })
 panel('east',426,105,green,()=>{
  ring(52,52,43,white);text('東',52,55,46,green,78)
  text('東行電車',252,32,37,white,306);text('Eastbound',252,77,32,white,302)
 })
 panel('tramMap',245,512,white,()=>{
  c.fillStyle=green;c.fillRect(0,0,245,48);text('電車路線   TRAMWAYS',123,26,21,white,214)
  c.fillRect(24,63,4,424)
  stops.slice(1,-2).forEach(([s,_,en,tc],i)=>{
   let y=68+i*20.6
   ring(26,y,6,green);ring(26,y,3,white)
   text(tc,85,y,14,black,85);text(en,179,y,12,black,97)
  })
 })
 panel('trainMap',486,512,'#e5e8e8',()=>{
  c.fillStyle='#1f425c';c.fillRect(0,0,486,61)
  text('港島綫    Island Line',243,32,31,white)
  c.fillStyle='#94d6f0';c.fillRect(0,62,486,98)
  text('維多利亞港    Victoria Harbour',243,101,17,'#1e536a')
  c.fillStyle='#1b5a9a';c.fillRect(24,204,440,9)
  for(let [i,[,en,tc]] of [...visits].reverse().entries()){
    const x=48+i*64
    c.fillStyle=[red,'#efbe21',red,navy,navy,navy,'#96519f'][i]
    if([0,1,6].includes(i))c.fillRect(x-4,62,8,146)
    ring(x,208,11,black);ring(x,208,7,white)
    for(let j=0;j<tc.length;j++)text(tc[j],x,242+j*26,22)
    c.save();c.translate(x,356);c.rotate(-Math.PI/2);text(en,0,0,16,black,112);c.restore()
  }
  c.fillStyle='#1f425c';c.fillRect(0,440,486,72)
  text('往堅尼地城      ←         →      往柴灣',243,461,22,white)
  text('Kennedy Town                        Chai Wan',243,490,19,white)
 })
 visits.forEach(([s,en,tc],i)=>{
  panel('mtr'+i,495,115,'#192231',()=>{
   ring(59,57,48,'#b6112d');c.strokeStyle=white;c.lineWidth=6
   c.beginPath();c.moveTo(59,21);c.lineTo(59,93);c.stroke()
   for(let y of [31,84]){
    c.beginPath();c.moveTo(35,y);c.bezierCurveTo(35,66-(y===31?0:14),83,66-(y===31?0:14),83,y);c.stroke()
   }
   text(tc,255,34,43,white,255);text(en,255,82,35,white,260)
   c.fillStyle='#f9bd35';c.fillRect(398,17,77,80)
   text(['B2','B','A1','F1','A3','C1','G'][i],436,61,48,black,70)
  })
 })
 for(let i=0;i<5;i++){
  panel('direction'+i,505,231,'#146295',()=>{
   c.lineWidth=7;c.strokeStyle=white;c.strokeRect(7,7,491,217)
   let set=[['Causeway Bay','銅鑼灣','Central','中環'],['Victoria Park','維多利亞公園','Wan Chai','灣仔'],['Wan Chai','灣仔','Aberdeen','香港仔'],['Central','中環','Admiralty','金鐘'],['Sheung Wan','上環','The Peak','山頂']][i]
   for(let j=0;j<2;j++){
    text(set[j*2],280,42+j*103,44,white,375)
    text(set[j*2+1],280,88+j*103,38,white,344)
   }
   text('↑',58,54,92,white);text('←',59,168,68,white)
  })
 }
 panel('bus',240,310,'#edc747',()=>{
  c.fillStyle='#b41a2e';c.fillRect(0,0,240,94);text('巴士站',120,31,45,white);text('BUS STOP',120,74,27,white)
  text('2  •  2A',120,132,47);text('8X  10',120,198,47);text('23  25',120,260,47)
 })
 panel('table',200,408,white,()=>{
  for(let i=0;i<3;i++){
   c.fillStyle=[navy,red,green][i];c.fillRect(0,i*136,200,28)
   text(['2   Central','8X  Happy Valley','10  North Point'][i],100,15+i*136,17,white,188)
   for(let j=0;j<8;j++){c.fillStyle=j%2?'#9d9d9d':'#6689b2';c.fillRect(12,38+j*11+i*136,172-j*3,3)}
  }
 })
 panel('bin',196,200,'#f9ecbd',()=>{
  ring(97,68,48,'#347f4b');text('潔',97,70,60,white)
  text('保持香港清潔',98,139,26,green,172);text('KEEP HONG KONG CLEAN',98,173,15,green,180)
 })
 panel('ad',384,192,'#fae8c1',()=>{
  c.fillStyle='#db4037';c.fillRect(0,0,384,70)
  text('盛夏  •  優惠',192,36,42,white)
  text('海港百貨',192,114,62,'#26466a');text('H A R B O U R    S T O R E S',192,165,19)
 })
 panel('notice',176,170,'#ecce35',()=>{
  text('⚡',88,53,67,black);text('危險',88,106,41,red);text('DANGER',88,148,25)
 })
 panel('taxi',192,209,white,()=>{
  c.fillStyle=navy;c.fillRect(0,0,192,107);text('P',96,59,92,white)
  text('的士站',96,140,39);text('TAXI',96,185,40)
 })
 panel('keepLeft',160,160,'#0759b4',()=>{ring(80,80,78,white);ring(80,80,71,'#1666ad');text('↙',79,80,120,white)})
 panel('fifty',160,160,white,()=>{ring(80,80,78,red);ring(80,80,63,white);text('50',80,86,90)})
 panel('stop',150,238,white,()=>{ring(75,73,71,red);ring(75,73,57,navy);c.strokeStyle=red;c.lineWidth=12;c.beginPath();c.moveTo(27,25);c.lineTo(123,122);c.stroke();text('上午 7',75,168,29);text('下午 7',75,211,29)})
 panel('tag',100,180,'#ebf1df',()=>{text('H',50,42,60,green);text('4107',50,91,40,green);text('31',50,142,45,green)})
 panel('look',512,172,'rgba(0,0,0,0)',()=>{
   const rng=random(1323)
   text('LOOK RIGHT',195,46,64,'#ece9de',374)
   text('望  右',195,125,80,'#ece9de',242)
   c.beginPath();c.moveTo(382,90);c.lineTo(478,90);c.moveTo(442,55);c.lineTo(478,90);c.lineTo(442,126)
   c.lineWidth=17;c.strokeStyle='#ece9de';c.stroke()
   for(let n=0;n<929;n++)c.clearRect(rng()*512,rng()*172,rng()*4,rng()*3)
 })
 for(const [id,words] of [['busPaint',['BUS','STOP','巴士','站']],['slowPaint',['SLOW','慢駛']]]){
  panel(id,184,126*words.length,'rgba(0,0,0,0)',(w,h)=>{
   const rng=random(877)
   for(let i=0;i<words.length;i++)text(words[i],w/2,i*126+66,112,'#e3ded0',w-17,700)
   for(let n=0;n<h*3;n++)c.clearRect(rng()*w,rng()*h,rng()*4,rng()*2.4)
   for(let n=0;n<33;n++)c.clearRect(rng()*w,rng()*h,rng()*1.9,rng()*45)
  })
 }
 const map=new T.CanvasTexture(page);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 sheet=material({map,roughness:.68,alphaTest:.39})
}
const geo=new Map()
export function plate(k,id,x,y,z,w,h,angle=0,rx=0,tint=0xffffff){
 if(!sheet)make()
 let g=geo.get(id)
 if(!g){
  const [l,t,r,b]=panels.get(id)
  g=new T.PlaneGeometry()
  const uv=g.attributes.uv
  for(let i=0;i<4;i++)uv.setXY(i,(l+2+uv.getX(i)*(r-4))/W,1-(t+2+(1-uv.getY(i))*(b-4))/H)
  geo.set(id,g)
 }
 const o=k.addGeo(g,sheet,tint,x,y,z,w,h,1)
 o.rotation.set(rx,angle,0,'YXZ');return o
}

