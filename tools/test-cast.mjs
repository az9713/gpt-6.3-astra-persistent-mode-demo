import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--force-high-performance-gpu']})
try{
 const p=await browser.newPage({viewport:{width:1800,height:440}})
 p.on('pageerror',e=>console.error(e));p.on('console',m=>console.log(m.text().slice(0,600)))
 await p.goto('http://127.0.0.1:5186/tools/cast.html')
 await p.waitForFunction(()=>window.render)
 for(let [i,v] of [[0,0],[1.57,5],[2.94,8],[.54,14],[0,12,1],[0,12,2]].entries()){
 await p.evaluate(v=>render(...v),v)
 await p.screenshot({path:'review/cast'+i+'.jpg',quality:94})
 }
 for(let [i,v] of [[0,1,0],[.51,6,1],[1.19,7,2],[-.45,9,2],[1.1,3,1],[0,8,0]].entries()){
  await p.evaluate(v=>portrait(...v),v)
  await p.screenshot({path:'review/faces'+i+'.jpg',quality:95})
 }
}finally{await browser.close()}

