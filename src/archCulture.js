// Cultural monuments. The facades are modeled for a moving eye on the tram
// corridor, with true recesses, arcades and projecting stonework.
import { T, CivicKit, stone, polished, steel, paint, bronze, curtain,
  inside, lamp, water, spray, railing, roof, pi, sides, white, lights } from './archCivicKit.js';

let globeMaterial;
function globe() {
  if(globeMaterial) return globeMaterial;
  const c=document.createElement('canvas');c.width=1024;c.height=512;
  const g=c.getContext('2d');
  g.fillStyle='#1d2b35';g.fillRect(0,0,c.width,c.height);
  g.strokeStyle='#78603e';g.lineWidth=.63;
  for(let j=0;j<512;j+=32){g.beginPath();g.moveTo(0,j);g.lineTo(1024,j);g.stroke();}
  for(let j=0;j<1024;j+=32){g.beginPath();g.moveTo(j,0);g.lineTo(j,512);g.stroke();}
  // A stylized gilt relief, centred on the coast of East Asia.
  const land=[
    [0,64,40,69,68,45,98,58,128,50,175,60,202,48,234,71,211,81,204,106,222,132,245,156,235,184,218,197,200,222,195,201,173,190,151,213,139,240,124,207,94,189,78,211,59,184,78,168,57,147,28,152,26,136,42,125,47,106,18,110,4,90],
    [0,143,32,150,66,192,65,208,51,222,48,254,29,288,18,323,0,333],
    [192,303,216,299,231,280,260,295,277,274,291,327,276,346,267,359,241,332,214,343,205,326,191,321],
    [174,243,192,253,206,264,222,273,207,268,184,258],
    [206,239,217,232,227,246,221,254,208,250],
    [226,214,235,217,244,232,238,240,235,234],
    [263,153,274,139,285,126,286,136,282,152],
    [344,307,361,284,366,314,347,335],
    [459,86,484,53,518,65,560,56,604,82,611,118,593,145,613,163,591,198,594,231,560,208,552,227,512,211,501,177,480,160,471,116],
    [579,219,608,235,625,245,674,268,670,302,648,324,631,363,605,399,595,356,603,321,580,294,563,263],
    [652,44,677,42,706,49,688,92,671,103,659,74],
    [870,141,906,158,952,151,986,137,1000,163,1024,158,1024,316,989,336,953,301,941,257,897,256,885,238,851,239,834,188],
    [841,101,879,122,891,85,970,65,1005,80,1024,62,1024,146,995,122,963,149,931,128,916,122,886,147,855,128]
  ];
  g.fillStyle='#d2a666';g.strokeStyle='#e9c281';g.lineWidth=2;
  for(const list of land) {
    g.beginPath();g.moveTo(list[0],list[1]);
    for(let j=2;j<list.length;j+=2)g.lineTo(list[j],list[j+1]);
    g.closePath();g.fill();g.stroke();
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  globeMaterial=new T.MeshStandardMaterial({map,roughness:.33,metalness:.47});
  return globeMaterial;
}

function fountain(k,y,z) {
  k.post(0,y+.25,z,3.47,.5,0x92684e,polished,32);
  k.post(0,y+.56,z,3.69,.17,0xa07860,bronze,32);
  k.post(0,y+.661,z,3.45,.044,0x4597b2,water,32);
  k.post(0,y+1.04,z,1.05,.83,0xe0d1b8,stone,24,.83);
  k.post(0,y+1.46,z,1.12,.18,0xb98d54,bronze,28);
  k.post(0,y+1.68,z,.38,.36,0x66523a,bronze,18,.72);
  k.ball(0,y+2.6,z,.95,.95,.95,white,globe(),k.near?32:16).rotation.y=-.23;
  if(!k.medium) return;
  k.hoop(0,y+.64,z,3.57,.07,0xb99261,bronze,true,36);
  k.hoop(0,y+1.48,z,1.09,.046,0xf2c895,bronze,true,26);
  for(let j=0;j<22;j++){
    const a=pi*2*j/22, x=Math.sin(a), q=Math.cos(a);
    const h=.73+k.rng()*.84;
    const count=k.near?7:3;
    for(let p=0;p<count;p++){
      const a=p/count,b=(p+1)/count;
      const ra=2.67-a*.62,rb=2.67-b*.62;
      k.line(ra*x,y+.662+4*a*(1-a)*h,z+ra*q,rb*x,y+.662+4*b*(1-b)*h,z+rb*q,
        .051-.021*a,0xd9edfc,spray,4,.933);
    }
    if(k.near){
      for(let n=0;n<6;n++){
        const tx=(k.rng()-.5)*.25+2.5*x,tz=(k.rng()-.5)*.25+2.5*q;
        k.ball(tx,y+.66+h*.81+k.rng()*.35,z+tz,.019,.047,.024,0xc2deea,spray,4);
      }
    }
  }
}

export function library(k,tree) {
  const c=0xe5c79f, trim=0xf5ddbc, dark=0x927e65, glass=0x94cbe8;
  const y=3.84, face=-21.5;
  k.forecourt(0xbaaea0);
  k.masonry(0,22.1,-42.5,66,44.2,31,c);
  // Upper terrace over a glazed street-level reading room.
  k.masonry(0,y/2-.09,-17.6,68,y-.18,18.8,0x97846d);
  k.masonry(0,y-.31,-15.04,68,.63,22.25,0xd3b69d);
  k.entrance(0,0,-5.13,30,3.21,16);
  k.box(0,y-.55,-4.74,30,.13,1.74,0x655844,steel);
  k.post(0,y-.35,-4.78,4.7,.71,0xe7ccaf,paint,28).scale.z=2.29;
  k.masonry(0,y-.09,-15,68,.186,20.65,0xd4b79e,polished);
  if(k.medium){
    k.face(0,y+.61,-4.03,30,1.21,0xbbe0dc,railing,1,1);
    k.box(0,y+1.23,-4.03,30,.054,.064,0xbfc8be,steel);
    for(let j=-9;j<=9;j++){
      k.post(j*1.65,y+.61,-4.04,.032,1.235,0xaabbba,steel);
      if(k.near) k.post(j*1.65,y+.123,-4.04,.072,.238,0x7e8587,steel);
    }
  }
  for(const s of sides) {
    // Cream-clad flanking towers and their deeply hooded square windows.
    k.masonry(24.2*s,24.28,-31.3,20,40.88,23.8,c);
    k.masonry(24.2*s,44.63,-31.32,20.7,.84,24.65,trim);
    k.masonry(24.2*s,45.25,-31.29,20.38,.46,24.09,dark);
    k.masonry(24.2*s,45.79,-31.45,20.7,.79,24.47,trim);
    for(let j=0;j<10;j++){
      const cy=6+j*4;
      for(let i=0;i<4;i++){
        const x=(16.78+i*4.82)*s;
        k.box(x,cy,-19.287,2.58,2.48,.267,dark,paint);
        const tint=[0x8cb8ca,0x7da2b7,0x7d9fb9,0x6990a6,0x7494ac][(i*7+j*31+i*j)%5];
        k.box(x,cy,-19.125,2.21,2.13,.093,tint,curtain);
        if(k.medium){
          k.face(x,cy,-19.07,2.17,2.09,tint,curtain,.059,.116);
          k.box(x,cy+.6,-19.019,2.186,.078,.137,0x574533,steel);
          k.masonry(x,cy-1.17,-19.08,2.63,.215,.49,trim);
          k.masonry(x,cy+1.25,-19.12,2.76,.31,.63,trim);
          k.box(x,cy+1.13,-18.812,2.8,.081,.125,dark);
          if(k.near){
            k.masonry(x,cy+1.42,-19.07,2.93,.107,.71,trim);
            k.gable(x,cy+1.44,-19.04,2.86,.31,.44,c);
            for(const p of sides)k.box(x+p*1.12,cy,-19.08,.119,2.25,.28,trim);
          }
        }
      }
    }
    k.masonry(s*13.97,23.4,-21.85,1.28,39.1,6.1,trim);
    k.masonry(s*13.97,4.35,-21.75,1.72,1.21,6.8,0xb89e80);
    k.entrance(s*9.98,y,face-.76,6.58,4.2,4);
    k.post(s*6.52,6.06,face+2.96,.53,4.51,c,stone,14);
    k.post(s*6.52,8.18,face+2.96,.67,.26,dark,bronze,14);
    k.stairs(s*21.5,0,-.57,11.6,24,.16,.327,0xb4afa8,true);
    k.masonry(s*29.81,1.91,-7,5.29,3.82,12.5,0xc4b7a4);
    k.masonry(s*15.33,1.92,-6.25,.67,3.84,6.5,c);
    k.planter(s*10.8,y,-6.04,7.1,1.43,0x99755a,true);
    k.planter(s*10.5,.015,-2.31,4.5,1.24,0xd2bfaa,true);
    if(tree && k.medium) tree(k,31.1*s,-7.1,10.7,561+s,k.lod,y);
    for(const x of [11.72,23.8]){
      if(k.medium){
        k.post(s*x,y+1.54,-12,.054,3.2,0x8c8a82,steel,8);
        k.ball(s*x,y+3.29,-12,.22,.257,.22,0xd9ebf2,lamp,10);
      }
    }
    k.bollards(2.4*s,7.46*s,-1.56,1.68,.58);
  }
  k.glass(0,25.91,face-3.45,27.8,35.13,6.9,0xd8f9ff);
  k.entrance(0,y,face-.86,14.9,4.46,8);
  k.masonry(0,11.68,face+1.71,19.27,6.85,3.45,c);
  k.nameplate(0,0,11.77,face+3.47,17.92,4.83);
  k.box(0,8.281,face+1.71,19.38,.21,3.64,0xae9a7e);
  lights(k,0,8.166,face+2.33,8,18.1);
  for(let j=0;j<5;j++){
    k.box(0,15.24+j*3.9,face+.031,27.5,.18,.163,0x405665,steel);
  }
  k.masonry(0,26.964,face+.078,27.59,.695,4.625,trim);
  k.masonry(0,26.624,face+.121,27.21,.209,4.621,dark);
  k.face(0,27.928,face+2.328,27.015,1.209,0x739990,railing,1,1);
  k.box(0,28.527,face+2.34,27.26,.073,.06,0x584938,bronze);
  for(const s of sides){
    k.post(4.42*s,32.3,face+.785,.675,10.5,trim,stone,16);
    k.post(4.42*s,37.43,face+.785,.956,.45,dark,stone,16);
  }
  for(let j=-1;j<=1;j++){
    k.masonry(8.59*j,34.35,face+1.82,6.95,4.11,2.14,c);
    k.masonry(8.59*j,34.35,face+2.94,6.15,3.41,.18,trim);
    k.hoop(8.59*j,34.39,face+3.077,1.18,.077,0xb48f6d,bronze,false,24);
    k.gable(8.59*j,33.52,face+3.083,2.17,1.9,.09,c);
  }
  // The arch at the principal elevation forms the library's "gate to knowledge".
  k.vault(0,35.7,face+1.59,28.75,9.66,6.6,4.88,c,16);
  k.arch(0,35.7,face+4.11,6.53,7.41,.77,trim);
  k.arch(0,35.7,face+4.55,7.17,7.38,.215,dark);
  k.masonry(0,45.91,face+1.06,30.1,1.14,6.68,trim);
  k.masonry(0,48.34,face-1.83,24.89,4.47,4.38,0x897966);
  for(let j=-3;j<=3;j++) k.post(j*3.72,48.74,face+2.08,.61,5.19,trim,stone,12);
  k.masonry(0,51.39,face+1.44,26.78,.74,7.1,c);
  k.gable(0,51.73,face+1.48,27.05,5.17,7.2,trim);
  k.gable(0,52.07,face+5.11,21.56,3.88,.16,c);
  for(const s of sides) k.beam(0,56.93,face+5.1,13.72*s,51.73,face+5.1,.416,.72,trim);
  if(k.medium) fountain(k,y,-10.5);
}

function ionic(k,x,y,z,h,r,c,detail) {
  k.masonry(x,y+.24,z,r*2.73,.48,r*2.73,c);
  k.post(x,y+h*.5,z,r,h-.81,c,paint,detail?16:10,.88);
  if(detail){
    for(const [py,rad,ht] of [[.49,1.28,.128],[.62,1.16,.14],[.73,1.07,.091],
      [h-.72,.99,.133],[h-.575,1.09,.177],[h-.356,1.18,.23]]){
      k.post(x,y+py,z,r*rad,ht,c,paint,16);
    }
    for(let j=1;j<9;j++){
      k.post(x,y+.4+h*j/9,z,r*(1-.12*j/9),.023,0xa89880,paint,14);
    }
    for(const s of sides) {
      k.hoop(x+s*r*.95,y+h-.348,z+r*.875,r*.31,r*.104,c,paint,false,10);
      k.ball(x+s*r*.95,y+h-.348,z+r*.875,r*.196,r*.196,r*.128,0xbdae93,paint,6);
    }
  }
  k.box(x,y+h-.155,z,r*2.84,.31,r*2.84,c);
}

function courtFacade(k,count,front) {
  const w=4.76, span=count*w, rise=.39, second=6.14, height=11.63;
  const c=0xd8cbb0,cap=0xe1d5be, dark=0x9f8d77;
  const columns=front?2:count;
  k.masonry(0,6.16,-3.52,span,11.86,1.15,0x807057);
  k.masonry(0,.203,-1.92,span+.44,.406,6.3,0xafa18c);
  k.masonry(0,.086,-1.606,span+1.12,.172,6.84,0xb3a48f);
  k.masonry(0,second,-1.55,span+.05,.476,3.21,cap);
  for(let j=0;j<count;j++){
    const x=(j-(count-1)*.5)*w;
    const isCentral=front&&Math.abs(x)<w*2.25;
    const portico=isCentral?.93:0;
    // The street wall is pierced by real arches in front of a dark passage.
    k.masonry(x-w/2,1.95,portico,w-2.93,3.17,1.04,c);
    if(j===count-1)k.masonry(x+w/2,1.95,portico,w-2.93,3.17,1.04,c);
    k.vault(x,3.523,portico,w+.008,2.403,1.465,1.04,c,8);
    k.arch(x,3.523,portico+.555,1.45,1.87,.159,cap,9);
    k.face(x,2.49,-2.914,2.59,4.19,0x92795b,inside,.25,1);
    k.box(x,2.52,-2.833,.064,4.04,.125,0x453323);
    k.box(x,3.48,-2.806,2.68,.119,.128,0x493628);
    k.masonry(x,6.43,portico,4.78,.179,1.28,cap);
    k.box(x,7.32,portico+.33,4.84,.166,.401,cap);
    if(k.near){
      for(let p=1;p<11;p++){
        const a=pi*p/11;
        k.beam(x+1.46*Math.cos(a),3.522+1.46*Math.sin(a),portico+.655,
          x+1.875*Math.cos(a),3.522+1.875*Math.sin(a),portico+.655,.026,.051,dark);
      }
      k.masonry(x,5.227,portico+.691,.283,.612,.23,cap);
      for(let p=0;p<9;p++){
        const xx=x+(p-4)*.404;
        k.post(xx,6.878,portico+.323,.097,.837,cap,paint,5,.59);
        k.post(xx,6.623,portico+.323,.119,.182,cap,paint,5,.86);
      }
    }else{
      for(let p=0;p<9;p++)k.box(x+(p-4)*.404,6.89,portico+.323,.143,.861,.125,cap);
    }
    k.box(x,8.36,-2.886,1.756,3.27,.15,0x302923);
    k.face(x,8.416,-2.781,1.548,3.131,0xa59684,inside,.25,1);
    k.arch(x,9.923,-2.799,.02,.877,.174,0x32271f,paint,8);
    k.arch(x,9.923,-2.739,.883,1.114,.21,dark,stone,8);
    if(isCentral){
      k.masonry(x,8.87,.32,w-.056,5.03,.86,c);
      k.box(x,8.606,.794,1.874,3.761,.12,0x33281f);
      k.arch(x,10.46,.804,.02,.95,.173,0x342722,paint,8);
      k.arch(x,10.46,.903,.957,1.109,.25,cap,stone,8);
    }
    if(!front || j<columns+1 || j>=count-columns){
      if(j>0)ionic(k,x-w*.5,rise,1.11,height,.536,cap,k.near);

    }else{
      ionic(k,x-w*.5,6.2,1.15,5.82,.29,cap,k.near);
    }
    if(k.near) {
      for(let p=0;p<6;p++)k.box(x+(p-2.5)*.774,12.519,1.94,.35,.21,.41,c);
      for(let p=0;p<8;p++)k.post(x+(p-3.5)*.517,14.093,1.12,.147,.84,cap,paint,5,.61);
    }
    k.box(x-w*.5,14.12,1.139,.496,.946,.461,cap);
  }
  for(const [y,d,h,tint] of [[12.07,4.74,.38,c],[12.42,4.93,.32,dark],[12.8,5.13,.52,c],
    [13.12,5.49,.2,dark],[13.34,5.85,.28,cap],[13.608,5.04,.308,c]]){
    k.masonry(0,y,-.386,span+1.813,h,d,tint);
  }
  k.box(0,14.643,1.118,span+1.66,.259,.722,cap);
  if(front){
    k.gable(0,13.483,.44,25.83,4.11,3.75,c);
    k.gable(0,13.906,2.33,21.29,2.99,.16,0xb59e80);
    k.arch(0,13.974,2.418,.01,1.67,.161,0x5d5446,paint,12);
    k.arch(0,13.974,2.499,1.67,2.186,.166,cap,stone,12);
    for(const s of sides){
      k.beam(0,17.79,2.51,s*13.21,13.521,2.51,.372,.512,cap);
      k.hoop(s*4.118,14.752,2.551,.556,.116,cap,paint,false,12);
      k.ball(s*4.118,14.752,2.497,.349,.346,.121,c,paint,7);
      for(let m=0;m<5;m++){
        const a=(m+.462)*pi/10;
        k.ball(s*2.427*Math.cos(a),13.977+2.427*Math.sin(a),2.581,.277,.253,.171,c,paint,7);
      }
    }
    justice(k,cap);
  }
}

function courtRoof(k,z) {
  const width=20.18,depth=23.38,angle=.862;
  const lo=15.487,hi=19.422;
  const truss=0x5d483b;
  k.box(0,14.927,z,38.167,1.177,44.761,0x514944);
  k.box(0,lo-.118,z,width*2,.25,depth*2,truss);
  k.box(0,hi-.141,z,(width-5)*2,.282,(depth-5)*2,0x63534e);
  const points=[[-width,depth],[width,depth],[width,-depth],[-width,-depth]];
  for(let i=0;i<4;i++) {
    const [a,b]=points[i],[c,d]=points[(i+1)%4];
    const n=Math.ceil(Math.max(Math.abs(a-c),Math.abs(b-d))/2.9);
    const p=[],uv=[],idx=[];
    for(let j=0;j<=n;j++){
      const t=j/n,x=a*(1-t)+c*t,q=b*(1-t)+d*t;
      p.push(x,lo,z+q,x*(1-5/width),hi,z+q*(1-5/depth));
      uv.push(j*angle,0,j*angle,1.948);
      if(j<n){
        const v=2*j;
        idx.push(v,v+2,v+3,v,v+3,v+1);
      }
      if(k.near && j<n) {
        const da=(c-a)/n,db=(d-b)/n;
        for(let s=0;s<3;s++){
          k.box(x+da*s/3,15.137,z+q+db*s/3,.174,.416,.187,truss);
        }
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
    g.computeVertexNormals();
    k.addGeo(g,roof,0xe8dfce,0,0,0);
    k.line(a,lo+.049,z+b,a*(1-5/width),hi,z+b*(1-5/depth),.113,truss,paint,6);
  }
}

// Small figure and scales at the summit of the pediment.
function justice(k,c) {
  const y=18.306,z=2.263;
  k.masonry(0,y-.298,z,.934,.64,.911,c);
  k.post(0,y+.526,z,.393,1.058,c,paint,9,.54);
  k.post(0,y+1.249,z,.226,.514,c,paint,9,1.287);
  k.ball(0,y+1.675,z,.193,.267,.213,c,paint,9);
  k.box(0,y+1.716,z+.163,.385,.058,.117,c);
  k.line(-.16,y+1.445,z,-.529,y+1.307,z+.129,.113,c,paint,7);
  k.line(-.516,y+1.311,z+.131,-.936,y+1.711,z+.218,.092,c,paint,7);
  k.line(.187,y+1.445,z,.537,y+1.026,z+.124,.102,c,paint,7);
  k.line(.543,y+1.05,z+.132,.675,y+.131,z+.236,.043,c,paint,5);
  k.box(-.978,y+1.68,z+.209,.717,.036,.054,c);
  for(const side of sides) {
    const x=-.978+.291*side;
    k.line(x,y+1.676,z+.207,x,y+1.309,z+.21,.016,c,paint,4);
    k.post(x,y+1.267,z+.218,.068,.079,c,paint,7,1.81);
  }
}

export function court(k,tree) {
  k.forecourt(0xbcb09a);
  const c=0xe1d5be,z=-29.4;
  // Ionic colonnade toward Des Voeux Road, pediment toward the square.
  k.masonry(0,6.134,z,36.2,12.31,39.6,0xb9a381);
  k.masonry(0,13.47,z,41.35,2.49,46.79,c);
  courtRoof(k,z);
  for(const s of sides){
    k.masonry(s*21.897,6.127,-5.152,2.144,11.746,2.137,c);
    k.masonry(s*21.857,12.133,-5.164,2.824,.413,2.717,c);
    k.masonry(s*21.857,13.117,-5.164,2.996,1.597,2.918,c);
    k.masonry(s*21.841,14.123,-5.188,2.423,1.107,2.418,c);
  }
  for(const [x,depth,yaw,n,front] of [[0,-5.63,0,9,false],[-21.42,-31.81,-pi/2,11,false],[21.42,-31.81,pi/2,11,true]]){
    if(!k.medium && yaw!==0)continue;
    const wall=new CivicKit({i:58,lod:yaw===0?k.lod:Math.max(1,k.lod)},1);
    wall.position.set(x,0,depth);
    wall.rotation.y=yaw;
    if(k.medium) courtFacade(wall,n,front);
    else{
      wall.masonry(0,7,0,43,14,4,c);
      for(let j=-4;j<=4;j++) wall.box(j*4.76,5,2.082,2.61,9,.21,0x655644);
    }
    k.add(wall);
  }
  // Drum, oxidized roof panels and stepped lantern.
  const dz=z+6.054;
  k.post(0,18.68,dz,8.01,5.905,c,paint,28);
  k.post(0,21.11,dz,8.54,.49,0xac9b7d,paint,28);
  k.post(0,21.61,dz,8.659,.57,c,paint,28);
  const dome=new T.SphereGeometry(1,32,13,0,pi*2,0,pi/2);
  k.addGeo(dome,bronze,0x968a76,0,21.855,dz,8.17,7.28,8.17);
  if(k.medium) {
    for(let i=0;i<20;i++){
      const a=2*pi*i/20, x=Math.sin(a), q=Math.cos(a);
      k.post(8.02*x,19.365,dz+8.02*q,.187,3.329,0xd7c197,paint,6);
      k.plane(Math.sin(a+.158)*8.041,19.375,dz+Math.cos(a+.158)*8.041,1.34,1.924,0x534939,paint,a+.158);
      for(let j=0;j<7;j++){
        const u=1.455*j/7,v=1.455*(j+1)/7;
        k.line(8.2*x*Math.cos(u),21.872+7.31*Math.sin(u),dz+8.2*q*Math.cos(u),
          8.2*x*Math.cos(v),21.872+7.31*Math.sin(v),dz+8.2*q*Math.cos(v),.061,0x6b614e,bronze,4);
      }
    }
    for(let j=0;j<8;j++){
      const a=j*1.42/8;
      k.hoop(0,21.877+7.31*Math.sin(a),dz,8.2*Math.cos(a),.043,0x796a54,bronze,true,32);
    }
  }
  for(const [y,r,h,c] of [[29.14,1.18,.42,0xbfad8c],[30.24,.885,2.217,0x887a61],
    [31.43,1.092,.23,0xd1be9b],[31.77,.79,.5,0xb1a188],[32.83,.09,1.68,0x968765]]){
    k.post(0,y,dz,r,h,c,bronze,12);
  }
  k.ball(0,33.812,dz,.165,.266,.165,0xd0ab71,bronze,8);
  if(!k.medium)return;
  k.masonry(-15.48,1.101,-1.535,3.74,2.14,.585,0x514233,polished);
  k.nameplate(7,-15.48,1.27,-1.222,3.4,1.053);
  for(const s of sides){
    k.planter(s*19.51,0,-1.09,4.25,1.8,0xab9a7e,true);
    k.planter(s*29.6,0,-7.92,9.7,2.61,0xb29e81);
    if(tree) tree(k,s*29.8,-7.91,11.6,147+s,k.lod,.53);
    k.post(s*9.24,18.662,-6.8,.046,11.13,0xe1dfd5,steel,8);
    k.ball(s*9.24,24.26,-6.8,.096,.096,.096,0xb59463,bronze,6);
  }
}
