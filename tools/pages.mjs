// Build a static, subdirectory-safe Pages tree from the Vite build and recorded evidence.
import {readFile,writeFile,cp,mkdir} from 'node:fs/promises'
const root='review/site'
await mkdir(root+'/docs',{recursive:true})
for(const name of ['dist','media','evidence','DEVELOPMENT-JOURNEY.html','docs/usage.json']){
 await cp(name,name==='dist'?root:root+'/'+name,{recursive:true})
}
const edit=async (name,replace)=>{
 const f=root+'/'+name
 await writeFile(f,replace(await readFile(f,'utf8')))
}
await edit('evidence/index.html',s=>s
 .replaceAll('../Island-Westbound.html','../')
 .replaceAll('../Island-Westbound-preview.mp4','../media/island-westbound.mp4')
 .replaceAll('../public/credits.txt','../credits.txt')
 .replace("'1080p','60 fps'","'540p','30 fps'")
 .replace('for a smooth 1080p export.', 'for the original 1080p export. This stream uses the smaller web encode.'))
await edit('DEVELOPMENT-JOURNEY.html',s=>s.replaceAll('https://az9713.github.io/gpt-6.3-astra-persistent-mode-demo/','./'))
await writeFile(root+'/.nojekyll','')
console.log('Ready in',root)
