import { Vehicle, trim, dark, chrome, white, glass, sides } from './trafficMesh.js'
import { body, mirror, hireSign } from './trafficCars.js'
import { profiles, finishColor } from './trafficProfiles.js'

function front (m,p,c,kind,plate) {
  const {extent:e,width:w}=p
  const hybrid=kind==='hybrid', mpv=kind==='mpv'
  const z=-e-.061
  const top=p.belt(-e,1)-.031
  const grillTop=mpv ? .506 : .381
  const grillLow=mpv ? .344 : .307
  const start=mpv ? .226 : hybrid ? .275 : .206
  const end=mpv?top-.022:hybrid?top-.029:.456
  m.quad([grillTop, end,z],[-grillTop,end,z],[-grillLow,start,z],[grillLow,start,z],white,
    mpv||hybrid?'chromeGrille':'grille')
  if(!mpv&&!hybrid) {
    m.end(-1,0,top-.046,z+.046,.771,.082,trim)
    m.end(-1,0,top-.082,z+.044,.785,.012,chrome)
  }
  m.end(-1,0,end+.012,z-.004,grillTop*2,.025,chrome)
  m.end(-1,0,hybrid ? .462 : .421,z-.008,.482,.123,white,'face'+plate)
  m.disc('z',0,mpv?end-.112:top-.069,z-.008,.051,chrome)
  m.disc('z',0,mpv?end-.112:top-.069,z-.013,.04,0x1c2d3d)
  if(m.fine) {
    m.rod([-.024,mpv?end-.112:top-.069,z-.019],[.024,mpv?end-.112:top-.069,z-.019],.008,chrome)
    m.end(-1,0,.199,z+.004,w*1.42,.029,trim)
  }
  for(const d of sides) {
    const outside=w-.099, l=hybrid ? .169 : .119, inner=mpv ? .465 : .346
    m.rod([d*grillTop,end,z],[d*grillLow,start,z],.013,chrome)
    const line=[
      [inner,top-.027,z+.044,l],
      [outside,top-.012,-e-.009,l],
      [w-.044,top-.006,-e+.012,l*.96],
      [w-.017,top+.006,-e+.063,l*.81],
      [w-.003,top+.027,-e+.18,l*.57],
      [w,top+.036,-e+.358,l*.18]
    ]
    for(let i=0;i<line.length-1;i++) {
      const [x,y,a,h]=line[i], [u,v,b,k]=line[i+1]
      m.quad([d*x,y,a],[d*u,v,b],[d*u,v-k,b],[d*x,y-h,a],mpv?0x959da7:0xc2ccd1,'beam')
      m.rod([d*x,y-h,a-.004],[d*u,v-k,b-.004],.009,white)
      m.rod([d*x,y+.006,a],[d*u,v+.006,b],.01,trim)
    }
    if(hybrid) {
      if(d===-1)m.end(-1,d*.572,.539,z+.009,.198,.124,white,'seats')
      m.disc('z',d*.598,.365,z+.004,.054,trim)
      m.disc('z',d*.598,.365,z+.001,.041,0xced6df,'beam')
      m.rod([d*(w-.11),p.belt(-1.778)-.013,-1.778],[d*(w+.008),1.01,-1.811],.031,trim)
      mirror(m,d,w+.029,1.032,-1.778)
      m.oval(d*(w+.029),1.058,-1.815,.097,.048,.064,chrome)
    } else {
      const x=w-.231
      const y=mpv ? .583 : .453
      m.quad([d*(x-.061),y,z-.005],[d*(x+.026),y-.024,z-.004],
        [d*(x+.098),.256,z+.002],[d*(x+.034),.242,z-.008],trim)
      m.rod([d*(x-.06),y,z-.011],[d*(x+.034),.242,z-.013],.011,0x90999a)
      mirror(m,d,w+.038,p.belt(p.nose)+.092,p.nose+.367)
      m.oval(d*(w+.038),p.belt(p.nose)+.114,p.nose+.326,.098,.054,.065,c)
    }
    if(m.fine) {
      const x=d*(w-.203)
      m.rod([x,top+.071,-e+.147],[x,p.belt(p.nose)+.015,p.nose],.004,0x363b40)
    }
  }
}

function hatch (m,p,kind,plate) {
  const {extent:e,width:w,lampX,lampY,lampW,lampH}=p
  const z=e+.011, hybrid=kind==='hybrid', mpv=kind==='mpv'
  const plateY=hybrid ? .716 : mpv ? .793 : .63
  m.end(1,0,plateY,z,.521,.154,0x303436)
  m.end(1,0,plateY,z+.006,.457,.126,white,'rear'+plate)
  m.end(1,0,plateY+.1,z+.014,.596,.036,chrome)
  m.disc('z',0,plateY+.159,z+.01,.037,0x81898b)
  m.end(1,0,.27,z+.046,w*1.62,.073,trim)
  for(const d of sides) {
    if(hybrid) {
      m.end(1,d*.662,.803,z+.007,.171,.327,trim)
      m.end(1,d*.662,.716,z+.009,.155,.065,0xcad4db,'beam')
      m.end(1,d*.662,.926,z+.012,.155,.068,white,'turn')
      m.side(d,d*(w+.002),.88,e-.228,.283,.126,white,'stop')
      if(d===1)m.end(1,d*.491,.57,z+.004,.111,.114,white,'hybrid')
    } else {
      const y=lampY
      m.end(1,d*.538,y,z,.475,.124,trim)
      m.end(1,d*.538,y,z+.006,.46,.09,white,'stop')
      m.end(1,d*.6,y-.034,z+.018,.283,.016,0xdde6ec,'beam')
      const tail=[[.762,z+.01,.058,-.044],[w-.055,z+.004,.059,-.045],
        [w-.021,z-.043,.065,-.041],[w-.004,z-.109,.081,-.033],
        [w+.002,z-.217,.089,.006],[w+.003,z-.379,.11,.073]]
      for(let i=0;i<tail.length-1;i++) {
        const [x1,z1,a,b]=tail[i],[x2,z2,l,h]=tail[i+1]
        m.quad([d*x1,y+a,z1],[d*x2,y+l,z2],[d*x2,y+h,z2],[d*x1,y+b,z1],white,'stop')
      }
      m.end(1,d*.677,.369,z+.048,.177,.027,white,'stop')
    }
    m.end(1,d*lampX,lampY,z+.025,lampW,lampH,white,'stop')
    if(m.fine) {
      m.rod([d*.634,.474,z],[d*.654,lampY-.088,z],.004,trim)
      m.disc('z',d*.437,.391,z+.046,.008,0x4c5358,'white',8)
    }
  }
  if (mpv||hybrid) {
    m.box(0,p.height-.092,p.back+.026,w*1.552,.052,.221,trim)
    m.end(1,0,p.height-.094,p.back+.14,.428,.032,white,'stop')
    m.rod([.03,p.belt(p.boot)+.06,p.boot+.015],[-.47,p.belt(p.boot)+.136,p.boot+.004],.015,trim)
  }
}

function interior (m,p,kind) {
  const {nose,boot,width:w,height:h}=p
  const y=p.belt(nose), z=nose+.687
  m.box(0,.543,(nose+boot)/2,2*w-.141,.131,boot-nose,trim)
  m.box(0,y-.063,nose+.206,2*w-.103,.194,.476,0x262c30)
  m.box(0,p.belt(boot)-.099,boot-.222,2*w-.137,.213,.496,dark)
  for(const d of sides) {
    m.box(d*(w-.073),.76,(nose+boot)/2,.055,.365,boot-nose,trim)
    if(m.fine) {
      for(const where of kind==='mpv'?[z+.23,z+1.253,z+2.294]:[z+.212,z+1.255]) {
        m.oval(d*.439,y-.012,where,.233,.311,.124,0x242a2d)
        m.oval(d*.439,y+.301,where,.142,.125,.095,0x242a2d)
      }
    }
  }
  if(m.fine) {
    m.passenger(.421,Math.min(h-.267,y+.338),z,1,true)
    m.box(0,h-.197,p.front+.026,.257,.072,.045,trim)
    m.rod([0,h-.197,p.front+.026],[0,h-.114,p.front+.026],.013,trim)
    m.box(.07,y+.045,nose+.277,.193,.114,.068,trim)
  }
}

function urbanLivery (m,p) {
  const y=p.height
  m.box(0,y+.018,.064,.514,.035,.222,trim)
  m.shell([[y+.031,.251,.109,.029,.064],[y+.159,.224,.087,.025,.064],[y+.174,.201,.072,.016,.064]],0xf7f7ed,2)
  for(const d of sides) {
    m.quad([-d*.22,y+.157,.064+d*.092],[d*.22,y+.157,.064+d*.092],
      [d*.244,y+.033,.064+d*.114],[-d*.244,y+.033,.064+d*.114],white,'roof')
    m.quad([d*.228,y+.157,.064+d*.06],[d*.228,y+.157,.064-d*.06],
      [d*.255,y+.035,.064-d*.08],[d*.255,y+.035,.064+d*.08],white,'roofEnd')
    m.side(d,d*(p.width+.005),.644,.433,.291,.253,white,'taxi')
    m.side(d,d*(p.width+.006),.802,-.891,.106,.119,white,'hybrid')
    m.side(d,d*(p.width+.006),.825,1.41,.715,.027,trim)
  }
  hireSign(m,-.52,p.belt(p.nose)+.096,p.nose+.155)
}

export function modern (materials,lod,kind,variant) {
  const m=new Vehicle(materials,lod)
  const p=profiles[kind]
  const {width:w,height:h,nose,boot,front:f,back:b}=p
  const hybrid=kind==='hybrid', mpv=kind==='mpv', saloon=kind==='saloon'
  const c=finishColor(kind,variant), top=hybrid?0xd3d7db:c
  const y=h-(hybrid ? .149 : .119), roof=w-(saloon ? .19 : .124)
  const length=(b-f)/2, centre=(b+f)/2
  const plate=(variant+(hybrid?4:mpv?5:1))%8
  body(m,c,false,p)
  front(m,p,c,kind,plate)
  hatch(m,p,kind,plate)
  interior(m,p,kind)
  m.shell([[y-.021,roof+.018,length+.083,.098,centre],
    [y+.029,roof+.01,length+.047,.111,centre],
    [y+.081,roof-.056,length-.013,.163,centre],
    [h-.016,roof-.142,length-.129,.195,centre],
    [h,roof-.312,length-.278,.207,centre]],top,m.fine?4:2)
  const samples=m.fine?[-1,-.95,-.793,-.46,0,.46,.793,.95,1]:[-1,0,1]
  for(const d of sides) {
    const a=d<0?nose:boot, end=d<0?f:b
    m.glazing.grid([0,.51,1].map(t=>samples.map(k=>[
      ((w-.049)*(1-t)+roof*t)*k, p.belt(a)*(1-t)+y*t,
      a*(1-t)+end*t+d*(1-k*k)*(.041+.031*Math.sin(t*Math.PI))
    ])),d<0?glass:0x263030)
    const base=d*(w-.047), upper=d*roof
    const edge=(z,t)=>[base*(1-t)+upper*t,p.belt(z)*(1-t)+y*t,z]
    const split=mpv?-.181:.023
    const divider=mpv?1.01:.973
    const rearTop=saloon ? .815 : divider+.018
    const lastBase=boot-(saloon ? .32 : .166)
    const lastTop=b-(saloon ? .092 : .119)
    for(const [a,e,j,k,shade] of [
      [nose,split,f,split+.029,glass],
      [split,divider,split+.029,rearTop,0x233038],
      [divider,lastBase,rearTop,lastTop,0x1e2c31]
    ]) {
      m.glazing.quad(edge(j,1),edge(k,1),edge(e,0),edge(a,0),shade)
      m.rod(edge(a,0),edge(j,1),.034,trim)
      m.rod(edge(e,0),edge(k,1),.034,trim)
    }
    m.quad(edge(lastTop,1),edge(b,1),edge(boot,0),edge(lastBase,0),hybrid?top:mpv?trim:c)
    m.rod(edge(nose,0),edge(f,1),.048,top,7,true)
    m.rod(edge(boot,0),edge(b,1),.047,mpv?trim:top,7,true)
    m.rod(edge(nose,0),edge(boot,0),.018,chrome)
    m.rod(edge(f,1),edge(b,1),.024,trim)
    if(hybrid)m.rod(edge(split,0),edge(split+.029,1),.04,top)
    m.side(d,d*(w-.005),.227,.011,1.865,.033,chrome)
    if(m.fine) {
      for(const z of [nose+.271,split,divider]) {
        m.side(d,d*(w+.004),.581,z,.006,.675,0x30373b)
      }
      for(const z of [split-.152,mpv||hybrid?split+.14:divider-.167]) {
        m.oval(d*(w+.012),.812,z,.018,.025,.091,trim)
        m.rod([d*(w+.028),.815,z-.068],[d*(w+.028),.815,z+.068],.014,chrome)
      }
      m.rod([d*.312-.229,p.belt(nose)+.053,nose-.024],[d*.312+.217,p.belt(nose)+.068,nose+.01],.011,trim)
    }
  }
  if(hybrid)urbanLivery(m,p)
  return m.build(hybrid?'Hybrid taxi':mpv?'Executive MPV':'Fastback',w*2,p.extent*2+.122)
}
