import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
const dir=process.env.OUT||'review/keyboard'
const url=process.env.FILE?pathToFileURL(process.env.FILE).href:(process.env.URL||'http://127.0.0.1:5186/')
await fs.mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--force-high-performance-gpu','--disable-background-timer-throttling']})
const errors=[],warnings=[],report={url:new URL(url).protocol,errors,warnings}
async function setup(touch){
 const p=await browser.newPage({hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1,viewport:touch?{width:390,height:844}:{width:1536,height:864}})
 if(process.env.FILE)await p.context().setOffline(true)
 p.on('pageerror',e=>errors.push(e.stack?.slice(0,600)))
 p.on('console',m=>{
   if(m.type()==='error')errors.push(m.text().slice(0,600))
   if(m.type()==='warning')warnings.push(m.text().slice(0,500))
 })
 p.on('requestfailed',r=>errors.push(r.url().slice(0,110)))
 p.setDefaultTimeout(90000)
 await p.goto(url)
 await p.waitForFunction(()=>!!window.walk||document.querySelector('#stage')?.textContent.includes('Error'))
 assert.equal(await p.evaluate(()=>!!window.walk),true)
 console.log(touch?'Touch':'Desktop',await p.evaluate(()=>[performance.now(),walk.state,walk.volume,walk.stats()]))
 return p
}
const shot=(p,file)=>p.screenshot({path:dir+'/'+file+'.jpg',quality:93})
const state=p=>p.evaluate(()=>({...walk.state,y:walk.camera.position.y,stats:walk.stats()}))
try{
 let p=await setup(false)
 report.start=await state(p)
 assert.equal(report.start.stats.exposure[0]>0,true)
 await shot(p,'arrival')
 await p.keyboard.press('v')
 assert(await p.evaluate(()=>walk.audio.enabled))
 await p.waitForFunction(()=>walk.audio.state==='running')
 await p.keyboard.press('r')
 await p.keyboard.down('w')
 await p.waitForTimeout(3400)
 await shot(p,'moving')
 await p.keyboard.up('w')
 report.walk=await state(p)
 assert(report.walk.s>3)
 await p.mouse.move(620,431);await p.mouse.down();await p.mouse.move(981,266,{steps:12});await p.mouse.up()
 report.turn=await state(p)
 assert(report.turn.yaw<-.67&&report.turn.pitch>.25)
 await shot(p,'turn')
 await p.keyboard.press('r');await p.keyboard.down('Shift');await p.keyboard.press('Space')
 await p.waitForTimeout(2600);await p.keyboard.up('Shift');await p.keyboard.press('Space')
 report.auto=await state(p)
 assert(!report.auto.auto&&report.auto.s>report.walk.s+6)
 await p.keyboard.press('m')
 await p.getByText('CHOOSE A VIEW').waitFor()
 await p.waitForFunction(()=>walk.audio.state==='suspended')
 const held=(await state(p)).time
 await shot(p,'route')
 report.mapPause={audio:await p.evaluate(()=>walk.audio.state),timeElapsed:(await state(p)).time-held}
 assert.equal(report.mapPause.timeElapsed,0)
 await p.locator('#guide').uncheck();await p.locator('#motion').uncheck()
 assert(!await p.evaluate(()=>walk.state.guided||walk.state.motion))
 await p.locator('#guide').check();await p.locator('#motion').check()
 await p.locator('#stops button').nth(6).click()
 await p.waitForFunction(()=>walk.state.s===1862)
 await p.waitForFunction(()=>walk.audio.state==='running')
 await shot(p,'jump')
 await p.keyboard.press('h');assert(!(await p.locator('#ui').isVisible()))
 await p.keyboard.press('h')
 await p.keyboard.press('m')
 await p.locator('#chart svg').click({position:{x:144,y:140}})
 await p.waitForFunction(()=>walk.state.s>2600)
 report.trace=await state(p)
 await p.keyboard.press('v')
 // Start looking across King's Road as the walk signal comes on. From this
 // point the only movement commands are real Chrome keyboard events.
 await p.evaluate(()=>walk.jump(30.5,-10.62,-Math.PI/2,-.093,26.25))
 await p.keyboard.down('w')
 await p.waitForFunction(()=>walk.state.x> -5)
 await shot(p,'crossing')
 await p.waitForFunction(()=>walk.state.x>9.8)
 await p.keyboard.up('w')
 report.cross=await state(p)
 assert(report.cross.x>9.5)
 await p.keyboard.press('r')
 await p.keyboard.down('w');await p.waitForTimeout(1500);await p.keyboard.up('w')
 await shot(p,'north-side')
 await p.keyboard.press('m')
 await p.locator('#stops button').last().click()
 await p.locator('#finish').waitFor()
 await shot(p,'arrival-central')
 await p.locator('#finish').click()
 await p.waitForFunction(()=>walk.state.s<.01)
 report.reset=await state(p)
 // Read the actual GPU adaptation texture throughout two mouse tilts.
 // Keep the shadowed pavement and the high sun in the same field probe.
 await p.evaluate(()=>walk.jump(1328,-9.66,-1.348,-.872,3))
 async function readings(seconds){
  return p.evaluate(async seconds=>{
   const t=performance.now(),samples=[]
   let next=0
   while(performance.now()-t<seconds*1000){
     await new Promise(requestAnimationFrame)
     const dt=(performance.now()-t)*.001
     if(dt>=next){
      const [gain,luma,target]=walk.post.exposure()
      samples.push({dt:+dt.toFixed(3),gain,luma,target});next=dt+.13
     }
   }
   return samples
  },seconds)
 }
 const shade=await readings(.84)
 await shot(p,'down')
 await p.mouse.move(784,789);await p.mouse.down();await p.mouse.move(784,43,{steps:4});await p.mouse.up()
 const up=await readings(2.36)
 await shot(p,'up')
 await p.mouse.move(784,43);await p.mouse.down();await p.mouse.move(784,789,{steps:4});await p.mouse.up()
 const down=await readings(3.81)
 report.adaptation={shade,up,down}
 console.log('GPU meter',shade.at(-1),up.at(-1),down.at(-1))
 assert(up.at(-1).gain<.9*shade.at(-1).gain)
 assert(down.at(-1).gain>1.1*up.at(-1).gain)
 report.adaptation.settledWindows=[]
 for(const sweep of [up,down]){
  assert(sweep.some(r=>Math.abs(r.gain-r.target)>.04),'Exposure snapped instantly')
  // Vehicles keep passing beneath the camera. Require a sustained lock
  // against a stable target, not a specific instantaneous last frame.
  const window=sweep.map((_,i)=>sweep.slice(i,i+5)).find(w=>
    w.length===5&&w.at(-1).dt-w[0].dt>.49&&
    Math.max(...w.map(v=>v.target))-Math.min(...w.map(v=>v.target))<.081&&
    w.every(v=>Math.abs(v.gain-v.target)<.117))
  assert(window,'No sustained exposure lock')
  report.adaptation.settledWindows.push([window[0].dt,window.at(-1).dt])
 }
 if(process.env.SWITCH){
   report.preSwitch=await state(p)
   await p.keyboard.press('m')
   await p.locator('#quality').selectOption('low')
   await p.waitForFunction(()=>window.walk?.state.quality==='low')
   report.postSwitch=await state(p)
   for(const k of ['x','s','yaw','pitch'])assert(Math.abs(report.preSwitch[k]-report.postSwitch[k])<.01)
   await shot(p,'performance')
 }
 await p.close()
 if(!process.env.SKIPTOUCH){
  p=await setup(true)
  const cdp=await p.context().newCDPSession(p)
  const ev=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id,radiusX:5,radiusY:5,force:.5}))})
  await shot(p,'phone')
  await ev('touchStart',[[87,748]])
  await ev('touchMove',[[87,701]])
  await p.waitForTimeout(1700)
  await ev('touchEnd',[])
  await ev('touchStart',[[183,470]])
  for(let i=1;i<=8;i++)await ev('touchMove',[[183+15*i,470-9*i]])
  await ev('touchEnd',[])
  report.touch=await state(p)
  assert(report.touch.s>1.3&&report.touch.yaw<-.68&&report.touch.pitch>.39)
  await p.locator('#location').tap()
  await p.locator('#map').waitFor({timeout:2200})
  await shot(p,'phone-map')
  await p.locator('#stops button').nth(10).tap()
  await p.waitForFunction(()=>walk.state.s===2994)
  await p.setViewportSize({width:844,height:390})
  await p.waitForTimeout(450);await shot(p,'phone-landscape')
  await p.locator('#straight').tap()
  await p.locator('#auto').tap()
  await p.waitForTimeout(1600)
  report.touchWalk=await state(p)
  assert(report.touchWalk.s>2995)
  await p.close()
 }
 assert.deepEqual(errors,[])
 console.log('Live checks passed',JSON.stringify({walk:report.walk.s,cross:report.cross.x,trace:report.trace.s,touch:report.touchWalk?.s,warnings:warnings.length}))
}finally{
 await fs.writeFile(dir+'/report.json',JSON.stringify(report,null,2))
 await browser.close()
}

