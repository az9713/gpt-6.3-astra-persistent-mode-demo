// World-space indirect diffuse light for the full 5.176 km. A small inverse
// route table maps world XZ to a curved volume with finer lateral sampling
// under awnings. Four height slices and nine columns per 4 m longitudinal step.
// Each probe stores the cosine convolution of a real HDR capture in 9 RGB SH
// coefficients. Texture layout [coefficient * 9 + column, height, distance].
import * as T from 'three'
import {route,clamp} from './route.js'
import {asset} from './resources.js'
const nx=9,ny=4,nz=1320,ng=7
const half=T.DataUtils.toHalfFloat
function inverse(){
 const pitch=4
 let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity
 for(let s=-50;s<=5260;s+=5){
  x0=Math.min(x0,route.X(s));z0=Math.min(z0,route.Z(s))
  x1=Math.max(x1,route.X(s));z1=Math.max(z1,route.Z(s))
 }
 x0=Math.floor(x0)-80;z0=Math.floor(z0)-80
 let w=Math.ceil((x1+80-x0)/pitch),h=Math.ceil((z1+80-z0)/pitch)
 const data=new Uint16Array(w*h*4),near=new Float32Array(w*h).fill(80*80)
 for(let s=-55;s<=5257;s+=2){
   let x=route.X(s),z=route.Z(s),a=route.yaw(s),c=Math.cos(a),t=Math.sin(a)
   const u=Math.floor((x-x0)/pitch),v=Math.floor((z-z0)/pitch)
   for(let j=v-18;j<=v+18;j++)for(let i=u-18;i<=u+18;i++){
    const dx=x0+i*pitch-x,dz=z0+j*pitch-z,q=i+j*w
    const r2=dx*dx+dz*dz
    if(r2>=near[q])continue
    near[q]=r2
    let f=clamp((s-dx*t-dz*c+38)/4,0,nz-1)
    // Splitting high and low terms keeps sub-metre precision in half floats.
    data[4*q]=half(Math.floor(f/16))
    data[4*q+1]=half(f%16)
    data[4*q+2]=half(dx*c-dz*t)
    data[4*q+3]=half(1)
   }
 }
 const index=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType)
 index.magFilter=index.minFilter=T.LinearFilter;index.needsUpdate=true
 return {index,mapping:new T.Vector4(x0,z0,1/(w*pitch),1/(h*pitch))}
}
function pack(raw,depth){
 const stride=nz/depth
 // Some integrated GPUs have a smaller MAX_3D_TEXTURE_SIZE. Subsample
 // longitudinally without changing the global extent or the lighting units.
 const data=new Uint16Array(depth*ny*nx*ng*4)
 for(let z=0;z<depth;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
  let start=((z*stride*ny+y)*nx+x)*28
  for(let k=0;k<ng;k++){
   let offset=((z*ny+y)*ng*nx+k*nx+x)*4
   for(let j=0;j<4;j++)data[offset+j]=raw[start+k*4+j]
  }
 }
 const volume=new T.Data3DTexture(data,nx*ng,ny,depth)
 volume.format=T.RGBAFormat;volume.type=T.HalfFloatType
 volume.minFilter=volume.magFilter=T.LinearFilter;volume.needsUpdate=true
 return volume
}
const sh=`
uniform highp sampler3D hkField;
uniform highp sampler2D hkIndex;
uniform vec4 hkBox;
uniform vec2 hkProbeScale;
vec3 hkBounce(vec3 world,vec3 normal,out float weight){
 vec2 coord=(world.xz-hkBox.xy+2.)*hkBox.zw;
 vec4 map=texture2D(hkIndex,coord);
 float d=(map.r*16.+map.g)/hkProbeScale.y;
 float x=map.b;
 float y=world.y;
 float col=clamp(abs(x)/4.,0.,1.)+clamp((abs(x)-4.)/3.7,0.,1.)+
           clamp((abs(x)-7.7)/2.47,0.,1.)+clamp((abs(x)-10.17)/1.76,0.,1.);
 float layer=clamp((y-1.54)/3.77,0.,1.)+clamp((y-5.31)/7.89,0.,1.)+clamp((y-13.2)/22.8,0.,1.);
 weight=hkProbeScale.x*(1.-smoothstep(13.,21.,abs(x)))*(1.-smoothstep(30.,56.,y))*map.a;
 vec3 uv=vec3((4.5+col*sign(x))/63.,(layer+.5)/4.,(d+.5)*hkProbeScale.y/1320.);
 vec3 axis=vec3(1./7.,0.,0.);
 vec4 a=vec4(1.,normal);
 vec4 b=vec4(normal.x*normal.y,normal.y*normal.z,3.*normal.z*normal.z-1.,normal.x*normal.z);
 float c=normal.x*normal.x-normal.y*normal.y;
 // All seven trilinear fetches are in one half-float 3D texture.
 vec3 L=vec3(dot(texture(hkField,uv),a),
             dot(texture(hkField,uv+axis),a),
             dot(texture(hkField,uv+2.*axis),a));
 L+=vec3(dot(texture(hkField,uv+3.*axis),b),
         dot(texture(hkField,uv+4.*axis),b),
         dot(texture(hkField,uv+5.*axis),b));
 L+=texture(hkField,uv+6.*axis).rgb*c;
 return clamp(L,vec3(.012),vec3(1.65))*PI;
}
`
// The pinned Three WebGL physical shader handles standard and physical
// materials. Leave the specular BRDF and all material customizations intact.
export async function installBounce(renderer,file='irradiance.bin',strength=.83){
 const res=await fetch(asset(import.meta.env.BASE_URL+file))
 if(!res.ok)throw Error('Irradiance data unavailable')
 const raw=new Uint16Array(await res.arrayBuffer())
 if(raw.length!==nx*ny*nz*28)throw Error('Unexpected light volume dimensions')
 const gl=renderer.getContext(),limit=gl.getParameter(gl.MAX_3D_TEXTURE_SIZE)
 const depth=[1320,660,330,220,165].find(n=>n<=limit)
 const {index,mapping}=inverse(),volume=pack(raw,depth)
 const physical=T.ShaderLib.physical
 Object.assign(physical.uniforms,{
  hkIndex:{value:index},hkBox:{value:mapping},hkField:{value:volume},
  hkProbeScale:{value:new T.Vector2(strength,nz/depth)}
 })
 const line='iblIrradiance += getIBLIrradiance( geometryNormal );'
 const maps=T.ShaderChunk.lights_fragment_maps
 if(!maps.includes(line))throw Error('Unexpected physical shader')
 const blend=maps.replace(line,`
    vec3 hkPos=((vec4(geometryPosition,1.)-viewMatrix[3])*viewMatrix).xyz;
    vec3 hkN=transformNormalByInverseViewMatrix(geometryNormal,viewMatrix);
    float hkAmount;
    vec3 hkE=hkBounce(hkPos+hkN*.19,hkN,hkAmount);
    // Preserve ambient energy outside the volume and keep glossy reflection
    // from the local cubemap. Do not add a second full sky to the measured sky.
    irradiance*=1.-hkAmount;
    iblIrradiance+=mix(getIBLIrradiance(geometryNormal),hkE,hkAmount);
 `)
 physical.fragmentShader=physical.fragmentShader.replace('void main() {',sh+'\nvoid main() {').replace('#include <lights_fragment_maps>',blend)
 return {count:nx*ny*depth,depth,strength}
}

