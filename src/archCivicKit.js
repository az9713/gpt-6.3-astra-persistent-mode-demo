// Shared fittings for the special civic and commercial buildings. Entrance
// signs, ashlar and glazing are generated offline by tools/arch-atlas.mjs.
import * as T from 'three';
import { Kit, material, paint, steel, glaze } from './mesh.js';
import { random } from './route.js';
import { cityReflection } from './archReflections.js';

export const pi=Math.PI;
export const white=0xffffff;
export const sides=[-1,1];
const images=new T.TextureLoader();
const maps={};
function texture(name){
  if(!maps[name]){
    const t=images.load((import.meta.env?.BASE_URL??'./')+'arch/'+name+'.webp');
    t.wrapS=t.wrapT=T.RepeatWrapping;
    t.colorSpace=T.SRGBColorSpace;t.anisotropy=6;
    maps[name]=t;
  }
  return maps[name];
}
const ashlar=texture('ashlar'),floor=texture('pavement'),lobby=texture('lobby');
export const stone=material({map:ashlar,bumpMap:ashlar,bumpScale:.004,roughness:.71});
export const roof=material({map:texture('roof'),bumpMap:texture('roof'),bumpScale:.009,roughness:.66});
export const pavement=material({map:floor,bumpMap:floor,bumpScale:.009,roughness:.83});
export const polished=material({map:ashlar,roughness:.39,metalness:.09});
export const curtain=material({map:texture('curtain'),roughness:.19,metalness:.46});
export const grid=material({map:texture('grid'),roughness:.12,metalness:.51,side:T.DoubleSide});
export const inside=material({
  map:lobby,emissive:0xffe5bc,emissiveMap:lobby,emissiveIntensity:.55,roughness:.24,metalness:.26
});
export const lamp=new T.MeshBasicMaterial({vertexColors:true,color:new T.Color(2.72,2.55,2.18)});
export const leaf=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,
  map:texture('hedge'),alphaTest:.42});
export const bronze=material({roughness:.37,metalness:.63});
export const railing=material({transparent:true,opacity:.25,depthWrite:false,
  roughness:.14,metalness:.19,side:T.DoubleSide});
export const lettering=material({map:texture('lettering'),alphaTest:.37,roughness:.43,metalness:.31});
export const water=material({roughness:.174,metalness:.29});
export const spray=new T.MeshBasicMaterial({vertexColors:true,color:new T.Color(1.25,1.39,1.52)});
// Reading the simulation clock also freezes ripples in paused review frames.
const waterTime={value:0};
water.onBeforeRender=spray.onBeforeRender=()=>{waterTime.value=globalThis.walk?.state?.time??0};
function waveProgram(shader){
  shader.uniforms.uWaterTime=waterTime;
  shader.vertexShader='varying vec3 vWater;\n'+shader.vertexShader.replace(
    '#include <project_vertex>','#include <project_vertex>\n vWater=(modelMatrix*vec4(transformed,1.)).xyz;');
  shader.fragmentShader='varying vec3 vWater; uniform float uWaterTime;\n'+shader.fragmentShader;
}
water.onBeforeCompile=shader=>{
  waveProgram(shader);
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec3 p=vWater;
    float t=uWaterTime;
    float a=sin(19.*p.x+3.82*p.z+2.65*t+1.19*cos(p.z*12.31+t));
    float b=cos(22.18*p.z-6.22*p.x-2.1*t+1.83*sin(12.26*p.x-1.21*t));
    float c=sin(55.61*p.y+17.19*p.x+4.87*p.z+9.02*t+a+b);
    normal=normalize(normal+mat3(viewMatrix)*vec3(.115*a,.072*c,.097*b));
    diffuseColor.rgb*=.867+.136*a*b+.074*c;
  `);
};
spray.onBeforeCompile=shader=>{
  waveProgram(shader);
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float jet=sin(dot(vWater,vec3(49.14,72.54,32.73))+uWaterTime*16.2);
    outgoingLight*=.79+.36*jet;
    #include <opaque_fragment>
  `);
};
cityReflection(curtain,1.64,32);
cityReflection(grid,1.74,42);
cityReflection(inside,1.13,30);
for(const m of [lettering,lamp,spray,railing]) m.userData.noShadow=true;

const cache=new Map();
function cached(key,create){
  if(!cache.has(key))cache.set(key,create());
  return cache.get(key);
}
// The scene bends around the path. Pre-slicing long spans once in the grid
// saves a great deal of recursive clipping, particularly on the silver bands.
function boxGeometry(w,h,d,scale,steps){
  return cached(['wall',w,h,d,scale,steps].join('_'),()=>{
    const g=new T.BoxGeometry(w,h,d,steps),uv=g.attributes.uv,n=g.attributes.normal;
    for(let i=0;i<uv.count;i++){
      const a=Math.abs(n.getX(i))>.5?d:w,b=Math.abs(n.getY(i))>.5?d:h;
      uv.setXY(i,uv.getX(i)*a/scale,uv.getY(i)*b/scale);
    }
    return g;
  });
}
function panelGeometry(u,v,u2,v2) {
  return cached(['panel',u,v,u2,v2].join('_'),()=>{
    const g=new T.PlaneGeometry(1,1),q=g.attributes.uv;
    for(let k=0;k<4;k++) q.setXY(k,u+(u2-u)*q.getX(k),v+(v2-v)*q.getY(k));
    return g;
  });
}
function extrude(shape,depth,detail) {
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:detail});
  geo.translate(0,0,-depth/2);
  const uv=geo.attributes.uv;
  for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)/4.8,uv.getY(k)/4.8);
  return geo;
}

export class CivicKit extends Kit {
  constructor(ctx,side){
    super();
    this.position.x=side*13.3;
    this.rotation.y=-side*pi/2;
    this.lod=ctx.lod;
    this.near=ctx.lod===0;
    this.medium=ctx.lod<2;
    this.rng=random(ctx.i*745873+side*167);
  }
  steps(w) {
    return this.medium ? Math.max(1,Math.ceil(w/(this.near?2.99:5.99))) : 1;
  }
  box(x,y,z,w,h,d,c,mat=paint) {
    const steps=this.steps(w);
    if(steps===1) return super.box(x,y,z,w,h,d,c,mat);
    const geo=cached('strip'+steps,()=>new T.BoxGeometry(1,1,1,steps));
    return this.addGeo(geo,mat,c,x,y,z,w,h,d);
  }
  masonry(x,y,z,w,h,d,c,mat=stone,scale=4.8){
    return this.addGeo(boxGeometry(w,h,d,scale,this.steps(w)),mat,c,x,y,z);
  }
  glass(x,y,z,w,h,d,c,mat=curtain,scale=24){
    return this.masonry(x,y,z,w,h,d,c,mat,scale);
  }
  face(x,y,z,w,h,c,mat,uw,vh,angle=0){
    const m=this.addGeo(panelGeometry(0,0,uw,vh),mat,c,x,y,z,w,h,1);
    m.rotation.y=angle;
    return m;
  }
  nameplate(index,x,y,z,w,h,shade=white){
    const u=(index%2)*.5,v=1-(Math.floor(index/2)+1)*.125;
    this.addGeo(panelGeometry(u+.001,v+.001,u+.499,v+.124),lettering,shade,x,y,z,w,h,1);
  }
  entrance(x,y,z,w,h,n,trim=0xadb6b2) {
    this.face(x,y+h/2,z,w,h,white,inside,w/17,1);
    if(!this.medium)return;
    for(let i=0;i<=n;i++){
      const px=x-w*.5+w*i/n;
      this.box(px,y+h/2,z+.046,.094,h,.128,trim,steel);
      if(this.near && i%2===1){
        for(const s of sides){
          this.box(px+s*.155,y+1.06,z+.147,.033,.77,.035,0xede2c4,steel);
          for(const dy of [-.34,.34]) this.box(px+s*.155,y+1.06+dy,z+.084,.03,.032,.16,trim,steel);
        }
      }
    }
    this.box(x,y+2.55,z+.049,w,.102,.17,trim,steel);
    this.box(x,y+.083,z+.05,w,.165,.14,trim,steel);
  }
  // Stepped inward mouldings and the backing soffit are actual solids.
  arch(x,y,z,ri,ro,depth,c,mat=stone,segments=13) {
    const key=['ring',ri,ro,depth,segments].join('_');
    const g=cached(key,()=>{
      const arc=new T.Shape();
      arc.moveTo(ro,0);arc.absarc(0,0,ro,0,pi,false);
      arc.lineTo(-ri,0);arc.absarc(0,0,ri,pi,0,true);arc.closePath();
      return extrude(arc,depth,segments);
    });
    return this.addGeo(g,mat,c,x,y,z);
  }
  vault(x,y,z,w,h,ri,depth,c,detail=12){
    const key=['vault',w,h,ri,depth,detail].join('_');
    const g=cached(key,()=>{
      const edge=new T.Shape();
      edge.moveTo(-w/2,0);edge.lineTo(-ri,0);edge.absarc(0,0,ri,pi,0,true);
      edge.lineTo(w/2,0);edge.lineTo(w/2,h);edge.lineTo(-w/2,h);edge.closePath();
      return extrude(edge,depth,detail);
    });
    return this.addGeo(g,stone,c,x,y,z);
  }
  gable(x,y,z,w,h,d,c,mat=stone) {
    const g=cached(['gable',w,h,d].join('_'),()=>{
      const shape=new T.Shape();
      shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(0,h);shape.closePath();
      return extrude(shape,d,1);
    });
    return this.addGeo(g,mat,c,x,y,z);
  }
  hoop(x,y,z,r,t,c,mat=steel,horizontal=false,seg=24){
    const g=cached(['hoop',r,t,seg].join('_'),()=>new T.TorusGeometry(r,t,4,seg));
    const q=this.addGeo(g,mat,c,x,y,z);
    if(horizontal)q.rotation.x=pi*.5;
    return q;
  }
  passage(x,y,z,w,h,d,c,mat=stone) {
    this.masonry(x,y+h/2,z-d/2,w,h,d,c,mat);
    if(this.near) this.box(x,y+h-.007,z+.011,w,.017,.028,0xb9ae9c,steel);
  }
  stairs(x,y,z,width,count,rise=.16,tread=.335,c=0xc5beb3,rail=false) {
    if(!this.medium){
      this.masonry(x,y+count*rise/2,z-count*tread/2,width,count*rise,count*tread,c);
      return;
    }
    for(let i=0;i<count;i++){
      this.passage(x,y,z-i*tread,width,(i+1)*rise,tread+.008,c);
    }
    if(rail) for(const s of sides) {
      const xx=x+s*(width*.5-.25);
      this.line(xx,y+.93,z-.12,xx,y+.93+rise*count,z-.12-count*tread,.043,0xb1afaa,steel);
      for(let j=0;j<count;j+=4){
        this.post(xx,y+.462+j*rise,z-.12-j*tread,.031,.93,0xaaaba2,steel);
      }
    }
  }
  forecourt(color,depth=68) {
    this.masonry(0,-.116,-depth/2-.03,79.99,.245,depth+.06,color,pavement);
    if(!this.medium) return;
    for(const offset of [-.21,-1.55,-1.67]){
      this.box(0,.006,offset,79.96,.02,.073,0x777771,steel);
    }
    if(this.near){
      for(let j=-9;j<=9;j++){
        this.box(j*4,.011,-.28,.98,.019,.176,0x575c58,steel);
        for(let k=0;k<16;k++)this.box(j*4-.46+k*.061,.022,-.28,.017,.01,.157,0xa0988e,steel);
      }
    }
  }
  bollards(lo,hi,z,spacing=1.6,h=.73) {
    if(!this.medium)return;
    const n=Math.max(1,Math.round(Math.abs(hi-lo)/spacing));
    for(let i=0;i<=n;i++){
      const x=lo+(hi-lo)*i/n;
      this.post(x,h*.5,z,.116,h,0xb9bcb7,steel,12);
      if(this.near){
        this.post(x,h-.08,z,.119,.038,0x515451,steel,12);
        this.post(x,.035,z,.135,.079,0x717576,steel,12);
        this.ball(x,h,z,.114,.048,.114,0xd6d6cb,steel,10);
      }
    }
  }
  planter(x,y,z,w,d,stoneColor=0xcbc5b9,flowers=false) {
    const h=.49;
    this.masonry(x,y+h*.5,z,w,h,d,stoneColor);
    if(!this.medium)return;
    this.box(x,y+h+.004,z,w-.16,.032,d-.16,0x323d21,paint);
    this.box(x,y+h-.03,z,w+.058,.081,d+.058,stoneColor);
    const rng=this.rng;
    const positions=[],colors=[],normals=[],uv=[],index=[];
    const leaves=Math.max(24,Math.round((w-.12)*(d-.13)*(this.near?21:8)));
    for(let k=0;k<leaves;k++){
      const a=(rng()-.5)*(w-.19),b=(rng()-.5)*(d-.19);
      const hy=h-.052;
      const len=.185+rng()*.157;
      const az=Math.PI*2*rng();
      const col=new T.Color().setHSL(.114+rng()*.18,.085+rng()*.25,.78+rng()*.21,T.SRGBColorSpace);
      const bud=flowers && k%5===0;
      const sx=Math.sin(az)*len,sz=Math.cos(az)*len;
      const dh=(bud?.39:.29)+rng()*.193;
      const tilt=rng()*.77;
      positions.push(a-sx,hy,b-sz,a+sx,hy,b+sz,
        a+sx-sz*tilt,hy+dh,b+sz+sx*tilt,a-sx-sz*tilt,hy+dh,b-sz+sx*tilt);
      const i=k*4,u=bud?.5:0;
      uv.push(u,0,u+.5,0,u+.5,1,u,1);
      index.push(i,i+1,i+2,i,i+2,i+3);
      for(const l of [.32,.28,1,.92]){
        colors.push(col.r*l,col.g*l,col.b*l);
        normals.push(-sz,.91,sx);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(index);
    this.addGeo(g,leaf,white,x,y,z);
  }
}

// Metallic edge-lit strips. Kept as area geometry for distance stability.
export function lights(k,x,y,z,n,span) {
  if(!k.medium)return;
  for(let j=0;j<n;j++){
    const px=x+span*((j+.5)/n-.5);
    k.box(px,y,z,.46,.12,.315,0x625d53,steel);
    k.box(px,y-.074,z+.055,.359,.078,.224,0xffe5b9,lamp);
  }
}

export {T,Kit,paint,steel,glaze};
