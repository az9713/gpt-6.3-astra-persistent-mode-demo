import * as T from 'three'
// The scene never passes through an 8-bit intermediate. Read neighbouring
// radiances before applying the exposure, shoulder, film colour and sRGB OETF.
const vertexShader=`varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`
const header=`varying vec2 uv0;
uniform sampler2D hdr,depth,previous,ambient,meter,adapted;
uniform vec2 px,clip,proj;
uniform float elapsed,dt,reset,amount,ev;
float luma(vec3 v){return dot(v,vec3(.2126,.7152,.0722));}
float distanceAt(vec2 uv){
 float z=textureLod(depth,uv,0.).r;
 return clip.x*clip.y/(clip.y-(clip.y-clip.x)*z);
}
vec3 view(vec2 uv){
 float d=distanceAt(uv);return vec3((uv*2.-1.)/proj,-1.)*d;
}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
`
const bounce=header+`
void main(){
 vec2 uv=uv0;
 vec3 P=view(uv);
 if(-P.z>115.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
 // Prefer the more continuous neighbour at depth discontinuities.
 vec2 u=vec2(px.x,0.),v=vec2(0.,px.y);
 vec3 E=view(uv+u)-P,W=P-view(uv-u),N=view(uv+v)-P,S=P-view(uv-v);
 vec3 n=normalize(cross(abs(E.z)<abs(W.z)?E:W,abs(N.z)<abs(S.z)?N:S));
 float rotation=6.2831853*hash(gl_FragCoord.xy);
 float radius=clamp(.62*proj.y/-P.z,.012,.22);
 vec2 dir=vec2(sin(rotation),cos(rotation)),aspect=vec2(px.x/px.y,1.);
 float occ=0.;vec3 indirect=vec3(0.);
 for(int i=0;i<SAMPLES;i++){
  float f=(float(i)+.65)/float(SAMPLES);
  vec2 q=uv+dir*aspect*(f*f*radius+2.5*px.y);
  vec3 D=view(q)-P;
  float r2=dot(D,D);
  float horizon=max(0.,(dot(n,D)-.006)*inversesqrt(.00001+r2)-.035);
  occ+=horizon/(1.+r2*2.5);
  vec3 incoming=min(vec3(3.5),max(vec3(0.),textureLod(hdr,q,0.).rgb));
  indirect+=incoming*horizon/(1.+r2*.38);
  dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
 }
 float scale=(1.-smoothstep(50.,115.,-P.z))/float(SAMPLES);
 float ao=clamp(1.-occ*4.67*scale,.25,1.);
 vec3 reflectance=clamp(textureLod(hdr,uv,0.).rgb*1.85,.05,.78);
 gl_FragColor=vec4(indirect*scale*reflectance*1.28,ao);
}`
const metering=header+`
void main(){
 vec3 c=texture2D(hdr,uv0).rgb;
 float z=distanceAt(uv0);
 vec2 q=uv0-.5;
 float w=(.23+exp(-6.*dot(q,q)))*mix(1.,.17,smoothstep(100.,260.,z));
 gl_FragColor=vec4(w*log2(clamp(luma(c),.008,4.)),w,0.,1.);
}`
const adjust=header+`
void main(){
 vec2 m=textureLod(meter,vec2(.5),7.).rg;
 float avg=exp2(m.r/max(.01,m.g));
 float goal=clamp(.906*pow(.184/avg,.658),.44,2.30);
 float pre=texture2D(previous,vec2(.5)).r;
 float exposure=mix(pre,goal,max(reset,1.-exp(-dt*(pre>goal?3.6:1.35))));
 gl_FragColor=vec4(exposure,avg,goal,1.);
}`
const finish=header+`
uniform mat4 lastClipFromClip;
uniform float shutter;
// Gentle toe, long highlight roll-off. Work in linear light until last step.
vec3 film(vec3 x){
 x=max(vec3(0.),x);
 // Compress blacks continuously. A hard exposure cutoff erased folds in
 // dark jackets and collapsed the interiors of shadowed tram shelters.
 x*=1.-.009/(x+.012);
 return (x*(1.92*x+.14))/(x*(1.92*x+.84)+.22);
}
vec3 srgb(vec3 v){
 return mix(12.92*v,1.055*pow(max(v,vec3(0.)),vec3(.4166667))-.055,step(.0031308,v));
}
vec3 light(vec2 uv){return texture2D(hdr,uv).rgb;}
void main(){
 vec2 p=uv0-.5;
 float r2=dot(p,p);
 vec2 uv=.5+p*(.984+.031*r2);
 vec3 C=light(uv);
 vec2 fringe=p*r2*.0025;
 C.r=light(uv+fringe).r;
 C.b=light(uv-fringe).b;
 #if USE_GI == 1
  float z=distanceAt(uv);
  // Finite shutter during travel and turns. Reproject each depth sample to
  // the last camera, so a passing rail sweeps faster than a distant tower.
  // Gate the taps by depth to keep bright sky out of foreground silhouettes.
  if(shutter>0.){
   vec4 last=lastClipFromClip*vec4(uv*2.-1.,2.*textureLod(depth,uv,0.).x-1.,1.);
   vec2 sweep=(last.xy/max(.05,last.w)*.5+.5-uv)*shutter;
   float lengthPx=length(sweep/px);
   if(lengthPx>.66){
    sweep*=min(1.,7.2/lengthPx);
    vec3 sum=C*1.4;float total=1.4;
    for(int i=0;i<4;i++){
     vec2 q=uv+sweep*(float(i)-1.5)*.25;
     float gate=1./(1.+abs(z-distanceAt(q))*6./max(.3,z));
     sum+=textureLod(hdr,q,0.).rgb*gate;total+=gate;
    }
    C=mix(C,sum/total,smoothstep(.66,1.44,lengthPx));
   }
  }
  vec4 gi=vec4(0.);float wt=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec2 t=uv+vec2(float(i),float(j))*px*1.82;
    float k=1./(1.+abs(z-distanceAt(t))*26./max(.15,z));
    k*=i==0&&j==0?2.:1.;
    gi+=texture2D(ambient,t)*k;wt+=k;
  }
  gi/=wt;
  C=mix(C,C*gi.a+gi.rgb,amount);
 #endif
 vec3 glow=vec3(0.);
 for(int i=0;i<8;i++){
   float t=float(i)*2.4;vec2 off=px*vec2(cos(t),sin(t))*(3.+float(i)*1.91);
   glow+=clamp(light(uv+off)-1.12,0.,3.);
 }
 C+=glow*vec3(.0085,.0076,.0069);
 float exposure=texture2D(adapted,vec2(.5)).r*ev;
 C*=exposure*(1.025-.59*r2);
 C=film(C*vec3(1.085,1.013,.932));
 float y=luma(C);
 C=mix(vec3(y),C,1.023);
 C=srgb(max(vec3(0.),C));
 C+=vec3(.002,.006,.013)*(1.-y);
 float grain=hash(gl_FragCoord.xy+mod(floor(elapsed*24.),99.)*75.)-.5;
 C+=grain*.033*(1.-.58*abs(2.*y-1.));
 gl_FragColor=vec4(clamp(C,.0,1.),1.);
}`
export function film(renderer,camera,quality){
 const rt=(w=1,h=1,opts={})=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false,...opts})
 const screen=rt(1,1,{depthBuffer:true,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),samples:quality==='high'?4:quality==='low'?0:2})
 const meter=rt(128,128,{generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter})
 const gi=rt()
 let exp=rt(),previous=rt(),fresh=true
 const prevVP=new T.Matrix4()
 const U={lastClipFromClip:{value:new T.Matrix4()},shutter:{value:0}}
 for(const [key,value] of Object.entries({hdr:screen.texture,depth:screen.depthTexture,previous:previous.texture,ambient:gi.texture,meter:meter.texture,adapted:exp.texture,px:new T.Vector2(),clip:new T.Vector2(camera.near,camera.far),proj:new T.Vector2(),elapsed:0,dt:0,reset:1,amount:1,ev:1.13}))U[key]={value}
 const fx=new T.Scene(),cam=new T.Camera(),quad=new T.Mesh(new T.PlaneGeometry(2,2))
 quad.frustumCulled=false;fx.add(quad)
 const passes=[bounce,metering,adjust,finish].map(fragmentShader=>new T.ShaderMaterial({
  uniforms:U,vertexShader,fragmentShader,depthTest:false,depthWrite:false,
  defines:{USE_GI:quality!=='low'?1:0,SAMPLES:quality==='high'?18:11}
 }))
 function pass(idx,out){
  quad.material=passes[idx];renderer.setRenderTarget(out);renderer.render(fx,cam)
 }
 return {
  resize(w,h){
    screen.setSize(w,h);gi.setSize(Math.ceil(w*.5),Math.ceil(h*.5))
    U.px.value.set(1/w,1/h);fresh=true
  },
  reset(){fresh=true},
  render(scene,time,dt,motion=true){
   U.proj.value.set(camera.projectionMatrix.elements[0],camera.projectionMatrix.elements[5])
   U.dt.value=dt;U.elapsed.value=time;U.reset.value=Number(fresh)
   U.previous.value=previous.texture;U.adapted.value=exp.texture
   renderer.setRenderTarget(screen);renderer.render(scene,camera)
   U.shutter.value=fresh||!motion?0:Math.min(1,1/(134*Math.max(.001,dt)))
   U.lastClipFromClip.value.multiplyMatrices(prevVP,camera.matrixWorld).multiply(camera.projectionMatrixInverse)
   prevVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
   if(quality!=='low')pass(0,gi)
   pass(1,meter);pass(2,exp);pass(3,null)
   ;[exp,previous]=[previous,exp];fresh=false
  },
  exposure(){let a=new Uint16Array(4);renderer.readRenderTargetPixels(previous,0,0,1,1,a);return Array.from(a,T.DataUtils.fromHalfFloat)},
  U,screen
 }
}
