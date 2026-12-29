import * as T from 'three'
import { group,mesh,disk,egg,pottery,cord,block,pool,batch,paint,ink,patch,bronze,coal,paper,hide,PI,seeded } from './studio.js'
import {recipeFor,pastureLatte} from './recipes.js'
import {latteArt} from './latteArt.js'
import {portions} from './brewRules.js'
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
 o.castShadow=false;o.visible=false;o.raycast=()=>{}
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
 const slice=group(p,0,0,0,'brewBoard')
 mesh(slice,new T.SphereGeometry(.052,36,14,0,2*PI,0,PI/2),mat)
 disk(slice,milk,0,0,0,.05,.002)
 for(let i=0;i<9;i++){
  const wedge=mesh(slice,new T.CircleGeometry(.045,8,i*PI*2/9+.02,2*PI/9-.04),mat,0,-.0013,0)
  wedge.rotation.x=PI/2
 }
 return batch(slice)
}
function appleHalf(p,side,skin){
 const half=group(p,0,0,0,'brewBoard')
 // Cut plane lies at y=0. Each half turns outward to reveal its core.
 const coords=(u,v)=>{
  const a=PI*u,b=PI*v,r=.055*Math.sin(b)*(1+.13*Math.cos(b))
  return [-side*(.054*Math.cos(b)-.008*Math.cos(b)**15),r*Math.sin(a),r*Math.cos(a)]
 }
 patch(half,skin,24,26,coords)
 patch(half,ink('#fff0bc',{side:T.DoubleSide}),2,26,(u,v)=>{
  const [x,,z]=coords(0,v)
  return [x,-.0003,z*(2*u-1)]
 })
 for(const s of [-1,1]){
  egg(half,'#f2d493',0,-.0004,.008*s,.018,.001,.011)
  egg(half,'#643624',0,-.001,.008*s,.006,.001,.003).rotation.y=.36*s
 }
 if(side===1){
  cord(half,walnut,.0026,[[-.04,.003,0],[-.057,.007,.002],[-.067,.012,0]])
  egg(half,'#5e9846',-.059,.022,.002,.003,.016,.007).rotation.z=.36
 }
 return batch(half)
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
 return (tone,h,slope)=>{
  shape.material.color.set(tone)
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
 const tea=repeat(5,()=>petals(surface))
 const ice=repeat(4,()=>block(pot,ink('#def6f6',{transparent:true,opacity:.74,roughness:.17}),0,0,0,.029,.03,.029,.008))
 const bubbles=repeat(18,()=>egg(pot,milk,0,0,0,.0024))
 const hint=steam(pot)
 return {pot,liquid(tone,time,amount,heat,iced,soda,steep){
  const h=jugDepth*amount,slope=Math.tan(-pot.rotation.z)
  fill(tone,h,slope)
  foam.visible=amount>.021&&slope<.01
  surface.visible=amount>.021
  foam.position.y=.009+h
  const level=x=>jugBase+Math.max(0,Math.min(h,jugLip-jugBase-slope*jugRadius)+slope*x)
  tea.forEach((f,i)=>{
   const a=i*2.4+.19*time
   const x=.037*Math.sin(a),y=level(x)
   f.visible=steep>0&&y>.013
   const spread=interval(steep,.08+.06*i,.79+.045*i)
   f.scale.set(.48+.69*spread,1.7-.83*spread,.42+.76*spread)
   f.position.set(x,y+.002*Math.cos(time+i),.037*Math.cos(a))
   f.rotation.set(.6*(1-spread),a,-pot.rotation.z,'ZXY')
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
 const regulator=group(pot)
 rim(regulator,bronze,0,.037,0,.076,.004)
 mesh(regulator,new T.CircleGeometry(.023,36),dial,0,.068,.077)
 mesh(regulator,new T.TorusGeometry(.023,.002,6,36),bronze,0,.068,.077)
 const hand=group(regulator,0,.068,.079)
 block(hand,rose,0,.008,0,.004,.023,.003)
 const water=disk(pot,ink('#89c3d1'),0,.104,0,.036,.002)
 const pearls=repeat(14,i=>egg(pot,milk,Math.cos(i*2.4)*.029,.123,Math.sin(i*2.4)*.029,.003))
 const grains=steam(pot)
 return {pearls,pot,spout,lid,ring,regulator,hand,water,grains}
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
 const grounds=group(funnel,0,.234,0)
 const grind=ink('#60351e',{roughness:.91})
 disk(grounds,grind,0,0,0,.056,.006,.058)
 const dome=egg(grounds,grind,0,.002,0,.057,.004,.057)
 const crema=repeat(21,i=>egg(grounds,i%3?'#b16936':'#eba858',0,0,0,.003))
 const aroma=steam(grounds)
 const basket=group(p,.023,.152,.018,'brewCarafe')
 disk(basket,'#e2cc9e',0,.009,0,.063,.017,.077)
 rim(basket,bronze,0,.018,0,.075,.004)
 pottery(basket,bronze,0,.014,0,[[.031,0],[.028,.018],[.01,.043],[0,.049]])
 repeat(12,i=>egg(basket,hide,.053*Math.sin(i*2.4),.018,.053*Math.cos(i*2.4),.002,.001,.005))
 block(basket,hide,.119,.009,0,.108,.015,.016,.006)
 const citrusMat=ink('#ff9120')
 const slices=[citrus(p,citrusMat),citrus(p,citrusMat)]
 const appleSkin=ink('#d6352a',{side:T.DoubleSide,roughness:.39})
 const apples=[appleHalf(p,-1,appleSkin),appleHalf(p,1,appleSkin)]
 const knife=group(p,-.199,.103,.069,'brewBoard')
 block(knife,'#d2dbce',0,0,0,.004,.048,.114,.002)
 block(knife,hide,0,.006,.089,.016,.036,.099,.007)
 const soda=group(p,-.214,0,-.077,'brewCarafe')
 pottery(soda,'#44877d',0,0,0,[[0,0],[.046,0],[.05,.012],[.05,.147],[.021,.195],[.018,.241],[.021,.247],[.012,.247],[.012,.226]])
 disk(soda,paper,0,.093,0,.051,.077)
 for(const y of [.061,.127])rim(soda,bronze,0,y,0,.051)
 disk(soda,ochre,0,.097,.052,.025,.005).rotation.x=PI/2
 return {funnel,basket,slices,apples,knife,soda,grounds,citrusMat,dome,crema,aroma}
}

function espressoSet(p){
 const machine=group(p,.012,0,-.138,'brewEspresso')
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
 const boiler=group(machine)
 disk(boiler,jade,0,.024,0,.068,.047)
 disk(boiler,bronze,0,.141,0,.058,.199)
 for(const y of [.052,.209,.242])rim(boiler,walnut,0,y,0,.06,.005)
 egg(boiler,bronze,0,.238,0,.06,.026,.06)
 egg(boiler,walnut,0,.271,0,.016,.014,.016)
 cord(boiler,bronze,.011,[[0,.218,.024],[0,.237,.08],[.012,.22,.14],[.012,.195,.14]])
 cord(boiler,bronze,.009,[[.04,.21,.027],[.081,.225,.056],[.089,.2,.104]])
 batch(boiler)
 const needle=group(machine,0,.278,.123)
 block(needle,rose,0,.011,0,.003,.025,.002)
 const socket=disk(machine,coal,.012,.219,.134,.036,.026)
 const head=group(machine,.012,.201,.139)
 disk(head,bronze,0,0,0,.037,.022)
 for(const x of [-.014,.014])disk(head,bronze,x,-.015,0,.005,.017)
 block(head,walnut,-.072,0,0,.088,.018,.021,.006)
 const wand=group(machine,.089,.2,.104)
 cord(wand,bronze,.007,[[0,0,0],[.018,-.043,.018],[.039,-.053,.059],[.042,-.121,.064]])
 disk(wand,coal,.042,-.106,.064,.009,.025)
 const pitcher=group(p,.161,0,-.031,'brewPitcher')
 pottery(pitcher,'#829c95',0,0,0,[[0,0],[.049,0],[.055,.004],[.048,.119],[.049,.123],[.046,.123],[.045,.118],[.052,.01],[0,.01]])
 const pitcherHandle=cord(pitcher,bronze,.006,[[.049,.099,0],[.078,.094,0],[.07,.042,0],[.05,.034,0]])
 const froth=disk(pitcher,milk,0,.087,0,.046,.003)
 const puff=steam(pitcher)
 const tamper=group(p,.023,.154,.018,'brewEspresso')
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
 const bubbles=repeat(18,()=>egg(pitcher,milk,0,0,0,.005,.002,.005))
 return {machine,body,boiler,socket,needle,head,wand,pitcher,pitcherHandle,froth,puff,tamper,scale,bubbles,
  read(text){
   if(text===readout)return
   readout=text
   const g=dialReadout.image.getContext('2d')
   g.fillStyle='#23433b';g.fillRect(0,0,128,42);g.textAlign='center'
   g.font='bold 30px monospace';g.fillStyle='#fceabd';g.fillText(text,64,31)
   dialReadout.needsUpdate=true
  }}
}

// Both workstations put the brass outlet at this point in board coordinates.
// The countertop rotates the entire rig between port and starboard.
const tap=new T.Vector3(.674,.242,-.066)
const waterBlue='#bde9ee'
function cleaningTools(top){
 // A shallow caddy hangs from the board, clear of the basin on either side.
 block(top,walnut,.426,-.011,.07,.181,.018,.128,.007)
 const rag=group(top,.426,-.002,.07,'brewRag')
 const fabric=ink('#e2f1e5',{map:paint(128,128,c=>{
  c.fillStyle='#fffbec';c.fillRect(0,0,128,128)
  c.fillStyle='#419e94'
  for(const x of [8,16,110,118])c.fillRect(x,0,4,128)
 })})
 for(let i=0;i<3;i++)block(rag,i===2?fabric:jade,0,.0035+i*.005,0,.133,.006,.089,.003).rotation.y=i*.036
 for(const s of [-1,1])for(let i=-3;i<=3;i++)block(rag,paper,i*.016,.009,s*.047,.008,.003,.01)
 batch(rag)
 const spill=group(top,0,.002,.145)
 const stain=ink('#863818',{roughness:.13})
 const drops=repeat(14,i=>{
  const r=i%3===0?.04:.007
  return egg(spill,stain,.088*Math.sin(i*2.4),0,.023*Math.cos(i*2.4),r,.002,r*.55)
 })
 const splash=group(top,tap.x,0,tap.z,'brewSink')
 const mist=ink('#efffff',{transparent:true,opacity:.83,roughness:.15,depthWrite:false})
 const beads=repeat(16,()=>egg(splash,mist,0,0,0,.004))
 return {rag,spill,stain,drops,splash,beads}
}

// The ring sits around the active utensil and follows it through moving poses.
function warmRing(top,targets){
 const radii={brewCup:.072,brewKettle:.09,brewCarafe:.091,brewPitcher:.064,brewGrinder:.1,brewEspresso:.123,
  brewRag:.084,brewBoard:.081,brewSink:.119}
 const halo=group(top)
 const mat=new T.MeshBasicMaterial({color:'#fff1ac',transparent:true,opacity:.87,depthWrite:false,toneMapped:false})
 const glow=new T.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false,map:paint(128,128,c=>{
  const fade=c.createRadialGradient(64,64,28,64,64,64)
  fade.addColorStop(0,'#ffbe5300');fade.addColorStop(.57,'#ffc14dcc');fade.addColorStop(1,'#ffbe5300')
  c.fillStyle=fade;c.fillRect(0,0,128,128)
 })})
 mesh(halo,new T.PlaneGeometry(2.68,2.68),glow).rotation.x=-PI/2
 rim(halo,mat,0,.007,0,1,.028)
 halo.children.forEach(o=>o.raycast=()=>{})
 return (focus,t)=>{
  halo.visible=!!targets[focus]
  if(!halo.visible)return
  top.worldToLocal(targets[focus].getWorldPosition(halo.position))
  const pulse=.5+.5*Math.sin(t*4)
  halo.scale.setScalar(radii[focus]*(1+.058*pulse))
  glow.opacity=.49+.35*pulse
 }
}

export function workbench(anchor,data){
 const tools=group(anchor,0,0,0,'brewBoard')
 block(tools,surfacePaint('#d59758',true),0,.009,0,.677,.018,.421,.009)
 const top=group(tools,0,.018,0)
 for(const z of [-.183,.183])block(top,bronze,0,0,z,.609,.001,.004)
 const shadows=[[-.217,-.115,.249,.212],[-.199,.104,.255,.244],[.023,.018,.229,.217],[.213,.084,.209,.201]].map(([x,z,w,d])=>pool(top,x,.001,z,w,d))
 const miller=mill(top),pot=kettle(top),jug=jar(top),gear=espressoSet(top)
 const {slices,apples,knife,soda,grounds,citrusMat,basket,funnel,dome,crema,aroma}=carafeTools(top)
 const mug=group(top,.216,0,.078,'brewCup')
 const drawFoam=latteArt(mug)
 const marks=group(mug)
 for(let i=0;i<5;i++)block(marks,bronze,-.024,.048+i*.012,.051,i%2?.009:.015,.002,.002).rotation.y=-.43
 batch(marks)
 const heater=group(top,-.199,0,.103,'brewKettle')
 disk(heater,bronze,0,.01,0,.093,.018)
 block(heater,jade,0,.018,.081,.107,.035,.032,.008)
 for(const x of [-.032,.032])disk(heater,bronze,x,.018,.098,.012,.012).rotation.x=PI/2
 batch(heater)
 const pressFrame=group(top,.023,0,-.111,'brewCarafe')
 disk(pressFrame,jade,0,.19,0,.015,.38)
 disk(pressFrame,bronze,0,.01,0,.047,.018)
 const lever=group(pressFrame,0,.363,0)
 block(lever,bronze,0,0,.127,.026,.021,.268,.009)
 block(lever,walnut,0,0,.229,.038,.036,.105,.016)
 const plunger=group(pressFrame,0,.35,.129)
 disk(plunger,bronze,0,-.044,0,.009,.095)
 disk(plunger,jade,0,-.095,0,.061,.017)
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
 // The ingredient bowl sits on a short wooden riser, clear of the cup rim
 // when viewed across the narrow board from a seated position.
 const riser=group(top,.255,0,-.127,'brewBoard')
 block(riser,walnut,0,.027,0,.142,.054,.143,.009)
 block(riser,ochre,0,.056,0,.149,.008,.149,.004)
 block(riser,hide,0,.027,.072,.121,.039,.006,.003)
 egg(riser,bronze,0,.026,.08,.009,.008,.006)
 batch(riser)
 const bowl=group(top,.255,.06,-.127,'brewBoard')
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
 const {rag,spill,stain,drops,splash,beads}=cleaningTools(top)
 const targets={
  brewCup:group(mug,0,.084,.027),
  brewGrinder:group(miller.box,0,.188,.016),
  brewKettle:group(pot.pot,0,.076,.029),
  brewCarafe:group(jug.pot,0,.104,.014),
  brewEspresso:group(gear.machine,0,.263,.1),
  brewPitcher:group(gear.pitcher,0,.102,0),
  brewBoard:group(top),brewRag:group(rag,0,.016,0),
  brewSink:group(top,tap.x,.038,tap.z,'brewSink')
 }
 // A clear basin has no hit surface in the port-side counter.
 disk(targets.brewSink,new T.MeshBasicMaterial({visible:false}),0,-.026,0,.115,.012)
 const light=warmRing(top,targets)
 const tone=new T.Color(),paleTea=new T.Color('#ffe2a4')
 const dryGrind=new T.Color('#764223'),wetGrind=new T.Color('#43210e')
 const end=new T.Vector3(),nozzle=new T.Vector3()
 const initial=new T.Vector3(-.199,.018,.103),sink=new T.Vector3(tap.x,.003,tap.z)
 const temp=new T.Vector3()
 return {tools,targets,pose(name,index,u,time,stage){
  const recipe=recipeFor(data,name,stage),action=recipe.steps[index],clean=stage?.clean
  const q=id=>{
   const j=recipe.steps.indexOf(id)
   if(clean)return 0
   const parallel=action==='heat'&&(id==='filter'||id==='flowers')||action==='extract'&&id==='milk'
   if(parallel&&j===index+1){
    return stage?.prepped?1:clamp(stage?.prepU||0)
   }
   return j===-1||j>index?0:j<index?1:u
  }
  const upgrades=data.upgrades||{}
  const espresso=recipe.steps.includes('extract'),fruity=recipe.steps.includes('slice')
  const dairy=name==='牧场热牛奶',cap=name==='云顶奶盖咖啡'
  const filter=name==='手冲咖啡'||cap,coffee=filter||espresso,tea=recipe.kind==='tea'||recipe.kind==='cold',lemon=recipe.kind==='soda'
  const direct=name===pastureLatte&&data.chapter===0&&!clean
  const kettleNeeded=dairy||direct&&upgrades.coffee===2||recipe.steps.includes('water')&&(!fruity||q('strain')>=.94)
  pot.regulator.visible=upgrades.coffee>=2||tea&&upgrades.tea>=2
  heater.visible=tea&&upgrades.tea>=2&&!fruity
  marks.visible=!!upgrades.scale
  jug.pot.visible=!direct
  const hot=dairy||coffee||recipe.kind==='tea',apple=recipe.fruit==='红苹果'
  const boiling=dairy?q('warm'):q('heat'),serve=q('serve'),dose=q('filter')
  const bloom=q('bloom'),brew=q('brew'),steep=q('infuse')
  const wet=interval(bloom,.117,.314),rise=interval(bloom,.18,.94)
  const flow=dairy?boiling:filter?.1*interval(bloom,.22,.88)+.9*interval(brew,.05,.94):interval(steep,.113,.525)
  tone.set(recipe.tone)
  if(tea&&steep>0)tone.lerp(paleTea,1-interval(steep,.21,.985))
  const fill=recipe.kind==='latte'?.45*q('extract')+.55*q('art'):
    lemon?.22*q('press')+(espresso?.55:.78)*q('soda')+.23*q('layer'):
    fruity&&hot?.34*q('press')+.66*flow:hot?flow:q('press')
  const done=direct?fill:clean?0:clamp((stage?.readings?.serve??(100*serve))/100)
  const temperature=action==='heat'?22+Math.round((tea?76:79)*boiling):stage?.readings?.heat??(tea?85:92)
  const loading=q('load')+q('flowers')+q('roast')+q('cinnamon'),moved=bell(loading,.286,.708)
  const pourHeight=coffee?.349:.264
  bowl.visible=riser.visible=(coffee||tea)&&!clean
  bowl.position.set(.255-(coffee?.418:.175)*moved,.06+(pourHeight-.06)*bell(loading,.164,.846),-.127+(coffee?.01:.145)*moved)
  if(coffee&&upgrades.coffee>=2)bowl.position.y+=.068*Math.sin(moved*PI)**2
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
  const shift=bell(dose,.395,.663),tapDown=bell(interval(dose,.587,.747))
  miller.drawer.position.set(.181*shift,.05+.286*shift-.024*tapDown,.131*bell(dose,.12,.91))
  miller.drawer.rotation.z=-1.12*bell(dose,.438,.602)+.12*tapDown
  dust.forEach((bean,i)=>{
   const a=interval(dose,.38+i*.009,.53+i*.01)
   bean.visible=coffee&&a>.001&&a<.999
   bean.position.set(-.012+.037*a,.307-.068*a,.017+.023*Math.sin(i*2))
  })
  grounds.visible=dose>.46
  const level=interval(dose,.46,.666)
  grounds.scale.set(.16+.84*level,1,.16+.84*level)
  grounds.position.y=.205+.029*level
  dome.material.color.copy(dryGrind).lerp(wetGrind,wet)
  dome.scale.y=.003+.012*(1-interval(dose,.635,.807))+.022*rise*(1-.58*brew)
  crema.forEach((b,i)=>{
   const a=i*2.4,r=.047*Math.sqrt((i+.5)/crema.length)
   const foam=interval(bloom,.145+i*.011,.48+i*.019)*(1-.43*brew)
   b.visible=foam>.005
   b.scale.setScalar((.0025+.0019*Math.sin(i*5+time*3))*foam)
   b.position.set(r*Math.sin(a),.002+dome.scale.y*Math.sqrt(1-(r/.057)**2),r*Math.cos(a))
  })
  aroma(time,0,.016,0,wet*(1-.44*brew))
  funnel.visible=!clean&&filter&&serve<.1&&brew<.998
  funnel.position.x=.023+.007*tapDown*Math.sin(dose*PI*27)
  funnel.position.y=.065*interval(brew,.949,.997)
  const blossoms=q('flowers')+q('roast')+q('cinnamon')
  dry.forEach((f,i)=>{
   const a=interval(blossoms,.298+i*.068,.56+i*.068)
   f.visible=tea&&a>.001&&flow<.058
   f.position.set(.023+.027*Math.sin(i*3),.216-.20*a,.018+.025*Math.cos(i*2))
   f.rotation.y=i*.477+3*a
   f.scale.set(.63,1.38,.54)
  })
  // The arc clears the filter and the edge of the sink in both directions.
  const water=dairy?1:q('water'),fetch=bell(water,.295,.705)
  const raised=bell(water,.106,.894)*(1-bell(interval(water,.19,.81),.163,.837))
  pot.pot.visible=kettleNeeded
  pot.ring.parent.visible=kettleNeeded
  pot.pot.position.lerpVectors(initial,sink,fetch)
  pot.pot.position.y+=.289*raised
  pot.pot.position.z+=.156*raised
  pot.lid.position.y=.131+bell(water,.279,.713)*.025
  pot.lid.position.x=-.116*bell(water,.279,.713)
  pot.pearls.forEach((b,i)=>{
   b.visible=dairy&&boiling>.62+i*.009
   b.scale.setScalar(.0028+.001*Math.sin(time*7+i))
  })
  pot.lid.visible=!dairy
  pot.water.material.color.set(dairy?'#fff0cc':'#89c3d1')
  pot.water.visible=water>.298
  pot.water.position.y=.081+.039*interval(water,.294,.697)
  pot.ring.material.emissiveIntensity=1.5*bell(boiling,.131,.79)
  pot.hand.rotation.z=1.23-2.47*boiling
  // A short first pour wets the grounds. Leave the filter in view for the
  // remaining bloom time, then follow the brewing gesture in two full circles.
  const pour=action==='bloom'?clamp(bloom/.413):filter?brew:clamp(steep/.649)
  const lean=bell(pour,.16,.827)
  const spiral=filter?.032*bell(brew,.25,.77):0
  pot.pot.rotation.z=-.864*lean
  pot.pot.position.x+=.003*lean+spiral*Math.cos(brew*5*PI)
  pot.pot.position.y+=(coffee?.357:.263)*bell(pour,.122,.877)
  pot.pot.position.z-=.085*lean-spiral*Math.sin(brew*5*PI)
  pot.grains(time,-.019,.161,.007,boiling*(1-pour))
  const pressed=q('press'),slice=q('slice'),strain=q('strain'),iced=portions('ice',stage?.mods)*q('ice'),fizz=q('soda')
  pressFrame.visible=fruity&&upgrades.tea>=2&&!clean&&strain<.05
  const squeeze=bell((pressed*2)%1,.402,.737)
  lever.rotation.x=-.56+.91*squeeze
  plunger.position.y=.363-.129*Math.tan(lever.rotation.x)
  shadows[0].visible=coffee||lemon&&fizz<.1
  shadows[1].visible=hot||pressed<.594
  shadows[2].visible=serve<.066||serve>.956
  citrusMat.color.set(lemon?'#f3ca30':'#ff9622')
  knife.visible=fruity&&!clean&&slice>.001&&slice<.999
  knife.position.y=.225-.198*bell(slice,.544,.716)
  knife.position.z=.076-.031*Math.sin(PI*slice)
  targets.brewBoard.position.copy(bowl.position)
  targets.brewBoard.position.y+=.048
  if(fruity&&!coffee)targets.brewBoard.position.set(-.195,.054,.069)
  for(const half of apple?slices:apples)half.visible=false
  const fruit=apple?apples:slices
  fruit.forEach((half,i)=>{
   const dir=i?1:-1
   const divided=interval(slice,.38,.791)
   const press=interval(pressed,i*.5,(i+1)*.5)
   const moving=bell(press,.288,.805),grip=bell(press,.402,.737)
   half.visible=!clean&&fruity&&press<.951
   half.position.set(T.MathUtils.lerp(-.195+dir*.063*divided,.023,moving),.055+.263*bell(press,.211,.788)-.098*grip,.069-.051*moving)
   half.rotation.set(0,press*PI*6,dir*(-PI/2+2.38*divided)*(1-moving),'YXZ')
   half.scale.y=1-.34*grip
  })
  basket.visible=!clean&&fruity&&strain<.96
  basket.position.y=.152+.148*interval(strain,0,.61)
  basket.position.x=.023+.152*interval(strain,.675,1)
  soda.visible=lemon&&fizz<.99
  const tip=bell(fizz,.312,.712)
  soda.position.set(-.221-.025*tip,.004+.292*bell(fizz,.22,.781),-.085+.109*tip)
  soda.rotation.z=-1.826*tip
  const tilt=bell(serve,.148,.918)
  jug.pot.rotation.z=tilt?-Math.atan(pourSlope(1-done))*tilt:0
  nozzle.set(.068,.152,0).applyQuaternion(jug.pot.quaternion)
  jug.pot.position.set(.023+(.193-nozzle.x)*tilt,(.246-nozzle.y)*bell(serve,.115,.906),.018+.06*tilt)
  const pouredIce=ice.reduce((count,_,i)=>count+Number(iced>i&&done>.39+i*.092),0)
  if(!clean&&!direct)jug.liquid(tone,time,fill*(1-done),hot?1:0,iced-pouredIce,fizz,steep)
  ice.forEach((cube,i)=>{
   cube.visible=i<pouredIce
   cube.position.set(.024*Math.cos(i*2.36),.035+.078*done,.023*Math.sin(i*2.36))
   cube.rotation.set(.721*i,.42,i)
  })
  garnish.visible=tea&&done>.579
  garnish.position.set(.011,.024+.086*done,.013)
  drink.visible=done>.006
  drink.material.color.copy(tone)
  if(cap)drink.material.color.lerp(new T.Color('#fff3d4'),q('cap'))
  drink.position.y=.021+.086*done
  vapour(time,.006,.118,0,hot?done:0)
  // Join streams to the spout's transformed coordinate rather than a fixed sprite.
  fresh(null,null,0)
  dark(null,null,0)
  if(action==='water'){
   end.copy(pot.pot.position);end.y+=.106
   fresh(tap,end,.006*bell(interval(water,.293,.71)),waterBlue)
  }else if(action==='brew'||action==='infuse'||action==='bloom'){
   nozzle.copy(pot.spout).applyQuaternion(pot.pot.quaternion).add(pot.pot.position)
   end.set(nozzle.x+.002,coffee?.234:.01+.108*flow,nozzle.z)
   fresh(nozzle,end,.0042*bell(interval(pour,.126,.888),.1,.875),waterBlue)
   if(coffee){
    const stream=action==='bloom'?.42*bell(interval(bloom,.256,.946),.21,.57):bell(brew,.205,.904)
    dark(temp.set(.023,.166,.018),end.set(.023,.008+.109*flow,.018),.0032*stream,tone)
   }
  }else if(action==='soda'){
   nozzle.set(0,.247,0).applyQuaternion(soda.quaternion).add(soda.position)
   fresh(nozzle,end.set(.023,.027+fill*.096,.018),.005*bell(interval(fizz,.307,.718)),waterBlue)
  }else if(action==='press'||action==='strain'){
   const j=action==='press'?bell(pressed*2%1,.381,.743):bell(strain)
   dark(nozzle.copy(basket.position),end.set(.023,.008+.109*fill,.018),.004*j,lemon?'#f4d762':tone)
  }else if(action==='serve'){
   nozzle.set(.068,.152,0).applyQuaternion(jug.pot.quaternion).add(jug.pot.position)
   dark(nozzle,end.set(.216,(upgrades.scale?.025:0)+.021+.086*done,.078),.006*bell(interval(serve,.092,.966),.081,.922),tone)
  }

  const {machine,needle,head,wand,pitcher,froth,puff,tamper,scale,bubbles}=gear
  const tamp=q('tamp'),extract=q('extract'),steamed=q('steam'),art=q('art')
  scale.visible=!!upgrades.scale
  const transfer=direct?interval(q('grind'),.8,1)*(1-interval(steamed,.77,1)):0
  mug.position.set(.216-.192*transfer,(scale.visible?.025:0)*(1-transfer)+.038*Math.sin(PI*transfer),.078-.06*transfer+.058*Math.sin(PI*transfer))
  mug.rotation.y=PI*transfer
  if(scale.visible)gear.read(Math.round(260*done*(1-transfer))+' g')
  machine.visible=espresso||filter&&upgrades.coffee>=2
  gear.boiler.visible=upgrades.coffee===2
  gear.body.visible=gear.socket.visible=needle.visible=!gear.boiler.visible
  // Park the boiler behind the cup. Fold the wand sideways, clear of both
  // the filter rim and the cup. Extraction still lines up with the moving mug.
  machine.position.set(espresso?.012:.148,0,-.138)
  wand.rotation.y=espresso?0:1.28
  head.visible=espresso&&!gear.boiler.visible
  head.rotation.y=PI*(1-tamp)*.41
  needle.rotation.z=1.94-(action==='tamp'?tamp*3.12:4.05*bell(extract,.38,.83))
  tamper.visible=action==='tamp'
  tamper.position.y=.324-.156*tamp
  pitcher.visible=cap&&q('whip')>0&&serve<1||recipe.kind==='latte'&&(q('milk')>.001||action==='milk'||action==='extract')&&serve<.2
  const lifting=bell(art,.235,.76)
  gear.pitcherHandle.rotation.y=direct?-PI/2-lifting*PI/2:0
  pitcher.position.set(.161-(direct?.079:.069)*lifting,.235*bell(art),-.031+(direct?.11:.078)*lifting)
  pitcher.rotation.z=(direct?-1:1)*1.021*lifting
  wand.visible=recipe.kind==='latte'&&art<.1||filter&&upgrades.coffee>=2
  wand.position.y=.2-.033*steamed-(stage?.deep ? .024 : 0)
  froth.position.y=.023+.037*q('milk')+.036*steamed
  froth.visible=art<.73
  bubbles.forEach((b,i)=>{
   b.visible=froth.visible&&steamed>i/24
   b.position.set(.032*Math.sin(i*2.4),froth.position.y+.002*Math.cos(time*5+i),.032*Math.cos(i*2.4))
  })
  puff(time,0,.121,0,steamed*(1-art))
  const pattern=direct&&data.stars?.[0]>=2?stage?.pattern:'heart'
  drawFoam(pattern,drink.position.y+.0025,direct?interval(art,.1,.78):art>.67&&done>.7?1:0)
  if(action==='extract'){
   for(const x of [-.014,.014]){
    const flow=x<0?fresh:dark
    flow(nozzle.set(.024+x,.18,.001),end.set(.024+x,.016+fill*.108,.001),.003*bell(extract,.13,.92),extract>.5?'#b77428':'#5d2410')
   }
   if(stage?.prepU)fresh(nozzle.set(.143,.208,.03),end.set(.15,.03+.05*q('milk'),-.026),.0045*bell(q('milk')),'#fff1c7')
  }else if(action==='milk'){
   fresh(nozzle.set(.143,.208,.03),end.set(.15,.03+.05*q('milk'),-.026),.0045*bell(q('milk')),'#fff1c7')
  }else if(action==='art'){
   nozzle.set(direct?.044:-.044,.121,0).applyQuaternion(pitcher.quaternion).add(pitcher.position)
   if(direct)end.set(mug.position.x+.015*Math.sin(art*19),mug.position.y+drink.position.y,mug.position.z+.033*(art-.5))
   else end.set(.024+.022*Math.sin(art*16),.094,.018)
   fresh(nozzle,end,.004*bell(art,.31,.72),milk)
  }else if(action==='layer'){
   dark(nozzle.set(.022,.188,.011),end.set(.022,.016+fill*.108,.011),.0029*bell(q('layer')),'#541f09')
  }

  splash.visible=spill.visible=!!clean
  rag.position.set(.426,-.002,.07)
  rag.rotation.y=-.13
  if(clean){
   const {step,u:p}=clean
   const empty=step===0?p:1,wash=step===1?p:step>1?1:0,wipe=step===2?p:0
   // Tip the jug over the drain, right it under the tap, then carry it back.
   const travel=interval(empty,0,.34)-interval(wash,.729,1)
   const high=bell(interval(empty,0,.322),.33,.693)+bell(interval(wash,.714,1),.32,.74)
   const dump=interval(empty,.34,.84)
   const lean=interval(empty,.211,.59)*(1-interval(empty,.795,1))
   const drain=bell(interval(wash,.46,.804),.432,.6)
   const volume=.78*(1-dump)+.25*bell(wash,.41,.542)
   jug.pot.rotation.z=-Math.atan(pourSlope(volume))*Math.max(lean,drain)
   jug.pot.position.set(.023+(tap.x-.023)*travel-.148*(lean+drain),
    .018*travel+.241*high+.13*(lean+drain),.018+(tap.z-.018)*travel+.072*high)
   jug.liquid(dump<1?tone:waterBlue,time,volume,0,0,0,0)
   shadows[2].visible=travel<.043
   const running=bell(interval(wash,.016,.53),.227,.683)
   fresh(tap,end.set(tap.x,.024+.109*volume,tap.z),(upgrades.sink?.012:.006)*running,waterBlue)
   nozzle.set(.068,.152,0).applyQuaternion(jug.pot.quaternion).add(jug.pot.position)
   const waste=bell(interval(empty,.398,.83),.22,.824)
   dark(nozzle,end.set(tap.x,0,tap.z),.008*waste+.006*drain,waste?tone:waterBlue)
   splash.visible=running>0
   beads.forEach((bead,i)=>{
    const f=(i*.382+time*2.6)%1
    bead.position.set(.038*f*Math.sin(i*2.4),.038+.026*volume+.069*4*f*(1-f),.038*f*Math.cos(i*2.4))
    bead.scale.setScalar((.005+.002*Math.sin(i))*running)
   })
   stain.color.copy(tone)
   const sweep=interval(wipe,.211,.771)
   drops.forEach((drop,i)=>{
    const edge=.46+.36*Math.sin(i*2.4)
    drop.visible=sweep<edge+.15
    drop.scale.y=.002*(1-interval(sweep,edge-.084,edge+.16))
   })
   const reach=bell(wipe,.212,.768),stroke=Math.cos(sweep*PI*3)
   rag.position.lerp(end.set(-.085*stroke,.003,.145+.014*Math.sin(sweep*PI*6)),reach)
   rag.position.y+=.212*(bell(interval(wipe,0,.213))+bell(interval(wipe,.767,1)))
   rag.rotation.y+=.186*stroke*reach
  }
  light(stage?.focus,time)
  return {temperature,fetch,flow,fill,done,action}
 }}
}
