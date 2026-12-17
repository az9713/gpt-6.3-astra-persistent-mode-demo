import * as T from 'three'
import {Kit,steel,glaze} from './mesh.js'
import {billboardSite,flagship,intervals} from './shop-sites.js'
import {shopMaterials} from './shops.js'

// Digital advertising is driven by the walk's clock, including deliberate
// pauses and captures. All displays share one shader, two atlases and a clock.
const time={value:0}
export function updateBillboards(seconds){time.value=seconds}
let screens,labels,emblemShell
const cards=new Map(),pi=Math.PI,white=0xffffff
const aluminium=0xa5a9a4,charcoal=0x202428,bronze=0x8f7349,cream=0xdfdbce
function init(){
  if(screens)return
  const texture=name=>{
    const t=new T.TextureLoader().load((import.meta.env?.BASE_URL??'./')+'shops/'+name)
    t.anisotropy=8
    t.colorSpace=T.SRGBColorSpace
    return t
  }
  const copy=texture('ad-type.webp')
  labels=new T.MeshStandardMaterial({
    vertexColors:true,map:copy,alphaTest:.46,metalness:.1,roughness:.42,
    emissive:0xffffff,emissiveMap:copy,emissiveIntensity:.26
  })
  labels.name='Shop • retail marques'
  labels.userData.noShadow=true
  screens=new T.MeshBasicMaterial({vertexColors:true,map:texture('campaigns.webp')})
  screens.name='Shop • media façades'
  screens.userData.noShadow=true
  screens.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{adSeconds:time,adType:{value:copy}})
    shader.fragmentShader=shader.fragmentShader
      .replace('void main() {',`
      uniform float adSeconds;
      uniform sampler2D adType;
      vec2 crop(vec2 p,float source,float dest){
        vec2 scale=min(vec2(1.),vec2(dest/source,source/dest));
        return .5+(p-.5)*scale;
      }
      vec3 campaign(vec2 p,float id,float aspect,float mode){
        if(mode>3.5){
          // Luminous folded gradient on the display devices inside Hysan.
          float z=1.45*p.x+sin(3.1*p.y+.75*id);
          float d=1.8*p.y+.41*cos(z*2.+id)+.14*sin(z*4.1);
          vec3 rgb=.5+.5*cos(id*1.65+d*.8+vec3(1.,2.9,4.1));
          float edge=1.-.87*pow(fract(d),.63);
          vec3 screen=mix(rgb*edge,vec3(.93,.94,1.),.19*edge);
          return .045+screen*(.66+.42*p.y);
        }
        vec2 cell=vec2(mod(id,3.),floor(id/3.));
        vec2 st=p,words=p;
        float coverage=1.;
        float pictureAspect=aspect;
        if(mode<2.5){
          float wordAspect=1.;
          if(aspect>1.55){
            float split=clamp(1.-1.5/aspect,.398,.60);
            coverage=smoothstep(split-.009,split+.009,p.x);
            st.x=(p.x-split)/(1.-split);
            words.x=p.x/split;
            pictureAspect=aspect*(1.-split);
            wordAspect=aspect*split;
          }else{
            float split=clamp(.36*aspect,.245,.38);
            coverage=smoothstep(split-.005,split+.005,p.y);
            st.y=(p.y-split)/(1.-split);
            words.y=p.y/split;
            pictureAspect=aspect/(1.-split);
            wordAspect=aspect/split;
          }
          vec2 lettering=max(vec2(1.),vec2(wordAspect/2.52,2.52/wordAspect));
          words=clamp((words-.5)*min(lettering,vec2(2.18))+.5,0.,1.);
        }
        st=crop(clamp(st,0.,1.),1.5,pictureAspect);
        vec2 texel=(cell+vec2(st.x,1.-st.y)*.981+.0095)/3.;
        vec3 product=texture2D(map,vec2(texel.x,1.-texel.y)).rgb;
        vec2 banner=(vec2(0.,688.)+vec2(640.,256.)*(cell+vec2(words.x,1.-words.y)*.981+.0095))/2048.;
        vec3 copy=texture2D(adType,vec2(banner.x,1.-banner.y)).rgb;
        return mix(copy,product,coverage);
      }
      void main() {
      `)
      .replace('#include <color_fragment>','')
      .replace('#include <map_fragment>',`
        float startId=floor(vColor.r+.5);
        float aspect=vColor.g;
        float mode=floor(vColor.b+.5);
        bool moving=mode>0.5&&mode<2.5;
        float phase=moving?adSeconds*.110+(mode>1.5?0.:startId*.095):0.;
        float id=mod(startId+floor(phase)*5.,9.);
        vec3 advert=campaign(vMapUv,id,aspect,mode);
        if(moving){
          float f=smoothstep(.84,.997,fract(phase));
          vec3 other=campaign(vMapUv,mod(id+5.,9.),aspect,mode);
          // A travelling wipe avoids overlaying two headlines.
          float boundary=mix(-.075,1.075,f)-dot(vMapUv,vec2(.88,.12));
          advert=mix(advert,other,smoothstep(-.045,.045,boundary));
          float row=vMapUv.y*(mode>1.5?960.:384.);
          float moire=1.-smoothstep(.09,.42,fwidth(row));
          advert*=1.-.11*moire*smoothstep(.75,1.,fract(row));
        }
        diffuseColor.rgb=advert*(moving?(mode>1.5?1.63:1.27):.74);
      `)
  }
}

// UV rectangles use top-left pixels, preserving a trim for mipmap filtering.
function card(x,y,w,h,W=2048,H=W){
  const key=[x,y,w,h,W,H].join('/')
  if(cards.has(key))return cards.get(key)
  const g=new T.PlaneGeometry(),uv=g.attributes.uv
  for(let j=0;j<uv.count;j++)uv.setXY(j,(x+3+(w-6)*uv.getX(j))/W,1-(y+3+(h-6)*(1-uv.getY(j)))/H)
  cards.set(key,g)
  return g
}
const mark=i=>card((i%4)*512,Math.floor(i/4)*112,512,112)
const directory=i=>card((i%4)*512,1504+Math.floor(i/4)*272,512,272)
function badge(k,id,x,y,d,w,h,wide=false,rotation=0){
  const m=k.addGeo(wide?directory(id):mark(id),labels,white,x,y,d,w,h)
  m.rotation.y=rotation
}
function photo(k,id,x,y,d,w,h,mode=0,rotation=0){
  // The vertex colour channels here carry a campaign ID, aspect and mode.
  k.plane(x,y,d,w,h,new T.Color(id,w/h,mode),screens,rotation)
}
function wall(b){
  const k=new Kit()
  k.rotation.y=-b.side*pi*.5
  k.position.set(b.side*13.3,0,b.z)
  return k
}
function casework(k,x,y,d,w,h,thick=.26,detail=true){
  k.box(x,y,d-.5*thick,w+.24,h+.24,thick,charcoal,steel)
  if(!detail)return
  for(const s of [-1,1]){
    k.box(x+s*(w*.5+.065),y,d+.012,.072,h+.15,.069,0x565a58,steel)
    k.box(x,y+s*(h*.5+.061),d+.012,w+.18,.082,.061,0x565a58,steel)
  }
}
function ordinary(k,site,near){
  const {x,w,h,y,d,campaign,digital}=site
  const mid=y+h*.5
  casework(k,x,mid,d,w,h,.26,near)
  if(!site.wide&&!site.tall&&campaign%3===0){
    badge(k,campaign%6,x,mid+h*.25,d+.036,w,h*.5,true)
    badge(k,(campaign+4)%6,x,mid-h*.25,d+.036,w,h*.5,true)
  }else{
    photo(k,campaign,x,mid,d+.033,w,h,digital?1:0)
  }
  const count=Math.ceil(w/4.8)
  for(let j=0;j<=count;j++){
    const a=x+(w-.45)*(j/count-.5)
    k.box(a,y-.098,d*.44,.105,.139,d*.93,0x424648,steel)
    k.box(a,y+h-.14,d*.44,.1,.086,d*.93,0x515759,steel)
    if(!near)continue
    k.beam(a,y-.084,d-.23,a,y-.81,.01,.059,.069,0x333f40,steel)
    k.beam(a,y+.16,d-.23,a,y+1.37,.01,.056,.054,0x333f40,steel)
    k.line(a,y+h-.09,d-.2,a,y+h+.84,.02,.014,0x535457,steel)
    if(!digital){
      k.beam(a,y+h+.09,d-.08,a,y+h+.282,d+.512,.028,.034,charcoal,steel)
      const lamp=k.box(a,y+h+.21,d+.516,.417,.147,.135,charcoal,steel)
      lamp.rotation.x=-.48
      k.box(a,y+h+.123,d+.47,.312,.021,.092,0xe7e1c8)
    }
  }
}

function groundFascias(k,b,site,near){
  for(const t of intervals(b,site)){
    const {x,w,panel:id,kind}=t
    if(site==='hysan'&&kind===11)continue
    const panelColor=site==='landmark'?0x37312c:site==='hysan'?0x787e7d:0xa1a19b
    k.box(x,3.94,.455,w-.009,1.066,.299,panelColor,steel)
    badge(k,id,x,3.948,.616,w-.068,.929)
    if(!near)continue
    k.box(x,3.435,.481,w-.009,.056,.386,aluminium,steel)
    if(site!=='hysan'&&kind!==8){
      // Lit, recessed campaign strips beside the luxury entrance glazing.
      const side=t.seed%2===0?1:-1
      const xx=x+side*(w*.5-.983)
      k.box(xx,1.693,.064,1.412,3.324,.297,site==='landmark'?bronze:charcoal,steel)
      photo(k,[0,1,4,5,6][id%5],xx,1.726,.219,1.316,3.075,3)
    }
    if(kind===8){
      for(let s of [-1,1]){
        const xx=x+s*(w*.5-.287)
        k.box(xx,1.724,.209,.552,3.453,.329,panelColor,steel)
        for(let j=0;j<3;j++)k.box(xx,1.05*(j+1),.381,.55,.016,.043,0x6b6357,steel)
      }
    }
  }
}

function sogo(root,ctx,blocks){
  if(!blocks.length)return
  // The screen's 71.7 x 19.2 metre face follows the documented CVISION
  // display proportions. The actual media is original to this simulation.
  let left=Infinity,right=-Infinity
  for(const b of blocks){
    left=Math.min(left,b.z-b.width*.5)
    right=Math.max(right,b.z+b.width*.5)
  }
  const w=right-left,k=wall({side:1,z:(left+right)*.5}),near=!ctx.lod
  const width=Math.min(71.7,w-1.02),height=19.2
  const base=8.464,mid=base+.5*height
  k.box(0,18.42,.646,w-.022,27.9,1.25,0xd8d9d4)
  casework(k,0,mid,1.796,width,height,.61,near)
  photo(k,0,0,mid,1.835,width,height,2)
  if(ctx.lod<2){
    k.box(1.26,6.377,1.355,16.51,3.301,.192,cream,steel)
    badge(k,18,1.26,6.37,1.471,16.42,3.278)
    if(near){
      const n=Math.ceil(w/3.018)
      for(let j=1;j<n;j++){
        const u=w*(j/n-.5)
        k.box(u,6.39,1.279,.037,3.815,.021,0x727270,steel)
      }
      k.box(0,4.526,.957,w,.112,.895,0xb7b9b8,steel)
      k.box(0,8.201,1.438,w-.27,.138,.498,0x44454b,steel)
      for(let i=0;i<3;i++){
        const y=28.22+i*1.28
        k.box(0,y,1.28,w-.089,.026,.029,aluminium,steel)
      }
      // Faceted metallic panel rows over the LED frame catch the sun.
      const cols=54
      for(let j=0;j<cols;j++){
        const x=w*((j+.5)/cols-.5)
        k.box(x,30.016,1.283,.023,4.462,.029,aluminium,steel)
        if(j%3===0){
          k.box(x,8.24,1.599,.079,.113,.617,charcoal,steel)
          k.box(x,8.165,1.709,.302,.044,.193,0xd5d4ca)
        }
      }
      const v=[],c=[]
      for(let j=0;j<cols;j++)for(let row=0;row<3;row++){
        const xx=w*((j+.5)/cols-.5),yy=28.23+row*1.28
        const offset=[[0,.608],[-w/cols*.485,0],[0,-.608],[w/cols*.485,0]]
        for(let a=0;a<4;a++){
          const b=offset[a],d=offset[(a+1)%4]
          v.push(xx+b[0],yy+b[1],1.292,xx+d[0],yy+d[1],1.292,xx,yy,1.469)
          const g=[.69,.64,.601,.666][a]
          for(let i=0;i<3;i++)c.push(g,g+.009,g+.014)
        }
      }
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
      geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
      geo.computeVertexNormals()
      k.add(new T.Mesh(geo,steel))
    }
  }
  root.add(k)
}

function sogoCorner(k,b,near){
  const entryWidth=11.67,x=(entryWidth-b.width)*.5
  k.box(x,9.351,.628,entryWidth,9.817,1.245,0xd8d9d6)
  k.box(x,6.181,1.262,entryWidth,3.42,.021,0x364042,glaze)
  k.plane(x,6.181,1.409,entryWidth,3.42,0x24414b,shopMaterials().glass)
  badge(k,6,x,11.169,1.294,entryWidth-.191,6.014,true)
  k.box(x,7.96,1.828,entryWidth+.08,.198,3.52,0x8f918d,steel)
  k.box(x,8.331,3.215,entryWidth+.099,.157,1.196,0xcdc5b5,steel).rotation.x=.496
  k.box(x,4.439,1.14,entryWidth,.111,2.388,aluminium,steel)
  const n=7
  for(let i=0;i<=n;i++){
    const xx=x+entryWidth*(i/n-.5)
    k.box(xx,6.15,1.41,.038,3.4,.085,aluminium,steel)
    if(near&&i<n){
      k.box(xx+entryWidth*.5/n,7.834,2.75,.217,.066,.183,0xffecd9,shopMaterials().light)
      const u=xx+entryWidth*.5/n
      k.box(u,7.514,1.331,entryWidth/n-.089,.026,.048,0xc5aa86,steel)
      k.box(u,7.455,1.335,entryWidth/n-.21,.036,.044,0xb5a284,shopMaterials().light)
      k.box(u,5.07,1.316,entryWidth/n-.079,1.135,.068,0x736757,steel)
      k.box(u,5.696,1.357,entryWidth/n-.065,.068,.049,0xb6ab9e,steel)
      k.box(u,6.076,1.304,.552,.696,.057,0x283234)
      k.box(u,6.57,1.308,.042,.424,.043,0x95785c,steel)
    }
  }
  const w=b.width-entryWidth-.254,cx=entryWidth*.5
  k.box(cx,12.95,.597,w,17.1,1.272,0x3f3b32,steel)
  const h=7.813
  casework(k,cx,8.62,1.752,w-.114,h,.732,near)
  photo(k,5,cx,8.62,1.779,w-.114,h,1)
  for(let j=0;j<2;j++)for(let row=0;row<2;row++)
    badge(k,3*row+j,cx+(j-.5)*w*.5,14.6+row*3.704,1.265,w*.5-.082,3.645,true)
  k.box(cx,20.83,1.288,w,1.585,.35,0x702e27)
  badge(k,23,cx,20.828,1.477,w-.072,1.478)
}

// The flagship at Hysan is visible across three storeys. The floor slabs,
// luminaires, blond timber benches, devices, glass and entrance share one axis.
function techLevel(k,cx,w,level,near){
  const ground=level===0,low=ground?.046:4.48+4.126*(level-1)
  const h=ground?4.35:4.126
  const front=ground?.036:2.329,back=ground?-2.372:1.346
  const d=front-back,z=(front+back)*.5
  const m=shopMaterials()
  const slab=0xadb1ad,casing=0x7a7e78
  const light=level===2?0x978d75:0xbfb394
  if(!near){
    const paneH=h-(ground?.48:.93)
    k.box(cx,low+h*.5,z,w,h,d,slab,steel)
    k.plane(cx,low+paneH*.5+(ground?0:.435),front+.02,w-.81,paneH,0x514d46,glaze)
    k.plane(cx,low+h-.531,front+.043,w-.835,.097,light,m.light)
    if(level!==2)k.plane(cx,low+2.187,front+.045,w-.822,1.365,0x88836f,m.light)
    return
  }
  k.box(cx,low+h*.5,back,w,h,.098,0x51473b)
  k.box(cx,low+.053,z,w,.095,d,0x989385,ground?glaze:m.stone)
  if(ground){
    const count=Math.round(w/.94)
    for(let j=1;j<count;j++){
      k.plane(cx+w*(j/count-.5),low+.102,z,.006,d,0x494b4a,steel,0,-pi*.5)
    }
    for(let j=1;j<3;j++)k.plane(cx,low+.102,z+d*(j/3-.5),w,.006,0x494b4a,steel,0,-pi*.5)
    k.box(cx,low+.068,front+.008,w,.074,.069,aluminium,steel)
    k.box(cx,low+.033,front+.072,w,.062,.058,0xb6afa5,steel)
  }
  k.box(cx,low+h-.139,z,w,.226,d,0x393431)
  k.box(cx,low+h-.219,front-.213,w,.429,.465,slab,steel)
  if(!ground)k.box(cx,low+.234,front-.16,w,.444,.421,slab,steel)
  for(let j=0;j<19;j++){
    const a=cx+(w-.91)*((j+.5)/19-.5)
    k.plane(a,low+h-.443,front-.179,.088,.083,0xffddae,m.light,0,pi*.5)
  }
  for(const s of [-1,1])k.box(cx+s*(w*.5-.198),low+h*.5,z,.4,h,d+.052,slab,steel)
  k.box(cx,low+2.375,back+.053,w-.8,2.412,.047,level===2?0x363a38:0x968e80)
  for(let j=0;j<9;j++){
    const u=cx+(w-.76)*((j+.5)/9-.5)
    k.box(u,low+h-.294,z,(w-.76)/9-.146,.095,d*.728,light,m.light)
    if(level===2){
      k.box(u,low+2.384,back+.136,.951,.525,.189,0x292622,steel)
      if(j%3!==1)photo(k,j,u,low+2.384,back+.235,.863,.463,4)
    }else{
      // A pale display panel with set-back electronic accessories.
      k.box(u,low+2.187,back+.119,1.841,1.362,.143,0x797668,m.light)
      k.box(u,low+2.174,back+.238,.654,.404,.094,charcoal,steel)
      photo(k,(j+level)%5,u,low+2.174,back+.291,.611,.365,4)
      k.box(u,low+1.94,back+.242,.739,.032,.203,aluminium,steel)
      if(ground){
        k.box(u,low+1.912,back+.266,.184,.029,.132,0x9e9e99,steel)
        k.box(u,low+1.702,back+.2,.189,.079,.017,0x505050,steel)
        for(let i=0;i<3;i++)k.box(u,low+1.722-.017*i,back+.211,.149-.024*i,.007,.014,0xe5e7dd)
      }
    }
  }
  const tableZ=back+(ground?1.361:.554)
  const tableD=ground?.934:.626
  for(let j=0;j<6;j++){
    if(ground&&(j===2||j===3))continue
    const x=cx+(j-2.5)*(w-.446)/6
    k.box(x,low+1.003,tableZ,2.53,.107,tableD,0xd4ab72,m.wood)
    k.box(x,low+.947,tableZ,2.501,.014,tableD-.021,0x724a27,m.wood)
    if(ground)k.plane(x,low+.104,tableZ,3.475,1.735,0x2c241c,m.shade,0,-pi*.5)
    for(let s of [-1,1]){
      const foot=x+s*1.157
      k.box(foot,low+.522,tableZ,.952,.114,tableD,0xc39964,m.wood).rotation.z=pi*.5
      if(ground)k.plane(foot,low+.106,tableZ,.581,1.554,0x1e1a12,m.shade,0,-pi*.5)
    }
    for(let a=0;a<3;a++){
      const xx=x+(a-1)*.742
      if(level===2){
        k.box(xx,low+1.202,tableZ,.089,.313,.095,0x92989c,steel)
        k.box(xx,low+1.421,tableZ,.567,.342,.034,0x9b9c93,steel)
        photo(k,(j*2+a)%6,xx,low+1.421,tableZ+.019,.546,.309,4)
      }else{
        k.box(xx,low+1.07,tableZ,.305,.024,.179,0xbeb9ae,steel)
        k.box(xx,low+1.162,tableZ-.084,.304,.185,.013,0x252a2b,steel).rotation.x=-.21
        k.plane(xx,low+1.162,tableZ-.074,.285,.17,new T.Color((a+j)%7,1.68,4),screens,0,-.21)
        if(ground){
          k.plane(xx,low+1.059,tableZ,.494,.404,0x392814,m.shade,0,-pi*.5)
          k.plane(xx,low+1.084,tableZ-.027,.274,.083,0x353739,steel,0,-pi*.5)
          k.plane(xx,low+1.084,tableZ+.049,.112,.053,0xaaa7a0,steel,0,-pi*.5)
          k.box(xx+.23,low+1.064,tableZ+.025,.083,.012,.124,0xf4f0e5)
          for(let q=0;q<4;q++)
            k.plane(xx+.23,low+1.072,tableZ+.014+.014*q,.066-.004*q,.005,0x34383c,steel,0,-pi*.5)
        }
      }
    }
  }
  k.plane(cx,low+h*.5,front+.023,w-.102,h,0x334b58,m.glass)
  for(let j=0;j<=10;j++){
    const xx=cx+w*(j/10-.5)
    k.box(xx,low+h*.5,front+.046,.046,h,.054,0x788a8e,steel)
    for(let row=0;row<2;row++)
      k.box(xx,low+.755+row*2.246,front+.082,.113,.071,.041,aluminium,steel)
  }
  if(ground){
    const door=w*.2
    k.box(cx,2.79,front+.067,door,.069,.178,aluminium,steel)
    k.box(cx,2.955,front+.564,door+.26,.071,1.314,aluminium,steel)
    for(const side of [-1,1]){
      const x=cx+side*door*.497
      k.line(x,2.968,front+1.141,x,3.822,front+.069,.017,aluminium,steel)
      k.box(x,3.822,front+.073,.112,.098,.093,aluminium,steel)
      k.box(cx+side*door*.226,1.134,front+.143,.022,.88,.051,0xb7bab4,steel)
      k.box(cx+side*door*.25,1.43,front+.074,.027,2.77,.05,0x787b78,steel)
    }
  }
}

// The lit emblem should still have a metal return when the camera is
// directly under the glazing. Match the path baked in shop-campaigns.mjs.
function illuminatedEmblem(k,cx,near){
  if(near){
    if(!emblemShell){
      const apple=new T.Shape()
      apple.moveTo(0,54)
      apple.bezierCurveTo(23,64,46,78,68,57)
      apple.lineTo(81,43)
      apple.bezierCurveTo(48,23,46,-19,85,-35)
      apple.bezierCurveTo(82,-58,62,-88,47,-97)
      apple.bezierCurveTo(30,-108,18,-92,0,-93)
      apple.bezierCurveTo(-19,-92,-33,-109,-48,-98)
      apple.bezierCurveTo(-85,-69,-107,-8,-86,34)
      apple.bezierCurveTo(-67,71,-46,78,0,54)
      const leaf=new T.Shape()
      leaf.moveTo(-5,71)
      leaf.bezierCurveTo(-4,100,14,118,40,122)
      leaf.bezierCurveTo(38,98,24,72,-5,71)
      emblemShell=new T.ExtrudeGeometry([apple,leaf],{
        depth:.129,curveSegments:8,bevelThickness:.003,bevelSize:.49,bevelSegments:1
      })
    }
    k.addGeo(emblemShell,steel,charcoal,cx,8.965-3*3.162/266,2.324,6.054*1.05/506,3.162*1.05/266)
  }
  badge(k,7,cx,8.965,2.461,6.054,3.162,true)
}

function hysan(k,b,near){
  const w=b.width
  const tech=w*.556,cx=(w-tech)*.5
  const entry=w-tech,x=-tech*.5
  k.box(0,11.326,.62,w,13.76,1.242,0x878b88,steel)
  k.box(x,10.1,1.268,entry-.13,11.15,.123,0x2e302d,steel)
  badge(k,16,x,5.642,1.355,entry-.38,2.025)
  casework(k,x,11.145,1.6,entry-.48,8.682,.391,near)
  photo(k,3,x,11.145,1.632,entry-.48,8.682,1)
  k.box(x,4.494,1.688,entry,.158,3.231,0xb9ad8c,steel)
  k.box(cx,15.379,1.324,tech,5.6,.19,0xbac0c0,steel)
  for(let level=0;level<3;level++)techLevel(k,cx,tech,level,near)
  if(near)for(let j=0;j<=10;j++){
    const xx=cx+tech*(j/10-.5)
    k.box(xx,15.425,1.437,.013,5.61,.01,0x585854,steel)
  }
  k.box(cx,4.467,1.234,tech,.141,2.394,0x434747,steel)
  illuminatedEmblem(k,cx,near)
  if(!near)return
  for(let j=0;j<12;j++){
    const u=cx+tech*((j+.5)/12-.5)
    k.box(u,4.393,1.234,.018,.014,2.358,0x202423,steel)
    k.box(u+.351,4.376,1.97,.122,.039,.122,0x252729,steel)
    k.plane(u+.351,4.347,1.97,.09,.09,0xffefd3,shopMaterials().light,0,pi*.5)
  }
  k.box(cx,12.719,1.748,tech,.171,1.309,aluminium,steel)
  for(let row=0;row<3;row++){
    k.box(cx,13.98+row*1.38,1.439,tech,.012,.031,0x747472,steel)
  }
}

function landmark(k,b,near){
  const w=b.width
  k.box(0,8.46,.602,w-.08,8.11,1.282,0x8c8377)
  k.box(0,4.508,1.418,w-.12,.206,2.96,0x7e7668,steel)
  k.box(0,4.54,2.87,w,.098,.079,0xe4c488,steel)
  for(const t of intervals(b,'landmark')){
    const x=t.x
    if(t.kind===8){
      k.box(x,8.489,1.311,t.w-.047,7.896,.152,0x242628,glaze)
      // Place the name above the crowns of the street trees seen from the
      // opposite pavement. The lower bronze fins continue the entrance.
      k.box(x,10.721,1.418,t.w-.432,2.308,.069,bronze,steel)
      badge(k,17,x,10.721,1.462,t.w-.524,2.218)
      for(let j=0;j<5;j++){
        k.box(x,5.112+j*.937,1.43,t.w-.44,.052,.078,bronze,steel)
      }
      continue
    }
    const count=near?Math.floor(t.w/.315):4
    for(let j=0;j<count;j++){
      k.box(x+t.w*((j+.5)/count-.5),8.519,1.348,.071,7.715,.181,bronze,steel)
    }
    const id=({5:1,6:4,7:5,12:0,14:6,15:7})[t.panel]
    casework(k,x,8.526,1.626,t.w*.786,6.77,.234,near)
    photo(k,id,x,8.526,1.656,t.w*.786,6.77,3)
  }
  if(near)for(let i=0;i<28;i++)
    k.box(w*((i+.5)/28-.5),4.388,2.07,.159,.034,.149,0xffefc8,shopMaterials().light)
}

export function billboards(ctx){
  init()
  const root=new T.Group(),department=[]
  root.name='Advertising and retail landmarks'
  const near=ctx.lod===0
  for(const b of ctx.blocks){
    const site=flagship(ctx,b),ad=billboardSite(ctx,b)
    if(!site&&(!ad||ctx.lod===2))continue
    const k=wall(b)
    if(site&&ctx.lod<2)groundFascias(k,b,site,near)
    if(site==='sogo')department.push(b)
    else if(site==='sogo-east')sogoCorner(k,b,near)
    else if(site==='hysan')hysan(k,b,near)
    else if(site==='landmark')landmark(k,b,near)
    else if(ad)ordinary(k,ad,near)
    if(k.children.length)root.add(k)
  }
  sogo(root,ctx,department)
  return root.children.length?root:null
}
