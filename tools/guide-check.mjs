import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--force-high-performance-gpu']})
const report={errors:[],warnings:[],screens:[]},url=pathToFileURL('evidence/index.html').href
await mkdir('review',{recursive:true})
try{
 for(const width of [1440,390]){
  const touch=width<500,height=touch?844:900
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1})
  p.setDefaultTimeout(50000)
  await p.context().setOffline(true)
  p.on('pageerror',e=>report.errors.push(e.message.slice(0,230)))
  p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')report[m.type()+'s'].push(m.text().slice(0,150))})
  p.on('requestfailed',r=>{if(!(r.failure().errorText.includes('ABORTED')&&r.url().includes('.mp4')))report.errors.push(r.url().split('/').pop()+' '+r.failure().errorText)})
  // Ensure an image is completely read before the next selection removes
  // its node or the jump link takes us away from the page.
  const decoded=()=>p.evaluate(async()=>{
    for(const img of document.images)if(img.offsetWidth&&img.src)await img.decode()
  })
  const select=async item=>{await item.click();await decoded()}
  const shot=async label=>{
   const info=await p.evaluate(async()=>{
    const images=[...document.querySelectorAll('img')].filter(v=>v.offsetWidth&&v.src)
    await Promise.all(images.map(v=>v.decode()))
    return {width:innerWidth,content:document.body.scrollWidth,section:location.hash,images:images.length,main:document.querySelector('.stage').clientWidth,rows:document.querySelectorAll('.row').length}
   })
   assert.equal(info.content,info.width)
   assert.ok(info.main>width*.6)
   report.screens.push(info)
   await p.screenshot({path:'review/guide-'+width+'-'+label+'.jpg',fullPage:true,quality:89})
  }
  await p.goto(url+'#views/1')
  await shot('arrival')
  await p.keyboard.press('ArrowRight')
  await decoded()
  assert.equal(await p.locator('#title').innerText().then(t=>t.startsWith('Fortress Hill')),true)
  await select(p.locator('#modes button').nth(1))
  await select(p.locator('.row').nth(4))
  await shot('detail')
  await select(p.locator('#modes button').nth(2))
  await select(p.locator('.row').last())
  await shot('walk')
  if(await p.locator('#modes button[data-mode="5"]').count()){
   await select(p.locator('#modes button[data-mode="5"]'))
   await select(p.locator('.row').last())
   assert.ok((await p.locator('#photo').getAttribute('src')).includes('jog/'))
   await shot('jog')
  }
  await select(p.locator('#modes button').nth(3))
  await select(p.locator('.row').nth(1))
  const box=await p.locator('#slider').boundingBox()
  if(touch)await p.touchscreen.tap(box.x+box.width*.32,box.y+box.height*.5)
  else await p.mouse.click(box.x+box.width*.32,box.y+box.height*.5)
  const value=+await p.locator('#slider').inputValue()
  assert.ok(value>26&&value<36)
  await shot('split')
  for(let i=1;i<=3;i++){
   await p.locator('#variant').selectOption(String(i))
   await p.evaluate(()=>Promise.all(['left','right'].map(id=>document.getElementById(id).decode())))
  }
  await p.locator('#scrub').focus()
  const v=+await p.locator('#scrub').inputValue()
  await p.keyboard.press('ArrowRight')
  assert.equal(+await p.locator('#scrub').inputValue(),v+1)
  if(await p.locator('#modes button[data-mode="4"]').count()){
   await select(p.locator('#modes button').nth(4))
   await select(p.locator('.row').nth(7))
   await p.waitForFunction(()=>!movie.seeking&&movie.readyState>=2&&Math.abs(movie.currentTime-data.groups[4][7].start)<.1)
   await p.evaluate(async()=>{await movie.play()})
   await p.waitForFunction(()=>movie.currentTime>data.groups[4][7].start+.2)
   await p.evaluate(()=>movie.pause())
   await shot('film')
  }
  await select(p.locator('#modes button').nth(0))
  await select(p.locator('.row').nth(5))
  if(!touch){
   await p.locator('#jump').click()
   await p.waitForFunction(()=>!!window.walk)
   report.jump=await p.evaluate(()=>({s:walk.state.s,x:walk.state.x,yaw:walk.state.yaw,pitch:walk.state.pitch,road:walk.route.road(walk.state.s)[1]}))
   assert.equal(report.jump.s,1709)
   assert.equal(report.jump.x,10.356)
   await p.screenshot({path:'review/guide-into-walk.jpg',quality:91})
  }
  await p.close()
 }
 assert.deepEqual(report.errors,[])
 console.log('Offline checks OK',report.screens.length,'views',report.jump,report.warnings)
}finally{
 await writeFile('evidence/guide-check.json',JSON.stringify(report,null,2))
 await browser.close()
}

