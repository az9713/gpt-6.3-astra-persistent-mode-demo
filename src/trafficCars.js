import { Vehicle, trim, dark, chrome, white, glass, sides } from './trafficMesh.js'

const taxiRed = 0xbc1721
const silver = 0xd3d7dc
const fleet = [0x1d262c,0xf3f1ea,0x869099,0x374563,0x524e4f,0xc2c5c7]
const tyreRadius=.308
const axles=[-1.4,1.385]

// The lower edge of the sheet metal traces the two wheel arches. Specifying it
// separately leaves a narrow dark reveal behind each tyre, even at eye level.
export function body (m,c,van,profile) {
  const width = profile?.width??(van ? .896 : .848)
  const extent = profile?.extent??(van?2.42:2.302)
  const radius=profile?.radius??(van ? .345 : tyreRadius)
  const nose=profile?.nose??(van?-2.197:-1.079),boot=profile?.boot??(van?-.768:1.536)
  const stations=[nose,boot,-.98,.18,1.01]
  const endGaps=m.fine?[0,.018,.053,.091,.151,.223,.315,.442]:[0,.09,.24]
  for(const d of sides) for(const gap of endGaps)
    stations.push(d*(extent-gap))
  const wheels=profile?.axles??(van?[-1.46,1.5]:axles)
  const arch=radius+.047
  for(const z of wheels) {
    const n=m.fine?14:5
    stations.push(z-arch-.019,z+arch+.019)
    for(let i=0;i<=n;i++) stations.push(z-Math.cos(i*Math.PI/n)*arch)
  }
  stations.sort((a,b)=>a-b)
  const points=stations.map(z=>{
    const edge=Math.max(0,1-(extent-Math.abs(z))/.238)
    const w=width-.009*(z/extent)**4-.082*edge**2.4
    const dist=Math.min(...wheels.map(x=>Math.abs(z-x)))
    const bottom=dist<=arch+.001?radius+Math.sqrt(Math.max(0,arch*arch-dist*dist)):.175+.032*edge
    const belt=profile?profile.belt(z,edge):van?1.022-Math.max(0,-z-2.162)*.86:
      .906+z*.026-Math.max(0,-z-1)*.065-Math.max(0,z-1.82)*.069-.048*edge**3
    return {z,w,bottom,belt}
  })
  const shoulder=k=>k.w-.05
  const section=(k,d)=>{
    const {w,bottom, belt:y,z}=k
    const t=(y-bottom)
    if(!m.fine) return [[d*(w-.042),bottom,z],[d*w,bottom+t*.243,z],[d*w,y-.053,z],[d*shoulder(k),y,z]]
    return [
      [d*(w-.058),bottom,z], [d*(w-.021),bottom+.014,z],
      [d*(w-.009),bottom+t*.165,z], [d*(w-.003),bottom+t*.383,z],
      [d*(w+.001),bottom+t*.616,z], [d*w,y-.077,z],
      [d*(w-.005),y-.05,z], [d*(w-.013),y-.029,z],
      [d*(w-.026),y-.013,z], [d*shoulder(k),y,z]
    ]
  }
  const crown=k=>{
    const {belt,z}=k, w=shoulder(k)
    const height=.026*Math.min(1,(extent-Math.abs(z))*14)
    const samples=m.fine?[-1,-.934,-.72,-.48,-.19,0,.19,.48,.72,.934,1]:[-1,0,1]
    return samples.map(u=>[w*u,belt+height*(1-u*u),z])
  }
  // Keep the geometric normals outward. An inward normal flips shadow bias
  // under direct sun and produces crawling stripes across the bonnet.
  m.grid(points.filter(k=>k.z<=nose).map(crown),c,true)
  m.grid(points.filter(k=>k.z>=boot).map(crown),c,true)
  for(const d of sides) {
    m.grid(points.map(k=>section(k,d)),c,d<0)
    for(const z of wheels) {
      m.arch(d,width-.121,radius,z,arch+.017)
      m.tyre(d,width-.011,z,radius,van ? .23 : .192,false,profile?'alloy':'wheel')
      if(m.fine) {
        const ring=[]
        for(let i=0;i<=18;i++) {
          const a=Math.PI*i/18
          ring.push([arch+.001,arch+.009,arch+.017].map((r,k)=>
            [d*(width+(k===1 ? .007 : -.005)),radius+r*Math.sin(a),z+r*Math.cos(a)]))
        }
        m.grid(ring,c)
      }
    }
    const p=points[d===1?points.length-1:0]
    const left=section(p,-1),right=section(p,1)
    m.grid(left.map((v,i)=>[v,right[i]]),c,d<0)
    m.shell([[.294,width-.044,.108,.087,d*(extent-.073)],
      [.315,width-.002,.126,.101,d*(extent-.073)],[.347,width+.009,.129,.11,d*(extent-.073)],
      [.42,width+.006,.126,.101,d*(extent-.073)],[.466,width-.005,.118,.099,d*(extent-.073)],
      [.482,width-.026,.109,.092,d*(extent-.073)]],profile?c:van?0x383d40:trim,m.fine?4:2)
    m.shell([[.16,width-.154,.116,.101,d*(extent-.172)],
      [.201,width-.067,.155,.13,d*(extent-.132)],
      [.297,width-.029,.161,.143,d*(extent-.119)]],c,3)
    if(m.fine&&!profile) {
      m.end(d,0,.436,d*(extent+.056),width*1.77,.008,0x808684)
      for(const side of sides) {
        m.box(side*(width+.002),.386,d*(extent-.271),.017,.124,.394,trim)
        m.side(side,side*(width+.011),.434,d*(extent-.271),.386,.005,0x5f6568)
      }
    }
  }
  m.box(0,.262,0,width*1.34,.162,extent*1.858,dark)
  m.box(0,.299,0,width*1.865,.19,1.966,dark)
}

function tail (m,van,plate,taxi) {
  const z=van?2.424:2.306
  const wide=taxi ? .414 : .524
  // The cab's small two-row plate sits in a recessed chrome surround.
  if(taxi) {
    m.end(1,0,.642,z+.001,wide+.021,.253,dark)
    m.end(1,0,.642,z+.006,wide,.243,chrome)
    m.end(1,0,.642,z+.011,wide-.019,.216,0x686766)
    m.end(1,0,.635,z+.016,.323,.2,white,'taxiplate'+plate)
    m.box(0,.76,z+.022,wide,.026,.034,chrome)
    m.disc('z',0,.759,z+.044,.011,trim)
    m.end(1,0,.822,z+.006,.095,.073,white,'trimBadge')
    m.end(1,-.478,.801,z+.008,.225,.044,white,'fuel')
    m.end(1,.466,.801,z+.008,.249,.043,white,'model')
    m.end(1,-.434,.398,z+.058,.245,.14,white,'seats')
    m.end(1,.486,.388,z+.059,.117,.116,white,'hybrid')
    if(m.fine) {
      m.rod([0,.974,2.021],[0,1.032,2.021],.02,trim)
      m.rod([0,1.023,2.021],[0,1.524,2.047],.0045,trim)
      m.box(0,.992,1.301,.226,.064,.081,trim)
      m.end(1,0,.998,1.344,.171,.029,white,'stop')
      for(const d of sides) {
        m.rod([d*.644,.969,1.578],[d*.645,.944,2.154],.004,0x492222)
        m.rod([d*.645,.944,2.154],[d*.621,.889,2.299],.004,0x492222)
        m.end(1,d*.618,.696,z+.014,.007,.351,0x4c2424)
      }
    }
  } else {
    m.end(1,0,.641,z+.011,.529,.139,trim)
    m.end(1,0,.643,z+.014,.482,.124,white,'rear'+plate)
    m.end(1,0,.736,z+.017,.55,.022,chrome)
    m.disc('z',0,.794,z+.008,.032,chrome)
  }
  for(const d of sides) {
    const inside=wide/2+.014, outside=.729
    const width=outside-inside, mid=(outside+inside)*.5
    m.end(1,d*mid,.641,z+.006,width+.007,.218,trim)
    m.end(1,d*mid,.674,z+.014,width-.006,.139,white,'stop')
    m.end(1,d*mid,.576,z+.014,width-.006,.044,0xc5c1ae,'beam')
    m.end(1,d*.674,.676,z+.02,.099,.13,white,'turn')
    m.end(1,d*.611,.64,z+.023,.008,.212,0x372322)
    m.end(1,d*(inside+.093),.675,z+.019,.007,.137,0x552227)
    if(m.fine) {
      for(const [hLo,hHi,texture] of [[.549,.599,'beam'],[.603,.743,'stop']]) {
        const t=texture==='stop'?0xf85c38:0x989c9d
        const a=van ? .048 : 0
        const corner=[[.726,.015],[.785+a,.009],[.824+a,-.049],[.842+a,-.113],[.847+a,-.193]]
        for(let k=0;k<corner.length-1;k++){
          const [x1,p1]=corner[k],[x2,p2]=corner[k+1]
          m.quad([d*x1,hHi,z+p1],[d*x2,hHi,z+p2],[d*x2,hLo,z+p2],[d*x1,hLo,z+p1],t,texture)
        }
      }
    }
  }
  if(m.fine) {
    m.rod([-.512,.187,z-.231],[-.512,.156,z+.029],.034,0x6a6962,10)
    m.disc('z',-.512,.156,z+.031,.027,dark, 'white',10)
  }
}

function lighting (m,van,plate,taxi=false) {
  const z=van?2.425:2.307
  m.end(-1,0,.599,-z,.723,.229,chrome)
  m.end(-1,0,.599,-z-.004,.694,.208,white,'grille')
  m.end(-1,0,.252,-z-.042,.816,.092,white,'grille')
  if (m.fine) {
    m.disc('z',0,.602,-z-.008,.045,chrome)
    m.disc('z',0,.602,-z-.012,.037,trim)
    m.rod([-.032,.61,-z-.016],[.032,.61,-z-.016],.006,chrome)
    m.end(-1,0,.726,-z-.005,.713,.014,chrome)
  }
  for (const d of sides) {
    m.end(-1,d*.55,.605,-z,.375,.216,trim)
    m.end(-1,d*.546,.605,-z-.004,.345,.192,white,'beam')
    m.end(-1,d*.695,.603,-z-.009,.069,.188,0xffcf90,'beam')
    m.end(-1,d*.585,.253,-z-.042,.151,.075,trim)
    m.end(-1,d*.585,.253,-z-.046,.109,.043,0xcb8b29)
    if(m.fine) {
      const a=van ? .048 : 0
      const corner=[[.723,-.006],[.787+a,-.001],[.825+a,.047],[.844+a,.112],[.847+a,.176]]
      for(let i=0;i<corner.length-1;i++) {
        const [x1,p1]=corner[i],[x2,p2]=corner[i+1]
        m.quad([d*x1,.699,-z+p1],[d*x2,.699,-z+p2],[d*x2,.513,-z+p2],[d*x1,.513,-z+p1],0xd3c9ad,'beam')
      }
    }
  }
  m.end(-1,0,.374,-z-.058,.423,.118,white,'face'+plate)
  tail(m,van,plate,taxi)
}

function cabInterior (m,van) {
  const y=van ? .184 : 0, z=van?-.917 : 0
  const mid=van?-1.465:.222, depth=van?1.354:2.559
  m.box(0,.55+y,mid,1.608,.198,depth,0x20242a)
  m.box(0,.804+y,-.873+z,1.551,.21,.442,trim)
  m.box(0,.847+y,van?-.87 : 1.291,1.542,.153,van ? .252 : .478,dark)
  for(const d of sides) m.box(d*.783,.74+y,mid,.032,.279,depth,0x272c30)
  if (m.fine) {
    for(const d of sides) {
      for(const seat of van?[0]:[0,.86]){
        m.oval(d*.385,.869+y,.022+seat+z,.229,.273,.088,0x292b2e,8)
        m.oval(d*.385,1.127+y,.067+seat+z,.134,.097,.069,trim,8)
        m.rod([d*.385,1.05+y,.063+seat+z],[d*.385,1.16+y,.067+seat+z],.021,trim)
      }
    }
    m.passenger(.386,1.201+y,-.13+z,2,true)
    m.box(0,1.352+y,-.466+z,.218,.074,.043,trim)
    m.rod([0,1.356+y,-.466+z],[0,1.433+y,-.44+z],.012,trim)
    m.box(.052,.94+y,-.712+z,.191,.086,.076,trim)
    m.end(1,.052,.942+y,-.668+z,.128,.032,0x934e33)
    m.rod([.662,1.29+y,-.01+z],[.193,.762+y,-.284+z],.013,trim)
  }
}

export function mirror (m,d,x,y,z) {
  m.rod([d*(x-.126),y-.054,z],[d*(x+.018),y,z-.046],.033,trim)
  m.oval(d*x,y,z-.037,.098,.063,.064,0x272b2e)
  m.oval(d*x,y,z-.006,.085,.051,.039,0x77838c)
}

export function hireSign(m,x,y,z) {
  // The light box has an opaque back for views through the side and rear
  // windows, and a short foot fixed to the top of the dashboard.
  m.box(x,y,z+.015,.204,.103,.023,trim)
  m.box(x,y-.076,z+.014,.113,.062,.041,trim)
  m.end(-1,x,y,z,.193,.09,white,'hire')
}

// Nominal 4.695 × 1.695 × 1.515 m, 2.785 m wheelbase.
export function sedan (materials,lod,taxi,variant) {
  const m=new Vehicle(materials,lod)
  const c=taxi?taxiRed:fleet[variant%fleet.length]
  const top=taxi?silver:c
  body(m,c,false)
  lighting(m,false,variant%8,taxi)
  cabInterior(m,false)
  m.shell([[1.394,.696,.841,.081,.311],[1.419,.704,.849,.092,.311],[1.444,.691,.836,.101,.31],
    [1.469,.657,.797,.166,.31],[1.495,.586,.722,.216,.308],[1.507,.491,.618,.227,.302],
    [1.515,.341,.461,.222,.295]],top,m.fine?4:1)
  for(const d of sides) {
    const x=d*.814
    const edge=(z,t,out=0)=>[d*(.804-t*.129+out),.898+t*.523+z*.023*(1-t),z]
    // Three glass panels with the high-silver B-pillar and black weatherstrips.
    for(const [a,b,f,g] of [[-1.03,.11,-.471,.116],[.184,.987,.185,.876],[1.012,1.309,.898,1.012]]) {
      m.glazing.quad(edge(f,1),edge(g,1),edge(b,0),edge(a,0),glass)
      if (m.fine) {
        m.rod(edge(a,0,.005),edge(f,1,.005),.011,dark)
        m.rod(edge(b,0,.005),edge(g,1,.005),.011,dark)
      }
    }
    m.quad(edge(.109,1),edge(.188,1),edge(.188,0),edge(.106,0),top)
    m.quad(edge(1,1),edge(1.112,1),edge(1.535,0),edge(1.296,0),top)
    m.quad(edge(-.513,1),edge(-.465,1),edge(-1.019,0),edge(-1.094,0),top)
    m.rod(edge(-1.087,0),edge(1.534,0),.016,chrome)
    m.rod(edge(-.48,1),edge(1.047,1),.018,top)
    m.side(d,d*.851,.465,0,2.007,.087,trim)
    m.side(d,d*.854,.501,0,2.003,.007,chrome)
    if (taxi) {
      m.side(d,d*.853,.647,.486,.314,.278,white,'taxi')
      m.side(d,d*.853,.656,-.928,.095,.107,white,'hybrid')
    }
    if (m.fine) {
      for(const z of [-1.011,.144,1.02]) m.side(d,d*.851,.56,z,.007,.629,0x492e30)
      for(const z of [.021,.905]) {
        m.box(x+d*.037,.772,z,.018,.049,.143,trim)
        m.side(d,d*.862,.784,z,.129,.022,chrome)
      }
      mirror(m,d,.889,.955,-.942)
      m.rod([d*.65,.887,-1.13],[d*.609,.779,-2.212],.004,0x3e3838)
      m.box(d*.734,.159,1.72,.192,.157,.024,trim)
    }
  }
  const u=m.fine?[-1,-.93,-.8,-.6,-.33,0,.33,.6,.8,.93,1]:[-1,0,1]
  m.glazing.grid([0,.5,1].map(t=>u.map(p=>[p*(.806-.13*t),.867+t*.557,
    -1.083+t*.578-(1-p*p)*(.025+.025*Math.sin(Math.PI*t))])),glass)
  m.glazing.grid([0,.5,1].map(t=>u.map(p=>[p*(.805-.131*t),.936+t*.487,
    1.535-t*.425+(1-p*p)*(.019+.026*Math.sin(Math.PI*t))])),glass)
  if(m.fine) {
    for(const d of sides) {
      m.rod([d*.692,1.425,-.505],[d*.801,.883,-1.073],.032,top)
      m.rod([d*.669,1.415,1.113],[d*.793,.936,1.532],.033,top)
      m.rod([d*.314-.254,.924,-1.069],[d*.314+.257,.943,-1.053],.01,trim)
    }
    for(let i=0;i<6;i++) m.rod([-.62,1.008+i*.057,1.486-i*.051],[.62,1.008+i*.057,1.486-i*.051],.002,0x645a48,3)
  }
  if (taxi) {
    m.box(0,1.53,.043,.534,.035,.239,trim)
    m.shell([[1.536,.259,.116,.029,.043],[1.68,.232,.087,.025,.043],[1.697,.208,.073,.022,.043]],0xf7f7ed,2)
    for(const d of sides) {
      m.quad([-d*.231,1.68,.043+d*.091],[d*.231,1.68,.043+d*.091],
        [d*.25,1.54,.043+d*.12],[-d*.25,1.54,.043+d*.12],white,'roof')
      m.quad([d*.235,1.678,.043+d*.064],[d*.235,1.678,.043-d*.064],
        [d*.262,1.543,.043-d*.086],[d*.262,1.543,.043+d*.086],white,'roofEnd')
    }
    hireSign(m,-.54,.996,-.893)
    m.end(-1,.57,.385,-2.359,.147,.099,white,'seats')
  }
  return m.build(taxi?'Urban taxi':'Saloon',1.695,4.695)
}

export function van (materials,lod,variant) {
  const m=new Vehicle(materials,lod)
  const c=variant?0xcad4d8:0xe9e7df
  body(m,c,true)
  lighting(m,true,(variant+3)%8)
  cabInterior(m,true)
  m.shell([[.988,.891,1.621,.092,.788],[1.791,.852,1.62,.12,.772],[2.049,.801,1.597,.175,.73]],c,3)
  m.shell([[1.999,.811,2.036,.149,.311],[2.078,.8,1.995,.177,.317],[2.115,.658,1.891,.245,.319]],c,2)
  m.glazing.quad([.765,1.998,-1.737],[-.765,1.998,-1.737],[-.851,1.024,-2.22],[.851,1.024,-2.22],glass)
  for(const d of sides) {
    m.glazing.quad([d*.816,1.99,-1.744],[d*.853,1.987,-.789],[d*.88,1.049,-.795],[d*.862,1.047,-2.199],glass)
    m.rod([d*.861,1.035,-2.192],[d*.779,2.003,-1.718],.052,c,7,true)
    m.rod([d*.849,2.016,-1.734],[d*.847,2.016,-.76],.044,c,7,true)
    m.rod([d*.868,1.039,-.791],[d*.833,2.033,-.789],.046,c)
    m.rod([d*.862,1.051,-2.209],[d*.891,1.053,-.767],.044,c)
    m.quad([d*.86,1.746,d*1.11+.758],[d*.86,1.746,-d*1.11+.758],
      [d*.89,1.147,-d*1.11+.758],[d*.89,1.147,d*1.11+.758],white,variant?'vanfood':'vanlogo')
    m.side(d,d*.899,.464,.02,2.116,.047,trim)
    m.side(d,d*.899,.876,1.036,2.424,.034,trim)
    if (m.fine) {
      mirror(m,d,.983,1.208,-2.046)
      m.rod([d*.896,.247,-.782],[d*.89,1.03,-.782],.006,trim)
      m.rod([d*.896,.259,1.028],[d*.86,1.967,1.028],.005,trim)
      m.box(d*.904,.916,-.924,.023,.039,.168,trim)
      m.box(d*.904,.916,-.597,.023,.039,.168,trim)
      m.rod([d*.378-.281,1.114,-2.182],[d*.378+.28,1.155,-2.162],.014,trim)
    }
    m.end(1,d*.697,.966,2.433,.123,.302,white,'stop')
  }
  m.end(1,0,1.474,2.411,1.394,.696,trim)
  m.end(1,0,1.476,2.417,1.33,.626,0x35434b)
  m.end(1,0,1.912,2.373,.342,.041,white,'stop')
  return m.build('Delivery van',1.792,4.962)
}
