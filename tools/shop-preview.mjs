// Isolated street-retail visual review. Pass a subset of the shot names to
// save time. Uses production lights, film, paving and route geometry.
import {chromium} from 'playwright'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const dir=join(tmpdir(),'shoprefs')
await mkdir(dir,{recursive:true})
const width=1440,height=810
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
try {
  const page=await browser.newPage({viewport:{width,height}})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',msg=>{
    if(msg.type()==='error')errors.push(msg.text())
    else console.log(msg.text())
  })
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url())
    const path=url.pathname.slice(1)
    if(!path)return route.fulfill({contentType:'text/html',body:'<!doctype html><style>body{margin:0}</style><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>'})
    if(path==='favicon.ico')return route.fulfill({status:204})
    if(path.endsWith('.js')&&/^(src|node_modules)\/[\w\-./]+$/.test(path)){
      const src=await readFile(path,'utf8')
      return route.fulfill({contentType:'application/javascript',body:src.replaceAll('import.meta.env.BASE_URL',"'/'").replaceAll('import.meta.env?.BASE_URL',"'/'")})
    }
    if(path==='sky.hdr'||/^(ground|shops|arch)\/[\w\-./]+$/.test(path))return route.fulfill({path:'public/'+path})
    return route.abort()
  })
  await page.goto('http://retail.test/')
  const metadata=await page.evaluate(async({width,height,check})=>{
    const THREE=await import('three')
    const {shops}=await import('/src/shops.js')
    const {billboards,updateBillboards}=await import('/src/billboards.js')
    const {architecture}=await import('/src/architecture.js')
    const {illuminate}=await import('/src/lighting.js')
    const {context,route}=await import('/src/route.js')
    const {batch,dispose}=await import('/src/mesh.js')
    const {film}=await import('/src/film.js')
    const renderer=new THREE.WebGLRenderer({preserveDrawingBuffer:true})
    const scene=new THREE.Scene(),lights=await illuminate(renderer,scene,'normal')
    const loading=new Promise(resolve=>THREE.DefaultLoadingManager.onLoad=resolve)
    const {ground}=await import('/src/ground.js')
    const loaded=new Map()
    if(check){
      const portals=new Map()
      const combined=[new Map(),new Map(),new Map()]
      for(let lod=0;lod<3;lod++)for(const generate of [shops,billboards]){
        let max=0,index=-1,materials=0
        for(let i=-3;i<=69;i++){
          const c=context(i,lod)
          const raw=generate(c)
          if(!raw)continue
          if(generate===shops&&!lod&&c.blocks.some(b=>b.station!==undefined)){
            const slot=raw.children.find(child=>!child.name)
            if(!slot)throw Error('No station for sector '+i)
            portals.set(i,+(c.s-slot.position.z).toFixed(2))
          }
          const baked=batch(raw,c)
          let sourceCount=0
          raw.traverse(o=>{
            if(o.isMesh)sourceCount+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3
          })
          let faces=0
          for(const mesh of baked.children){
            const g=mesh.geometry
            if(mesh.material.map)loaded.set(mesh.material.name,mesh.material.map)
            if(!Number.isFinite(g.boundingSphere.radius))throw Error('Bounds in sector '+i)
            for(const [tag,attr] of Object.entries(g.attributes)){
              if(attr.count!==g.attributes.position.count||!attr.array.every(Number.isFinite))
                throw Error(tag+' in sector '+i)
            }
            if(!g.index.array.every(j=>j<g.attributes.position.count))
              throw Error('Indices in sector '+i)
            faces+=g.index.count/3
          }
          materials=Math.max(materials,baked.children.length)
          if(i===24&&!lod)console.log('Causeway Bay',generate.name,'before/after route warp',sourceCount,faces)
          combined[lod].set(i,(combined[lod].get(i)||0)+faces)
          if(faces>max){max=faces;index=i}
          dispose(baked)
        }
        console.log(generate.name,'LOD',lod,'maximum faces',max,'at sector',index,'materials',materials)
      }
      for(let i=0;i<combined.length;i++){
        const peak=[...combined[i]].sort((a,b)=>b[1]-a[1])[0]
        console.log('Combined LOD',i,'maximum faces',peak[1],'at sector',peak[0])
      }
      console.log('MTR portal coordinates',JSON.stringify([...portals.values()]))
      if(portals.size!==7)throw Error('Incomplete MTR stations')
    }
    renderer.setSize(width,height)
    document.body.appendChild(renderer.domElement)
    const gl=renderer.getContext()
    const camera=new THREE.PerspectiveCamera(62,width/height,.072,500)
    const fx=film(renderer,camera,'normal')
    fx.resize(width,height)
    let sector=null,gen
    function setSector(i){
      if(i===sector)return
      if(gen)dispose(gen)
      gen=new THREE.Group()
      for(let d=-1;d<=1;d++){
        const ctx=context(i+d,Math.abs(d))
        const root=new THREE.Group()
        const frontage=shops(ctx)
        if(ctx.blocks.some(b=>b.station!==undefined)){
          const portal=frontage.children.find(c=>!c.name)
          if(portal) console.log('Portal',ctx.i,portal.position.x,ctx.s-portal.position.z)
        }
        root.add(frontage,architecture(ctx),ground(ctx))
        const ads=billboards(ctx)
        if(ads)root.add(ads)
        gen.add(batch(root,ctx))
      }
      scene.add(gen)
      sector=i
      lights.capture(i*80)
    }
    setSector(0)
    await loading
    if(check){
      const expected={'Shop room':[1536,3072],'Shop sign':[3072,3072],
        'Shop • retail marques':[2048,2048],'Shop • media façades':[1536,1024]}
      for(const [label,[w,h]] of Object.entries(expected)){
        const image=loaded.get(label)?.image
        if(!image||image.width!==w||image.height!==h)throw Error('Missing or invalid atlas for '+label)
      }
      console.log('All four retail atlases loaded')
    }
    lights.capture(0)
    window.shot=(i,s,x,ds,tx,y,ty,time=0)=>{
      updateBillboards(time)
      setSector(i)
      s+=i*80
      route.point(camera.position,s,x,y)
      camera.lookAt(route.point(new THREE.Vector3(),s+ds,tx,ty))
      lights.follow(s)
      fx.reset()
      fx.render(scene,0,.03)
      const exposure=fx.exposure()
      return [renderer.domElement.toDataURL('image/jpeg',.94),exposure]
    }
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
  },{width,height,check:process.argv.includes('check')})
  console.log('Renderer',metadata)
  const shots={
    front:[0,2,6,0,-13,1.64,3.4],
    west:[0,-7,-10,16,-13.4,1.64,2.65],
    east:[0,7,10,17,13.2,1.64,2.8],
    market:[0,29,-9.15,2.5,-13.3,1.64,1.44],
    tables:[0,12,8,.3,13.3,1.64,1.79],
    glass:[0,-3,-9,-.5,-13,1.64,1.84],
    booth:[0,24,-10.37,.7,-13.3,1.64,1.29],
    noodle:[0,7,-10.61,1,-13.3,1.64,1.36],
    bread:[0,-9,-10.6,.8,-13.3,1.64,1.51],
    shops:[1,7,9.3,6,13.3,1.64,1.58],
    ave:[2,6,-11,13,-12.4,1.64,2.3],
    retail:[24,15,-10.15,8,-13,1.64,2.7],
    laptop:[24,19,-10.5,-.32,-13.3,1.64,1.7],
    emblem:[24,17,-9.83,7,-13,1.64,8.16],
    station:[0,3,-9.75,0,-13.3,1.64,1.9],
    sogo:[24,-33,-11.3,21,13.3,1.64,10.52],
    change:[24,-33,-11.3,21,13.3,1.64,10.52,12],
    corner:[23,22,-10.4,12,13.3,1.64,8.74],
    approach:[23,12,-10.23,34,13,1.64,8.1],
    hysan:[24,22,10.75,-1,-13.3,1.64,7.68],
    coffee:[51,21,10.11,1.7,13.3,1.64,1.56],
    landmark:[61,-4,10.3,3,-13.3,1.64,5.83],
    panel:[0,-3,-10,25,13.3,1.64,7.55],
    bank:[60,13,10.8,8,13,1.64,2.1]
  }
  const args=process.argv.slice(2)
  for(const [key,values] of Object.entries(shots)){
    if(args.length&&!args.includes(key))continue
    const [data,ev]=await page.evaluate(args=>window.shot(...args),values)
    await writeFile(join(dir,'shot-'+key+'.jpg'),Buffer.from(data.split(',')[1],'base64'))
    console.log(key,ev.map(n=>n.toFixed(3)).join(' '))
  }
  if(errors.length)throw Error(errors.join('\n'))
}finally{await browser.close()}
