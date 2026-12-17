import {chromium} from 'playwright'
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--force-high-performance-gpu','--disable-background-timer-throttling']})
try{
 const p=await b.newPage({viewport:{width:1600,height:900}})
 p.on('pageerror',e=>console.error(e));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,900))})
 await p.addInitScript(()=>{window.profile=[]})
 await p.goto('http://127.0.0.1:5186/?paused&quality='+(process.env.Q||'balanced'))
 await p.waitForFunction(()=>window.walk,null,{timeout:60000})
 console.log(await p.evaluate(()=>[performance.now(),walk.stats(),walk.state]))
 await p.locator('#sound').click()
 for(let s of [0,1333,1801,2386,3192,4000,4630]){
  let data=await p.evaluate(s=>{
   window.profile=[]
   let start=performance.now()
   walk.jump(s)
   let sum=0,times={}
   for(let [i,l,n,c,m] of window.profile){
    times[n]??=[0,0,0];let v=times[n]
    v[0]=Math.max(v[0],c);v[1]=Math.max(v[1],m);v[2]=Math.round(10*(v[2]+c+m))/10;sum+=c+m
   }
   return [s,Math.round(performance.now()-start),Math.round(sum),times,walk.stats().triangles]
  },s)
  console.log(JSON.stringify(data))
 }
 await p.evaluate(()=>{walk.jump(12);walk.state.paused=false;walk.auto(true)})
 await p.keyboard.down('Shift')
 let results=await p.evaluate(async()=>{
   let q=[],end=performance.now()+19000,t=performance.now()
   while(t<end){await new Promise(requestAnimationFrame);let n=performance.now();q.push([+(n-t).toFixed(1),+walk.state.s.toFixed(1)]);t=n}
   q.sort((a,b)=>b[0]-a[0])
   return {state:walk.state,stats:walk.stats(),frames:q.length,median:q[Math.floor(q.length*.5)],p95:q[Math.floor(q.length*.05)],max:q.slice(0,10),audio:walk.audio.active}
 })
 console.log(JSON.stringify(results))
}finally{await b.close()}
