// Rebuild the original material maps and bilingual civic lettering in Chrome.
// The bundled rasterized labels preserve the Traditional Chinese typography
// even when the browser running the tour has no local Chinese typefaces.
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

await mkdir('public/arch', {recursive:true});
const browser=await chromium.launch(existsSync(chromium.executablePath()) ? {} : {channel:'chrome'});
try {
  const page=await browser.newPage();
  const images=await page.evaluate(()=>{
    let seed=3517453;
    const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const canvas=(w,h=w)=>{
      const node=document.createElement('canvas');
      node.width=w;node.height=h;
      return node.getContext('2d',{willReadFrequently:true});
    };
    const results={};
    const save=(g,name,quality=.93)=>{results[name]=g.canvas.toDataURL('image/webp',quality).split(',')[1]};
    const fill=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
    const gray=(v,a=1)=>'rgba('+v+','+v+','+v+','+a+')';
    const grad=(g,x,y,w,h,c1,c2,hor=false)=>{
      const v=g.createLinearGradient(x,y,hor?x+w:x,hor?y:y+h);
      v.addColorStop(0,c1);v.addColorStop(1,c2);fill(g,v,x,y,w,h);
    };
    function path(g,c,...p){
      g.beginPath();g.moveTo(p[0],p[1]);for(let j=2;j<p.length;j+=2)g.lineTo(p[j],p[j+1]);
      g.closePath();g.fillStyle=c;g.fill();
    }
    // Dense mixed foliage. Two cutouts let the flower beds be filled
    // with dozens of small flowering or green branches per square metre.
    {
      const g=canvas(512,256),start=seed;
      const oval=(x,y,w,h,az,color)=>{
        g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,az,0,2*Math.PI);g.fill();
      };
      for(let j=0;j<=1;j++){
        const sprouts=[];
        for(let k=0;k<15;k++){
          const x=j*256+128+(rng()-.5)*182,y=31+rng()*95;
          const dx=j*256+128+(rng()-.5)*162;
          path(g,'#875c2b',dx-2,256,dx+3,256,x,y);
          for(let i=0;i<12;i++) {
            const t=i/11,a=(.3+rng()*.97)*(i%2?1:-1);
            const px=x*t+dx*(1-t)+Math.cos(a)*14*Math.sign(a),py=239*(1-t)+y*t;
            const hue=72+Math.floor(rng()*51),val=15+Math.floor(t*15+rng()*15);
            oval(px,py,17+rng()*9,5+rng()*4,-a,'hsl('+hue+',55%,'+val+'%)');
            oval(px,py,16,.6,-a,'#fff7c544');
          }
          if(j===1 && k%2)sprouts.push([x,y-7]);
        }
        for(const [x,y] of sprouts) {
          for(let i=0;i<6;i++) {
            const a=i*Math.PI/3;
            oval(x+Math.cos(a)*9,y+Math.sin(a)*9,10,7,a,i%2?'#ec4936':'#f56040');
          }
          oval(x,y,4,5,0,'#ffca5a');
        }
      }
      save(g,'hedge');seed=start;
    }
    // Pitched ashlar with granular variation and worn mortar joints.
    for(const [name,cols,rows,size] of [['ashlar',4,8,1024],['pavement',8,8,1024]]){
      const g=canvas(size), p=g.createImageData(size,size);
      const w=size/cols,h=size/rows;
      const a=Array.from({length:cols*rows},()=>rng()*20-10);
      for(let x=0;x<size;x++)for(let y=0;y<size;y++){
        const i=4*(x+y*size);
        const odd=(y/h|0)%2;
        const px=x+(name==='ashlar' && odd?w/2:0);
        const tx=px%w,ty=y%h;
        const stone=a[(Math.floor(px/w)%cols)+Math.floor(y/h)*cols];
        const noise=(rng()-.48)*42;
        const veins=(Math.sin(tx*.066+Math.sin(ty*.1)*2)+Math.sin(ty*.18-tx*.03)*.5)*2.8;
        const pit=rng()<.023?46+rng()*46:0;
        const mortar=(tx<1.75 || ty<1.75)?78:(tx<3.5||ty<3.5)?-12:0;
        const edge=(tx>w-1.9||ty>h-1.9)?13:0;
        const v=233+stone+noise+veins-pit-mortar-edge;
        p.data[i]=v; p.data[i+1]=v-1; p.data[i+2]=v-2; p.data[i+3]=255;
      }
      g.putImageData(p,0,0);
      save(g,name,.91);
    }
    {
      const g=canvas(512),start=seed;
      for(let j=0;j<12;j++)for(let k=0;k<16;k++) {
        const x=k*32,y=j*512/12;
        grad(g,x,y,32,512/12+1,'#4c4140','#756768');
        fill(g,gray(47,rng()*.28),x,y,32,42.7);
        grad(g,x,y,9,43,'#3d3434','#988786',true);
        grad(g,x+9,y,4,43,'#887572','#4a3d3b',true);
        fill(g,'#241e1b',x,y,32,1.5);
        fill(g,'#d8bdb35e',x,y+38,32,2);
      }
      save(g,'roof');seed=start;
    }
    // A 24 m modular curtain wall. Thin gaskets, cloudy double-glazing,
    // fluorescent reflections and luminance variations from one office to the next.
    {
      const g=canvas(1536);
      for(let y=0;y<1536;y+=256){
        const floor=rng();
        for(let x=0;x<1536;x+=96){
          const light=floor*.11+rng()*.1;
          grad(g,x,y,96,256,'#83a6b7','#567888');
          fill(g,gray(17,light),x,y,96,256);
          fill(g,'#13344631',x,y,96,42);
          if(rng()<.42){
            const h=24+rng()*129;
            fill(g,'#ddddd22c',x+4,y+43,88,h);
            for(let k=0;k<h;k+=3)fill(g,'#364c631b',x+4,y+k+43,88,1);
          }
          if(rng()<.31) {
            fill(g,'#f3f2ca98',x+19,y+57,38,3);
            fill(g,'#faf9e552',x+23,y+48,31,2);
          }
          fill(g,'#13212a',x,y,3,256);fill(g,'#e0eaec',x+3,y,1.8,256);
          fill(g,'#243944',x,y,96,5);fill(g,'#afbdc4',x,y+5,96,2);
          fill(g,'#1c3039',x,y+42,96,2);fill(g,'#c3d4db',x,y+44,96,1);
        }
      }
      save(g,'curtain');
    }
    {
      const g=canvas(1536),w=64;
      for(let x=0;x<1536;x+=w)for(let y=0;y<1536;y+=w){
        fill(g,'#4b6e8e',x,y,w,w);
        fill(g,gray(20,rng()*.1),x,y,w,w);
        fill(g,'#c4d1e2',x,y,w,2.2);fill(g,'#c4d1e2',x,y,2.2,w);
        fill(g,'#0b2a47',x+2.2,y+2.2,1,w);
        fill(g,'#0b2a47',x+2.2,y+2.2,w,1);
      }
      save(g,'grid');
    }
    {

      const g=canvas(4096,1024);
      // Dark reception halls, brass columns, bookcases, plinths, recessed
      // spot lighting and reflections on the polished lobby floors.
      const light=(x,y,size)=>{
        const gl=g.createRadialGradient(x,y,.3,x,y,size);
        gl.addColorStop(0,'#fff4bada');gl.addColorStop(.16,'#ffab5055');
        gl.addColorStop(1,'#ffbd8800');
        fill(g,gl,x-size,y-size,size*2,size*2);
        fill(g,'#ffffd5',x-size*.19,y-2,size*.38,4);
      };
      grad(g,0,0,4096,1024,'#181c1e','#261e17');
      grad(g,0,262,4096,476,'#584b3a','#191819');
      grad(g,0,738,4096,286,'#50463d','#302b23');
      for(let x=0;x<4096;x+=128){
        const shade=rng();
        fill(g,'#1c1815',x+1,281,122,419);
        if(shade<.52){
          for(let k=0;k<8;k++){
            fill(g,'#504539',x,326+k*44,120,4);
            for(let l=0;l<16;l++){
              if(rng()<.15)continue;
              const h=10+rng()*24;
              fill(g,'hsl('+(rng()*240)+',18%,'+(9+rng()*33)+'%)',x+7+l*6.8,325+k*44-h,6,h);
            }
          }
          fill(g,'#e5b779',x+4,282,107,3);
        }else{
          grad(g,x+3,283,114,371,'#836d4d','#2f261e');
          fill(g,'#211d18',x+16,332,91,148);
          fill(g,'#987f5a',x+21,337,81,138);
          fill(g,'#574839',x+23,339,77,134);
          grad(g,x+26,342,71,127,'#987f5a','#392d21');
        }
        if(rng()<.74)grad(g,x+8,741,93,131+rng()*136,'#e8ba7b35','#d3b68400');
      }
      for(let k=0;k<4;k++){
        const y=[46,148,218,256][k],step=[300,241,165,114][k];
        fill(g,'#413930',0,y+8,4096,2);
        for(let x=step*.5;x<4096;x+=step)light(x,y,36-6*k);
      }
      for(let j=0;j<10;j++){
        const x=j*410+38;
        if(j%3===1){
          fill(g,'#211e1e',x-71,529,421,216);fill(g,'#dbc8ac',x-76,532,431,5);
          grad(g,x-64,541,407,199,'#5d4735','#2c2621');
          for(let q=0;q<407;q+=27)fill(g,'#241c17',x-64+q,540,2,200);
          fill(g,'#cca379',x-67,732,419,3);
          fill(g,'#151315',x+42,483,81,47);fill(g,'#232629',x+124,452,17,78);
          light(x+121,453,39);
        }else{
          grad(g,x-22,161,72,634,'#94856e','#28231f',true);
          fill(g,'#403b35',x+50,161,68,634);
          fill(g,'#211f1c',x+117,161,4,634);
          fill(g,'#c8b296',x-11,161,1,634);
          grad(g,x-23,795,143,174,'#211c18a9','#211c1800');
        }
      }
      for(let i=0;i<16;i++){
        const x=i*256;
        grad(g,x,0,256,1024,'#1d3b5d44','#344b5a58');
        fill(g,gray(133,rng()*.052),x,0,256,1024);
        fill(g,'#131c20',x,0,6,1024);fill(g,'#a3a89f',x+6,0,2,1024);
        fill(g,'#242622',x,237,256,9);fill(g,'#b1b5af',x,246,256,2);
      }
      fill(g,'#20292c',0,1001,4096,23);
      save(g,'lobby');
    }
    {
      const g=canvas(2048,2048);
      function lines(i,fn){
        g.save();g.translate((i%2)*1024,(i>>1)*256);
        g.beginPath();g.rect(0,0,1024,256);g.clip();
        fn(); g.restore();
      }
      function text(str,x,y,w,h,color,font='Arial',weight=600){
        g.save();g.translate(x,y);
        g.font=weight+' 100px '+font+', "Microsoft JhengHei", sans-serif';
        g.textBaseline='middle';g.textAlign='center';
        g.scale(w/Math.max(1,g.measureText(str).width),h/90);
        g.fillStyle=color;g.fillText(str,0,0);g.restore();
      }
      function diamond(x,y,w,h,col1,col2){
        const a=w/4,b=h*.5;
        fill(g,col2,x-a,y-b,2*a,h);
        for(const s of [-1,1]){
          path(g,col1,x+s*a,y-b,x+2*s*a,y,x+s*a,y+b);
          path(g,col1,x-a,y+b*s,x+a,y+b*s,x,y);
        }
      }
      lines(0,()=>{
        for(const [col,x,y] of [['#47393094',7,6],['#18223d',0,0]]){
          text('香 港 中 央 圖 書 館',512+x,82+y,946,119,col,'PMingLiU');
          text('H O N G   K O N G   C E N T R A L   L I B R A R Y',512+x,208+y,808,42,col,'Georgia',700);
        }
      });
      lines(1,()=>{
        const gold='#e7c376';
        text('HSBC',202,135,382,139,gold,'Georgia');
        diamond(534,129,224,165,gold,'#483c34');
        text('滙豐',827,126,302,143,gold,'PMingLiU');
      });
      lines(2,()=>diamond(512,128,411,239,'#cf1429','#f8f6ee'));
      lines(3,()=>{
        text('中 銀 大 廈',512,70,673,94,'#e8bf7c','PMingLiU');
        text('Bank of China Tower',512,198,898,82,'#f6d99c','Georgia');
      });
      lines(4,()=>{
        g.strokeStyle='#c5122b';g.lineWidth=23;
        g.beginPath();g.arc(512,128,110,0,Math.PI*2);g.stroke();
        g.strokeRect(472,88,80,80);fill(g,'#c5122b',501,20,22,68);fill(g,'#c5122b',501,168,22,68);
      });
      lines(5,()=>{
        text('太 古 廣 場',512,69,510,89,'#faf3d5','PMingLiU');
        text('P A C I F I C   P L A C E',512,195,951,77,'#fffde8','Georgia',400);
      });
      lines(6,()=>{
        g.strokeStyle='#d1b68d';g.lineWidth=15;g.lineJoin='round';g.lineCap='round';
        g.beginPath();g.roundRect(402,18,220,220,69);g.stroke();
        for(const off of [0,56]){
          g.beginPath();g.moveTo(461+off,202);g.lineTo(461+off,94);g.bezierCurveTo(461+off,40,523+off,40,523+off,88);
          g.bezierCurveTo(523+off,125,493+off,127,435+off,127);g.stroke();
        }
      });
      lines(7,()=>{
        text('香港終審法院',512,68,754,95,'#e7c999','PMingLiU');
        text('COURT OF FINAL APPEAL',512,190,925,71,'#efd8ac','Georgia');
      });
      lines(8,()=>{
        text('香港公共圖書館',512,76,678,86,'#eccb7f');
        text('HONG KONG PUBLIC LIBRARIES',512,192,907,68,'#ffe5b0');
      });
      lines(9,()=>{
        text('太 平 洋 商 廈',512,73,818,91,'#f7dfbf','PMingLiU');
        text('PACIFIC OFFICES',512,196,790,72,'#dfc298','Georgia');
      });
      lines(10,()=>text('W I S D O M   ・   K N O W L E D G E',512,128,976,122,'#b4a38c','Georgia',500));
      lines(11,()=>{
        text('銀 行 服 務',512,70,683,90,'#f0e7ce');
        text('B A N K I N G    H A L L',512,185,900,66,'#f6f4ed');
      });
      lines(12,()=>{
        text('羅 馬 高 級 鐘 錶',512,78,778,105,'#eedbba','PMingLiU');
        text('R O M A   •   H O R L O G E R I E',512,198,903,51,'#f4dab4','Georgia');
      });
      lines(13,()=>text('M A I S O N    E L L E',512,157,933,109,'#f8f1df','Georgia',500));
      lines(14,()=>text('F I O R E',512,143,796,129,'#f5efd7','Georgia',500));
      lines(15,()=>text('N O R T H    &    C O .',512,152,845,100,'#fbfbfa','Georgia',600));
      save(g,'lettering',.98);
    }
    return results;
  });
  for(const [file,data] of Object.entries(images)){
    const bytes=Buffer.from(data,'base64');
    await writeFile('public/arch/'+file+'.webp',bytes);
    console.log(file,bytes.length);
  }
} finally {await browser.close();}
