import {souvenir} from './wares'
import {regions} from './regions'
import {mapFlag} from './wayfinder'
import * as T from 'three'
import {PI,group,mesh,ink,light,paint,photo,block,disk,egg,pottery,cord,patch,sheet,pool,batch,seeded,bronze,coal,paper,hide,lettering} from './studio'

const ceramic=ink('#fff7e6',{roughness:.31,map:paint(1024,512,(g,w,h)=>{
 const r=seeded(77)
 g.fillStyle='#f6dfbc';g.fillRect(0,0,w,h)
 for(let i=0;i<2600;i++){
  g.fillStyle=i%3?'#733b1844':'#fffce372'
  g.beginPath();g.arc(w*r(),h*r(),r()*2,0,2*PI);g.fill()
 }
 for(let j=0;j<8;j++){
  g.save();g.translate(j*128+58,419);g.rotate(j%2?.18:-.21)
  g.strokeStyle='#707e48';g.lineWidth=3
  g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-15,-64,0,-124);g.stroke()
  for(let k=0;k<5;k++){
   const s=k%2?1:-1
   g.fillStyle=k===4?'#ce702e':k%2?'#6b9357':'#879952'
   g.beginPath();g.ellipse(s*18-4,-30-18*k,9,22,s*.69,0,PI*2);g.fill()
  }
  g.restore()
 }
})})
export function oldCup(p,x,y,z,id){
 const c=group(p,x,y,z,id)
 pottery(c,ceramic,0,0,0,[[0,0],[.043,0],[.054,.008],[.061,.047],[.063,.105],[.061,.131],[.064,.134],[.061,.138],[.055,.135],[.053,.121],[.054,.024],[0,.018]])
 cord(c,ceramic,.009,[[.055,.106,0],[.092,.105,0],[.105,.08,0],[.086,.049,0],[.053,.032,0]])
 const drink=disk(c,ink('#824829',{roughness:.28}),0,.12,0,.053,.003)
 drink.name='drink-surface'
 drink.visible=false
 c.userData.warm=false
 // Two broken tide-lines on the inside of the old stoneware mug.
 for(const [y,r,color] of [[.103,.0529,'#b2865b'],[.09,.0527,'#caa47a'],[.024,.05,'#a36941']]){
  const atBottom=y<.03
  const stain=ink(color,{transparent:true,opacity:atBottom?.52:.44,depthWrite:false,side:T.DoubleSide})
  patch(c,stain,96,1,(u,v)=>{
   const a=u*(atBottom?5.9:5.43)+y*42
   const depth=(.5+Math.sin(8*a)**2+.5*Math.sin(29*a))*(atBottom?.002:.0014)
   const radius=atBottom?r+v*depth:r-.0006
   return [Math.cos(a)*radius,y+.0006*Math.cos(4*a)+(atBottom?0:v*depth),Math.sin(a)*radius]
  })
 }
 const residue=disk(c,'#e4c08d',0,.022,0,.047,.003)
 residue.name='cup-residue'
 for(let j=0;j<8;j++)egg(c,'#b88656',.038*Math.sin(j*7),.024,.038*Math.cos(j*7),.0015,.0008,.003)
 const rim=mesh(c,new T.TorusGeometry(.061,.0016,6,48),bronze,0,.136,0)
 rim.rotation.x=PI/2
 pool(c,0,.001,0,.201,.17)
 return c
}
// The office and the van use the same pot and the same leaf outlines. The
// rosette changes pose in one mesh so the leaves stay rooted during watering.
function rosette(p){
 const shape=new T.BufferGeometry(),faces=[],points=[],dry=[],green=[]
 const base=new T.Color(),edge=new T.Color()
 const sides=12,rings=10
 for(let j=0;j<22;j++){
  const a=j*2.39996,f=j/22,start=points.length
  for(let row=0;row<=rings;row++){
   const t=row/rings,radius=Math.pow(Math.sin(PI*t),.66)*(.63+.72*t)
   const tip=T.MathUtils.smoothstep(t,.74,1)
   base.set(j<7?'#ae7632':j<14?'#c7ac48':'#998c43').lerp(edge.set('#784424'),tip)
   dry.push(base.r,base.g,base.b)
   base.set(j<7?'#538163':j<14?'#77a96b':'#a3c86e').lerp(edge.set('#d89459'),tip*.74)
   green.push(base.r,base.g,base.b)
   for(let col=0;col<sides;col++){
    const theta=col/sides*2*PI
    points.push({a,f,t,radius,side:Math.cos(theta),up:Math.sin(theta)})
    if(row===rings)continue
    const i=start+row*sides+col,h=start+row*sides+(col+1)%sides
    faces.push(i,i+sides,h,h,i+sides,h+sides)
   }
  }
 }
 const vertices=new T.BufferAttribute(new Float32Array(points.length*3),3)
 const colors=new T.BufferAttribute(new Float32Array(points.length*3),3)
 shape.setIndex(faces);shape.setAttribute('position',vertices);shape.setAttribute('color',colors)
 const material=ink('#fff',{vertexColors:true,roughness:.81,side:T.DoubleSide})
 const crown=mesh(p,shape,material)
 p.userData.nudge=angle=>{crown.rotation.z=angle}
 let prev=-1
 return strength=>{
  if(strength===prev)return
  prev=strength
  for(let i=0;i<points.length;i++){
   const {a,f,t,radius,side,up}=points[i]
   const angle=.06+f*f*1.2+(.46-.14*f)*strength
   const len=t*(.094-.051*f)
   const w=radius*(.014+strength*.008)*(1-.46*f)
   const thick=w*(up*(.41+.25*strength)+side*side*.15)
   const r=(1-f)*.011+Math.cos(angle)*len-thick*Math.sin(angle)
   const lift=len*Math.sin(angle)-(.032-.03*strength)*(1-f)*t*t
   const y=.129+.026*f+lift+thick*Math.cos(angle)+.005*t*Math.sin(a*6)
   vertices.setXYZ(i,r*Math.cos(a)-side*w*Math.sin(a),y,r*Math.sin(a)+side*w*Math.cos(a))
   const k=Math.floor(i/sides)*3
   for(let c=0;c<3;c++)colors.array[i*3+c]=T.MathUtils.lerp(dry[k+c],green[k+c],strength)
  }
  material.roughness=.82-.44*strength
  colors.needsUpdate=vertices.needsUpdate=true
  shape.computeVertexNormals();shape.computeBoundingSphere()
 }
}
export function succulent(p,x,y,z,id){
 const o=group(p,x,y,z,id)
 pottery(o,ceramic,0,0,0,[[0,0],[.052,0],[.068,.014],[.077,.095],[.077,.115],[.067,.118],[.066,.104],[0,.102]])
 const soil=ink('#af8051')
 disk(o,soil,0,.105,0,.067,.012)
 const cracks=group(o)
 const rnd=seeded(317)
 for(let k=0;k<8;k++){
  const a=k*PI/4
  const channel=group(cracks);channel.rotation.y=a
  const h=.012*rnd()-.006
  cord(channel,'#53381e',.0013,[[.015,.111,0],[.029,.111,h],[.036,.111,h-.007],[.057,.111,.003],[.066,.111,.009]])
  cord(channel,'#664222',.0009,[[.036,.111,h-.007],[.041,.111,-.016],[.052,.111,-.022]])
 }
 const leaves=rosette(o)
 for(let i=0;i<12;i++)egg(o,i%2?hide:'#ceb38c',.059*Math.sin(i*4),.112,.058*Math.cos(i*4),.002+rnd()*.003)
 pool(o,0,.001,0,.21,.21)
 const wet=new T.Color('#533626')
 o.userData.hydrate=(amount,health)=>{
  soil.color.set('#af8051').lerp(wet,amount)
  cracks.visible=amount<.65
  leaves(health)
 }
 o.userData.hydrate(0,0)
 return batch(o)
}
export function headphones(p,x,y,z,id){
 const o=group(p,x,y,z,id)
 // The space between the ear pads belongs to the headset, not the chair
 // visible through its headband. The proxy is raycast-only.
 const hit=block(o,new T.MeshBasicMaterial({visible:false}),0,.052,.054,.17,.092,.117)
 hit.castShadow=hit.receiveShadow=false
 for(const s of [-1,1]){
  const cup=group(o,s*.085,.057,.047);cup.rotation.z=s*.22
  for(const [u,r,h,c] of [[-.019,.054,.029,coal],[.001,.053,.018,hide],[.014,.046,.012,bronze],[.022,.042,.012,'#33544e'],[.029,.018,.006,bronze]])
   disk(cup,c,s*u,0,0,r,h).rotation.z=PI/2
  cord(cup,bronze,.004,[[s*.026,0,0],[s*.031,.034,-.03],[s*.012,.029,-.06],[0,.02,-.074]])
 }
 const arc=Array.from({length:17},(_,i)=>[-.092*Math.cos(i*PI/16),.073-.052*Math.sin(i*PI/16),-.015-.087*Math.sin(i*PI/16)])
 cord(o,coal,.012,arc);cord(o,hide,.008,arc.map(([x,y,z])=>[x,y+.01,z]))
 pool(o,0,.001,.035,.32,.219)
 return o
}
function fieldGuide(p){
 const o=group(p,.736,.776,.065,'journal')
 o.rotation.y=-PI*.5+.074
 block(o,hide,0,.008,0,.477,.015,.322,.007)
 for(let i=0;i<4;i++)block(o,i%2?paper:'#ddbb89',0,.017+.003*i,0,.46+i*.002,.004,.314,.002)
 const map=photo('journal-alpine.jpg')
 for(const s of [-1,1]){
  const page=patch(o,ink('#fff',{map,side:T.DoubleSide}),32,5,(u,v)=>[(u-.5+s/2)*.23,.029+.018*Math.sin(PI*Math.pow(s>0?u:1-u,.68)),(.5-v)*.31])
  const uv=page.geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*.5+(s+1)*.25)
 }
 const pen=group(o,.174,.057,.005);pen.rotation.x=PI/2;pen.rotation.z=.12
 disk(pen,'#195d57',0,0,0,.009,.178);disk(pen,bronze,0,.1,0,.009,.022,.001)
 for(const y of [-.086,-.031,.084])disk(pen,bronze,0,y,0,.0097,.007)
 cord(pen,bronze,.0019,[[0,-.084,-.008],[0,-.077,-.012],[0,-.04,-.012]])
 pool(o,0,.001,0,.69,.485)
}
function atlas(p){
 const g=group(p,.739,.779,-.53,'map')
 g.rotation.y=-PI/2-.13
 const stops=[[156,116],[314,210],[515,293],[654,239],[751,175]]
 const map=paint(840,530,(c,w,h)=>{
  c.fillStyle='#f8e7be';c.fillRect(0,0,w,h)
  const rnd=seeded(91)
  for(let i=0;i<98;i++){
   c.beginPath();c.fillStyle=['#7eab86','#b5c994','#d3d9a5','#dac489'][i%4]
   c.ellipse(w*rnd(),h*rnd(),90*rnd(),55*rnd(),-.6,0,2*PI);c.fill()
  }
  for(const [stroke,weight,dy] of [['#78b9be',24,89],['#fdfadd',27,0],['#ba5c34',7,0]]){
   c.strokeStyle=stroke;c.lineWidth=weight;c.beginPath();c.moveTo(-8,165+dy)
   c.bezierCurveTo(272,-60+dy,392,460+dy,653,239+dy);c.lineTo(w,120+dy);c.stroke()
  }
  for(const [index,[x,y]] of stops.entries()){
   c.beginPath();c.fillStyle='#a84224';c.arc(x,y,19,0,2*PI);c.fill()
   c.fillStyle='white';c.font='bold 26px Georgia';c.fillText(index+1,x-7,y+9)
  }
  c.fillStyle='#fff0cc';c.fillRect(16,416,372,95);c.fillStyle='#26544d';c.font='bold 43px serif';c.fillText('归 乡 旅 行 地 图',38,481)
 })
 patch(g,ink('#fff',{map,side:T.DoubleSide}),6,1,(u,v)=>[(u-.5)*.425,.003+.032*(Math.round(u*6)%2),(.5-v)*.304])
 pool(g,0,0,0,.57,.422)
 return mapFlag(g,stops)
}
function camera(p){
 const o=group(p,.729,.775,.483,'camera')
 o.rotation.y=-PI/2-.21
 block(o,coal,0,.066,0,.202,.131,.094,.019)
 for(const y of [.012,.118])block(o,'#c6b896',0,y,0,.206,.023,.096,.01)
 for(const [z,r,c] of [[.047,.056,bronze],[.06,.052,coal],[.077,.048,'#68706a'],[.087,.046,coal],[.098,.032,'#15323c']])disk(o,c,0,.063,z,r,.019).rotation.x=PI/2
 block(o,coal,0,.138,0,.068,.032,.075,.011)
 disk(o,bronze,-.072,.14,0,.016,.014)
 sheet(o,lettering('35   MM',coal,paper),.072,.091,.048,.046,.016)
 pool(o,0,.001,0,.305,.226)
}
function radio(p){
 const o=group(p,1.134,.775,.41,'radio')
 o.rotation.y=-PI/2-.24
 block(o,'#8c4728',0,.108,0,.315,.213,.133,.025)
 block(o,bronze,0,.107,.068,.29,.184,.015,.007)
 const weave=paint(372,380,c=>{
  c.fillStyle='#664027';c.fillRect(0,0,372,380)
  for(let i=0;i<380;i+=8){
   c.fillStyle='#e1be85a8';c.fillRect(0,i,372,4);c.fillRect(i,0,4,380)
  }
 })
 sheet(o,ink('#fff',{map:weave}),-.061,.106,.077,.144,.161)
 sheet(o,lettering('FM  88  96  108','#ffe09a','#452719'),.08,.147,.077,.107,.042)
 for(const x of [.054,.11]){
  disk(o,coal,x,.069,.083,.024,.019).rotation.x=PI/2
  disk(o,bronze,x,.069,.097,.02,.012).rotation.x=PI/2
 }
 cord(o,bronze,.005,[[-.091,.206,0],[-.082,.246,0],[0,.25,0],[.082,.246,0],[.091,.206,0]])
 pool(o,0,.001,0,.451,.241)
}
function lamp(p){
 const g=group(p,.81,.775,-1.021,'lamp')
 pottery(g,bronze,0,0,0,[[0,0],[.125,0],[.127,.017],[.112,.028],[.096,.031],[.09,.051],[.062,.06],[.039,.1],[.026,.103],[.013,.144],[.013,.381],[0,.411]])
 const shade=ink('#ffe5b4',{emissive:'#ffb94e',emissiveIntensity:.7,side:T.DoubleSide})
 patch(g,shade,128,12,(u,v)=>{
  const a=u*2*PI,r=.189-.087*v+.011*Math.cos(32*a)
  return [Math.sin(a)*r,.307+v*.235+.003*Math.cos(a*32),Math.cos(a)*r]
 })
 for(const [y,r] of [[.308,.189],[.541,.102]])mesh(g,new T.TorusGeometry(r,.005,6,72),bronze,0,y,0).rotation.x=PI/2
 cord(g,bronze,.002,[[0,.394,0],[0,.38,.084],[0,.181,.093]])
 egg(g,bronze,0,.181,.093,.012,.018,.012)
 const glow=new T.PointLight('#ffb35b',.65,2.54,1.55)
 glow.position.set(-.046,.369,0);g.add(glow)
 pool(g,0,.001,0,.39,.37)
 return active=>{glow.intensity=active?.68:0;shade.emissiveIntensity=active?.84:0}
}

function coffee(p){
 const g=group(p,-1.1,.89,-.99,'brewBoard')
 g.name='kitchen-brew-station'
 g.rotation.y=PI/2
}
function watering(pot){
 // Local coordinates keep the lip, water and soil together on the moving RV.
 const can=group(pot),metal=ink('#8a5530',{metalness:.32,roughness:.42})
 const glaze=ink('#538681',{roughness:.38})
 pottery(can,glaze,0,0,0,[[0,-.049],[.056,-.049],[.061,-.043],[.061,.028],[.048,.049],[.032,.052],[.032,.046],[.046,.042],[.053,.026],[.053,-.04],[0,-.04]])
 for(const [y,r] of [[-.044,.059],[.026,.061],[.05,.034]]){
  mesh(can,new T.TorusGeometry(r,.003,6,36),bronze,0,y,0).rotation.x=PI/2
 }
 cord(can,metal,.006,[[0,.029,.048],[0,.05,.099],[0,.002,.115],[0,-.039,.093],[0,-.025,.048]])
 cord(can,metal,.008,[[0,-.026,-.049],[0,-.018,-.084],[0,.051,-.139],[0,.062,-.166]])
 const lip=group(can,0,.062,-.166)
 mesh(lip,new T.TorusGeometry(.008,.002,6,16),bronze).rotation.x=.12
 disk(can,'#7eb6bd',0,.02,0,.049,.004)
 const water=ink('#b1e3e6',{roughness:.13,transparent:true,opacity:.84,depthWrite:false})
 const beads=Array.from({length:23},()=>egg(pot,water,0,0,0,.0024,.0049,.0024))
 const tip=new T.Vector3(),{smoothstep:ease}=T.MathUtils
 can.visible=false
 beads.forEach(b=>{b.visible=false})
 let running=false
 return time=>{
  if(!time&&!running)return
  running=time>0
  const u=time?1-time/3.6:1
  const reach=ease(u,.035,.31)-ease(u,.78,.99)
  const tilt=ease(u,.25,.43)-ease(u,.68,.83)
  can.visible=reach>0
  can.position.set(-.025,.297+.116*(1-reach),.216+.43*(1-reach))
  can.rotation.x=-.8*tilt
  tip.copy(lip.position).applyQuaternion(can.quaternion).add(can.position)
  beads.forEach((o,i)=>{
   const q=(u*7+i/23)%1
   o.visible=u>.37+q*.12&&u<.72+q*.12
   if(o.visible){
    o.position.set(tip.x+q*.002*Math.sin(i*1.4),T.MathUtils.lerp(tip.y,.112,q*q),tip.z-.018*q)
    o.scale.y=.002+.006*q
   }
  })
 }
}
export function desktop(p){
 const shine=lamp(p)
 coffee(p)
 fieldGuide(p);camera(p);radio(p)
 const showStop=atlas(p)
 const mug=oldCup(p,.99,.775,-.254,'oldCup')
 mug.name='window-mug'
 mug.rotation.y=-1.51
 const pot=succulent(p,1.101,.775,-.817,'succulent')
 pot.name='office-plant'
 const pour=watering(pot)
 headphones(p,1.121,.775,.044,'listen').rotation.y=-PI/2
 const vapor=group(p,.99,.903,-.254)
 const white=new T.MeshBasicMaterial({color:'#fff7da',transparent:true,opacity:.21,side:T.DoubleSide,depthWrite:false})
 for(let k=0;k<3;k++){
  const w=patch(vapor,white,1,18,(u,v)=>[.014*Math.sin(v*6+k),v*.202,.018*(u-.5)*Math.sin(PI*v)+.021*Math.sin(v*5+k)])
  w.raycast=()=>{}
 }
 return (s,dt,t,stage,watered,trip)=>{
  showStop(s.chapter,trip)
  shine(s.lampOn)
  const wetness=watered?T.MathUtils.smoothstep(3.6-s.watering,.37*3.6,.74*3.6):0
  const strength=watered?T.MathUtils.smoothstep(3.6-s.watering,1.62,3.55):0
  pot.userData.hydrate(wetness,strength*(stage<2?.8:1))
  pour(s.watering)
  s.leafTouch=Math.max(0,s.leafTouch-dt)
  const tap=1-s.leafTouch/1.3
  pot.userData.nudge(.073*Math.sin(13*tap)*(1-tap)**2)
  s.sip=Math.max(0,s.sip-dt)
  const sip=Math.sin(PI*s.sip/1.9)**2
  mug.position.set(.99-.184*sip,.775+.108*sip,-.254-.025*sip)
  mug.rotation.x=.12*sip
  vapor.position.copy(mug.position)
  vapor.position.y+=.129
  vapor.visible=!!mug.userData.warm
  vapor.rotation.y=Math.sin(t*.86)
  vapor.scale.y=.86+.14*Math.cos(t*1.82)
 }
}
export function flowers(p,x,y,z,c='#ed8476',stage=3){
 const g=group(p,x,y,z)
 pottery(g,'#6f9d8c',0,0,0,[[0,0],[.046,0],[.065,.056],[.059,.097],[.031,.146],[.035,.166],[0,.166]])
 for(let k=0;k<7;k++){
  const u=.069*Math.cos(k*2.4),v=.069*Math.sin(k*2.4),h=.174+.026*stage+k*.015
  cord(g,'#557537',.002,[[0,.157,0],[u*.72,h-.047,v*.72],[u,h,v]])
  egg(g,'#799846',u*.75,h-.054,v*.75,.012,.039,.009).rotation.x=k%2?.73:-.83
  if(stage<3)continue
  for(let i=0;i<7;i++)egg(g,k%2?paper:c,u,h+.017*Math.sin(i*.898),v+.017*Math.cos(i*.898),.012,.012,.012)
  egg(g,'#f4b12b',u-.009,h,v,.012)
 }
 return batch(g)
}
export const planterZ=-.895
function seedPot(parent,stage,color){
 const pot=group(parent,0,0,0,'plant')
 pottery(pot,'#ad5b3d',0,0,0,[[0,0],[.048,0],[.062,.073],[.068,.076],[.068,.094],[.057,.094],[.057,.077],[0,.077]])
 disk(pot,stage>=2?'#412717':'#74503a',0,.084,0,.058,.009)
 disk(pot,'#f3d4a6',0,.079,0,.0685,.006)
 if(stage===1){
  for(let k=-1;k<=1;k++)egg(pot,'#ecba60',k*.023,.09,k*.008,.005,.004,.009)
 }
 if(stage>=2)for(let k=0;k<5;k++){
  const u=.051*Math.cos(k*2.4),v=.051*Math.sin(k*2.4),h=stage===3?.194+k*.017:.126+k*.006
  cord(pot,'#61773f',.0024,[[0,.084,0],[u*.59,h-.031,v*.59],[u,h,v]])
  egg(pot,'#84a649',u*.7,h-.019,v*.7,.014,.032,.007).rotation.x=k%2?.86:-.8
  if(stage!==3)continue
  for(let i=0;i<7;i++){
   const a=i*PI*2/7
   egg(pot,k===3?paper:color,u-.008,h+.017*Math.cos(a),v+.017*Math.sin(a),.007,.014,.008).rotation.x=a
  }
  egg(pot,'#edaa39',u-.016,h,v,.011)
 }
 return batch(pot)
}
function milkCandy(parent){
 const plate=group(parent)
 pottery(plate,paper,0,0,0,[[0,0],[.058,0],[.084,.019],[.08,.023],[.054,.008],[0,.008]])
 for(let k=-1;k<=1;k++){
  const sweet=group(plate,k*.017,k?.032:.064,k*.023)
  sweet.rotation.y=.4+k*.8
  const color=k===0?'#dc7144':'#488b7e'
  block(sweet,paper,0,0,0,.064,.036,.035,.009)
  block(sweet,color,0,0,0,.031,.037,.036,.006)
  for(const s of [-1,1]){
   const end=disk(sweet,color,s*.043,0,0,.019,.025,.005,7)
   end.rotation.z=s*PI/2
  }
  batch(sweet)
 }
 return plate
}
export function displayHome(p,d,refs){
 p.clear()
 refs.cat.visible=!!d.cat
 if(d.goods.includes(1))disk(p,'#b56341',.99,.775,-.254,.088,.005)
 refs.ties?.forEach((tie,i)=>{
  if(!tie.userData.original){
   tie.material=tie.material.clone();tie.userData.original=tie.material.color.clone()
  }
  tie.material.color.set(d.goods.includes(2)?d.colors?.[i%2]||'#e6a349':tie.userData.original)
 })
 const pieces=refs.shelfPieces??=new Map()
 d.slots.forEach((id,k)=>{
  if(id==null||k>=(d.build?6:3))return
  if(!pieces.has(id)){
   if(id==='搪瓷杯'){
     const mug=group(p)
     disk(mug,'#faf5d8',0,.055,0,.052,.11)
     disk(mug,'#324f69',0,.112,0,.055,.007)
     disk(mug,'#8a8370',0,.116,0,.049,.003)
     cord(mug,'#324f69',.007,[[0,.094,.047],[0,.083,.086],[0,.04,.086],[0,.024,.045]])
     pieces.set(id,mug)
    }else if(id==='老奶瓶'){
    const bottle=group(p)
    pottery(bottle,'#ecf0dc',0,0,0,[[0,0],[.043,0],[.044,.105],[.025,.134],[.024,.178],[0,.178]])
    disk(bottle,'#98543a',0,.181,0,.028,.017)
    sheet(bottle,lettering('07','#23644d',paper,126,90),0,.064,.044,.059,.043)
    pieces.set(id,bottle)
   }else if(id==='羊毛靠垫'){
    pieces.set(id,block(p,'#c48356',0,.06,0,.18,.15,.071,.032))
   }else pieces.set(id,id==='牧场奶糖'?milkCandy(p):typeof id==='string'?souvenir(p,0,id==='旧铜铃挂件'?1:4):souvenir(p,Math.floor(id/6),id%6))
  }
  const o=pieces.get(id)
  p.add(o)
  if(k<3)o.position.set(1.348,.908,-.43+k*.37)
  else o.position.set(1.136,1.688,2.135+(k-4)*.252)
  o.scale.setScalar(k<3?1:.85)
  o.rotation.y=-PI/2+(d.angles?.[id]||0)*PI/4
  o.userData.action=id%6===3?'listen':'packing'
 })
 const pots=refs.seedPots??=new Map()
 for(let i=0;i<(d.build?3:1);i++){
  const {stage=0,chapter=0}=d.pots[i]||{},key=[i,stage,chapter].join('/')
  if(!stage&&!d.build)continue
  if(!pots.has(key))pots.set(key,seedPot(p,stage,regions[chapter].flower))
  const pot=pots.get(key)
  p.add(pot)
  pot.position.set(1.328,d.build?.948:.908,planterZ+(d.build?i-1:0)*.214)
 }
 if(d.bookmark){
  if(d.hanging)block(p,'#b94a2d',1.27,1.788,-1.125,.009,.328,.06)
  else block(p,'#ac3c20',.595,.821,.16,.171,.004,.027)
 }
 if(d.prize)block(p,'#df8854',1.215,1.022,1.094,.117,.22,.284,.051)
}
