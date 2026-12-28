import * as T from 'three'
import { group,mesh,disk,egg,pottery,cord,block,pool,batch,paint,ink,patch,bronze,coal,paper,hide,PI,seeded } from './studio.js'
import './drinks.css'

import {book,hot,learned,needsEquipment,drinkCount,putDrink,salePrice} from './recipes.js'
import {steps,instrument,judge,grades,level,progressAt,elapsedAt,quality,fraction,portions} from './brewRules.js'
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const interval=(x,a,b)=>ease((x-a)/(b-a))
const bell=(x,a=.21,b=.75)=>interval(x,0,a)*(1-interval(x,b,1))
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const walnut='#80421f',jade='#337467',milk='#fff1d0',ochre='#dc924a',rose='#b5534e'
function surfacePaint(color,wood=false){
 const map=paint(512,512,g=>{
  const rand=seeded(133)
  g.fillStyle='#fff9ee';g.fillRect(0,0,512,512)
  if(wood)for(let n=0;n<215;n++){
   const x=rand()*720-230,y=rand()*540-12,d=rand()*426+74
   g.strokeStyle=n%3?'#97431131':'#fffaf8be'
   g.lineWidth=.6+rand()*4;g.beginPath();g.moveTo(x,y)
   g.bezierCurveTo(x+d*.37,y+13*Math.cos(y*.042),x+d*.62,y-7,x+d,y+2)
   g.stroke()
  }
  for(let i=0;i<2600;i++){
   g.fillStyle=i%3?'#94552f45':'#fffbeeb0'
   g.fillRect(rand()*512,rand()*512,wood?rand()*8:rand()*3,rand()*2)
  }
 })
 return ink(color,{map,roughness:wood?.73:.35})
}
function rim(p,m,x,y,z,r,w=.002){
 const ring=mesh(p,new T.TorusGeometry(r,w,6,40),m,x,y,z)
 ring.rotation.x=PI/2
 return ring
}
function drip(p){
 const o=disk(p,ink('#ebecf1',{transparent:true,opacity:.84,roughness:.13}),0,0,0,1,1,1,12)
 o.castShadow=false;o.visible=false
 const up=new T.Vector3(0,1,0),delta=new T.Vector3()
 return (a,b,width,color)=>{
  o.visible=width>.00004
  if(!o.visible)return
  delta.subVectors(b,a)
  o.position.copy(a).lerp(b,.5)
  o.scale.set(width,delta.length(),width)
  o.quaternion.setFromUnitVectors(up,delta.normalize())
  o.material.color.set(color)
 }
}
function steam(p){
 const vapor=group(p)
 const mist=ink('#fff9df',{transparent:true,opacity:.21,depthWrite:false,side:T.DoubleSide})
 for(let j=0;j<4;j++){
  const w=patch(vapor,mist,2,20,(u,v)=>[.009*Math.sin(6*v+j*2)+.017*(u-.5)*Math.sin(PI*v),v*.13,.012*Math.cos(4*v+j)])
  w.castShadow=false;w.raycast=()=>{}
 }
 return (time,x,y,z,amount)=>{
  vapor.visible=amount>.02
  if(!vapor.visible)return
  vapor.position.set(x,y,z)
  mist.opacity=.19*amount
  vapor.rotation.y=time*.9
  vapor.scale.y=.83+.12*Math.cos(time*2.6)
  vapor.children.forEach((w,i)=>w.position.y=.013*(1+Math.cos(i+time*4)))
 }
}
function citrus(p,mat){
 const slice=group(p)
 mesh(slice,new T.SphereGeometry(.052,36,14,0,2*PI,0,PI/2),mat)
 disk(slice,milk,0,0,0,.05,.002)
 for(let i=0;i<9;i++){
  const wedge=mesh(slice,new T.CircleGeometry(.045,8,i*PI*2/9+.02,2*PI/9-.04),mat,0,-.0013,0)
  wedge.rotation.x=PI/2
 }
 return batch(slice)
}
function petals(p){
 const flower=group(p)
 disk(flower,ochre,0,.003,0,.005,.004)
 for(let i=0;i<6;i++){
  const a=i*PI/3
  egg(flower,i%2?'#db6064':'#fca792',.009*Math.sin(a),0,.009*Math.cos(a),.004,.002,.007).rotation.y=a
 }
 return batch(flower)
}
// Integral of a horizontal plane clipped at the bottom of a tilted cylindrical
// jug. Solve for the pitch that keeps the liquid just at the spout as it drains.
const jugRadius=.055,jugLip=.144,jugBase=.007,jugDepth=.109
function pourSlope(amount){
 const lip=jugLip-jugBase
 let lo=0,hi=35
 for(let i=0;i<16;i++){
  const slope=(lo+hi)/2,d=slope*jugRadius,b=lip-d
  const cut=Math.max(-1,-b/d),t=Math.sqrt(1-cut*cut)
  const depth=(b*(PI/2-Math.asin(cut)-cut*t)+2*d*t*t*t/3)/PI
  if(depth>amount*jugDepth)lo=slope
  else hi=slope
 }
 return (lo+hi)/2
}
function liquidVolume(p){
 // Four independent strips keep the top horizontal even when it intersects
 // the bottom of the jug. Shrink the footprint instead of folding the lid.
 const n=40,geometry=new T.BufferGeometry(),indices=[]
 const position=new T.BufferAttribute(new Float32Array((n+1)*8*3),3)
 geometry.setAttribute('position',position)
 for(let i=0;i<n;i++)for(let j=0;j<4;j++){
  const k=i*8+2*j
  indices.push(k,k+1,k+8,k+1,k+9,k+8)
 }
 geometry.setIndex(indices)
 const shape=mesh(p,geometry,ink('#93532a',{transparent:true,opacity:.89,roughness:.24,side:T.DoubleSide}))
 shape.castShadow=false
 let previousHeight=0,lastSlope=0
 return (name,h,slope)=>{
  shape.material.color.set(book[name].tone)
  shape.visible=h>.001
  if(!shape.visible||h===previousHeight&&slope===lastSlope)return
  previousHeight=h;lastSlope=slope
  const center=Math.min(h,jugLip-jugBase-slope*jugRadius)
  const left=slope?Math.max(-jugRadius,-center/slope):-jugRadius
  for(let i=0;i<=n;i++){
   const x=T.MathUtils.lerp(left,jugRadius,.5-.5*Math.cos(PI*i/n))
   const z=Math.sqrt(Math.max(0,jugRadius*jugRadius-x*x))
   const top=jugBase+Math.max(0,center+slope*x),k=i*8
   position.setXYZ(k,x,top,-z);position.setXYZ(k+1,x,top,z)
   position.setXYZ(k+2,x,top,z);position.setXYZ(k+3,x,jugBase,z)
   position.setXYZ(k+4,x,jugBase,z);position.setXYZ(k+5,x,jugBase,-z)
   position.setXYZ(k+6,x,jugBase,-z);position.setXYZ(k+7,x,top,-z)
  }
  position.needsUpdate=true
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
 }
}
function jar(p){
 const pot=group(p,.023,0,.018,'brewCarafe')
 const glass=ink('#a4d1c4',{transparent:true,opacity:.29,roughness:.2,depthWrite:false,side:T.DoubleSide})
 const shell=pottery(pot,glass,0,0,0,[[0,0],[.063,0],[.069,.011],[.066,.063],[.057,.112],[.053,.132],[.063,.151],[.061,.154],[.052,.151],[.051,.137]])
 shell.castShadow=false
 const lip=mesh(pot,new T.ConeGeometry(.013,.024,8),glass,.061,.147,0)
 lip.rotation.z=-1.29
 rim(pot,bronze,0,.119,0,.056,.005)
 rim(pot,milk,0,.006,0,.064,.003)
 rim(pot,'#d7e6dc',0,.151,0,.061)
 cord(pot,hide,.008,[[-.052,.114,0],[-.098,.1,0],[-.102,.064,0],[-.062,.029,0]])
 for(let i=0;i<5;i++)block(pot,paper,.018,.026+.017*i,.064-i*.0018,i%2?.008:.018,.002,.002)
 const fill=liquidVolume(pot)
 const foam=rim(pot,ink('#f5cf89'),0,0,0,.052,.002)
 const surface=group(pot)
 const tea=repeat(6,()=>petals(surface))
 const ice=repeat(4,()=>block(pot,ink('#def6f6',{transparent:true,opacity:.74,roughness:.17}),0,0,0,.029,.03,.029,.008))
 const bubbles=repeat(18,()=>egg(pot,milk,0,0,0,.0024))
 const hint=steam(pot)
 return {pot,liquid(name,time,amount,heat,iced,soda){
  const h=jugDepth*amount,slope=Math.tan(-pot.rotation.z)
  fill(name,h,slope)
  foam.visible=amount>.021&&slope<.01
  surface.visible=amount>.021
  foam.position.y=.009+h
  const level=x=>jugBase+Math.max(0,Math.min(h,jugLip-jugBase-slope*jugRadius)+slope*x)
  tea.forEach((f,i)=>{
   const a=i*2.4+.19*time
   const x=.037*Math.sin(a),y=level(x)
   f.visible=book[name].steps.includes('flowers')&&y>.013
   f.position.set(x,y+.002*Math.cos(time+i),.037*Math.cos(a))
   f.rotation.set(0,a,-pot.rotation.z,'ZXY')
  })
  ice.forEach((cube,i)=>{
   const x=.028*Math.cos(i*2.39),y=level(x)
   cube.visible=iced>i&&y>.009
   const u=interval(iced,i,i+.97)
   cube.position.set(x,T.MathUtils.lerp(.291,y-.004,u)+.004*Math.sin(time*2+i),.028*Math.sin(i*2.39))
   cube.rotation.set(i+u,.6*u+i*.2,.75*i)
  })
  bubbles.forEach((b,i)=>{
   const x=.047*Math.sin(i*2.33),y=level(x)
   b.visible=soda>0&&y>.01
   b.position.set(x,.007+(y-.007)*((time*.93+.146*i)%1),.047*Math.cos(i*2.33))
  })
  hint(time,0,.151,0,heat*amount)
 }}
}
function kettle(p){
 const base=group(p,-.199,0,.103,'brewKettle')
 disk(base,coal,0,.009,0,.087,.018)
 const ring=rim(base,ink('#cb8a39',{emissive:'#ff5c1e',emissiveIntensity:0}),0,.018,0,.077,.004)
 const pot=group(p,-.199,.018,.103,'brewKettle')
 pottery(pot,jade,0,0,0,[[0,0],[.064,0],[.076,.024],[.072,.084],[.051,.127],[.042,.131],[.037,.129],[.036,.093],[0,.079]])
 const spout=new T.Vector3(.159,.154,0)
 cord(pot,bronze,.008,[[.057,.022,0],[.106,.046,0],[.127,.14,0],spout.toArray()])
 cord(pot,hide,.011,[[-.047,.11,0],[-.117,.111,0],[-.115,.035,0],[-.065,.021,0]])
 const lid=group(pot,0,.131,0)
 disk(lid,bronze,0,0,0,.052,.012,.042)
 egg(lid,walnut,0,.016,0,.017,.011,.017)
 const dial=ink(milk,{map:paint(192,192,g=>{
  g.fillStyle='#fffde8';g.fillRect(0,0,192,192)
  g.translate(96,96);g.rotate(-1.31)
  for(let n=0;n<13;n++){
   g.fillStyle=n<9?coal:rose
   g.fillRect(-3,-84,6,n%3?14:23);g.rotate(2.62/12)
  }
  g.font='bold 44px Georgia';g.rotate(-1.525);g.textAlign='center'
  g.fillStyle=walnut;g.fillText('°C',0,57)
 })})
 mesh(pot,new T.CircleGeometry(.023,36),dial,0,.068,.077)
 mesh(pot,new T.TorusGeometry(.023,.002,6,36),bronze,0,.068,.077)
 const hand=group(pot,0,.068,.079)
 block(hand,rose,0,.008,0,.004,.023,.003)
 const water=disk(pot,'#89c3d1',0,.104,0,.036,.002)
 const grains=steam(pot)
 return {pot,spout,lid,ring,hand,water,grains}
}
function mill(p){
 const box=group(p,-.22,.001,-.115,'brewGrinder')
 block(box,walnut,0,.068,0,.154,.135,.135,.014)
 block(box,ochre,0,.143,0,.167,.017,.149,.005)
 const drawer=group(box,0,.05,0)
 block(drawer,hide,0,0,0,.124,.065,.144,.007)
 block(drawer,ochre,0,0,.071,.124,.064,.017,.005)
 egg(drawer,bronze,0,0,.091,.011)
 pottery(box,bronze,0,.15,0,[[.033,0],[.044,.018],[.061,.079],[.057,.081],[.041,.03],[0,.029]])
 const crank=group(box,0,.241,0)
 disk(box,bronze,0,.213,0,.006,.07)
 block(crank,bronze,-.043,0,0,.102,.009,.014)
 disk(crank,coal,-.088,.017,0,.005,.036)
 egg(crank,walnut,-.088,.039,0,.013,.022,.013)
 const beans=repeat(18,()=>egg(box,'#723b22',0,0,0,.01,.008,.006))
 return {box,drawer,crank,beans}
}
function carafeTools(p){
 const funnel=group(p,.023,0,.018,'brewCarafe')
 disk(funnel,walnut,0,.16,0,.08,.012)
 pottery(funnel,rose,0,0,0,[[0,.16],[.028,.16],[.082,.253],[.077,.257],[.024,.18],[0,.176]])
 pottery(funnel,milk,0,0,0,[[.029,.18],[.082,.269],[.077,.27],[.026,.185],[0,.183]])
 cord(funnel,rose,.007,[[-.072,.24,0],[-.111,.236,0],[-.106,.209,0],[-.049,.191,0]])
 const grounds=disk(funnel,'#4b2d20',0,.234,0,.056,.006)
 const basket=group(p,.023,.152,.018,'brewCarafe')
 disk(basket,'#e2cc9e',0,.009,0,.063,.017,.077)
 rim(basket,bronze,0,.018,0,.075,.004)
 pottery(basket,bronze,0,.014,0,[[.031,0],[.028,.018],[.01,.043],[0,.049]])
 repeat(12,i=>egg(basket,hide,.053*Math.sin(i*2.4),.018,.053*Math.cos(i*2.4),.002,.001,.005))
 block(basket,hide,.119,.009,0,.108,.015,.016,.006)
 const citrusMat=ink('#ff9120')
 const slices=[citrus(p,citrusMat),citrus(p,citrusMat)]
 const knife=group(p,-.199,.103,.069,'brewBoard')
 block(knife,'#d2dbce',0,0,0,.004,.048,.114,.002)
 block(knife,hide,0,.006,.089,.016,.036,.099,.007)
 const soda=group(p,-.214,0,-.077,'brewCarafe')
 pottery(soda,'#44877d',0,0,0,[[0,0],[.046,0],[.05,.012],[.05,.147],[.021,.195],[.018,.241],[.021,.247],[.012,.247],[.012,.226]])
 disk(soda,paper,0,.093,0,.051,.077)
 for(const y of [.061,.127])rim(soda,bronze,0,y,0,.051)
 disk(soda,ochre,0,.097,.052,.025,.005).rotation.x=PI/2
 return {funnel,basket,slices,knife,soda,grounds,citrusMat}
}

// The same local mechanism drives the cabin and the close-up. All moving parts
// derive from one saved fraction, so rewinding the view never repeats a sale.

// A brass single group, calibrated steam wand, milk jug and walnut tamper.
// The group lives on the actual shelf. Viewfinder shares every mesh with it.
function espressoSet(p){
 const machine=group(p,.012,0,-.138,'brewGrinder')
 const body=group(machine)
 const cream=surfacePaint('#feeac7')
 block(body,cream,0,.149,0,.205,.288,.117,.022)
 block(body,jade,0,.132,.06,.173,.216,.007,.003)
 block(body,cream,0,.274,.05,.222,.103,.133,.023)
 block(body,bronze,0,.235,.119,.204,.009,.003,.001)
 for(const x of [-.069,.069]){
  disk(body,bronze,x,.272,.12,.016,.019).rotation.x=PI/2
  disk(body,walnut,x,.272,.13,.012,.014).rotation.x=PI/2
 }
 const dial=ink(milk,{map:paint(128,128,g=>{
  g.fillStyle='#fff5de';g.fillRect(0,0,128,128)
  g.translate(64,64);g.rotate(-2.25)
  for(let i=0;i<=16;i++){
   g.fillStyle=i<5||i>13?rose:jade
   g.fillRect(-2,-60,4,i%2?9:15);g.rotate(4.5/16)
  }
  g.rotate(-2.53);g.font='bold 21px Georgia';g.textAlign='center';g.fillStyle=walnut;g.fillText('bar',0,29)
 })})
 mesh(body,new T.CircleGeometry(.03,36),dial,0,.278,.122)
 mesh(body,new T.TorusGeometry(.031,.002,8,36),bronze,0,.278,.122)
 for(let i=-4;i<=4;i++)block(body,bronze,i*.021,.328,.046,.01,.004,.102,.001)
 batch(body)
 const needle=group(machine,0,.278,.123)
 block(needle,rose,0,.011,0,.003,.025,.002)
 disk(machine,coal,.012,.219,.134,.036,.026)
 const head=group(machine,.012,.201,.139)
 disk(head,bronze,0,0,0,.037,.022)
 for(const x of [-.014,.014])disk(head,bronze,x,-.015,0,.005,.017)
 block(head,walnut,-.072,0,0,.088,.018,.021,.006)
 const wand=group(machine,.089,.2,.104)
 cord(wand,bronze,.007,[[0,0,0],[.018,-.043,.018],[.039,-.053,.059],[.042,-.121,.064]])
 disk(wand,coal,.042,-.106,.064,.009,.025)
 const pitcher=group(p,.161,0,-.031,'brewCarafe')
 pottery(pitcher,'#829c95',0,0,0,[[0,0],[.049,0],[.055,.004],[.048,.119],[.049,.123],[.046,.123],[.045,.118],[.052,.01],[0,.01]])
 cord(pitcher,bronze,.006,[[.049,.099,0],[.078,.094,0],[.07,.042,0],[.05,.034,0]])
 const froth=disk(pitcher,milk,0,.087,0,.046,.003)
 const puff=steam(pitcher)
 const tamper=group(p,.023,.154,.018,'brewGrinder')
 disk(tamper,bronze,0,0,0,.045,.012)
 disk(tamper,walnut,0,.025,0,.019,.044)
 egg(tamper,walnut,0,.046,0,.034,.022,.034)
 const scale=group(p,.216,.011,.078,'brewCup')
 block(scale,jade,0,0,0,.152,.022,.163,.01)
 block(scale,bronze,0,.012,0,.141,.004,.15,.003)
 const dialReadout=paint(128,42,g=>g.clearRect(0,0,128,42))
 const scaleMeter=mesh(scale,new T.PlaneGeometry(.076,.025),ink('#ffffff',{map:dialReadout}),0,.002,.084)
 scaleMeter.rotation.x=-.51
 let readout
 const foamHeart=group(p,.216,.11,.078)
 for(const sign of [-1,1]){
  const lobe=egg(foamHeart,milk,sign*.009,0,0,.013,.001,.023)
  lobe.rotation.y=-sign*.61
 }
 const bubbles=repeat(18,()=>egg(pitcher,milk,0,0,0,.005,.002,.005))
 return {machine,needle,head,wand,pitcher,froth,puff,tamper,scale,foamHeart,bubbles,
  read(text){
   if(text===readout)return
   readout=text
   const g=dialReadout.image.getContext('2d')
   g.fillStyle='#23433b';g.fillRect(0,0,128,42);g.textAlign='center'
   g.font='bold 30px monospace';g.fillStyle='#fceabd';g.fillText(text,64,31)
   dialReadout.needsUpdate=true
  }}
}

function workbench(anchor,data){
 const tools=group(anchor,0,0,0,'brewBoard')
 block(tools,surfacePaint('#d59758',true),0,.009,0,.677,.018,.421,.009)
 const top=group(tools,0,.018,0)
 for(const z of [-.183,.183])block(top,bronze,0,0,z,.609,.001,.004)
 const shadows=[[-.217,-.115,.249,.212],[-.199,.104,.255,.244],[.023,.018,.229,.217],[.213,.084,.209,.201]].map(([x,z,w,d])=>pool(top,x,.001,z,w,d))
 const miller=mill(top),pot=kettle(top),jug=jar(top),gear=espressoSet(top)
 const {slices,knife,soda,grounds,citrusMat,basket,funnel}=carafeTools(top)
 const mug=group(top,.216,0,.078,'brewCup')
 const enamel=surfacePaint('#fff1cd')
 pottery(mug,enamel,0,0,0,[[0,0],[.044,0],[.052,.012],[.059,.108],[.058,.119],[.054,.119],[.051,.019],[0,.018]])
 rim(mug,bronze,0,.118,0,.056,.003)
 rim(mug,jade,0,.024,0,.053,.004)
 cord(mug,enamel,.007,[[.056,.098,0],[.091,.091,0],[.088,.048,0],[.05,.032,0]])
 const label=disk(mug,jade,0,.069,.057,.022,.003)
 label.rotation.x=PI/2
 const leaf=egg(mug,paper,0,.069,.061,.007,.014,.002);leaf.rotation.z=-.62
 const drink=disk(mug,ink('#64361d',{roughness:.17}),0,0,0,.052,.003)
 const ice=repeat(4,()=>block(mug,ink('#e5f5ff',{opacity:.75,transparent:true}),0,.1,0,.024,.024,.024,.006))
 const garnish=petals(mug),vapour=steam(mug)
 const bowl=group(top,.219,0,-.117,'brewBoard')
 pottery(bowl,enamel,0,0,0,[[0,0],[.04,0],[.053,.013],[.062,.039],[.065,.05],[.061,.05],[.052,.022],[.035,.007],[0,.007]])
 rim(bowl,jade,0,.048,0,.064,.002)
 const rawBeans=repeat(18,i=>{
  const r=.042*Math.sqrt(i/18)
  return egg(bowl,'#6b3e27',r*Math.cos(i*2.39),.033+i%3*.003,r*Math.sin(i*2.39),.011,.007,.008)
 })
 const rawFlowers=repeat(5,i=>{
  const flower=petals(bowl)
  flower.position.set(.031*Math.sin(i*2.4),.032+i%2*.011,.029*Math.cos(i*2.4))
  return flower
 })
 const dry=repeat(5,()=>petals(top))
 const dust=repeat(13,()=>egg(top,'#643620',0,0,0,.0035))
 const fresh=drip(top),dark=drip(top)
 const waterBlue='#bde9ee',sunJuice='#ffb534'
 const end=new T.Vector3(),nozzle=new T.Vector3()
 const initial=new T.Vector3(-.199,.018,.103),sink=new T.Vector3(.674,-.017,-.066)
 const tap=new T.Vector3(.674,.242,-.066)
 const temp=new T.Vector3()
 return {tools,pose(name,index,u,time,stage){
  const recipe=book[name],action=recipe.steps[index]
  const q=id=>{
   const j=recipe.steps.indexOf(id)
   return j===-1||j>index?0:j<index?1:u
  }
  const upgrades=data.upgrades||{}
  const espresso=recipe.steps.includes('extract'),fruity=recipe.steps.includes('slice')
  const filter=name==='手冲咖啡',coffee=filter||espresso,tea=recipe.kind==='tea'||recipe.kind==='cold',lemon=recipe.kind==='soda'
  const kettleNeeded=recipe.steps.includes('water')&&(!fruity||q('strain')>=.94)
  const boiling=q('heat'),serve=q('serve'),dose=stage?.prepped&&action==='heat'?1:q('filter')
  const pour=filter?.32*q('bloom')+.68*q('brew'):q('infuse'),flow=interval(pour,.23,.738)
  const fill=recipe.kind==='latte'?.45*q('extract')+.55*q('art'):
    lemon?.22*q('press')+(espresso?.55:.78)*q('soda')+.23*q('layer'):
    fruity&&hot(name)?.34*q('press')+.66*flow:hot(name)?flow:q('press')
  const done=clamp((stage?.readings?.serve??(100*serve))/100)
  const temperature=action==='heat'?22+Math.round((tea?76:79)*boiling):stage?.readings?.heat??(tea?85:92)
  const loading=q('load')+q('flowers')+q('roast')+q('cinnamon'),moved=bell(loading,.286,.708)
  const pourHeight=coffee?.348:.264
  bowl.visible=coffee||tea
  bowl.position.set(.219-(coffee?.382:.139)*moved,pourHeight*bell(loading,.204,.82),-.117+(coffee?0:.135)*moved)
  bowl.rotation.z=1.32*bell(loading,.372,.649)
  rawBeans.forEach((b,i)=>b.visible=coffee&&loading<.298+.018*i)
  rawFlowers.forEach((b,i)=>b.visible=tea&&loading<.298+.068*i)
  miller.box.visible=coffee&&(!lemon||q('soda')>=.99)
  miller.crank.rotation.y=-q('grind')*6*PI
  miller.beans.forEach((bean,k)=>{
   const drop=interval(q('load'),.298+k*.018,.495+k*.018),r=.041*Math.sqrt((k+.5)/18)
   const a=k*2.399+q('grind')*11
   bean.visible=drop>.002&&q('grind')<(k+1)/18
   bean.position.set(r*Math.cos(a),.308-.09*drop-.022*q('grind')+.007*Math.sin(a),r*Math.sin(a))
   bean.rotation.set(.044*k,a,.15*k)
  })
  const shift=bell(dose,.41,.67)
  miller.drawer.position.set(.181*shift,.05+.272*shift,.131*bell(dose,.12,.91))
  miller.drawer.rotation.z=-1.12*bell(dose,.48,.61)
  dust.forEach((bean,i)=>{
   const a=interval(dose,.38+i*.009,.53+i*.01)
   bean.visible=coffee&&a>.001&&a<.999
   bean.position.set(-.021+.036*a,.324-.079*a,.017+.019*Math.sin(i*2))
  })
  grounds.visible=dose>.49
  funnel.visible=filter&&serve<.1&&pour<.97
  funnel.position.y=.065*interval(pour,.865,.97)
  const bloom=q('flowers')+q('roast')+q('cinnamon')
  dry.forEach((f,i)=>{
   const a=interval(bloom,.298+i*.068,.56+i*.068)
   f.visible=tea&&a>.001&&flow<.07
   f.position.set(.023+.027*Math.sin(i*3),.216-.20*a,.018+.025*Math.cos(i*2))
   f.rotation.y=i*.477+3*a
  })
  // The arc clears the filter and the edge of the sink in both directions.
  const water=q('water'),fetch=bell(water,.295,.705)
  const raised=bell(water,.121,.876)*(1-bell(water,.285,.716))
  pot.pot.visible=kettleNeeded
  pot.ring.parent.visible=kettleNeeded
  pot.pot.position.lerpVectors(initial,sink,fetch)
  pot.pot.position.y+=.289*raised
  pot.pot.position.z+=.09*raised
  pot.lid.position.y=.131+bell(water,.279,.713)*.025
  pot.lid.position.x=-.116*bell(water,.279,.713)
  pot.water.visible=water>.298
  pot.water.position.y=.081+.039*interval(water,.294,.697)
  pot.ring.material.emissiveIntensity=1.5*bell(boiling,.131,.79)
  pot.hand.rotation.z=1.23-2.47*boiling
  const lean=bell(pour,.241,.722)
  const spiral=coffee?.027*bell(pour,.291,.691):0
  pot.pot.rotation.z=-.864*lean
  pot.pot.position.x+=.005*lean+spiral*Math.cos(flow*4*PI)
  pot.pot.position.y+=(coffee?.357:.263)*bell(pour,.215,.755)
  pot.pot.position.z-=.085*lean-spiral*Math.sin(flow*4*PI)
  pot.grains(time,-.019,.161,.007,boiling*(1-pour))
  const pressed=q('press'),slice=q('slice'),strain=q('strain'),iced=portions('ice',stage?.mods)*q('ice'),fizz=q('soda')
  shadows[0].visible=coffee||lemon&&fizz<.1
  shadows[1].visible=hot(name)||pressed<.594
  shadows[2].visible=serve<.066||serve>.956
  citrusMat.color.set(lemon?'#f3ca30':'#ff9622')
  knife.visible=fruity&&slice>.001&&slice<.999
  knife.position.y=.225-.166*bell(slice,.641,.716)
  knife.position.z=.076-.031*Math.sin(PI*slice)
  slices.forEach((half,i)=>{
   const dir=i?1:-1
   const divided=interval(slice,.38,.791)
   const press=interval(pressed,i*.5,(i+1)*.5)
   const moving=bell(press,.288,.805),grip=bell(press,.402,.737)
   half.visible=fruity&&press<.951
   half.position.set(T.MathUtils.lerp(-.195+dir*.05*divided,.023,moving),.052+.263*bell(press,.211,.788)-.098*grip,.069-.051*moving)
   half.rotation.z=dir*(-PI/2+2.38*divided)*(1-moving)
   half.rotation.y=press*PI*6
   half.scale.y=1-.34*grip
  })
  basket.visible=fruity&&strain<.96
  basket.position.y=.152+.148*interval(strain,0,.61)
  basket.position.x=.023+.152*interval(strain,.675,1)
  soda.visible=lemon&&fizz<.99
  const tip=bell(fizz,.312,.712)
  soda.position.set(-.221-.025*tip,.004+.292*bell(fizz,.22,.781),-.085+.109*tip)
  soda.rotation.z=-1.826*tip
  const tilt=bell(serve,.16,.92)
  jug.pot.rotation.z=tilt?-Math.atan(pourSlope(1-done))*tilt:0
  nozzle.set(.068,.152,0).applyQuaternion(jug.pot.quaternion)
  jug.pot.position.set(.023+(.193-nozzle.x)*tilt,(.246-nozzle.y)*bell(serve,.224,.773),.018+.06*tilt)
  const pouredIce=ice.reduce((count,_,i)=>count+Number(iced>i&&done>.39+i*.092),0)
  jug.liquid(name,time,fill*(1-done),hot(name)?1:0,iced-pouredIce,fizz)
  ice.forEach((cube,i)=>{
   cube.visible=i<pouredIce
   cube.position.set(.024*Math.cos(i*2.36),.035+.078*done,.023*Math.sin(i*2.36))
   cube.rotation.set(.721*i,.42,i)
  })
  garnish.visible=tea&&done>.579
  garnish.position.set(.011,.024+.086*done,.013)
  drink.visible=done>.006
  drink.material.color.set(recipe.tone)
  drink.position.y=.021+.086*done
  vapour(time,.006,.118,0,hot(name)?done:0)
  // Join streams to the spout's transformed coordinate rather than a fixed sprite.
  fresh(null,null,0)
  dark(null,null,0)
  if(action==='water'){
   end.copy(pot.pot.position);end.y+=.106
   fresh(tap,end,.006*bell(interval(water,.293,.71)),waterBlue)
  }else if(action==='brew'||action==='infuse'||action==='bloom'){
   nozzle.copy(pot.spout).applyQuaternion(pot.pot.quaternion).add(pot.pot.position)
   end.set(nozzle.x+.006,coffee?.238:.02+.104*flow,nozzle.z)
   fresh(nozzle,end,.0042*bell(flow,.079,.89),waterBlue)
   if(coffee)dark(temp.set(.023,.166,.018),end.set(.023,.02+.104*flow,.018),.0032*bell(flow,.264,.907),recipe.tone)
  }else if(action==='soda'){
   nozzle.set(0,.247,0).applyQuaternion(soda.quaternion).add(soda.position)
   fresh(nozzle,end.set(.023,.027+fill*.096,.018),.005*bell(interval(fizz,.307,.718)),waterBlue)
  }else if(action==='press'||action==='strain'){
   const j=action==='press'?bell(pressed*2%1,.381,.743):bell(strain)
   dark(nozzle.copy(basket.position),end.set(.023,.021+.105*fill,.018),.004*j,lemon?'#f4d762':sunJuice)
  }else if(action==='serve'){
   nozzle.set(.068,.152,0).applyQuaternion(jug.pot.quaternion).add(jug.pot.position)
   dark(nozzle,end.set(.216,.038+.077*done,.078),.006*bell(done,.063,.911),recipe.tone)
  }

  const {machine,needle,head,wand,pitcher,froth,puff,tamper,scale,foamHeart,bubbles}=gear
  const tamp=q('tamp'),extract=q('extract'),steamed=q('steam'),art=q('art')
  scale.visible=!!upgrades.scale
  mug.position.y=scale.visible?.025:0
  if(scale.visible)gear.read(Math.round(260*done)+' g')
  machine.visible=upgrades.coffee>=2||espresso
  machine.scale.x=upgrades.coffee>=3?1:.84
  machine.position.z=espresso?-.138:-.176
  head.visible=espresso
  head.rotation.y=PI*(1-tamp)*.41
  needle.rotation.z=1.94-(action==='tamp'?tamp*3.12:4.05*bell(extract,.38,.83))
  tamper.visible=action==='tamp'
  tamper.position.y=.324-.156*tamp
  pitcher.visible=recipe.kind==='latte'&&q('milk')>.001&&serve<.2
  pitcher.position.set(.161-.069*bell(art),.235*bell(art),-.031+.078*bell(art))
  pitcher.rotation.z=1.021*bell(art)
  wand.visible=recipe.kind==='latte'&&art<.1
  wand.position.y=.2-.033*steamed-(stage?.deep ? .024 : 0)
  froth.position.y=.023+.037*q('milk')+.036*steamed
  froth.visible=art<.73
  bubbles.forEach((b,i)=>{
   b.visible=froth.visible&&steamed>i/24
   b.position.set(.032*Math.sin(i*2.4),froth.position.y+.002*Math.cos(time*5+i),.032*Math.cos(i*2.4))
  })
  puff(time,0,.121,0,steamed*(1-art))
  foamHeart.visible=art>.67&&done>.7
  foamHeart.position.y=drink.position.y+mug.position.y+.0023
  if(action==='extract'){
   for(const x of [-.014,.014]){
    const flow=x<0?fresh:dark
    flow(nozzle.set(.024+x,.18,.001),end.set(.024+x,.016+fill*.108,.001),.003*bell(extract,.13,.92),extract>.5?'#b77428':'#5d2410')
   }
  }else if(action==='milk'){
   fresh(nozzle.set(.143,.208,.03),end.set(.15,.03+.05*q('milk'),-.026),.0045*bell(q('milk')),'#fff1c7')
  }else if(action==='art'){
   nozzle.set(-.044,.121,0).applyQuaternion(pitcher.quaternion).add(pitcher.position)
   fresh(nozzle,end.set(.024+.022*Math.sin(art*16),.094,.018),.004*bell(art,.31,.72),milk)
  }else if(action==='layer'){
   dark(nozzle.set(.022,.188,.011),end.set(.022,.016+fill*.108,.011),.0029*bell(q('layer')),'#541f09')
  }

  return {temperature,fetch,flow,fill,done,action}
 }}
}


// Share geometry and materials with the play scene. Only local transforms need
// copying, and the secondary renderer never draws with the cupboard closed.
function viewfinder(source){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6))
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.09
 const cam=new T.PerspectiveCamera(34,2,.012,12)
 const scene=new T.Scene()
 scene.background=new T.Color('#b4d4c2')
 const display=source.clone(true)
 scene.add(display)
 const original=[],copies=[]
 source.traverse(o=>original.push(o));display.traverse(o=>copies.push(o))
 const sun=new T.DirectionalLight('#fff0c8',2.36)
 sun.position.set(1.3,2.9,1.6)
 const bounce=new T.DirectionalLight('#ffddbc',.86)
 bounce.position.set(-3,2,-1)
 scene.add(sun,bounce,new T.HemisphereLight(0xfff9ea,0xb7875e,1.8))
 const set=group(scene)
 block(set,'#f2dfc1',0,-.061,0,2.76,.113,1.205,.025)
 block(set,'#b66c3d',0,-.153,0,2.744,.138,1.192,.012)
 for(let i=0;i<10;i++){
  const x=-1.044+i*.24
  block(set,i%2?'#59978c':'#528b81',x,.346,-.51,.237,.737,.049,.006)
 }
 for(let i=0;i<4;i++)block(set,i%2?'#d7984c':'#b26d35',.005,.071+i*.021,-.452,2.4,.021,.043,.004)
 // Basin and curved brass faucet in the same local coordinates as the cabin.
 block(set,'#778e86',.674,-.004,-.056,.509,.014,.413,.005)
 for(let i=0;i<2;i++)block(set,bronze,.674,.002,-.056+(i-.5)*.401,.521,.018,.016,.007)
 for(let i=0;i<2;i++)block(set,bronze,.674+(i-.5)*.502,.002,-.056,.019,.018,.395,.007)
 cord(set,bronze,.019,[[.674,0,-.303],[.674,.278,-.303],[.674,.381,-.244],[.674,.389,-.137],[.674,.26,-.066]])
 for(let i=0;i<3;i++){
  const x=-.732+i*.122
  disk(set,[jade,rose,'#c68145'][i],x,.101,-.242,.052,.212-.03*i)
  disk(set,bronze,x,.206-.015*i,-.242,.055,.018)
  block(set,milk,x,.104,-.191,.067,.071,.007,.001)
 }
 batch(set)
 pool(scene,.018,-.001,.024,1.208,.693,.7)
 let w=0,h=0
 const canvas=renderer.domElement
 const eye=new T.Vector3(),target=new T.Vector3(),focus=new T.Vector3()
 function draw(action,name,progress,snap=false){
  if(!canvas.isConnected)return
  const width=canvas.clientWidth,height=canvas.clientHeight
  if(!width||!height)return
  if(width!==w||height!==h){
   w=width;h=height;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()
  }
  for(let i=0;i<copies.length;i++){
   const a=original[i],b=copies[i]
   b.position.copy(a.position);b.quaternion.copy(a.quaternion);b.scale.copy(a.scale);b.visible=a.visible
  }
  const framing={
   load:[-.016,.192,.93],grind:[-.17,.215,.729],filter:[-.056,.217,.868],
   flowers:[.021,.161,.696],heat:[-.135,.116,.737],brew:[-.061,.27,1.075],infuse:[-.047,.231,.958],
   slice:[-.133,.125,.592],press:[-.051,.149,.806],strain:[.039,.135,.738],
   ice:[.046,.151,.633],soda:[-.074,.221,.946],serve:[.098,.181,.811],ready:[.17,.119,.531],
   water:[-.036+.624*progress,.186,.979],bloom:[-.038,.233,1.042],
   tamp:[.021,.214,.69],extract:[.021,.188,.71],milk:[.112,.136,.681],steam:[.123,.139,.656],
   art:[.076,.171,.821],layer:[.006,.139,.644],chill:[.054,.13,.71]
  }
  const [x,y,d]=framing[action]||[0,.15,.85]
  const distance=d*Math.max(1,1.38/cam.aspect)
  const turn=['grind','slice','art','ready'].includes(action)
  const heightFactor=turn?.833:.482
  target.set(x,y,.01)
  focus.lerp(target,snap?1:.34)
  target.set(x+.119*distance,y+heightFactor*distance,.011+Math.sqrt(1-heightFactor**2)*distance)
  eye.lerp(target,snap?1:.34)
  cam.position.copy(eye);cam.lookAt(focus)
  renderer.render(scene,cam)
 }
 return {canvas,draw}
}

function sketch(name){
 const brown=book[name].accent,shade=book[name].tone
 const isHot=hot(name)
 const leaf=book[name].kind==='tea'
 const citrus=book[name].kind==='soda'
 const icon=document.createElementNS('http://www.w3.org/2000/svg','svg')
 icon.setAttribute('aria-hidden','true')
 icon.setAttribute('viewBox','0 0 140 108')
 const steamPaths=repeat(3,i=>`<path d="M${48+14*i} 26 q-6 -7 0 -12 q5 -5 2 -10" stroke="${brown}" stroke-width="2" fill="none" stroke-linecap="round" opacity=".68"/>`).join('')
 const coffee=`<g stroke="#75442c" fill="#a46138" stroke-width="2"><ellipse cx="17" cy="84" rx="9" ry="5" transform="rotate(-36 17 84)"/><path d="M10 88 q6 1 14 -8"/><ellipse cx="36" cy="93" rx="8" ry="5"/><path d="M30 92l11 2"/></g>`
 const petals=repeat(6,i=>`<ellipse cx="32" cy="77" rx="4.5" ry="8" transform="rotate(${i*60} 32 85)" fill="#e3848a" stroke="${brown}" stroke-width="1.1"/>`).join('')
 const fruit=`<circle cx="32" cy="77" r="19" fill="#fff5c4" stroke="${brown}" stroke-width="2"/>${repeat(8,i=>`<path d="M32 77 l-13 -6 A14 14 0 0 1 26 64Z" transform="rotate(${i*45} 32 77)" fill="${shade}"/>`).join('')}<path d="M31 58 Q29 39 10 44 Q15 57 31 58" fill="#668447"/>`
 icon.innerHTML=`<ellipse cx="69" cy="90" rx="59" ry="10" fill="#915622" opacity=".15"/>`+(isHot?
  `<ellipse cx="67" cy="84" rx="46" ry="9" stroke="${brown}" stroke-width="2" fill="#ffecc1"/>
  <path d="M94 48 c38 -16 26 30 -7 22" stroke="${brown}" stroke-width="8" fill="none"/><path d="M94 48 c38 -16 26 30 -7 22" stroke="#fff8e2" stroke-width="4" fill="none"/>
  <path d="M25 39 Q30 103 81 82 Q101 75 102 39Z" fill="${leaf?'#ffe5e2':'#589481'}" stroke="${brown}" stroke-width="2"/>
  <ellipse cx="63.5" cy="39" rx="38.5" ry="11.5" fill="#fff7e4" stroke="${brown}" stroke-width="2"/>
  <ellipse cx="63.5" cy="41" rx="34" ry="7" fill="${shade}"/>
  <path d="M49 39q8 -5 19 0" stroke="#ffefc6" fill="none" stroke-linecap="round" stroke-width="2"/>
  <path d="M62 75 Q44 69 43 55 Q58 54 62 75 M62 75 Q64 52 81 58 Q80 71 62 75" fill="#fff2c3"/>
  ${steamPaths}${leaf?petals+'<circle cx="32" cy="85" r="5" fill="#f2bf52"/>':coffee}`:
  `<path d="M42 24 L49 87 Q72 94 96 87 L103 24Z" fill="#fffaf0" stroke="${brown}" stroke-width="2"/><path d="M46 35 L52 84 Q72 89 93 84 L99 35Z" fill="${shade}"/>
   <ellipse cx="72.5" cy="24" rx="30" ry="6" fill="#fffaee" stroke="${brown}" stroke-width="2"/>
   <ellipse cx="72.5" cy="35" rx="27" ry="4" fill="${shade}"/>
   <path d="M79 61 L91 13 110 8" stroke="${brown}" stroke-width="4" fill="none"/>
   ${citrus?'<g fill="#fffff2"><circle cx="69" cy="63" r="3"/><circle cx="61" cy="45" r="4"/><circle cx="83" cy="49" r="3"/><circle cx="87" cy="71" r="2"/><circle cx="70" cy="34" r="2"/></g>':''}
   <path d="M53 33l3 28" stroke="#fff6dd" stroke-width="3" stroke-linecap="round"/>${fruit}`)
 return icon
}
function tag(p,name,cls,text){
 const el=document.createElement(name)
 if(cls)el.className=cls
 if(text)el.textContent=text
 p.append(el)
 return el
}
function button(p,cls,text,onclick){
 const el=tag(p,'button',cls,text)
 el.type='button';el.onclick=onclick
 return el
}
const gestureText={wait:'静候三秒',trace:'沿心形注奶',down:'向下滑动',right:'向右滑动',turn:'沿圆圈转动',up:'向上滑动'}
const glyph={wait:'◷',trace:'♡',down:'↓',right:'→',turn:'⟳',up:'↑'}
const clock=()=>performance.now()*.001

export function drinks({rv,refs={},menu,audio,save,event,data}){
 let anchor=rv.getObjectByName('kitchen-brew-station')
 if(!anchor){
  anchor=group(rv,-1.1,.89,-.99,'brewBoard')
  anchor.rotation.y=PI/2
 }
 const bench=workbench(anchor,data)
 const mug=rv.getObjectByName('window-mug')
 const liquid=mug?.getObjectByName('drink-surface')
 let display=null,screen=null,choice=null,motion=null,frame=0,gesture=null
 let visual=null,needSnap=true,previousCup,timing=null
 const have=name=>drinkCount(data,name)
 const nextStage=()=>({step:0,progress:0,marks:[],readings:{},mods:[]})
 const cleanup=()=>data.upgrades?.sink?['高压冲洗并擦净']:['倒进废水槽','冲洗器具','擦干台面']
 function restore(){
  data.drinks??={}
  if(!data.brew?.stages)data.brew={active:null,stages:{}}
  const {stages}=data.brew
  // Map pre-precision saves by action, because the hand-pour sequence changed.
  const old={
   手冲咖啡:['load','grind','filter','water','heat','brew','serve'],
   花茶:['flowers','water','heat','infuse','serve'],
   果汁:['slice','press','strain','serve'],
   柠檬汽水:['slice','press','ice','soda','serve']
  }
  for(const [name,s] of Object.entries(stages)){
   if(!Object.hasOwn(book,name)||!Number.isInteger(s?.step)||s.step<0||s.step>=book[name].steps.length){
    delete stages[name]
   }else if(!s.marks){
    const prior=old[name]?.[s.step]
    stages[name]={...nextStage(),step:Math.max(0,book[name].steps.indexOf(prior==='filter'?'water':prior))}
   }else s.progress=Number.isFinite(s.progress)?clamp(s.progress):0
  }
  if(!Object.hasOwn(stages,data.brew.active))data.brew.active=null
  const mess=data.brew.spill
  if(mess){
   if(!Object.hasOwn(stages,mess.name))data.brew.spill=null
   else mess.step=Math.min(mess.step||0,cleanup().length-1)
  }
 }
 function reflectCup(){
  const key=Object.hasOwn(book,data.mugDrink)?data.mugDrink:null
  if(key===previousCup)return
  if(liquid){
   liquid.visible=!!key
   if(key)liquid.material.color.set(book[key].tone)
  }
  if(mug)mug.userData.warm=!!key&&hot(key)
  previousCup=key
 }
 function sound(kind){
  if(!audio?.masterEnabled)return
  if(kind==='clack'||kind==='ready')return audio.playSfx(kind==='ready'?'chime':'clack')
  // A short filtered noise envelope for grinding, hissing and liquid flow.
  const ctx=audio.ctx
  if(!ctx||ctx.state!=='running')return
  const coarse=kind==='grind'||kind==='press',time=ctx.currentTime
  const length=coarse?.69:.8
  const samples=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*length),ctx.sampleRate)
  const data=samples.getChannelData(0)
  for(let i=0;i<data.length;i++){
   const t=i/ctx.sampleRate
   data[i]=(Math.random()*2-1)*(coarse?.47+.35*Math.sin(t*41):.68+.3*Math.sin(t*17))
  }
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
  source.buffer=samples;source.connect(filter);filter.connect(gain);gain.connect(ctx.destination)
  filter.type='bandpass';filter.frequency.setValueAtTime(coarse?530:kind==='heat'?3800:1120,time)
  filter.frequency.exponentialRampToValueAtTime(coarse?330:kind==='heat'?6800:2020,time+length)
  filter.Q.value=coarse?.95:2.6
  gain.gain.setValueAtTime(0,time);gain.gain.linearRampToValueAtTime(.154,time+.072)
  gain.gain.linearRampToValueAtTime(0,time+length)
  source.start()
 }
 function restingPose(time){
  reflectCup()
  const key=data.brew?.active
  const state=data.brew?.stages?.[key]
  if(state)bench.pose(key,state.step,state.progress,time,state)
  else if(Object.hasOwn(book,data.lastDrink))bench.pose(data.lastDrink,book[data.lastDrink].steps.length,1,time,data.lastCup)
  else bench.pose('手冲咖啡',0,0,time)
 }
 function closed(){return !screen?.node?.isConnected||!screen.dialog.open}
 function clear(){
  if(frame)cancelAnimationFrame(frame)
  document.removeEventListener('visibilitychange',pauseInBackground)
  frame=0;gesture=null;motion=null;visual=null;screen=null;timing=null
 }
 function pauseInBackground(){
  // A hidden tab may receive no animation frames for minutes. Freeze the last
  // visible reading instead of applying the whole gap to the kettle on return.
  if(document.hidden&&(timing||gesture))pause()
 }
 function header(node,dialog,caption,title){
  const row=tag(node,'header','brew-top')
  const copy=tag(row,'div')
  tag(copy,'span','brew-kicker',caption)
  tag(copy,'h3','',title)
  const close=button(row,'brew-close','合上',()=>{dialog.close();save()})
  close.setAttribute('aria-label','合上')
 }
 function mount(title,build){
  clear()
  menu(title,'',[],dialog=>{
   const node=tag(dialog,'section','brew-work')
   screen={node,dialog}
   build(node,dialog)
  })
 }
 function returnToWindow(){
  const order=refs.stallOrder
  if(!order){recipes();return}
  clear()
  order.open()
 }
 function orderText(){
  const guest=refs.stallOrder
  return guest?[guest.name+'想喝'+guest.preference,...guest.mods||[]].join(' · '):''
 }
 function mode(row){
  const flip=button(row,'brew-mode','',()=>{
   data.relaxed=!data.relaxed
   pause()
   update()
   if(screen.track)syncControls()
   save()
  })
  const update=()=>{
   flip.textContent=data.relaxed?'轻松慢享':'标准手感'
   flip.setAttribute('aria-pressed',String(!!data.relaxed))
   flip.title='切换难度。轻松慢享会放宽绿区、放慢升温和倾倒，免除串味。'
  }
  update()
 }
 function recipes(){
  restore()
  choice=null
  data.brew.active=null
  save()
  mount('车载饮品铺',(node,dialog)=>{
   const guest=refs.stallOrder
   header(node,dialog,'慢旅房车　 /　厨房',orderText()||'今天做点什么？')
   const toolbar=tag(node,'div','brew-tools')
   if(guest)button(toolbar,'brew-link','‹ 返回摊位',returnToWindow)
   else tag(toolbar,'span','','咖啡台 Lv.'+(data.upgrades?.coffee||1)+'　·　果茶吧 Lv.'+(data.upgrades?.ice?3:data.upgrades?.tea||1))
   mode(toolbar)
   const mess=data.brew.spill
   if(mess)button(node,'brew-spill','上次的'+mess.name+'还要清理　› '+cleanup()[mess.step],()=>start(mess.name))
   const row=tag(node,'div','brew-recipes')
   const available=Object.keys(book).filter(name=>learned(data,name)||data.brew.stages[name])
   available.sort((a,b)=>rank(a)-rank(b))
   function rank(name){return guest?.preference===name?-2:data.brew.stages[name]?-1:needsEquipment(data,name)?1:0}
   for(const name of available){
    const recipe=book[name],locked=needsEquipment(data,name)
    const entry=button(row,'brew-pick','',()=>start(name))
    entry.style.setProperty('--brew-accent',recipe.accent)
    entry.setAttribute('aria-label',name)
    entry.disabled=!!locked
    if(guest?.preference===name)entry.classList.add('brew-wanted')
    entry.append(sketch(name))
    const copy=tag(entry,'div','brew-pick-copy')
    tag(copy,'strong','',recipe.title)
    tag(copy,'span','',recipe.note)
    const pending=data.brew.stages[name]
    const label=locked?'需要'+locked:pending?'继续 · '+steps[recipe.steps[pending.step]][0]:
     '备货 '+have(name)+' 杯'
    const price='A 级标准价 '+salePrice(data,name,'A')+' 旅币'
    tag(copy,'b','',price).append(document.createElement('br'),label)
    entry.setAttribute('aria-description',price+'，'+label)
   }
   const next=Object.keys(book).filter(k=>book[k].chapter===data.chapter&&!learned(data,k))
   if(next.length)tag(node,'div','brew-next','和镇上旅人聊聊天，学做'+next.map(k=>book[k].title).join('、')+'。')
   tag(node,'div','brew-bottom','原料随时补充。做好后放进保温箱，停车就能摆摊。')
  })
 }
 const stage=()=>data.brew?.stages[choice]
 const current=()=>book[choice]?.steps[stage()?.step]
 const requiresWash=()=>!data.relaxed&&data.chapter>0&&data.brew.residue&&data.brew.residue!==choice
 function start(name){
  restore()
  name=data.brew.spill?.name||name
  if(!Object.hasOwn(book,name)||(!data.brew.spill&&needsEquipment(data,name)))return recipes()
  choice=data.brew.active=name
  data.brew.stages[name]??=nextStage()
  save()
  mount(name,(node,dialog)=>{
   const recipe=book[name]
   node.style.setProperty('--brew-accent',recipe.accent)
   header(node,dialog,orderText()||('车载饮品铺　 /　'+(hot(name)?'热饮':'冷饮')),recipe.title)
   const bar=tag(node,'div','brew-track')
   screen.track=recipe.steps.map(id=>{
    const tab=tag(bar,'div','brew-tab')
    tag(tab,'i');tag(tab,'span','',steps[id][0])
    return tab
   })
   const viewer=screen.viewer=tag(node,'div','brew-view')
   if(!display){
    try{display=viewfinder(bench.tools)}
    catch(e){console.warn('Kitchen preview unavailable',e)}
   }
   if(display)viewer.append(display.canvas)
   else viewer.append(sketch(name))
   screen.meter=tag(viewer,'div','brew-meter')
   screen.indicator=tag(viewer,'div','brew-indicator')
   screen.target=tag(viewer,'div','brew-target')
   screen.target.innerHTML='<svg aria-hidden="true" viewBox="0 0 120 120"><path d="M60 105 C50 93 7 66 9 37 C10 11 43 1 60 28 C77 1 110 11 111 37 C113 66 70 93 60 105Z"/></svg>'
   screen.gauge=tag(viewer,'div','brew-gauge')
   screen.good=tag(screen.gauge,'i','good')
   screen.sweet=tag(screen.gauge,'i','sweet')
   screen.needle=tag(screen.gauge,'b')
   screen.setup=tag(node,'div','brew-options')
   const controls=tag(node,'div','brew-controls')
   const guide=tag(controls,'div','brew-guidance')
   guide.setAttribute('aria-live','polite')
   screen.title=tag(guide,'strong')
   screen.detail=tag(guide,'span')
   const buttons=tag(controls,'div','brew-buttons')
   screen.secondary=tag(buttons,'div','brew-aside')
   screen.button=button(buttons,'brew-advance','',activate)
   if(refs.stallOrder)screen.orders=button(buttons,'brew-orders','返回摊位',returnToWindow)
   const progress=tag(node,'div','brew-progress')
   screen.percent=tag(progress,'i')
   const footer=tag(node,'div','brew-foot')
   button(footer,'brew-link','‹ 换一款',recipes)
   screen.note=tag(footer,'span')
   mode(footer)
   setupInputs(node,viewer)
   needSnap=true
   syncControls()
  })
  frame=requestAnimationFrame(draw)
 }
 function setupInputs(node,viewer){
  const btn=screen.button
  document.addEventListener('visibilitychange',pauseInBackground)
  let suppress=false,buttonId
  btn.onclick=e=>{
   if(suppress&&e.detail){suppress=false;return}
   activate()
  }
  btn.addEventListener('pointerdown',e=>{
   suppress=false
   if(!screen?.measure||e.button!==0)return
   suppress=true
   if(timing){finish();return}
   btn.setPointerCapture(e.pointerId)
   buttonId=e.pointerId
   begin()
  })
  btn.addEventListener('pointerup',e=>{
   if(buttonId===e.pointerId&&timing&&clock()-timing.start>.22)finish()
   buttonId=null
  })
  btn.addEventListener('pointercancel',()=>{buttonId=null;pause()})
  node.addEventListener('keydown',e=>{
   if(e.code==='Space'&&!e.target.matches('button,select,input')){
    e.preventDefault()
    if(!e.repeat)activate()
   }
  })
  viewer.addEventListener('contextmenu',e=>{e.preventDefault();pause(true)})
  viewer.addEventListener('pointerdown',e=>{
   if(e.button!==0||!stage()||data.brew.spill||requiresWash())return
   if(timing){if(!timing.wait)finish();return}
   const dir=steps[current()][2]
   if(dir==='wait'){activate();return}
   motion=null
   viewer.setPointerCapture(e.pointerId)
   const rect=screen.target.getBoundingClientRect()
   const x=e.clientX,y=e.clientY,cx=rect.x+rect.width/2,cy=rect.y+rect.height/2
   gesture={id:e.pointerId,x,y,distance:0,start:clock(),dir,cx,cy,r:rect.width/2,
    angle:Math.atan2(y-cy,x-cx),reversed:0,trace:0,drift:0}
   viewer.classList.add('is-working')
   if(screen.measure&&!['turn','trace'].includes(dir))begin()
  })
  viewer.addEventListener('pointermove',e=>{
   if(gesture?.id!==e.pointerId||timing||!stage())return
   const s=stage(),g=gesture
   const dx=e.clientX-g.x,dy=e.clientY-g.y
   g.x=e.clientX;g.y=e.clientY
   g.distance+=Math.hypot(dx,dy)
   if(g.dir==='turn'){
    const x=g.x-g.cx,y=g.y-g.cy,r=Math.hypot(x,y)/g.r
    const angle=Math.atan2(y,x),delta=angle-g.angle
    const d=Math.atan2(Math.sin(delta),Math.cos(delta))
    g.angle=angle
    if(r<.27||r>1.75||Math.abs(d)>1.1)return
    if(Math.abs(d)>.02)g.sign??=Math.sign(d)
    if(r<.5||r>1.38||g.sign*d<0)g.drift+=Math.abs(d)
    const turns=current()==='grind'&&book[choice].kind!=='coffee'?3:2
    s.progress=clamp(s.progress+Math.abs(d)/(2*PI*turns))
   }else if(g.dir==='trace'){
    const path=screen.target.querySelector('path')
    const x=(g.x-g.cx)*60/g.r+60,y=(g.y-g.cy)*60/g.r+60
    let distance=Infinity,best=0
    for(let i=0;i<=90;i++){
     const q=path.getPointAtLength(path.getTotalLength()*i/90),d=Math.hypot(x-q.x,y-q.y)
     if(d<distance){distance=d;best=i}
    }
    if(distance>16){g.drift+=.08;return}
    if(!g.sign)g.sign=best>45?-1:1
    const progress=g.sign<0?1-best/90:best/90
    if(progress<=s.progress/.86+.19)s.progress=Math.max(s.progress,.86*progress)
   }else{
    const moved=g.dir==='right'?dx:g.dir==='down'?dy:-dy
    const count=portions(current(),s.mods)
    const advance=Math.max(0,moved)/Math.min(137,viewer.clientHeight*.49)
    if(count===null){
     s.progress=clamp(s.progress+advance)
     if(s.progress>=.999)commit()
    }else{
     // One downward gesture equals one physical press, even for a large swipe.
     g.pump=(g.pump||0)+advance
     if(g.pump>=.65){
      gesture=null;viewer.classList.remove('is-working')
      activate()
     }
    }
   }
  })
  viewer.addEventListener('pointerup',e=>{
   if(gesture?.id!==e.pointerId)return
   const g=gesture
   const seconds=clock()-g.start
   gesture=null;viewer.classList.remove('is-working')
   if(g.distance<5&&seconds<.22){if(!timing)activate();return}
   if(screen.measure){
    if(!data.relaxed&&(g.dir==='turn'||g.dir==='trace')){
     if(g.drift>2)stage().marks.push({grade:'A',reason:'轨迹偏离圆心'})
     else if(seconds<.82||seconds>6.8)stage().marks.push({grade:'A',reason:'转速不均'})
    }
    finish()
   }else save()
  })
  for(const type of ['pointercancel','lostpointercapture'])viewer.addEventListener(type,e=>{
   if(gesture?.id===e.pointerId)pause()
  })
 }
 function addOptions(s){
  screen.setup.replaceChildren()
  const options=book[choice].mods
  const show=s.step===0&&(data.chapter>0||choice==='果汁'&&data.orchardFruits?.length)
  screen.setup.hidden=!show
  if(!show)return
  if(data.chapter>0)for(const [category,...values] of [
   ['标准甜','少糖','多糖','去糖'],['正常冰','少冰','多冰','去冰'],
   ['单份粉','浓一点'],['鲜牛奶','燕麦奶']
  ]){
   const choices=values.filter(value=>options.includes(value))
   if(!choices.length)continue
   const select=tag(screen.setup,'select')
   select.setAttribute('aria-label',category)
   for(const v of [category,...choices])tag(select,'option','',v)
   select.value=choices.find(v=>s.mods.includes(v))||category
   select.onchange=()=>{
    s.mods=s.mods.filter(v=>!choices.includes(v))
    if(select.value!==category)s.mods.push(select.value)
    pause(true);syncControls();save()
   }
  }
  if(choice==='果汁'&&data.orchardFruits?.length){
   const fruit=tag(screen.setup,'select')
   fruit.setAttribute('aria-label','鲜果')
   tag(fruit,'option','','备用橙子')
   for(const name of new Set(data.orchardFruits))tag(fruit,'option','',name)
   fruit.value=s.fruit||'备用橙子'
   fruit.onchange=()=>{s.fruit=fruit.selectedIndex?fruit.value:null;save()}
  }
 }
 function syncControls(){
  const s=stage(),recipe=book[choice]
  if(!screen||!recipe)return
  const count=recipe.steps.length,n=s?.step??count
  const action=current(),info=steps[action]
  const mess=data.brew.spill,wash=!!s&&requiresWash()
  const work=s&&!mess&&!wash
  const m=screen.measure=work?instrument(action,choice,s,data):null
  const wait=work&&info[2]==='wait'
  const aside=screen.secondary
  const alternate=(label,fn)=>button(aside,'brew-action',label,fn)
  screen.track.forEach((item,i)=>{
   item.classList.toggle('current',i===n)
   item.classList.toggle('done',i<n||!!s?.prepped&&i===n+1)
  })
  screen.indicator.hidden=!work
  screen.gauge.hidden=!m
  screen.target.hidden=!work||!['turn','trace'].includes(info[2])
  screen.target.classList.toggle('heart',info?.[2]==='trace')
  screen.viewer.classList.toggle('measured',!!m)
  screen.viewer.classList.toggle('spilled',!!mess)
  screen.button.disabled=!!(timing&&wait)
  screen.setup.hidden=true
  screen.button.classList.toggle('brew-repeat',!s)
  if(screen.orders)screen.orders.hidden=!!s
  aside.replaceChildren()
  if(mess){
   screen.title.textContent='这一杯重来吧'
   screen.detail.textContent=mess.reason+'。清理好再来，原料不扣钱。'
   screen.note.textContent='先收拾台面，再开始下一杯。'
   screen.button.textContent=cleanup()[mess.step]
   return
  }
  if(wash){
   screen.title.textContent='上次做的是'+data.brew.residue
   screen.detail.textContent='先洗去残留，直接换口味容易串味。'
   screen.note.textContent='轻松慢享模式免除串味。'
   screen.button.textContent=data.upgrades?.sink?'高压冲杯':'冲洗器具'
   alternate('直接复用',()=>fail('残留的'+data.brew.residue+'串味了'))
   return
  }
  if(!s){
   const {grade,mods,reason,fruit}=screen.result
   screen.title.textContent=grade+' 级 · '+grades[grade]
   screen.detail.textContent=screen.memory||(reason?reason+'，下一杯试试在绿区停下。':
    refs.stallOrder?refs.stallOrder.name+'还在窗边，可以去递饮品了。':
    '装进保温箱，停车后可以在窗边出售。')
   screen.button.textContent='再做一杯'
   screen.note.textContent=[fruit,...mods,'保温箱　·　'+choice+' '+have(choice)+' 杯'].filter(Boolean).join(' · ')
   return
  }
  addOptions(s)
  screen.title.textContent=(n+1)+' / '+count+'　'+info[0]
  screen.detail.textContent=info[1]
  screen.indicator.textContent=glyph[info[2]]+'　'+gestureText[info[2]]
  screen.button.textContent=wait&&timing?'静候香气':info[0]
  const last=s.marks.at(-1)
  screen.note.textContent=last?.reason||[s.fruit,...s.mods,'进度自动保存'].filter(Boolean).join(' · ')
  if(m){
   const showBand=(el,[l,r])=>{
    el.style.left=100*fraction(m,l)+'%'
    el.style.width=100*(fraction(m,r)-fraction(m,l))+'%'
   }
   showBand(screen.good,m.good);showBand(screen.sweet,m.sweet)
   screen.indicator.textContent='目标　'+m.sweet.join(' – ')+m.unit
   screen.button.textContent=timing?'停下':'开始'+info[0]
   screen.note.textContent='按住至绿区松手，或点两次启停。右键复位。'
   if(action==='grind')screen.detail.textContent=(recipe.kind==='coffee'?'中细粉':'极细粉')+' · 沿环匀速画圈，绿区松手。'
   if(action==='soda'){
    alternate(s.tilted?'已斜握':'斜握瓶身',()=>{
     if(timing)tick(clock())
     if(current()!=='soda'||data.brew.spill)return
     s.tilted=!s.tilted;syncControls();save()
    })
   }
   if(action==='steam'){
    alternate(s.deep?'已深入':'深入奶面',()=>{
     if(timing)tick(clock())
     if(current()!=='steam'||data.brew.spill)return
     if(!s.deep&&s.progress>.12&&s.progress<.84)s.frothed=true
     s.deep=!s.deep;syncControls();save()
    })
   }
   if(!s.prepped&&((action==='heat'&&recipe.steps[n+1]==='filter')||(action==='extract'&&recipe.steps[n+1]==='milk'))){
    alternate(action==='heat'?'顺手装粉':'顺手添奶',()=>{
     s.prepped=true
     sound('clack');syncControls();save()
    })
   }
  }else if(action==='ice'){
   const count=portions(action,s.mods)
   screen.button.textContent=count?'放冰块　'+(s.ice||0)+' / '+count:'去冰'
   screen.detail.textContent=count?'每次向下滑动放一块，共 '+count+' 块。':'这杯不加冰，确认后继续。'
   if(recipe.kind==='soda'&&count&&!s.ice)alternate('先倒气泡水',()=>fail('冰块落进气泡水，泡沫一下子涌了出来'))
  }else if(action==='syrup'||action==='cocoa'){
   const count=portions(action,s.mods)
   screen.button.textContent=count?'按一泵　'+(s.pumps||0)+' / '+count:'仅加海盐'
   screen.detail.textContent=count?'按 '+count+' 泵'+(action==='syrup'?'海盐糖浆':'可可酱')+'，每次向下滑动按一泵。':'只放一小撮海盐，省去糖浆。'
  }
 }
 function pause(reset=false){
  timing=null;gesture=null;motion=null
  screen?.viewer?.classList.remove('is-working')
  const s=stage()
  if(s&&reset){s.progress=0;s.foam=0;s.deep=false;s.frothed=false}
  if(screen?.track&&s)syncControls()
  save()
 }
 function begin(){
  if(!stage()||timing)return
  const s=stage(),m=screen.measure
  const wait=steps[current()][2]==='wait'
  if(!wait&&!m)return
  const offset=wait?s.progress*3:elapsedAt(m,s.progress)
  motion=null
  timing={start:clock(),offset,wait,previous:s.progress}
  sound(['grind','heat','press','brew','serve','soda'].includes(current())?current():'clack')
  syncControls()
 }
 function fail(reason){
  timing=null;gesture=null;motion=null
  data.brew.spill={name:choice,step:0,reason}
  screen.viewer.classList.remove('is-working')
  sound('clack');syncControls();save()
 }
 function tick(t){
  if(!timing||!stage())return
  const m=screen.measure,s=stage()
  const elapsed=Math.max(0,t-timing.start+timing.offset)
  if(timing.wait){
   s.progress=clamp(elapsed/3)
   if(s.progress>=1)commit()
   return
  }
  s.progress=progressAt(m,elapsed)
  if(current()==='soda'){
   s.foam=(s.foam||0)+(s.progress-timing.previous)*(s.tilted?.87:data.relaxed?1.18:1.8)
   timing.previous=s.progress
   if(s.foam>1){fail('气泡涌出瓶口了，试试先斜握瓶身');return}
  }
  if(s.progress>=1||level(m,s.progress)>m.limits[1])finish(true)
 }
 function finish(autostop=false){
  if(!stage()||!screen.measure||data.brew.spill)return
  if(!autostop&&timing){
   tick(clock())
   if(!timing)return
  }
  const m=screen.measure,s=stage(),id=current()
  const v=level(m,s.progress)
  const mark=judge(m,v)
  if(mark.grade==='X'){fail(mark.reason);return}
  s.readings[id]=v
  s.marks.push(mark)
  if(id==='soda'&&s.foam>=.85)s.marks.push({grade:s.foam>=.98?'B':'A',reason:'泡沫有些高'})
  if(id==='steam'&&!s.frothed&&!data.relaxed)s.marks.push({grade:'A',reason:'奶泡偏粗，下次先浅后深'})
  commit()
 }
 function commit(){
  const s=stage()
  if(!s)return
  timing=null;gesture=null
  screen.viewer.classList.remove('is-working')
  s.step+=s.prepped?2:1
  s.prepped=false;s.progress=0
  if(s.step>=book[choice].steps.length){
   const cup={...quality(s.marks),mods:[...s.mods]}
   if(s.fruit){
    const index=data.orchardFruits?.indexOf(s.fruit)??-1
    if(index>=0){cup.fruit=s.fruit;data.orchardFruits.splice(index,1)}
   }
   screen.result={...cup,readings:s.readings}
   delete data.brew.stages[choice]
   data.brew.active=null
   data.brew.residue=choice
   putDrink(data,choice,cup)
   data.lastDrink=choice
   if(hot(choice)&&!refs.stallOpen&&!refs.stallOrder)data.mugDrink=choice
   data.lastCup=screen.result
   reflectCup()
   event('我'+(cup.fruit?'用'+cup.fruit:'亲手')+'做了一杯'+choice+'（'+cup.grade+' 级）')
   if(!data.mugMemory&&hot(choice)&&!refs.stallOpen&&!refs.stallOrder){
    data.mugMemory=true
    screen.memory='这只从工位带走的旧杯子，盛着慢慢做出来的'+choice+'，捧在手里这么暖。'
    event(screen.memory)
   }
   sound('ready')
  }
  save();syncControls()
 }
 function activate(){
  const s=stage()
  if(!s)return start(choice)
  const mess=data.brew.spill
  if(mess){
   sound('water')
   if(++mess.step>=cleanup().length){
    data.brew.spill=null;data.brew.residue=null
    data.brew.stages[choice]=nextStage()
   }
   syncControls();save();return
  }
  if(requiresWash()){
   sound('water');data.brew.residue=null;syncControls();save();return
  }
  const action=current()
  if(steps[action][2]==='wait')return begin()
  if(screen.measure)return timing?finish():begin()
  sound(action==='water'?'water':'clack')
  const target=portions(action,s.mods)
  if(target!==null){
   const ice=action==='ice',key=ice?'ice':'pumps'
   s[key]=(s[key]||0)+1
   if(s[key]<target){s.progress=s[key]/target;save();syncControls();return}
  }
  const length=action==='water'?1.55:1.05
  motion={step:s.step,from:s.progress,start:clock(),length:Math.max(.38,length*(1-s.progress))}
  commit()
 }
 function draw(){
  if(closed()){clear();return}
  const t=clock()
  tick(t)
  const s=stage()
  const recipe=book[choice]
  let step=s?.step??recipe.steps.length,u=s?.progress||0
  if(motion){
   const elapsed=(t-motion.start)/motion.length
   if(elapsed<1){
    step=motion.step;u=motion.from+(1-motion.from)*ease(elapsed)
   }else motion=null
  }
  const pose=bench.pose(choice,step,u,t,s||screen.result)
  const m=screen.measure
  const v=m?level(m,s.progress):0
  let metric=m?v+' '+m.unit:
   timing?.wait?steps[current()][0]+'　'+(3*(1-s.progress)).toFixed(1)+' 秒':
   pose.action==='water'?Math.round(interval(u,.295,.705)*300)+' ml':
   !pose.action?'已备好　× '+have(choice):'第 '+(step+1)+' 步　/　'+recipe.steps.length
  if(current()==='soda'&&m)metric+='　泡沫 '+Math.round(100*(s.foam||0))+'%'
  if(current()==='serve'&&data.upgrades?.scale&&m)metric+='　'+Math.round(260*v/100)+' g'
  if(data.brew.spill)metric='清理　'+(data.brew.spill.step+1)+' / '+cleanup().length
  if(metric!==visual){screen.meter.textContent=metric;visual=metric}
  if(m){
   screen.needle.style.left=100*s.progress+'%'
   screen.meter.classList.toggle('green',v>=m.sweet[0]&&v<=m.sweet[1])
  }else screen.meter.classList.remove('green')
  screen.percent.style.transform='scaleX('+clamp((step+u)/recipe.steps.length)+')'
  display?.draw(pose.action||'ready',choice,pose.fetch,needSnap)
  needSnap=false
  frame=requestAnimationFrame(draw)
 }
 function open(){
  restore()
  const active=data.brew.active
  if(data.brew.spill)start(data.brew.spill.name)
  else if(active&&(!refs.stallOrder||refs.stallOrder.preference===active))start(active)
  else recipes()
 }
 function reset(){
  if(!closed())screen.dialog.close()
  clear()
  restingPose(clock())
 }
 restore()
 restingPose(0)
 return {open,reset,
  interact(id){
   if(!id?.startsWith('brew'))return false
   open();return true
  },
  update(dt,t){
   if(!closed()&&screen?.track)return
   restingPose(t)
  }
 }
}
