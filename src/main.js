import {ready,asset} from './resources.js'
import {createSignals} from './signals.js'
import {createAudio} from './audio.js'
import {updateBillboards} from './billboards.js'
import {createCrowd} from './crowd.js'
import * as T from 'three'
import {route,clamp,visits} from './route.js'
import {move,glance,wrapAngle} from './navigation.js'
import {routeMap,chapterPicker} from './map.js'
import {world} from './world.js'
import {illuminate} from './lighting.js'
import {installBounce} from './irradiance.js'
import {film} from './film.js'
import {groundY} from './ground.js'
import {createTraffic} from './traffic.js'
import {updateLeaves} from './plants.js'

const $=selector=>document.querySelector(selector)
const params=new URLSearchParams(location.search)
function preference(name,fallback){
 try{return localStorage.getItem('hk'+name)??fallback}catch{return fallback}
}
function save(name,value){try{localStorage.setItem('hk'+name,value)}catch{}}
const desired=params.get('quality')||preference('Quality',matchMedia('(pointer:coarse)').matches?'low':'balanced')
const quality=['low','balanced','high'].includes(desired)?desired:'balanced'
const canvas=$('#lens')
let renderer
async function start(){
 $('#map a').href=asset('./credits.txt')
 const gl=canvas.getContext('webgl2',{antialias:false,powerPreference:'high-performance',alpha:false})
 if(!gl||!gl.getExtension('EXT_color_buffer_float'))throw Error('This walk needs WebGL 2 and floating point render targets. Enable hardware acceleration and reload.')
 renderer=new T.WebGLRenderer({canvas,context:gl,antialias:false,powerPreference:'high-performance'})
 renderer.info.autoReset=false
 const camera=new T.PerspectiveCamera(66,1,.055,765),scene=new T.Scene()
 const lighting=illuminate(renderer,scene,quality)
 const radiance=params.has('noProbes')?null:installBounce(renderer,'irradiance.bin',.85)
 const post=film(renderer,camera,quality)
 const number=(k,d)=>params.has(k)&&Number.isFinite(Number(params.get(k)))?Number(params.get(k)):d
 const side=number('x',-10.62)<0?-1:1
 const state={s:clamp(number('s',0),0,route.length),x:side*clamp(Math.abs(number('x',-10.62)),9.51,11.65),yaw:wrapAngle(number('yaw',side*.382)),pitch:clamp(number('pitch',.153),-1.37,1.43),time:0,auto:false,paused:params.has('paused'),quality,
  guided:preference('Guided','on')==='on',motion:preference('Motion',matchMedia('(prefers-reduced-motion: reduce)').matches?'off':'on')==='on'}
 const area=world(scene,quality)
 let invalid=false
 function resize(){
  if(innerWidth<1||innerHeight<1)return
  let scale=Math.min(devicePixelRatio,Math.sqrt(({high:3040000,balanced:1850000,low:830000}[quality]||1600000)/(innerWidth*innerHeight)))
  let w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale)
  renderer.setSize(w,h,false);post.resize(w,h)
  camera.aspect=w/h;camera.fov=w/h<1?78:65;camera.updateProjectionMatrix()
  invalid=true
 }
 resize();addEventListener('resize',resize)
 const traffic=createTraffic(scene,route)

 const [crowd,lights,volume]=await Promise.all([createCrowd(scene,quality),lighting,radiance])
 const signals=createSignals(scene)
 const audio=createAudio()
 const keys=new Set()
 let bob=0,pace=0,height=1.64,velS=0,velX=0,roll=0,angle=state.yaw,tilt=state.pitch,manualUntil=0,autoSide=side
 function position(){
   const step=state.motion?Math.min(1,pace/1.45):0
   const sway=.026*step*Math.sin(bob)
   const breath=state.motion?.002*Math.sin(state.time*2.45):0
   route.point(camera.position,state.s,state.x+sway,height+.023*step*Math.sin(bob*2-.3)+breath)
   camera.rotation.set(tilt+.0028*step*Math.sin(bob*2+.9),route.yaw(state.s)+angle+.003*step*Math.sin(bob),state.motion?roll+.006*step*Math.sin(bob+.34):0,'YXZ')
   lights.follow(state.s)
 }
 const joy={x:0,y:0}
 function controls(dt){
   const key=(...names)=>names.some(n=>keys.has(n))
   const speed=key('ShiftLeft','ShiftRight')?3.9:1.55
   let f=Number(key('KeyW','ArrowUp'))-Number(key('KeyS','ArrowDown'))+joy.y
   let r=Number(key('KeyD'))-Number(key('KeyA'))+joy.x
   const rot=Number(key('ArrowLeft'))-Number(key('ArrowRight'))
   if(rot)manualUntil=state.time+6
   if(state.auto&&state.guided&&state.time>manualUntil){
     let target=glance(state.s,state.x),fade=1-Math.exp(-dt*.91)
     state.yaw+=clamp(wrapAngle(target.yaw-state.yaw),-.69,.69)*fade
     state.pitch+=clamp(target.pitch-state.pitch,-.42,.42)*fade
   }
   state.yaw+=rot*dt*1.54;state.pitch=clamp(state.pitch,-1.37,1.43)
   angle+=(state.yaw-angle)*(1-Math.exp(-dt*38))
   tilt+=(state.pitch-tilt)*(1-Math.exp(-dt*38))
   const sp=speed/Math.max(1,Math.hypot(f,r))
   let ds=sp*(Math.cos(angle)*f+Math.sin(angle)*r),dx=sp*(Math.cos(angle)*r-Math.sin(angle)*f)
   if(state.auto){
    if(Math.abs(state.x)<9.51){ds=0;dx=autoSide*1.62}
    else {ds=speed;dx=clamp((autoSide*10.52-state.x)*2,-1,1)}
    if(state.s>=route.length-.012){auto(false);state.s=route.length;ds=dx=0}
   }
   let decay=1-Math.exp(-dt*13)
   velS+=(ds-velS)*decay;velX+=(dx-velX)*decay
   const {s,x}=move(state,velS,velX,dt,traffic.vehicles)
   let actual=Math.hypot(s-state.s,x-state.x)/dt
   state.s=s;state.x=x
   pace+=(actual-pace)*decay;bob+=dt*pace*4.05/(1+.145*Math.max(0,pace-1.5))
   roll+=(-.006*velX-roll)*(1-Math.exp(-dt*5))
   height+=(1.64+groundY(s,x)-height)*(1-Math.exp(-dt*22))
 }
 function updateActors(dt){
   updateLeaves(state.time)
   updateBillboards(state.time)
   traffic.update(state.s,state.time,dt,state.x)
   crowd?.update(state,dt,traffic.vehicles)
   signals?.update(state.s,state.time)
   audio?.update(state,pace,bob,traffic.vehicles)
 }
 function render(dt){
   renderer.info.reset()
   position();post.render(scene,state.time,dt,state.motion);invalid=false
 }
 function jump(s,x=-10.62,yaw=-.382,pitch=.153,time=state.time){
   Object.assign(state,{s:clamp(s,0,route.length),x,yaw,pitch,time})
   angle=yaw;tilt=pitch;pace=bob=velS=velX=roll=0;height=1.64+groundY(state.s,x)
   autoSide=Math.sign(x)||-1;manualUntil=state.time+3.5
   area.refresh(state.s,true);updateActors(0);position();lights.capture(state.s)
   post.reset();render(.016);hud()
 }
 function hud(){
  const d=visits.findLast(v=>state.s>=v[0]),road=route.road(state.s)
  const set=(el,s)=>{if(el.textContent!==s)el.textContent=s}
  set($('#district'),d[1]+'  '+d[2]);set($('#road'),road[1]+'  '+road[2])
  $('#progress').style.width=(100*state.s/route.length)+'%'
  $('#finish').hidden=state.s<route.length-.05
  if(!state.auto) set($('#auto'),state.s>route.length-.05?'Walk again':'Auto walk')
  if(!$('#map').hidden){
   set($('#distance'),(state.s/1000).toFixed(2)+' km from North Point   ·   '+((route.length-state.s)/1000).toFixed(2)+' km to go')
   updatePin(state.s);updateStops(state.s)
  }
 }
 function auto(value){
  if(value){
   if(state.s>=route.length-.02)jump(0)
   autoSide=(Math.abs(state.x)<9.5&&Math.abs(velX)>.04?Math.sign(velX):Math.sign(state.x))||-1
   manualUntil=state.time+1.3
  }
  state.auto=value;$('#auto').textContent=value?'Stop walking':'Auto walk';$('#auto').setAttribute('aria-pressed',value)
 }
 function toggleMap(show){
  if(show===!$('#map').hidden)return
  $('#map').hidden=!show
  audio.pause(show)
  if(show){
   $('#hint').style.opacity=0
   document.exitPointerLock?.();$('#ui').hidden=false;keys.clear()
   hud();updateStops(state.s,true)
  }
 }
 function choose(...args){
  auto(false);toggleMap(false)
  jump(...args);canvas.focus()
 }
 const updatePin=routeMap($('#chart'),choose)
 const updateStops=chapterPicker($('#stops'),choose)
 const face=()=>{state.yaw+=wrapAngle(-state.yaw);state.pitch=.055;manualUntil=state.time+6}
 $('#straight').onclick=face;$('#finish').onclick=()=>choose(0,-10.62,-.382,.153,0)
 for(let [selector,key] of [['#guide','guided'],['#motion','motion']]){
   let el=$(selector)
   el.checked=state[key];el.onchange=()=>{state[key]=el.checked;save(key==='guided'?'Guided':'Motion',el.checked?'on':'off')}
 }
 const full=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.()}
 $('#quality').value=quality
 $('#quality').onchange=e=>{
  save('Quality',e.target.value)
  for(const k of ['s','x','yaw','pitch'])params.set(k,state[k].toFixed(4))
  params.set('quality',e.target.value);location.search=params.toString()
 }
 $('#location').onclick=()=>toggleMap(true);$('#close').onclick=()=>toggleMap(false)
 $('#auto').onclick=()=>auto(!state.auto);$('#full').onclick=full
 $('#sound').onclick=async()=>{$('#sound').setAttribute('aria-pressed',await audio?.toggle());$('#mute').style.display=audio?.enabled?'none':''}
 // On mobile a pan of the scene can suppress the next synthesized click.
 // Consume short taps on the fixed controls directly. Scrollable chapter
 // entries deliberately retain their native touch and focus behaviour.
 for(const b of document.querySelectorAll('#location,#actions button,#straight,#finish,#close')){
  let start
  b.addEventListener('touchstart',e=>{start=e.changedTouches[0]},{passive:true})
  b.addEventListener('touchcancel',()=>{start=null})
  b.addEventListener('touchend',e=>{
   const t=e.changedTouches[0]
   if(start&&start.identifier===t.identifier&&e.cancelable){
    e.preventDefault()
    if(Math.hypot(t.clientX-start.clientX,t.clientY-start.clientY)<13)b.click()
   }
   start=null
  },{passive:false})
 }
 addEventListener('keydown',e=>{
  if(e.code==='Escape'){toggleMap(false);$('#ui').hidden=false;return}
  if(e.code==='KeyM'&&!e.repeat){toggleMap($('#map').hidden);return}
  if(!$('#map').hidden||e.target.tagName==='SELECT')return
  if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
  if(e.repeat)return
  keys.add(e.code)
  if(['KeyA','KeyD','KeyW','KeyS','ArrowUp','ArrowDown'].includes(e.code))auto(false)
  if(e.code==='Space')auto(!state.auto)
  if(e.code==='KeyH')$('#ui').hidden=!$('#ui').hidden
  if(e.code==='KeyF')full()
  if(e.code==='KeyV')$('#sound').click()
  if(e.code==='KeyR')face()
 })
 addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear())
 let pointer=-1,px=0,py=0
 canvas.onpointerdown=e=>{pointer=e.pointerId;px=e.clientX;py=e.clientY;canvas.setPointerCapture(pointer);toggleMap(false)}
 canvas.onpointerup=canvas.onpointercancel=()=>pointer=-1
 canvas.ondblclick=()=>{if(!matchMedia('(pointer:coarse)').matches)canvas.requestPointerLock?.()?.catch?.(()=>{})}
 document.onpointermove=e=>{
  if(e.pointerId!==pointer&&document.pointerLockElement!==canvas)return
  const locked=document.pointerLockElement===canvas,m=e.pointerType==='touch'?.005:.0028
  state.yaw-=(locked?e.movementX:e.clientX-px)*m
  state.pitch=clamp(state.pitch-(locked?e.movementY:e.clientY-py)*m,-1.37,1.43)
  px=e.clientX;py=e.clientY;manualUntil=state.time+6
 }
 const stick=$('#stick')
 function steer(e){
   let rect=stick.getBoundingClientRect()
   joy.x=clamp((e.clientX-rect.x-55)/38,-1,1);joy.y=clamp((rect.y+55-e.clientY)/38,-1,1)
   stick.firstElementChild.style.transform='translate('+joy.x*32+'px,'+(-joy.y*32)+'px)'
 }
 stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);auto(false);steer(e)}
 stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))steer(e)}
 stick.onpointercancel=stick.onpointerup=()=>{joy.x=joy.y=0;stick.firstElementChild.style.transform=''}
 $('#stage').textContent='Lighting the neighbourhood…'
 await new Promise(resolve=>requestAnimationFrame(resolve))
 area.refresh(state.s,true)
 await ready()
 jump(state.s,state.x,state.yaw,state.pitch)
 $('#status').remove()
 let prev=performance.now(),fps=0,frameTime=0,frameCount=0
 function advance(dt){
   state.time+=dt;controls(dt);area.refresh(state.s);updateActors(dt)
   lights.refresh(state.s,dt);render(dt);hud()
 }
 function frame(now){
   requestAnimationFrame(frame)
   const raw=Math.max(.0001,(now-prev)/1000);prev=now
   if(document.hidden)return
   if(state.paused||!$('#map').hidden){
    if(invalid)render(.016)
    return
   }
   advance(Math.min(raw,.08))
   frameTime+=raw;frameCount++
   if(frameTime>=.5){fps=frameCount/frameTime;frameCount=frameTime=0}
 }
 if(params.has('clean'))$('#ui').hidden=true
 setTimeout(()=>$('#hint').style.opacity=0,9500)
 window.walk={scene,camera,route,area,renderer,traffic,crowd,audio,lights,volume,post,state,jump,auto,advance,frame:()=>render(.016),
   stats:()=>({fps,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,memory:renderer.info.memory,exposure:post.exposure()})}
 requestAnimationFrame(frame)
}
start().catch(e=>{console.error(e);$('#stage').textContent=e.message})


