import {offer} from './friends.js'
import {late} from './daily.js'
import * as T from 'three'
import {PI,V,group,block,egg,disk,pool,sheet,lettering,ink,batch} from './studio'
import {buildCoach} from './willow'
import {createAnimal,createPerson} from './life'
import {daylight} from './daylight'
import {landscape,houses} from './town/bellLandscape'
import {areas,locals,locationOf,parking,unlocked} from './pasture'
import {pitch,barriers,deck,destination,routePath} from './pasturePaths'

function sheepdog(){
 const root=group(new T.Group()),black='#302e32',white='#fff1d9'
 const body=group(root)
 egg(body,black,0,.41,0,.21,.22,.41)
 egg(body,white,0,.46,.25,.22,.25,.19)
 const head=group(body,0,.63,.39)
 egg(head,black,0,0,0,.19,.18,.18);egg(head,white,0,-.043,.14,.119,.094,.148)
 egg(head,black,0,-.01,.28,.058,.038,.04)
 const ears=[],feet=[]
 for(const s of [-1,1]){
  ears.push(disk(head,black,s*.125,.162,0,.083,.22,.004,5))
  egg(head,'#a96539',s*.094,.022,.15,.03)
  egg(head,'#1f1616',s*.094,.022,.168,.023)
  egg(head,'#fffbe8',s*.094+.006,.029,.19,.007)
  for(const j of [-1,1])feet.push(block(root,white,s*.123,.21,j*.22,.088,.42,.097,.035))
 }
 const tail=egg(body,black,0,.51,-.45,.066,.073,.26)
 return {root,update(dt,t,mode){
  ears.forEach((o,i)=>o.rotation.z=(i?1:-1)*(.24+.5*Math.max(0,Math.sin(t*2))))
  body.position.y=T.MathUtils.damp(body.position.y,mode==='rest'?-.19:0,6,dt)
  head.rotation.x=-.24*body.position.y
  feet.forEach((o,i)=>{
   const angle=mode==='walk'?.54*Math.sin(t*9+(i===1||i===2?PI:0)):mode==='rest'?(i%2?-1.52:1.52):0
   o.rotation.x=T.MathUtils.damp(o.rotation.x,angle,12,dt)
   o.position.y=.045+.165*Math.cos(o.rotation.x)
   o.position.z=(i%2?.22:-.22)-.21*Math.sin(o.rotation.x)
  })
  tail.rotation.y=.55*Math.sin(t*8);head.rotation.y=.32*Math.sin(t*2)
 }}
}
function along(line,dist){
 for(let j=1;j<line.length;j++){
  const [x,z]=line[j-1],dx=line[j][0]-x,dz=line[j][1]-z,len=Math.hypot(dx,dz)
  if(dist<len||j===line.length-1){
   const u=Math.min(dist/len,1)
   return [x+u*dx,z+u*dz,Math.atan2(dx,dz),u<1]
  }
  dist-=len
 }
}
export async function bellWorld({audio,away}){
 const scene=new T.Scene(),sky=daylight(scene,true),town=group(scene),vehicle=group(scene)
 town.scale.set(pitch,1,pitch)
 const obstacles=[],env=landscape(town,obstacles),fixed=obstacles.length
 const coach=await buildCoach(vehicle)
 vehicle.rotation.y=PI/2
 pool(vehicle,0,.015,0,5,11,.75)
 const actor=(m,scale=1,parent=town)=>{
  parent.add(m.root);m.root.scale.set(scale/pitch,scale,scale/pitch);pool(m.root,0,.012,0,1.12,1.15,.5)
  return m
 }
 const frustum=new T.Frustum(),clip=new T.Matrix4(),body=new T.Sphere(V(),2.2)
 let viewX=0,viewZ=0,onFoot=false
 const place=(m,x,z,yaw,mode,t,dt)=>{
  m.root.position.set(x,deck(x,z),z)
  const diff=yaw-m.root.rotation.y
  m.root.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*Math.min(1,dt*8)
  const dist2=(x-viewX)**2+(z-viewZ)**2
  body.center.set(x*pitch,m.root.position.y+.9,z*pitch)
  // Preserve nearby off-screen shadow casters and cabin window views.
  if(dist2>115**2||(onFoot&&dist2>24**2&&!frustum.intersectsSphere(body))){m.root.visible=false;m.culled=true;return}
  if(m.culled){m.root.visible=true;m.culled=false}
  if(dist2>30**2&&t<(m.nextPose||0))return
  m.nextPose=t+(dist2>60**2?.16:.08)
  m.update(dt,t,mode)
 }
 const people=locals.map(([,look],i)=>{
  const person=actor(createPerson(look))
  const gone=sheet(town,lettering('去车窗了','#643c28','#ffdfa6'),0,1,0,1.7,.45)
  person.gone=gone;return person
 })
 const guests=['painter','trail','picker','knitter'].map(look=>actor(createPerson(look)))
 const dog=actor(sheepdog()),cat=actor(createAnimal('cat')),second=actor(createAnimal('cat'),.86)
 const tracks=[V(),V()]
 const sheep=Array.from({length:14},(_,i)=>actor(createAnimal('sheep'),i===8?.71:1.08))
 const tie=block(sheep[0].root.getObjectByName('collar'),ink('#bd7946'),0,0,0,.39,.099,.22,.035)
 egg(sheep[10].root,'#b34a39',0,.868,0,.11,.029,.15)
 const cows=Array.from({length:9},(_,i)=>{
  const m=actor(createAnimal('cow'),i===1?.6:1.13)
  const a=m.root.getObjectByName('ear1')
  sheet(a,lettering('0'+[7,2,3,4,5,6,1,8,9][i],'#ffc43f','#542715',128,84),.035,-.049,.06,.121,.085)
  return m
 })
 const elders=['elder','carpenter','shopkeeper3'].map(k=>actor(createPerson(k),1,env.village))
 const yak=actor(createAnimal('cow'),.88,env.village)
 const long=actor(createAnimal('sheep'),1.15,env.village)
 for(const a of [yak,long]){
  const g=group(a.root)
  for(let j=0;j<19;j++)for(const s of [-1,1])egg(g,a===yak?'#492f27':'#eeddbf',s*(a===yak?.29:.17),a===yak?.61:.4,(j-9)*(a===yak?.068:.035),.099,a===yak?.39:.26,.087)
  batch(g)
 }
 const can=group(town),gift=group(town)
 for(const p of [can,gift]){
  p.scale.set(1/pitch,1,1/pitch)
  const milk=p===gift
  disk(p,milk?'#f8e8c5':'#bacfd0',0,.19,0,.115,.37,.106)
  disk(p,'#809898',0,.4,0,.124,.09,.062)
  disk(p,'#9a4731',0,.469,0,.068,.053)
  sheet(p,lettering(milk?'谢谢':'07','#246352','#fff5cf',200,120),0,.2,.116,.174,.094)
 }
 const ball=egg(town,'#b04a39',0,0,0,.19,.17,.18)
 const lamb=sheep[8],dogPos=V(-65,0,42),lambPos=V(-63,0,36)
 function approach(m,p,x,z,speed,t,dt,lie=false){
  const dx=x-p.x,dz=z-p.z,l=Math.hypot(dx,dz),f=Math.min(1,speed*dt/Math.max(l,.01))
  p.x+=dx*f;p.z+=dz*f
  place(m,p.x,p.z,l>.15?Math.atan2(dx,dz):lie?-.21:.34,l>.15?'walk':lie?'rest':'idle',t,dt)
 }
 const rainbow=group(town)
 for(const [i,color] of ['#9077ee','#83b7ff','#61f1c6','#fff27f','#ffad7c','#ff7c77'].entries()){
  const radius=28+i*.38
  rainbow.add(new T.Mesh(new T.RingGeometry(radius,radius+.39,90,1,0,PI),
   new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false})))
 }
 const steps=group(town)
 for(let k=0;k<3;k++)block(steps,'#a36c46',0,.091+k*.18,-k*.29,1.44,.158,1.6-k*.58,.025)
 const notches=group(town,79.86,0,34.26)
 for(const y of [.72,.97])block(notches,'#ffdf87',0,y,0,.24,.035,.052)
 const patch=block(town,'#ae6537',-69,deck(-69,-64)+.58,-64,1.26,.22,.66,.09)
 const marker=group(town)
 disk(marker,'#f2a437',0,0,0,.02,.62,.36,6)
 sheet(marker,lettering('目的地','#2a574c','#fff7de'),0,.64,0,1.67,.51)
 // Only three local lights are needed, even on the far side of town.
 const porches=[[0,20],...houses.map(([x,z])=>[x,z+3.8]),[-33,-138]]
 const lights=Array.from({length:3},()=>{
  const l=new T.PointLight('#ffcb81',0,13);town.add(l);return l
 })
 let previous=0,lastBell=-10,setup='',path=[],seated=false,arrivalYaw=0
 function refresh(d){
  const key=d.ranch.park+':'+unlocked(d)
  if(key===setup)return
  setup=key
  obstacles.splice(fixed,Infinity,...barriers(d))
  const [,x,z]=parking[d.ranch.park]
  vehicle.position.set(x*pitch,deck(x,z),z*pitch)
  env.village.visible=unlocked(d)
 }
 function update(t,pos,d,focus,talking,camera){
  const dt=Math.min(.095,t-previous);previous=t
  const r=d.ranch,wet=d.weather==='rain',mist=d.weather==='fog',dusk=d.period>=2
  refresh(d)
  const a=r.herd
  const [px,pz]=[pos.x,pos.z],distance=(x,z)=>Math.hypot(px-x,pz-z)
  viewX=px;viewZ=pz;onFoot=!!camera
  if(camera){
   camera.updateMatrixWorld()
   frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  }
  rainbow.visible=d.weather==='clear'&&d.period<3&&r.rainbowUntil>r.seconds
  if(rainbow.visible){
   const left=r.rainbowUntil-r.seconds
   rainbow.position.set(px*.67,deck(px,pz)+1,pz-77)
   for(const band of rainbow.children)band.material.opacity=.22*Math.min(1,left/4,(28-left)/3)
  }
  if(camera)scene.fog.density=mist?.031:wet?.014:.0075
  env.lit.forEach((l,j)=>l.emissiveIntensity=dusk?.9+.27*Math.sin(j):.04)
  if(dusk)porches.sort(([x,z],[a,b])=>distance(x,z)-distance(a,b))
  lights.forEach((l,i)=>{
   const [x,z]=porches[i]
   l.position.set(x,deck(x,z)+2.45,z)
   l.intensity=dusk?Math.min(15,Math.max(0,38-distance(x,z))):0
  })
  notches.visible=!!r.people[2]?.shared;patch.visible=!!r.people[4]?.shared
  env.yarn.visible=!!r.stories.rack
  env.rack.position.z=r.stories.rack?-66.7:-65
  env.poles.forEach(p=>{
   p.visible=distance(p.position.x,p.position.z)>(camera?3.4:12)
   p.rotation.y=Math.atan2(px-p.position.x,pz-p.position.z)
  })
  const busy=away()
  const visit=!camera&&!busy.length&&r.invite!=null&&offer(d,r.invite)?r.invite:-1
  const [,parkX,parkZ]=parking[r.park]
  steps.visible=visit>=0
  steps.position.set(parkX+.1,deck(parkX,parkZ),parkZ-2.87/pitch)
  steps.rotation.y=PI
  gift.visible=!!camera&&r.cowDay===d.day-1&&r.giftDay!==d.day
  gift.position.set(parkX-1.3,deck(parkX-1.3,parkZ-2/pitch),parkZ-2/pitch)
  const exchange=visit!==2&&visit!==3&&d.period===0&&!wet&&!busy.includes(2)&&!busy.includes(3)
  const wool=visit!==0&&visit!==4&&d.period===1&&!busy.includes(0)&&!busy.includes(4)
  can.visible=exchange
  ball.visible=wool
  const courier=along([[79,36],[64,26],[46,13]],Math.max(0,Math.min(a-3,76-a))*1.32)
  const outbound=a<38
  if(exchange){
   const delivered=a>=35
   can.position.set(delivered?44.3:courier[0]+.36,delivered?.08:.61,delivered?11.6:courier[1])
  }
  if(wool){
   const x=-67.4-3.15*Math.min(1,a/6)
   ball.position.set(x,deck(x,-64)+1.03,-63.4)
  }
  people.forEach((m,i)=>{
   const site=locationOf(d,i),[,cx,cz]=areas[site]
   let x=cx+(i%2?1.64:-1.65),z=cz+(wet?-1.2:.51),moving=false,yaw=.31
   if(exchange&&i===2&&a<77){
    x=courier[0];z=courier[1];yaw=courier[2]+(outbound?0:PI);moving=courier[3]&&a>3
   }
   if(wool&&i===4){
    x=-67.4-1.96*Math.max(0,Math.min(1,a/4,(14-a)/4))
    moving=a<4||a>10&&a<14;yaw=a<10?-PI/2:PI/2
   }
   if(d.period===2&&i===5){x=-79+Math.sin(a*.36)*2;z=-36+Math.cos(a*.36)*2;yaw=a*.36+PI/2;moving=true}
   if(i===visit){
    const left=Math.max(0,3-(r.seconds-(r.knockedAt??r.seconds)))
    x=parkX+.1;z=parkZ-(2.32+left*1.4)/pitch;moving=left>.05;yaw=0
   }
   m.root.visible=!busy.includes(i)
   m.gone.visible=!m.root.visible
   m.gone.position.set(x,deck(x,z)+1.12,z)
   if(!m.root.visible)return
   const near=distance(x,z)<5&&!moving
   if(!near)m.pause=t+(i===0?.62:.26)
   const talk=near&&t>=(m.pause||0)
   place(m,x,z,talk?Math.atan2(px-x,pz-z):yaw,talk?(talking?'talk':'idle'):moving?'walk':'work',t,dt)
   if(i===visit)m.root.position.y=steps.position.y+.53*Math.min(1,Math.max(0,((z-parkZ)*pitch+3.77)/1.12))
  })
  guests.forEach((m,j)=>{
   const q=a*.14+j*1.54
   const x=j===3?-65+3*Math.sin(q):8*Math.sin(q)-1,z=j===3?34+3*Math.cos(q):26+5*Math.cos(q)
   m.root.visible=d.period!==3||j===0
   if(m.root.visible)place(m,x,z,q+PI/2,'walk',t,dt)
  })
  const cart=env.milkCart
  const [cx,cz,turn]=along([[-60,48],[-37,37],[0,29],[32,27],[79,36]],a*2.75%163)
  cart.position.set(cx,0,cz);cart.rotation.y=turn
  const trail=wet?[[-67,8],[-66,-6],[-76,-16],[-82,-33]]:[[-66,9],[-66,-7],[-60,-28],[-48,-61],[-33,-84]]
  if(dusk)trail.reverse()
  const cycle=wet?73:135
  const phase=a%cycle
  sheep.forEach((m,j)=>{
   const moving=j<9
   m.root.visible=j!==8||r.lambDay<d.day
   if(!m.root.visible)return
   if(j===8){
    const lake=!r.park&&distance(-55,60)<13&&!seated
    const pen=distance(-81,-36)<14
    if(lake||pen){
     const x=lake?-55.8:-81,z=lake?57.5:-36
     if(Math.hypot(lambPos.x-x,lambPos.z-z)>18)lambPos.set(x-9,0,z-5)
     approach(lamb,lambPos,x,z,2.67,t,dt)
     return
    }
   }
   const [x,z,yaw,walk]=moving?along(trail,(phase+cycle-j*1.36)%cycle):[-79+(j-10)*1.27,-38+2*Math.sin(j),j,false]
   place(m,x,z,yaw,walk?'walk':'idle',t+j,dt)
   if(!j){
    tie.material.color.set(r.ribbonDay<d.day?(r.ending==='give'?r.givenColors[0]:'#256b65'):'#bd7946')
    if(dusk&&walk&&distance(x,z)<15&&z> -37&&camera&&camera.getWorldDirection(V()).dot(V(x-px,0,z-pz).normalize())>.42)r.special.return=true
   }
  })
  const [dx,dz,dy]=along(trail,(phase+(mist?6:2))%cycle)
  const whistled=camera&&r.seconds-r.whistleAt<6&&d.period===1&&!wet
  const rest=!late(d)&&seated&&camera&&d.period===1&&!wet
  if(whistled){
   if(distance(dogPos.x,dogPos.z)>15)dogPos.set(px-8,0,pz-4)
   approach(dog,dogPos,px-.75,pz-1.9,4.5,t,dt)
  }else if(rest||dogPos.z>38&&camera&&distance(-60,60)<10){
   if(dogPos.z<30)dogPos.set(-65,0,42)
   approach(dog,dogPos,rest?-59.5:-66,rest?56.9:34,4.5,t,dt,rest)
  }else{
   place(dog,dx+1,dz,dy,'walk',t,dt)
  }
  const pets=[d.pets.find(p=>p.id==='orange'),d.pets.find(p=>p.id!=='orange')]
  for(const [i,m] of [cat,second].entries()){
   const pet=pets[i]
   m.root.visible=pet?!!camera&&pet.follow:!i&&(wet||r.afterRain||r.stories.cat==='stay')
   if(!m.root.visible)continue
   if(!pet){place(m,-81,31,.8,'idle',t,dt);continue}
   const p=tracks[i]
   if(distance(p.x,p.z)>12)p.set(px+(i?1:-1),0,pz+1)
   if(distance(p.x,p.z)>1.75)approach(m,p,px+(i?.56:-.56),pz+.68,3.8,t,dt)
   else place(m,p.x,p.z,Math.atan2(px-p.x,pz-p.z),'idle',t,dt)
  }
  cows.forEach((m,j)=>{
   const q=a*.19-j*.22
   let x=46+j*1.72+Math.sin(q)*2,z=-48+Math.cos(q)*3+j%3*2
   if(j>=5){x=-51.5+(j-5)*3.6+Math.sin(q);z=49+Math.cos(q)*2.3}
   if(j===4){x=78;z=37}
   if(j===0&&r.cowAtBarn){x=80;z=34.9}
   if(j===5&&d.period===0&&!r.park&&!(camera&&r.lambDay<d.day)){x=-53.4;z=55+Math.min(1,a/6)*3}
   if(!j&&r.fedCow&&!r.cowAtBarn){x=48;z=-45}
   if(j===1&&r.fedCow&&!r.cowAtBarn){x=49.4;z=-46}
   const heading=!j&&r.cowAtBarn?.36:Math.sin(q)*1.7+.72
   place(m,x,z,heading,j!==4&&Math.sin(q)>.46&&(!r.fedCow||j>1)?'walk':'idle',t+j,dt)
  })
  if(a<lastBell)lastBell=-10
  if(a-lastBell>(distance(dx,dz)<24?3.1:8)){
   lastBell=a;audio.pastureBell(distance(dx,dz)<24?377:[318,515,734][r.park],.042)
  }
  if(unlocked(d)){
   elders.forEach((m,i)=>place(m,-37+i*3,-136,.3,talking?'talk':'idle',t,dt))
   place(yak,-31,-133-Math.min(17,(r.seconds-(r.village.walk??r.seconds))*1.2),PI,r.village.walk!=null?'walk':'idle',t,dt)
   place(long,-36,-133,.5,'idle',t,dt)
  }
  marker.visible=focus>=0&&!!camera
  if(marker.visible){
   const [x,z]=destination(focus,d)
   marker.position.set(x,deck(x,z)+2.5+.16*Math.cos(t*3),z)
   marker.scale.setScalar(Math.max(1,distance(x,z)/18))
   marker.rotation.y=Math.atan2(px-x,pz-z)
  }
 }
 return {scene,gridPitch:pitch,exterior:coach,obstacles,bounds:[-99,99,-150,84],spawn:V(),yaw:0,pitch:-.07,seat:null,
  position(d){
   refresh(d)
   const [x,z]=destination(14,d)
   this.spawn.set(x,1.55+deck(x,z),z);this.yaw=[-.14,.35,2.58][d.ranch.park]
   this.seat=null;path=[]
  },
  sit(){this.seat={eye:V(-60,1.21,59.12),yaw:0,pitch:-.30}},
  distance(i,pos,d){
   const [x,z]=destination(i,d)
   let dist=Math.hypot(pos.x-x,pos.z-z)
   houses.forEach(([a,b],k)=>{
    if(i===[1,2,2,3,6,10,11][k]&&Math.abs(pos.x-a)<3.65&&Math.abs(pos.z-b)<3.3)dist=0
   })
   return dist
  },
  follow(pos,i,d,direct=false){
   this.direct=direct
   arrivalYaw=[0,0,0,0,0,-.64,-.16,0,PI,.3,.31,0,0,0,PI][i]
   refresh(d);path=routePath(obstacles,pos,destination(i,d))
   this.seat=null
  },
  get following(){return path.length>0},
  step(pos,dt,manual,state){
   if(manual)path=[]
   if(path.length){
    if(this.direct){
     const [x,z]=path.at(-1)
     pos.set(x,1.55+deck(x,z),z)
     path=[];this.direct=false;this.snap=true
     state.targetYaw=arrivalYaw-this.yaw;state.targetPitch=-.05
     return
    }
    let remaining=dt*2.56/pitch
    while(remaining>0&&path.length){
     const [x,z]=path[0],dx=x-pos.x,dz=z-pos.z,l=Math.hypot(dx,dz)
     const [aheadX,aheadZ]=path[Math.min(path.length-1,4)]
     const delta=Math.atan2(pos.x-aheadX,pos.z-aheadZ)-this.yaw-state.targetYaw
     state.targetYaw+=Math.atan2(Math.sin(delta),Math.cos(delta));state.targetPitch=0
     if(l<=remaining){pos.x=x;pos.z=z;remaining-=l;path.shift()}
     else {pos.x+=dx*remaining/l;pos.z+=dz*remaining/l;break}
    }
    if(!path.length){
     const delta=arrivalYaw-this.yaw-state.targetYaw
     state.targetYaw+=Math.atan2(Math.sin(delta),Math.cos(delta))
     state.targetPitch=arrivalYaw===0&&pos.z===24?.26:-.05
    }
   }
   pos.y=1.55+deck(pos.x,pos.z)
  },
  board(parent,d,t){
   const [,x,z]=parking[d.ranch.park]
   seated=false
   if(town.parent!==parent)parent.add(town)
   town.rotation.y=-PI/2;town.position.set(z*pitch,-deck(x,z),-x*pitch)
   update(t,V(x,0,z),d,-1,false)
  },
  draw(t,pos,camera,d,focus,talking){
   if(town.parent!==scene){scene.add(town);town.rotation.y=0;town.position.set(0,0,0)}
   seated=!!this.seat
   sky(Math.min(.1,t-previous),camera,0,d.weather,d.period===2,d.period)
   update(t,pos,d,focus,talking,camera)
  },
  unboard(){town.removeFromParent()}
 }
}
