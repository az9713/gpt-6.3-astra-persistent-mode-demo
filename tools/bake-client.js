// Static radiance bake in WebGL 2. This page is only loaded by tools/bake.mjs.
import {ready} from '../src/resources.js'
import * as T from 'three'
import {world} from '../src/world.js'
import {route} from '../src/route.js'
import {illuminate} from '../src/lighting.js'
import {installBounce} from '../src/irradiance.js'
const renderer=new T.WebGLRenderer({powerPreference:'high-performance'})
renderer.setSize(240,160)
document.body.appendChild(renderer.domElement)
const scene=new T.Scene()
if(new URLSearchParams(location.search).get('pass')==='2'){
 // The reflected result of the first capture now illuminates the static
 // streets. A second projection records the additional diffuse bounce.
 await installBounce(renderer,'review/irradiance1.bin',1)
}
const lighting=await illuminate(renderer,scene,'low',true)
const city=world(scene,'low')
const size=24
const cube=new T.WebGLCubeRenderTarget(size,{type:T.HalfFloatType,generateMipmaps:false})
const eye=new T.CubeCamera(.19,236,cube)
const out=new T.WebGLRenderTarget(63,80,{type:T.HalfFloatType,depthBuffer:false})
const camera=new T.Camera(),integration=new T.Scene()
const samples=864,dirs=new Float32Array(samples*4)
for(let i=0;i<samples;i++){
 const y=2*(i+.5)/samples-1,f=Math.sqrt(1-y*y),q=i*2.39996322
 dirs.set([f*Math.cos(q),y,f*Math.sin(q),0],i*4)
}
let lookup=new T.DataTexture(dirs,samples,1,T.RGBAFormat,T.FloatType);lookup.needsUpdate=true
const project=new T.ShaderMaterial({
 depthTest:false,depthWrite:false,
 uniforms:{field:{value:cube.texture},dirs:{value:lookup}},
 vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`
 uniform samplerCube field;
 uniform sampler2D dirs;
 // Seven RGBA texels hold the 27 RGB coefficients of the clamped-cosine
 // convolution, divided by PI. Real SH, l=0,1,2. The last alpha is spare.
 void main(){
  int k=int(gl_FragCoord.x)%7;
  vec4 s=vec4(0.);
  for(int i=0;i<${samples};i++){
   vec3 w=texelFetch(dirs,ivec2(i,0),0).xyz;
   vec3 L=clamp(textureLod(field,w,0.).rgb,vec3(0.),vec3(11.));
   if(k<3)s+=vec4(1.,w*2.)*L[k];
   else if(k<6)s+=L[k-3]*vec4(3.75*w.x*w.y,3.75*w.y*w.z,.3125*(3.*w.z*w.z-1.),3.75*w.x*w.z);
   else s+=vec4(L*(.9375*(w.x*w.x-w.y*w.y)),1.);
  }
  gl_FragColor=s/float(${samples});
 }`
})
let quad=new T.Mesh(new T.PlaneGeometry(2,2),project);quad.frustumCulled=false;integration.add(quad)
renderer.shadowMap.autoUpdate=false
const pixels=new Uint16Array(out.width*out.height*4)
window.bake=async function(i){
 const start=performance.now()
 city.refresh(i*80,true);await ready()
 lighting.follow(80*i)
 scene.updateMatrixWorld(true)
 scene.matrixWorldAutoUpdate=false
 renderer.shadowMap.needsUpdate=true
 let time=performance.now()
 for(let z=0;z<20;z++){
  let s=i*80-38+z*4
  for(let y=0;y<4;y++)for(let x=0;x<9;x++){
   route.point(eye.position,s,[-11.93,-10.17,-7.7,-4.,0,4.,7.7,10.17,11.93][x],[1.54,5.31,13.2,36][y])
   eye.update(renderer,scene)
   out.viewport.set(x*7,z*4+y,7,1)
   renderer.setRenderTarget(out)
   renderer.autoClear=false
   renderer.render(integration,camera)
   renderer.autoClear=true;renderer.setRenderTarget(null)
  }
 }
 renderer.readRenderTargetPixels(out,0,0,63,80,pixels)
 const values=Array.from(pixels,T.DataUtils.fromHalfFloat)
 if(!values.every(Number.isFinite)||values.some((v,k)=>k%28===27&&v!==1))throw Error('Invalid SH values')
 const L=values.filter((v,k)=>k%28===4).sort((a,b)=>a-b)
 const data=btoa(String.fromCharCode(...new Uint8Array(pixels.buffer)))
 return {data,times:[Math.round(time-start),Math.round(performance.now()-time)],light:[L[0],L[360],L[719]],calls:renderer.info.render.calls}
}


