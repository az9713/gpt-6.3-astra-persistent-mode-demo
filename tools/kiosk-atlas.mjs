// Street print is drawn to one local WebP so players do not need CJK fonts.
// The photographs come from the simulation and its own campaign textures.
import {chromium} from 'playwright'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
const city=process.argv[2]||join(tmpdir(),'shoprefs')
const frames=['causeway','market','station','landmark','wanchai','sogo','admiralty','bbq']
const img=async(path,format)=>'data:image/'+format+';base64,'+(await readFile(path)).toString('base64')
const input=[await img('public/shops/campaigns.webp','webp')]
for(const name of frames){
  try {input.push(await img(join('review','shop-walk-'+name+'.jpg'),'jpeg'))}
  catch{input.push(await img(join(city,'walk-'+name+'.jpg'),'jpeg'))}
}
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
  const page=await browser.newPage()
  const result=await page.evaluate(async urls=>{
    const images=await Promise.all(urls.map(async url=>{
      const image=new Image()
      image.src=url
      await image.decode()
      return image
    }))
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=2048
    const c=canvas.getContext('2d',{alpha:false})
    const cjk='"Microsoft JhengHei",sans-serif',news='"PMingLiU","Microsoft JhengHei",serif'
    const serif='Georgia,serif',sans='Arial,sans-serif',hand='"DFKai-SB","Microsoft JhengHei",sans-serif'
    const cream='#fffcf1',black='#141919',red='#c92d1b'
    let seed=3872
    const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    function block(x,y,w,h,color){
      c.fillStyle=color
      c.fillRect(x,y,w,h)
    }
    function ramp(x,y,X,Y,colors){
      const gradient=c.createLinearGradient(x,y,X,Y)
      colors.forEach((col,j)=>gradient.addColorStop(j/(colors.length-1),col))
      return gradient
    }
    function type(text,x,y,w,h,color=black,font=cjk,weight=800,space=1,shadow=false){
      c.save()
      c.font=weight+' 100px '+font
      c.textAlign='center'
      c.textBaseline='alphabetic'
      c.letterSpacing=space+'px'
      const m=c.measureText(text)
      c.translate(x,y)
      c.scale(w/Math.max(m.width,1),h/Math.max(1,m.actualBoundingBoxAscent+m.actualBoundingBoxDescent))
      if(shadow){
        c.shadowColor='#0e0d0b8c'
        c.shadowBlur=2
        c.shadowOffsetX=1
        c.shadowOffsetY=1.6
      }
      c.fillStyle=color
      c.fillText(text,0,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5)
      c.restore()
    }
    function tile(x,y,w,h,fill,render){
      c.save();c.translate(x,y)
      c.beginPath();c.rect(0,0,w,h);c.clip()
      if(fill)block(0,0,w,h,fill)
      render()
      c.restore()
    }
    function photo(n,x,y,w,h,focus=.5){
      const source=images[n<9?0:n-8]
      let sx=0,sy=0,sw=source.width,sh=source.height
      if(n<9){
        sx=n%3*512+4
        sy=Math.floor(n/3)*1024/3+3
        sw=504
        sh=335
      }
      if(sw/sh>w/h){sx+=(sw-w*sh/h)*focus;sw=w*sh/h}
      else{sy+=(sh-h*sw/w)*.5;sh=h*sw/w}
      c.drawImage(source,sx,sy,sw,sh,x,y,w,h)
    }
    function barcode(x,y,w,h){
      block(x,y,w,h,'#efefed')
      let q=3
      while(q<w-4){
        const a=Math.ceil(r()*2)
        block(x+q,y+2,a,h-6,black)
        q+=a+1+(r()<.24)
      }
      type('9 773415 106856',x+w/2,y+h-2,w*.87,2.4,black,sans,500)
    }
    // Twenty magazine fronts, with an unprinted band where the cover folds.
    const magazines=[
      ['LUNE','夏日光影',0,'#e8cb90','GOLD & GEMS','珠寶設計專輯'],
      ['錶藝','機芯新作',1,'#f5eeee','THE MARINE ISSUE','探索海洋深處'],
      ['食在香港','街坊冰室',2,'#dd2f16','SUMMER DRINKS','古早味凍檸茶'],
      ['RUN+','一起起跑',3,'#cbfd29','TRAINING PLAN','夜跑港島'],
      ['mode','香水誌',4,'#51283e','EAU DE PARFUM','芳香之旅'],
      ['FORM','型格夏季',5,'#f8eedc','MENSWEAR','墨鏡特集'],
      ['MAISON','手袋工藝',6,'#7a1710','ITALIAN LEATHER','傳統與革新'],
      ['數碼誌','新機試聽',7,'#00aab0','HEADPHONES','無線耳機推介'],
      ['味道','茶樓風情',8,'#f9e049','BRUNCH IN TOWN','一盅兩件'],
      ['港島周刊','街頭快拍',9,'#ef2814','PHOTO DIARY','銅鑼灣一日遊'],
      ['好煮意','時令水果',10,'#20551b','LOCAL MARKETS','新鮮街市指南'],
      ['都會','交通網絡',11,'#030f28','ARCHITECTURE','地鐵設計'],
      ['the Edit','城市時尚',12,'#eee3d8','THE GALLERY','設計生活'],
      ['鏡頭','街道實錄',13,'#ee2626','THE CAMERA','灣仔散步'],
      ['PICTURE','城市空間',14,'#f4f89f','THE ART ISSUE','燈箱與招牌'],
      ['建築','城市規劃',15,'#0c5c76','URBAN LIVING','香港建築'],
      ['醇味','燒味名店',16,'#f8cd27','FLAVOURS','隱世美食'],
      ['VISION','新世代',5,'#ffdee3','NEW FACES','夏季特輯'],
      ['JOURNAL','海洋探索',1,'#fab729','TIME & TIDE','潛水錶進化史'],
      ['美妍','清新妝容',0,'#a70036','SKIN & BEAUTY','夏日護膚']
    ]
    magazines.forEach(([name,heading,pic,ink,info,sub],id)=>{
      tile(id%10*204,Math.floor(id/10)*272,204,272,'#f6f3e9',()=>{
        const contrast=[2,4,6,7,9,10,11,13,15,19].includes(id)
        const framed=[1,4,9,13,18].includes(id)
        const inset=framed?8:0
        if(framed)block(0,0,204,272,['#bc271e','#122b3f','#debd70'][id%3])
        photo(pic,inset,inset,204-inset*2,272-inset*2,id===0?.53:id===5?.48:.5)
        const independent=contrast||id%5===3
        if(independent)block(inset,inset,204-inset*2,49,contrast?'#efece3':'#141e34')
        else block(0,0,204,95,ramp(0,0,0,95,['#10131a59','#13162b00']))
        const latin=/^[A-Za-z]/.test(name)
        type(name,102,inset+23,Math.min(173,name.length*(latin?49:56)),latin?33:35,ink,
          latin?(id%3===0?serif:sans):[1,8,16].includes(id)?hand:cjk,latin&&id%3===0?500:900,
          latin?0:7,!independent)
        type('HONG KONG     07    SUMMER EDITION     HK$ 38',101,inset+45,163,4.1,contrast?black:cream,sans,700,6)
        block(0,145,204,127,ramp(0,150,0,272,['#0a081000','#161315ab']))
        if(id%3===1){
          block(11,133,65,20,ink)
          type('限定特刊',43,143,54,13,contrast?cream:black)
        }else{
          c.fillStyle=contrast?ink:'#ef3620'
          c.beginPath();c.arc(163,152,24,0,2*Math.PI);c.fill()
          type('特集',163,149,32,14,cream)
          type('VOL. '+(12+id),163,163,25,5,cream,sans)
        }
        type(info,81,196,133,10,cream,sans,800,4,true)
        type(heading,102,220,164,28,id%4===1?'#ffe034':cream,cjk,900,4,true)
        type(sub,70,248,110,12,cream,cjk,700,4)
        barcode(138,235,51,23)
        block(0,0,12,272,ramp(0,0,12,0,['#12100e5f','#fffef553','#fffef500']))
      })
    })
    // Newspaper fronts on the folded bundles. The body is small but legible
    // at atlas size and written specifically for this fictional edition.
    const editions=[
      ['港島日報','ISLAND DAILY','電車漫遊  留住街角風情',9,11,'#cf1719'],
      ['香港商訊','THE HARBOUR POST','中環新貌  商場換新裝',12,15,'#16548a'],
      ['東區晨報','EASTERN MORNING','北角老店  街坊細說從前',16,10,'#007a69'],
      ['城市焦點','CITY FOCUS','盛夏特輯  重遊銅鑼灣',14,13,'#dc3712']
    ]
    const lines=[
      '一路沿著電車路，從北角到中環，眼前景物不斷轉變。',
      '街坊早上到茶樓飲茶，記者沿街走訪傳統店舖。',
      '有店主說，最難忘的是老街坊見面時的一聲問候。',
      '六月陽光燦爛，雙層電車在鬧市中緩緩駛過。',
      '午後在街角冰室喝杯凍檸茶，慢慢欣賞窗外風景。',
      '從前的舊照片裏，許多熟悉的店舖仍清晰可見。'
    ]
    editions.forEach(([name,en,title,pic,other,ink],id)=>{
      tile(id*512,544,512,400,'#f0efe9',()=>{
        block(10,8,492,4,ink)
        block(10,17,228,72,id%2===0?ink:'#f2f0e9')
        type(name,123,46,208,42,id%2===0?cream:ink,id===1?news:hand,900,5)
        type(en,122,80,168,8,id%2===0?cream:black,serif,700,10)
        type('星期日   早報   A1',286,30,80,12,black)
        type('七月號',286,56,72,22,ink,news)
        type('HONG KONG   HK$10',286,78,78,7,black,sans)
        photo(other,335,17,166,72)
        block(10,95,492,2,black)
        type('即日速遞       港島新聞       財經快訊       文娛體育       城市生活       消費情報       天氣預報',256,107,481,10,ink)
        block(10,118,492,3,ink)
        type(title,255,151,482,43,black,id===2?news:cjk,900,-1)
        photo(pic,11,183,289,156)
        type('本報記者攝於港島。更多街頭故事詳見內頁。',127,350,222,8.4,black,cjk,600)
        type('街坊細說街頭故事',404,195,182,21,ink,cjk,800)
        c.fillStyle='#222'
        c.font='7px '+cjk
        c.textAlign='left';c.textBaseline='top'
        for(let k=0;k<20;k++)c.fillText(lines[(k+id)%lines.length],311,213+k*8.4,188)
        for(let k=0;k<3;k++)c.fillText(lines[k+1]+lines[k+2],11,360+k*8.5,292)
        block(10,391,492,2,ink)
        block(0,0,512,400,ramp(0,0,0,400,['#a49b801a','#fffce245','#70614b1f']))
      })
    })
    const kiosks=[
      ['永發報紙檔','WING FAT NEWS','#c3311b','#ffd342','北角   NORTH POINT',2],
      ['天后書報社','TIN HAU PRESS','#075297','#eff7ed','英皇道   KING’S ROAD',7],
      ['德記書報攤','TAK KEE NEWS','#176148','#fff7ce','灣仔   WAN CHAI',1],
      ['中環報社','CENTRAL NEWS','#8a1d24','#fff3d4','德輔道中   DES VOEUX ROAD CENTRAL',0]
    ]
    kiosks.forEach(([name,en,bg,fg,district,pic],id)=>{
      tile(id%2*1024,944+Math.floor(id/2)*112,1024,112,bg,()=>{
        block(3,3,1018,2,fg)
        block(3,107,1018,2,fg)
        type(name,232,54,385,69,fg,id%2?cjk:hand,900,18,true)
        block(457,18,2,76,fg)
        type(en,638,42,315,33,cream,sans,900,3,true)
        type(district,638,82,302,14,fg,cjk,600,4)
        block(811,14,194,84,'#f3eee3')
        type('報紙雜誌',908,40,167,31,bg)
        type('電話卡・飲品',908,77,170,20,black)
      })
      tile(id*512,1168,512,256,bg,()=>{
        photo(pic,204,0,308,256,.43)
        block(155,0,157,256,ramp(155,0,312,0,[bg,bg+'00']))
        const slogan=['夏日冰涼','暢遊全城','分秒必爭','自在閃耀'][id]
        type(slogan,139,77,231,52,fg,cjk,900,1,true)
        type(['港式凍檸茶','無線新體驗','潛水機械錶','瑰麗珠寶'][id],122,143,190,32,cream,cjk,700)
        type(['FRESH LEMON TEA','STUDIO WIRELESS','DEEP DIVING','GOLD EDITION'][id],115,199,182,13,fg,sans,700,13)
      })
      tile(id%2*1024,1544+Math.floor(id/2)*72,1024,72,bg,()=>{
        const strap=[
          ['冰凍飲品  ・  本地報章','COLD DRINKS   /   DAILY PRESS'],
          ['全港通用  上網儲值卡','PREPAID SIM CARDS      5G'],
          ['新書上架   雜誌專賣','LATEST TITLES   /   MAGAZINES'],
          ['本地報章   中外雜誌','DAILY NEWS & MAGAZINES']
        ][id]
        type(strap[0],248,36,418,38,fg,cjk,900,6,true)
        block(496,12,3,49,fg)
        type(strap[1],749,36,458,28,cream,sans,800,3,true)
      })
    })
    const cards=[
      ['凍水','$5','#ffce2b'],['報紙','$10','#f07440'],['雜誌','$38','#ece4bb'],['電話卡','$48','#efbe3e'],
      ['漫遊','5G','#1577a3'],['全日通','30GB','#ba4d24'],['儲值卡','10GB','#254673'],['上網','4.5G','#2a7855'],
      ['薄荷','MINT','#275074'],['藍莓','BERRY','#4b417c'],['原味','CLASSIC','#9a2d21'],['香橙','ORANGE','#c67f31'],
      ['現金','CASH','#e7e8dc'],['新到','NEW','#ffc725'],['清水','WATER','#1666a5'],['港島','ISLAND','#05687b']
    ]
    cards.forEach(([label,value,bg],id)=>tile(128*id,1424,128,120,bg,()=>{
      if(id<4){
        c.translate(63,58);c.rotate(-.07)
        type(label,0,-26,95,32,'#2b2520',hand,700,7)
        type(value,0,21,92,44,'#7c2319',hand,800,1)
        block(-47,49,98,2,'#922415')
        return
      }
      const light=id===12||id===13
      block(0,71,128,49,light?'#443025':'#f4f4ed')
      type(label,64,35,98,35,light?red:cream,cjk,900)
      type(value,64,90,98,21,light?cream:bg,sans,900)
      block(6,108,116,3,bg)
    }))
    for(let id=0;id<6;id++)tile(256*id,1688,256,168,'#f2f2e8',()=>{
      block(4,5,248,35,id%2?'#a22916':'#172429')
      type('港島速遞   ISLAND EXPRESS',128,22,219,16,cream,cjk)
      type('HKI  '+(13742+453*id)+'  •  '+(id+1)+'/8',93,57,164,18,black,sans)
      type('易碎物品  小心輕放',91,86,145,17,red)
      type('貨運部     香港島  /  港島區',94,108,152,11,black)
      barcode(7,122,170,41)
      for(let i=0;i<11;i++)for(let j=0;j<11;j++){
        if(r()>.5)block(186+i*5,48+j*5,5,5,black)
      }
      type(['東區','灣仔','北角','天后','中區','中環'][id],214,136,54,22,black)
    })
    tile(1536,1688,512,168,'#c0c1b7',()=>{
      for(let i=0;i<168;i+=3){
        const col=60+r()*85
        block(0,i,512,1+r(),'rgb('+col+','+(col+2)+','+(col-4)+')')
        block(0,i+2,512,1,'#eee9db')
        if(r()>.5)block(r()*512,i,r()*81,1.2,['#394853','#b66051','#334c69'][i%3])
      }
    })
    const packages=[
      ['凍檸茶','LEMON TEA','#87291e'],['港島礦泉','WATER','#1a614f'],['精選水果','FRESH FRUIT','#903b1a'],['陶瓷餐具','FRAGILE','#492c20'],
      ['香滑牛奶','MILK','#283962'],['雞蛋麵','NOODLES','#8c2924'],['港式點心','DIM SUM','#90431d'],['海味乾貨','DRIED SEAFOOD','#314134']
    ]
    packages.forEach(([label,en,ink],id)=>tile(256*id,1856,256,192,id%3===0?'#d5a362':'#bb8a56',()=>{
      for(let j=0;j<260;j+=3)block(j,0,1,192,'#58331c0d')
      block(6,9,244,2,ink)
      block(6,179,244,2,ink)
      type(label,129,71,194,41,ink,cjk,900,7)
      type(en,128,111,165,17,ink,sans,800,16)
      const qty=['24 × 330 ml','24 × 500 ml','8 kg','12 SETS','24 × 250 ml','6 kg','24 × 180 g','10 kg'][id]
      type('↑↑          '+qty,102,149,163,19,ink,sans,800,4)
      block(204,131,34,35,ink)
      type('乾',221,148,24,21,'#c69d77')
      block(0,0,256,192,ramp(0,0,0,192,['#382c220c','#fff8d509','#2517082b']))
    }))
    const pixels=c.getImageData(0,0,2048,2048)
    for(let j=0;j<pixels.data.length;j+=4){
      const delta=(r()-.5)*(j<2048*1856*4?6:13)
      for(let i=0;i<3;i++)pixels.data[j+i]+=delta
    }
    c.putImageData(pixels,0,0)
    const packed=document.createElement('canvas')
    packed.width=packed.height=1536
    const g=packed.getContext('2d',{alpha:false})
    g.imageSmoothingQuality='high'
    g.drawImage(canvas,0,0,packed.width,packed.height)
    return packed.toDataURL('image/webp',.87)
  },input)
  const data=Buffer.from(result.split(',')[1],'base64')
  await mkdir('public/kiosk',{recursive:true})
  await writeFile('public/kiosk/print.webp',data)
  console.log('Kiosk print atlas',data.length,'bytes')
}finally{await browser.close()}
