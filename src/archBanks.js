import guardians from './arch-guardians.dat?url&inline';
// Two very different structural systems seen along the approach to Central.
import { T, Kit, polished, steel, paint, glaze, bronze, curtain, grid,
  water, spray, lamp, pi, sides, white, lights, railing } from './archCivicKit.js';

function glassFacet(k,corners,uv,tint) {
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(corners.flat(),3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv.flat(),2));
  g.setIndex(corners.length===4?[0,1,2,0,2,3]:[0,1,2]);
  g.computeVertexNormals();k.addGeo(g,grid,tint,0,0,0);
}

// Four triangular prisms share a vertical edge. Their setbacks follow the
// diagonal geometry of the 52 m square plan, terminating in a single ridge.
function crystal(k,z) {
  const base=29,step=52,half=26;
  const edge=0xebf0f1, border=0xa8b5bc;
  const corners=[[-26,z],[26,z],[26,z-52],[-26,z-52]], center=[0,z-26];
  const tiers=[2,5,3,1];
  const p=([x,d],y)=>[x,y,d];
  function strut(a,b,width,tint=edge) {
    k.beam(...a,...b,width,width,tint,steel);
  }
  for(let n=0;n<4;n++){
    const a=corners[n],b=corners[(n+1)%4];
    const t=base+step*tiers[n],peak=t+half;
    const shade=[0xdbf6ff,0xb5d6e6,0xb0ccdf,0xdbdff2][n];
    glassFacet(k,[p(a,base),p(b,base),p(b,t),p(a,t)],
      [[0,0],[2,0],[2,tiers[n]*2],[0,tiers[n]*2]],shade);
    glassFacet(k,[p(a,t),p(b,t),p(center,peak)],[[0,0],[2,0],[1,1.4]],0xfdfefe);
    const next=base+step*tiers[(n+1)%4];
    if(t!==next){
      const low=Math.min(t,next),high=Math.max(t,next);
      const q=high===t?b:center, r=high===t?center:b;
      const yq=q===center?half:0,yr=r===center?half:0;
      const yspan=(high-low)/26;
      glassFacet(k,[p(q,low+yq),p(r,low+yr),p(r,high+yr),p(q,high+yq)],
        [[0,yq/26],[1.414,yr/26],[1.414,yspan+yr/26],[0,yspan+yq/26]],0xcbecff);
      strut(p(center,low+half),p(center,high+half),1.19);
      for(let y=low;y<high-.1;y+=step){
        strut(p(b,y),p(center,y+half),1.158);
        strut(p(center,y+half),p(b,y+step),1.163);
      }
    }
    strut(p(a,base),p(a,t),1.81);
    strut(p(b,base),p(b,t),1.81);
    strut(p(a,t),p(center,peak),1.575);
    strut(p(b,t),p(center,peak),1.575);
    for(let j=0;j<tiers[n];j++){
      const y=base+step*j;
      strut(p(a,y),p(b,y+step),1.275);
      strut(p(b,y),p(a,y+step),1.275);
      if(k.medium){
        strut(p(a,y),p(b,y),.287,border);
        // Stitch the metal perimeter to the glazing at the diagonal nodes.
        for(const pt of [a,b])k.box(pt[0],y,pt[1],2.021,1.819,2.021,edge,steel);
      }
    }
  }
  for(const a of [0,13.22]){
    k.post(a,332.2,z-26,.652,70.4,0xd9e0e3,steel,10,.344);
    k.line(a,329.2,z-26,13.22-a,314.8,z-26,.456,edge,steel);
  }
  k.box(6.61,329.2,z-26,13.41,.61,.61,edge,steel);
}

function waterGarden(k,s,tree) {
  const c=0x81908d,x=s*30.64;
  k.masonry(x,.343,-16.64,12.79,.697,26.33,0x3c4444,polished);
  k.box(x,.709,-15.345,12.104,.114,23.115,0x466d71,water);
  k.masonry(x,1.874,-25.228,11.94,3.74,4.87,0x788183,polished);
  k.planter(x,3.722,-25.231,9.774,3.211,0x656962);
  for(const side of sides)tree(k,x+side*2.458,-25.097,6.783,7154+side+s*34,1,4.182);
  for(let i=0;i<9;i++){
    const y=.71+.373*i,z=-8.211-i*1.789;
    k.masonry(x,y*.5,z,11.9,y,1.87,c,polished);
    k.box(x,y+.043,z,9.32,.096,1.839,0x4b8585,water);
    k.box(x,y-.12,z+.963,9.28,.379,.113,0x759799,water);
    if(k.near){
      for(let j=0;j<17;j++){
        const u=x+(k.rng()-.5)*9.149;
        const dy=k.rng()*.067;
        k.line(u,y+.083,z+.885,u+.011,y-.279,z+1.134,.012+k.rng()*.031,0x809ea7,spray,4,.55);
        k.ball(u,y-.266+dy,z+1.193,.092+k.rng()*.19,.025+dy,.074,0x8bafb6,spray,4);
      }
    }
    if(i%3===1){
      k.planter(x-s*2.851,y+.083,z,1.926,1.458,0x5c6969);
      tree(k,x-s*2.822,z,2.461,6119+i+s,2,y+.552);
    }
  }
  for(const o of sides) k.masonry(x+o*6,.622,-15.8,.512,1.269,24.87,0x616964,polished);
}

export function boc(k,tree) {
  const building=-23.4, c=0xbab9b3,dark=0x414649;
  k.forecourt(0x98958d,85);
  crystal(k,building);
  k.masonry(0,14.48,building-26,52.03,29.1,52,c);
  k.masonry(0,7.04,building-5.68,48.05,14.09,20.18,0x999891);
  // Black granite base and layered semicircular entrance off the forecourt.
  k.masonry(0,1.16,-16.9,48.076,2.33,5.435,dark,polished);
  k.masonry(0,7.17,-15.9,48.091,9.714,3.443,0xc7c3bd);
  k.masonry(0,13.107,-17.8,48.61,2.369,7.546,0xb3b4b2);
  k.box(0,2.794,-14.124,10.472,4.326,.189,0x2d3436);
  k.arch(0,4.907,-14.013,.024,5.326,.254,0x1b252b,paint,14);
  k.arch(0,4.897,-13.839,4.732,5.916,.882,0x424644,polished,18);
  k.arch(0,4.897,-12.994,4.489,5.211,1.229,0x8b8d88,polished,18);
  k.arch(0,4.897,-12.263,4.417,4.816,.492,0x35393d,polished,18);
  if(k.medium) {
    for(let i=0;i<13;i++){
      const a=i*pi/12;
      k.beam(0,4.9,-13.782,4.708*Math.cos(a),4.9+4.708*Math.sin(a),-13.782,.053,.119,0x8b8475,steel);
    }
    k.arch(0,4.897,-13.71,2.421,2.513,.116,0x928a7c,steel,18);
    k.arch(0,4.897,-13.71,.01,.597,.116,0x806f55,bronze,12);
  }
  k.entrance(0,.64,-13.94,8.78,4.151,6,0x7d8581);
  k.stairs(0,0,-9.858,14.8,4,.16,.438,0x757977);
  k.masonry(0,.31,-12.986,14.8,.665,2.78,0x696863,polished);
  k.box(0,.672,-12.89,5.006,.033,2.67,0x912429);
  for(const s of sides) {
    const x=s*5.152;
    k.masonry(x,2.67,-12.981,1.241,4.475,2.23,0x555653,polished);
    k.masonry(x,4.93,-12.124,1.423,.595,1.498,dark,polished);
    k.box(x,5.936,-11.942,1.16,1.488,1.156,0xd3e3cd,lamp);
    k.box(x,6.729,-11.942,1.263,.172,1.234,dark,bronze);
    for(const side of sides){
      k.box(x+.57*side,5.908,-11.356,.076,1.565,.059,dark,bronze);
      k.beam(x,5.83,-11.328,x+.583*side,5.191,-11.328,.077,.077,dark,bronze);
    }
    k.box(x,5.843,-11.326,1.171,.077,.068,dark,bronze);
    k.nameplate(4,s*14,8.638,-14.042,10.15,2.518);
    k.nameplate(3,s*14+.041,5.532,-14.109,8.896,2.432,0x28231e);
    k.nameplate(3,s*14,5.573,-14.054,8.896,2.432);
    k.planter(s*11.842,.013,-9.044,2.012,1.981,0xc7c3be);
    tree(k,s*11.842,-9.044,3.314,1715+s,k.medium?1:2,.481);
    if(k.medium) {
      waterGarden(k,s,tree);
      k.planter(s*21.022,0,-2.411,6.19,2.382,0x5b5a56,true);
      tree(k,s*21.104,-2.6,8.726,8134+s,k.lod,.52);
      k.bollards(s*1.5,s*12.27,-1.027,1.69,.694);
    }
  }
  // Ventilated band at the base of the prism and a row of deep reveals.
  k.box(0,25.212,building+.237,52.676,7.207,1.101,0xe3e2d9,steel);
  k.box(0,28.842,building+.516,52.534,.327,1.242,0xc6c4c3,steel);
  for(let j=0;j<8;j++){
    const x=(j-3.5)*6.385;
    k.box(x,25.275,building+.834,5.9,5.784,.251,0x253539,glaze);
    k.face(x,17.818,building+.127,5.61,6.914,0xbad3d8,curtain,.234,.288);
    k.box(x-2.816,17.769,building+.743,.596,7.527,1.62,c);
    if(!k.medium)continue;
    for(let i=0;i<=9;i++){
      const off=(i-4.5)*.632;
      k.box(x+off,25.275,building+1.012,.091,5.82,.128,0xc5c6c1,steel);
      k.box(x,25.275+off,building+1.026,5.957,.084,.119,0xabaeaa,steel);
    }
  }
}

// The lion pair uses indexed 0.1 mm sculpture coordinates. Its procedural
// volume and offline LOD simplification are in tools/arch-guardian.mjs.
let figures;
function bronzeFigures(){
  if(figures)return figures;
  const buf=Uint8Array.from(atob(guardians.split(',')[1]),c=>c.charCodeAt(0)).buffer;
  const data=new Uint16Array(buf);
  let offset=0;
  figures=[];
  for(let n=0;n<4;n++){
    const count=data[offset++],indices=data[offset++];
    const p=new Int16Array(buf,offset*2,count*3);
    offset+=count*3;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(Float32Array.from(p,v=>v*.0001),3));
    geo.setIndex(new T.BufferAttribute(new Uint16Array(buf,offset*2,indices),1));
    offset+=indices;
    geo.computeVertexNormals();
    const color=new Float32Array(count*3),normal=geo.attributes.normal;
    const patina=new T.Color(),brown=new T.Color(0x774f43),black=new T.Color(0x231f22);
    const crease=new Float32Array(count),valence=new Uint16Array(count);
    const tri=geo.index.array;
    for(let j=0;j<tri.length;j++){
      const a=tri[j],b=tri[j+(j%3===2?-2:1)];
      const dx=p[3*b]-p[3*a],dy=p[3*b+1]-p[3*a+1],dz=p[3*b+2]-p[3*a+2];
      crease[a]+=(dx*normal.getX(a)+dy*normal.getY(a)+dz*normal.getZ(a))/(Math.hypot(dx,dy,dz)+1);
      valence[a]++;
    }
    for(let i=0;i<count;i++){
      const x=Math.abs(p[3*i])*.0001,y=p[3*i+1]*.0001,z=p[3*i+2]*.0001;
      const chin=n<2?1.061:1.117;
      const jaws=z>.951 && x<.219 && Math.abs(y-chin)<(n<2?.132:.027);
      const occlusion=x<.25 && y<.46 && z>.034;
      const ridges=(Math.cos(x*37+y*56+z*64)+Math.sin(x*31-z*82))*.059;
      let t=.541+ridges+.186*normal.getY(i)+.072*Math.sin(y*13+19*x+z*8);
      t-=1.6*crease[i]/Math.max(1,valence[i]);
      if(occlusion)t*=.36;
      if(jaws)t*=.11;
      if(y>1.298 && y<1.443 && x<.319 && z>.996)t*=.466;
      patina.copy(black).lerp(brown,Math.min(1,Math.max(0,t))).toArray(color,i*3);
    }
    geo.setAttribute('color',new T.BufferAttribute(color,3));
    figures.push(geo);
  }
  return figures;
}
function guardian(k,x,z,turn,roar) {
  const stoneColor=0x303334;
  k.masonry(x,.367,z,1.921,.774,3.437,stoneColor,polished);
  k.masonry(x,.788,z,2.021,.213,3.563,0x4d5051,polished);
  k.box(x,.946,z,1.609,.157,3.126,0x694441,bronze);
  if(!k.medium)return;
  const f=new Kit();
  f.position.set(x,1.006,z);f.rotation.y=turn;
  k.add(f);
  const model=bronzeFigures()[(roar?0:2)+(k.near?0:1)];
  f.addGeo(model,bronze,white,0,0,0);
  if(!k.near)return;
  for(const s of sides) {
    f.ball(s*.208,1.392,1.071,.049,.028,.037,0x2b1e18,bronze,7).rotation.z=s*.257;
    if(roar){
      f.post(s*.156,1.155,1.183,.013,.117,0xb38563,bronze,7,2.117);
      f.post(s*.152,.974,1.144,.021,.099,0xba8662,bronze,7,.33);
    }
  }
}

function escalators(k){
  const run=9.17, rise=4.96, z=-7.33;
  for(const s of sides){
    const x=1.28*s;
    k.beam(x,-.4,z,x,rise-.4,z-run,2.032,.89,0x4b5051,steel);
    if(k.near)for(let i=0;i<32;i++){
      k.box(x,rise*(i+.5)/32-.082,z-run*(i+.5)/32,1.65,.172,run/32+.007,0x555859,steel);
      k.box(x,rise*(i+.5)/32+.013,z-run*i/32,1.612,.028,.021,0xdcc32b);
    }
    for(const p of sides){
      const a=x+p*.887;
      k.beam(a,.462,z,a,rise+.462,z-run,.081,.85,0x8da6a3,railing);
      k.beam(a,.143,z,a,rise+.143,z-run,.144,.29,0xbbc4c5,steel);
      k.line(a,.96,z,a,rise+.96,z-run,.067,0x1d2021,paint,8);
      k.line(a,.867,z,a,rise+.867,z-run,.045,0xcbd0d2,steel,8);
      k.line(a,.079,z,a,rise+.079,z-run,.04,0xbec4bd,steel,6);
      k.box(a,.432,z+.411,.117,.851,.877,0xb0c0c1,railing);
      k.line(a,.961,z,a,.961,z+.605,.066,0x1c2021,paint,8);
      k.line(a,.629,z+.901,a,.083,z+.901,.065,0x1c2021,paint,8);
      if(k.near)for(let i=0;i<5;i++){
        const a1=i*pi/10,a2=(i+1)*pi/10;
        k.line(a,.651+.31*Math.cos(a1),z+.605+.31*Math.sin(a1),
               a,.651+.31*Math.cos(a2),z+.605+.31*Math.sin(a2),.066,0x1c2021,paint,8);
      }
      k.box(a,.149,z+.484,.256,.287,1.196,0x9faaa9,steel);
      k.box(a,.195,z+1.094,.175,.035,.047,0x4eca5f,lamp);
    }
    k.box(x,.047,z+.571,1.524,.089,1.102,0x555858,steel);
    k.box(x,.102,z+.031,1.491,.032,.083,0xdebc32);
  }
}

export function hsbc(k,tree){
  const silver=0xd9d9d4, c=0xf0f0ea, edge=0xa8afaf, dark=0x2f434b;
  const lower=-8.31;
  k.forecourt(0xc0bbb2);
  k.glass(0,95.45,-31,54,157.332,17,0xc5dce8);
  k.glass(0,84.65,-12.4,44,139.43,13.82,0xacc6d4);
  k.glass(0,67.57,-45.82,48,121.53,19.57,0xbedde7);
  k.box(0,15.395,-16.31,58.7,1.69,23.485,silver,steel);
  k.box(0,9.54,-27.8,52,15.15,11.13,dark,glaze);
  k.masonry(0,7.97,-54.42,54,15.98,6.383,0x4d5551,polished);
  k.face(0,6.24,-51.164,51.957,12.484,0x688281,curtain,2.601,.512);
  k.face(0,9.72,lower,45.27,9.64,0xbac9cf,curtain,2.327,.411);
  k.box(0,4.953,lower-1.682,44.27,.493,3.379,0x434848,steel);
  for(const s of sides){
    k.box(s*12.443,4.953,lower-8.782,19.384,.493,10.841,0x434848,steel);
    k.box(s*2.708,4.953,lower-8.782,.157,.562,10.842,0xa1abad,steel);
    k.box(s*2.707,4.674,lower-8.782,.058,.047,10.752,0xc3d4db,lamp);
  }
  k.box(0,5.032,-19.57,5.586,.468,5.887,0x4d4e51,steel);
  k.entrance(0,0,-19.6,34,5.046,24,0xc5bdb2);
  k.entrance(0,5.091,-19.689,24,4.375,16,0xadb3b0);
  k.box(0,12.593,lower+.53,13.973,2.264,.123,0x425559,glaze);
  k.nameplate(1,0,12.627,lower+.624,13.56,2.17);
  for(const s of sides){
    const x=s*28.784;
    k.masonry(x,78.305,-23.34,6.817,156.61,15.378,0xc1c6c2,polished,9.6);
    k.masonry(x,68.15,-46.05,6.757,136.3,12.604,0xb4bec2,polished,9.6);
    k.glass(x,84.68,-31.422,6.8,169.36,7.32,0x8da8b3);
    k.glass(x,83.13,-11.45,6.827,142.5,8.06,0xc8d9dc);
    k.box(x,8.661,-20.32,6.813,17.327,17.94,0x4f5959,steel);
    for(const h of [14.92,42.379,77.219,110.1,137.193,155.481]){
      k.box(x,h,-12.36,7.112,.804,11.33,silver,steel);
    }
    for(const [depth,height] of [[-4.893,155.7],[-20.864,170.4],[-36.73,172.32],[-52.28,139.85]]){
      for(const offset of [-2.117,2.117]){
        const mx=s*(19.994+offset);
        k.post(mx,height*.5,depth,.889,height,c,steel,k.near?16:9);
        k.post(mx,.411,depth,1.072,.874,edge,steel,k.near?14:8);
        if(k.near && depth>-7)for(let j=1;j<=14;j++){
          k.post(mx,3.86*j,depth,.9,.105,edge,steel,16);
        }
      }
      const count=Math.floor(height/4);
      if(k.medium)for(let j=1;j<count;j++){
        const y=j*4;
        k.box(19.994*s,y,depth,4.445,.642,1.247,silver,steel);
        if(depth>-5.2 && k.near) {
          const q=k.box(19.994*s,y+.079,depth+.644,3.8,.321,.237,0xe0e1dd,steel);
          q.rotation.z=.077*s;
        }
      }
    }
  }
  const decks=[35.213,69.631,103.259,130.42,149.237];
  for(const y of decks){
    const front=-4.58;
    k.box(0,y,front-3.84,39.5,1.182,8.23,silver,steel);
    k.box(0,y-.22,front+.19,36.5,.217,.518,edge,steel);
    for(const s of sides){
      k.beam(0,y,front+.316,s*18.516,y+8.168,front+.316,1.147,1.228,c,steel);
      k.beam(0,y,-21.119,s*18.844,y+8.193,-21.119,1.137,1.177,c,steel);
      k.beam(s*21.748,y+7.713,front+.11,s*31.88,y,front-.163,.962,1.123,silver,steel);
      k.box(s*26.71,y,front-1.413,11.382,1.079,3.863,silver,steel);
      k.box(s*17.963,y+3.983,front-.973,.99,8.562,1.821,silver,steel);
    }
  }
  k.post(0,88.613,-4.942,.295,139.648,silver,steel,12);
  k.box(0,176.381,-24.1,42.757,4.836,10.57,0xd6d6ce,steel);
  k.nameplate(2,0,176.407,-18.761,19.25,4.607);
  for(const s of sides) {
    k.box(s*19.18,168.14,-24.07,4.412,14.181,5.458,0xb1bbb9,steel);
    k.beam(0,155.53,-20.338,s*20.448,169.938,-20.338,1.15,1.101,c,steel);
    k.beam(s*19.98,162.94,-20.311,0,175.031,-20.31,1.03,1.073,c,steel);
    k.box(s*20.183,170.308,-28.881,1.821,1.319,36.454,silver,steel);
  }
  if(!k.medium)return;
  for(let j=-16;j<=16;j++){
    const x=j*1.095;
    k.box(x,83.009,-5.332,.139,134.371,.518,silver,steel);
    k.box(x,9.751,lower+.069,.135,9.604,.31,0xc4c3b7,steel);
    if(k.near){
      for(let i=1;i<=3;i++)k.box(x+i*.274,9.731,lower+.018,.025,9.601,.075,edge,steel);
    }
  }
  for(let j=0;j<34;j++){
    const y=16.263+j*4;
    k.box(0,y,-5.145,36.61,.26,.883,edge,steel);
    if(k.near && j<14){
      k.box(0,y+.118,-4.552,36.69,.092,.566,silver,steel);
      for(let m=0;m<2;m++) k.box(0,y+.313+m*.256,-4.64,36.618,.066,.117,silver,steel);
    }
  }
  for(let j=-7;j<=7;j++){
    k.box(j*2.314,14.365,-6.524,.197,.573,4.289,0xaeb3b0,steel);
  }
  lights(k,0,14.566,-5.857,14,32.118);
  lights(k,0,4.666,-11.135,15,35.814);
  if(k.near){
    for(const s of sides){
      for(let j=0;j<9;j++)k.box(s*12.443,4.691,-11.536-j*.967,19.372,.043,.042,0x798686,steel);
      lights(k,s*11.413,4.659,-15.834,7,15.361);
      lights(k,s*11.413,4.659,-18.174,7,15.361);
    }
  }
  k.box(0,3.973,-19.419,7.539,.775,.071,0x272b2d,steel);
  k.nameplate(11,0,3.97,-19.37,6.49,.754);
  escalators(k);
  for(const s of sides){
    guardian(k,s*13.76,-2.718,-s*.241,s<0);
    k.planter(s*9.873,.023,-3.219,3.412,1.327,0xc2c2be,true);
    k.bollards(s*3.348,s*11.957,-.887,1.347,.678);
    k.bollards(s*16.634,s*26.132,-.832,1.614,.714);
    k.planter(s*28.826,0,-4.922,5.124,2.147,0xadb1ad,true);
    if(tree)tree(k,s*28.831,-4.917,8.59,7373+s,k.lod,.48);
  }
}
