// Distance and approximate bearing of westbound stop-to-stop chords,
// derived from Transport Department stops.txt and RSTOP_TRAM, Dec 2026.
// Positive yaw turns a forward-facing -Z vector toward the south (-X).
export const stops=[
 [-300,12,'Shu Kuk Street','書局街'],[0,12,'North Point Road','北角道'],
 [320,28,'Fortress Hill','炮台山'],[635,62,'Jupiter Street','木星街'],
 [873,86,'Lau Li Street','琉璃街'],[1082,74,'Lau Sin Street','留仙街'],
 [1428,40,'Victoria Park','維多利亞公園'],[1620,36,'Shelter Street','信德街'],
 [1776,6,'Pennington Street','邊寧頓街'],[1899,-19,'Paterson Street','百德新街'],
 [2336,8,'Canal Road West','堅拿道西'],[2727,20,'Tonnochy Road','杜老誌道'],
 [2935,29,'Burrows Street','巴路士街'],[3204,17,"O’Brien Road",'柯布連道'],
 [3344,7,'Swatow Street','汕頭街'],[3557,-22,'Gresson Street','機利臣街'],
 [3740,-23,'Arsenal Street','軍器廠街'],[4153,-8,'Admiralty','金鐘'],
 [4355,-31,'Cotton Tree Drive','紅棉道'],[4721,-25,'Bank Street','銀行街'],
 [4936,-36,'Pedder Street','畢打街'],[5176,-53,'Pottinger Street','砵甸乍街'],
 [5432,-49,'Gilman Street','機利文街'],[5667,-30,'Man Wah Lane','文華里']
];
export const visits=[
 [0,'North Point','北角',0],[280,'Fortress Hill','炮台山',330],
 [765,'Tin Hau','天后',856],[1160,'Causeway Bay','銅鑼灣',1360],
 [2480,'Wan Chai','灣仔',3120],[3820,'Admiralty','金鐘',4100],
 [4510,'Central','中環',4660]
];
export const roads=[[0,"King’s Road",'英皇道'],[1110,'Causeway Road','高士威道'],[1640,'Yee Wo Street','怡和街'],
 [1880,'Hennessy Road','軒尼詩道'],[2690,'Johnston Road','莊士敦道'],[3460,'Hennessy Road','軒尼詩道'],
 [3830,'Queensway','金鐘道'],[4520,'Des Voeux Road Central','德輔道中']];
export const bridges=[201,561,1207,1470,2575,3246,3981,4120,4496,4820,5020]
// Distance, English and Cantonese names, lateral position, yaw, elevation
// and a local time in the traffic choreography for the featured view.
export const chapters=[
 [0,'North Point','北角',-10.62,-.382,.153,0],
 [331,'Fortress Hill','炮台山',-10.56,-.502,.194,8.6],
 [872,'Tin Hau','天后',-10.1,-.69,.083,10.3],
 [1358,'Victoria Park','維多利亞公園',-10.53,-.962,.227,3],
 [1423,'Central Library','中央圖書館',10.24,1.11,.415,3.1],
 [1709,'Yee Wo Street','怡和街',10.356,.651,.313,1.394],
 [1862,'Causeway Bay','銅鑼灣',-10.4,-1.116,.285,0],
 [1941,'Hysan Place','希慎廣場',10.71,1.578,.267,1],
 [2258,'Canal Road','堅拿道',-10.22,-.51,.211,4.1],
 [2578,'Hennessy Road','軒尼詩道',10.5,.373,.151,11.6],
 [2994,'Chung Wui Apartments','中匯大樓',10.34,1.015,.505,11.3],
 [3120,'Wan Chai','灣仔',-10.45,-.546,.152,12.1],
 [3422,'Johnston Road','莊士敦道',-10.57,-.33,.225,5.2],
 [4047,'Pacific Place','太古廣場',9.86,.735,.231,9.3],
 [4540,'Bank of China Tower','中銀大廈',-10.30,.87,.183,5.5],
 [4620,'HSBC Main Building','滙豐總行大廈',10.08,.82,.308,7.3],
 [4627,'Court of Final Appeal','終審法院',-10.24,-1.17,.23,5.3],
 [4928,'Central','中環',-10.57,-.44,.177,2.3],
 [5176,'Pottinger Street','砵甸乍街',-10.81,-.41,.168,21.3]
]
export function random(seed){
 let a=seed|0;
 return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
}
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const first=-1200,end=6400;
const X=new Float64Array(end-first+1),Z=X.slice(),A=X.slice(),T=X.slice();
let x=0,z=0;
for(let s=first;s<=end;s++){
 let a=stops[0][1],dist=1e4;
 for(let i=1;i<stops.length;i++){
  a+=(stops[i][1]-stops[i-1][1])*smooth((s-stops[i-1][0]+98)/196);
  dist=Math.min(dist,Math.abs(stops[i][0]-s));
 }
 let i=s-first; A[i]=a*=Math.PI/180;X[i]=x;Z[i]=z;
 T[i]=1.22+.43*smooth((dist-13)/20);
 x-=Math.sin(a);z-=Math.cos(a);
}
function get(array,s){let f=clamp(s-first,0,end-first-1.001),i=Math.floor(f);return array[i]+(array[i+1]-array[i])*(f-i)}
export const route={
 length:5176, track:s=>get(T,s),yaw:s=>get(A,s),
 X:s=>get(X,s),Z:s=>get(Z,s),
 district:s=>(visits.findLast(v=>s>=v[0])||visits[0])[1],
 road:s=>roads.findLast(v=>s>=v[0])||roads[0],
 stop:s=>stops.reduce((a,b)=>Math.abs(s-a[0])<Math.abs(s-b[0])?a:b),
 point(v,s,x,y){let a=get(A,s);return v.set(get(X,s)+x*Math.cos(a),y,get(Z,s)-x*Math.sin(a))},
 place(obj,s,x,y=0){this.point(obj.position,s,x,y);obj.rotation.y=get(A,s);return obj}
};
// Street openings line up across sector boundaries. Some are only service alleys.
export function opening(i,side){
 let s=i*80+40;
 if(i===21)return 14;
 if(i===28)return 11;
 if(i===-1||i===0||i===24||Math.abs(i%3)===1)return 6;
 let r=random(i*7907+side*13453)();
 return r<.35?.12:r<.72?1.75:4.55
}
// The footway and the tree builder share the location of each verge pit.
export function vergeTree(i,side){
 return i===1||i===4||i===12||i===27||i===34||i===45||
   (i>=48&&i!==57&&i!==58&&(i!==51||side>0))
}
export function context(i,lod=0){
 let s=i*80,district=route.district(s),blocks=[],special=[];
 for(let side of [-1,1]){
  let rng=random(i*9001+side*41521+573);
  let feature=side===1&&i>=15&&i<=19?'park':side===-1&&i===18?'library':
   i===58?(side===1?'court':'hsbc'):i===57?(side===1?'square':'boc'):
   i===39&&side===-1?'playground':i===51&&side===-1?'pacific':null;
  if(feature){special.push({side,feature});continue}
  let a=-40+opening(i,side),b=40-opening(i-1,side);
  const west=i>47, retail=(i>=21&&i<=27);
  let count=west?1+(rng()<.64):retail?2+(rng()<.38):3+(rng()<.53);
  let styles=west?['office','office','bank','hotel','mall','landmark']:retail?['mall','residential','mall','tenement','office','hotel']:
    ['tenement','tenement','residential','residential','tenement','office','residential','tenement','hotel','bank'];
  for(let j=0;j<count;j++){
   let width=(b-a)/(count-j)*(j===count-1?1:.84+rng()*.32);
   let style=styles[Math.floor(styles.length*rng())];
   if(i===0)style=(side===-1?['tenement','residential','tenement','bank']:['residential','tenement','tenement','residential'])[j];
   if(i===24&&side===1)style='mall';
   let height=Math.round(({tenement:22,residential:43,office:68,bank:52,mall:26,hotel:48,landmark:98}[style]+rng()*(style==='tenement'?24:style==='mall'?12:west?95:55))/3)*3;
   blocks.push({side,z:a+width*.5,width,style,seed:Math.floor(rng()*2e9),height});a+=width;
  }
 }
 const station=[0,4,13,25,40,52,62].indexOf(i)
 if(station>=0){
   const side=[-1,1,-1,1,1,1,1][station]
   const selected=blocks.filter(b=>b.side===side).sort((a,b)=>Math.abs(a.z+15)-Math.abs(b.z+15))[0]
   if(selected)selected.station=station
 }
 return {i,s,district,blocks,special,lod,rng:random(i*416989+67)}
}
export function junction(i){
 let s=80*i+40, a=opening(i,-1),b=opening(i,1),w=Math.max(a,b)
 let main=(a>=5&&b>=5)||i===28||i===21
 let sign=Math.abs(s-w-3-route.stop(s-w-3)[0])>12?-1:1
 if(i===13) return {s,a,b,w,main,cross:1068.5,sign:-1}
 return {s,a,b,w,main,cross:s+sign*(w+3.5),sign}
}

