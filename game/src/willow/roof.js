import * as T from 'three'
import {group,block,PI,seeded,paint,mesh,patch,sheet,bronze,batch} from '../studio'

// The original barrel ceiling and bead strips are independent meshes. Swap
// them for curved, shorter planks around the opening between the two ribs.
export function skylight(rv){
 const ceiling=[]
 rv.traverse(o=>{
  if(!o.isMesh||!o.name.startsWith('interior_'))return
  const name=o.material.name
  if(name==='Dune'||name==='Maple'&&o.geometry.boundingBox?.min.y>2)ceiling.push(o)
 })
 const frame=group(rv),lid=x=>2.57-.42*Math.pow(Math.abs(x)/1.56,3)
 const bore=.451,start=2.72,end=3.802
 const wood=ceiling.find(o=>o.material.name==='Dune').material.clone()
 const bead=ceiling.find(o=>o.material.name==='Maple').material
 wood.side=T.DoubleSide
 function plank(x1,x2,z1,z2){
  const p=patch(frame,wood,28,1,(u,v)=>{
   const x=x1+u*(x2-x1)
   return [x,lid(x),z1+v*(z2-z1)]
  })
  const uv=p.geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,(x1+uv.getX(i)*(x2-x1))*1.23,(z1+uv.getY(i)*(z2-z1))*.71)
 }
 plank(-1.54,1.54,-4.485,start);plank(-1.54,1.54,end,4.485)
 for(const side of [-1,1]){
  plank(side*bore,side*1.54,start,end)
  block(frame,'#844428',side*(bore+.017),2.545,3.261,.067,.171,1.208,.018)
  block(frame,'#844428',0,2.545,3.261+side*.557,.947,.171,.067,.018)
  block(frame,bronze,side*(bore-.017),2.527,3.261,.016,.023,1.086,.006)
  block(frame,bronze,0,2.527,3.261+side*.525,.878,.023,.016,.006)
  for(const x of [-.32,.32])block(frame,bronze,x,2.454,3.261+side*.554,.113,.023,.037,.008)
 }
 for(let i=-7;i<=7;i++){
  const x=i*.191
  const ranges=Math.abs(x)<bore?[[-4.455,start],[end,4.455]]:[[-4.455,4.455]]
  for(const [a,b] of ranges)block(frame,bead,x,lid(x)-.001,(a+b)*.5,.015,.025,b-a,.006)
 }
 batch(frame)
 // The same animated rain shader used on the large service window.
 const pane=sheet(frame,rv.getObjectByName('panorama-glass').material,0,2.531,3.261,.89,1.069)
 pane.rotation.x=PI/2;pane.userData.action='window'
 pane.castShadow=false
 let sky
 return {
  set(open){
   frame.visible=open
   ceiling.forEach(o=>o.visible=!open)
   if(open)sky??=zenith(rv)
   if(sky)sky.world.visible=open
  },
  animate(t,period,weather){if(frame.visible)sky?.update(t,period,weather)}
 }
}

// A separate distant layer in world space so parallax and perspective follow
// the player through the roof opening. The sky behind it is still daylight().
function zenith(rv){
 const world=group(rv),night=group(world),random=seeded(5412)
 const texture=paint(128,128,(g,w,h)=>{
  const glow=g.createRadialGradient(64,64,0,64,64,64)
  glow.addColorStop(0,'#fff');glow.addColorStop(.11,'#fff');glow.addColorStop(.21,'#fff9d9a0')
  glow.addColorStop(.51,'#fff9d952');glow.addColorStop(1,'#ffffff00')
  g.fillStyle=glow;g.fillRect(0,0,w,h)
 })
 const specks=[]
 for(let j=0;j<3;j++){
  const coords=[]
  for(let i=0;i<950-220*j;i++){
   const x=random()*106-53,z=random()*106-53
   if(Math.hypot(x+7,z+12)>3.1)coords.push(x,56,z)
  }
  const stars=new T.BufferGeometry()
  stars.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  const points=new T.Points(stars,new T.PointsMaterial({map:texture,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   size:.37+j*.24,color:['#a9d9ff','#ffe6b8','#ffffff'][j],fog:false,toneMapped:false}))
  points.raycast=()=>{}
  night.add(points);specks.push(points.material)
 }
 const moon=mesh(night,new T.SphereGeometry(2.18,48,32),new T.MeshBasicMaterial({color:'#fff1bf',toneMapped:false,fog:false}),-7,54,-12)
 moon.raycast=()=>{}
 const glow=new T.Sprite(new T.SpriteMaterial({map:texture,color:'#ffecbe',transparent:true,opacity:.44,depthWrite:false,fog:false,blending:T.AdditiveBlending}))
 glow.position.copy(moon.position);glow.scale.setScalar(20);glow.raycast=()=>{};night.add(glow)
 const cloudTex=paint(1536,1536,(g,w,h)=>{
  for(let n=0;n<41;n++){
   const x=150+random()*(w-300),y=93+random()*(h-186)
   const r=14+random()*42
   for(let i=0;i<12;i++){
    const u=x+r*(random()-.5)*3,v=y+r*(random()-.5)*1.2,a=r*(.34+random()*.65)
    const color=g.createLinearGradient(x,y-r,x,y+r)
    color.addColorStop(0,'#fffef5');color.addColorStop(.44,'#fcfbf6ed')
    color.addColorStop(.69,'#f1f3f7e0');color.addColorStop(1,'#accee6ba')
    g.fillStyle=color
    g.beginPath();g.ellipse(u,v,a,a*.72,.13,0,PI*2);g.fill()
    // Break up the edge into flecks of sunlit mist.
    for(let k=0;k<15;k++){
     const angle=random()*PI*2
     g.globalAlpha=.33+random()*.48
     g.beginPath()
     g.ellipse(u+Math.cos(angle)*a,v+Math.sin(angle)*a*.68,a*(.09+random()*.22),a*(.05+random()*.11),.17,0,PI*2)
     g.fill()
    }
    g.globalAlpha=1
   }
  }
 })
 cloudTex.wrapS=cloudTex.wrapT=T.RepeatWrapping;cloudTex.repeat.set(1.38,1.38)
 const cloud=sheet(world,new T.MeshBasicMaterial({map:cloudTex,fog:false,transparent:true,toneMapped:false,depthWrite:false}),0,43,0,118,118)
 cloud.rotation.x=PI/2;cloud.raycast=()=>{}
 return {world,update(t,p,w){
  night.visible=p===3&&w==='clear'
  cloudTex.offset.set(t*.002,t*.00061)
  cloud.material.color.set(w==='rain'?'#748397':['#fff0d5','#ffffff','#ffd6ac','#4e6186'][p])
  cloud.material.opacity=p===3?.49:.93
  specks.forEach((m,i)=>m.opacity=.78+.19*Math.sin(t*1.47+i*2.42))
 }}
}