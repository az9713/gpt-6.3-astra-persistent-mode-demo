// Queensway elevation. The granite-clad podium, retail arcade, planted
// terrace and reflective office tower have independent structural grids.
import { polished, steel, paint, bronze, inside,
  lamp, railing, sides, lights } from './archCivicKit.js';

function department(k,cx,w,id){
  const c=[0x372f2c,0x493e37,0xd9c5a0,0x2a3035][id%4];
  k.entrance(cx,.025,-5.86,w-.169,3.636,6,0x918375);
  k.masonry(cx,4.023,-5.643,w-.061,.997,.73,c,polished);
  k.nameplate(12+id%4,cx,4.038,-5.269,w*.69,.761);
  k.masonry(cx-w*.5,2.265,-5.417,.274,4.521,1.102,0x8e8980,polished);
  if(k.near){
    for(const s of sides){
      const x=cx+s*w*.311;
      k.box(x,.253,-5.456,1.327,.495,.521,0xcab898);
      k.box(x,.53,-5.411,1.361,.064,.61,0xffedba,lamp);
      for(let j=-1;j<=1;j++){
        k.post(x+j*.317,.646,-5.396,.129,.179,0xc3a877,bronze,8);
        k.ball(x+j*.317,.822,-5.401,.078,.099,.078,0xffdfad,lamp,7);
      }
      k.box(x,1.574,-5.22,1.385,2.221,.063,0xb2ceca,railing);
    }
    lights(k,cx,3.293,-5.451,4,w-.422);
  }
}

function glassGallery(k,x,w){
  k.face(x,9.447,-5.583,w,6.435,0x899c9e,inside,w/22.61,1);
  k.face(x,9.447,-3.111,w,6.435,0x94cbca,railing,1,1);
  const n=Math.round(w/1.54);
  for(let j=0;j<=n;j++){
    const u=x+w*(j/n-.5);
    k.box(u,9.371,-3.085,.047,6.553,.125,0x747c77,steel);
    if(!(j%4)){
      k.post(u,9.452,-4.63,.568,6.553,0xe1dec7,paint,12);
      if(k.near){
        k.post(u,6.39,-4.63,.593,.395,0x857c70,steel,12);
        k.post(u,12.518,-4.63,.62,.368,0x96968b,steel,12);
      }
    }
  }
  k.box(x,7.131,-3.038,w,.069,.118,0x818d83,steel);
  k.box(x,11.255,-3.038,w,.043,.118,0x818d83,steel);
  k.box(x,6.211,-4.254,w,.136,2.716,0x68706a,steel);
  lights(k,x,12.429,-4.205,n,w);
}

export function pacific(k,tree) {
  const shades=[0x797975,0x9f9b91,0xabab9e,0x757971,0x8c8982,0xbfbcb3,0x96978a];
  const band=(x,y,z,w,h,i)=>k.masonry(x,y,z,w,h,.548,shades[i%shades.length],polished,6.21);
  k.forecourt(0xafaca5,82);
  k.masonry(0,7.55,-28.357,77.72,15.1,44.121,0x595952);
  k.masonry(0,13.953,-26.919,77.61,2.877,47.576,0xa7a69e,polished);
  k.masonry(0,5.382,-26.422,77.613,1.831,46.563,0xaaa998,polished);
  k.box(0,4.361,-4.389,77.731,.163,3.376,0xd7d5c8,steel);
  k.box(0,4.263,-4.283,77.62,.058,2.907,0x67665d,steel);
  // Narrow horizontal courses of varying greys interrupt the glazing.
  const heights=[.47,.32,.223,.564,.41,.61,.283];
  for(let j=0;j<heights.length;j++){
    const y=heights.slice(0,j).reduce((a,b)=>a+b,0)+heights[j]*.5;
    band(0,12.547+y,-3.002,77.641,heights[j],j);
    if(y<1.69)band(0,4.57+y,-3.014,77.723,heights[j],j+3);
  }
  const center=-20.292;
  k.masonry(center,10.15,-4.165,33.821,11.37,3.92,0x757469,polished);
  for(let j=0;j<26;j++)band(center,4.658+j*.434,-2.049,33.965,.434,j+1);
  const cream=0xeee9db;
  k.box(center,3.384,-2.163,12.68,6.759,.741,0x776347,bronze);
  k.entrance(center,.006,-1.713,11.861,5.125,8,0xb49e77);
  k.box(center,5.796,-1.814,12.655,1.512,.341,0x544636,bronze);
  k.nameplate(5,center,5.775,-1.571,8.071,1.441);
  k.box(center,6.878,-1.061,16.452,.435,2.181,0xe7e0ca,paint);
  k.box(center,7.118,-1.187,16.769,.168,2.601,0x918d86,steel);
  k.box(center,7.234,-1.173,16.443,.097,2.277,cream,paint);
  k.nameplate(6,-7.708,11.27,-1.705,13.346,3.554);
  for(const s of sides){
    k.masonry(center+s*11.698,2.191,-3.146,10.182,4.368,2.363,0xc2bcae,polished);
    for(let j=0;j<3;j++){
      const x=center+s*(8.152+3.276*j);
      k.box(x,2.013,-1.891,2.66,3.758,.186,0x353837,steel);
      k.face(x,2.014,-1.771,2.417,3.51,0xecc594,inside,.161,1);
    }
  }
  // Riveted glass tower on circular columns. The lateral returns step back
  // bay by bay, reproducing the scalloped rhythm at the eastern corner.
  k.glass(10.564,96.057,-31.593,48.297,149.94,44.243,0x94f6f7);
  k.masonry(10.564,20.553,-31.625,49.102,2.662,44.921,cream,polished,8);
  k.glass(-24.784,73.087,-42.722,24.331,108.35,32.611,0x8ba8c4);
  k.glass(-12.019,70.511,-61.394,43.924,111.763,24.35,0xb2c9d9);
  k.masonry(11.329,171.913,-29.614,36.549,2.165,33.823,cream);
  k.box(11.329,173.735,-30.721,23.32,2.316,26.266,0x9a998e,steel);
  k.glass(9.728,17.436,-35.296,49.39,4.19,32.512,0x8eabba);
  for(let j=0;j<7;j++){
    k.post(-11.431+j*7.42,17.436,-11.17,.968,4.219,0xc7c6bc,steel,14);
  }
  for(let j=0;j<4;j++){
    const x=-14.868-j*2.885;
    k.glass(x,81.945,-23.184-j*2.344,3.026,121.15,20.174,0x83d5db);
    k.masonry(x,20.587,-23.1-j*2.344,3.078,2.735,20.417,cream);
    k.post(x,17.436,-14.211-j*2.344,.643,4.211,0xb8bcb5,steel,12);
  }
  if(!k.medium)return;
  for(let j=0;j<38;j++){
    const y=22.13+j*3.893;
    k.box(10.559,y,-9.428,48.45,.107,.141,0x92a6a8,steel);
    if(j<27)k.box(-24.861,y,-26.364,24.491,.584,.429,cream,paint);
  }
  for(let j=0;j<6;j++) department(k,.14+j*7.034,7.035,j);
  glassGallery(k,17.749,42.121);
  lights(k,center,6.642,-.733,11,14.997);
  for(let j=0;j<4;j++){
    const x=2.342+j*10.443;
    k.planter(x,0,-1.27,6.11,1.681,0x778070,true);
    if(tree)tree(k,x,-1.32,5.56+(j%2)*.43,11142+j,k.lod,.49);
    k.planter(x,15.467,-6.228,6.384,2.635,0x919688);
    if(tree)tree(k,x,-6.117,4.947,5151+j,1,15.926);
  }
  for(const s of sides) {
    k.bollards(center+s*1.846,center+s*6.148,-.726,1.344,.62);
  }
}
