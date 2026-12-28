import * as T from 'three'
import {PI,V,group,block,egg,cord,disk,bronze,paper,lettering,sheet,hide,pool,batch,seeded,ink,paint,patch,mesh} from './studio'
import {fruitColors} from './shortWalks'

// At arm's length each leaf has a folded blade and each piece of fruit
// hangs from a stem. Merge the tree once, separately from the ripe crop.
function fruitTree(tree){
 const rand=seeded(162),up=V(0,1,0)
 const bark=ink('#b38054',{map:paint(192,256,(g,w,h)=>{
  g.fillStyle='#efddc5';g.fillRect(0,0,w,h)
  for(let i=0;i<95;i++){
   const x=w*rand(),y=h*rand()-80
   g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x-4,y+43,x+8,y+51,x-2,y+153)
   g.lineWidth=rand()*7;g.strokeStyle=i%3?'#62352635':'#ffeeaa44';g.stroke()
  }
  for(let i=0;i<7;i++){
   const x=w*rand(),y=h*rand()
   for(let j=3;j>=1;j--){
    g.beginPath();g.ellipse(x,y,j*2.1,j*5.5,.04,0,2*PI)
    g.fillStyle=j%2?'#6c372747':'#e5c69d9b';g.fill()
   }
  }
 })})
 function branch(a,b,r,end=r*.61){
  const v=b.clone().sub(a),m=a.clone().addScaledVector(v,.5)
  const o=mesh(tree,new T.CylinderGeometry(end,r,v.length()+r*.43,8),bark,m.x,m.y,m.z)
  o.quaternion.setFromUnitVectors(up,v.normalize())
 }
 const vein=paint(128,64,(g,w,h)=>{
  g.fillStyle='#ece6a8';g.fillRect(0,0,w,h)
  g.fillStyle='#fffacf';g.fillRect(0,0,w,h*.47)
  g.fillStyle='#fffcac';g.fillRect(0,h*.47,w,3)
  for(let i=0;i<6;i++)for(const d of [-1,1]){
   g.strokeStyle='#b7ae5088';g.lineWidth=1.7
   g.beginPath();g.moveTo(i*18,32);g.quadraticCurveTo(i*18+16,32+d*6,i*18+23,32+d*30);g.stroke()
  }
 })
 const leaves=['#4f893d','#659936','#83af43','#b0c751'].map(color=>ink(color,{
  map:vein,side:T.DoubleSide,emissive:color,emissiveIntensity:.13
 }))
 const blade=patch(tree,leaves[0],6,2,(u,v)=>{
  const f=Math.sin(PI*u)
  return [u,.145*f+.071*f*Math.abs(v-.5)-.132*u*u,(v-.5)*.42*f]
 })
 tree.remove(blade)
 function leaf(pos,angle,pitch,size,parent=tree){
  const o=mesh(parent,blade.geometry,leaves[Math.floor(rand()*4)],...pos)
  o.rotation.set((rand()-.5)*1.36,-angle,pitch,'YZX')
  o.scale.setScalar(size)
 }
 const peel=paint(192,128,(g,w,h)=>{
  const wash=g.createLinearGradient(0,0,0,h)
  wash.addColorStop(0,'#ffc981');wash.addColorStop(.36,'#fffae8');wash.addColorStop(1,'#c36450')
  g.fillStyle=wash;g.fillRect(0,0,w,h)
  for(let i=0;i<236;i++){
   g.fillStyle=i%4?'#ffebac6e':'#9c493c32';g.fillRect(w*rand(),h*rand(),rand()*2,rand()*2+1)
  }
  for(const x of [31,108]){
   g.beginPath();g.ellipse(x,44,7,3,-.33,0,2*PI);g.fillStyle='#fffbe7';g.fill()
  }
 })
 const colors=fruitColors[0].map(color=>ink(color,{map:peel,roughness:.52,emissive:color,emissiveIntensity:.08}))
 const apple=patch(tree,colors[0],18,12,(u,v)=>{
  const a=2*PI*u,y=-Math.cos(PI*v),r=Math.sin(PI*v)*(1+.16*y+.033*Math.cos(5*a))
  return [r*Math.cos(a),y*(1-.31*Math.abs(y)**12),-r*Math.sin(a)]
 })
 tree.remove(apple)
 function fruit(g,x,y,z,size){
  const o=mesh(g,apple.geometry,colors[rand()<.84?0:1],x,y,z)
  o.scale.setScalar(size);o.rotation.y=rand()*2*PI
 }
 const crop=group(tree)
 const foot=V(0,-.04,0),knee=V(-.063,.77,-.08),fork=V(.087,1.45,-.04)
 branch(foot,knee,.19,.126);branch(knee,fork,.13,.09)
 for(let i=0;i<9;i++){
  const a=i*2.4,x=Math.sin(a),z=Math.cos(a)
  if(i<5)branch(V(0,.34,0),V(.41*x,-.04,.41*z),.091,.044)
  const from=knee.clone().lerp(fork,i/9),joint=V(.51*x,1.63+i*.083,.37*z)
  const tip=V(1.04*x,1.99+i*.104,.82*z)
  branch(from,joint,.063,.04);branch(joint,tip,.044,.024)
  for(let j=0;j<8;j++){
   const yaw=j*2.39+rand(),dx=Math.cos(yaw),dz=Math.sin(yaw)
   const base=tip.clone().lerp(joint,rand()*.26)
   const end=tip.clone().add(V(.39*dx,.09+rand()*.33,.41*dz))
   branch(base,end,.014,.005)
   for(let k=0;k<11;k++){
    const side=k%2?1:-1
    const start=base.clone().lerp(end,k/11)
    leaf(start,yaw+side*(.59+rand()),rand()*.8-.3,.225+rand()*.12)
   }
   if(j%2)continue
   const stem=base.clone().lerp(end,.71)
   const length=.174+rand()*.146
   cord(crop,'#75462a',.005,[stem.toArray(),[stem.x-.014,stem.y-.06,stem.z],[stem.x,stem.y-length+.019,stem.z]])
   leaf(stem.clone().add(V(0,-length+.109,0)),yaw,-.15,.142,crop)
   fruit(crop,stem.x,stem.y-length,stem.z,.074+rand()*.022)
  }
 }
 for(let i=0;i<4;i++)block(tree,bark,-.48,.063+i*.076,.182,.634,.071,.517,.009)
 for(let i=0;i<8;i++)fruit(tree,-.718+.157*(i%4),.342,.1+.166*Math.floor(i/4),.072)
 batch(tree);batch(crop)
 let chapter
 return d=>{
  if(chapter!==d.chapter){
   chapter=d.chapter
   colors.forEach((m,i)=>{m.color.set(fruitColors[chapter][i]);m.emissive.copy(m.color)})
  }
  crop.visible=!d.harvested
 }
}

export function addNooks(p,obstacles){
 const bank=group(p,-5.48,0,-.55,'point13')
 block(bank,hide,0,.38,0,.116,.76,.116,.015)
 block(bank,'#805133',0,.788,0,.104,.296,1.02,.037)
 sheet(bank,lettering('溪 岸 · 观 鱼','#325952','#ffedbe'),.055,.79,0,.961,.242).rotation.y=PI/2
 for(const s of [-1,1])disk(bank,bronze,.062,.788,.451*s,.019,.014).rotation.z=PI/2
 cord(bank,'#c98943',.016,[[.413,.06,-.43],[.107,.769,-.29],[-.367,1.34,-.114],[-1.066,1.824,.16],[-2.642,2.014,.41]])
 cord(bank,'#fff2d7',.002,[[-2.642,2.014,.41],[-2.718,1,.415],[-2.693,-.35,.41]])
 const float=egg(bank,'#e54424',-2.693,-.354,.41,.064,.116,.064)
 disk(float,paper,0,.04,0,1.013,.39,1.013,16)
 const minnows=['#cc6240','#fbcb76','#479a8a'].map((color,i)=>{
  const g=group(bank)
  egg(g,color,0,0,0,.043,.028,.126)
  egg(g,'#f9d297',0,.005,.018,.021,.026,.095)
  for(const s of [-1,1]){
   egg(g,color,.026*s,0,-.124,.015,.012,.052).rotation.y=-.633*s
   egg(g,'#203435',.02*s,.012,.091,.0065)
  }
  batch(g)
  return g
 })
 pool(bank,0,.018,0,.7,.71)
 obstacles.push([-5.81,-5.16,-1.31,.22])
 const post=group(p,8.48,0,-.88,'point14')
 block(post,'#955b32',0,.729,0,1.53,.082,.719,.014)
 for(const x of [-.7,.7])for(const z of [-.27,.27])block(post,hide,x,.37,z,.072,.74,.072,.009)
 for(let j=0;j<3;j++)block(post,paper,-.537,.777+j*.009,.037,.282,.009,.174,.002).rotation.y=j*.147
 const stack=group(post,.524,.8,.031)
 stack.rotation.y=-.21
 for(let j=0;j<3;j++)block(stack,paper,0,j*.008,0,.262,.009,.169,.002)
 block(stack,'#316652',.098,.021,-.051,.045,.002,.039)
 for(let j=0;j<4;j++)block(stack,'#7d6252',-.061,.021,-.061+j*.02,.111,.002,.003)
 disk(stack,'#c87931',-.037,.036,.052,.009,.251).rotation.z=1.773
 obstacles.push([7.535,9.42,-1.51,-.32])
 block(post,'#a14933',0,1.02,0,.71,.457,.452,.055)
 block(post,'#7b332c',0,1.286,0,.759,.104,.529,.043)
 block(post,'#251f22',0,1.133,.237,.492,.054,.021,.01)
 sheet(post,lettering('旅 人 邮 箱','#a84328',paper),0,1,.232,.427,.117)
 for(const x of [-.22,.22])block(post,hide,x,.796,0,.062,.064,.24)
 const envelope=block(post,paper,-.016,1.104,.277,.296,.011,.102)
 envelope.rotation.set(.454,-.052,0)
 batch(stack)
 const orchard=group(p,17.42,0,10.993,'point15')
 pool(orchard,0,.008,0,3.43,2.62,.49)
 const updateTree=fruitTree(orchard)
 obstacles.push([16.36,17.91,10.37,11.64])
 return (t,d)=>{
  updateTree(d)
  float.position.y=-.342+Math.sin(t*2.41)*.035
  envelope.visible=!!d.posted
  post.visible=orchard.visible=bank.visible=!d.ending
  minnows.forEach((g,i)=>{
   const a=.71*t+2.09*i
   g.position.set(-3.05+.692*Math.sin(a),-.396+.009*Math.cos(a*4),.34+1.212*Math.cos(a))
   g.rotation.y=Math.atan2(.692*Math.cos(a),-1.212*Math.sin(a))+.17*Math.sin(t*9+i)
  })
 }
}
