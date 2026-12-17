// The architecture shares a small set of tileable surfaces and atlases. The
// generators deliberately use their own seeds so streaming a street twice
// produces the same apartments, curtains and repairs in the same positions.
import * as THREE from 'three';
import { cityReflection } from './archReflections.js';

export function randomStream(seed) {
  let s = (seed | 0) ^ 0xcef812;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c.getContext('2d', { alpha:false, willReadFrequently: true });
}

function tex(g, color = true, anisotropy = 4) {
  const t = new THREE.CanvasTexture(g.canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = anisotropy;
  return t;
}

function fill(g,c,x,y,w,h) { g.fillStyle=c; g.fillRect(x,y,w,h); }
function faded(g,x,y,w,h,a,b,horizontal = false) {
  const grad = g.createLinearGradient(x,y,x+(horizontal?w:0),y+(horizontal?0:h));
  grad.addColorStop(0,a);
  grad.addColorStop(1,b);
  fill(g,grad,x,y,w,h);
}
const pick = (r,a) => a[Math.floor(r()*a.length)];
const gray = (v,a=1) => 'rgba('+v+','+v+','+v+','+a+')';

// Periodic value noise with independent horizontal and vertical periods.
// Stretching selected octaves produces water-borne stains, while companion
// maps encode the correspondingly rougher paint, mortar and exposed cement.
function octave(dst,n,nx,ny,weight,r) {
  const table = new Float32Array(nx*ny);
  for (let k=0;k<table.length;k++) table[k]=weight*(r()-.5);
  const ix = new Int32Array(n), fx = new Float32Array(n);
  for(let x=0;x<n;x++){
    const u=x*nx/n, t=u|0, f=u-t;
    ix[x]=t; fx[x]=f*f*(3-2*f);
  }
  for(let y=0;y<n;y++){
    const v=y*ny/n, cell=v|0, f=v-cell, fy=f*f*(3-2*f);
    const a=cell*nx, b=((cell+1)%ny)*nx;
    for(let x=0;x<n;x++){
      const l=ix[x], rt=(l+1)%nx;
      const p=table[l+a]+fx[x]*(table[rt+a]-table[l+a]);
      const q=table[l+b]+fx[x]*(table[rt+b]-table[l+b]);
      dst[y*n+x] += p+(q-p)*fy;
    }
  }
}

function facadeSurface(tile) {
  const r=randomStream(tile ? 1729:802);
  const n=1024, g=canvas(n,n), m=canvas(n,n);
  const noise=new Float32Array(n*n), drip=new Float32Array(n*n);
  for(const [nx,ny,w] of [[7,5,21],[23,16,16],[58,41,11],[100,122,9],[340,292,9],[550,550,7]]) {
    octave(noise,n,nx,ny,w,r);
  }
  for(const [nx,ny,w] of [[26,5,27],[73,4,26],[173,15,18],[439,17,12]]) {
    octave(drip,n,nx,ny,w,r);
  }
  const pixels=g.createImageData(n,n), orm=m.createImageData(n,n);
  const vals=new Float32Array(tile ? 8192:64);
  for(let k=0;k<vals.length;k++) vals[k]=(r()-.5)*(tile?13:7);
  for(let i=0;i<noise.length;i++){
    const x=i&1023, y=i>>10, a=i*4;
    let stain=Math.max(0,drip[i]+noise[i]*.45-1);
    stain=Math.min(121, stain*stain*.09 + stain*.55);
    const aggregate = (r()-.5)*(tile ? 16:28);
    const grout=tile ? (x%16===0 || y%8===0) : false;
    const chipped=(!tile && noise[i]+stain*.08>15 && aggregate>4) ? 52:0;
    const joint=grout?43:tile && (x%16===1 || y%8===1) ? -13:0;
    const v = 238 + aggregate + vals[tile ? (x>>4)+(y>>3)*64:(x>>7)+(y>>7)*8]
        - stain * (tile ? .68:1) - noise[i] - joint - chipped;
    const d=pixels.data, b=orm.data;
    d[a]=v; d[a+1]=v-stain*.03; d[a+2]=v-stain*.13; d[a+3]=255;
    b[a]=255;
    b[a+1] = (tile?145:218) + aggregate + (grout?76:0) + stain*1.3;
    b[a+2]=0; b[a+3]=255;
  }
  g.putImageData(pixels,0,0); m.putImageData(orm,0,0);
  // Run-off and flaked accumulations along thin cracks in the render.
  if (!tile) for(let i=0;i<60;i++) {
    let x=r()*n, y=r()*n, vx=r()*1.4-.7;
    g.beginPath(); g.moveTo(x,y);
    const count=5+Math.floor(r()*19);
    for (let j=0;j<count;j++) {
      x+=r()*6-3+vx; y+=r()*2.4; g.lineTo(x,y);
    }
    g.strokeStyle='rgba(81,69,56,.41)'; g.lineWidth=.6; g.stroke();
  }
  const map=tex(g), roughnessMap=tex(m,false);
  return new THREE.MeshStandardMaterial({
    map, roughnessMap, roughness:1, metalness:0, vertexColors:true,
    bumpMap:map, bumpScale:tile?.003:.008
  });
}

const drapes=['#b5b1a5','#8b8375','#dfddd1','#a9acaa','#add3d8','#9da8a2','#98a09b',
  '#4b7577','#dcdbd2','#eee8e2','#b5ac9a','#bdaab0','#acb9ce','#667d86'];
const glassTints=['#204451','#34464b','#423d36','#293132','#274141','#32474d','#204b50','#2c4b50'];
const frames=['#b2b3ab','#f1ece0','#c2c6c0','#777d7a','#d5cec0','#747677','#55514a','#292927'];

function curtain(g,r,x,y,w,h) {
  const base=pick(r,drapes);
  const horizontal=r()<.31;
  fill(g,base,x,y,w,h);
  if(horizontal){
    const ht=2+r()*3;
    for(let cy=y; cy<y+h;cy+=ht) {
      fill(g,'#221b1d63',x,cy,w,1.35);
      fill(g,'#fff6ed50',x,cy+1,w,.75);
    }
    for(const f of [.17,.83]) fill(g,'#1c222b5a',x+f*w,y,1,h);
  }else{
    for(let cx=x;cx<x+w;){
      const fold=3+r()*8;
      faded(g,cx,y,fold,h,'#14141390','#fefcec27',true);
      cx+=fold;
    }
  }
  faded(g,x,y,w,h,'#101014bb','#1a1d202f');
}

// The opaque interiors and the sashes have separate optical properties.
// R is unused, G encodes roughness, B sets the relative reflection strength.
function windowSheet(){
  const r=randomStream(448571);
  const W=320,H=160;
  const g=canvas(W*8,H*8), m=canvas(W*8,H*8);
  for(let id=0;id<64;id++){
    const group=id>>4;
    const office=group===3, bay=group===2;
    const x0=(id%8)*W, y0=(id>>3)*H;
    for(const c of [g,m]){c.save(); c.translate(x0,y0); c.beginPath(); c.rect(0,0,W,H); c.clip();}
    const trim=office? '#697779':bay?pick(r,['#533e36','#1d2427','#333b3b']):pick(r,group===0?frames.slice(0,5):frames.slice(4));
    const tint=pick(r,glassTints);
    const col=office ? 3:bay ? 3+(r()<.2):4+Math.floor(r()*3);
    const span=(W-10)/col;
    const size=office?2.4:3.2+r()*2;
    const transom=office?null:bay ? (r()<.48 ? 116:36) : (r()<.8?26+r()*21:null);
    const pale=(group===0);
    const bright=office ? r()<.24 : r()<.08;
    fill(g,'#121717',0,0,W,H);
    fill(m,'#006122',0,0,W,H);
    fill(g,tint,4,4,W-8,H-8);
    // Adjacent panes weather at different rates. Keep roughness in linear
    // space so a specular sun glint breaks across sash and mullion joins.
    const optics=randomStream(75319+id);
    for(let p=0;p<col;p++){
      const roughness=office?42+optics()*28:53+optics()*32;
      const metal=office?180+optics()*53:151+optics()*43;
      fill(m,'rgb(0,'+roughness+','+metal+')',4+span*p,4,span+2,H-8);
    }
    for(let streak=0;streak<51;streak++){
      const sx=optics()*W;
      faded(m,sx,7,1+optics()*4,21+optics()*121,'#0077894d','#00857300');
    }
    const curtainStart=r();
    if(bright){
      faded(g,25,8,W*.8,H*.92,'#e1b779','#684122');
      for(let j=0;j<3;j++){
        fill(g,'#fff4c8',29+j*116,19+r()*8,38,3.5);
      }
    }
    if(curtainStart<.7){
      const h= (office && r()<.9)?(20+r()*76):H;
      const w=W*(.26+r()*.7);
      const site=r()<.5?-12:W-w+12;
      curtain(g,r,site,0,w,h);
      if(!office && r()<.5) curtain(g,r,site<0?W-64:0,0,64,H);
    }
    if(!office) {
      // Dark silhouettes of everyday clutter behind the glass.
      for(let i=0;i<12;i++) {
        const x=7+r()*(W-28), y=132+r()*17;
        fill(g,pick(r,['#17161099','#081010aa','#81493bbb','#84685188','#272a2866','#454c40aa']),x,y,3+r()*14,24);
      }
    }
    faded(g,0,0,W,H,'#08171f8f','#3a697336');
    for(let j=0;j<col;j++) {
      const x=5+j*span;
      const open=(!office && r()<.16);
      if(open) {
        fill(g,pick(r,['#161a1b','#343a38','#0e1012','#1f2625']),x,transom || 4,span,H);
        fill(m,'#00bc00',x,transom || 4,span,H);
        fill(g,'#a6b6ac',x+span*.82,transom || 4,2,H);
      }else{
        fill(g,gray(r()>.5?239:26,r()*(office?.1:.14)),x,4,span,H-8);
        if(r()<.32) fill(g,'#9cd1d623',x,0,span,H);
      }
      if(r()<.4) {
        // Secondary sliding/swing sash.
        g.lineWidth=2.25; g.strokeStyle=trim;
        g.strokeRect(x+4,(transom || 4)+4,span-8,H-(transom || 4)-12);
        fill(g,'#131210',x+6,104,2,9);
      }
    }
    // Large low contrast reflections. The PMREM supplies the moving highlights.
    for (let i=0;i<5;i++){
      const start=r()*W, h=r()*135;
      fill(g,'#a1cbce0d',start,0,r()*130,h);
      for(let k=0;k<h;k+=16) fill(g,'#d8f0ee09',start,k,46,6);
    }
    const bar=(x,y,w,h)=>{
      fill(g,'#080b0c98',x+1,y+2,w+1,h+1);
      fill(g,trim,x,y,w,h);
      fill(g,pale?'#f0e9df8a':'#d6dcd84d',x,y,w>h?w:1.1,w>h?1.1:h);
      fill(g,'#12191a95',w>h?x:x+w-1,w>h?y+h-1:y,w>h?w:1,w>h?1:h);
      fill(m,'#007d30',x,y,w,h);
    };
    for(let j=0;j<=col;j++) bar(5+j*span-size/2,1,size,H-2);
    if(transom) bar(3,transom,W-6,size);
    bar(2,3,W-4,size); bar(2,H-5-size,W-4,size+2);
    faded(g,0,0,W,17,'#0507079c','#060b0b00');
    faded(g,0,H-10,W,10,'#161a1900','#1518198d');
    for(const c of [g,m]) c.restore();
  }
  return [g,m];
}

function equipment(){
  const g=canvas(1024,1024), r=randomStream(3294);
  const n=256;
  for(let id=0;id<16;id++){
    g.save();g.translate((id%4)*n,(id>>2)*n);
    g.beginPath();g.rect(0,0,n,n);g.clip();
    fill(g,'#756e60',0,0,n,n);fill(g,'#f7f5e8',2,2,252,252);
    const fanType=id<4, coil=id>=4 && id<12;
    if(fanType){
      const x = id%2?154:102;
      const y = 129;
      const rect=x<128?208:8;
      fill(g,'#998e83',rect+(rect<50?39:0),4,1.5,247);
      fill(g,pick(r,['#283a76','#387692','#287853','#90362c']),rect,25,38,12);
      fill(g,'#d9e2dc',rect+3,29,26,2);
      fill(g,'#b2b8ad',rect+1,74,30,29);
      for(let j=0;j<7;j++) fill(g,'#757b75',rect+3,78+3*j,r()*16+9,1);
      g.save(); g.translate(x,y);g.scale(.93,1.19);
      const circle=(rad,color,line=0)=>{
        g.beginPath(); g.arc(0,0,rad,0,Math.PI*2);
        if(line){g.lineWidth=line; g.strokeStyle=color; g.stroke();}
        else{ g.fillStyle=color; g.fill(); }
      };
      circle(96,'#cdc8bc'); circle(93,'#282c2d');
      for(let j=0;j<5;j++){
        g.rotate(Math.PI*2/5);
        g.beginPath(); g.moveTo(3,0);g.quadraticCurveTo(44,-42,81,-15);
        g.quadraticCurveTo(96,5,71,40);g.quadraticCurveTo(50,46,3,0);
        g.fillStyle='#555552'; g.fill();
      }
      circle(15,'#151816');
      for(let j=16;j<96;j+=5) circle(j,'#a9aaa183',1.5);
      for(let j=0;j<8;j++) {
        g.rotate(Math.PI/4); fill(g,'#b8b8a7ca',0,0,93,2);
      }
      circle(12,'#979480');circle(9,'#504e44');g.restore();
    } else if(coil) {
      const off=id%4===0?22:11;
      fill(g,pick(r,['#364349','#343632','#2b4146','#515551','#244058']),off,15,n-2*off,n-31);
      for(let i=off+1;i<n-off;i+=5) fill(g,'#949e9a85',i,16,1.4,n-34);
      for(let i=16;i<n-16;i+=4) fill(g,'#1e282eab',off,i,n-2*off,1.4);
      for(let i=off+15;i<n-off;i+=38) fill(g,'#9fa496a0',i,16,2,n-34);
      for(let i=35;i<n-16;i+=41) fill(g,'#d8d4c498',off,i,n-2*off,1.5);
      if(id===9||id===6) fill(g,'#b9baac',off,14,n-2*off,21);
    }else{
      fill(g,'#202427',3,6,250,244);
      for(let y=9;y<250;y+=8) {
        fill(g,'#7a807d',4,y,248,4);
        fill(g,'#bcc6c5',4,y,248,1);
      }
      for(let i=0;i<4;i++) fill(g,'#999e99',3+i*82,8,4,240);
    }
    for(const x of [6,249]) for (const y of [9,247]) {
      fill(g,'#5e5243',x-2,y-2,4,4);
      if(r()>.3) faded(g,x-1,y+1,4,47,'#723617ab','#49241d00');
    }
    for(let i=0;i<23;i++){
      const x=r()*n, y=r()*n;
      faded(g,x,y,2+r()*8,r()*77,'#6e3e2421','#63382300');
    }
    faded(g,0,0,n,n,'#605b520e','#43372538');
    g.restore();
  }
  return tex(g);
}

// Rear elevations are a continuous skin. Match the visual frequency of the
// foreground at a fraction of its triangle count.
function towerSheet(kind,windows,kit) {
  const g=canvas(1024,1024), r=randomStream(747+kind);
  const business=kind===2, rows=8, columns=business?4:5;
  const w=1024/columns,h=1024/rows;
  fill(g,business?'#6b8390':'#e5e1d8',0,0,1024,1024);
  for(let i=0;i<rows;i++) for(let j=0;j<columns;j++){
    const x=w*j, y=h*i;
    const id=Math.floor(r()*16)+(business?48:kind===0?0:32);
    const u=(id%8)*320,v=(id>>3)*160;
    if(business){
      g.drawImage(windows.canvas,u,v,320,160,x,y,w,h*.82);
      fill(g,'#202629',x,y+h*.82,w,3);
      fill(g,'#c9dcdd77',x,y,3,h);
    }else{
      const span=kind===0?.91:.66;
      const s=(1-span)*w*.5;
      fill(g,gray(50,r()*.15),x,y,w,h);
      for(let k=0;k<11;k++) faded(g,x+r()*w,y+h*.71,3+r()*6,r()*h*.33,'#28181526','#301d1800');
      g.drawImage(windows.canvas,u,v,320,160,x+s,y+h*.14,w*span,h*.55);
      fill(g,'#928974',x+s-3,y+h*.69,w*span+6,3);
      faded(g,x+s-3,y+h*.69+3,w*span+6,11,'#1315118a','#10141100');
      if(r()<.73){
        const ax=x+(r()<.6?w-39:12), ay=y+(r()<.5?h*.12:h*.66);
        fill(g,'#413b36ab',ax+3,ay+6,29,22);
        g.drawImage(kit.image,(r()*4|0)*256,r()>.5?0:256,256,256,ax,ay,29,21);
      }
      fill(g,'#726d62',x+3,y,3,h);fill(g,'#fff5dd',x+1,y,3,h);
      faded(g,x,y,w,14,'#1b120e5d','#28191700');
    }
  }
  const map=tex(g,true,2);
  return new THREE.MeshStandardMaterial({
    map,roughness:business?.36:.79,metalness:business?.39:.05,vertexColors:true
  });
}


// One shared cutout sheet for hanging clothes, rolled bamboo shades and
// the small potted shrubs that fit between the window guards and the pane.
function balconies(){
  const node=document.createElement('canvas');node.width=node.height=768;
  const g=node.getContext('2d'),r=randomStream(93588),size=192;
  function oval(x,y,w,h,a,c) {
    g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fillStyle=c;g.fill();
  }
  function shape(points){
    g.beginPath();g.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)g.lineTo(...points[i]);
    g.closePath();g.clip();
  }
  for(let j=0;j<16;j++){
    g.save();g.translate(j%4*size,Math.floor(j/4)*size);
    g.beginPath();g.rect(1,1,size-2,size-2);g.clip();
    if(j<8){
      const type=j%4;
      if(type===0)shape([[19,8],[175,8],[168,183],[139,186],[63,182],[24,186]]);
      else if(type===1)shape([[38,8],[156,6],[166,184],[117,184],[95,72],[83,185],[32,186]]);
      else shape([[8,41],[65,16],[71,23],[90,33],[110,30],[126,16],[181,43],
        [171,88],[141,76],[149,184],[98,186],[45,181],[51,76],[19,88]]);
      faded(g,0,0,size,size,'#b1b2b4','#f1f3f5');
      for(let x=0;x<191;){
        const width=r()*19+7,shade=.072+r()*.28;
        faded(g,x,0,width,192,gray(31,shade),gray(245,shade),true);
        x+=width;
      }
      if(j===0||j===6){
        for(let y=18;y<189;y+=16)fill(g,'#293c5a90',0,y,192,4);
      }
      if(type>=2){
        fill(g,'#282e3e59',111,67,24,24);
        fill(g,'#f1ecea66',113,69,19,3);
      }
      fill(g,'#1c1f2c27',0,175,192,3);
      fill(g,'#23252731',0,16,192,3);
    }else if(j<13) {
      for(let i=0;i<13;i++){
        const x=34+r()*125,y=35+r()*83;
        g.lineWidth=2;g.strokeStyle='#503f2c';
        g.beginPath();g.moveTo(95,143);g.quadraticCurveTo(76+r()*36,104,x,y);g.stroke();
        for(let k=0;k<9;k++){
          const a=r()*Math.PI*2;
          const hue=76+r()*53,v=16+r()*35;
          oval(x+17*Math.sin(a),y+17*Math.cos(a),8,15,a,'hsl('+hue+',49%,'+v+'%)');
        }
        if(i%3===0 && j===8)oval(x,y-7,7,7,0,'#cc5d4f');
      }
      shape([[54,135],[141,135],[132,188],[65,188]]);
      faded(g,55,135,80,51,j%2?'#b56d51':'#f5ebd6','#513b26',true);
      fill(g,'#49362687',53,142,89,3);
    }else{
      fill(g,'#e8d5aa',4,4,184,184);
      for(let y=5;y<188;y+=5)fill(g,'#563f278f',4,y,184,1.6);
      for(const x of [28,95,164])fill(g,'#624a3882',x,5,1.3,183);
      fill(g,'#473921',5,181,182,6);
    }
    g.restore();
  }
  return new THREE.MeshStandardMaterial({map:tex(g),vertexColors:true,roughness:.92,
    side:THREE.DoubleSide,alphaTest:.46});
}

function protectiveNet(){
  const g=canvas(384,384), r=randomStream(4507);
  fill(g,'#b9c5c2',0,0,384,384);
  for(let i=0;i<384;i+=4){
    fill(g,'#333d3138',0,i,384,1.1);
    fill(g,'#36484644',i,0,1.1,384);
  }
  for(let i=0;i<94;i++){
    const x=r()*384;
    faded(g,x,0,2+13*r(),384,'#ffffff31','#155c481d',true);
  }
  fill(g,'#e6efe582',0,0,384,6);
  fill(g,'#e2eae77a',0,0,6,384);
  fill(g,'#fffddc7b',379,0,2,384);
  for(let i=0;i<384;i+=19)fill(g,'#1528249b',1,i+4,3,5);
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,map:tex(g),side:THREE.DoubleSide,
    roughness:.91,transparent:true,depthWrite:false,opacity:.61});
  mat.forceSinglePass=true;
  return mat;
}

let cached;
export function archMaterials(){
  if(cached) return cached;
  const [windows,rm]=windowSheet();
  const optics=tex(rm,false), kit=equipment();
  const standard=options=>new THREE.MeshStandardMaterial({ vertexColors:true,...options });
  cached = {
    plaster:facadeSurface(false),
    tile:facadeSurface(true),
    frame:standard({roughness:.58,metalness:.22}),
    glass:standard({
      map:tex(windows),roughnessMap:optics,metalnessMap:optics,
      roughness:1,metalness:.42
    }),
    kit:standard({map:kit,roughness:.71,metalness:.19}),
    net:protectiveNet(),
    domestic:balconies(),
    old:towerSheet(0,windows,kit),
    home:towerSheet(1,windows,kit),
    office:towerSheet(2,windows,kit)
  };
  cityReflection(cached.glass,1.14,25.5);
  cityReflection(cached.office,1.32,33.5);
  for(const [key,m] of Object.entries(cached)) m.name='Island / '+key;
  return cached;
}
