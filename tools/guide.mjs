// Build the offline review page. All measurements come from the local
// production captures. No web requests are made when the guide is opened.
import {readFile,writeFile,stat,mkdir} from 'node:fs/promises'
import sharp from 'sharp'
import {execFileSync} from 'node:child_process'
import {chapters,route} from '../src/route.js'
const read=async name=>JSON.parse(await readFile('evidence/'+name,'utf8'))
const [views,walk,field,lights,controls]=await Promise.all([
 read('views/metrics.json'),read('traversal/run.json'),read('light-field.json'),
 read('lighting/study.json'),read('controls/report.json')])
const movie=await read('movie.json').catch(()=>null)
const descriptions=[
 'Look past the orange litter bin to the taxi and the covered tram stop. Tiled apartment blocks rise above the signs on King’s Road.',
 'Follow the tram wires past the shop arcade. Window air conditioners hang below the bands of bay windows.',
 'An umbrella, a dark saloon and a tram shelter occupy three different depths against the illuminated façades.',
 'The long break in the building line opens the street to the sky. Look through the foliage for the fenced courts.',
 'The arched entrance and stepped relief rise over a shaded tram platform on Causeway Road.',
 'Look up from the north pavement. The concrete ring spans the road, with repeated arches, railings and dark streaks under its rim.',
 'A green double-decker tram passes between buses beneath the giant retail screens.',
 'Glazed retail floors behind the junction reveal blonde display tables and a row of upper-level shops.',
 'The blue direction board hangs just before the flyover. The overhead deck casts a broad shadow across the road.',
 'A bus moves alongside the red paving and fruit displays. The sunlight reaches all the way to the shop line here.',
 'Follow the horizontal tile bands as they turn the rounded corner. Window grilles and air conditioners interrupt the pastel panels.',
 'The green fencing and trees at Southorn Playground give way to a long stretch of Johnston Road.',
 'Service pipes, projecting signs, air conditioners and a red pavement hydrant frame the approach to the next junction.',
 'The pedestrian bridge joins wide glass and stone façades along Queensway. Red taxis pass under the high summer light.',
 'Look beyond the flower beds and stone entry arch to the diagonal braces of the tower.',
 'The steel suspension structure steps back from the colonnaded ground floor and the escalators.',
 'The court’s arched colonnade, balustrades and central dome sit across Des Voeux Road Central from the bank.',
 'A red tram and a double-decker bus pass the covered pavement on the approach to Pedder Street.',
 'The westbound journey ends here. The tram line and the rows of offices continue towards Sheung Wan.',
 'The lens tilts up between the diagonal frame of the Bank of China Tower and the stepped steel of the HSBC Main Building.',
 'Separate bronze sculptures flank the escalators. Look for the mane, mouth and front paws of the nearer lion.',
 'The yellow bars, English and Chinese curb warning, and two streams of pedestrians align with the signal cycle.',
 'Light falls rapidly from the opposite wall to the underside of the arcade. Foot shadows follow the crowd across the brickwork.',
 'The lower shelves hold tied stacks of newsprint. The locally generated headlines sit under a lip of painted red metal.',
 'The yellow paint breaks at the grooves of the 1,067 mm gauge track. This inspection shot is mid-crossing. Walk here starts on the adjoining pavement.',
 'A weathered bilingual bus-stop stencil follows the traffic direction, framed by short lane dashes and double yellow lines.',
 'The circular bridge seen from the opposite pavement, before walking under its arches.'
]
const extras=[['Two towers','金鐘'],['Bronze lions','滙豐銅獅'],['Yellow crossing','行人過路處'],['Under the arcade','英皇道'],['The newsstand','報紙檔'],['Tram rails','電車軌道'],['Bus stop','巴士站'],['Circular footbridge','怡和街圓形天橋']]
const frame=(pose,title,cn,src,note,more={})=>{
 const [s,x,yaw,pitch]=pose
 const atCurb=Math.abs(x)<9.51
 return {title,cn,src,note,road:route.road(s)[1],s,href:'../Island-Westbound.html?s='+s+'&x='+(atCurb?-10.43:x)+'&yaw='+(atCurb?-1.5:yaw)+'&pitch='+(atCurb?-.29:pitch),...more}
}
const stills=views.frames.map((v,i)=>{
 const [title,cn]=i<chapters.length?chapters[i].slice(1,3):extras[i-chapters.length]
 return frame(v.pose,title,cn,'views/'+v.name+'.jpg',descriptions[i],{gain:v.exposure,max:v.hdr.max,white:v.highlights,black:v.shadows})
})
const jog=await read('jog/run.json').catch(()=>null)
function checkpoints(log,folder){
 if(!log)return []
 const frames=[frame(views.frames[0].pose,'North Point','北角',folder+'/start.jpg','The offline file at its initial position, before the first key press.')]
 for(const v of log.samples){
  const t=Math.floor(v.wallSeconds),time=String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')
  const name=v.s===route.length?'Pottinger Street':v.district
  frames.push(frame([v.s,v.x,v.yaw,v.pitch],name,'',folder+'/'+v.file,
    time+' elapsed. This frame comes from the uninterrupted browser run. The HUD shows the route location at capture.',
    {time,frames:v.frames,eye:v.eye,geometries:v.geometries,gain:v.exposure[0]}))
 }
 return frames
}
const studyNames=[['King’s Road arcade','英皇道'],['Newsstand','報紙檔'],['Yee Wo Street','怡和街'],['Hennessy Road','軒尼詩道'],['HSBC forecourt','滙豐總行大廈']]
const studyNotes=[
 'Look at the pedestrian in the foreground, the red paving and the dark side of the awning.',
 'Watch the crates and the papers under the lip of the stand. These are shaded surfaces with little direct sky visibility.',
 'Compare the underside of the concrete ring with the sunlit arches. The reflection and sky are held fixed.',
 'Check the shaded bus flank at left, then the bright paving beside the fruit stall.',
 'Look at the lion plinth and the covered area behind the escalators. The broad sunlit surface changes much less.'
]
const study=lights.frames.map((v,i)=>frame(v.view,...studyNames[i],'lighting/'+v.results.full.jpg,studyNotes[i],v))
const film=movie?.chapters?.map((v,i)=>{
 const [title,cn]=v.tags.title.split('  ')
 const {s,href,src}=stills[[1,24,3,4,5,6,7,22,10,11,14,21,17,19][i]-1]
 return {start:+v.start_time,end:+v.end_time,title,cn,s,href,src}
})||[]
const groups=[stills.slice(0,19),stills.slice(19),checkpoints(walk,'traversal'),study,film,checkpoints(jog,'jog')]
await mkdir('evidence/thumbs',{recursive:true})
const thumbs=new Map()
for(const item of groups.flat()){
 if(!thumbs.has(item.src)){
  const thumb='thumbs/'+item.src.replaceAll('/','-').replace('.jpg','.webp')
  const src='evidence/'+item.src,dest='evidence/'+thumb
  if((await stat(src)).mtimeMs>(await stat(dest).catch(()=>({mtimeMs:-1}))).mtimeMs)
   await sharp(src).resize(192,108).webp({quality:77}).toFile(dest)
  thumbs.set(item.src,thumb)
 }
 item.thumb=thumbs.get(item.src)
}
if(film.length){
 const name='Island-Westbound-preview.mp4'
 const video=await stat(name)
 for(const [i,c] of film.entries()){
  const thumb='thumbs/film-'+String(i+1).padStart(2,'0')+'.webp'
  const dest='evidence/'+thumb
  if(video.mtimeMs>(await stat(dest).catch(()=>({mtimeMs:-1}))).mtimeMs){
   const png=execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-threads','2',
     '-ss',String(c.start+.32*(c.end-c.start)),'-i',name,'-frames:v','1','-vf','scale=384:216',
     '-c:v','png','-f','image2pipe','-'],{windowsHide:true})
   await sharp(png).resize(192,108).webp({quality:82}).toFile(dest)
  }
  c.thumb=thumb
 }
}
const data={
 repairs:!!(await stat('evidence/repairs/revised-close.jpg').catch(()=>null)),
 groups,completed:walk.completed,elapsed:walk.elapsedSec,frames:walk.metrics?.frames,
 jogComplete:jog?.completed,jogElapsed:jog?.elapsedSec,jogFrames:jog?.metrics?.frames,
 maximumHighlights:Math.max(...views.frames.map(v=>v.highlights)),
 maximumShadows:Math.max(...views.frames.map(v=>v.shadows)),
 profiles:field.profiles.map(v=>v.slice(0,4).map(n=>Math.round(n*1000)/1000)),
 up:controls.adaptation.up.map(v=>[v.dt,v.gain,v.target]),
 down:controls.adaptation.down.map(v=>[v.dt,v.gain,v.target])
}
const template=await readFile('tools/guide.html','utf8')
await writeFile('evidence/index.html',template.replace('/*WALK_DATA*/null',()=>JSON.stringify(data).replaceAll('<','\\u003c')))
console.log('Review gallery',groups.map(g=>g.length),'completed',data.completed)

