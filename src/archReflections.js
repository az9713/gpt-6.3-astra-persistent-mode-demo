// A single street-level probe is good for irradiance but has no parallax.
// This second, low-weight city reflection intersects an opposing wall at a
// plausible distance and blends out toward the actual sky/environment map.
// The approximation uses two texture samples per fragment.
import * as T from 'three';
import { random } from './route.js';

let panorama;
function cityStrip(){
  if(panorama)return panorama;
  const cn=document.createElement('canvas');cn.width=2048;cn.height=1024;
  const g=cn.getContext('2d'),rng=random(260401);
  function rect(x,y,w,h,color){
    g.fillStyle=color;g.fillRect(x,y,w,h);
  }
  function tower(x,w,h,index,near){
    const y=1024-h;
    const facade=['#9e9a8b','#68899b','#9f9880','#b79782','#94a4a7','#95aaa8','#899daa','#b0aea1'][index%8];
    const tint=['#223039','#18272a','#465151','#34474d','#7a8f98','#91866d','#205770'];
    const pitch=near?39:27, span=near?34:24;
    rect(x,y,w,h,facade);
    rect(x+w*.17,y-23,w*.43,24,facade);
    rect(x+w*.23,y-32,w*.23,12,facade);
    rect(x+w*.29,y-46,2,16,'#647b87');
    const bays=Math.max(3,Math.round(w/span)),width=w/bays;
    for(let j=0;j<bays;j++){
      const l=x+j*width;
      const old=index%3===0;
      const shade=rng()*.22;
      for(let k=y+5;k<1024;k+=pitch){
        rect(l+2,k,width-(old?5:3),pitch*(old?.61:.77),tint[Math.floor(rng()*tint.length)]);
        if(old)rect(l+width*.53,k,1.5,pitch*.59,facade);
        rect(l,k+pitch*.75,width,2,'#25282b66');
        if(index%4===0){
          rect(l+width*.81,k+pitch*.49,7,5,'#c2c1bc');
          rect(l+width*.81,k+pitch*.49+5,7,3,'#10161777');
        }
      }
      rect(l,y,width,h,'rgba(0,26,45,'+shade+')');
      if(j===0)rect(l,y,width*.38,h,'#04213755');
      if(j===bays-1)rect(l+width-2,y,2,h,'#eeeeefab');
    }
    rect(x,y+3,w,3,'#20343992');
    if(near){
      rect(x,937,w,86,'#192c33');
      rect(x,933,w,8,'#a8aaac');
      for(let j=0;j<bays;j++){
        const l=x+j*width;
        rect(l+3,948,width-6,13,['#a33526','#dfaf44','#839ab6','#367351'][j%4]);
        rect(l+9,964,2,53,'#918d82');
        rect(l+12,975,width-17,4,'#c5ad74');
      }
    }
  }
  for(let x=0;x<2048;){
    const w=138+rng()*251;
    tower(x,w,512+411*rng(),Math.floor(rng()*8),false);x+=w-2;
  }
  for(let x=0;x<2048;){
    const w=153+rng()*187;
    tower(x,w,243+401*rng(),Math.floor(rng()*8),true);x+=w+6+rng()*35;
  }
  for(let j=0;j<20;j++){
    const x=39+rng()*2048;
    rect(x,878,3,148,'#424143');rect(x-16,876,19,3,'#5d6365');
  }
  rect(0,959,2048,1.5,'#171924');
  panorama=new T.CanvasTexture(cn);
  panorama.colorSpace=T.SRGBColorSpace;panorama.wrapS=T.RepeatWrapping;
  panorama.anisotropy=4;
  return panorama;
}

export function cityReflection(material,strength=1,offset=28){
  material.onBeforeCompile=(shader)=>{
    shader.uniforms.cityStrip={value:cityStrip()};
    shader.uniforms.cityParams={value:new T.Vector2(strength,offset)};
    shader.vertexShader='varying vec3 vArchPosition;\n'+shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\n vArchPosition=(modelMatrix*vec4(transformed,1.0)).xyz;'
    );
    shader.fragmentShader='varying vec3 vArchPosition; uniform sampler2D cityStrip; uniform vec2 cityParams;\n'+
      shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      // Pressure bows large panes slightly in their gaskets. Break up a
      // reflected sun disc at the mullions and keep the rough frames still.
      float paneMask=smoothstep(.11,.23,metalnessFactor)*(1.-smoothstep(.27,.48,roughnessFactor));
      vec3 paneWave=sin(vArchPosition*vec3(3.91,2.38,4.31)+vArchPosition.zxy*vec3(.28,.13,.34));
      normal=normalize(normal+(mat3(viewMatrix)*paneWave)*(.0065*paneMask));
      `).replace('#include <opaque_fragment>',`
      vec3 aNormal=inverseTransformDirection(normal,viewMatrix);
      vec3 aRay = normalize(vArchPosition - cameraPosition);
      vec3 reflected=reflect(aRay,aNormal);
      float ci=clamp(dot(reflected,aNormal),.03,1.);
      vec3 hit=vArchPosition+reflected*(cityParams.y/max(ci,.21));
      float bend = .21*sin(dot(vArchPosition,vec3(.817,.226,.632)))+
                   .055*cos(dot(vArchPosition,vec3(1.88,2.38,1.97)));
      vec2 sampleXZ=hit.xz+vec2(bend);
      float level=clamp((hit.y+.43*bend)/96.,.001,.999);
      float blend=smoothstep(.23,.86,abs(aNormal.x));
      vec4 wallX=texture2D(cityStrip,vec2(sampleXZ.x/192.,level),.31);
      vec4 wallZ=texture2D(cityStrip,vec2(sampleXZ.y/192.,level),.31);
      vec4 opposite=mix(wallX,wallZ,blend);
      float eta=.232+.458*pow(1.-ci,3.5);
      float frame=smoothstep(.085,.20,metalnessFactor)*(1.-smoothstep(.26,.62,roughnessFactor));
      float fade=(1.-smoothstep(67.,96.,hit.y))*(1.-smoothstep(.11,.42,abs(aNormal.y)));
      vec3 glint=opposite.rgb*vec3(.57,.74,.8)+vec3(.006,.011,.016);
      float amount=clamp(cityParams.x*eta*opposite.a*frame*fade,0.,.7);
      outgoingLight=mix(outgoingLight,glint,amount);
      #include <opaque_fragment>
    `);
  };
  material.customProgramCacheKey=()=> 'Island / city strip 1';
  return material;
}
