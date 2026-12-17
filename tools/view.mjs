import {chromium} from 'playwright'
const args=process.argv.slice(2),port=process.env.PORT||5186
const w=+(process.env.W||1440),h=+(process.env.H||850)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--disable-background-timer-throttling','--ignore-gpu-blocklist','--force-high-performance-gpu']})
try{
 const p=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1})
 p.on('pageerror',e=>console.error('ERROR',e.stack));p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,1800))})
 p.on('requestfailed',r=>console.log('failed',r.url()))
 await p.goto('http://127.0.0.1:'+port+'/?paused&'+(process.env.HUD?'':'clean&')+'quality='+(process.env.Q||'balanced')+(process.env.SEARCH||''))
 console.log(await p.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2');return gl?.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL)}))
 await p.waitForFunction(()=>window.walk||document.querySelector('#stage')?.textContent.includes('error'),null,{timeout:65000})
 for(let shot of args.length?args:['first,0']){
  let [name,...c]=shot.split(',')
  const t=Date.now()
  console.log(name,await p.evaluate(async c=>{const t=performance.now();walk.jump(...c);walk.frame();return [performance.now()-t,walk.stats()]},c.map(Number)))
  await p.waitForTimeout(180)
  await p.screenshot({path:'review/'+name+'.jpg',quality:95})
  console.log('shot in',Date.now()-t,'ms')
 }
 if(process.env.PERF){
  console.log(await p.evaluate(async()=>{
   walk.state.paused=false;walk.auto(true)
   const times=[]
   let end=performance.now()+10000,t=performance.now()
   while(performance.now()<end){await new Promise(requestAnimationFrame);let n=performance.now();times.push(n-t);t=n}
   times.sort((a,b)=>a-b)
   return [walk.state,walk.stats(),times.length,times[Math.floor(times.length*.5)],times[Math.floor(times.length*.95)]]
  }))
 }
}finally{await browser.close()}
