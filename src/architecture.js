// Island street elevations, in metres. In each facade's local basis u heads
// right as seen from the street, y is vertical and d projects toward the road.
// The route bends these batches into place after generation.
import * as THREE from 'three';
import { archMaterials, randomStream } from './archSurfaces.js';
import { billboardSite } from './shop-sites.js';
import { route } from './route.js';

const white=0xffffff;
const choose=(r,a)=>a[(r()*a.length)|0];
const tileColors=[0xcbaf9d,0x9e6451,0x9d736a,0x975344,0x9b7063,0xc39c92,
  0xe1dacf,0xe4d5bd,0xb5aea2,0xb9cac9,0xf1ece8,0xdde8df,0xd8c3bb,0x9caaa0];
const renderColors=[0xe7ddd0,0xe3d6b2,0xe2ccaa,0xecddbd,0xf1dbbb,0xe3d7ce,
  0xf4d696,0xd6d7ca,0xbfdbd7,0xd69885,0xe6afaa,0xeac1b7,0xe1caca,
  0xaac0ba,0xb2c3c1,0xebded3,0xe5c8c1,0xe2b5b3,0xd8d8d2,0xe8d5bc,0xf0e0bd];
const venetian=[0xf7f2d6,0xd3d1c2,0xc2bcb1,0xb9a693,0x968c80,0xf1ece3,0xa4b4b8];
const trimColors=[0xbcc3c1,0x876455,0x968572,0xedebe1,0x918880,0x55493a,0x354248,0x7d827e,0x9c6c58];
const curtainWallColors=[0x9cc5d3,0xa4e0dd,0xb2c3df,0xbabfb8,0x86a9ae,0x7792ae,0x939db6,
  0xe9dccd,0xaff4e4,0x9dc0bd,0xb1d4db,0x83aaaf,0xd2ddec,0xb3d4c9];
const utilityColors=[0xe3ddcc,0xf8efd6,0xf0ede5,0xb4b2a6,0xfffedf,0xb3afa1,0xfffef2];
const uvUnit=[0,0,1,1], colors=new Map();

function rgb(c) {
  let val=colors.get(c);
  if(!val){val=new THREE.Color(c);colors.set(c,val);}
  return val;
}

function address(id,n){
  const x=id%n,y=n-1-Math.floor(id/n), e=.008;
  return [(x+e)/n,(y+e)/n,(x+1-e)/n,(y+1-e)/n];
}
const windows=Array.from({length:64},(_,i)=>address(i,8));
const equipment=Array.from({length:16},(_,i)=>address(i,4));

// Indexed quads, one attribute stream per material. Sharing the staging
// buffers prevents garbage-collection spikes when new chunks stream in.
class Batch {
  constructor(){this.count=0;this.grow(256);}
  grow(size){
    for(const [k,n] of [['p',3],['n',3],['c',3],['uv',2]]){
      const buf=new Float32Array(4*size*n);
      if(this[k]) buf.set(this[k]);
      this[k]=buf;
    }
    this.capacity=size;
  }
  writeVertex(i,u,y,d,nx,ny,nz,col,light,tx,ty,facade){
    const j=i*3;
    this.p[j]=facade.side*(13.3-d);
    this.p[j+1]=y;
    this.p[j+2]=facade.z+facade.side*u;
    this.n[j]=nx;this.n[j+1]=ny;this.n[j+2]=nz;
    this.c[j]=col.r*light;this.c[j+1]=col.g*light;this.c[j+2]=col.b*light;
    this.uv[i*2]=tx;this.uv[i*2+1]=ty;
  }
  push(facade,a,b,c,d,color,uv,bot,top){
    if(this.count===this.capacity) this.grow(this.capacity*2);
    const ax=b[0]-a[0], ay=b[1]-a[1], az=b[2]-a[2];
    const bx=d[0]-a[0], by=d[1]-a[1], bz=d[2]-a[2];
    const nu=ay*bz-az*by, ny=az*bx-ax*bz, nd=ax*by-ay*bx;
    const len=Math.sqrt(nu*nu+ny*ny+nd*nd);
    if(len<1e-9) return;
    const x=-facade.side*nd/len, y=ny/len, z=facade.side*nu/len;
    const q=this.count++*4, col=rgb(color);
    this.writeVertex(q,a[0],a[1],a[2],x,y,z,col,bot,uv[0],uv[1],facade);
    this.writeVertex(q+1,b[0],b[1],b[2],x,y,z,col,bot,uv[2],uv[1],facade);
    this.writeVertex(q+2,c[0],c[1],c[2],x,y,z,col,top,uv[2],uv[3],facade);
    this.writeVertex(q+3,d[0],d[1],d[2],x,y,z,col,top,uv[0],uv[3],facade);
  }
  finish(mat,group,lod) {
    if(!this.count) return;
    const n=this.count*4;
    const index=n<65536 ? new Uint16Array(this.count*6):new Uint32Array(this.count*6);
    for(let i=0,j=0;i<n;i+=4,j+=6){
      index[j]=i;index[j+1]=i+1;index[j+2]=i+2;
      index[j+3]=i;index[j+4]=i+2;index[j+5]=i+3;
    }
    const g=new THREE.BufferGeometry();
    g.setIndex(new THREE.BufferAttribute(index,1));
    g.setAttribute('position',new THREE.BufferAttribute(this.p.slice(0,n*3),3));
    g.setAttribute('normal',new THREE.BufferAttribute(this.n.slice(0,n*3),3));
    g.setAttribute('color',new THREE.BufferAttribute(this.c.slice(0,n*3),3));
    g.setAttribute('uv',new THREE.BufferAttribute(this.uv.slice(0,n*2),2));
    const mesh=new THREE.Mesh(g,mat);
    mesh.name=mat.name;
    mesh.castShadow=lod<2;
    mesh.receiveShadow=true;
    group.add(mesh);this.count=0;
  }
}

const batches={};
let warpStep=0;

class Elevation {
  constructor(block,lod){
    this.side=block.side;
    this.z=block.z;
    this.lod=lod;
    this.seed=block.seed;
    this.h=block.height;
    this.w=block.width;
    this.style=block.style;
    this.shift=(block.seed%10007)/10007;
  }
  quad(key,a,b,c,d,color,uv=uvUnit,bot=1,top=bot){
    const batch=batches[key]||(batches[key]=new Batch());
    // A long strip needs two triangles per section when cut as a quad. If
    // the two source triangles are clipped separately, the diagonal makes
    // repeated new vertices along each slice of a curving facade.
    if(warpStep && Math.abs(b[0]-a[0])>warpStep && a[0]===d[0] && b[0]===c[0]){
      const start=this.z+this.side*a[0],end=this.z+this.side*b[0],dir=Math.sign(end-start);
      const lerp=(p,q,t)=>[p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1]),p[2]+t*(q[2]-p[2])];
      let prev=a,last=d,left=uv[0];
      for(let z=dir*warpStep*(Math.floor(dir*start/warpStep)+1);dir*(end-z)>.001;z+=dir*warpStep){
        if(dir*(z-start)<.001)continue;
        const t=(z-start)/(end-start),lo=lerp(a,b,t),hi=lerp(d,c,t);
        const right=uv[0]+t*(uv[2]-uv[0]);
        batch.push(this,prev,lo,hi,last,color,[left,uv[1],right,uv[3]],bot,top);
        left=right;prev=lo;last=hi;
      }
      batch.push(this,prev,b,c,last,color,[left,uv[1],uv[2],uv[3]],bot,top);
      return;
    }
    batch.push(this,a,b,c,d,color,uv,bot,top);
  }
  panel(key,color,l,r,y,t,d,uv,bot=1,top=bot){
    this.quad(key,[l,y,d],[r,y,d],[r,t,d],[l,t,d],color,uv,bot,top);
  }
  ribbon(key,color,l,r,y,t,d0,d1,uv,bot=1,top=bot){
    this.quad(key,[l,y,d0],[r,y,d1],[r,t,d1],[l,t,d0],color,uv,bot,top);
  }
  ledge(key,color,l,r,y,d0,d1,uv,near=1,far=near){
    this.quad(key,[l,y,d1],[r,y,d1],[r,y,d0],[l,y,d0],color,uv,near,far);
  }
  box(key,color,l,r,y,t,back,front,uv=uvUnit,shade=1,cap=true,exposed=false){
    this.panel(key,color,l,r,y,t,front,uv,shade);
    this.ribbon(key,color,l,l,y,t,back,front,uv,shade*.91);
    this.ribbon(key,color,r,r,y,t,front,back,uv,shade*.91);
    if(cap){
      this.ledge(key,color,l,r,t,back,front,uv,shade*.97);
      this.ledge(key,color,l,r,y,front,back,uv,shade*.8);
    }
    if(exposed) this.panel(key,color,r,l,y,t,back,uv,shade);
  }
  pipe(color,x,d,y,t,rad,segments=6) {
    for(let k=0;k<segments;k++){
      const a=2*Math.PI*k/segments,b=2*Math.PI*(k+1)/segments;
      this.ribbon('frame',color,x+rad*Math.sin(a),x+rad*Math.sin(b),
        y,t,d+rad*Math.cos(a),d+rad*Math.cos(b));
    }
  }
  // A short strap on a wall. The bent returns make it readable at a tangent.
  strap(c,x0,y0,d0,x1,y1,d1,gauge=.023){
    const len=Math.max(Math.hypot(y1-y0,x1-x0),.0001);
    const dx=(y1-y0)/len*gauge*.5,dy=(x0-x1)/len*gauge*.5;
    if(len>.001){
      this.quad('frame',[x0-dx,y0-dy,d0],[x0+dx,y0+dy,d0],[x1+dx,y1+dy,d1],[x1-dx,y1-dy,d1],c);
    }
    if(Math.abs(d1-d0)>.02){
      const g=gauge*.5;
      const a=[x0,y0-g,d0],b=[x1,y1-g,d1],e=[x1,y1+g,d1],f=[x0,y0+g,d0];
      this.quad('frame',a,b,e,f,c); this.quad('frame',b,a,f,e,c);
    }
  }
  paint(key,c,l,r,y,t,d,shade=1,top=shade) {
    const scale=key==='tile'?5.12:9;
    this.panel(key,c,l,r,y,t,d,[this.shift+l/scale,y/scale,this.shift+r/scale,t/scale],shade,top);
  }
  // Enclose a block including the faces visible down side streets. The
  // subdivisions follow the turn of the road so reveals meet their backing.
  shell(key,c,backKey,backColor,w,y,t,d,back,segments,windowScale=1){
    const l=-w/2,r=w/2;
    const exterior=backKey==='office', unit=exterior?17:15;
    const rows=(t-y)/(exterior?29:23.5);
    const horizontal=[this.shift,0,this.shift+(d-back)/unit,rows];
    const skin=['old','home','office'].includes(key);
    const split=Math.max(1,Math.ceil(w/14));
    for(let j=0;j<segments;j++) {
      const a=(j/segments-.5)*w,b=((j+1)/segments-.5)*w;
      if(skin) this.panel(key,c,a,b,y,t,d,[(a+w/2)/unit,0,(b+w/2)/unit,rows*windowScale],.76,1);
      else this.paint(key,c,a,b,y,t,d,.8,1);
    }
    this.ribbon(backKey,backColor,l,l,y,t,back,d,horizontal,.56,.93);
    this.ribbon(backKey,backColor,r,r,y,t,d,back,horizontal,.56,.93);
    for(let j=0;j<split;j++){
      const a=(j/split-.5)*w,b=((j+1)/split-.5)*w;
      this.panel(backKey,backColor,b,a,y,t,back,[a/unit,0,b/unit,rows],.63,.86);
      this.ledge('frame',0x918e84,a,b,t,back,d);
    }
  }
}

// Rotate the local elevation around a corner, keeping all utility pipework
// and door reveals in the same coordinate system as the front windows.
function sideStreet(f,sign,depth,c) {
  const wall=Object.create(f);
  const r=randomStream(f.seed+sign*574891);
  const edge=f.w*.5+.018;
  const turn=([u,y,d])=>[sign*(edge+d),y,-sign*u];
  wall.quad=(key,a,b,p,q,...rest)=>f.quad(key,turn(a),turn(b),turn(p),turn(q),...rest);
  const l=sign>0 ? .15:-depth+.12, u=sign>0?depth-.12:-.15;
  const n=Math.max(3,Math.floor((u-l)/3.5)), pitch=(u-l)/n;
  const building=f.style==='tenement'||f.style==='residential';
  const base=choose(r,[0x575e5b,0x554938,0x646f6d,0x6f604f,0x967963]);
  wall.paint('tile',building?c:0xcec7bc,l,u,-.12,4.46,.031,.36,.85);
  wall.paint('tile',base,l,u,-.11,.37,.049,.42,.83);
  for(let j=0;j<n;j++){
    const a=l+j*pitch,b=a+pitch,x=(a+b)*.5;
    const entrance=sign>0?j===0:j===n-1;
    const door=j%3===0 && j!==n-1;
    const bar=building?0x55584e:0x556575;
    const inner=choose(r,[0x436761,0x64726d,0x6f6762,0x567572,0x454647,0x535c55]);
    const frame=building?0x605a4e:0x919590;
    wall.box('frame',bar,a+.085,b-.085,-.074,3.37,.03,.092,uvUnit,.83);
    if(door || entrance || r()<.32) {
      wall.panel('glass',0xffebcd,a+.17,b-.17,.14,3.26,.103,windows[48+Math.floor(r()*16)]);
      wall.box('frame',frame,x-.03,x+.03,.05,3.26,.102,.17);
      wall.box('frame',frame,a+.17,b-.17,2.3,2.393,.1,.156);
      wall.box('frame',0xd1c6ab,x+.09,x+.13,.78,1.37,.1,.2);
      wall.box('frame',0xede1bd,x-.13,x-.09,.78,1.37,.1,.2);
      if(!f.lod){
        wall.box('frame',0x353730,a+.04,b-.04,3.37,3.49,.04,.86);
        wall.box('frame',choose(r,[0x987649,0x586a6b,0x187065,0x9f463c,0x644531]),a,b,3.49,3.9,.04,.79);
        wall.box('frame',0xe4d8ab,a+.2,b-.2,3.31,3.37,.58,.66);
        wall.box('frame',0x266259,x-.28,x+.28,2.18,2.34,.15,.21);
        wall.panel('frame',0xefe4cf,x-.17,x+.17,2.22,2.27,.219);
      }
    }else{
      wall.panel('kit',inner,a+.113,b-.113,.022,2.9,.104,equipment[12]);
      wall.panel('kit',0xb2aaa0,a+.11,b-.11,2.91,3.32,.109,equipment[15]);
      if(!f.lod) {
        wall.box('frame',frame,x-.085,x+.085,.03,2.98,.1,.164);
        wall.box('frame',0x6b665c,a+.071,b-.071,2.83,2.99,.098,.231);
      }
    }
    wall.box('frame',frame,a-.019,a+.084,-.06,4.44,.03,.143);
    if(!f.lod) {
      if(j%2===1) drain(wall,r,a+.12,.092,.015,8.4,.063);
      if(building || j%2===0) {
        airConditioner(wall,r,a+.75,4.66,.029,false,true);
        if(r()<.51) airConditioner(wall,r,a+.75,5.39,.029,false,true);
        if(r()<.38) airConditioner(wall,r,b-.75,4.66,.029,false,true);
      }
    }
  }
  wall.box('frame',base,l,u,4.13,4.48,.044,.32);
  // Feet of columns, concrete service apron and kerb, drain grilles.
  wall.box('tile',0xbeb7a7,l,u,-.15,-.012,-.03,1.08,[0,0,(u-l)/4,.27]);
  if(!f.lod) for(let j=0;j<n;j+=2) {
    const x=l+pitch*(j+.5);
    wall.ledge('kit',0x676968,x-.46,x+.46,-.005,.69,1.01,equipment[12]);
    const a=x+pitch*.5-.17;
    wall.box('frame',0xa7afa8,a-.19,a+.11,.86,1.46,.14,.31);
    wall.panel('frame',0xe0be4b,a-.145,a+.08,1.21,1.33,.319);
    wall.box('frame',0x61635e,a-.043,a+.005,-.03,.89,.133,.187);
  }
}

function storefrontSupport(f,depth,c) {
  const r=f.w*.5;
  f.box('tile',c,-r+.01,r-.01,-.11,4.54,-depth,-4.08,[0,0,3,.9],.69,false,true);
  f.ledge('tile',c,-r,r,4.47,.34,-4.11,[0,0,f.w/5,.82],.7);
  if(f.lod<2) for(const side of f.freeSides) {
    if(40-side*f.side*f.z-f.w/2>.72)sideStreet(f,side,depth,c);
  }
}

// Window units and split-system condensers. Every cabinet has a solid
// underside, a real side return and a front grille. Pipe runs and shelves
// are prioritised for the lower floors.
function airConditioner(f,r,x,y,d,compact,close,reach=0) {
  const w=compact?.52+r()*.12:.82+r()*.16;
  const h=compact?.37+r()*.08:.51+r()*.13;
  const depth=(compact?.44:.34)+r()*.12;
  const a=x-w*.5,b=x+w*.5,lift=d+reach,front=lift+depth;
  const c=choose(r,utilityColors);
  const face=equipment[(compact ? 4:0)+(r()*4|0)];
  const side=equipment[8+(r()*4|0)];
  if(f.lod===1){
    f.panel('kit',c,a,b,y,y+h,front,face,.8,1);
    f.ledge('frame',c,a,b,y,front,d,uvUnit,.72);
    f.ribbon('kit',c,a,a,y,y+h,d,front,side,.76);
    f.ribbon('kit',c,b,b,y,y+h,front,d,side,.76);
    return;
  }
  f.panel('kit',c,a,b,y,y+h,front,face,.82,1);
  f.ribbon('kit',c,a,a,y,y+h,lift,front,side,.79);
  f.ribbon('kit',c,b,b,y,y+h,front,lift,side,.79);
  f.ledge('frame',c,a,b,y,front,lift,uvUnit,.56);
  f.ledge('frame',c,a,b,y+h,lift,front,uvUnit,.85);
  if(reach>0) f.panel('frame',c,b,a,y,y+h,lift,uvUnit,.6);
  if(!close) return;
  const iron=choose(r,[0x414544,0x4a4641,0x7c6a58,0x645344,0x59493e]);
  for(const p of [a+.084,b-.084]){
    f.box('frame',iron,p-.019,p+.019,y-.041,y,d-.017,front+.028);
    if(!compact) f.strap(iron,p,y-.38,d+.015,p,y-.038,front-.04,.04);
  }
  if(!compact || r()<.35) {
    const s=r()<.5?-1:1,p=s<0?a:b;
    const hose=choose(r,venetian);
    f.strap(hose,p,y+.18,lift+.16,p+s*.104,y+.135,lift+.12,.037);
    f.strap(hose,p+s*.104,y+.135,lift+.12,p+s*.184,y-.15,d+.08,.038);
    f.strap(hose,p+s*.184,y-.15,d+.08,p+s*.232,y-.17,d+.003,.038);
  }
}

function drain(f,r,x,d,y,t,width) {
  const c=choose(r,venetian);
  const z=d+width+.054;
  if(f.lod!==0){
    f.box('frame',c,x-width,x+width,y,t,d,z+width,uvUnit,.79,false);
    return;
  }
  f.pipe(c,x,z,y,t,width);
  for(let bot=y+.6;bot<Math.min(t-.1,34);bot+=3.06){
    f.pipe(0x948475,x,z,bot,bot+.095,width+.012);
    f.box('frame',0x625e51,x-.068,x+.068,bot+.032,bot+.065,d,z+.018,uvUnit,.9,false);
  }
  if(r()<.6) {
    const l=x+width+.078;
    f.pipe(0x6c5b4c,l,z,y+.06,t-.14,.021,4);
  }
}

function sill(f,key,c,l,r,y,h,d,project,level) {
  const edge=d+project;
  f.panel(key,c,l,r,y,y+h,edge,[l/5,y/5,r/5,(y+h)/5],.81,.97);
  f.ledge(key,c,l,r,y,edge,d,[l/5,0,r/5,project/5],.56,.75);
  if(level<2) {
    f.ribbon(key,c,l,l,y,y+h,d,edge,uvUnit,.78);
    f.ribbon(key,c,r,r,y,y+h,edge,d,uvUnit,.78);
  }
  if(level===0){
    f.ledge('frame',0x8a8679,l,r,y+h,d,edge);
    f.panel('frame',0x6a655b,l,r,y+.009,y+.022,edge+.0025);
  }
}

function balcony(f,r,c,l,u,y,d) {
  const front=d+.39;
  sill(f,'plaster',c,l,u,y-.09,.09,d,.42,1);
  f.box('frame',c,l,u,y+.67,y+.71,front-.04,front,uvUnit,1,true,true);
  f.panel('frame',c,l,u,y+.14,y+.17,front-.022,uvUnit,.8);
  const bars=Math.ceil((u-l)/.145);
  for(let k=0;k<=bars;k++){
    const x=l+(u-l)*k/bars;
    if(k===0 || k===bars){
      f.box('frame',c,x-.014,x+.014,y,y+.675,front-.04,front-.009,uvUnit,.89,false);
      f.box('frame',c,x-.014,x+.014,y+.68,y+.709,d,front,uvUnit,.92,true);
    }else {
      f.panel('frame',c,x-.009,x+.009,y,y+.685,front-.009,uvUnit,.9);
    }
  }
  if(r()<.54) {
    const fabric=[0xd2d3ce,0x7192a4,0x786785,0xb96e62,0xc2956c,0x79868a,0xe4dcdd,0x415d72];
    for(let j=0;j<3;j++) {
      const x=l+(u-l)*(.1+j*.28),w=.28+r()*.22,h=.24+r()*.45;
      const tone=choose(r,fabric);
      for(let n=0;n<4;n++){
        const a=x+w*n*.25,b=a+w*.25;
        const da=front+.037+Math.sin(3*n)*.025;
        const db=front+.037+Math.sin(3*(n+1))*.025;
        f.quad('frame',[a,y+.69-h,da],[b,y+.69-h,db],[b,y+.714,front+.009],[a,y+.714,front+.009],tone,uvUnit,n%2?.6:.86,1);
      }
      f.ledge('frame',tone,x,x+w,y+.714,front-.076,front+.009);
    }
  }
}

function dryingRack(f,r,l,u,bot,top,d) {
  const rail=top-.211,front=d+.564;
  const mid=(l+u)/2,half=Math.min(.936,(u-l)*.445);
  const tube=choose(r,[0x716f63,0x919483,0x6b625b,0xc3bfaa]);
  const fabric=[0x293447,0xc2d0d7,0xf0eeee,0xb86968,0xb99772,0x7d849a,0x36668b,0x504f59];
  for(const s of [-1,1]){
    const x=mid+s*half;
    f.box('frame',tube,x-.021,x+.021,rail-.038,rail+.018,d-.06,front+.038);
    f.strap(tube,x,rail-.38,d,x,rail-.022,front-.086,.021);
  }
  f.box('frame',tube,mid-half-.08,mid+half+.08,rail-.021,rail+.017,front-.021,front+.02);
  const n=half>.701?3:2;
  for(let i=0;i<n;i++){
    const x=mid-half+(i+.5)*(2*half/n)+(r()-.5)*.064;
    const id=Math.floor(r()*8),slot=equipment[id],cut=id%4;
    const w=Math.min(half/n,cut===1?.179:.243);
    const cloth=choose(r,fabric),h=cut===1?.866:.491+r()*.187;
    const bottom=Math.max(bot+.106,rail-h-.097);
    const forward=front+.082*r();
    if(cut>=2){
      f.strap(tube,x,rail+.01,front,x,rail-.097,front,.012);
      f.strap(tube,x-w*.86,rail-.195,front,x,rail-.062,front,.011);
      f.strap(tube,x,rail-.062,front,x+w*.86,rail-.195,front,.011);
    }
    const ceiling=rail+(cut>=2?-.042:.037);
    for(let j=0;j<3;j++){
      const a=x-w+j*w*2/3,b=a+w*2/3;
      const u=slot[0]+(slot[2]-slot[0])*j/3,v=u+(slot[2]-slot[0])/3;
      const da=j%2?forward+.038:forward-.021,db=j%2?forward-.021:forward+.038;
      f.quad('domestic',[a,bottom,da],[b,bottom,db],[b,ceiling,front+.026],[a,ceiling,front+.026],
        cloth,[u,slot[1],v,slot[3]],j%2?.79:.97,.82);
    }
  }
}

function sillPlants(f,r,l,u,y,d) {
  const mid=(l+u)/2, c=choose(r,[0xbdb4a6,0x817668,0xc2bcab]);
  const n=Math.min(4,Math.floor((u-l)/.364));
  if(n<1)return;
  f.box('frame',c,mid-n*.2,mid+n*.2,y-.061,y,d-.046,d+.359);
  for(let i=0;i<n;i++){
    const x=mid+(i-(n-1)/2)*.392;
    const h=.314+r()*.33,slot=equipment[8+(r()*5|0)];
    f.ribbon('domestic',white,x-.241,x+.241,y-.018,y+h,d+.217,d+.216,slot);
    f.ribbon('domestic',white,x+.044,x-.014,y-.018,y+h,d+.011,d+.364,slot);
  }
}

// Hooded, splayed bay windows are especially conspicuous on post-war
// residential towers. The underside is seen much more often than the roof.
function bayWindow(f,r,l,u,y,t,d,style,tint,trim,level,pop){
  const w=u-l;
  const uv=windows[style*16+(r()*16|0)];
  const front=d+pop;
  const right=pop>.26 && style===2;
  const inset=right?Math.min(.34,w*.15):.035;
  const color=.79+r()*.34;
  f.panel('glass',tint,l+inset,u-inset,y,t,front,uv,color,color*.94);
  if(level>1) return;
  const flank=right?'glass':'frame', c=right?tint:trim;
  f.ribbon(flank,c,l,l+inset,y,t,d,front,uv,.69,.77);
  f.ribbon(flank,c,u-inset,u,y,t,front,d,uv,.69,.77);
  if(right){
    f.quad('frame',[l,y,d],[u,y,d],[u-inset,y,front],[l+inset,y,front],trim,uvUnit,.65,.79);
    f.panel('frame',trim,l+inset,u-inset,y-.085,y,front+.015,uvUnit,.77);
    f.panel('frame',trim,l+inset,u-inset,t,t+.098,front+.01);
    f.ribbon('frame',trim,l,l+inset,y-.085,y,d,front+.015);
    f.ribbon('frame',trim,u-inset,u,y-.085,y,front+.015,d);
    f.quad('frame',[l,y-.085,d],[u,y-.085,d],[u-inset,y-.085,front+.015],[l+inset,y-.085,front+.015],trim,uvUnit,.48,.56);
    f.quad('frame',[l+inset,t+.098,front+.01],[u-inset,t+.098,front+.01],[u,t+.098,d],[l,t+.098,d],trim);
    for(const p of [l+inset,u-inset]){
      f.panel('frame',trim,p-.022,p+.022,y,t,front+.019,uvUnit,.75);
    }
  }else{
    f.ledge('frame',trim,l,u,y,front,d,uvUnit,.59);
    f.ledge('frame',trim,l,u,t,d,front);
  }
  if(level===0 && r()<.27 && style!==3){
    // Casement swung out at an angle, hinge on either side.
    const span=style===2?w*.225:w*.16;
    const a=l+inset+(w-2*inset-span)*(r()<.5?.018:.94);
    const h=t-y-.4, tilt=.22+r()*.21;
    const ad=front+.018,bd=front+tilt;
    f.ribbon('glass',tint,a,a+span,y+.035,y+h,ad,bd,uv,.73);
    f.ribbon('glass',tint,a+span,a,y+.035,y+h,bd,ad,uv,.73);
    f.box('frame',trim,a+span-.025,a+span+.015,y,y+h,bd-.02,bd+.02,uvUnit,1,false,true);
    f.ribbon('frame',trim,a,a+span,y,y+.041,ad,bd+.002);
    f.ribbon('frame',trim,a,a+span,y+h-.023,y+h+.023,ad,bd+.002);
  }
}

// Continue the occupied elevations around each exposed corner. A separate
// utility spine leaves enough room for kitchens, condensers and drain stacks
// alongside the smaller, recessed openings on the service elevations.
function returns(f,c,trim,base,n,depth,d,first,old,office=false){
  if(f.lod===2)return;
  const key=office?'frame':old?'plaster':'tile';
  const pitch=(f.h-base)/n;
  const details=f.lod===0;
  for(const sign of f.freeSides) {
    const clearance=40-sign*f.side*f.z-f.w/2;
    if(clearance<.72)continue;
    const rng=randomStream(f.seed+741903*sign);
    const wall=Object.create(f),edge=f.w*.5+.006;
    const turn=([u,y,d])=>[sign*(edge+d),y,-sign*u];
    wall.quad=(key,a,b,p,q,...rest)=>f.quad(key,turn(a),turn(b),turn(p),turn(q),...rest);
    const pipeGroup=rng()<.8?2:1;
    const roof=choose(rng,[0xc4c3ba,0x979995,0xe4e2d6,0xcaced2]);
    // Retail mezzanine, with windows and exhaust grilles.
    const a=sign>0?-first:-depth,b=sign>0?depth:first;
    const bays=Math.max(3,Math.round((b-a)/3.38)),pw=(b-a)/bays;
    wall.paint(key,c,a,b,4.47,base,.016,.77,.98);
    const rows=Math.max(1,Math.round((base-4.47)/3.7));
    for(let j=0;j<bays;j++){
      const lo=a+j*pw,hi=lo+pw;
      const dark=office?0x5d6667:0xc5bfac;
      for(let i=0;i<rows;i++) {
        const y=4.47+(base-4.47)*i/rows;
        const top=4.47+(base-4.47)*(i+1)/rows;
        const pane=!office && j===pipeGroup;
        if(pane){
          wall.panel('kit',dark,lo+.31,hi-.31,y+.46,top-.51,.059,equipment[12],.71);
        }else{
          wall.panel('glass',white,lo+.171,hi-.171,y+.311,top-.38,.049,windows[48+(rng()*16|0)],.89);
        }
        if(details){
          const x=lo+pw*.48;
          wall.box('frame',trim,x-.039,x+.039,y+.169,top-.22,.023,.113,uvUnit,.93,false);
          wall.box('frame',trim,lo+.113,hi-.113,top-.781,top-.708,.023,.128,uvUnit,.85,false);
          sill(wall,key,c,lo,hi,top-.32,.211,.017,.21,1);
        }
      }
      wall.box('frame',c,lo,lo+.158,4.51,base,.009,.157,uvUnit,.87,false);
    }
    wall.box('frame',roof,a,b,base-.169,base+.067,.011,.312,uvUnit,.8);
    const l=sign>0?-d:-depth,u=sign>0?depth:d;
    const count=Math.max(3,Math.round((u-l)/(office?4.48:3.11))),bay=(u-l)/count;
    const floors=details?Math.min(n,Math.ceil((51-base)/pitch)):Math.min(n,6);
    if(floors<1)continue;
    for(let j=0;j<count;j++){
      const lo=l+j*bay,hi=lo+bay;
      const utility=!office && j===pipeGroup;
      const tint=choose(rng,[0xc5d8d9,0xeef4eb,0xd1dcd7,0xf5f2e4]);
      const project=office?.059:old?.143:utility?.074:.253;
      const color=office?trim:utility?roof:c;
      wall.paint(key,color,lo,hi,base,base+pitch*floors,.009,.76,1);
      if(utility){
        for(const ox of [.103,.189,.241,.811,.87]){
          drain(wall,rng,lo+bay*ox,.057,base+.011,f.h-.101,ox===.241?.036:.061);
        }
      }else if(!office && (old || j%2===1)){
        drain(wall,rng,lo+.061,.119,base-.103,f.h-.412,.038);
      }
      if(!old){
        wall.box('frame',trim,lo,lo+(office?.147:.205),base,f.h,.008,.164,uvUnit,.84,false);
      }
      for(let k=0;k<floors;k++) {
        const y=base+k*pitch;
        const width=bay*(utility?.412:office?.93:old?.773:.691);
        const x=(lo+hi)/2,left=x-width/2,right=x+width/2;
        const bot=y+pitch*(utility?.29:office?.174:.24),top=y+pitch*(office?.957:.824);
        const type=office?3:old?0:2;
        const level=details && y<28?1:2;
        const p=level===1?project:.057;
        bayWindow(wall,rng,left,right,bot,top,.027,type,tint,trim,level,p);
        if(level===1){
          sill(wall,key,office?trim:color,office?lo:left-.08,office?hi:right+.08,bot-.133,.13,.023,p+.061,1);
          if(office) {
            wall.panel('frame',0xa6b0af,x-.037,x+.037,bot,top,.117);
          }else if(!utility && rng()<.65){
            const compact=old || rng()<.54;
            const off=compact?.312:.391,px=k%3===0?left+off:right-off;
            airConditioner(wall,rng,px,compact?top-.365:y+.053,compact?p+.021:.016,compact,false);
          }else if(utility){
            wall.panel('kit',0xd6ccba,left,right,y+.155,bot-.147,.069,equipment[12]);
          }
        }
      }
    }
  }
}

// Small retrofit sites on selected tenements. One bowed sheet is draped
// over two rows of uprights. Split outriggers, ties and a sloping catch fan
// are most visible when approaching on the same pavement.
function scaffold(f,d){
  if(f.lod===2) return;
  const r=randomStream(f.seed+611),near=f.lod===0;
  const bottom=10.65+r()*.34,top=Math.min(f.h+.85,24+r()*18);
  const width=f.w*(.68+r()*.267);
  const cells=Math.ceil(width/1.288),levels=Math.ceil((top-bottom)/1.621);
  const span=width/cells, pitch=(top-bottom)/levels;
  const posts=[], e=d+1.444;
  const bamboo=()=>choose(r,[0xc29b69,0xa07c54,0xb89a70,0x866844,0xcba775,0xb3996c]);
  const net=choose(r,[0x6cbfa0,0x529e7d,0x3a9270,0x3e9b89]);
  const l=-width*.5;
  for(let j=0;j<=cells;j++){
    const x=l+j*span+(r()-.5)*.077;
    posts.push(x);
    const waterline=top+r()*.269;
    f.pipe(bamboo(),x,e,bottom-.326,waterline,.039,near?5:3);
    if(near)f.pipe(bamboo(),x,e-.956,bottom-.129,waterline-.24,.039,5);
    f.strap(0x625750,x,bottom-.929,d,x,bottom-.05,e,.092);
    f.box('frame',bamboo(),x-.041,x+.041,bottom-.04,bottom+.046,d-.057,e+.238);
    if(near){
      f.box('frame',0x4f423a,x-.091,x+.091,bottom-.995,bottom+.037,d-.055,d+.119);
      f.strap(bamboo(),x,bottom-.031,e,x,bottom+.751,e+.953,.059);
    }
    for(let p=0;p<=levels;p++){
      const y=bottom+p*pitch;
      if(near){
        f.pipe(0x473c31,x,e,y-.061,y+.059,.051,5);
        f.box('frame',bamboo(),x-.033,x+.033,y-.052,y+.021,e-1.166,e+.173,uvUnit,.97);
      }
    }
  }
  const a=posts[0],b=posts[cells];
  for(let p=0;p<=levels;p++){
    const y=bottom+p*pitch+.002;
    f.box('frame',bamboo(),a-.184,b+.137,y-.037,y+.037,e+.01,e+.083,uvUnit,1,true,true);
    if(!near)continue;
    f.box('frame',bamboo(),a-.079,b+.054,y-.049,y+.026,e-1.031,e-.968);
    if(p%2===0){
      f.box('frame',0x79736a,a,b,y-.031,y+.047,e-.939,e-.013,uvUnit,.85,true,true);
      f.box('frame',0x827966,a,b,y+.042,y+.216,e-.055,e-.027);
    }
  }
  for(let p=0;p<levels;p++){
    const y=bottom+p*pitch;
    for(let j=0;j<cells;j++){
      const x=posts[j],u=posts[j+1],center=(x+u)/2;
      const shade=.881+r()*.171;
      const indent=.06+r()*.128;
      const edge=e+.113;
      const uv=[x/4,y/3,center/4,(y+pitch)/3];
      f.ribbon('net',net,x,center,y,y+pitch,edge,edge+indent,uv,shade,.82);
      f.ribbon('net',net,center,u,y,y+pitch,edge+indent,edge,[center/4,uv[1],u/4,uv[3]],.85,shade);
      if(p===0){
        f.quad('net',[x,bottom,e],[u,bottom,e],[u,bottom+.716,e+.917],[x,bottom+.716,e+.917],net,[x/4,0,u/4,.471],.7,1);
      }
    }
    if(p%3===0){
      for(let j=0;j<cells;j+=4){
        const end=posts[Math.min(cells,j+4)],rise=Math.min(top+.09,y+pitch*3);
        f.strap(bamboo(),posts[j],y,e+.117,end,rise,e+.117,.062);
        f.strap(bamboo(),end,y,e+.122,posts[j],rise,e+.122,.059);
      }
    }
  }
  for(const x of [a,b])f.ribbon('net',net,x,x,bottom,top,e-1.124,e+.121,[0,0,.331,(top-bottom)/3],.78);
  f.box('frame',bamboo(),a-.156,b+.156,bottom+.681,bottom+.756,e+.934,e+1.009,uvUnit,1,true,true);
}

function flats(f,old){
  const r=randomStream(f.seed), detail=f.lod;
  const plaster=old && r()<.82;
  const key=plaster?'plaster':'tile';
  const outer=old?'old':'home';
  const color=choose(r,old?renderColors:tileColors);
  const c=f.renderColor??color;
  const face=r()<.69?c:choose(r,old?renderColors:tileColors);
  const trim=choose(r,old?venetian:trimColors);
  const tint=choose(r,[0xfafaf2,0xe9dfd1,0xfaf9fa,0xd7efe9,0xcddfe7,0xedf1f1,0xeefaff]);
  const windowType=old?(r()<.67?0:1):2;
  const depth=old?11+r()*9:15+r()*8;
  const overhang=old?.5+r()*1.25:-.75-r()*2.8;
  const base=old?7.32+r()*.45:10.45+r()*3.8;
  const n=Math.max(3,Math.round(f.w/(2.83+r()*.91)));
  const podiumFloors=old?1:2;
  const stories=Math.max(2,Math.round((f.h-base)/(old?2.85:3.05)));
  const pitch=(f.h-base)/stories;
  const w=f.w-.019,bay=w/n;
  const archType=r();
  const hood=old && archType<.7, service=old ? archType>.6:archType<.29;
  const aperture=old?.75+r()*.19:.69+r()*.2;
  const step=old?.08+r()*.07:.31+r()*.24;
  const stripe=old?c:choose(r,tileColors);
  const vertical=!old && r()<.57;
  const first=old?.18:.07;
  const chunky=old && r()<.39;
  const secondary=!old && r()<.65;
  const separate=old && r()<.53;
  const alternate=r()<.65;
  storefrontSupport(f,depth,c);
  f.shell(detail===2?outer:key,c,outer,c,w,4.46,base,first,-depth,n);
  f.shell(detail===2?outer:key,c,outer,c,w,base-.01,f.h,overhang,-depth,n);
  if(detail===2) return;
  returns(f,c,trim,base,stories,depth,overhang,first,old);
  if(f.scaffold) scaffold(f,overhang);
  // Pedestal ring and the utility mezzanine immediately over the shops.
  for(let j=0;j<n;j++){
    const l=-w*.5+j*bay,u=l+bay;
    f.ledge(key,face,l,u,base,Math.max(first,overhang)+.07,Math.min(first,overhang)-.06,[l/5,0,u/5,.34],.52,.76);
    if(overhang<first) f.ledge(key,face,l,u,base,overhang-.03,first+.01,[l/5,0,u/5,.38],.8);
    for(let k=0;k<podiumFloors;k++){
      const a=4.46+(base-4.46)*k/podiumFloors,b=a+(base-4.46)/podiumFloors;
      const rng=randomStream(f.seed+j*9314+k*76547+6135);
      bayWindow(f,rng,l+.13,u-.13,a+.49,b-.38,first,old?1:3,white,trim,detail,.115);
      sill(f,key,face,l,u,a,.28,first,.14,detail);
      if(detail===0 && rng()<(old?.88:.46)){
        const choice=rng();
        const aY=a+.29+rng()*.14;
        airConditioner(f,rng,l+.63,aY,first+.09,false,true);
        if(choice<.26) airConditioner(f,rng,l+.62,aY+.83,first+.09,false,true);
        if(choice<.62 && old) airConditioner(f,rng,u-.59,aY+.04,first+.105,false,true);
      }
    }
    if(j%2===1 && detail===0) drain(f,r,l,first+.13,4.47,base,.043);
    if(overhang>0) f.box('frame',c,l,l+.14,base-.26,base+.06,first,overhang-.06,uvUnit,.61);
    if(overhang<0 && secondary) f.box('tile',face,l+.05,l+.34,4.46,base,first,first+.26,[0,0,.07,1.5]);
  }
  for(let j=0;j<n;j++){
    const l=-w*.5+j*bay,u=l+bay;
    const vr=randomStream(f.seed+j*17671+163);
    const darker=vertical && j%3===1;
    const useService=service && n>4 && j===Math.floor(n/2);
    const d=overhang+(darker?.22:0);
    const color=darker?stripe:(alternate && j%2===1?face:c);
    if(darker || color!==c) {
      f.paint(key,color,l,u,base,f.h,d+.012,.79,1);
      if(d>overhang){
        f.ribbon(key,color,l,l,base,f.h,overhang,d+.012,[0,0,.05,f.h/5],.79);
        f.ribbon(key,color,u,u,base,f.h,d+.012,overhang,[0,0,.05,f.h/5],.79);
        f.ledge(key,color,l,u,base,d+.012,overhang,uvUnit,.5);
      }
    }
    if(useService) {
      for(const off of [.19,.28,.76,.82]) drain(f,vr,l+bay*off,d+.024,base,f.h-.14,.061);
    }else if(old && (separate || j%2===0)){
      drain(f,vr,l+.1,d+.11,base-.02,f.h-.13,.044);
    }
    if(!old && (j%2 || vertical)){
      f.box(key,stripe,l,l+(vertical?.22:.117),base,f.h+.16,overhang-.01,d+.26,[0,0,.05,(f.h-base)/5]);
    }
    for(let k=0;k<stories;k++){
      const y=base+k*pitch;
      const rng=randomStream(f.seed+j*199379+k*5519+1739);
      const level=detail===1?2:y<19?0:y<40?1:2;
      const windowWidth=bay*(useService?.37:aperture);
      const mid=l+bay*.5;
      const left=mid-windowWidth*.5,right=mid+windowWidth*.5;
      const bottom=y+pitch*(old?.235:.27), top=y+pitch*(old?.819:.855);
      const ac=rng();
      const compact=(old && rng()<.65) || useService;
      const shouldCover=old && k%3===2 && j%2 && rng()<.39;
      const bracket=hood || (k===0) || (chunky && k%3===0) || (!old && k%6===0);
      const ledge=old?.23:.11;
      const pane=step*(level>1?.38:1);
      bayWindow(f,rng,left,right,bottom,top,d,windowType,tint,trim,level,pane);
      if(level<2 || (detail===0 && bracket)){
        const pad=hood?.01:.11;
        const a=hood?l:left-pad,b=hood?u:right+pad;
        if(old) sill(f,key,color,a,b,bottom-.108,.104,d,pane+.069,level);
        if(bracket) sill(f,key,chunky?face:color,l,u,y,.11+(chunky?.11:0),d,ledge,level);
        if(old && hood && level===0) sill(f,key,color,a,b,top,.077,d,pane+.14,level);
      }
      if(shouldCover && level===0) balcony(f,rng,trim,left,right,bottom-.04,d+pane);
      if((ac<(old?.75:.52) || useService) && (level<2 || (detail===0 && y<58 && ac<.28) || (detail===1 && y<20 && ac<.57))){
        const p=j%2===0 || useService?left+(compact?.31:.44):right-(compact?.31:.44);
        const z=compact?d+pane-.045:d+.008;
        const shelf=compact ? top-.41:y+.104;
        airConditioner(f,rng,p,shelf,z,compact,level===0,compact?0:ledge*.36);
      }
      if(detail===0 && old && y<23 && !useService && !shouldCover){
        const clutter=randomStream(f.seed+4349*j+66137*k+127);
        const use=clutter();
        if(use<.115 && (!compact || ac>.75)){
          dryingRack(f,clutter,left,right,bottom,top,d+pane);
        }else if(use<.209){
          sillPlants(f,clutter,left,right,bottom-.021,d+pane);
        }else if(use<.28 && ac>.75){
          f.panel('domestic',0xcabba2,left+.048,right-.046,top-.435-clutter()*.521,top,d+pane+.041,equipment[14]);
        }
      }
      if(level===0 && useService){
        f.strap(0x8a8071,l+.25,bottom-.28,d+.04,u-.24,bottom-.28,d+.04,.069);
      }
    }
    sill(f,key,c,l,u,f.h-.22,.42,overhang,.31,1);
  }
}

// Chung Wui Apartments at the Johnston Road fork. A half-round prow keeps
// its windows aligned to the tangent street walls. The narrow pastel panel
// groups continue around the bend and over alternating sets of storeys.
function chungWui(f){
  const width=f.w-.043,half=width/2,pink=0xf5aaa6,blue=0xa4c7eb,gold=0xffc143;
  const rim=0xfff7ea,trim=0xebebe2;
  const radius=6.633,center=-half+radius,front=1.29,depth=2*radius-front;
  const arc=Math.PI*radius,angle=Math.PI/24;
  const base=7.242,n=13,pitch=3.028;
  f.h=base+n*pitch;
  const wall=Object.create(f);
  // Interpolating the actual chords at every vertex keeps each fixture
  // flush with its polygonal backing at oblique angles.
  function project([u,y,d]){
    if(u>=arc-.00001)return [center+u-arc,y,front+d];
    const a=Math.max(0,u/arc*24),lo=Math.floor(a),frac=a-lo;
    const theta=lo*angle-Math.PI,b=theta+angle;
    const dx=Math.sin(theta)*(1-frac)+Math.sin(b)*frac;
    const dz=Math.cos(theta)*(1-frac)+Math.cos(b)*frac;
    return [center+(radius+d)*dx,y,front-radius+(radius+d)*dz];
  }
  wall.quad=(key,a,b,c,d,...rest)=>f.quad(key,project(a),project(b),project(c),project(d),...rest);
  storefrontSupport(f,14.1,blue);
  f.shell(f.lod<2?'plaster':'old',blue,'old',blue,width,4.46,base,.159,-14.1,9);
  f.ledge('plaster',0x929da8,-half,half,base+.022,-14.1,.212,[0,0,3,1.44]);
  if(f.lod<2) {
    for(let j=0;j<9;j++){
      const r=randomStream(f.seed+17171*j);
      const l=-half+j*width/9,u=l+width/9;
      bayWindow(f,r,l+.108,u-.108,4.826,6.973,.164,1,white,trim,f.lod,.124);
      if(!f.lod && r()<.77)airConditioner(f,r,u-.531,4.677,.225,false,true);
      f.box('frame',trim,l,l+.088,4.47,base,.138,.35);
    }
    f.box('tile',0x7e99bc,-half,half,base-.267,base+.106,-14.1,.478,[0,0,4,.075]);
  }
  const backLen=half-center;
  f.panel('old',blue,half,center,base,f.h,-depth,[0,0,backLen/15,(f.h-base)/23.5]);
  f.ribbon('old',gold,half,half,base,f.h,front,-depth,[0,0,.837,(f.h-base)/23.5]);
  f.ledge('plaster',0xc8bca8,center,half,f.h,-depth,front,[0,0,2.2,1.1]);
  for(let j=0;j<24;j++){
    const l=arc*j/24,u=arc*(j+1)/24;
    const tip=[center,f.h,front-radius];
    f.quad('frame',project([l,f.h,0]),project([u,f.h,0]),tip,tip,0xa39b91);
  }
  const frontBays=6;
  for(let j=0;j<6+frontBays;j++){
    const span=j<6?arc/6:backLen/frontBays;
    const l=j<6?j*span:arc+(j-6)*span, u=l+span;
    const parts=j<6?4:1;
    if(f.lod===2){
      const c=j<=1?gold:j<7?pink:blue;
      for(let p=0;p<parts;p++) {
        const a=l+span*p/parts,b=l+span*(p+1)/parts;
        wall.panel('old',c,a,b,base,f.h,0,[a/15,0,b/15,(f.h-base)/23.5]);
      }
      continue;
    }
    for(let k=0;k<n;k++){
      const y=base+k*pitch;
      const r=randomStream(f.seed+831*k+j*83425);
      const main=k<2?blue:k<8?pink:k<12?gold:pink;
      const c=j<2 ? (k<5?blue:gold)
        :j<4 ? (k>=9?gold:main)
        :j<6 ? (k>=6?pink:main)
        :j<9 ? (k<5?blue:gold)
        :k<4 ? pink:k<10?blue:gold;
      const ledge=k===0 || k===2 || k===8 || k===12;
      for(let p=0;p<parts;p++){
        const a=l+span*p/parts,b=l+span*(p+1)/parts;
        wall.paint('plaster',c,a,b,y,y+pitch+.003,0,.92,.76);
        if(f.lod===0 || ledge){
          const reveal=ledge?.255:.117;
          wall.paint('plaster',c,a,b,y-.024,y+.138,reveal,.75,1);
          wall.ledge('frame',c,a,b,y-.024,reveal,-.01,uvUnit,.65,.42);
          wall.ledge('frame',trim,a,b,y+.138,0,reveal);
          if(f.lod===0)wall.panel('frame',0xb39682,a,b,y+.023,y+.054,reveal+.011);
        }
      }
      if(ledge && k<n-1){
        wall.box('frame',c,l-.018,l+.042,y,y+pitch,.009,.13,uvUnit,.94,false);
      }
      for(let i=0;i<2;i++){
        const x=l+(i===0?.262:.738)*span,w=.368*span;
        const a=x-w/2,b=x+w/2,bot=y+.734,top=y+2.513;
        const tint=choose(r,[0xfef5f0,0xe4f4fe,0xe1edee,0xcddeed,white,0xf5efec]);
        wall.panel('frame',rim,a-.089,b+.089,bot-.084,top+.088,.049);
        wall.panel('glass',tint,a,b,bot,top,.087,windows[r()*16|0],.93,1);
        if(f.lod===0 && y<35){
          wall.box('frame',rim,a-.089,b+.089,bot-.113,bot+.008,.013,.175);
          wall.panel('frame',trim,a,b,top-.461,top-.414,.115);
          wall.panel('frame',trim,x-.022,x+.022,bot,top,.117);
          for(const q of [a,b])wall.box('frame',rim,q-.034,q+.034,bot,top,.021,.142,uvUnit,1,false);
          if(r()<(j>=2 && j<=5?.093:.43)){
            airConditioner(wall,r,x+.094,y+.186,.097,true,y<19);
          }
        }
      }
    }
    if(!f.lod && (j===1 || j===6 || j===9 || j===11)){
      drain(wall,randomStream(f.seed+j*2),l+.021,.19,base-.08,f.h-.211,.065);
    }
    for(let i=0;i<parts;i++){
      const a=l+span*i/parts,b=l+span*(i+1)/parts;
      wall.paint('plaster',pink,a,b,f.h-.021,f.h+.724,.134);
      wall.ledge('frame',trim,a,b,f.h+.724,-.072,.213);
      wall.ledge('frame',pink,a,b,f.h-.021,.137,-.011);
    }
  }
}

function offices(f){
  const r=randomStream(f.seed+938);
  const mall=f.style==='mall',bank=f.style==='bank',hotel=f.style==='hotel';
  const landmark=f.style==='landmark';
  const depth=18+r()*13, width=f.w-.024;
  const base=Math.min(f.h-6,mall?13+r()*5:bank?10.4:8.8+r()*5.2);
  const face=choose(r,curtainWallColors);
  const trim=choose(r,trimColors);
  const stone=choose(r,[0xf1ecdf,0xc7c9c4,0xe8dfd5,0xbbb6aa,0x959b9a,0xe8e4da,0xa89a86,0xd8d7ce]);
  const ink=choose(r,[0x273b45,0x475b5f,0x4f6166,0x252f34,0x565752,0x596570]);
  const c=bank||mall?stone:trim;
  const key=bank||mall?'tile':'frame';
  const d=mall?-.22:-1.7-r()*4.9;
  const first=.12;
  const n=Math.max(3,Math.round(width/(hotel?3.1:3.9)));
  const bay=width/n, stories=Math.max(2,Math.round((f.h-base)/(hotel?3.25:3.85))),pitch=(f.h-base)/stories;
  const mode=r(), ribs=mode<.44 || landmark, light=mode>.72 || bank;
  const sleeve=r()<.28, over=mode>.63?.43:.128;
  const front=ribs?.31:.146;
  const sideTrim=light?stone:ink;
  const podiumFloors=mall?3:2;
  storefrontSupport(f,depth,c);
  f.shell(f.lod===2?'office':key,c,'office',face,width,4.46,base,first,-depth,n);
  f.shell(f.lod===2?'office':'frame',f.lod===2?face:ink,'office',face,width,base-.007,f.h,d,-depth,n);
  if(f.lod===2) return;
  returns(f,c,sideTrim,base,stories,depth,d,first,false,true);
  for(let j=0;j<n;j++){
    const shift=j%4===2 && sleeve?.46:0;
    const l=-width*.5+bay*j,u=l+bay;
    const z=d+shift;
    f.ledge('tile',stone,l,u,base,d,first+.27,[l/5,0,u/5,(first-d)/5]);
    for(let i=0;i<podiumFloors;i++){
      const bot=4.46+(base-4.46)*i/podiumFloors;
      const t=bot+(base-4.46)/podiumFloors;
      const side=bank?.32:.13;
      const rng=randomStream(f.seed+4523+i*67913+j*9701);
      bayWindow(f,rng,l+side,u-side,bot+.36,t-.31,first,3,white,trim,f.lod,.13);
      sill(f,key,c,l,u,bot,.29,first,over+.31,f.lod);
      if(f.lod===0) for(const off of [.33,.66]){
        f.box('frame',trim,l+bay*off-.03,l+bay*off+.03,bot+.17,t-.14,first+.06,first+.195,uvUnit,1,false);
      }
    }
    f.box(key,bank?stone:c,l,l+(bank?.37:.18),4.46,base,first-.025,first+over+.21,[l/5,0,(l+.21)/5,(base-4.46)/5]);
    sill(f,key,c,l,u,base-.28,.45,first,over+.45,1);
    if(shift>0){
      f.box('frame',ink,l,u,base,f.h,d,z);
    }
    const open=hotel?.18:.045;
    for(let k=0;k<stories;k++){
      const rng=randomStream(f.seed+j*851357+k*19177);
      const y=base+pitch*k;
      const shade=.79+rng()*.32;
      const spandrel=hotel?.31:light?.247:.127;
      const a=y+pitch*spandrel,b=y+pitch-.06;
      const panel=windows[48+(rng()*16|0)];
      const tier=(k+1)%9===0 && stories>16;
      if(tier && ribs){
        f.panel('kit',0x9aa5a4,l+.02,u-.02,a,b,z+.069,equipment[12],.83);
      }else{
        f.panel('glass',face,l+open,u-open,a,b,z+.069,panel,shade*.88,shade);
      }
      if(light || hotel || tier) {
        f.panel('frame',sideTrim,l,u,y,a,z+.077,uvUnit,.85,1);
      }
      if(f.lod===0 && (y<34 || k%4===0)) {
        const lip=light?.167:.058;
        f.box('frame',light?stone:trim,l,u,a-.056,a+.016,z+.058,z+.08+lip,uvUnit,1,true);
        if(y<24) {
          f.panel('frame',0x333d3e,l,u,y+.11,y+.135,z+.079);
          f.panel('frame',0xaeb8b8,l,u,a+.023,a+.054,z+.088);
        }
      }
    }
    // Vertical mullions, deep limestone fins or dark pressure plates.
    const amount=(ribs && f.lod===0)?3:1;
    for(let i=0;i<amount;i++){
      const x=l+bay*i/amount, rad=i===0?(ribs?.105:.058):.046;
      f.box('frame',sideTrim,x-rad,x+rad,base,f.h+(ribs?.46:0),d,z+front,uvUnit,1,true);
      if(f.lod===0) f.panel('frame',c,x-rad*.48,x+rad*.48,base,f.h,z+front+.017,uvUnit,.83,1.14);
    }
    f.box('frame',c,l,u,f.h-.44,f.h+.44,d-.05,z+.29);
    if(landmark && j%3!==2) {
      f.box('frame',stone,l,l+.23,base,f.h+4.6,d-.29,z+.68);
    }
  }
}

function rooftop(f){
  const r=randomStream(f.seed+13767);
  const w=Math.min(13,f.w*(.23+r()*.2));
  const y=f.h;
  const h=f.style==='landmark'?7:2.25+r()*3.8;
  const x=(r()-.5)*f.w*.35;
  const d=-7-r()*3;
  const color=choose(r,[0xb9b8ab,0xc7c6b6,0x9eaaac,0xb8997c,0x859295]);
  f.box('tile',color,x-w/2,x+w/2,y-.03,y+h,d-5,d,[0,0,w/5,h/5],.89,true,true);
  if(f.lod===2) return;
  f.panel('kit',0x8a9193,x-w*.38,x+w*.38,y+.63,y+h-.28,d+.04,equipment[13]);
  f.box('frame',0x676a65,x-w*.55,x+w*.55,y+h-.06,y+h+.16,d-5.1,d+.14);
  const mast=3.5+r()*8;
  f.box('frame',0xa3a59c,x-.064,x+.064,y+h,y+h+mast,d-3.03,d-2.9,uvUnit,1,true,true);
  if(f.lod===1) return;
  for(let i=0;i<3;i++){
    const a=y+h+mast-.15-i*.52;
    f.box('frame',0x6d7372,x-.58,x+.58,a,a+.058,d-3.01,d-2.97,uvUnit,1,true,true);
  }
  for(let k=0;k<3;k++){
    const p=(k-1)*1.95;
    f.box('kit',0x8a8e86,p-.79,p+.79,y,y+1.35,-5.8,-4.2,equipment[12+k],.8,true,true);
  }
}

// Ends of the side-street vistas have their own loading entrances,
// ventilated mezzanines and setbacks. Use only the existing street atlas.
function rearFront(f,front,office,c,far=false) {
  if(f.lod===2)return;
  const rng=randomStream(f.seed+88211);
  const n=Math.max(4,Math.round(f.w/(far?7.5:4.771)));
  const bay=f.w/n,d=front+(far?1.35:3.072);
  const tone=office?0x8e948f:choose(rng,[0xb0a590,0xbfb8a6,0x8c7160,0x706453]);
  const cap=office?8.264:7.125;
  const key=office?'frame':'tile';
  for(let j=0;j<n;j++){
    const l=(j-n/2)*bay,r=l+bay;
    const service=rng()<.32;
    const tint=choose(rng,[0x96a6a8,0x8d877c,0x6d8283,0x7a7c6d]);
    f.panel('glass',tint,l,r,0,3.451,d-.316,windows[48+(rng()*16|0)],.46,.91);
    if(f.lod===1)continue;
    f.box(key,tone,l,r,3.29,cap,front-.039,d,[l/5,0,r/5,.951],.87,false);
    f.panel(service?'kit':'glass',service?0x938d81:0xbcbdb1,l+.114,r-.114,4.212,cap-.521,d+.087,
      service?equipment[12]:windows[48+(rng()*16|0)],.83);
    f.box('frame',tone,l,l+.242,-.06,cap,front,d+.133,uvUnit,.79,false);
    f.box('frame',0xb8b0a4,l,r,3.221,3.538,d-.49,d+.782,uvUnit,.88);
    f.box('frame',choose(rng,[0x997151,0x7a4547,0x476058,0x638493,0xbdb0a0]),l,r,3.461,4.134,d-.22,d+.691);
    if(!far && j%2===0){
      const x=l+bay*.58;
      f.box('frame',0x454d4b,x-.086,x+.086,.097,3.439,d-.317,d-.219);
      f.box('frame',c,x-.058,x+.058,cap,f.h,front-.042,front+.283,uvUnit,.88,false);
    }
    if(j===n-1)f.box('frame',tone,r-.241,r,-.064,cap,front,d+.137,uvUnit,.79,false);
  }
}

function centralBackground(ctx,square){
  // Through the trees in Statue Square, a continuous podium hides the seam
  // between the open square and the courts. The taller blocks sit behind it.
  const f=new Elevation({side:1,z:0,width:80,height:16,seed:1781+ctx.i},ctx.lod);
  const stone=0xceccc2;
  const front=square?-85.5:-79.38;
  f.shell('office',0xc2d3d9,'office',0xc2d3d9,80,-.32,16.64,front,front-10,16);
  for(let j=0;j<16;j++) {
    const l=5*j-40,u=l+5;
    f.box('frame',stone,l,u,15.77,16.86,front-.08,front+.63);
    if(f.lod===2)continue;
    f.box('frame',stone,l,l+.584,-.24,16.7,front,front+.525,uvUnit,.87,false);
    f.box('frame',0x9b9f9a,l,u,5.33,6.08,front,front+1.447);
    f.panel('glass',0x90a7ac,l+.131,u-.184,-.09,5.44,front+.063,windows[48+j]);
  }
  if(square)return;
  for(const [z,w,h,c,d] of [[-23,29.54,102,0x98c1ca,-89.52],[12.48,32.168,77,0xcad0dd,-84.16]]){
    const tower=new Elevation({side:1,z,width:w,height:h,seed:2157},ctx.lod);
    tower.shell('office',c,'office',c,w,16,h,d,d-21,8);
    tower.box('frame',0x9ca8ae,-w*.4,w*.39,h-.12,h+3.61,d-18.22,d-2.72);
    if(ctx.lod<2)for(let j=0;j<=8;j++){
      const x=w*(j/8-.5);
      tower.box('frame',stone,x-.124,x+.125,16,h+.17,d,d+.515,uvUnit,.89);
    }
  }
}

function skyline(ctx){
  for(const side of [-1,1]){
    const special=ctx.special?.find(b=>b.side===side);
    if(special?.feature==='boc' || special?.feature==='hsbc'){
      const backdrop=new Elevation({side,z:0,width:80,height:61,seed:13277+ctx.i},ctx.lod);
      const tint=special.feature==='boc'?0x9ebfc4:0xd0d5d4;
      backdrop.shell('office',tint,'office',tint,80,-.21,61,-85.248,-101,8);
      continue;
    }
    if(special?.feature==='court' || special?.feature==='square'){
      centralBackground(ctx,special.feature==='square');
      continue;
    }
    if(special && special.feature!=='playground') continue;
    const isOffice=ctx.district==='Central' || ctx.district==='Admiralty';
    const r=randomStream(ctx.i*51667+side*467);
    const count=2+(r()<.36);
    for(let j=0;j<count;j++){
      const width=(.68+.29*r())*80/count;
      const z=(j+.5)*80/count-40+(r()-.5)*4;
      const front=-33-r()*19, h=(isOffice?92:57)+r()*(isOffice?109:76);
      const office=isOffice || r()<.28;
      const f=new Elevation({side,z,width,height:h,seed:Math.floor(r()*1e9)},ctx.lod);
      const c=choose(r,office?curtainWallColors:tileColors);
      const key=office?'office':'home';
      f.shell(key,c,key,c,width,-.07,h,front,front-14-r()*13,3);
      rearFront(f,front,office,c);
      const x=width*.28;
      f.box('frame',0x929e98,-x,x,h-.04,h+3+r()*4,front-11,front-3,uvUnit,.84,true,true);
      if(!office){
        for(const p of [-width*.27,width*.21]){
          f.box(key,c,p-2.7,p+2.7,7.119,h,front-.09,front+2.73,[0,0,.36,h/24],.96,true);
        }
      }
    }
    // Offset rear street line keeps the intersecting streets open while
    // ensuring their axes terminate in urban fabric instead of empty sky.
    const f=new Elevation({side,z:0,width:80,height:37+r()*39,seed:ctx.i*2931+side},ctx.lod);
    const c=choose(r,isOffice?curtainWallColors:renderColors);
    const m=isOffice?'office':'old';
    f.shell(m,c,m,c,80,-.21,f.h,-71,-83,8);
    rearFront(f,-71,isOffice,c,true);
  }
}

const repairSites=new Map([[1,1],[8,-1],[13,-1],[34,1],[42,-1]]);

export function architecture(ctx) {
  const group=new THREE.Group();
  group.name='Upper elevations';
  warpStep=ctx.lod!==2 && Math.abs(route.yaw(ctx.s+43)-route.yaw(ctx.s-43))>.0005
    ? (ctx.lod===0?3:6) : 0;
  const materials=archMaterials();
  for(const block of ctx.blocks) {
    const f=new Elevation(block,ctx.lod);
    if(ctx.i===0 && block.side===1 && block.z>15)f.renderColor=0xe5a7a5;
    f.scaffold=repairSites.get(ctx.i)===block.side && block.style==='tenement' &&
      Math.abs(block.z)<12 && !billboardSite(ctx,block);
    f.freeSides=[-1,1].filter(sign=>!ctx.blocks.some(b=>b.side===block.side && (b.z-block.z)*sign*block.side>.05));
    if(ctx.i===38 && block.side===-1 && f.freeSides.includes(-1)) chungWui(f);
    else if(block.style==='tenement' || block.style==='residential') flats(f,block.style==='tenement');
    else offices(f);
    rooftop(f);
  }
  skyline(ctx);
  for(const [key,b] of Object.entries(batches)) b.finish(materials[key],group,ctx.lod);
  return group;
}
