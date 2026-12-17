// Build the pair of original low-poly bronze figures for the bank's forecourt.
// Coordinates are in metres, facing +Z. Ellipsoid SDFs and tapered spline
// strokes make a continuous skin. Marching cubes and quadric decimation
// run offline so the models add no sculpting work on the walking path.
import * as T from 'three';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
import { writeFile } from 'node:fs/promises';

await MeshoptSimplifier.ready;
const N=164;
const xSize=.97,ySize=1.066,zSize=1.711,baseY=.983;
const steps=[xSize*2/N,ySize*2/N,zSize*2/N];
const iso=new MarchingCubes(N,new T.MeshBasicMaterial(),false,false,450000);
const field=iso.field;
iso.isolation=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

function sculpt(x,y,z,a,b,c,smooth=.026,ax=0,az=0,ay=0,cut=false) {
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(ax,ay,az)).elements;
  const r=[0,1,2].map(i=>Math.abs(m[i]*a)+Math.abs(m[i+4]*b)+Math.abs(m[i+8]*c)+smooth+.042);
  const origin=[x,y-baseY,z].map((p,i)=>p/steps[i]+N/2);
  const [xs,ys,zs]=origin.map((p,i)=>Math.max(0,Math.floor(p-r[i]/steps[i])));
  const [xe,ye,ze]=origin.map((p,i)=>Math.min(N,Math.ceil(p+r[i]/steps[i])));
  const f=Math.min(a,b,c);
  for(let k=zs;k<ze;k++)for(let j=ys;j<ye;j++){
    const dy=(j-origin[1])*steps[1],dz=(k-origin[2])*steps[2],start=(k*N+j)*N;
    const u1=m[1]*dy+m[2]*dz,v1=m[5]*dy+m[6]*dz,w1=m[9]*dy+m[10]*dz;
    for(let i=xs;i<xe;i++){
      const dx=(i-origin[0])*steps[0];
      const u=(u1+m[0]*dx)/a,v=(v1+m[4]*dx)/b,w=(w1+m[8]*dx)/c;
      const d=f*(1-Math.sqrt(u*u+v*v+w*w));
      const id=start+i,prev=cut?-field[id]:field[id],h=Math.max(0,smooth-Math.abs(prev-d));
      const val=Math.max(prev,d)+h*h*.25/smooth;
      field[id]=cut?-val:val;
    }
  }
}
function stroke(nodes,r=.075,smooth=.018,taper=.65){
  const line=new T.CatmullRomCurve3(nodes.map(a=>new T.Vector3(...a)));
  const n=Math.max(9,Math.ceil(line.getLength()/(r*.5)));
  const samples=line.getPoints(n);
  for(let i=0;i<=n;i++){
    const {x,y,z}=samples[i],t=i/n;
    const w=r*(.771+.267*Math.sin(t*Math.PI)-t*t*t*t*taper);
    sculpt(x,y,z,w,w,w,smooth);
  }
}

function pose(open){
  iso.reset();field.fill(-4);
  let seed=418921;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const splay=open?.05:0;
  // Trunk with lifted rib cage, muscular shoulders and tucked pelvis.
  sculpt(0,.409,-.391,.506,.455,.972,.111,-.118);
  sculpt(0,.528,-.041,.516,.526,.818,.137,-.147);
  sculpt(0,.619,.314,.543,.645,.647,.147,-.237);
  sculpt(0,.433,-.927,.549,.444,.435,.156);
  sculpt(0,.984,.401,.504,.729,.564,.167,.265);
  sculpt(0,1.193,.393,.512,.574,.519,.127);
  sculpt(0,1.367,.681,.409,.386,.453,.078);
  for(const s of [-1,1]){
    sculpt(s*.34,.458,-.791,.331,.467,.58,.088,-.25);
    sculpt(s*.454,.21,-.91,.239,.224,.397,.072);
    sculpt(s*.456,.119,-.566,.187,.124,.446,.047);
    sculpt(s*.531,.119,-.262,.165,.128,.282,.045);
    sculpt(s*.422,.438,.38,.204,.399,.384,.065);
    sculpt(s*.411,.296,.625,.157,.274,.43,.05,.378);
    sculpt(s*.337,.146,.905,.159,.131,.438,.043,.04,0,-.167*s);
    sculpt(s*.32,.149,1.278,.18,.154,.217,.038);
    for(let j=0;j<4;j++){
      const x=.335+(j-1.5)*.092,z=1.423-.021*(j-1.5)**2;
      sculpt(s*x,.116,z,.058,.096,.139,.013,.19);
      sculpt(s*(.522+(j-1.5)*.066),.081,-.043-.015*(j-1.5)**2,.042,.066,.106,.011);
    }
  }
  // The curled tail follows the stone bed and folds back along the haunch.
  stroke([[0,.51,-1.222],[-.398,.315,-1.293],[-.635,.184,-1.22],
    [-.74,.118,-.886],[-.719,.116,-.437],[-.679,.165,-.265],[-.631,.205,-.172]],.078,.014,.19);
  sculpt(-.627,.189,-.169,.101,.068,.159,.034,-.42);
  // Combed crown, cheek locks and the heavy mane draped across the chest.
  for(let j=-5;j<=5;j++){
    const x=j*.071,k=x*x*1.51,t=rand()*.03;
    stroke([[x,1.647-k,.93-k],[x*1.012,1.779-k+t,.741],
      [x*1.087,1.823-k+t,.538],[x*1.21,1.714-k,.311],[x,1.525-k,.063]],.073,.015);
  }
  for(const s of [-1,1]){
    for(let i=0;i<10;i++){
      const t=i/9,offset=rand()*.031;
      stroke([[s*(.32+.162*t),1.656-.611*t,.592+.107*t],
        [s*(.449+.074*t+offset),1.49-.632*t,.386+.116*t],
        [s*(.483+.091*t),1.36-.676*t,.197+.158*t],
        [s*(.431+.126*t),1.229-.592*t,.072+.139*t],
        [s*(.311+.129*t),1.109-.451*t,-.097+.096*t]],.087+offset,.017);
      stroke([[s*(.24+.147*t),1.61-.164*t,.854-.376*t],
        [s*(.409+.116*t),1.349-.259*t,.818-.391*t],
        [s*(.374+.191*t),1.115-.321*t,.907-.529*t],
        [s*(.301+.187*t),.892-.194*t,.985-.441*t],
        [s*(.221+.221*t),.774-.222*t,.94-.356*t]],.07+rand()*.016,.013);
    }
    for(let i=0;i<7;i++){
      const t=i/6;
      stroke([[s*(.511-.142*t),1.21-.413*t,.407-.49*t],
        [s*(.568-.082*t),.993-.452*t,.568-.387*t],
        [s*(.438-.084*t),.797-.411*t,.821-.283*t],
        [s*(.34-.144*t),.606-.218*t,.959-.149*t]],.079,.016);
      stroke([[s*(.397-.356*t),.979-.036*t,.735+.125*t],
        [s*(.398-.356*t),.825-.166*t,.866+.122*t],
        [s*(.285-.257*t),.701-.256*t,.95+.013*t],
        [s*(.177-.166*t),.615-.244*t,.964+.041*t]],.072,.014);
    }
    // Ears and the recessed ear bowls.
    sculpt(s*.392,1.663,.497,.121,.154,.113,.019,.143,-s*.486);
    sculpt(s*.425,1.689,.586,.084,.113,.114,.009,.121,-s*.581,0,true);
    sculpt(s*.24,1.294,.87,.156,.16,.189,.076);
    sculpt(s*.195,1.45,1.007,.153,.066,.096,.037,.087,s*.251,s*.292);
    sculpt(s*.213,1.4,1.066,.136,.061,.089,.022,.01,s*.322,-s*.39,true);
    sculpt(s*.221,1.374,1.022,.107,.053,.055,.015,.108,s*.171,-s*.406);
    sculpt(s*.127,1.216+splay,1.083,.143,.132,.177,.026,-.237);
    sculpt(s*.184,1.184+splay,1.071,.112,.059,.154,.014,-.003,s*.164);
    sculpt(s*.057,1.538,1.021,.042,.107,.042,.017,-.624,-s*.218);
  }
  sculpt(0,1.367+splay,.994,.126,.155,.218,.044,.415);
  sculpt(0,1.282+splay,1.172,.128,.095,.131,.024);
  sculpt(0,1.312+splay,1.241,.116,.055,.068,.017);
  for(const s of [-1,1])sculpt(s*.08,1.311+splay,1.284,.036,.024,.031,.008,0,-s*.397,0,true);
  // The two lions are distinguished by the pose of the lower jaw.
  const chin=open?.892:1.047;
  sculpt(0,chin,.993,.226,.123,.218,.022,open?.236:0);
  sculpt(0,chin-.051,1.071,.198,.103,.154,.018);
  for(const s of [-1,1]){
    stroke([[s*.265,1.163,.966],[s*.198,chin+.099,.982],[s*.154,chin,1.081],
      [s*.09,chin-.031,1.144]],.061,.017,.291);
    for(let j=0;j<4;j++)sculpt(s*(.024+j*.042),chin-.11+j*.013,1.096-j*.011,.042,.089,.081,.014,.271);
  }
  sculpt(0,open?1.062:1.117,1.167,.227,open?.127:.037,.254,.012,0,0,0,true);
  if(open)sculpt(0,.977,1.089,.159,.048,.117,.013,-.046);
  // Narrow channels in the bronze follow the flow from the crown, around
  // the ears to the two side locks, then curl back into the chest.
  const fade=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
  const channel=t=>Math.pow(Math.max(0,Math.cos(t)),3)*.031+
      Math.pow(Math.max(0,Math.cos(t*2+.6)),3)*.013;
  for(let k=0;k<N;k++)for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const idx=k*N*N+j*N+i;
    if(Math.abs(field[idx])>.07)continue;
    const y=baseY+(j-N/2)*steps[1],x=(i-N/2)*steps[0],z=(k-N/2)*steps[2];
    const patina=Math.cos(69*x+12*Math.cos(19*z))*Math.sin(y*73-61*z);
    const a=Math.abs(x);
    const flanks=fade(.285,.429,a)*fade(.513,.794,y)*fade(1.671,1.52,y)*fade(-.227,.122,z)*fade(1.033,.837,z);
    const crown=fade(1.515,1.711,y)*fade(1.148,.89,z)*fade(.081,.331,z);
    const bib=fade(.238,.667,y)*fade(1.201,.871,y)*fade(.621,.836,z)*fade(.489,.368,a);
    const flankCurl=channel(42*(z+.257*Math.sin(y*6.19+a*1.95)+.115*Math.cos(y*8.317+z*1.594)+.08*a));
    const crest=channel(67*(x+.046*Math.sin(z*8+x*11)+.013*Math.cos(z*5)));
    const beard=channel(71*(x+.062*Math.sin(y*9+x*4)));
    const cuts=flanks*flankCurl+crown*crest+bib*beard;
    field[idx]=Math.min(y-.011,field[idx]+.0025*patina-cuts);
  }
  iso.update();
}
function storePose(targets){
  const vertices=[],indices=[],coords=new Map();
  for(let i=0;i<iso.count;i++){
    const p=iso.positionArray,v=[p[3*i]*xSize,p[3*i+1]*ySize+baseY,p[3*i+2]*zSize];
    const key=v.map(n=>Math.round(n*9901)).join(',');
    let id=coords.get(key);
    if(id===undefined){id=vertices.length/3;coords.set(key,id);vertices.push(...v)}
    indices.push(id);
  }
  const pos=new Float32Array(vertices),tri=new Uint32Array(indices);
  const buffers=[];
  for(const n of targets){
    const [ids]=MeshoptSimplifier.simplify(tri,pos,3,n*3,.028);
    const [map,count]=MeshoptSimplifier.compactMesh(ids);
    const out=new Int16Array(count*3);
    for(let i=0;i<map.length;i++){
      const j=map[i];
      if(j===0xffffffff)continue;
      for(let k=0;k<3;k++)out[3*j+k]=Math.round(pos[3*i+k]*10000);
    }
    console.log(iso.count/3,'triangles to',ids.length/3,count,'vertices');
    buffers.push(Buffer.from(Uint16Array.of(count,ids.length).buffer),
      Buffer.from(out.buffer),Buffer.from(new Uint16Array(ids).buffer));
  }
  return buffers;
}
const out=[];
for(const open of [true,false]){
  pose(open);out.push(...storePose([12420,782]));
}
await writeFile('src/arch-guardians.dat',Buffer.concat(out));

