import fs from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
const dist='dist'
const html=await fs.readFile(path.join(dist,'index.html'),'utf8')
const jsTag=/<script type="module"[^>]* src="(\.\/assets\/[^"]+\.js)"><\/script>/
const cssTag=/<link rel="stylesheet"[^>]* href="(\.\/assets\/[^"]+\.css)">/
const script=html.match(jsTag),style=html.match(cssTag)
assert(script&&style,'Expected one Vite script and stylesheet')
const js=await fs.readFile(path.join(dist,script[1]),'utf8')
const css=await fs.readFile(path.join(dist,style[1]),'utf8')
const types={'.jpg':'image/jpeg','.webp':'image/webp','.bin':'application/octet-stream','.hdr':'application/octet-stream','.json':'application/json','.pack':'application/octet-stream','.txt':'text/plain;charset=UTF-8'}
const files={}
for(const name of (await fs.readdir('public',{recursive:true})).sort()){
 const file=path.join(dist,name)
 if(!(await fs.stat(file)).isFile())continue
 const type=types[path.extname(name)]
 if(!type)throw Error('Missing MIME type for '+name)
 const data=await fs.readFile(file)
 files[name.replaceAll('\\','/')]=[type,data.toString('base64')]
}
assert(files['sky.hdr']&&files['irradiance.bin']&&files['credits.txt']&&files['people/poses.pack'])
// Place the large payload after the loading UI. No external imports, remote
// font requests or file-system fetches are needed in the portable edition.
const code='<script>globalThis.islandFiles='+JSON.stringify(files)+'</script>\n<script type="module">'+js.replaceAll(/<\/script/gi,'<\\/script')+'</script>'
const page=html.replace(jsTag,'').replace(cssTag,()=>'<style>'+css+'</style>').replace('</body>',()=>code+'\n</body>')
if(/<script[^>]+src=|<link[^>]+rel="modulepreload"/.test(page))throw Error('Unexpected external dependency')
const output='Island-Westbound.html'
await fs.writeFile(output,page)
console.log(output,Object.keys(files).length+' embedded files',((await fs.stat(output)).size/1048576).toFixed(2)+' MiB')

