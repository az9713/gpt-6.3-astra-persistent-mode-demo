// Run with node tools/shop-atlas.mjs on a Windows workstation with Microsoft
// JhengHei. The compiled atlas ships with the app. No fonts needed at runtime.
import { chromium } from 'playwright'
import { writeFile, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'

// Fictional local businesses. Each row lines up with a type of room in retail.webp.
// Format: Chinese, English, background, ink, accent, lettering style.
const signs = [
  [
    '康榮大藥房|HONG WING PHARMACY|e9eddc|a72b1e|21817e|rx',
    '百寧西藥房|PAK NING DISPENSARY|13665e|fff2ca|f55343|rx',
    '海安藥業|HOI ON DRUGS|f5f1dd|166454|be2921|rx',
    '仁德大藥行|YAN TAK MEDICINE CO.|06949a|ffffff|f24337|rx',
    '康明眼鏡|Bright Optics|f3f1e8|226392|63c7de|new',
    '悅康藥妝|JOYCARE|10649a|ffffff|efda39|new'
  ],[
    '金都餅家|Golden Bakery|df5c34|fff7c7|f4b21e|gold',
    '花園西餅|Garden Patisserie|f6eed2|835136|b79455|script',
    '利苑麵包|LEE YUEN BAKERY|1c776b|fff0ae|e8c56c|left',
    '恆香蛋糕|HANDMADE CAKES|fab33b|772c24|ed642e|new',
    '鴻福餅店|Hung Fook Cake Shop|822619|f4d798|e9b05a|gold',
    '小麥工房|KOMUGI BAKERY|272421|e9d7b0|b57a45|luxe'
  ],[
    '港島便利|ISLAND 24|f6f4dc|177457|ec4731|mart',
    '惠民超市|VALUE MART|c12526|fff2d6|f6d352|left',
    '日夜百貨|DAY + NIGHT|faf7e0|194d90|ec3423|mart',
    '家家購|Fresh Market|4f881f|fff8dd|f5ba1e|new',
    '合興糧油|HOP HING STORE|eee1c1|aa291c|25725b|gold',
    '優品生活|U•STORE|ef7842|fdf3dc|203a52|new'
  ],[
    '海景茶餐廳|HOI KING RESTAURANT|196954|f1dc94|e5482a|gold',
    '祥記雲吞麵|CHEUNG KEE NOODLES|f8e7ca|af2b20|197a66|gold',
    '榮華燒味|WING WAH BBQ|ce3023|ffe3ad|f4b83e|left',
    '港灣冰室|Harbour Café|e3ebdc|ce512b|134842|script',
    '新城粥麵|SUN SHING CONGEE|782019|f7df98|e1b150|gold',
    '德興小廚|TAK HING KITCHEN|f5deb6|49301e|c0392f|gold'
  ],[
    '花市鮮果|FA SHI FRUIT|18834a|fff5c1|fed33a|left',
    '和記果欄|WO KEE FRUIT|f3d947|bc2c16|237b34|gold',
    '生記菜檔|SANG KEE GREENS|257544|f2eed4|fb722c|gold',
    '朝日果園|MORNING MARKET|ef6437|fff8dc|ffcd39|new',
    '新鮮街市|FRESH ISLAND|388a50|f9f2d7|f5a039|mart',
    '金興生果|KAM HING FRUIT|a72925|fae7a4|ffe55e|gold'
  ],[
    '瑞昌參茸行|SHUI CHEONG GINSENG|72241f|fdd581|dfb164|gold',
    '仁安堂|YAN ON TONG|30342d|eccc85|c23f2b|gold',
    '德信茶莊|TAK SHUN TEA|174535|f5dda5|bf4234|gold',
    '廣發海味|KWONG FAT DRIED SEAFOOD|e6d9ba|a53a29|bb8336|left',
    '永和中藥|WING WO HERBS|7d3321|f9cb72|cea66d|gold',
    '福源藥材|FOOK YUEN HERBAL|b22e1b|ffe9a4|e3c06b|gold'
  ],[
    '時尚坊|maison claire|d8cbb2|2f2925|6e5742|luxe',
    '藝舍|atelier 06|222525|e3dfd2|a89172|luxe',
    '新衣|MODERN|f5f0e7|343638|7e7d79|luxe',
    '港尚|KONG / STUDIO|292631|f5eddb|e6c68f|luxe',
    '晴衣|SUN DAYS|ece6dd|3a3833|aa8671|luxe',
    '純棉|plain cotton|877663|fff4e3|d3b589|luxe'
  ],[
    '金翠珠寶|KAM TSUI JEWELLERY|592021|e8c689|ba8d62|gold',
    '瑞華鐘錶|SWISS TIME|1e3041|f2dfb9|c7ba92|luxe',
    '六星金行|LUK SING GOLD|95241f|fae2a1|dfb970|gold',
    '璀璨|éclat|dcd8cd|775f49|af8c60|luxe',
    '永恆鑽飾|ETERNITY|25201e|f3deba|ceb479|luxe',
    '玉安珠寶|YUK ON|113833|dbc196|bb9764|luxe'
  ],[
    '海港中心|HARBOUR CENTRE|373838|e5d7c0|c5ad8a|luxe',
    '明珠大廈|PEARL BUILDING|785b42|ecd099|d1b683|gold',
    '匯景廣場|GRAND PLAZA|273536|edeeee|c6b794|luxe',
    '華興商業大廈|WAH HING COMMERCIAL BLDG.|c8c2b6|3b3831|68503e|gold',
    '都會廣場|the concourse|333940|f9ead9|b4a698|luxe',
    '明雅酒店|HOTEL LUMIÈRE|1f1c19|eccda4|b78850|luxe'
  ],[
    '一口咖啡|SIP COFFEE|1e3630|eae0cb|ac9779|luxe',
    '茶時光|TEA HOURS|d9d3b9|324e37|9b8d55|new',
    '咖啡工場|COFFEE WORKS|3d2f26|f1ebdd|e4b165|luxe',
    '果然好|Juice Bar|fbf3dc|49843a|f38536|new',
    '朝早|a.m. espresso|f1e6d5|33251c|bb794b|luxe',
    '大吉茶飲|Lucky Tea|a63521|fff2d7|fac778|script'
  ],[
    '港信銀行|HARBOUR BANK|f3f2e9|a5212f|cd2432|bank',
    '東方商業銀行|ORIENTAL COMMERCIAL BANK|193f73|f7f3e5|dc4f3f|bank',
    '華聯銀行|WAH LUEN BANK|218477|fffff0|fae05c|bank',
    '恒富銀行|HANG FU BANK|f4f3ed|23507b|e59a2c|bank',
    '中信匯款|ISLAND REMITTANCE|252c32|fff584|e5ab44|left',
    '環球找換|GLOBAL EXCHANGE|f3ce2e|1b2e46|b83d25|new'
  ],[
    '電訊無限|MOBILE +|2367a6|edf7ff|48cfe3|new',
    '數碼廣場|DIGI WORLD|ed532f|fff4dc|ffc923|left',
    '全速網絡|S P E E D|292736|faf8ee|f33e71|new',
    '手機站|PHONE HUB|ede9dc|272d34|e34f21|new',
    '捷訊|fibre one|357bb8|f8fcfe|9cdde6|new',
    '一線通|smartlink|ecebe7|30383b|269d97|new'
  ]
]
const browsers=[
  process.env.BROWSER_PATH, 
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  chromium.executablePath()
].filter(x=>x&&existsSync(x))
const browser=await chromium.launch({executablePath:browsers[0],headless:true})
try {
  const page=await browser.newPage()
  const atlas=await page.evaluate((signs)=>{
    let seed=812430
    const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=3072
    const c=canvas.getContext('2d')
    const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
    const disc=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
    const ch='"Microsoft JhengHei", sans-serif', caps='Arial, sans-serif', serif='Georgia, serif'
    function lettering(t,x,y,width,height,ink,face=ch,weight=700,shadow=0,stroke=0,tracking=0) {
      c.save()
      c.font=weight+' 100px '+face
      c.textBaseline='alphabetic'; c.textAlign='center'
      c.letterSpacing=tracking+'px'
      const m=c.measureText(t), h=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent
      c.translate(x,y); c.scale(width/m.width,height/Math.max(h,face===ch?80:10))
      if(shadow) {
        c.shadowColor='#100b0a90';c.shadowOffsetX=shadow*.65;c.shadowOffsetY=shadow;c.shadowBlur=shadow*.8
      }
      const dy=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
      if(stroke){c.strokeStyle=ink;c.lineWidth=stroke;c.strokeText(t,0,dy)}
      c.fillStyle=ink;c.fillText(t,0,dy)
      c.restore()
    }
    function gradient(w,h,col) {
      rect(0,0,w,h,col)
      const lights=c.createLinearGradient(0,0,0,h)
      lights.addColorStop(0,'#1b101048')
      lights.addColorStop(.085,'#120f1912')
      lights.addColorStop(.45,'#ffffff18')
      lights.addColorStop(.78,'#dfdcd803')
      lights.addColorStop(.98,'#180e1133')
      lights.addColorStop(1,'#180e117d')
      rect(0,0,w,h,lights)
      const sh=c.createLinearGradient(0,0,w,0)
      sh.addColorStop(0,'#2e221d55'); sh.addColorStop(.035,'#281f1904'); sh.addColorStop(.48,'#f8f5ee07');sh.addColorStop(.95,'#39342804');sh.addColorStop(1,'#170d103f')
      rect(0,0,w,h,sh)
      for(let i=0;i<5;i++) {
        const x=rng()*w,t=rng()*h*.2
        rect(x,0,1+rng()*3,t,'#20180f0a')
      }
    }
    const tail=['藥妝健康','新鮮出爐','全日營業','馳名美食','每日新鮮','正宗老店','新裝上市','珠寶首飾','正門入口','手調飲品','理財中心','最新優惠']
    signs.forEach((row,type)=>row.forEach((split,idx)=>{
      const [cn,en,b,f,a,style]=split.split('|'),bg='#'+b,fg='#'+f,accent='#'+a
      const id=type*6+idx
      c.save()
      c.translate(idx*512,type*112)
      c.beginPath();c.rect(0,0,512,112);c.clip()
      gradient(512,112,bg)
      const old=style==='gold'||style==='rx'
      if(style==='luxe') {
        lettering(en,256,50,Math.min(386,en.length*23),31,fg,idx%2?caps:serif,400,2,0,15)
        lettering(cn,256,86,cn.length*17,12,fg,ch,500,1,0,25)
      } else if(style==='mart') {
        for(const s of [0,1]) {
          rect(0,s?82:5,512,23,fg)
          rect(0,s?76:29,512,5,accent)
        }
        rect(86,3,340,106,bg)
        lettering(en,250,49,285,37,fg,'Arial Black,Arial',900,1,-0,3)
        lettering(cn,254,87,123,19,accent,ch,900,0,4,24)
      } else if(style==='script') {
        lettering(cn,255,39,cn.length*56,39,fg,ch,600,2,1,24)
        lettering(en,256,81,Math.min(318,en.length*19),29,accent,'"Brush Script MT",Georgia',400,1)
      } else if(style==='new') {
        c.save();c.translate(66,55);c.rotate(-.19);disc(0,0,32,accent)
        lettering(en.charAt(0).toUpperCase(),0,0,30,35,fg,caps,900,0,2);c.restore()
        lettering(en,218,55,Math.min(193,en.length*29),35,fg,caps,900,2,1,1)
        rect(333,36,2,37,accent)
        lettering(cn,412,55,Math.min(133,cn.length*33),26,fg,ch,800,1,2,8)
      } else if(style==='left'||style==='bank') {
        c.save();c.translate(70,55)
        if(style==='bank') {
          c.rotate(Math.PI*.25);rect(-25,-25,50,50,accent);rect(-13,-13,26,26,bg);rect(-6,-6,12,12,fg)
        } else {
          disc(0,0,34,accent);disc(0,0,30,bg);disc(0,0,28,accent)
          lettering(cn[0],0,0,36,36,bg,ch,900,0,2)
        }
        c.restore()
        lettering(cn,290,41,Math.min(343,cn.length*58),42,fg,ch,800,2,3,12)
        lettering(en,290,84,Math.min(348,en.length*18),15,fg,caps,700,1,0,9)
      } else {
        if(style==='rx') {
          for(const x of [56,455]) {
            rect(x-30,26,60,60,'#fffdf2')
            rect(x-30,46,60,20,'#b41e1d');rect(x-10,26,20,60,'#b41e1d')
            lettering('Rx',x,56,17,14,'#fffef0',serif,700)
          }
        } else {
          if(idx%2) {
            rect(13,10,486,1.7,accent);rect(13,100,486,1.7,accent)
            rect(13,10,2,91,accent);rect(497,10,2,91,accent)
          }
          rect(444,25,25,45,'#b52419')
          lettering('香',457,38,15,15,'#fff3d4',ch,700)
          lettering('港',457,57,15,15,'#fff3d4',ch,700)
          lettering('創於',53,41,34,12,fg,ch,500)
          lettering('19'+(53+(id*11)%44),54,60,34,10,fg,serif,400)
        }
        lettering(cn,252,42,Math.min(328,cn.length*68),44,fg,ch,900,old?3:1,idx%2?4:2,17)
        lettering(en,255,84,Math.min(342,en.length*17),15,fg,idx%2?caps:serif,800,1,0,7)
      }
      for(const x of [8,502])for(const y of [8,103]){disc(x,y,1.6,'#1d16118e');disc(x-.5,y-1,1.1,'#ebebebca')}
      c.restore()
      // Vertical double-faced light box.
      c.save()
      c.translate(id%24*128,1344+Math.floor(id/24)*416)
      gradient(128,416,bg)
      for(const x of [7,120])rect(x,7,1.5,401,accent)
      for(const y of [7,408])rect(7,y,114,1.5,accent)
      if(style==='rx') {
        rect(49,17,30,71,'#bd221e');rect(28,38,72,30,'#bd221e')
        lettering('Rx',64,54,24,18,'#ffffff',caps,900)
      } else {
        disc(64,54,32,accent);disc(64,54,29,bg)
        lettering(cn[0],64,54,37,37,fg,ch,700,1,1)
      }
      const n=cn.length
      ;[...cn].forEach((letter,i)=>lettering(letter,64,96+260*(i+.5)/n,Math.min(82,340/n),Math.min(68,216/n),fg,ch,900,3,3))
      rect(9,361,111,45,accent)
      lettering(tail[type],64,384,96,19,bg,ch,900,0,2)
      c.restore()
    }))
    // Window stickers, pavement A-boards, price tickets, rate boards and menus.
    const posterLists=[
      ['會員專享','全店優惠','九折','DAILY OFFER'],
      ['每日新鮮','手作麵包','$12','FRESH BREAD'],
      ['人氣之選','冰凍飲品','$8','SUMMER SALE'],
      ['午市套餐','港式奶茶','$48','LUNCH SET'],
      ['時令生果','香甜多汁','$18','FRESH FRUIT'],
      ['足秤正貨','正宗老店','特價','HONG KONG'],
      ['夏日優惠','季末減價','50%','SELECTED ITEMS'],
      ['真金回收','即日金價','999','FINE GOLD'],
      ['商場入口','歡迎光臨','入口','ENTRANCE'],
      ['手調咖啡','即磨精選','$32','COFFEE'],
      ['現鈔找換','歡迎查詢','找換','EXCHANGE'],
      ['無限數據','月費計劃','5G','MOBILE'],
      ['街坊至愛','第二件','半價','BUY TWO'],
      ['即叫即製','熱辣辣','$22','TAKEAWAY'],
      ['新店開張','開幕大酬賓','八折','GRAND OPENING'],
      ['營業時間','歡迎光臨','OPEN','08:00 – 22:00']
    ]
    const prices=['菠蘿油','西多士','叉燒飯','公司三文治','雲吞麵','皮蛋瘦肉粥','凍奶茶','檸檬茶']
    const barbecue=['蜜汁叉燒飯','脆皮燒肉飯','燒鴨瀨粉','油雞飯','雙拼飯','明爐燒鵝飯','上湯菜心','凍檸茶']
    const specials={
      25:['午茶時光','香滑奶茶','$19','AFTERNOON TEA'],
      27:['即日上台','全港覆蓋','$88','MONTHLY PLAN'],
      28:['歡迎使用','電子支付','拍卡','TAP TO PAY'],
      29:['即叫即製','新鮮外賣','$28','TAKEAWAY'],
      30:['業主直接','免佣','招租','SHOP TO LET'],
      31:['新鮮出爐','港式蛋撻','$9','EGG TART']
    }
    for(let id=0;id<32;id++){
      const x=(id%16)*192,y=2592+Math.floor(id/16)*240
      const [a,b,price,end]=specials[id]||posterLists[id%16]
      const bg=['#b52520','#ffcc2e','#004478','#046957','#f7f0dd','#c85b23','#24353a','#9e273a'][id%8]
      const fg=[1,4].includes(id%8)?'#ad241d':'#fff6cf'
      const accent=[1,4].includes(id%8)?'#253030':'#ffcb40'
      c.save(); c.translate(x,y)
      rect(0,0,192,240,bg)
      if(id===13||id===19){
        rect(7,6,178,228,'#f3e4c5')
        lettering(id===13?'茶餐廳餐牌':'燒味飯餐',96,27,140,21,'#a12822',ch,900,0,2)
        const dishes=id===13?prices:barbecue
        const values=id===13?[16,24,52,43,38,32,21,21]:[46,48,48,46,56,65,24,20]
        dishes.forEach((item,j)=>{
          lettering(item,24+item.length*8,57+j*21,item.length*16,13,'#2e3d3a',ch,600)
          lettering('$'+values[j],148,57+j*21,34,12,'#9b231b',caps,800)
          rect(22,66+j*21,144,.7,'#6c483a88')
        })
      } else if(id===26) {
        rect(0,0,192,240,'#20221f')
        lettering('找換 EXCHANGE',96,23,165,18,'#f8d942',ch,900)
        ;['USD','CNY','JPY','SGD','EUR','GBP','AUD'].forEach((item,j)=>{
          const y=57+j*25
          lettering(item,38,y,40,14,'#ebeee2',caps,900)
          lettering(['7.78','1.08','.052','5.92','8.77','9.92','5.13'][j],119,y,83,16,'#f15835','monospace',700)
          rect(12,y+13,168,.8,'#7d7d74')
        })
      } else if(id>15&&id<25){
        rect(4,4,184,232,id%2?'#ffdf43':'#e7eadc')
        lettering(id>=20?'時令生果':a,96,36,150,30,'#242823',ch,700)
        lettering(id>=20?['$18','$22','$25','$28','$32'][id-20]:price,96,125,153,104,'#ae2622',caps+', '+ch,900,0,3)
        lettering(id>=20?'每磅':'每件',96,207,90,23,'#292c2b',ch,600)
      } else {
        lettering(a,96,32,155,25,fg,ch,900,1,2)
        lettering(b,96,69,143,20,accent,ch,600)
        c.save();c.translate(96,141);c.rotate(id%2?-.09:0)
        lettering(price,0,0,148,75,fg,'Arial Black, Arial, '+ch,900,3,1)
        c.restore()
        rect(0,197,192,43,accent)
        lettering(end,96,218,156,13,bg,caps,900)
      }
      c.restore()
    }
    const pixels=c.getImageData(0,0,3072,3072)
    for(let i=0;i<pixels.data.length;i+=4){
      const n=(rng()+rng()+rng()-1.5)*2.3
      pixels.data[i]+=n;pixels.data[i+1]+=n;pixels.data[i+2]+=n
    }
    c.putImageData(pixels,0,0)
    return canvas.toDataURL('image/webp',.93).split(',')[1]
  },signs)
  await mkdir('public/shops',{recursive:true})
  await writeFile('public/shops/signs.webp',Buffer.from(atlas,'base64'))
} finally {
  await browser.close()
}
