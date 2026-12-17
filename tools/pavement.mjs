// Check actual, warped, highest-detail static triangles in the renderer's
// metre-scale frame. Sample both pavements and all marked crossings. The
// experiment excludes people, traffic and vertex-shader leaf displacement.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const out=process.env.OUT||'evidence'
await mkdir(out,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:null},logLevel:'error'})
await server.listen()
let browser
const errors=[]
try{
 browser=await chromium.launch({channel:'chrome'})
 const p=await browser.newPage({viewport:{width:480,height:320}})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,125))})
 await p.route('**/measure-static-surfaces',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><link rel="icon" href="data:,"><title>Static surface check</title>'}))
 await p.goto(new URL('measure-static-surfaces',server.resolvedUrls.local[0]).href)
 const report=await p.evaluate(async()=>{
  const [{route,context,junction},{bounds},{batch,dispose},{groundY}]=await Promise.all([
   import('/src/route.js'),import('/src/navigation.js'),import('/src/mesh.js'),import('/src/ground.js')])
  const layers=['ground','architecture','billboards','shops','street','civic','landmarks','plants','kiosk','wear']
  const modules=await Promise.all(layers.map(name=>import('/src/'+name+'.js')))
  const funcs=modules.map((mod,k)=>mod[layers[k]])
  // Import the same Three.js instance as the scene.
  const probe=funcs[0](context(0,2))
  const vec=()=>probe.position.clone().set(0,0,0)
  const grid=new Map(),samples=[],step=2,margin=.54
  const cell=v=>Math.floor(v/step)
  const hash=(x,z)=>x+32768*z
  const paths={}
  const init=()=>({count:0,missing:0,missingExamples:[],peakHeightDifference:0,worst:null,
    eye:{min:margin,below12cm:0,near:null},chest:{min:margin,below12cm:0,near:null}})
  function point(s,x,kind){
   const expected=groundY(s,x)
   const position=route.point(vec(),s,x,expected)
   const key=hash(cell(position.x),cell(position.z))
   if(!grid.has(key))grid.set(key,[])
   const data={position,s,x,kind,highest:-Infinity,eye:margin,chest:margin}
   samples.push(data)
   grid.get(key).push(data)
   paths[kind]??=init()
  }
  for(let i=0;i<=route.length*8;i++){
   const s=i/8
   for(const side of [-1,1]){
    point(s,side*10.52,'automatic')
    if(i%2===0){
     const [lo,hi]=bounds(s,side)
     point(s,side*(lo+.01),'verge')
     point(s,side*(hi-.01),'shops')
    }
   }
  }
  for(let i=0;i<65;i++){
   const j=junction(i)
   if(j.main)for(let k=-84;k<=84;k++)point(j.cross,k/8,'crossings')
  }
  const stats={triangles:{},eyeChecks:0,surfaceChecks:0}
  const a=vec(),b=vec(),c=vec(),ab=vec(),ac=vec(),ap=vec(),bp=vec(),cp=vec(),result=vec(),test=vec()
  // Exact closest point to a triangle. Use the three vertex, edge and
  // interior Voronoi regions, accepting degenerate boundary segments.
  function distance(x,y,z){
   test.set(x,y,z)
   ap.subVectors(test,a)
   const d1=ab.dot(ap),d2=ac.dot(ap)
   if(d1<=0&&d2<=0)return test.distanceTo(a)
   bp.subVectors(test,b)
   const d3=ab.dot(bp),d4=ac.dot(bp)
   if(d3>=0&&d4<=d3)return test.distanceTo(b)
   const vc=d1*d4-d3*d2
   if(vc<=0&&d1>=0&&d3<=0&&d1!==d3)return result.copy(a).addScaledVector(ab,d1/(d1-d3)).distanceTo(test)
   cp.subVectors(test,c)
   const d5=ab.dot(cp),d6=ac.dot(cp)
   if(d6>=0&&d5<=d6)return test.distanceTo(c)
   const vb=d5*d2-d1*d6
   if(vb<=0&&d2>=0&&d6<=0&&d2!==d6)return result.copy(a).addScaledVector(ac,d2/(d2-d6)).distanceTo(test)
   const va=d3*d6-d5*d4
   const t=d4-d3,u=d5-d6
   if(va<=0&&t>=0&&u>=0&&t+u>0)return result.copy(b).lerp(c,t/(t+u)).distanceTo(test)
   const sum=va+vb+vc
   return sum?result.copy(a).addScaledVector(ab,vb/sum).addScaledVector(ac,vc/sum).distanceTo(test):Infinity
  }
  function inspect(o,name){
   const pos=o.geometry.attributes.position,idx=o.geometry.index.array
   stats.triangles[name]=(stats.triangles[name]||0)+idx.length/3
   const ground=name==='ground'
   const reach=ground?.001:margin
   for(let i=0;i<idx.length;i+=3){
    const ya=pos.getY(idx[i]),yb=pos.getY(idx[i+1]),yc=pos.getY(idx[i+2])
    if(!ground&&(Math.min(ya,yb,yc)>1.64+margin||Math.max(ya,yb,yc)<.95-.15-margin))continue
    a.fromBufferAttribute(pos,idx[i])
    b.fromBufferAttribute(pos,idx[i+1])
    c.fromBufferAttribute(pos,idx[i+2])
    ab.subVectors(b,a);ac.subVectors(c,a)
    const det=ab.x*ac.z-ab.z*ac.x
    if(ground&&Math.abs(det)<1e-9)continue
    const minX=Math.min(a.x,b.x,c.x)-reach,maxX=Math.max(a.x,b.x,c.x)+reach
    const minZ=Math.min(a.z,b.z,c.z)-reach,maxZ=Math.max(a.z,b.z,c.z)+reach
    for(let gx=cell(minX);gx<=cell(maxX);gx++)for(let gz=cell(minZ);gz<=cell(maxZ);gz++){
     const bucket=grid.get(hash(gx,gz))
     if(!bucket)continue
     for(const q of bucket){
      const {x,y,z}=q.position
      if(x<minX||x>maxX||z<minZ||z>maxZ)continue
      if(ground){
       stats.surfaceChecks++
       const u=((x-a.x)*ac.z-(z-a.z)*ac.x)/det,v=(ab.x*(z-a.z)-ab.z*(x-a.x))/det
       if(u>=-.0001&&v>=-.0001&&u+v<=1.0001)q.highest=Math.max(q.highest,a.y+u*ab.y+v*ac.y)
      }else{
       stats.eyeChecks++
       const d=distance(x,y+1.64,z),h=distance(x,y+.95,z)
       if(d<q.eye){q.eye=d;q.eyeLayer=name}
       if(h<q.chest){q.chest=h;q.chestLayer=name}
      }
     }
    }
   }
  }
  for(let i=-1;i<=66;i++){
   const ctx=context(i,0)
   for(let k=0;k<layers.length;k++){
    const obj=funcs[k]({...ctx,rng:context(i,0).rng})
    if(!obj)continue
    const warped=batch(obj,ctx)
    warped.children.forEach(o=>inspect(o,layers[k]))
    dispose(warped)
   }
   if(i%4===0)await new Promise(requestAnimationFrame)
  }
  const round=n=>Math.round(n*1000000)/1000000
  for(const q of samples){
   const group=paths[q.kind]
   group.count++
   const pos=[round(q.s),round(q.x)]
   if(q.highest===-Infinity){
    group.missing++
    if(group.missingExamples.length<6)group.missingExamples.push(pos)
   }else if(Math.abs(q.highest-q.position.y)>group.peakHeightDifference){
    group.peakHeightDifference=round(Math.abs(q.highest-q.position.y))
    group.worst=[...pos,round(q.position.y),round(q.highest)]
   }
   for(let k of ['eye','chest']){
    if(q[k]<.12)group[k].below12cm++
    if(q[k]<group[k].min){group[k].min=round(q[k]);group[k].near=[...pos,q[k+'Layer']]}
   }
  }
  return {paths,samples:samples.length,stats,scope:{heights:[1.64,.95],distanceCap:margin,verticalUnits:'metres',
   crossSpacing:.125,autoSpacing:.125,edgeSpacing:.25,closestFormat:['s','x','layer'],heightFormat:['s','x','target','top']}}
 })
 report.errors=errors
 await writeFile(out+'/pavement.json',JSON.stringify(report,null,2))
 console.log(JSON.stringify(report,null,2))
 assert.deepEqual(errors,[])
 for(const group of Object.values(report.paths)){
  assert.equal(group.missing,0)
  assert.equal(group.eye.below12cm,0)
  assert.equal(group.chest.below12cm,0)
  assert.ok(group.peakHeightDifference<.03)
 }
}finally{await browser?.close();await server.close()}

