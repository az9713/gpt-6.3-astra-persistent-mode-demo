// Optional packer for the source PNGs described in shop-assets.md.
// Use shipped WebP atlases directly for development and production.
import {chromium} from 'playwright'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
const from=process.argv[2]||'refs/shops'
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
  const page=await browser.newPage()
  await mkdir('public/shops',{recursive:true})
  for(const [out,names] of Object.entries({
    retail:['interiors','variants','shelves'],
    campaigns:['campaigns']
  })){
    const urls=await Promise.all(names.map(async name=>{
      const image=await readFile(join(from,name+'.png'))
      return 'data:image/png;base64,'+image.toString('base64')
    }))
    const webp=await page.evaluate(async urls=>{
      const canvas=document.createElement('canvas')
      canvas.width=1536
      canvas.height=1024*urls.length
      const ctx=canvas.getContext('2d',{alpha:false})
      for(let i=0;i<urls.length;i++){
        const im=new Image()
        im.src=urls[i]
        await im.decode()
        if(im.width!==1536||im.height!==1024)throw Error('Expected 1536 × 1024')
        ctx.drawImage(im,0,i*1024)
      }
      return canvas.toDataURL('image/webp',.947)
    },urls)
    const bytes=Buffer.from(webp.split(',')[1],'base64')
    await writeFile('public/shops/'+out+'.webp',bytes)
    console.log(out,bytes.length)
  }
}finally{await browser.close()}
