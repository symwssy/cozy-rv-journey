import * as T from 'three'

const V=(x,y,z)=>new T.Vector3(x,y,z)
const TAU=Math.PI*2
const turn=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const upright=turn(0,0,0)

// Grown in three dimensions, the creeper follows the timber porch at each end,
// then the individual strands droop under their own weight.
export function cottageDetails({add,branch,bloom,rr,pick,skin,leaves,flower,blade,planter,rock,spray}){
 const leaf=new T.BufferGeometry()
 leaf.setAttribute('position',new T.Float32BufferAttribute([
  0,0,0, -.45,-.18,.033, -.44,-.51,.046, 0,-1,.212,
  .44,-.51,.046, .45,-.18,.033, 0,-.47,.241
 ],3))
 leaf.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6])
 leaf.computeVertexNormals()
 const veinCanvas=document.createElement('canvas');veinCanvas.width=veinCanvas.height=128
 const vein=veinCanvas.getContext('2d')
 const tint=vein.createLinearGradient(0,0,124,92)
 tint.addColorStop(0,'#a1bbb1');tint.addColorStop(.5,'#e8fed7');tint.addColorStop(1,'#b7d49e')
 vein.fillStyle=tint;vein.fillRect(0,0,128,128)
 vein.strokeStyle='#f4ffd5ae';vein.lineWidth=3
 for(let i=0;i<5;i++){
  vein.beginPath();vein.moveTo(19,18+i*19);vein.lineTo(63,36+i*19)
  vein.lineTo(109,18+i*19);vein.stroke()
 }
 vein.fillStyle='#fffac87b';vein.fillRect(61,0,4,128)
 leaf.setAttribute('uv',new T.Float32BufferAttribute([.5,1,0,.82,.02,.49,.5,0,.98,.49,1,.82,.5,.53],2))
 const veinMap=new T.CanvasTexture(veinCanvas);veinMap.colorSpace=T.SRGBColorSpace
 const leafSkin=new T.MeshLambertMaterial({map:veinMap,side:T.DoubleSide})
 const vineColors=[0x528842,0x8aa239,0x94b94c,0x5b932a,0x9ab932]
 function strand(x,y,z,len,side=0){
  const n=Math.ceil(len/(len<.35?.063:.108))
  let previous=V(x,y,z)
  for(let i=1;i<=n;i++){
   const t=i/n
   const k=side*t*.142+Math.sin(t*6.7)*.053
   const loc=V(x+k,y-t*len,z+.06*Math.sin(t*3.8))
   branch(previous,loc,.009,0x598037)
   const s=(1-.3*t)*rr(.126,.211)*(len<.35?.565:1)
   const angle=(i%2?1:-1)*rr(.65,1.02)
   add(leaf,leafSkin,pick(vineColors),...loc.toArray(),s,s*1.32,s,turn(rr(-.38,.14),rr(-.86,.86),angle))
   if(i<5&&i%2===0){
    const d=(len<.35?.079:.134)*rr(.79,1.27)
    add(blade,flower,pick([0xfff8d5,0xff9571,0xffb153]),loc.x-.014,loc.y,loc.z+.061,d,d,1,turn(.23,.15,i))
   }
   previous=loc
  }
 }
 for(const [x,y,z,drop] of [
  [5.46,3.824,2.637,.562],[11.46,3.824,2.637,.581],[13.45,3.67,2.591,.82],
  [3.42,3.75,2.588,1.33],[-13.885,3.441,2.803,.839],
  [4.28,2.81,4.693,.92],[12.74,2.817,4.693,1.05],[-2.99,3.12,14.108,1.41]
 ]){
  for(let i=0;i<5;i++){
   const x0=x+(i-2)*.215
   strand(x0,y,z,drop*rr(.38,1.08),i%2?1:-1)
   spray(V(x0,y+.069,z-.032),.508,0xf4f7c9,2)
  }
 }
 for(let i=0;i<9;i++){
  const x=3.59+rr(-.12,.11),y=.79+i*.491
  spray(V(x,y,2.24),rr(.61,.936),0xd0e49d,2)
 }
 // Flower box soil, seedlings and leaves that bend over the edge of the wood.
 for(let i=0;i<108;i++){
  const x=16+rr(-1.51,1.51),z=-3.8+rr(-.304,.304)
  add(rock,skin,pick([0x60432b,0x7a512e,0x56331e,0x88623d]),x,.774,z,.092,rr(.021,.051),.073)
  add(leaf,leafSkin,pick(vineColors),x,.774,z,.091,rr(.082,.241),.128,turn(-.39,rr(-3,3),rr(2.39,4.21)))
 }
 for(let j=0;j<7;j++){
  const x=14.68+j*.45
  strand(x,.78,-3.337,rr(.15,.324))
 }
 const terracotta=new T.CylinderGeometry(1,.772,1,14)
 function flowerTub(x,z,r,h){
  const pot=terracotta
  add(pot,skin,0xa04e2d,x,h*.496,z,r,h,r,upright)
  add(pot,skin,0xd97e45,x,h*.936,z,r*1.101,h*.162,r*1.101,upright)
  add(pot,skin,0x623722,x,h*1.021,z,r*.921,h*.037,r*.921,upright)
  const colors=[0xffea99,0xfff8e1,0xff9567,0xffcad3]
  for(let i=0;i<20;i++){
   const a=i*2.398
   bloom(x+Math.cos(a)*r*.68,h,z+Math.sin(a)*r*.68,rr(.349,.788),pick(colors))
  }
  for(let i=0;i<12;i++){
   const a=i*TAU/12
   add(leaf,leafSkin,pick(vineColors),x+Math.cos(a)*r*.67,h+.016,z+Math.sin(a)*r*.67,.151,.316,.17,turn(-2.09,Math.PI/2-a,.237))
  }
 }
 flowerTub(3.252,3.286,.384,.441)
 flowerTub(13.624,3.241,.366,.471)
 flowerTub(14.417,-4.67,.352,.515)
 // A small cluster of river grass grows in the gaps at the water's edge.
 for(let i=0;i<49;i++){
  const z=rr(-17,13)
  if(z>-10.16&&z<-5.46)continue
  const x=pick([-6.78,-11.46])+rr(-.309,.298)
  for(let j=0;j<7;j++){
   const h=rr(.452,.939),dx=rr(-.148,.148)
   add(leaf,leafSkin,pick(vineColors),x+dx,-.342,z+rr(-.25,.25),.069,h,.094,turn(-2.761,rr(0,TAU),rr(-.76,.76)))
  }
 }
 // Paving softened by grass at the old tree. The lower stones follow the curve
 // of the crown and remain below foot level rather than creating a new obstacle.
 const rim=[0xac9875,0xbca784,0xba9f76,0xb2a482,0xa79983]
 for(let j=0;j<51;j++){
  const a=j*TAU/51
  if(a>.26&&a<2.94)continue
  const x=-1.13+Math.cos(a)*2.339,z=6.32+Math.sin(a)*1.91
  add(planter,skin,pick(rim),x,.016,z,.221,rr(.083,.135),rr(.194,.269),turn(0,-a,rr(-.129,.104)))
 }
 for(let j=0;j<172;j++){
  const angle=rr(0,TAU),radius=rr(.35,3.7)
  const x=-1.13+Math.cos(angle)*radius,z=6.32+Math.sin(angle)*radius
  add(leaf,leafSkin,pick([0xe3ac4c,0xbc722e,0x9da751]),x,.013,z,.086,.128,.038,turn(-Math.PI*.5,angle,0))
 }
 // Raised lip and internal framing at the west-facing window. Suspended
 // seed packets and little wood drawers sit below the sightline to the stream.
 const board=(color,x,y,z,w,h,d)=>add(planter,skin,color,x,y,z,w,h,d,upright)
 for(const sign of [-1,1]){
  board(0x894c2d,3.82,1.69,-1.5+sign*1.538,.126,1.638,.118)
  board(0x99532e,3.82,1.69+sign*.742,-1.5,.118,.109,3.241)
  board(0x79432b,4.066,.768,-1.5+sign*.863,.69,.116,.14)
 }
 board(0xba7442,4.073,.889,-1.5,.661,.123,3.481)
 for(let i=0;i<6;i++){
  const z=-2.658+i*.192
  board(pick([0x6c8d80,0xe2b666,0x9a3929]),4.04,1.021,z,.303,.161,.168)
  board(0xf1cf99,4.196,1.027,z,.012,.052,.13)
 }
 board(0x456851,4.056,1.081,-.377,.332,.242,.377)
 for(let i=0;i<11;i++)bloom(4.086+rr(-.102,.102),1.19,-.387+rr(-.133,.133),rr(.34,.56),pick([0xffbf47,0xfff2d3]))
 for(let i=0;i<8;i++){
  const x=6.881+i*.566
  board(0x6d9d83,x,.533,-1.31,.531,.338,.057)
  board(0xc7994f,x,.535,-1.262,.136,.043,.063)
 }
 // A parcel of tea tied with a natural cord.
 for(let i=0;i<3;i++){
  const x=10.505+i*.358
  board(0xe8b56a,x,1.051,-1.682,.311,.203,.338)
  board(0x934932,x,1.053,-1.682,.019,.214,.347)
  board(0xfdedc9,x,1.053,-1.682,.319,.022,.347)
 }
 // Enamelled clock mounted flush with the projecting gable.
 const face=document.createElement('canvas')
 face.width=face.height=256
 const g=face.getContext('2d')
 g.translate(128,128)
 for(const [r,color] of [[124,'#513924'],[116,'#d98e47'],[108,'#8e582d'],[101,'#fff5c9']]){
  g.fillStyle=color;g.beginPath();g.arc(0,0,r,0,TAU);g.fill()
 }
 g.fillStyle='#694428';g.lineCap='round'
 for(let i=0;i<60;i++){
  g.rotate(TAU/60);g.fillRect(-2,-92,4,i%5===0?17:6)
 }
 for(const [a,l] of [[TAU*10/12,57],[TAU*2/12,76]]){
  g.save();g.rotate(a);g.fillRect(-4,-l,8,l+15);g.restore()
 }
 g.beginPath();g.arc(0,0,10,0,TAU);g.fill()
 const map=new T.CanvasTexture(face);map.colorSpace=T.SRGBColorSpace
 const plate=new T.MeshLambertMaterial({map,alphaTest:.45})
 add(blade,plate,0xffffff,8.5,3.59,3.767,.816,.816,1,upright)
}
