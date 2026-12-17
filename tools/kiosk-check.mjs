// Check the verge, stand canopy, LODs and the real browser walk.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {mkdir} from 'node:fs/promises'

const directory=join(tmpdir(),'hkKioskRefs')
await mkdir(directory,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:5487,hmr:false,watch:null},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--enable-gpu','--use-angle=d3d11','--force-high-performance-gpu',
  '--disable-background-timer-throttling','--ignore-gpu-blocklist'
]})
try{
  const page=await browser.newPage({viewport:{width:1440,height:810},deviceScaleFactor:1})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
  const quality=process.env.QUALITY||'balanced'
  await page.goto('http://127.0.0.1:'+server.config.server.port+'/?clean&quality='+quality+'&paused')
  await page.waitForFunction(()=>window.walk!==undefined,null,{timeout:90000})
  const run=await page.evaluate(async()=>{
    const {kiosk,kioskSites}=await import('/src/kiosk.js')
    const {batch,dispose}=await import('/src/mesh.js')
    const {context,chapters,junction}=await import('/src/route.js')
    const {billboardSite,freeForSign}=await import('/src/shop-sites.js')
    const {shops}=await import('/src/shops.js')
    const {curb}=await import('/src/ground.js')
    const positions=[],cost=[0,0,0]
    let draws=0,lowest=999,minDist=Infinity,panels=0
    for(let i=-3;i<=69;i++)for(let l=0;l<3;l++){
      const ctx=context(i,l),raw=kiosk(ctx),s=ctx.s-20.38
      if(l===0)for(const b of ctx.blocks){
        const ad=billboardSite(ctx,b)
        if(!ad)continue
        const pos=ctx.s-b.z-b.side*ad.x
        if(!freeForSign(pos,ad.w/2+.12)||Math.abs(ad.x)+ad.w/2+.29>b.width/2)
          throw Error('Panel overlaps bridge or adjacent block '+i)
        panels++
      }
      // The arcade braces stop at 5.31 m. The only retail geometry above
      // them is the projecting signage and its own structural supports.
      // Test their actual points against the half-width of the bridge, as
      // well as checking the wall-mounted billboard case above.
      if(l===0&&!freeForSign(ctx.s,40)){
        const retail=shops(ctx)
        retail.updateMatrixWorld(true)
        retail.traverse(o=>{
          if(!o.isMesh)return
          const points=o.geometry.attributes.position,v=o.position.clone()
          for(let j=0;j<points.count;j++){
            if(points.getY(j)<5.35)continue
            v.fromBufferAttribute(points,j).applyMatrix4(o.matrixWorld)
            if(!freeForSign(ctx.s-v.z,0))throw Error('Projecting sign at bridge '+i+' '+v.z)
          }
        })
      }
      const sides=[-1,1].filter(side=>kioskSites(i,side))
      if(sides.length>1||Boolean(raw)!==(l<2&&sides.length===1))throw Error('Invalid reservation at '+i)
      if(!raw)continue
      const side=sides[0]
      let low=999,high=0,front=0,height=0
      raw.updateMatrixWorld(true)
      raw.traverse(o=>{
        if(!o.isMesh||o.material.transparent)return
        const pos=o.geometry.attributes.position,v=o.position.clone()
        for(let j=0;j<pos.count;j++){
          v.fromBufferAttribute(pos,j).applyMatrix4(o.matrixWorld)
          const x=Math.abs(v.x)
          if(![x,v.y,v.z].every(Number.isFinite))throw Error('Invalid vertex at sector '+i)
          if(v.y<2.18){
            low=Math.min(low,x);high=Math.max(high,x)
            if(x<8.755||x>9.32||v.z<18||v.z>23||v.y<-.004)
              throw Error('Out of bounds at '+i+' '+JSON.stringify(v))
            if(curb(ctx.s-v.z,side,v.x)!==0)throw Error('Sloped footpath '+i)
          }else{
            front=Math.max(front,x);height=Math.max(height,v.y)
          }
          if(x>9.32)lowest=Math.min(lowest,v.y)
        }
      })
      const layer=batch(raw,ctx)
      let faces=0
      for(const mesh of layer.children){
        const g=mesh.geometry
        if(!Number.isFinite(g.boundingSphere.radius)||!g.index.array.every(j=>j<g.attributes.position.count))
          throw Error('Invalid indices '+i)
        for(const attr of Object.values(g.attributes))if(!attr.array.every(Number.isFinite))throw Error('Invalid attributes '+i)
        faces+=g.index.count/3
      }
      draws=Math.max(draws,layer.children.length)
      cost[l]=Math.max(cost[l],faces)
      if(l===0){
        const dist=Math.min(...chapters.map(([point])=>Math.abs(point-s)))
        minDist=Math.min(dist,minDist)
        if(junction(i-1).main&&Math.abs(junction(i-1).cross-s)<5)throw Error('Crossing obstruction at '+s)
        positions.push({i,side,s,x:[low,high].map(n=>+n.toFixed(3)),front,height,faces,draws:layer.children.length,dist})
      }
      dispose(layer)
    }
    if(positions.length!==7||lowest<2.18)throw Error('Incomplete kiosk sites')
    const gl=walk.renderer.getContext()
    return {positions,minDist,lowest,cost,draws,panels,renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}
  })
  console.log(JSON.stringify(run))
  const poses={
    approach:[54.1,-10.83,-.285,-.033,7.2],
    north:[59.46,-11.61,-1.44,-.112,4.67],
    corner:[57.86,-10.86,-.704,-.115,5.48],
    close:[59.84,-10.18,-1.67,-.301,4.1],
    bottles:[60.92,-10.24,-1.49,-.522,4.87],
    rear:[59.63,9.63,1.577,.033,9.2],
    cart:[379.63,-11.03,-1.556,-.442,4.7],
    fort:[378.1,-10.51,-.765,-.439,5],
    bridgeEast:[543,-11.1,-.824,.241,10.85],
    bridgeWest:[4806.4,-10.44,-1.224,.283,4.9],
    tinhau:[940.29,11.43,1.815,-.12,1.3],
    rack:[1979.31,-11.52,-1.383,-.094,1.7],
    parasol:[1976.37,-10.95,-.504,.071,7.4],
    wan:[2938.74,-11.04,-1.231,-.142,8.36],
    delivery:[3499.97,10.89,1.644,-.421,3.41],
    centre:[5098.85,-11.21,-1.272,-.079,3.2]
  }
  const selected=process.argv.slice(2)
  const check=name=>!selected.length||selected.includes(name)
  async function shot(name){
    const file=await page.screenshot({path:join(directory,'kiosk-'+name+'.jpg'),type:'jpeg',quality:96})
    const stats=await page.evaluate(async data=>{
      const im=await createImageBitmap(new Blob([data],{type:'image/jpeg'}))
      const g=new OffscreenCanvas(im.width,im.height).getContext('2d')
      g.drawImage(im,0,0)
      const pixels=g.getImageData(0,0,im.width,im.height).data
      let white=0,black=0
      for(let j=0;j<pixels.length;j+=4){
        if(Math.max(pixels[j],pixels[j+1],pixels[j+2])<6)black++
        if(Math.min(pixels[j],pixels[j+1],pixels[j+2])>=250)white++
      }
      const pct=n=>+(400*n/pixels.length).toFixed(3)
      return {distance:+walk.state.s.toFixed(3),exposure:+walk.stats().exposure[0].toFixed(3),
        height:+walk.camera.position.y.toFixed(4),white:pct(white),black:pct(black)}
    },new Uint8Array(file))
    console.log(name,stats)
  }
  for(const [name,pose] of Object.entries(poses)){
    if(!check(name))continue
    await page.evaluate(a=>{walk.jump(...a);walk.frame()},pose)
    await shot(name)
  }
  if(check('walk')){
    await page.evaluate(()=>{walk.jump(53.45,-10.61,0,-.088,4.2);walk.state.paused=false})
    await page.keyboard.down('w')
    await page.waitForFunction(()=>walk.state.s>56.87)
    await page.keyboard.up('w')
    await page.keyboard.down('ArrowRight')
    await page.waitForFunction(()=>walk.state.yaw<-.67)
    await page.keyboard.up('ArrowRight')
    await shot('walking')
    await page.keyboard.down('a')
    await page.waitForFunction(()=>walk.state.s>59.78)
    await page.keyboard.up('a')
    await shot('passing')
  }
  if(errors.length)throw Error(errors.join('\n'))
}finally{
  await browser.close()
  await server.close()
}
