import {clamp,junction,random} from './route.js'
import {walkTime} from './trafficLight.js'

// A procedural, listener-relative street bed. There are no microphone inputs,
// autoplay permissions, network recordings or persistent browser processes.
export function createAudio(){
 let ctx,master,noise,air,rumble,trees,output,enabled=false,paused=false,lastStep=-1,lastBeep=0,nextBell=0
 const engines=new Map(),rng=random(722)
 function panGain(pan,vol){
  const p=ctx.createStereoPanner(),g=ctx.createGain()
  p.pan.value=pan;g.gain.value=vol;p.connect(g);g.connect(master)
  return {p,g}
 }
 function soundBuffer(seconds,fn){
  const b=ctx.createBuffer(1,Math.floor(ctx.sampleRate*seconds),ctx.sampleRate)
  const a=b.getChannelData(0)
  for(let i=0;i<a.length;i++)a[i]=fn(i/ctx.sampleRate)
  return b
 }
 function wash(f,q,v,pan=0,type='bandpass'){
  const n=ctx.createBufferSource(),filt=ctx.createBiquadFilter(),{p,g}=panGain(pan,v)
  n.buffer=noise;n.loop=true;filt.type=type;filt.frequency.value=f;filt.Q.value=q
  n.connect(filt);filt.connect(p);n.start(0,rng()*4)
  return {n,f:filt,g,p}
 }
 function strike(freq,amp,duration,pan,delay=0){
  const t=ctx.currentTime+delay,osc=ctx.createOscillator(),{p,g}=panGain(pan,0)
  osc.frequency.value=freq;osc.connect(p)
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+.003)
  g.gain.exponentialRampToValueAtTime(.000001,t+duration)
  osc.start(t);osc.stop(t+duration+.01)
 }
 function transient(freq,vol,len,pan){
  const t=ctx.currentTime
  const n=wash(freq,.78,0,pan)
  n.g.gain.setValueAtTime(.0001,t);n.g.gain.linearRampToValueAtTime(vol,t+.009)
  n.g.gain.exponentialRampToValueAtTime(.0001,t+len)
  n.n.stop(t+len+.01)
 }
 function init(){
  ctx=new AudioContext()
  master=ctx.createGain();master.gain.value=.0
  const limiter=ctx.createDynamicsCompressor()
  limiter.threshold.value=-12;limiter.knee.value=8;limiter.ratio.value=4
  master.connect(limiter);limiter.connect(ctx.destination);output=limiter
  noise=soundBuffer(6.23,()=>rng()*2-1)
  air=wash(1470,.43,.041,-.39)
  rumble=wash(157,.38,.172,.52,'lowpass')
  trees=wash(5390,4,.0,.5)
  wash(398,.43,.096,-.16)
  wash(835,.72,.036,.29)
  wash(2380,1.4,.018,.78)
  document.addEventListener('visibilitychange',sync)
 }
 function sync(){
  if(!enabled)return
  if(document.hidden||paused)ctx.suspend()
  else ctx.resume()
 }
 function engine(v){
  const tyre=wash(713,.68,0),drive=wash(90,2.68,0,0,'lowpass')
  const motor=ctx.createOscillator(),g=ctx.createGain()
  g.gain.value=.05
  const wave=ctx.createPeriodicWave(new Float32Array(9),Float32Array.from([0,.72,.31,.5,.21,.29,.10,.08,.02]))
  motor.setPeriodicWave(wave);motor.connect(g);g.connect(drive.p);motor.start()
  return {tyre,drive,motor,g,seed:20*rng(),rang:false}
 }
 async function toggle(){
  if(!ctx)init()
  enabled=!enabled
  if(enabled&&!paused&&!document.hidden)await ctx.resume()
  master.gain.cancelScheduledValues(ctx.currentTime)
  master.gain.setTargetAtTime(enabled?.46:0,ctx.currentTime,.042)
  if(!enabled)setTimeout(()=>{if(!enabled)ctx.suspend()},330)
  return enabled
 }
 function update(state,pace,bob,vehicles){
  if(!enabled||ctx.state!=='running')return
  const t=ctx.currentTime,s=state.s,x=state.x
  const cs=Math.cos(state.yaw),sn=Math.sin(state.yaw)
  const pan=(dx,ds)=>clamp((cs*dx+sn*ds)/Math.hypot(dx,ds,1),-.94,.94)
  function set(p,value,tau=.063){p.setTargetAtTime(value,t,tau)}
  set(air.g.gain,.046+.012*Math.sin(t*.42))
  set(rumble.g.gain,.17+.03*Math.sin(t*.28))
  set(trees.g.gain,(s>1150&&s<1600?.023:.002)*(.8+.2*Math.cos(t*14.9)))
  const step=Math.floor(bob/Math.PI)
  if(step!==lastStep&&pace>.4){
    let p=step%2?.16:-.16,w=Math.abs(x)>8.5
    transient((w?310:189)+rng()*88,.224,.163,p)
    transient((w?2150:1220)+rng()*330,.059,.247,p)
    strike(88+rng()*25,.032,.118,p,.033)
  }
  lastStep=step
  const i=Math.floor(s/80),J=junction(i),ds=J.cross-s
  if(J.main&&Math.abs(ds)<33&&t>lastBeep){
   let u=walkTime(i,state.time),rapid=u>=0,vol=.049/(1+.2*Math.abs(ds))
   let stereo=pan(Math.sign(x)*9-x,ds)
   if(u<13||u%1<.55){
    strike(rapid?877:715,vol,.068,stereo);strike(rapid?1755:1145,vol*.39,.073,stereo)
    transient(2210,vol*1.37,.058,stereo)
   }
   lastBeep=t+(rapid?.089:.978)
  }
  for(let [v,o] of engines)if(Math.abs(v.s-s)>41){
    for(let loop of [o.tyre,o.drive]){set(loop.g.gain,0);loop.n.stop(t+.24)}
    o.motor.stop(t+.24);engines.delete(v)
  }
  for(let v of vehicles){
    const dx=v.x-x,ds=v.s-s,d=Math.hypot(dx,ds,1)
    if(d>40)continue
    if(!engines.has(v))engines.set(v,engine(v))
    const {tyre,drive,motor,seed}=engines.get(v),tram=v.kind==='tram',big=v.kind==='bus'||tram
    const speed=Math.abs(v.speed),power=1/(1+d*.254),doppler=343/(343+v.speed*ds/d)
    const p=pan(dx,ds)
    set(tyre.p.pan,p);set(drive.p.pan,p)
    set(tyre.g.gain,.18*power*speed*.12*(big?1.19:1))
    set(tyre.f.frequency,340+speed*94+seed*3)
    set(drive.g.gain,(.26+speed*.024)*power*(big?1.75:1))
    set(motor.frequency,(tram?154+14*speed:big?41+speed*3.1+seed:56+speed*4.7+seed)*doppler)
    set(drive.f.frequency,77+speed*12+seed+4*Math.sin(t*12+seed))
    if(tram&&t>nextBell&&d<24&&ds*v.speed<0&&speed>.5){
      const gain=.085/(1+d*.073)
      for(let delay of [0,.237]){
        for(let [f,g,h] of [[828,1,1.52],[1677,.48,1.28],[2210,.37,.73],[3115,.22,.36],[4938,.12,.27]])strike(f*doppler,g*gain,h,p,delay)
      }
      nextBell=t+17
    }
  }
 }
 return {toggle,update,pause(value){paused=value;sync()},
  stream(){
   if(!ctx)init()
   const dest=ctx.createMediaStreamDestination()
   output.connect(dest);return dest.stream
  },
  get enabled(){return enabled},get active(){return engines.size},get state(){return ctx?.state??'off'}}
}
