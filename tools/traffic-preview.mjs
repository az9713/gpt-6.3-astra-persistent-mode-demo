// Headless studio contact sheets and kinematic checks for the moving fleet.
// Run from the project root with "node tools/traffic-preview.mjs".
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { readFile, mkdir } from 'node:fs/promises'
const server=createServer(async (req,res)=>{
  try {
    const p=req.url.split('?')[0]
    if(p==='/') {
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
      res.end('<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><style>body{margin:0}</style><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>')
    } else if(/^\/(?:src\/(?:traffic\w*|route)|node_modules\/three\/(?:build\/three.\w+|examples\/jsm\/environments\/RoomEnvironment))\.js$/.test(p)) {
      const source=await readFile('.'+p,'utf-8')
      res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8'})
      res.end(source)
    } else {
      res.writeHead(404)
      res.end('Missing')
    }
  } catch(e) {
    res.writeHead(500);res.end(String(e))
  }
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
await mkdir('review',{recursive:true})
let browser
try {
  browser=await chromium.launch({channel:'chrome',headless:true})
  const page=await browser.newPage({viewport:{width:1080,height:640}})
  page.on('pageerror',e=>console.error(e))
  page.on('console',m=>{if(!m.text().includes('favicon'))console.log(m.text())})
  await page.goto('http://127.0.0.1:'+server.address().port+'/')
  const result=await page.evaluate(async()=>{
    const T=await import('three')
    const { RoomEnvironment }=await import('/node_modules/three/examples/jsm/environments/RoomEnvironment.js')
    const { createTraffic }=await import('/src/traffic.js')
    const { trafficMaterials }=await import('/src/trafficMesh.js')
    const { tram,bus }=await import('/src/trafficTransit.js')
    const { sedan,van }=await import('/src/trafficCars.js')
    const { modern }=await import('/src/trafficModern.js')
    const { route }=await import('/src/route.js')
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=T.PCFShadowMap
    renderer.setSize(1080,640)
    renderer.toneMapping=T.ACESFilmicToneMapping
    renderer.toneMappingExposure=.88
    document.body.appendChild(renderer.domElement)
    const gl=renderer.getContext()
    const device=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(43,1080/640,.036,300)
    const light = new T.DirectionalLight(0xfff0d9,3.2)
    light.position.set(-10,12,-8)
    light.castShadow=true
    light.shadow.mapSize.set(2048,2048)
    Object.assign(light.shadow.camera,{top:9,bottom:-9,left:-9,right:9,near:.1,far:48})
    light.shadow.bias=-.0002
    light.shadow.normalBias=.009
    scene.background=new T.Color(0xb2c3cf)
    scene.add(light,new T.HemisphereLight(0xc7e9ff,0x8a807b,1.14))
    const floor=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshStandardMaterial({color:0x797a79,roughness:.84}))
    floor.rotation.x=-Math.PI/2
    floor.receiveShadow=true
    scene.add(floor)
    scene.environment=new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.02).texture
    scene.environmentIntensity=.36
    const m=trafficMaterials()
    const models=[sedan(m,0,true,0),sedan(m,0,false,3),van(m,0,1),tram(m,0,0,true),tram(m,0,2,false),bus(m,0,1,true),
      modern(m,0,'hybrid',2),modern(m,0,'saloon',3),modern(m,0,'mpv',1)]
    const tris=models.map(o=>{
      let n=0
      o.traverse(child=>{if(child.isMesh)n+=child.geometry.index.count/3})
      return n
    })
    scene.add(...models)
    window.capture=(idx,side)=>{
      models.forEach((o,i)=>o.visible=i===idx)
      const size=[3.62,3.62,3.92,7.33,7.33,8.94,3.69,3.86,4.01][idx]
      camera.position.set((side ? .77 : -.697)*size,1.65,(side?1.2 : -1.27)*size)
      const deck=idx>=3&&idx<=5
      camera.lookAt(0,deck?2.275 : .862,deck?(side?1.74 : -1.74) : side ? .51 : -.51)
      renderer.render(scene,camera)
    }
    const road=new T.Scene()
    const t=performance.now()
    const fleet=createTraffic(road,route)
    fleet.update(0,0,.016)
    const built=performance.now()
    const opening=fleet.vehicles.filter(v=>Math.abs(v.s)<40).map(v=>[v.kind,v.dir,v.s.toFixed(2),v.x.toFixed(2)])
    const max={calls:0,tris:0,count:0,visibleCalls:0,visibleTris:0}
    const min={gap:1e8,clearance:1e8}
    const checkCamera=new T.PerspectiveCamera(66,16/9,.055,765)
    const frustum=new T.Frustum(), clip=new T.Matrix4()
    const checked=new Set()
    checkCamera.rotation.order='YXZ'
    for(let i=0;i<540;i++) {
      const s=(i*11)%route.length
      fleet.update(s,i*2.78,.016)
      road.updateMatrixWorld(true)
      for(const angle of [0,Math.PI,-Math.PI*.5,Math.PI*.5,-.52,.52]) {
        route.place(checkCamera,s,i%2?-10.48:10.48,1.63)
        checkCamera.rotation.y+=angle
        checkCamera.updateMatrixWorld(true)
        frustum.setFromProjectionMatrix(clip.multiplyMatrices(checkCamera.projectionMatrix,checkCamera.matrixWorldInverse))
        let calls=0,triangles=0
        road.traverseVisible(o=>{
          if(!o.isMesh||(o.frustumCulled&&!frustum.intersectsObject(o)))return
          calls++
          triangles+=(o.isInstancedMesh?o.count:1)*o.geometry.index.count/3
        })
        max.visibleCalls=Math.max(max.visibleCalls,calls)
        max.visibleTris=Math.max(max.visibleTris,triangles)
      }
      let calls=0,tris=0
      for (const v of fleet.vehicles) {
        if(!checked.has(v.key)) {
          checked.add(v.key)
          v.object.traverse(o=>{
            if(!o.isMesh)return
            for(const a of Object.values(o.geometry.attributes)){
              if(!a.array.every(Number.isFinite))throw Error('Invalid mesh attributes '+v.key)
            }
          })
          if(v.lod===0) {
            const body=v.object.children[0].geometry
            body.computeBoundingBox()
            if(Math.abs(body.boundingBox.min.y)>.001)throw Error('Tyre height '+v.key)
          }
        }
        v.object.traverse(o=>{
          if(o.isMesh){calls++;tris+=o.geometry.index.count/3}
        })
        if(!Number.isFinite(v.object.position.x+v.object.position.z+v.x+v.s)) throw Error('Invalid vehicle position')
        if(v.kind==='tram'&&Math.abs(route.stop(v.s)[0]-v.s)<10) {
          min.clearance=Math.min(min.clearance,2.39-Math.abs(v.x)-v.width/2)
        }
        for(const b of fleet.vehicles) {
          if(v===b||v.dir!==b.dir||v.lane!==b.lane) continue
          const gap=Math.abs(v.s-b.s)-(v.length+b.length)/2
          min.gap=Math.min(min.gap,gap)
        }
      }
      max.calls=Math.max(max.calls,calls)
      max.tris=Math.max(max.tris,tris)
      max.count=Math.max(max.count,fleet.vehicles.length)
    }
    if(min.gap<0||min.clearance<=0)throw Error('Failed traffic clearance test')
    fleet.dispose()
    return {device,tris,opening,tInitial:built-t,tTest:performance.now()-built,max,min,checked:checked.size}
  })
  console.log(result)
  for (const [index,name] of ['taxi','sedan','van','tram','advert','bus','hybrid','saloon','mpv'].entries()) {
    if(process.argv.length>2&&!process.argv.slice(2).includes(name))continue
    for(const view of [0,1]) {
      await page.evaluate(([i,v])=>window.capture(i,v),[index,view])
      await page.screenshot({path:'review/traffic-'+name+'-'+view+'.jpg',quality:93})
    }
  }
} finally {
  await browser?.close()
  server.close()
}
