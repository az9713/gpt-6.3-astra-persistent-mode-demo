import * as THREE from 'three'
import { route } from './route.js'

// All static props, including the road itself, are modeled in metres in a
// straight 80m strip. Warp them into a shared Frenet frame and batch by
// material. Split long edges so walls and rails do not cut across bends.
const m4=new THREE.Matrix4(),instance=new THREE.Matrix4(),norm=new THREE.Matrix3(),ic=new THREE.Color()
function warp(g,s){
 const p=g.attributes.position.array,n=g.attributes.normal.array
 for(let j=0;j<p.length;j+=3){
  let t=s-p[j+2],a=route.yaw(t),sn=Math.sin(a),cs=Math.cos(a),x=p[j],nx=n[j],nz=n[j+2]
  p[j]=route.X(t)+x*cs; p[j+2]=route.Z(t)-x*sn
  n[j]=cs*nx+sn*nz; n[j+2]=cs*nz-sn*nx
 }
 return g
}
function split(g,step){
 const attrs=Object.values(g.attributes),pa=attrs[0].array,ind=g.index.array
 let newI=[],extra=attrs.map(()=>[]),count=0,base=pa.length/3
 // Straight stretches can be left completely untouched by this pass.
 function divide(a,b,c,idx){
   const getZ=k=>k<base?pa[k*3+2]:extra[0][(k-base)*3+2]
   let za=getZ(a),zb=getZ(b),zc=getZ(c),min=Math.min(za,zb,zc),max=Math.max(za,zb,zc)
   let z=step*Math.round((min+max)*.5/step)
   if(max-min<=step||z-min<.001||max-z<.001){newI.push(a,b,c);return}
   function edge(u,v,zu,zv){
    if(Math.abs(zu-z)<.001)return u
    if(Math.abs(zv-z)<.001)return v
    const f=(z-zu)/(zv-zu)
    for(let i=0;i<attrs.length;i++){
     const q=attrs[i],ar=q.array,k=q.itemSize,ex=extra[i]
     for(let j=0;j<k;j++){
       let l=u<base?ar[k*u+j]:ex[k*(u-base)+j],r=v<base?ar[k*v+j]:ex[k*(v-base)+j]
       ex.push(l+(r-l)*f)
     }
    }
    return base+count++
   }
   if((zb>=z)!==(zc>=z)){
    if((za>=z)===(zb>=z)){[a,b,c]=[c,a,b];[za,zb,zc]=[zc,za,zb]}
    else{[a,b,c]=[b,c,a];[za,zb,zc]=[zb,zc,za]}
   }
   let u=edge(a,b,za,zb),v=edge(a,c,za,zc)
   if(u!==a&&v!==a)divide(a,u,v)
   if(u!==b)divide(u,b,c)
   if(v!==c&&u!==v)divide(u,c,v)
 }
 let start=0
 for(let i=0;i<ind.length;i+=3){
  let a=ind[i],b=ind[i+1],c=ind[i+2],d=pa[3*a+2],e=pa[3*b+2],f=pa[3*c+2]
  if(Math.max(d,e,f)-Math.min(d,e,f)<=step)continue
  for(let j=start;j<i;j++)newI.push(ind[j])
  divide(a,b,c);start=i+3
 }
 if(!start)return
 for(let j=start;j<ind.length;j++)newI.push(ind[j])
 attrs.forEach((a,i)=>{const ar=new Float32Array(a.array.length+extra[i].length);ar.set(a.array);ar.set(extra[i],a.array.length);a.array=ar;a.count=ar.length/a.itemSize})
 g.setIndex(newI)
}
// A generator lets the streamer yield between materials. Matrices are never
// held across a yield. An immediate path is used at load and for small props.
export function batch(root,ctx){
 let it=batches(root,ctx),r
 do{r=it.next()}while(!r.done)
 return r.value
}
export function* batches(root,ctx){
 const groups=new Map(),out=new THREE.Group()
 root.updateMatrixWorld(true)
 root.traverseVisible(o=>{
   if(!o.isMesh)return
   const geo=o.geometry
   if(!geo.attributes.normal)geo.computeVertexNormals()
   function add(mat,start,length){
    if(!mat?.visible)return
    let b=groups.get(mat)
    if(!b){b={v:0,i:0,items:[]};groups.set(mat,b)}
    const cnt=o.isInstancedMesh?o.count:1
    b.items.push({o,geo,start,length,cnt})
    b.v+=geo.attributes.position.count*cnt;b.i+=length*cnt
   }
   if(Array.isArray(o.material))for(const gr of geo.groups)add(o.material[gr.materialIndex],gr.start,gr.count)
   else add(o.material,0,geo.index?.count??geo.attributes.position.count)
 })
 for(const [mat,b] of groups){
  if(!b.i)continue
  if(b.i>4800)yield
  const p=new Float32Array(b.v*3),n=new Float32Array(b.v*3),uv=new Float32Array(b.v*2),c=mat.vertexColors?new Float32Array(b.v*3):null
  const ids=b.v>=65535?new Uint32Array(b.i):new Uint16Array(b.i)
  let v=0,idx=0
  for(const {o,geo,start,length,cnt} of b.items){
   let {position:P,normal:N,uv:U,color:C}=geo.attributes,ii=geo.index?.array
   for(let k=0;k<cnt;k++){
    m4.copy(o.matrixWorld)
    ic.copy(o.userData.tint||white)
    if(o.isInstancedMesh){o.getMatrixAt(k,instance);m4.multiply(instance);if(o.instanceColor)o.getColorAt(k,ic)}
    const m=m4.elements,d=norm.getNormalMatrix(m4).elements
    for(let i=start;i<start+length;i++)ids[idx++]=v+(ii?ii[i]:i)
    for(let i=0;i<P.count;i++,v++){
     let j=3*v,x=P.getX(i),y=P.getY(i),z=P.getZ(i)
     p[j]=m[0]*x+m[4]*y+m[8]*z+m[12]
     p[j+1]=m[1]*x+m[5]*y+m[9]*z+m[13]
     p[j+2]=m[2]*x+m[6]*y+m[10]*z+m[14]
     x=N.getX(i);y=N.getY(i);z=N.getZ(i)
     let nx=d[0]*x+d[3]*y+d[6]*z,ny=d[1]*x+d[4]*y+d[7]*z,nz=d[2]*x+d[5]*y+d[8]*z
     let l=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1)
     n[j]=nx*l;n[j+1]=ny*l;n[j+2]=nz*l
     if(U){uv[2*v]=U.getX(i);uv[2*v+1]=U.getY(i)}
     if(c){c[j]=ic.r*(C?C.getX(i):1);c[j+1]=ic.g*(C?C.getY(i):1);c[j+2]=ic.b*(C?C.getZ(i):1)}
    }
   }
  }
  let g=new THREE.BufferGeometry()
  for(let [key,array,size] of [['position',p,3],['normal',n,3],['uv',uv,2],['color',c,3]])if(array)g.setAttribute(key,new THREE.BufferAttribute(array,size))
  g.setIndex(new THREE.BufferAttribute(ids,1))
  if(b.v>24000)yield
  if(ctx.lod!==2&&Math.abs(route.yaw(ctx.s+43)-route.yaw(ctx.s-43))>.0005)split(g,ctx.lod===0?3:6)
  // Retain metric lateral coordinates for the paint stencil. Interpolate
  // the track centre on the same grid as the concrete tram bed.
  if(mat.userData.railStencil){
   split(g,1)
   const p=g.attributes.position,rc=new THREE.BufferAttribute(new Float32Array(p.count*2),2)
   for(let n=0;n<p.count;n++)rc.setXY(n,p.getX(n),route.track(ctx.s-p.getZ(n)))
   g.setAttribute('railPosition',rc)
  }
  warp(g,ctx.s)
  let mesh=new THREE.Mesh(g,mat)
  mesh.receiveShadow=true;mesh.castShadow=ctx.lod!==2&&!mat.transparent&&!mat.userData.noShadow
  mesh.frustumCulled=true;g.computeBoundingSphere()
  out.add(mesh)
  if(b.v>24000)yield
 }
 return out
}
export function dispose(root){root.traverse(o=>{if(o.isMesh)o.geometry.dispose()});root.removeFromParent()}

const white=new THREE.Color(),unitBox=new THREE.BoxGeometry(),unitPlane=new THREE.PlaneGeometry()
const cache=new Map()
function shape(key,create){let g=cache.get(key);if(!g){g=create();cache.set(key,g)}return g}
export function material(init={}){return new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78,...init})}
export const paint=material(),steel=material({metalness:.58,roughness:.34}),glaze=material({metalness:.35,roughness:.16})
const up=new THREE.Vector3(0,1,0),vec=new THREE.Vector3()
export class Kit extends THREE.Group{
 addGeo(geo,mat,tint,x,y,z,w=1,h=1,d=1){
  const m=new THREE.Mesh(geo,mat);m.scale.set(w,h,d);m.position.set(x,y,z)
  if(tint!=null)m.userData.tint=new THREE.Color(tint);this.add(m);return m
 }
 box(x,y,z,w,h,d,tint,mat=paint){return this.addGeo(unitBox,mat,tint,x,y,z,w,h,d)}
 plane(x,y,z,w,h,tint,mat=paint,ry=0,rx=0){
  let m=this.addGeo(unitPlane,mat,tint,x,y,z,w,h,1);m.rotation.set(rx,ry,0,'YXZ');return m
 }
 post(x,y,z,r,h,tint,mat=paint,seg=8,ratio=1){
  return this.addGeo(shape('c'+seg+'-'+ratio,()=>new THREE.CylinderGeometry(ratio,1,1,seg)),mat,tint,x,y,z,r,h,r)
 }
 ball(x,y,z,w,h,d,tint,mat=paint,seg=8){
  return this.addGeo(shape('s'+seg,()=>new THREE.SphereGeometry(1,seg,Math.max(4,seg/2))),mat,tint,x,y,z,w,h,d)
 }
 line(x,y,z,X,Y,Z,r,tint,mat=paint,seg=6,ratio=1){
  vec.set(X-x,Y-y,Z-z)
  let m=this.post((x+X)/2,(y+Y)/2,(z+Z)/2,r,vec.length(),tint,mat,seg,ratio)
  m.quaternion.setFromUnitVectors(up,vec.normalize());return m
 }
 beam(x,y,z,X,Y,Z,w,d,tint,mat=paint){
  vec.set(X-x,Y-y,Z-z)
  let m=this.box((x+X)/2,(y+Y)/2,(z+Z)/2,w,vec.length(),d,tint,mat)
  m.quaternion.setFromUnitVectors(up,vec.normalize());return m
 }
}

