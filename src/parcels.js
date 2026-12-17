import * as T from 'three'

// The handle is attached to an animated finger joint sampled from the same
// two adjacent poses as the skinned body. The payload hangs under gravity.
export function parcels(scene){
 const c=document.createElement('canvas');c.width=384;c.height=384
 const g=c.getContext('2d')
 g.fillStyle='#fffbeb';g.fillRect(0,0,384,384)
 g.textAlign='center';g.fillStyle='#352625'
 g.font='bold 57px "Microsoft JhengHei",sans-serif';g.fillText('海港百貨',192,211)
 g.font='bold 22px Arial';g.fillText('H A R B O U R   S T O R E S',192,249)
 g.strokeStyle='#a63221';g.lineWidth=10;g.beginPath();g.arc(192,97,43,0,6.29);g.stroke()
 for(let i=-1;i<=1;i++)g.fillRect(187+18*i,71+10*(i+1),10,51-10*(i+1))
 g.fillStyle='#be522f';g.fillRect(0,353,384,11);g.fillRect(0,340,384,4)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 const body=new T.BoxGeometry(.146,.289,.31),uv=body.attributes.uv
 for(let i=8;i<uv.count;i++)uv.setXY(i,.98,uv.getY(i))
 // Narrow opening, subtle folds in the paper.
 for(let i=0;i<body.attributes.position.count;i++){
   let p=body.attributes.position
   if(p.getY(i)>0)p.setX(i,p.getX(i)*.77)
 }
 body.translate(.023,-.268,0)
 const a=new T.InstancedMesh(body,new T.MeshStandardMaterial({map:tex,roughness:.84}),96)
 const rope=new T.TorusGeometry(.107,.0065,5,11,Math.PI)
 rope.scale(.975,1.34,1);rope.rotateY(Math.PI/2);rope.translate(.012,-.143,0)
 const b=new T.InstancedMesh(rope,new T.MeshStandardMaterial({color:0x9d7e5c}),96)
 for(let m of [a,b]){m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.count=0;scene.add(m)}
 const bag=new T.Object3D(),color=new T.Color()
 const palette=[0xf4e9d4,0xebb873,0xc1c3a2,0x9ea5bf,0xf3c8c8,0xd4b788]
 return {
  clear(){a.count=b.count=0},
  add(model,frame,actor,dummy){
   if(a.count>=96)return
   let n=Math.floor(frame),f=frame-n,h=model.grips[n],k=model.grips[n+1]
   bag.position.set(h[0]+.009+(k[0]-h[0])*f,h[1]+(k[1]-h[1])*f,h[2]+(k[2]-h[2])*f)
   bag.position.applyMatrix4(dummy.matrix)
   bag.rotation.set(frame<32?.18*Math.cos(frame*Math.PI/16-.81):0,dummy.rotation.y,.12,'YXZ')
   bag.scale.setScalar(.84+.32*actor.phase);bag.updateMatrix()
   a.setColorAt(a.count,color.set(palette[Math.floor(6*actor.phase)]))
   a.setMatrixAt(a.count++,bag.matrix);b.setMatrixAt(b.count++,bag.matrix)
  },
  finish(){for(let m of [a,b]){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true}if(a.instanceColor)a.instanceColor.needsUpdate=true}
 }
}

