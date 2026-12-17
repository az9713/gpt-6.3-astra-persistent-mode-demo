// Start the app first, then run with PORT matching the local development server.
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const port=Number(process.env.PORT||5186)
const browser=await chromium.launch({channel:'chrome',headless:true})
try {
  await mkdir('review',{recursive:true})
  const page=await browser.newPage({viewport:{width:1000,height:585}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  await page.goto('http://127.0.0.1:'+port+'/?s=30.5&paused&clean&quality=low')
  await page.waitForFunction(()=>window.walk!==undefined,null,{timeout:65000})
  const shot=name=>page.screenshot({path:'review/traffic-play-'+name+'.jpg',quality:92})

  // Inspect the same tram immediately before arrival and during dwell.
  const angles=[]
  for(const [name,t] of [['closed',18.3],['open',20.4]]) {
    const swing=await page.evaluate(time=>{
      walk.jump(2.31,-3.01,-.56,-.146,time)
      walk.frame()
      const car=walk.traffic.vehicles.find(v=>v.kind==='tram'&&v.dir===1&&Math.abs(v.s)<5)
      return car.object.children.filter(c=>c.userData.swing).map(c=>Math.abs(c.rotation.y))
    },t)
    assert.equal(swing.length,4)
    angles.push(swing)
    await shot(name)
  }
  assert(angles[0].every(a=>a===0)&&angles[1].every(a=>a>1.4))

  // Enter late in the walk interval, then come back during vehicle green.
  // The app's key handlers and frame loop control both legs of the crossing.
  await page.evaluate(()=>{
    walk.jump(30.5,-10.36,-Math.PI/2,-.093,40.72)
    window.trafficTest={minGap:Infinity,frames:0,overlap:0}
    function check(){
      const sample=window.trafficTest
      sample.frames++
      for(const v of walk.traffic.vehicles){
        const dx=Math.max(0,Math.abs(walk.state.x-v.x)-v.width/2)
        const ds=Math.max(0,Math.abs(walk.state.s-v.s)-v.length/2)
        const gap=Math.hypot(dx,ds)
        sample.minGap=Math.min(sample.minGap,gap)
        if(gap<.15)sample.overlap++
      }
      requestAnimationFrame(check)
    }
    requestAnimationFrame(check)
  })
  await shot('start')
  await page.keyboard.down('w')
  await page.evaluate(()=>walk.state.paused=false)
  for(const [name,x] of [['near',-6.4],['middle',0],['far',6.53],['across',10.18]]) {
    await page.waitForFunction(v=>walk.state.x>=v,x,{timeout:45000})
    await shot(name)
  }
  await page.keyboard.up('w')
  await page.keyboard.down('Shift')
  await page.keyboard.down('s')
  await page.waitForFunction(()=>walk.state.x< -9.8,null,{timeout:45000})
  await page.keyboard.up('s')
  await page.keyboard.up('Shift')
  const result=await page.evaluate(()=>({time:walk.state.time,x:walk.state.x,...window.trafficTest}))
  console.log({angles,result,errors})
  assert.equal(result.overlap,0)
  assert(result.frames>0&&Number.isFinite(result.minGap))
  assert.equal(errors.length,0)
} finally {
  await browser.close()
}
