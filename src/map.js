import {route,stops,chapters} from './route.js'

// The trace uses the same centreline samples as the road mesh. Waterfront
// and neighbourhood blocks are a schematic background for orientation.
const xy=s=>[(route.Z(s)+5420)/13+15,(-route.X(s)-240)/13+17]
function pt(s){return xy(s).map(x=>x.toFixed(2)).join(',')}
export function routeMap(element,choose){
 const trace=Array.from({length:325},(_,i)=>pt(Math.min(5176,i*16))).join(' ')
 element.innerHTML=`<svg viewBox="0 0 360 158" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Vary your start along the route from North Point in the east to Central in the west.">
 <defs>
 <pattern id="grid" width="14" height="19" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
 <rect width="14" height="19" fill="#243030"/><path d="M0 0V19H14" fill="none" stroke="#354245" stroke-width="2"/>
 </pattern>
 <clipPath id="coast"><path d="M-2 44L24 46 23 52 57 62 54 69 73 77 126 74 127 67 144 63 154 66 157 77 202 77 231 70 234 75 254 78 259 89 271 87 285 69 284 53 289 39 297 25 327 9 333 9 358 -5 366 -3 366 164 -5 164Z"/></clipPath>
 </defs>
 <rect width="360" height="158" fill="#122834"/>
 <g clip-path="url(#coast)">
 <rect width="360" height="158" fill="url(#grid)"/>
 <path d="M-8 82Q35 87 53 124L96 142 155 157 135 164H0M237 170Q257 132 279 114L304 94 328 59 382 37 380 175" fill="#253f34"/>
 <path d="M271 92L285 71 295 78 290 93 276 98Z" fill="#325548"/>
 <path d="M-1 63L49 78 62 95 171 99 263 92 300 41 361 5M-1 72L43 115 147 155 248 126 283 107 362 12M2 113L52 148M117 74L99 129M171 79L179 151M219 82L204 147" fill="none" stroke="#53605c" stroke-width="2" opacity=".5"/>
 </g>
 <text x="155" y="35" fill="#6e94a8" font-size="9.5" letter-spacing="2.5" text-anchor="middle">VICTORIA HARBOUR</text>
 <g fill="none" stroke-linecap="round" stroke-linejoin="round"><polyline points="${trace}" stroke="#171e20" stroke-width="5"/>
 <polyline points="${trace}" stroke="#f4c05f" stroke-width="2.2"/></g>
 ${stops.slice(1,22).map(([s])=>`<circle cx="${xy(s)[0]}" cy="${xy(s)[1]}" r="2.2" fill="#203039" stroke="#f7c668" stroke-width="1.25"/>`).join('')}
 <g fill="#f2eff0" font-size="10.5" font-weight="600" style="paint-order:stroke;stroke:#17262b;stroke-width:2.2px">
 <text x="13" y="67">Central</text><text x="144" y="116">Wan Chai</text>
 <text x="230" y="134">Causeway Bay</text><text x="261" y="17">North Point</text>
 </g>
 <g fill="#acbec7" font-size="9" text-anchor="middle"><text x="20" y="15">N</text><path d="M20 19L16 34 20 30 24 34Z"/></g>
 <g class="pin"><circle r="9" fill="#f4bf555d"/><circle r="5.4" stroke="#15272c" stroke-width="1.5" fill="#ffcd67"/><circle r="2.55" fill="white"/></g>
 </svg>`
 const pin=element.querySelector('.pin')
 let previous=''
 element.addEventListener('click',e=>{
   const svg=element.querySelector('svg')
   const v=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
   let best=Infinity,pick=0
   for(let s=0;s<=route.length;s+=4){
     let [x,y]=xy(s),dist=Math.hypot(x-v.x,y-v.y)
     if(dist<best){best=dist;pick=s}
   }
   if(best<22)choose(pick)
 })
 return s=>{
  const coord=pt(s)
  if(coord!==previous){pin.setAttribute('transform','translate('+coord+')');previous=coord}
 }
}
export function chapterPicker(element,choose){
 chapters.forEach(([s,name,cn,x,yaw,pitch,time],i)=>{
   let b=document.createElement('button')
   b.innerHTML='<i></i><span>'+name+' <small lang="zh-Hant">'+cn+'</small></span><label>'+(s/1000).toFixed(2)+'</label>'
   b.onclick=()=>choose(s,x,yaw,pitch,time)
   element.append(b)
 })
 let old=-1
 return (s,focus=false)=>{
  const active=chapters.findLastIndex(v=>s>=v[0])
  if(active===old&&!focus)return
  old=active
  for(let [i,b] of [...element.children].entries()){
   b.classList.toggle('active',i===active)
   if(i===active)b.setAttribute('aria-current','location')
   else b.removeAttribute('aria-current')
  }
  if(focus)element.children[active]?.scrollIntoView({block:'nearest'})
 }
}


