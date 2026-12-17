// Check deterministic metre-scale architecture before and after it bends
// around the route. This test does not load traffic, UI or the post stack.
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:null},logLevel:'error'});
await server.listen();
let browser;
try {
  browser=await chromium.launch(existsSync(chromium.executablePath())?{}:{channel:'chrome'});
  const page=await browser.newPage();
  const errors=[];
  page.on('response',r=>{if(!r.ok() && r.status()>=400)errors.push(r.status()+' '+r.url())});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/architecture-check',r=>r.fulfill({
    contentType:'text/html',body:'<!doctype html><link rel="icon" href="data:,"><title>Architecture test</title>'
  }));
  const host=server.resolvedUrls.local[0];
  await page.goto(new URL('architecture-check',host).href);
  const report=await page.evaluate(async()=>{
    const { architecture }=await import('/src/architecture.js');
    const { civic }=await import('/src/civic.js');
    const { context,route }=await import('/src/route.js');
    const { batch,dispose }=await import('/src/mesh.js');
    const summary=[],heights={},first=-2,last=Math.ceil(route.length/80)+2;
    function check(root,tag){
      let tris=0;
      root.traverse(o=>{
        if(!o.isMesh)return;
        const g=o.geometry,n=g.attributes.position.count;
        if(!n || !g.index?.count || g.index.count%3 || g.index.array.some(i=>i>=n))
          throw new Error('Invalid index at '+tag+' '+o.name);
        for(const [key,attr] of Object.entries(g.attributes)) {
          if(attr.count!==n || attr.array.some(v=>!Number.isFinite(v)))
            throw new Error('Invalid '+key+' at '+tag+' '+o.name);
        }
        tris+=g.index.count/3;
      });
      return tris;
    }
    const bounds={boc:[367.35,367.45],hsbc:[178.76,178.86],library:[55,59],court:[32,35],pacific:[172,176]};
    for(let lod=0;lod<3;lod++){
      let total=0,peak=0,forced=0,sites=0;
      const reference=architecture(context(0,lod));
      for(let i=first;i<=last;i++){
        const ctx=context(i,lod),name='sector '+i+' LOD '+lod;
        const raw=architecture(ctx);
        const tris=check(raw,name);
        total+=tris;peak=Math.max(peak,tris);
        const street=batch(raw,ctx);
        forced+=check(street,'warped '+name);
        dispose(raw);dispose(street);
        const landmarks=civic(ctx);
        if(!landmarks)continue;
        landmarks.updateMatrixWorld(true);
        for(const landmark of landmarks.children) {
          let y=-Infinity;
          landmark.traverse(o=>{
            if(!o.isMesh)return;
            if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
            const bounds=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
            y=Math.max(y,bounds.max.y);
          });
          const [lo,hi]=bounds[landmark.name];
          if(y<lo || y>hi)throw new Error(landmark.name+' height '+y+' at '+name);
          heights[landmark.name]=Number(y.toFixed(2));
          sites++;
        }
        const civicArea=batch(landmarks,ctx);
        check(civicArea,'warped landmark '+name);
        dispose(civicArea);
      }
      // Revisit the start after populating all the other sectors. Detect
      // shared RNG state and stale vertex data left in staging buffers.
      const repeat=architecture(context(0,lod));
      if(reference.children.length!==repeat.children.length)throw new Error('Layer count changed on revisit');
      reference.children.forEach((mesh,i)=>{
        const copy=repeat.children[i].geometry;
        for(const [name,attr] of Object.entries(mesh.geometry.attributes)){
          const other=copy.attributes[name].array;
          if(attr.array.length!==other.length || attr.array.some((v,j)=>v!==other[j]))
            throw new Error('Revisited sector changed '+name+' at LOD '+lod);
        }
      });
      dispose(reference);dispose(repeat);
      if(sites!==Object.keys(bounds).length)throw new Error('Expected five civic buildings at LOD '+lod);
      const count=last-first+1;
      summary.push({lod,sectors:count,average:Math.round(total/count),peak,warpedAverage:Math.round(forced/count),sites});
    }
    return {heights,summary};
  });
  await page.waitForLoadState('networkidle');
  if(errors.length)throw new Error(errors.join('\n'));
  console.log('Landmark heights (m)',report.heights);
  console.table(report.summary);
} finally {
  await browser?.close();await server.close();
}

