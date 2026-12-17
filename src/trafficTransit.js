import { Vehicle, trim, dark, chrome, white, glass, sides } from './trafficMesh.js'
import { tramBodyScale } from './trafficFlow.js'

export const tramColors = [0x045443,0x1177a8,0xf4ca55,0xf4ece0,0x93223e]
export const busDisplay = (variant,east) => (variant%2?'bus10':'bus')+(east?'east':'west')
const busYellow = 0xffcf25
const busBlue = 0x1263af
const busRed = 0xe12a36
const rail = 0xdbb537
const timber = 0x825235
const busGates = [-5.02,-.277]
const busFlanks = [[-4.427,-.872],[.317,5.816]]

function cabin (m,bus,variant) {
  const length = bus?5.81:4.29
  const width = bus?1.188:.957
  const lower = bus?1.626:1.798
  const upper = bus?3.512:3.687
  if (m.far) {
    m.box(0,lower,0,width*1.79,.83,length*1.92,0x2d3639)
    m.box(0,upper,0,width*1.79,.83,length*1.92,0x283238)
    return
  }
  for (const row of [0,1]) {
    const y = row?upper:lower
    const count = bus?13:10
    for(const d of sides) {
      const x = d*(width-.262)
      const seatColor = bus?0x4a384d:0x534032
      for(let i=0;i<count;i++) {
        if (!row && (i<=1 || (!bus && i>7) || (bus && d===-1 && [4,5,6].includes(i)))) continue
        const z = -length+.416+i*(2*length-.892)/(count-1)
        const seed = Math.abs(i*11+row*19+d*7+variant*29)
        if (m.fine) {
          m.box(x,y-.28,z+.186,.42,.528,.067,seatColor)
          m.rod([x-.18,y-.031,z+.178],[x+.18,y-.031,z+.178],.021,bus?rail:timber)
          if (seed%7<=2 || (row&&i===0&&d===1)) m.passenger(x,y-.05+(seed%3)*.024,z,seed%6)
        } else if (seed%7<=2) {
          m.oval(x,y-.13,z,.152,.214,.133,0x373537,4)
        }
      }
      if (m.fine) {
        for(let z=-length+1.1;z<length-.42;z+=1.74) {
          const top=row?(bus?4.164:4.105):(bus?2.289:2.212)
          const bottom=row?y-.67 : bus ? .476 : .524
          m.rod([d*.604,bottom,z],[d*.604,top,z],.014,bus?rail:chrome)
        }
      }
    }
    // Dark linings keep the off-white exterior shell from shining through
    // the cabin. The rails and straps have a ceiling to terminate against.
    const floor=row?(bus?3.045:3.292):(bus?1.1:1.426)
    const ceiling=row?(bus?4.164:4.105):(bus?2.289:2.212)
    if(row||!m.fine)m.box(0,floor,0,width*1.971,.012,length*1.982,0x252a2c)
    m.box(0,ceiling,0,width*1.971,.012,length*1.976,bus?0x393d44:0x514638)
    if(m.fine)for(const d of sides) {
      m.box(d*.606,ceiling-.021,0,.032,.025,length*1.873,bus?0x9c8750:0x555555)
      m.box(d*.835,ceiling-.014,0,.056,.015,length*1.877,0xaaa896)
    }
  }
  const driverX = bus ? .626 : 0
  const driverZ = -length+.391
  if(bus) {
    m.box(.605,1.142,-5.71,1.021,.386,.277,0x9398b1)
    m.box(.606,1.348,-5.731,1.038,.044,.224,0x686f87)
    m.box(.612,1.386,-5.664,.542,.059,.091,dark)
    m.box(.597,1.123,-4.989,1.22,1.343,.068,0x31383f)
    m.box(-.89,1.279,-5.666,.178,.267,.168,trim)
    if(m.fine) {
      m.box(0,.477,0,2.385,.049,11.491,0x34373d)
      m.box(.845,.784,0,.659,.631,11.477,0x2b3034)
      for(const [a,b] of busFlanks)m.box(-.844,.781,(a+b)/2,.655,.622,b-a,0x30353c)
      m.box(.286,.744,-5.396,.571,.589,.918,0x4e5058)
      m.box(-.889,.829,-5.653,.098,.749,.098,trim)
      m.box(-.072,.787,-5.001,.17,.621,.173,0x545759)
      m.box(.913,1.253,-5.86,.162,.065,.021,trim)
      m.end(-1,.926,1.257,-5.873,.113,.037,0xdde3e2)
      m.end(-1,-.89,1.28,-5.756,.103,.172,white,'inspection')
      m.rod([.042,.881,-5.655],[.042,1.275,-5.655],.017,rail)
      m.rod([.042,1.275,-5.655],[.042,1.275,-5.103],.017,rail)
      m.rod([.042,.72,-5.103],[.042,2.354,-5.103],.016,rail)
      m.rod([.042,2.249,-5.103],[-.847,2.249,-5.103],.012,rail)
      m.box(-.072,1.199,-5.001,.247,.372,.193,0x66362a)
      m.box(-.072,1.379,-4.989,.223,.12,.173,0x314054)
      for(const x of [-.24,-.46,-.68]) {
        m.rod([x,2.246,-5.103],[x,2.118,-5.103],.012,rail)
        m.rod([x,2.118,-5.103],[x-.066,2.023,-5.103],.013,rail)
        m.rod([x,2.118,-5.103],[x+.066,2.023,-5.103],.013,rail)
        m.rod([x-.066,2.023,-5.103],[x+.066,2.023,-5.103],.013,rail)
      }
    }
  } else {
    m.box(driverX+.092,.924,driverZ-.405,.896,.808,.229,trim)
    m.box(driverX+.092,1.329,driverZ-.405,.943,.083,.242,0x504236)
    if(m.fine) {
      // The open front gate exposes the motorman's whole workstation.
      m.box(0,.675,driverZ-.206,.558,.055,.331,0x434645)
      m.box(0,1.191,driverZ+.053,.449,.119,.392,0x373539)
      m.rod([0,.528,driverZ+.063],[0,1.173,driverZ+.063],.062,0x57565a,9)
      m.rod([0,.528,driverZ+.063],[0,.575,driverZ+.063],.185,0x414044,12,true)
      m.rod([0,1.207,driverZ+.224],[0,1.457,driverZ+.224],.035,0x444342)
      for(const d of sides) {
        const hip=[d*.096,1.311,driverZ-.013]
        const knee=[d*.126,1.24,driverZ-.237]
        const ankle=[d*.143,.806,driverZ-.191]
        m.rod(hip,knee,.093,0x262737,8,true)
        m.oval(knee[0],knee[1],knee[2],.084,.081,.085,0x282937,7)
        m.rod(knee,ankle,.071,0x222436,7,true)
        m.oval(ankle[0],.761,ankle[2]-.051,.078,.071,.135,0x222126,8)
        m.rod([d*.122,1.336,driverZ-.359],[d*.122,1.476,driverZ-.331],.017,chrome)
        m.oval(d*.122,1.461,driverZ-.33,.037,.034,.039,dark,6)
      }
      m.box(.345,1.405,driverZ-.354,.147,.092,.093,dark)
      m.end(1,.345,1.406,driverZ-.305,.111,.056,0x75a67c)
    }
  }
  m.box(driverX,lower-.262,driverZ+.168,.432,.478,.105,trim)
  m.passenger(driverX,lower,driverZ,2,bus?true:'tram')
}

function tramDoors (m,c) {
  const leaves=[]
  // Westbound cars have the island on their left. Reversing the complete
  // model also places the entrance correctly for eastbound cars.
  if(m.fine) {
    for(const [a,b] of [[-4.31,-4.114],[-3.032,3.019],[4.101,4.31]]) {
      m.side(-1,-.996,.906,(a+b)/2,b-a,1.03,c)
    }
    m.box(.109,.508,0,1.639,.052,8.665,0x393636)
    for(let j=-11;j<=11;j++)m.box(.108,.535,j*.365,1.618,.002,.006,0x292626)
    for(const d of sides) {
      m.box(d*.721,1.103,0,.449,.623,5.958,0x372d25)
      m.box(d*.696,.67,0,.427,.367,5.934,0x42382d)
    }
  }
  for(const z of [-3.573,3.56]) {
    if(!m.fine) {
      m.side(-1,-1.002,1.268,z,1.062,1.812,trim)
      for (const d of sides) m.side(-1,-1.006,1.505,z+d*.266,.446,1.139,0x243238)
      continue
    }
    m.box(-.716,.399,z,.522,.06,1.053,0x6d6862)
    m.box(-.952,.431,z,.043,.012,1.051,0xffc547)
    m.box(-.722,.453,z,.317,.084,1.047,0x3e3733)
    m.box(-.855,.499,z,.041,.009,1.047,0xeec351)
    m.box(-.694,.537,z,.023,.007,1.047,0xdbbc58)
    m.box(-.996,2.155,z,.034,.114,1.089,trim)
    m.side(-1,-1.016,2.151,z,.336,.104,white,z>0?'board':'exit')
    m.box(-.647,1.333,z-Math.sign(z)*.574,.625,1.632,.061,0x413934)
    m.rod([-.378,.507,z-.437],[-.378,2.19,z-.437],.019,rail)
    if(z>0) {
      // Pivoting rear barrier and metal guide rails at the boarding steps.
      m.rod([-.341,.534,z],[-.341,1.394,z],.041,0x747773,8,true)
      for(const h of [1.02,1.247,1.357])for(const d of sides) {
        m.rod([-.34,h,z],[-.341,h,z+d*.356],.013,chrome)
      }
      m.rod([-.34,.81,z-.342],[-.341,1.359,z-.342],.014,chrome)
      m.rod([-.34,.81,z+.342],[-.341,1.359,z+.342],.014,chrome)
    } else {
      m.box(-.299,1.022,z+.286,.204,.999,.194,0x646460)
      m.box(-.302,1.513,z+.286,.227,.126,.203,0x724331)
      m.side(-1,-.418,1.517,z+.286,.106,.062,white,'reader')
      m.side(-1,-.403,1.21,z+.286,.161,.229,white,'fare')
      m.box(-.42,1.466,z+.286,.022,.011,.174,0xdfac36)
    }
    for(const d of sides) {
      // Each pivot is local to its jamb, so both leaves fold into the tram.
      m.box(-.986,1.301,z+d*.54,.052,1.831,.048,trim)
      const leaf=new Vehicle(m.materials,0)
      const p=-d*.26
      leaf.box(0,.742,p,.045,.405,.512,c)
      leaf.box(0,2.035,p,.045,.136,.512,c)
      for(const j of sides) {
        leaf.box(0,1.451,p+j*.233,.043,1.033,.051,c)
        leaf.side(-1,-.026,1.451,p+j*.204,.019,.995,trim)
      }
      leaf.box(0,1.438,p,.04,.042,.441,c)
      leaf.glazing.side(-1,-.018,1.455,p,.418,1.026,0x3a464a)
      leaf.rod([-.032,.778,p-.202*d],[-.032,1.797,p-.202*d],.012,chrome)
      leaf.side(-1,-.024,.586,p,.459,.041,0xe9c450)
      const pair=leaf.build('Tram door leaf',0,0)
      pair.userData.swing=-d
      pair.position.set(-.982,0,z+d*.521)
      leaves.push(pair)
    }
  }
  return leaves
}

export function tram (materials,lod,variant,east) {
  const m=new Vehicle(materials,lod)
  const c=tramColors[variant], classic=variant===0
  const frame=classic?timber:0x283239
  const display=east?'trameast':'tramwest'
  const id='no'+variant
  // Narrow gauge two-axle truck and sacrificial fenders.
  m.box(0,.317,0,1.584,.277,6.73,dark)
  for(const d of sides) {
    for(const axle of [-1.3,1.3]) m.tyre(d,.594/tramBodyScale,axle,.341,.121/tramBodyScale,true)
    m.box(d*.69,.313,0,.109,.264,3.13,0x383c3b)
    if (m.fine) {
      for(let i=0;i<3;i++) m.box(d*.772,.229+i*.042,0,.075,.021,2.508,trim)
      for(const z of [-1.31,1.31]) m.disc('x',d*.751,.31,z,.09,0x717471)
    }
  }
  m.shell([[.259,.916,4.392,.195],[.392,.997,4.473,.166]],dark,2)
  m.shell([[.391,.996,4.467,.157],[1.421,.996,4.467,.157]],c,m.fine?4:2,m.fine)
  m.shell([[2.216,.995,4.472,.15],[2.301,1.012,4.502,.172],[3.239,1.012,4.502,.172],[3.287,.996,4.471,.15]],c,3)
  m.shell([[4.109,.997,4.476,.158],[4.316,.998,4.481,.163],[4.347,1.019,4.507,.184],
    [4.408,.974,4.447,.212],[4.464,.759,4.236,.252],[4.488,.431,4.031,.284]],[c,dark,0x435052,0x555f60,0x737f7d],2)
  m.box(0,4.54,0,.726,.123,2.432,0x51595d)
  m.box(0,4.646,-.121,.282,.152,.638,dark)
  // Contact shoe at world y = 5.55. Road datum is -0.15.
  m.rod([0,4.69,-.341],[0,5.665,3.379],.027,trim,8)
  m.rod([0,5.659,3.285],[0,5.669,3.46],.036,dark,8)
  if (m.fine) for (const d of sides) {
    m.rod([d*.114,4.714,-.343],[d*.043,4.898,.406],.023,chrome)
    m.rod([0,5.597,3.225],[d*.325,4.407,4.222],.009,0x54595c)
  }
  cabin(m,false,variant)
  for(const d of sides) {
    // Thirteen sliding sash windows on each deck, with varied openings.
    for(const [base,height] of [[1.421,.795],[3.287,.822]]) {
      const step=8.648/13
      const mid=base+height/2
      for(let k=0;k<13;k++) {
        const z=-4.324+(k+.5)*step
        if(d===-1 && base<2 && (k<2||k>10)) continue
        const drop=(k+variant)%5===0 ? .312 : (k+variant)%4===0 ? .146 : 0
        m.glazing.side(d,d*.96,mid-drop/2,z,step-.037,height-drop,glass)
        if(m.fine) {
          m.box(d*.979,mid,z-step/2,.042,height,.047,frame)
          m.side(d,d*.984,base+height-.031-drop,z,step,.037,frame)
          m.side(d,d*.984,base+.083,z,step,.027,chrome)
        } else {
          m.side(d,d*.978,mid,z-step/2,.043,height,frame)
        }
      }
      for(const edge of [base+.016,base+height-.016])
        m.box(d*.987,edge,0,.04,.034,d===-1&&edge<1.5?6.052:8.682,frame)
      for(const z of [-4.322,4.322]) m.box(d*.926,mid,z,.143,height,.178,c)
    }
    m.side(d,d*1.016,2.768,0,8.601,.896,white,'campaign'+variant)
    m.side(d,d*1.001,.945,.005,5.738,.769,white,'strip'+variant)
    m.side(d,d*.999,4.207,-3.983,.361,.171,white,id)
    if (m.fine) {
      for(const h of [.448,1.387,2.251,3.259])
        m.side(d,d*1.015,h,0,d===-1&&h<2?6.035:8.62,.018,classic?0xd9cba1:chrome)
      const mirrorX=d*1.029
      m.rod([d*.982,2.183,-4.216],[mirrorX,2.125,-4.436],.017,trim)
      m.box(mirrorX,2.035,-4.431,.078,.164,.049,trim)
    }
    // End bulkheads are canted towards the corners like the tram body.
    for(const [y,h] of [[1.818,.795],[3.698,.822]]) {
      for(const j of sides) {
        const x=j*.677
        m.glazing.end(d,x,y,d*4.421,.46,h,glass)
        m.box(j*.889,y,d*4.365,.12,h,.173,c)
        m.box(j*.423,y,d*4.453,.065,h,.073,frame)
      }
      m.glazing.end(d,0,y,d*4.436,.854,h,0x74949a)
      for(const dir of sides) m.box(0,y+dir*(h/2-.018),d*4.455,1.719,.042,.032,frame)
      if (classic) {
        m.box(0,y,d*4.451,.028,h,.028,timber)
        m.box(0,y-.178,d*4.456,1.701,.033,.033,timber)
      }
    }
    if (classic) m.end(d,0,2.971,d*4.506,.674,.317,white,'crest')
    else if(variant!==3) m.end(d,0,2.98,d*4.506,1.609,.257,white,'strip'+variant)
    m.box(0,2.518,d*4.515,1.074,.406,.048,trim)
    m.end(d,0,2.519,d*4.544,.995,.343,white,display)
    if(variant!==3) m.end(d,0,1.13,d*4.474,1.381,.529,white,'tramface'+variant)
    m.end(d,d*.671,.331,d*4.478,.277,.149,white,id)
    m.end(d,-d*.658,4.222,d*4.486,.316,.154,white,id)
    m.rod([0,.697,d*4.469],[0,.697,d*4.536],.182,trim,16)
    m.disc('z',0,.697,d*4.54,.183,chrome,'white',20)
    m.disc('z',0,.697,d*4.545,.155,0x313944,'white',20)
    m.disc('z',0,.697,d*4.55,.131,d===-1?white:0x70757a,'beam',20)
    for(const j of sides) {
      for(const k of [0,1]) {
        const x=j*(.778-.118*k)
        m.disc('z',x,.53,d*4.48,.06,trim)
        m.disc('z',x,.53,d*4.49,.044,d===1?0xdc130d:0xd2661b,'stop')
      }
      if (m.fine) m.rod([j*.564,.351,d*4.32],[j*.724,.108,d*4.576],.018,trim)
    }
    m.rod([-.788,.116,d*4.577],[.788,.116,d*4.577],.022,trim)
    if(m.fine) m.rod([-.243,1.491,d*4.484],[.174,2.13,d*4.484],.011,dark)
  }
  const doors=tramDoors(m,c)
  const model=m.build('Double-deck tram',2.05,9.16)
  for(const door of doors)model.add(door)
  model.scale.x=tramBodyScale
  return model
}

function busFront (m,display,plate) {
  // Cross sections of the moulded nose follow the front curvature into the
  // side panels. Lamp housings and bumper seams lie on the same surface.
  const half=m.fine?[0,.125,.25,.375,.448,.5,.55,.587,.627,.658,.695,.735,.77,.805,.846,.877,.906,.933,.956,.977,.991,1]:
    [0,.25,.448,.55,.695,.805,.89,.94,.975,1]
  const samples=[...half.slice(1).reverse().map(x=>-x),...half]
  const across=fn=>samples.map(u=>fn(u,Math.abs(u)))
  const noseZ=(u,y)=>-6.029+.074*u*u+.469*u**16+.062*(y-.63)**2
  const skin=(u,y,bias=0)=>[1.246*u,y,noseZ(u,y)-bias]
  const blueTop=q=>.47+.565*q**4.72
  const waist=q=>1.061+.118*q**3
  const bumper=across((u,q)=>skin(u,blueTop(q)))
  const bottom=across((u,q)=>[1.199*u,.188,noseZ(u,.188)+.047+.066*q**12])
  const lip=across((u,q)=>skin(u,.254+.025*q**3))
  m.grid([bottom,lip,across(u=>skin(u,.321,.014)),bumper],busBlue,true)
  const bonnet=across((u,q)=>skin(u,waist(q)))
  m.grid([bumper,bonnet],busYellow,true)
  const glassPoint=(u,y)=>[1.153*u,y,-6.006+.138*u*u+Math.max(0,y-3.03)*.125]
  const bottomSeal=across((u,q)=>glassPoint(u,waist(q)))
  const seal=across((u,q)=>glassPoint(u,waist(q)+.051))
  m.grid([bonnet,bottomSeal],busYellow,true)
  m.grid([bottomSeal,seal],trim,true)
  m.grid([seal,across(u=>[1.153*u,1.091,-5.649])],0x585e64,true)
  m.glazing.grid([seal,across(u=>glassPoint(u,2.281))],0x586f7e)
  const band=y=>across(u=>glassPoint(u,y))
  m.grid([band(2.28),band(2.305)],trim,true)
  m.grid([band(2.304),band(2.371)],busYellow,true)
  m.grid([band(2.37),band(3.047)],0x12171c,true)
  m.glazing.grid([band(3.046),band(4.172)],0x536979)
  m.grid([band(4.155),band(4.184)],trim,true)
  m.end(-1,0,2.696,-6.015,1.357,.463,white,display)
  m.end(-1,0,.891,-6.032,.546,.147,white,'buslogo')
  m.end(-1,0,.342,-6.041,.545,.142,trim)
  m.end(-1,0,.342,-6.045,.508,.123,white,'face'+plate)
  m.box(0,3.404,-5.694,2.303,.03,.031,rail)
  m.box(0,3.228,-5.684,.03,.365,.031,rail)
  if(m.fine) {
    m.box(0,3.937,-5.66,.575,.421,.08,0x505862)
    const seam=samples.filter(u=>Math.abs(u)<=.55)
    for(const base of [.687,.701]) {
      m.grid([0,.008].map(h=>seam.map(u=>skin(u,base+h+.078*u*u,.013))),base<.7?0x83521b:0xffe377,true)
    }
    m.grid([0,.009].map(h=>across((u,q)=>skin(u,blueTop(q)+h,.011))),0x294554,true)
    m.disc('z',0,.545,-6.038,.045,0x9aa2a7)
    m.end(-1,.893,2.481,-5.964,.205,.088,white,'fleetfront'+plate)
  }
  for(const d of sides) {
    const x=d*1.158
    m.rod([x,1.047,-5.81],[x,2.375,-5.81],.089,busYellow,8,true)
    m.rod([x,2.36,-5.81],[x,3.055,-5.81],.089,busYellow,8)
    m.rod([x,3.04,-5.81],[x,4.193,-5.702],.089,busYellow,8,true)
    m.rod([d*1.092,1.156,-5.881],[d*1.092,2.295,-5.881],.023,trim)
    m.rod([d*1.092,3.035,-5.881],[d*1.092,4.177,-5.738],.023,trim)
    const panel=[]
    for(const edge of [0,1]) {
      const row=[]
      for(let k=0;k<=12;k++) {
        const t=k/12, q=(edge ? .558 : .442)*(1-t)+.954*t
        row.push(skin(d*q,edge ? .744+.342*q**3.8 : blueTop(q),.012))
      }
      panel.push(row)
    }
    m.grid(panel,busRed,d>0)
    // Circular projectors point along the tangent of the swept bumper.
    for(let k=0;k<3;k++) {
      const u=d*(.585+.111*k)
      const angle=Math.atan((.148*u+7.504*u**15)/1.246)
      const [x,y,z]=skin(u,.664+.078*k,.025)
      m.disc('z',x,y,z,.069,trim,'white',14,angle)
      m.disc('z',x,y,z-.004,.056,chrome,'white',14,angle)
      m.disc('z',x,y,z-.008,.045,white,'beam',12,angle)
    }
    if(m.fine) {
      for(let k=0;k<6;k++) {
        const q=.532+k*.034
        const [x,y,z]=skin(d*q,blueTop(q)+.046,.022)
        m.disc('z',x,y,z,.015,white,'beam',7)
      }
      const a=skin(d*.759,.357,.029)
      m.disc('z',...a,.058,0x0d5397,'white',12,d*.126)
      m.disc('z',a[0],a[1],a[2]-.003,.048,0x114985,'white',12,d*.126)
      const end=skin(d*.442,blueTop(.442),.021)
      m.rod([d*.516,.205,-6.014],end,.007,dark)
      m.rod(end,skin(d*.558,.783,.022),.007,dark)
      m.rod([d*1.142,2.406,-5.886],[d*1.389,2.383,-5.989],.019,trim)
      m.rod([d*1.389,2.383,-5.989],[d*1.39,2.16,-5.991],.014,trim)
      m.box(d*1.389,2.105,-5.991,.139,.286,.073,trim)
      m.end(1,d*1.389,2.105,-5.951,.119,.255,0x72858b)
      const p=d*.484
      m.rod([p+.331,2.34,-6.036],[p-.298,2.252,-6.036],.018,dark)
      m.rod([p+.365,2.345,-6.036],[p-.201,2.303,-6.037],.012,dark)
      m.rod([p-.525,2.238,-6.028],[p+.353,2.278,-6.028],.012,dark)
      m.rod([d*1.103,2.382,-5.904],[d*1.101,3.049,-5.905],.012,chrome)
      m.rod([d*1.101,3.049,-5.905],[d*1.104,4.207,-5.764],.012,chrome)
      m.rod([d*1.104,4.207,-5.764],[d*1.104,4.348,-5.629],.012,chrome)
      m.rod([d*1.104,4.348,-5.629],[d*1.104,4.33,-5.502],.012,chrome)
    }
  }
  if(m.fine)m.quad(skin(-.811,.507,.022),skin(-.909,.507,.022),skin(-.909,.38,.027),skin(-.811,.38,.027),white,'access')
}

export function bus (materials,lod,variant,east) {
  const m=new Vehicle(materials,lod)
  const yellow=busYellow
  const display=busDisplay(variant,east)
  const plate=(variant*2+(east?1:0))%8
  // Three-axle 12 metre low-floor decker with a stepped rear power pack.
  m.box(0,.346,0,1.926,.224,11.19,dark)
  const lower=[[.188,1.199,5.759,.215,.159],[.256,1.246,5.837,.193,.159],[.487,1.246,5.841,.184,.159],
    [.512,1.246,5.841,.184,.159],[.726,1.246,5.841,.184,.159],[.752,1.246,5.841,.184,.159],[1.096,1.246,5.841,.184,.159]]
  const bands=[busBlue,busBlue,white,busRed,white,yellow]
  m.shell(lower,bands,2,m.fine)
  if(m.fine) for(const [a,b] of busFlanks)for(let i=0;i<bands.length;i++) {
    const [lo,x]=lower[i],[hi,w]=lower[i+1]
    m.quad([-w,hi,a],[-w,hi,b],[-x,lo,b],[-x,lo,a],bands[i])
  }
  m.shell([[2.293,1.248,5.907,.216,.092],[2.368,1.249,5.908,.199,.092],[3.041,1.249,5.908,.196,.092]],yellow,2)
  m.shell([[4.171,1.246,5.924,.248,.039],[4.284,1.231,5.89,.242,.044],[4.354,1.114,5.78,.258,.044]],0xe0e1db,2)
  m.box(0,4.37,1.839,1.612,.132,5.108,0xcaced0)
  cabin(m,true,variant)
  for(const d of sides) {
    for(const z of [-3.393,2.678,4.097]) {
      m.arch(d,1.25,.508,z,.562)
      m.tyre(d,1.314,z,.508,.272,true)
    }
    for(const [bottom,top,end,count] of [[1.096,2.293,4.753,9],[3.041,4.172,5.774,10]]) {
      const y=(bottom+top)/2, h=top-bottom
      const gates=m.fine&&d===-1&&bottom<2
      if(gates) {
        for(const [a,b] of [[-5.821,-5.613],[-4.427,-.872],[.317,4.753]]) {
          m.glazing.side(d,d*1.219,y,(a+b)/2,b-a,h,0x486170)
          m.box(d*1.226,bottom+.025,(a+b)/2,.036,.05,b-a,trim)
        }
      } else {
        m.glazing.side(d,d*1.219,y,(end-5.821)/2,end+5.821,h,0x486170)
        m.box(d*1.226,bottom+.025,0,.036,.05,11.591,trim)
      }
      for(let k=0;k<=count;k++) {
        const z=-5.821+(end+5.821)*k/count
        if(gates&&busGates.some(at=>Math.abs(z-at)<.62))continue
        m.box(d*1.222,y,z,.05,h,.054,trim)
        if(m.fine) m.side(d,d*1.25,y,z+.042,.008,h,0x697278)
      }
      m.box(d*1.226,top-.025,0,.036,.05,11.591,trim)
      m.box(d*1.123,y,5.811,.224,h,.194,yellow)
    }
    m.box(d*1.205,1.662,5.31,.082,1.201,1.142,yellow)
    m.side(d,d*1.249,1.735,5.36,.519,.949,white,'busSlats')
    m.side(d,d*1.25,.925,-1.933,.949,.243,white,'buslogo')
    m.side(d,d*1.253,2.906,-5.532,.255,.117,white,'fleetside'+plate)
    if (variant>0) m.side(d,d*1.255,2.661,.108,8.46,.684,white,'campaign'+variant)
    m.side(d,d*1.236,1.376,-3.822,1.017,.356,trim)
    m.side(d,d*1.251,1.376,-3.822,.992,.335,white,display)
    if (m.fine) {
      for (const z of [-4.085,-2.675,-1.409,1.126,1.967,4.721]) {
        m.side(d,d*1.256,.648,z,.008,.891,0x5d5750)
      }
      for (const z of [-4.188,-2.496,1.721,4.985]) {
        m.side(d,d*1.259,.413,z,.086,.043,0xe4a128)
      }
      m.side(d,d*1.258,1.771,-4.154,.159,.323,white,'inspection')
    }
  }
  for(const z of busGates) {
    if(!m.fine)m.side(-1,-1.259,1.235,z,1.248,2.076,trim)
    else {
      m.box(-1.22,.278,z,.108,.177,1.247,trim)
      m.box(-1.22,2.202,z,.107,.166,1.247,trim)
      m.box(-1.239,1.239,z,.067,1.81,.062,trim)
      m.box(-1.073,.415,z,.309,.118,1.189,0x515862)
      m.box(-1.221,.455,z,.054,.047,1.162,0xc59a42)
    }
    for(const d of sides) {
      const p=z+d*.292
      if(!m.fine)m.side(-1,-1.264,1.234,p,.535,1.891,0x202c33)
      m.glazing.side(-1,-1.253,1.234,p,.54,1.829,0x45606d)
      m.side(-1,-1.274,1.191,p,.502,.026,0x91989a)
      if(m.fine) {
        m.box(-1.229,1.229,z+d*.59,.084,1.87,.073,trim)
        m.rod([-1.16,.589,p-d*.139],[-1.16,1.226,p-d*.139],.014,rail)
        m.rod([-1.16,1.226,p-d*.139],[-1.16,1.27,p-d*.084],.014,rail)
        m.rod([-1.16,1.27,p-d*.084],[-1.16,1.27,p+d*.225],.014,rail)
        m.rod([-1.16,1.27,p+d*.225],[-1.16,2.163,p+d*.225],.014,rail)
        m.side(-1,-1.257,1.456,p,.202,.087,white,'doorWarning')
      }
    }
  }
  // Deep black rear window surround, ventilation shutters and engine doors.
  m.end(1,0,2.015,5.988,2.25,1.898,yellow)
  m.end(1,0,3.141,6.004,2.242,.334,0x15181d)
  m.end(1,0,4.051,5.998,2.242,.267,0x171a1c)
  m.glazing.end(1,0,3.614,5.977,1.665,.619,0x37474f)
  m.end(1,0,4.058,6.004,.256,.105,white,'fleetfront'+plate)
  m.end(1,0,3.115,6.011,.286,.263,white,variant%2?'line10':'line2')
  m.end(1,0,2.406,6.009,2.173,1.103,0x906e22)
  m.end(1,0,2.417,6.012,2.162,1.067,yellow)
  m.end(1,0,2.516,6.015,.937,.286,white,'buslogo')
  m.end(1,0,2.044,6.018,2.157,.529,white,'grille')
  m.end(1,0,1.112,6.012,2.135,1.219,0x916418)
  m.end(1,0,1.119,6.015,2.116,1.188,yellow)
  m.end(1,0,1.565,6.018,.981,.169,white,'model500')
  m.end(1,0,.343,6.013,.501,.134,white,'rear'+plate)
  for(const d of sides) {
    m.end(1,d*.972,3.602,5.998,.298,.641,0x191e24)
    m.end(1,d*.676,1.565,6.018,.298,.125,trim)
    m.end(1,d*1.011,.895,6.019,.235,.784,busRed)
    for(const [x,y,patch] of [[1.018,2.841,'stop'],[.842,2.798,'turn'],[1.014,.709,'beam'],[1.014,.923,'stop'],[1.014,1.136,'turn']]) {
      m.disc('z',d*x,y,6.022,.072,trim)
      m.disc('z',d*x,y,6.026,.058,white,patch)
    }
    if(m.fine) {
      for(const y of [1.737,2.928]) m.end(1,d*.756,y,6.022,.097,.018,chrome)
      m.end(1,d*.939,1.611,6.019,.161,.068,white,'inspection')
      m.disc('z',d*1.036,.428,6.019,.033,white,'stop')
      m.side(d,d*1.251,.75,5.36,.371,.746,white,'busSlats')
    }
  }
  if(m.fine) {
    m.rod([.457,.229,5.805],[.457,.229,6.056],.089,0x34383a,12)
    m.disc('z',.457,.229,6.059,.087,chrome)
    m.disc('z',.457,.229,6.062,.068,dark)
    m.end(1,0,2.347,6.021,.135,.04,dark)
  }
  busFront(m,display,plate)
  return m.build('City double-decker',2.52,12.07)
}
