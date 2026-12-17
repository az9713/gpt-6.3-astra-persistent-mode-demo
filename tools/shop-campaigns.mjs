// Bake original advertising copy and directory lettering for machines without
// Traditional Chinese fonts. Run from the repository root in desktop Chrome.
import {chromium} from 'playwright'
import {writeFile} from 'node:fs/promises'

const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage()
  const file=await page.evaluate(async()=>{
    const cvs=document.createElement('canvas')
    cvs.width=cvs.height=2048
    const g=cvs.getContext('2d')
    const cjk='"Microsoft JhengHei",sans-serif',sans='Arial,sans-serif',serif='Georgia,serif'
    const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
    const linear=(w,h,tints)=>{
      const gradient=g.createLinearGradient(0,0,w,h)
      tints.forEach((c,i)=>gradient.addColorStop(i/(tints.length-1),c))
      return gradient
    }
    function type(text,x,y,w,h,color,font=cjk,weight=700,track=1,shadow=0){
      g.save()
      g.font=weight+' 100px '+font
      g.fillStyle=color
      g.textAlign='center'
      g.textBaseline='alphabetic'
      g.letterSpacing=track+'px'
      const m=g.measureText(text)
      const d=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent
      g.translate(x,y);g.scale(w/m.width,h/d)
      if(shadow){
        g.shadowColor='#1512199c'
        g.shadowOffsetX=shadow*.6
        g.shadowOffsetY=shadow
        g.shadowBlur=shadow*.73
      }
      g.fillText(text,0,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5)
      g.restore()
    }
    function tile(x,y,w,h,draw){
      g.save();g.translate(x,y)
      g.beginPath();g.rect(0,0,w,h);g.clip()
      draw()
      g.restore()
    }
    const brands=[
      ['SOGO','#0663a2','#e1dfd5'],
      ['HYSAN PLACE','#f5e6c5','#282822'],
      ['置地廣場中庭  LANDMARK ATRIUM','#dcb37c','#221e1a'],
      ['','#444743','#bdbfb9'],
      ['SOGO','#0d578a','#e0ded9'],
      ['AURUM','#efd3a2','#271d17'],
      ['maison claire','#f9eee2','#232520'],
      ['DELPHINE','#ede9e1','#253534'],
      ['永恆鑽飾  ETERNITY','#fee3b7','#422221'],
      ['SWISS TIME','#ede5cc','#182637'],
      ['MAGNOLIA','#efeadc','#221e1a'],
      ['MODERN','#1d2324','#efece6'],
      ['ROYALE','#dfba7a','#003934'],
      ['KONG / STUDIO','#f4ece0','#302d2e'],
      ['VÉRITÉ','#fdf2e1','#4f2220'],
      ['AMBRÉ','#e9d6ac','#1c211f'],
      ['HYSAN PLACE   希慎廣場','#f5edcd','#252319'],
      ['LANDMARK','#dfc493','#201c1a'],
      ['崇光百貨   SOGO','#165886','#e2e0dc'],
      ['SOGO','#ecf4ff','#0c5485'],
      ['銅鑼灣   CAUSEWAY BAY','#e7eceb','#197570'],
      ['MEZZANINE    1 / F','#e7daba','#2c2924'],
      ['ISLAND  COLLECTION','#fff7e6','#183631'],
      ['新裝開幕  GRAND OPENING','#f8f3d7','#ab281d']
    ]
    brands.forEach(([title,ink,bg],id)=>tile(id%4*512,Math.floor(id/4)*112,512,112,()=>{
      rect(0,0,512,112,bg)
      rect(0,0,512,112,linear(0,112,['#0c0d1040','#fcf6e908','#29222e11']))
      if(!title)return
      const h=id===0||id===4||id===19?55:id===2?18:id===16?26:32
      const w=id===0||id===19?209:id===4?359:Math.min(439,title.length*33)
      if(id===4){
        for(let i=0;i<512;i+=2)rect(i,0,1,112,'#221b140e')
      }
      const isCJK=/[^\u0000-\u00ff]/.test(title)
      type(title,256,56,w,h,ink,isCJK?cjk:[0,3,4,11,13,19].includes(id)?sans:serif,
        [0,4,19].includes(id)?800:500,id===2?2:11,[0,4].includes(id)?4:2)
    }))
    const themes=[
      ['#033e39','#006658','#fff4e5','ÉCLAT','盛夏光采','HAUTE JOAILLERIE'],
      ['#091525','#122d45','#eef2f4','MERIDIAN','潛入深海','AUTOMATIC   /   300 M'],
      ['#ec5a12','#ffb829','#fffceb','阿檸冰室','凍檸茶','FRESHLY BREWED'],
      ['#180c4c','#23359b','#e3ff3c','SHIFT','快人一步','RUN THE ISLAND'],
      ['#d9608e','#fec2d0','#292520','FLEUR','初夏花語','EAU DE PARFUM'],
      ['#680f18','#c42127','#fff6dc','FRAME','自成一格','EYEWEAR   /   HONG KONG'],
      ['#833213','#c8852e','#ffefd4','AMBRÉ','夏日系列','THE SUMMER EDIT'],
      ['#01344e','#0ea2ac','#f2fefe','wave','聲臨其境','WIRELESS   /   STUDIO'],
      ['#601f1a','#ae3020','#ffe2a4','福滿樓','即叫即蒸','CANTONESE DIM SUM']
    ]
    themes.forEach(([start,end,fg,title,cn,sub],i)=>tile(640*(i%3),688+Math.floor(i/3)*256,640,256,()=>{
      rect(0,0,640,256,linear(640,230,[start,end]))
      const serifTitle=[0,1,4,6].includes(i)
      if(!serifTitle){
        g.lineWidth=3
        for(let n=0;n<11;n++){
          g.beginPath();g.arc(600,240,54+n*11,0,Math.PI*2);g.strokeStyle='#fffdd326';g.stroke()
        }
      }
      const titleCN=i===2||i===8
      type(title,320,90,Math.min(title.length*(titleCN?104:77),524),titleCN?76:69,fg,titleCN?cjk:serifTitle?serif:sans,
        titleCN?800:serifTitle?400:900,titleCN?16:serifTitle?14:4,titleCN?4:0)
      type(cn,320,161,cn.length*44,32,fg,cjk,600,24)
      type(sub,320,212,Math.min(376,sub.length*15),14,fg,sans,700,18)
    }))
    const shops=[
      ['仁德牙科','DENTAL CLINIC','#19405f','#fff5d9','7/F'],
      ['滙富找換','EXCHANGE','#f6d039','#9d2319','2/F'],
      ['金龍酒樓','SEAFOOD RESTAURANT','#a32820','#ffe397','3/F'],
      ['新星美容','BEAUTY SPA','#c55470','#fff2d3','9/F'],
      ['視光中心','OPTICAL','#f8f7ee','#155877','1/F'],
      ['物理治療','PHYSIO','#33906d','#fff3cf','6/F'],
      ['香港琴行','MUSIC CENTRE','#193047','#f3dfa7','8/F'],
      ['雲南米線','NOODLES','#da4129','#faf4d5','5/F'],
      ['城市健身','CITY GYM','#1d2228','#efe423','2/F'],
      ['心怡診所','MEDICAL CLINIC','#fbf5e1','#216c67','8/F'],
      ['輝記燒味','ROAST SHOP','#b02922','#ffedb3','1/F'],
      ['語言學校','LANGUAGE CENTRE','#186db4','#ebefd7','9/F'],
      ['天星旅遊','STAR TRAVEL','#f4f0e3','#3568a8','11/F'],
      ['足浴養生','FOOT SPA','#773c33','#f5d79b','3/F'],
      ['天天素食','VEGETARIAN','#368348','#fffbd7','2/F'],
      ['中醫診所','CHINESE MEDICINE','#e7e1bf','#882f29','12/F'],
      ['珠寶鑑定','GEM LAB','#173d3e','#efc489','13/F'],
      ['新髮型屋','HAIR SALON','#d45c41','#fff3d5','9/F'],
      ['華峰地產','PROPERTY','#9d2d20','#fffbd5','1/F'],
      ['舞蹈中心','DANCE STUDIO','#dfb6bb','#733948','10/F'],
      ['日式料理','SUSHI BAR','#fff7e9','#211f21','6/F'],
      ['影像工作室','PHOTO STUDIO','#1c313a','#f7edcf','11/F'],
      ['洗衣專門店','LAUNDRY','#2191a1','#fffcdd','2/F'],
      ['拳擊會','BOXING CLUB','#f1dc35','#222429','7/F']
    ]
    for(let k=0;k<8;k++)tile(512*(k%4),1504+Math.floor(k/4)*272,512,272,()=>{
      if(k===7){
        g.translate(256,139);g.scale(1.05,1.05)
        // Shop identifier through the triple-height glazing at Hysan Place.
        const apple=new Path2D('M 0 -54 C 23 -64 46 -78 68 -57 L 81 -43 C 48 -23 46 19 85 35 C 82 58 62 88 47 97 C 30 108 18 92 0 93 C -19 92 -33 109 -48 98 C -85 69 -107 8 -86 -34 C -67 -71 -46 -78 0 -54 Z M -5 -71 C -4 -100 14 -118 40 -122 C 38 -98 24 -72 -5 -71 Z')
        g.fillStyle='#fffef6';g.fill(apple);return
      }
      if(k===6){
        rect(0,0,512,272,'#e6e4d8')
        for(let i=0;i<512;i+=2)rect(i,0,1,272,'#4a4b4d1e')
        type('SOGO',256,135,400,92,'#09558d',sans,800,5,7)
        return
      }
      for(let row=0;row<2;row++)for(let col=0;col<2;col++){
        const id=(k*4+row*2+col)%shops.length
        const [name,en,bg,fg,floor]=shops[id]
        const x=col*256,y=row*136
        rect(x,y,256,136,'#433c32')
        rect(x+3,y+4,250,128,bg)
        type(name,x+128,y+48,name.length*44,38,fg,cjk,800,4)
        type(en,x+101,y+95,151,14,fg,sans,800,2)
        type(floor,x+211,y+94,48,19,fg,sans,900)
      }
    })
    return cvs.toDataURL('image/webp',.97)
  })
  await writeFile('public/shops/ad-type.webp',Buffer.from(file.split(',')[1],'base64'))
} finally{await browser.close()}
