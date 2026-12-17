import * as T from 'three'
import {material,Kit} from './mesh.js'
import {random} from './route.js'
import {groundY} from './ground.js'
const leaves=material({side:T.DoubleSide,roughness:.93})
leaves.userData.noShadow=true
let joint,streak
function stamp(smudged){
 const n=128,data=new Uint8Array(n*n*4),r=random(smudged?631:133)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=(i+.5)/64-1,y=(j+.5)/64-1,q=(i+j*n)*4
  const d=x*x+y*y,fuzz=1+.12*Math.sin(x*9+y*11)+.18*Math.sin(y*25-x*4)+.19*Math.cos(39*x+12*y)+.08*Math.sin(58*y)
  let a=smudged?.194*Math.exp(-d*5*fuzz)*(.5+r()):(.63*Math.exp(-d*10)+.37*Math.exp(-d*3))*(.84+.16*r())
  data[q]=16;data[q+1]=10;data[q+2]=7;data[q+3]=255*a
 }
 const map=new T.DataTexture(data,n,n)
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true
 const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 mat.userData.noShadow=true
 return mat
}
// A footprint beneath each fixed base darkens the last couple of centimetres
// between its opaque geometry and the paving. Larger stains are irregular.
export function foot(k,x,z,w,d=w,y=.009){
 k.plane(x,y,z,w,d,null,joint??=stamp(false),0,-Math.PI*.5)
}
function spot(k,x,z,w,d,y,angle){
 k.plane(x,y,z,w,d,null,streak??=stamp(true),angle,-Math.PI*.5)
}
const dryLeaf=(()=>{
 const p=[-.06,.002,0, -.021,.011,-.02, .023,.008,-.014, .068,.003,0, .025,.013,.017, -.026,.012,.024, 0,0,0]
 const f=[0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6]
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(f);g.computeVertexNormals()
 return g
})()
export function wear({i,lod,s}){
 if(lod!==0)return
 const k=new Kit(),r=random(12334*i+773)
 for(let side of [-1,1]){
  for(let j=0;j<18;j++){
    let wall=r()<.46,x=side*(wall?12.49+r()*.47:8.95+.57*r()),z=r()*54-27
    if([z-1.52,z,z+1.52].some(d=>groundY(s-d,wall?side*12:side*8.64)<-.002))continue
    spot(k,x,z,.67+.92*r(),.76+r()*2,.006,r()*2)
    if(r()<.51)spot(k,x-.094*side,z+.21,.33,.43,.007,r())
  }
  for(let j=0;j<15;j++){
   let z=r()*63-31.5
   spot(k,side*(6.8+r()*.96),z,.46+r()*1.23,.92+3*r(),-.143,r()*.28)
   spot(k,side*8.32,z,.38,r()*2+.74,-.14,0)
  }
  // Small windrows against rails and drains, with an occasional leaf carried
  // across the roomier strip. The sheltered arcade itself stays mostly clear.
  let count=side>0&&s>1170&&s<1600?51:i>=48?27:15
  for(let j=0;j<count;j++){
   const z=r()*51-25.5
   const gutter=r()<.5
   const x=side*(gutter?8.11+.31*r():8.68+1.96*r()**3)
   if(!gutter&&groundY(s-z,x)<-.001)continue
   let n=1+Math.floor(r()**3*5)
   for(let b=0;b<n;b++){
    const size=.45+.69*r(),tint=[0x73593b,0x99794d,0xb28a53,0x75632e,0x645130,0x555632][Math.floor(r()*6)]
    let X=x+r()*.13-.065,Z=z+b*.21+r()*.18
    k.addGeo(dryLeaf,leaves,tint,X,groundY(s-Z,X)+.006,Z,size,size,size).rotation.y=6.28*r()
   }
  }
 }
 return k
}

