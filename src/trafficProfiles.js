// Measurements are in metres. Extent excludes the bumper return, and width
// is from the vehicle centreline to the outside of the door skin.
export const profiles={
  hybrid:{
    width:.8475,extent:2.145,radius:.306,axles:[-1.39,1.36],
    nose:-1.201,front:-.578,boot:2.003,back:1.814,height:1.75,
    belt:(z,k=0)=>.993+.018*z-.067*Math.max(0,-z-1.21)-.039*k**3,
    lampX:.662,lampY:.824,lampW:.155,lampH:.141
  },
  mpv:{
    width:.923,extent:2.437,radius:.343,axles:[-1.47,1.53],
    nose:-1.778,front:-.61,boot:2.305,back:2.144,height:1.927,
    belt:(z,k=0)=>1.108+.036*z-.139*Math.max(0,-z-1.64)-.038*k**3,
    lampX:.567,lampY:1.003,lampW:.231,lampH:.066
  },
  saloon:{
    width:.897,extent:2.337,radius:.324,axles:[-1.417,1.401],
    nose:-1.289,front:-.428,boot:1.816,back:1.022,height:1.472,
    belt:(z,k=0)=>.939+.035*z-.086*Math.max(0,-z-1.17)-.038*k**3,
    lampX:.528,lampY:.822,lampW:.258,lampH:.053
  }
}

export function finishColor (kind,variant) {
  if(kind==='hybrid')return 0xbc1721
  return [0x191d23,0xf0efe6,0x828990,0x2c343d,0xc9c9c7,0x394759][variant]
}
