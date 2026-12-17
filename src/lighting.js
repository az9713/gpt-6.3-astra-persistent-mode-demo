import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { SunLight } from 'three/addons/lights/SunLight.js'
import * as T from 'three'
import {route,random} from './route.js'
const sunVector=new T.Vector3(-.14,.954,.30).normalize()
// Cumulus at the marine boundary layer, integrated once into a floating point
// cubemap. The brighter silver edges and solar disc remain >1 until the film pass.
function summer(renderer,hdr,high){
 const source=new T.Scene(), noise=new Uint8Array(256*256),rng=random(23891)
 for(let i=0;i<noise.length;i++)noise[i]=rng()*256
 const tex=new T.DataTexture(noise,256,256,T.RedFormat)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 const sky=new T.Mesh(new T.BoxGeometry(2,2,2),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{solar:{value:sunVector},field:{value:tex},photo:{value:hdr??tex},captured:{value:Boolean(hdr)}},
  vertexShader:`varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 ray;uniform vec3 solar;uniform sampler2D field,photo; uniform bool captured;
   float n(vec3 p){
    vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    vec2 q=i.xy+f.xy+vec2(43.,91.)*i.z;
    return mix(textureLod(field,(q+.5)/256.,0.).r,textureLod(field,(q+vec2(43.5,91.5))/256.,0.).r,f.z);
   }
   float puff(vec3 p){
    float e=abs(p.y-.43);
    float a=.54*n(p)+.26*n(2.18*p)+.12*n(4.51*p)+.054*n(9.25*p)+.026*n(19.2*p);
    return max(0.,(a-.475-e*.41)*3.8);
   }
   void main(){
    vec3 r=normalize(ray);float h=max(0.,r.y),ct=max(0.,dot(solar,r));
    vec3 c=mix(vec3(1.56,1.84,2.10),vec3(.065,.33,1.07),pow(h,.33));
    c+=vec3(1.,.89,.68)*(.65*pow(ct,7.)+3.*pow(ct,120.)+24.*smoothstep(.99994,.99999,ct));
    if(captured&&r.y>=0.){
     // Reproject the licensed daylight capture around the scene's higher
     // summer sun. Preserve both the horizon and the zenith.
     float u=fract(.59497+(atan(r.z,r.x)-atan(solar.z,solar.x))/6.2831853);
     float el=asin(h),sunAlt=asin(solar.y);
     float dest=el<sunAlt?.8360*el/sunAlt:.8360+(.7348)*(el-sunAlt)/(1.5707963-sunAlt);
     vec3 radiance=max(textureLod(photo,vec2(u,.5+dest/3.14159265),0.).rgb,vec3(0.));
     // The solar disc drives a separate shadowed light. Bound the tiny
     // source in the convolution to avoid counting direct light twice.
     radiance=min(radiance*3.85,vec3(15.));
     float k=smoothstep(0.,.18,h);
     c=mix(c,radiance*vec3(.84,.97,1.14),.56+.41*k);
    }else if(h>.012){
     float tr=1.;vec3 cl=vec3(0.);
     for(int j=0;j<16;j++){
      float y=(float(j)+.5)/16.;
      vec3 p=r*((2.7+y)/h);p.y=y;
      float d=puff(p);
      if(d>.001){
       float lit=clamp(.6+(d-puff(p+.17*solar))*2.+.14*y,0.,1.);
       vec3 C=mix(vec3(.86,1.05,1.37),vec3(3.7,3.54,3.29),lit);
       float a=1.-exp(-d*.98/h); cl+=a*tr*C;tr*=1.-a;
      }
     }
     c=mix(c,c*tr+cl,smoothstep(.025,.19,h));
    }else if(r.y<0.) c=mix(c,vec3(.21,.19,.17),smoothstep(0.,.3,-r.y));
    gl_FragColor=vec4(c,1.);
   }`
 }))
 source.add(sky)
 const cube=new T.WebGLCubeRenderTarget(high?1024:512,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter})
 new T.CubeCamera(.1,4,cube).update(renderer,source)
 sky.geometry.dispose();sky.material.dispose();tex.dispose();hdr?.dispose()
 return cube
}
export async function illuminate(renderer,scene,quality,bake=false){
 const high=quality==='high'
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 const hdri=await new HDRLoader().loadAsync(import.meta.env.BASE_URL+'sky.hdr').catch(()=>null)
 const sky=summer(renderer,hdri,high)
 scene.background=sky.texture;scene.backgroundIntensity=1.12
 scene.fog=new T.FogExp2(new T.Color(.85,1.04,1.26),.00285)
 const csm=!bake&&quality!=='low'
 const direct=csm?new SunLight(0xfff2dc,8.5):new T.DirectionalLight(0xfff2dc,8.5)
 const ambient=new T.HemisphereLight(0xcce5ff,0xffd4a8,bake?.12:.57)
 direct.castShadow=true
 const shadow=direct.shadow
 shadow.mapSize.setScalar(csm?(high?3584:2304):bake?2048:1536)
 Object.assign(shadow.camera,{left:-94,right:94,top:94,bottom:-94,near:.5,far:csm?(high?185:159):480})
 shadow.camera.updateProjectionMatrix()
 shadow.bias=csm?-.000042:-.00006;shadow.normalBias=.028;shadow.radius=1.32
 scene.add(direct,ambient)
 if(!csm)scene.add(direct.target)
 else direct.position.copy(sunVector)
 const probe=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter})
 const cam=new T.CubeCamera(.25,390,probe)
 const pmrem=new T.PMREMGenerator(renderer)
 let local=null,lastS=-Infinity,face=-1,old=null
 const skyMap=pmrem.fromCubemap(sky.texture)
 scene.environment=skyMap.texture;scene.environmentIntensity=bake?.15:.33
 // A single shared struct gets referenced by all the standard materials.
 // Blend linear radiance, including the rough mip levels. The HDR capture is
 // never rendered into a texture that the same draw is also reading.
 const blend={before:skyMap.texture,weight:0}
 if(!bake){
  const physical=T.ShaderLib.physical
  const prev=T.ShaderChunk.envmap_physical_pars_fragment
  physical.uniforms.hkProbe={value:blend}
  physical.fragmentShader=physical.fragmentShader.replace('#include <envmap_physical_pars_fragment>',`
   struct ReflectionPair {highp samplerCube before; float weight;};
   uniform ReflectionPair hkProbe;
   ${prev.replaceAll(/vec4 envMapColor = textureLod\( envMap, (.+) \);/g,
    'vec4 envMapColor = textureLod( envMap, $1 ); if(hkProbe.weight>0.)envMapColor=mix(envMapColor,textureLod(hkProbe.before,$1),hkProbe.weight);')}
  `)
 }
 function follow(s){
  if(csm)return
  // Leave enough footprint behind the walker to turn and look back.
  route.point(direct.target.position,Math.round(s/2)*2+(bake?0:15),0,15)
  direct.position.copy(direct.target.position).addScaledVector(sunVector,389)
 }
 function replace(fade){
   const next=pmrem.fromCubemap(probe.texture)
   old?.dispose();old=null
   if(fade)old=local
   else local?.dispose()
   blend.before=old?.texture??skyMap.texture;blend.weight=fade?1:0
   local=next;scene.environment=next.texture;scene.environmentIntensity=.52
 }
 function capture(s){
   // A diffuse and glossy radiance probe of the *lit geometry*, convolved
   // over roughness. Reset to sky each time to avoid recursive brightening.
   follow(s);lastS=s;face=-1;blend.weight=0
   probe.texture.mipmapsAutoUpdate=true
   route.point(cam.position,s+8,0,8.2)
   scene.environment=skyMap.texture;scene.environmentIntensity=.33
   renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
   cam.update(renderer,scene)
   renderer.shadowMap.autoUpdate=true
   replace(false)
 }
 function refresh(s,dt){
   if(blend.weight>0){
    blend.weight=Math.max(0,blend.weight-dt*.68)
    if(blend.weight===0){blend.before=skyMap.texture;old?.dispose();old=null}
    return
   }
   if(face===-1){
    if(Math.abs(s-lastS)<(high?42:quality==='low'?112:64))return
    lastS=s;face=0
    route.point(cam.position,s+8,0,8.2);cam.updateMatrixWorld()
   }
   if(face===6){
    probe.texture.needsPMREMUpdate=true
    replace(true);face=-1;return
   }
   // Reuse the current frame's shadows and render just one reflection face
   // each frame. The static SH field already supplies the diffuse bounce.
   const target=renderer.getRenderTarget()
   scene.environment=skyMap.texture;scene.environmentIntensity=.33
   renderer.shadowMap.autoUpdate=false
   probe.texture.mipmapsAutoUpdate=face===5
   renderer.setRenderTarget(probe,face)
   renderer.render(scene,cam.children[face])
   renderer.setRenderTarget(target)
   renderer.shadowMap.autoUpdate=true
   scene.environment=local.texture;scene.environmentIntensity=.52
   face++
 }
 return {capture,follow,refresh,direct,ambient,get fading(){return blend.weight},get centre(){return lastS}}
}
