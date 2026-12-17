import * as THREE from 'three'

// All printed and luminous faces share an atlas. Lettering is rasterised once
// at startup. No remote bitmaps, font downloads or per-vehicle text meshes.
export function trafficAtlas () {
  const size = 2048
  const patches = []
  const block = (name, w, h, paint, glow = 0) => patches.push({name, w, h, paint, glow})
  const rect = (c, x, y, w, h, fill) => {
    c.fillStyle = fill
    c.fillRect(x, y, w, h)
  }
  const disk = (c, x, y, r, fill) => {
    c.fillStyle = fill
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  const label = (c, text, x, y, fontSize, color, w, weight = 800, type = 'Arial') => {
    c.font = weight + ' ' + fontSize + 'px ' + type + ', "Microsoft JhengHei", "PingFang TC", "Noto Sans TC", sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = color
    c.fillText(text, x, y, w)
  }
  const gradient = (c, x, y, x1, y1, ...list) => {
    const g = c.createLinearGradient(x, y, x1, y1)
    list.forEach((color, i) => g.addColorStop(i / (list.length - 1), color))
    return g
  }
  block('white', 40, 40, (c,w,h) => rect(c,0,0,w,h,'white'))
  block('crest', 192,90, (c,w,h)=>{
    rect(c,0,0,w,h,'#045443')
    disk(c,96,45,43,'#e0c68b')
    disk(c,96,45,40,'#045443')
    label(c,'HKT',96,36,30,'#e0c68b',72,700,'Georgia')
    label(c,'1904',96,63,18,'#e0c68b',52,700,'Georgia')
    for(const x of [0,137])for(const k of [0,1,2])rect(c,x,34+9*k,55,3,'#e0c68b')
  })
  for(const enter of [true,false])block(enter?'board':'exit',178,54,(c,w,h)=>{
    rect(c,0,0,w,h,enter?'#0f623f':'#a82119')
    label(c,enter?'入口':'出口',46,29,37,'#f8f9e8',78)
    label(c,enter?'IN':'OUT',128,30,34,'white',74)
  })
  block('taxi', 152, 150, c => {
    rect(c,0,0,152,150,'#bc1721')
    label(c,'的士',76,38,70,'#fffcee',136)
    label(c,'TAXI',76,117,76,'#fffcee',135)
  })
  block('roof', 216, 66, c => {
    rect(c,0,0,216,66,'#fff9ee')
    label(c,'TAXI',108,35,68,'#bc1017',199,900,'Arial Black')
  },.34)
  block('roofEnd',122,84,c=>{
    rect(c,0,0,122,84,'#fff9ee')
    label(c,'的士',61,46,59,'#bd1822',111)
  },.24)
  block('hybrid',112,116,c=>{
    rect(c,0,0,112,116,'#fcf7de')
    label(c,'潔淨燃料',56,13,21,'#2d5878',101)
    label(c,'環保的士',56,34,19,'#54895d',97)
    disk(c,40,74,28,'#add4b7')
    disk(c,69,70,27,'#e2bd58')
    disk(c,52,67,17,'#fffce1')
    label(c,'LPG',55,100,22,'#2d5878',82)
  })
  for(const [id,mark] of [['fuel','TOYOTA  LPG'],['model','CROWN COMFORT']]) {
    block(id,244,43,(c,w,h)=>{
      rect(c,0,0,w,h,'#bc1721')
      c.transform(1,0,-.12,1,3,0)
      label(c,mark,123,27,35,'#3b2425',239)
      label(c,mark,120,23,35,'#e8ebe9',239)
    })
  }
  block('trimBadge',102,82,(c,w,h)=>{
    rect(c,0,0,w,h,'#bc1721')
    for(const [cx,cy,rx,ry] of [[51,41,45,31],[51,44,10,29],[51,29,31,13]]) {
      for(const [offset,ink] of [[3,'#282426'],[0,'#e9e9df']]) {
        c.lineWidth=5
        c.strokeStyle=ink
        c.beginPath()
        c.ellipse(cx,cy+offset,rx,ry,0,0,Math.PI*2)
        c.stroke()
      }
    }
  })
  block('seats', 100, 76, c => {
    rect(c,0,0,100,76,'#142520')
    disk(c,50,55,55,'#f9f6e9')
    disk(c,50,55,52,'#0e563d')
    label(c,'4',50,26,40,'white',50)
    label(c,'SEATS',50,59,24,'white',87)
  })
  block('hire', 120, 66, c => {
    rect(c,0,0,120,66,'#bd1823')
    label(c,'空 車',60,20,31,'#ffeac4',98)
    label(c,'FOR HIRE',60,50,21,'#fff6ec',100)
  },.75)
  const plates = ['T U  5 8 0 2','Y P  9 2 1 0','V N  7 7 8 9','X Z  2 9 6 1','N L  6 1 8 2','E F  2 1 8 7','S C  1 1 6 9','W K  6 3 8 0']
  plates.forEach((text,i) => {
    const fleet=['8331','8322','8474','8360','8459','8392','8417','8491'][i]
    for(const side of ['front','side']) block('fleet'+side+i,92,41,(c,w,h)=>{
      const front=side==='front'
      rect(c,0,0,w,h,front?'#131619':'#ffcf25')
      label(c,fleet,46,22,38,front?'#fdfdfd':'#362432',89)
    })
    block('taxiplate'+i,146,98,(c,w,h)=>{
      const chars=text.replaceAll(' ','')
      rect(c,0,0,w,h,'#232429')
      rect(c,3,3,w-6,h-6,'#f5be23')
      label(c,chars.slice(0,2),73,27,43,'#151619',93)
      label(c,chars.slice(2),73,72,49,'#151619',122)
      disk(c,21,23,2.9,'#726b53')
      disk(c,125,23,2.9,'#726b53')
    })
    for (const side of ['rear','face']) block(side+i, 166, 44, (c,w,h) => {
      rect(c,0,0,w,h,'#161718')
      rect(c,2,2,w-4,h-4,side==='rear'?'#f3bc32':'#eceee7')
      label(c,text,83,24,39,'#10131a',151,800)
    })
  })
  for (const king of ['tram','bus','bus10']) for (const direction of ['east','west']) {
    const east = direction === 'east'
    const bus = king !== 'tram', ten=king==='bus10'
    block(king+direction, 364, 128, (c,w,h) => {
      rect(c,0,0,w,h,'#0f1112')
      const x = bus ? 116 : 182
      const w1 = bus ? 185 : 297
      const amber = '#ffaf46'
      const destination=ten?(east?['北角碼頭','North Point Ferry']:['堅尼地城','Kennedy Town']):
        bus?(east?['嘉亨灣','Grand Promenade']:['中 環','Central (Macau Ferry)']):
          east?['筲 箕 灣','Shau Kei Wan']:['堅 尼 地 城','Kennedy Town']
      label(c,destination[0],x,42,63,amber,w1)
      label(c,destination[1],x,100,39,amber,w1)
      if (bus) label(c,ten?'10':'2',291,70,117,amber,117)
      for (let i=0; i<w; i+=4) rect(c,i,0,1,h,'#161511aa')
      for (let i=0; i<h; i+=4) rect(c,0,i,w,1,'#16151199')
    },2.5)
  }
  for(const num of [2,10]) block('line'+num,92,89,(c,w,h)=>{
    rect(c,0,0,w,h,'#151619')
    label(c,''+num,46,49,93,'#f8a440',79,500)
    for(let i=0;i<w;i+=4)rect(c,i,0,1,h,'#16151199')
    for(let i=0;i<h;i+=4)rect(c,0,i,w,1,'#16151199')
  },2.3)
  block('access',80,82,(c,w,h)=>{
    rect(c,0,0,w,h,'#054699')
    c.strokeStyle='#f5fcff'
    c.lineWidth=6
    c.beginPath()
    c.arc(29,52,19,.15,Math.PI*1.36)
    c.stroke()
    c.beginPath()
    c.moveTo(25,18);c.lineTo(30,44);c.lineTo(50,44);c.lineTo(61,63);c.lineTo(72,58)
    c.moveTo(29,33);c.lineTo(47,33);c.stroke()
    disk(c,24,12,8,'#f5fcff')
  })
  block('model500',240,47,(c,w,h)=>{
    rect(c,0,0,w,h,'#ffcf25')
    label(c,'ENVIRO',87,27,45,'#171b21',165,500)
    label(c,'500',204,18,29,'#171b21',59)
    rect(c,175,31,57,4,'#171b21')
  })
  block('inspection',58,128,(c,w,h)=>{
    rect(c,0,0,w,h,'#f7fbf1')
    rect(c,2,3,54,19,'#21af9b')
    rect(c,2,23,54,27,'#e8dc59')
    rect(c,2,93,54,30,'#21af9b')
    label(c,'巴 士',29,33,17,'#1b1618',46)
    for(let k=0;k<7;k++)rect(c,7,54+5*k,44,2,'#637987')
    label(c,'BUS',29,109,18,'#f3f1cd',52)
  })
  block('fare',120,192,(c,w,h)=>{
    rect(c,0,0,w,h,'#f1f3ec')
    rect(c,3,4,114,63,'#175845')
    label(c,'香港電車',60,24,23,'#fff4df',105)
    label(c,'HONG KONG TRAMWAYS',60,49,11,'white',108)
    label(c,'請於下車時',60,84,18,'#294a40',101)
    label(c,'繳付車資',60,107,23,'#294a40',103)
    rect(c,11,123,98,2,'#345843')
    label(c,'PAY ON EXIT',60,145,17,'#345843',102)
    label(c,'不設找贖',60,171,16,'#9b282a',94)
  })
  block('reader',136,78,(c,w,h)=>{
    rect(c,0,0,w,h,'#758e52')
    rect(c,3,4,130,70,'#82bb6c')
    label(c,'請拍卡',68,25,32,'#162b18',105)
    label(c,'Tap card here',68,56,18,'#162b18',115)
    for(let y=0;y<h;y+=3)rect(c,0,y,w,1,'#324a3227')
  },.18)
  block('doorWarning',126,60,(c,w,h)=>{
    rect(c,0,0,w,h,'#e1bd37')
    label(c,'小心車門',63,17,24,'#1c1916',118)
    label(c,'KEEP CLEAR',63,43,18,'#152023',120)
  })
  block('busSlats',112,216,(c,w,h)=>{
    rect(c,0,0,w,h,'#1b2026')
    for(let x=5;x<w-2;x+=6)rect(c,x,3,1,h-6,'#404448')
    for(let y=8;y<h;y+=39)rect(c,4,y,w-8,2,'#121318')
  })
  // The seam is at the nape. The forehead, cheek and jaw rings interpolate
  // vertically in this atlas even though the head is tapered in 3D.
  for(let style=0;style<6;style++)block('portrait'+style,232,126,(c,w,h)=>{
    const skin=['#bf8462','#dcab8b','#ce9977','#ca8864','#d49a7c','#a87053'][style]
    const hair=['#241d1b','#242121','#27272a','#494442','#371f1b','#151516'][style]
    const brush=(coords,ink,weight=1)=>{
      c.lineWidth=weight;c.strokeStyle=ink;c.beginPath()
      for(const [x,y] of coords)c.lineTo(x,y)
      c.stroke()
    }
    const oval=(x,y,rx,ry,fill)=>{
      c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);c.fill()
    }
    rect(c,0,0,w,h,gradient(c,0,0,0,h,hair,skin,skin,skin,'#6f4235'))
    rect(c,0,0,w,h,gradient(c,0,0,w,0,'#180d1199','#17050355','#17050300','#17050355','#180d1199'))
    const bang=style===1||style===4
    c.fillStyle=hair;c.beginPath()
    c.moveTo(0,0);c.lineTo(232,0);c.lineTo(232,126);c.lineTo(170,bang?126:81)
    for(let x=170;x>=62;x-=2) {
      const u=Math.abs((x-116)/54)
      c.lineTo(x,31+43*u**4+(bang?9:0)+6*Math.sin(.102*x+style)+1.6*Math.sin(3.3*x))
    }
    c.lineTo(62,bang?126:81);c.lineTo(0,126);c.closePath();c.fill()
    for(const sign of [-1,1]) {
      const eye=116+sign*13,ear=116+sign*56
      oval(ear,69,4,11,skin);oval(ear+1,68,2,7,'#422f296b')
      oval(eye,62,8,5,'#55332238')
      oval(eye,64,5.5,1.9,'#ccae90')
      oval(eye,64,2,2,'#221617')
      brush([[eye-sign*7,63],[eye,62],[eye+sign*6,63]],'#3f2926',1.3)
      brush([[eye-sign*7,57],[eye+sign*3,55],[eye+sign*8,57]],hair,1.9)
      brush([[116+sign*3,68],[116+sign*6,78],[116+sign*3,80]],'#643a2b88',1.6)
      if(style===2||style===3){
        brush([[eye-sign*11,60],[eye+sign*11,60],[eye+sign*9,70],[eye-sign*8,70],[eye-sign*11,60]],'#392d30',1.4)
        brush([[eye+sign*11,61],[ear,59]],hair,1.5)
      }
    }
    if(style===2||style===3)rect(c,113,61,6,1.6,hair)
    brush([[107,90],[112,91],[120,91],[125,90]],'#743931',2.4)
    brush([[111,94],[121,94]],'#b97767',1.8)
    brush([[114,80],[118,80]],'#654033',1.8)
  })
  for (const [name, paper, text, type, chars] of [
    ['buslogo','#ffd026','#0748a5','CITYBUS 城巴', ''],
    ['vanlogo','#e9e7df','#164373','港 島 運 輸','ISLAND CARGO'],
    ['vanfood','#cad4d8','#2a573a','生 鮮 直 送','HARBOUR FRESH']
  ]) {
    block(name, 352, 96, (c,w,h) => {
      rect(c,0,0,w,h,paper)
      if (chars) {
        label(c,type,176,34,50,text,292)
        label(c,chars,176,74,26,text,307)
        rect(c,0,93,352,3,text)
      } else {
        c.transform(1,0,-.2,1,10,0)
        disk(c,57,48,48,'#de1b2f')
        disk(c,66,48,42,paper)
        label(c,type,193,52,54,text,310,900)
        rect(c,50,12,289,4,'#e22131')
        rect(c,50,83,283,4,'#e22131')
      }
    })
  }
  const campaigns = [
    ['#064330','#f4df9c','#ca4f33','香港電車','HONG KONG TRAMWAYS','1904'],
    ['#1177a8','#fffcf0','#65d4c7','海風假期','VICTORIA HARBOUR','夏'],
    ['#f4ca55','#982a24','#fff8d6','香城涼茶','ISLAND HERBAL TEA','茶'],
    ['#f4ece0','#264c64','#e49465','山海藝術節','ARTS BY THE BAY','港'],
    ['#93223e','#ffe7b7','#d99451','光影香港','CINEMA ISLAND','映']
  ]
  campaigns.forEach(([bg,ink,alt,title,en,mark],i) => {
    block('campaign'+i, 924, 134, (c,w,h) => {
      rect(c,0,0,w,h,bg)
      if (i===0) {
        rect(c,0,4,w,3,ink)
        rect(c,0,h-7,w,3,ink)
        label(c,'香港電車',210,70,80,ink,365,700,'Georgia')
        label(c,en,662,72,46,ink,467,700,'Georgia')
      } else {
        for(let n=0;n<28;n++) {
          c.strokeStyle=alt
          c.lineWidth=2.3
          c.beginPath()
          c.arc(820,141,62+6*n,Math.PI,Math.PI*2)
          c.stroke()
        }
        disk(c,814,67,64,ink)
        disk(c,814,67,60,bg)
        disk(c,814,67,55,ink)
        label(c,mark,814,65,81,bg,97)
        label(c,title,210,68,89,ink,380)
        label(c,en,551,53,36,ink,257)
        label(c,['','自在遊維港','清 甜 回 甘','盛 夏 音 樂 會','夏 日 電 影 節'][i],550,95,32,ink,249)
      }
    })
    block('tramface'+i, 295, 142, (c,w,h) => {
      rect(c,0,0,w,h,bg)
      rect(c,4,5,w-8,2,ink)
      label(c,title,147.5,49,55,ink,272)
      label(c,'·  '+en+'  ·',147.5,100,23,ink,262)
      rect(c,4,h-7,w-8,2,ink)
    })
    block('no'+i, 112, 58, (c,w,h) => {
      rect(c,0,0,w,h,'#161918')
      label(c,['120','67','154','108','92'][i],56,32,58,'#fbf8ed',106)
    })
    block('strip'+i,608,88,(c,w,h)=>{
      const light=i===3?ink:alt, fill=i===3?bg:ink
      rect(c,0,0,w,h,bg)
      if(i===0) {
        for (let x=0;x<w;x+=13){
          const h=13+Math.round(9*(1+Math.sin(3.31*x)+Math.cos(.32*x)))
          rect(c,x,88-h,11,h,'#15604e')
          rect(c,x+4,82-h,3,8,'#15604e')
        }
        rect(c,0,3,w,2,'#e8d699')
        label(c,'SINCE',53,26,16,ink,81)
        label(c,'1904',53,55,36,ink,81,700,'Georgia')
        label(c,'叮叮慢遊  港島風情',331,45,42,'#f2e7b7',400)
        c.strokeStyle=ink;c.lineWidth=3
        c.beginPath();c.arc(560,43,32,0,Math.PI*2);c.stroke()
        label(c,'電',560,43,41,ink,52)
      } else if(i===1) {
        for(let j=0;j<5;j++) {
          c.strokeStyle=light;c.lineWidth=2;c.beginPath()
          for(let x=0;x<w;x+=3)c.lineTo(x,72+j*5+8*Math.sin(.049*x))
          c.stroke()
        }
        c.fillStyle=ink
        for(let j=0;j<3;j++){
          const x=372+j*81
          c.beginPath();c.moveTo(x,60);c.lineTo(x+37,10+j*4);c.lineTo(x+36,59);c.closePath();c.fill()
          c.beginPath();c.moveTo(x+42,59);c.lineTo(x+42,23);c.lineTo(x+65,59);c.closePath();c.fill()
          rect(c,x+7,64,63,3,ink)
        }
        label(c,'乘 風 看 海  港 島 探 索',184,39,35,ink,334)
      } else if(i===2) {
        for(let x=23;x<w;x+=88)disk(c,x,41,33,alt)
        rect(c,106,0,396,88,bg)
        label(c,'炎夏解渴   草本原味',304,41,43,ink,390)
        for(const x of [37,554]){
          rect(c,x,17,35,58,ink);rect(c,x+4,8,27,13,'#f8eacd')
          label(c,'茶',x+17,46,27,alt,32)
        }
      } else if(i===3) {
        for(let k=0;k<24;k++) {
          const x=k*25
          c.fillStyle=k%2?alt:light
          c.beginPath();c.moveTo(x,88);c.lineTo(x+19,23+18*Math.sin(k));c.lineTo(x+39,88);c.closePath();c.fill()
        }
        rect(c,109,0,390,88,bg)
        label(c,'MUSIC  /  DANCE  /  THEATRE',304,26,22,ink,353)
        label(c,'海濱現場演出',304,59,38,ink,345)
      } else {
        for(const x of [53,555]) {
          disk(c,x,44,38,alt)
          for(let k=0;k<6;k++)disk(c,x+23*Math.cos(Math.PI*k/3),44+23*Math.sin(Math.PI*k/3),9,bg)
          disk(c,x,44,5,bg)
        }
        label(c,'露天放映   回味經典',304,46,46,fill,409)
      }
    })
  })
  for (const name of ['wheel','busWheel']) block(name, 248, 248, (c,w,h) => {
    const bus = name === 'busWheel'
    c.translate(124,124)
    const steel = gradient(c,-75,-79,80,80,'#c4c6c6','#f5f7ec','#5c6064','#bac0c0','#4a4c4d','#e7ebe8')
    disk(c,0,0,176,'#18191a')
    disk(c,0,0,120,steel)
    disk(c,0,0,114,'#636971')
    disk(c,0,0,107,steel)
    for (let i=0;i<(bus?12:7);i++) {
      c.rotate(Math.PI*2/(bus?12:7))
      c.beginPath()
      c.ellipse(0,77,bus?12:20,bus?13:22,0,0,Math.PI*2)
      c.fillStyle='#25292d'
      c.fill()
      disk(c,0,41,bus?8:6,'#4b4e53')
      disk(c,0,40,bus?5:4,'#e4e5dd')
    }
    disk(c,0,0,32,'#5e6365')
    disk(c,0,0,30,steel)
    disk(c,0,0,8,'#53585b')
  })
  block('beam',176,72,(c,w,h) => {
    const chrome = gradient(c,0,0,0,h,'#747c84','#fbfeff','#9da9b1','#fcfded','#85888b')
    rect(c,0,0,w,h,chrome)
    for(let i=0;i<w;i+=4) rect(c,i,0,2,h,'#d2dbe091')
    for(const u of [48,124]) {
      const bulb = c.createRadialGradient(u,35,2,u,35,37)
      bulb.addColorStop(0,'#fffef3')
      bulb.addColorStop(.77,'#f9faf43d')
      bulb.addColorStop(.92,'#4e555849')
      bulb.addColorStop(1,'#4e555800')
      disk(c,u,35,37,bulb)
    }
  },.16)
  block('grille',244,96,(c,w,h) => {
    rect(c,0,0,w,h,'#131415')
    for(let i=3;i<h;i+=8) rect(c,0,i,w,2,'#757a7d')
    for(let i=18;i<w;i+=32) rect(c,i,0,3,h,'#323435')
  })
  block('stop',118,72,(c,w,h) => {
    rect(c,0,0,w,h,gradient(c,0,0,0,h,'#76111a','#fa3026','#ce111d','#f25736','#8e1011'))
    for(let i=3;i<h;i+=5) rect(c,0,i,w,1,'#3e1b1a78')
    for(let i=2;i<w;i+=5) rect(c,i,0,1,h,'#28160d56')
  },.29)
  block('turn',78,64,(c,w,h) => {
    rect(c,0,0,w,h,gradient(c,0,0,0,h,'#8f370f','#ef9d24','#da6013','#e77922','#963411'))
    for(let i=2;i<64;i+=4) rect(c,0,i,w,1,'#572f067b')
    for(let i=2;i<78;i+=4) rect(c,i,0,1,h,'#6c2d005f')
  },.11)
  block('alloy',206,206,(c,w,h)=>{
    c.translate(w/2,h/2)
    rect(c,-103,-103,w,h,'#24272a')
    const chrome=gradient(c,-73,-76,70,88,'#77828b','#dfe5e7','#6f757d','#f5f5f0','#51575f','#adb8c1')
    disk(c,0,0,100,chrome)
    disk(c,0,0,95,'#1c2229')
    disk(c,0,0,79,'#43474a')
    disk(c,0,0,61,'#242729')
    for(let i=0;i<12;i++) {
      c.rotate(Math.PI/6)
      for(const d of [-1,1]) {
        c.beginPath()
        c.moveTo(d*3,18)
        c.lineTo(d*7,18)
        c.lineTo(d*18,96)
        c.lineTo(d*11,96)
        c.closePath()
        c.fillStyle=chrome
        c.fill()
      }
    }
    disk(c,0,0,28,chrome)
    disk(c,0,0,21,'#292b2d')
    disk(c,0,0,9,'#9ca4a9')
  })
  block('chromeGrille',368,210,(c,w,h)=>{
    rect(c,0,0,w,h,'#101419')
    const steel=gradient(c,0,0,w,0,'#4e5254','#dddede','#666562','#99a3a9','#43474a','#bdc2c4','#e7eae5')
    for(let y=0;y<210;y+=26) {
      for(let x=0;x<368;x+=33){
        rect(c,x,y,28,11,steel)
        rect(c,x,y,28,2,'#dee0e5')
        rect(c,x+1,y+11,29,6,'#33383c')
      }
      rect(c,0,y+23,w,2,'#8e9192')
    }
  })
  const canvas = document.createElement('canvas')
  const emissive = document.createElement('canvas')
  canvas.width = canvas.height = emissive.width = emissive.height = size
  const ctx = canvas.getContext('2d')
  const bloom = emissive.getContext('2d')
  rect(ctx,0,0,size,size,'#ffffff')
  rect(bloom,0,0,size,size,'black')
  const atlas = {}
  let x=7, y=7, row=0
  patches.sort((a,b)=>b.h-a.h)
  for (const {name,w,h,paint,glow} of patches) {
    if (x+w+7>size) {x=7; y+=row+14; row=0}
    if (y+h+7>size) throw new Error('Traffic atlas overflow')
    ctx.save()
    ctx.translate(x,y)
    ctx.beginPath()
    ctx.rect(0,0,w,h)
    ctx.clip()
    paint(ctx,w,h)
    ctx.restore()
    // Extrude colour into texture gutters to keep mipmaps clean.
    for (const [sx,sy,sw,sh,dx,dy,dw,dh] of [
      [x,y,1,h,x-6,y,6,h],[x+w-1,y,1,h,x+w,y,6,h],
      [x-6,y,w+12,1,x-6,y-6,w+12,6],[x-6,y+h-1,w+12,1,x-6,y+h,w+12,6]
    ]) ctx.drawImage(canvas,sx,sy,sw,sh,dx,dy,dw,dh)
    if (glow) {
      bloom.globalAlpha=Math.min(1,Math.sqrt(glow/2.5))
      bloom.drawImage(canvas,x-5,y-5,w+10,h+10,x-5,y-5,w+10,h+10)
    }
    atlas[name] = [(x+.5)/size,1-(y+.5)/size,(x+w-.5)/size,1-(y+h-.5)/size]
    x+=w+14
    row=Math.max(row,h)
  }
  const [u,v,r,b] = atlas.white
  atlas.white = [(u+r)/2,(v+b)/2,(u+r)/2,(v+b)/2]
  const texture = c => {
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    return t
  }
  return {atlas, map:texture(canvas), emissiveMap:texture(emissive)}
}
