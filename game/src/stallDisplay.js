import * as T from 'three'
import {PI,group,mesh,ink,paint,seeded,block,egg,disk,pottery,patch,cord,pool,sheet,batch,bronze,paper,hide} from './studio.js'
import {book,hot} from './recipes.js'
import {createPerson} from './life/index.js'
import {latteArt} from './latteArt.js'

const counterY=.933
const green='#286951',honey='#edaa3f',rust='#b05330'
const smooth=p=>p<=0?0:p>=1?1:p*p*(3-2*p)
const {sin,cos}=Math
function painted(w,h,draw){
 return new T.MeshBasicMaterial({map:paint(w,h,draw),toneMapped:false})
}
// +X points out of the cabin. The service shelf stops shy of the customer's
// chest and the valance hangs beyond the open sash, above the tallest hat.
export function stand(parent){
 const root=group(parent,0,0,0,'stall')
 const bounce=new T.PointLight('#ffe1b4',.61,2.15,1.4)
 bounce.position.set(1.631,1.72,.08)
 root.add(bounce)
 const wood=ink('#e0a066',{map:paint(512,384,(c,w,h)=>{
  const rand=seeded(190)
  c.fillStyle='#ffedcf';c.fillRect(0,0,w,h)
  for(let i=0;i<1100;i++){
   c.beginPath();const x=rand()*w,y=rand()*h
   c.moveTo(x-85,y);c.bezierCurveTo(x-5,y+9,x+19,y-11,x+66,y)
   c.lineWidth=.5+rand()*2;c.strokeStyle=i%3?'#9651272d':'#fff3d47d';c.stroke()
  }
 })})
 const awning=group(root)
 const hinge=group(root,1.485,.933,0)
 const shelf=group(hinge,-1.485,-.933,0)
 const accessories=group(root)
 const patio=group(root)
 // Deck and three return steps let visitors come up from either pavement.
 for(let i=0;i<9;i++)block(root,wood,2.555,-.087,(i-4)*.309,1.16,.081,.306,.012)
 for(const s of [-1,1]){
  for(let i=0;i<3;i++)block(root,wood,2.56,-.233-i*.157,s*(1.54+i*.32),1.16,.07,.316,.01)
  block(root,hide,2.56,-.38,s*1.19,.17,.6,.131,.014)
  disk(awning,bronze,2.894,.988,s*1.314,.027,2.12)
  disk(awning,green,2.894,.952,s*1.314,.022,2.18)
  cord(awning,bronze,.012,[[1.558,2.125,s*1.31],[2.51,2.05,s*1.31],[2.894,1.987,s*1.31]])
  block(shelf,hide,1.727,.73,.963*s,.072,.34,.075,.011).rotation.z=-.87
 }
 block(shelf,hide,1.791,.883,0,.593,.065,2.825,.028)
 block(shelf,wood,1.789,.911,0,.609,.044,2.836,.018)
 block(shelf,bronze,2.083,.918,0,.01,.018,2.786)
 // Scallops are actual cloth edges. Awning stripes alternate across the window.
 const stripe=[green,paper].map(color=>ink(color,{side:T.DoubleSide}))
 for(let j=0;j<15;j++){
  const z=(j-7)*.199
  patch(awning,stripe[j%2],10,4,(u,v)=>[1.563+1.395*v,2.159-.143*v-.024*sin(v*PI),z+(u-.5)*.2])
  patch(awning,stripe[j%2],12,2,(u,v)=>[2.958+.025*v,2.018-v*(.122+.079*Math.sqrt(Math.max(0,4*u*(1-u)))),z+(u-.5)*.2])
 }
 // Ticket board, framed in stained chestnut, hangs from two leather straps.
 const board=group(root,1.876,1.605,-1.119)
 board.rotation.y=-PI/2-.108
 board.rotation.z=.037
 for(const x of [-.219,.219]){
  cord(board,hide,.008,[[x,.164,0],[x,.341,.016],[x,.586,0]])
  disk(board,bronze,x,.151,.03,.016,.017).rotation.x=PI/2
 }
 block(board,hide,0,0,0,.643,.36,.049,.021)
 block(board,bronze,0,0,.024,.601,.327,.013,.006)
 const plate=painted(820,446,(c,w,h)=>{
  c.fillStyle='#1c5048';c.fillRect(0,0,w,h)
  c.textAlign='center';c.textBaseline='middle'
  c.fillStyle='#f7ca7d';c.font='bold 39px Georgia';c.fillText('·   C A F É   ·',w/2,85)
  c.fillStyle='#fff3cf';c.font='bold 112px Microsoft YaHei';c.fillText('窗 边 小 摊',w/2,218,715)
  c.fillStyle='#f7ca7d';c.font='bold 61px Microsoft YaHei';c.fillText('手 作 饮 品',w/2,360)
  for(const x of [107,713]){c.beginPath();c.moveTo(x-65,360);c.lineTo(x+65,360);c.strokeStyle='#f7ca7d';c.lineWidth=4;c.stroke()}
 })
 sheet(board,plate,0,0,.032,.584,.311)
 batch(board)
 const closeSign=group(board,0,-.278,.024,'stallClose')
 const statusLabel=(text,color)=>painted(560,122,(c,w,h)=>{
  c.fillStyle='#ffedc3';c.fillRect(0,0,w,h)
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
  c.font='bold 72px Microsoft YaHei';c.fillText(text,w/2,h/2+4)
  for(const x of [54,w-54]){
   c.beginPath();c.arc(x,h/2,9,0,PI*2);c.fill()
  }
 })
 block(closeSign,hide,0,0,0,.498,.122,.023,.011)
 for(const x of [-.198,.198]){
  cord(closeSign,bronze,.005,[[x,.049,0],[x,.099,0],[x,.134,0]])
  disk(closeSign,bronze,x,.049,.014,.009,.009).rotation.x=PI/2
 }
 batch(closeSign)
 const openLabel=statusLabel('营业中',green),closeLabel=statusLabel('今日打烊','#903e27')
 const status=sheet(closeSign,openLabel,0,0,.012,.468,.102)
 const syrup=group(accessories,1.917,counterY,-1.184)
 for(let j=0;j<3;j++){
  const z=(j-1)*.146,h=[.248,.281,.219][j]
  pottery(syrup,[rust,green,'#dc882c'][j],0,0,z,[[0,0],[.045,0],[.052,.024],[.052,h-.086],[.022,h-.055],[.023,h],[0,h]])
  disk(syrup,paper,0,h-.15,z,.053,.072)
  disk(syrup,bronze,0,h+.005,z,.026,.032)
  egg(syrup,[rust,green,honey][j],-.052,h-.148,z,.004,.024,.015)
 }
 batch(syrup)
 const stack=group(accessories,1.656,counterY,-1.143)
 for(let j=0;j<5;j++){
  const y=j*.024
  disk(stack,paper,0,y+.061,0,.039,.122,.056)
  disk(stack,green,0,y+.118,0,.057,.009)
 }
 disk(stack,rust,0,.054,0,.047,.048,.052)
 egg(stack,paper,-.051,.057,0,.004,.016,.013)
 pool(stack,0,.001,0,.189,.181)
 batch(stack)
 const bell=group(accessories,1.671,counterY,1.114)
 disk(bell,hide,0,.017,0,.089,.035)
 pottery(bell,bronze,0,.033,0,[[.082,0],[.081,.017],[.076,.041],[.064,.058],[.038,.074],[0,.08]])
 disk(bell,bronze,0,.024,0,.091,.007)
 disk(bell,hide,0,.113,0,.007,.039)
 egg(bell,bronze,0,.139,0,.024,.012,.024)
 pool(bell,0,.001,0,.286,.287)
 batch(bell)
 const posy=group(accessories,1.882,counterY,1.196)
 pottery(posy,green,0,0,0,[[0,0],[.073,0],[.11,.074],[.093,.159],[.051,.188],[.054,.213],[0,.214]])
 disk(posy,bronze,0,.206,0,.058,.016)
 pool(posy,0,.001,0,.36,.352)
 for(let i=0;i<7;i++){
  const x=sin(2.4*i)*.105,y=.368+.093*sin(i*5),z=cos(2.4*i)*.127
  cord(posy,'#9a7741',.0035,[[0,.19,0],[x*.4,.247,z*.5],[x,y,z]])
  egg(posy,'#ae994b',.36*x,.276,z*.69,.013,.057,.023).rotation.x=i%2?1:-1
  for(let j=0;j<8;j++)egg(posy,i%2?paper:'#e89948',x,y+.027*sin(j*PI/4),z+.027*cos(j*PI/4),.009,.019,.014).rotation.x=-j*PI/4
  egg(posy,i%2?honey:rust,x-.012,y,z,.02)
 }
 batch(posy)
 const runner=ink('#fff6d9',{map:paint(90,90,c=>{
  c.fillStyle='#fce7cd';c.fillRect(0,0,90,90)
  for(let i=0;i<2;i++){
   c.fillStyle='#a3462770';c.fillRect(13,0,23,90)
   c.fillRect(44,0,4,90);c.fillRect(59,0,4,90)
   c.translate(90,0);c.rotate(PI/2)
  }
 })})
 runner.map.wrapS=runner.map.wrapT=T.RepeatWrapping;runner.map.repeat.set(6,12)
 block(shelf,runner,1.808,counterY+.004,.021,.513,.008,.885)
 // A row of tiny brass-edged star lamps clips to the inner valance.
 const glow=new T.MeshBasicMaterial({color:'#ffdf89',toneMapped:false})
 const wire=z=>1.969-.064*Math.cos(z*PI*1.55)
 cord(awning,hide,.004,Array.from({length:45},(_,i)=>{
  const z=(i-22)*.062
  return [1.66,wire(z),z]
 }))
 for(let i=-5;i<=5;i++){
  const z=i*.244,y=wire(z)
  disk(awning,bronze,1.66,y-.022,z,.009,.052)
  const star=new T.Shape()
  for(let k=0;k<10;k++){
   const a=PI*k/5,r=k%2?.018:.043
   star[k?'lineTo':'moveTo'](r*sin(a),r*cos(a))
  }
  star.closePath()
  mesh(awning,new T.ExtrudeGeometry(star,{depth:.008,bevelThickness:.002,bevelSize:.002,bevelSegments:1}),glow,1.657,y-.068,z).rotation.y=-PI/2
 }
 // The worktop bridges the desk and the open window. The existing brew rig is
 // moved here as a single unit, so it shows the same beans, kettle and cup.
 const work=group(root,0,0,0,'brewBoard')
 block(work,hide,.946,.869,.018,.908,.121,1.268,.025)
 block(work,wood,.946,.934,.018,.921,.022,1.29,.012)
 const sink=group(work,.906,.945,.509,'brewSink')
 disk(sink,bronze,0,0,0,.128,.009)
 disk(sink,'#b2ced2',0,.006,0,.118,.009)
 disk(sink,'#51757b',0,.011,0,.021,.005)
 disk(sink,bronze,.184,.011,0,.041,.025)
 // Outlet is exactly (.906, 1.205, .509) in local RV coordinates.
 cord(sink,bronze,.013,[[.184,0,0],[.184,.197,0],[.169,.302,0],[.063,.333,0],[.005,.298,0],[0,.27,0]])
 disk(sink,bronze,0,.27,0,.018,.02)
 disk(sink,'#284641',0,.261,0,.013,.002)
 mesh(sink,new T.TorusGeometry(.123,.006,6,48),bronze,0,.009,0).rotation.x=PI/2
 for(const s of [-1,1])disk(sink,green,.139,.041,s*.081,.021,.082)
 batch(sink)
 batch(work)
 const stools=[-1,0,1].map(k=>{
  const stool=group(patio,2.43,-.048,.69*k)
  disk(stool,green,0,.594,0,.188,.043,.193)
  disk(stool,wood,0,.552,0,.192,.045,.197)
  mesh(stool,new T.TorusGeometry(.18,.008,6,28),bronze,0,.231,0).rotation.x=PI/2
  for(const s of [-1,1])for(const u of [-1,1]){
   const leg=disk(stool,hide,s*.102,.277,u*.102,.019,.557,.027)
   leg.rotation.x=-.097*u;leg.rotation.z=.097*s
  }
  return batch(stool)
 })
 batch(awning);batch(shelf);batch(root)
 const service=serving(root)
 return {root,board,closeSign,service,
  setClosing(closing){status.material=closing?closeLabel:openLabel},
  setup(level,count){
   const large=level>=2
   awning.visible=large;patio.visible=level>=3;syrup.visible=large
   shelf.scale.z=large?1:.57
   bell.position.z=large?1.114:.493
   posy.position.z=large?1.209:.63
   posy.scale.setScalar(large?.79:.62)
   stack.position.z=large?-1.145:-.548
   board.position.z=large?-1.102:-.794
   board.scale.setScalar(large?1:.77)
   board.position.y=large?1.624:1.598
   bounce.intensity=large?.95:.62
   stools.forEach((o,i)=>{
    o.visible=i<count
    o.position.z=slotZ(i,count)
   })
  },
  fold(fraction,t){
   const f=smooth(fraction)
   hinge.rotation.z=-(1-f)*PI*.495
   awning.scale.x=.05+.95*f
   awning.position.x=1.55*(1-awning.scale.x)
   board.rotation.z=.034+.016*sin(t*1.85)+(1-f)*.064
   board.position.x=1.669+f*.207
   board.visible=f>.4
   work.visible=service.root.visible=f>.91
   accessories.scale.y=patio.scale.y=Math.max(.001,smooth((fraction-.675)/.325))
   accessories.position.y=counterY*(1-accessories.scale.y)
  }
 }
}

// The handover and the drag gesture share a single set of serving props.
function serving(parent){
 const root=group(parent,0,0,0,'stallTray')
 const cup=group(root,1.75,counterY+.012,-.156)
 const options=[hide,'#a34d48','#e68529','#bedb88','#f2bc36'].map((c,i)=>{
  const g=group(cup)
  pottery(g,i<2?paper:c,0,0,0,[[0,0],[.041,0],[.046,.008],[.058,.137],[.055,.14],[.05,.132],[.047,.022],[0,.021]])
  disk(g,c,0,.128,0,.052,.007)
  disk(g,i<2?green:paper,0,.069,0,.058,.05,.061)
  egg(g,i<2?honey:green,-.06,.071,0,.004,.015,.01)
  disk(g,i<2?bronze:paper,0,.137,0,.059,.008)
  if(i<2){
   cord(g,paper,.011,[[0,.104,-.05],[0,.111,-.084],[0,.072,-.091],[0,.044,-.052]])
   const curls=ink('#fff7e3',{transparent:true,opacity:.48,depthWrite:false})
   cord(g,curls,.003,[[.011,.152,0],[.021,.181,.01],[-.001,.215,0],[.014,.229,-.019]])
  }else{
   disk(g,green,0,.179,-.021,.005,.142).rotation.x=-.263
   if(i===4){
    for(const s of [-1,1])egg(g,'#ced3a1',0,.13,s*.02,.019,.012,.019)
    egg(g,'#bb382b',-.009,.151,.039,.009,.028,.034)
    egg(g,'#ffedb8',-.017,.151,.039,.003,.024,.029)
    egg(g,green,-.008,.18,.051,.007,.016,.009).rotation.x=.62
   }else{
    disk(g,paper,0,.171,.04,.045,.012).rotation.z=PI/2
    disk(g,honey,-.007,.171,.04,.04,.006).rotation.z=PI/2
    for(let j=0;j<3;j++)block(g,paper,-.011,.171,.041,.002,.076,.002).rotation.x=PI*j/3
   }
  }
  return batch(g)
 })
 const latte=group(cup)
 disk(latte,'#be8050',0,.142,0,.052,.002)
 const drawFoam=latteArt(latte)
 const parcel=group(root,1.796,counterY+.013,.159)
 block(parcel,'#de9048',0,.057,0,.159,.114,.192,.011)
 block(parcel,'#ffdc88',0,.108,0,.165,.029,.2,.006)
 block(parcel,green,0,.061,0,.168,.125,.028,.003)
 block(parcel,green,0,.062,0,.029,.125,.203,.003)
 for(const s of [-1,1]){
  cord(parcel,green,.007,[[0,.123,0],[0,.151,s*.046],[0,.135,.068*s],[0,.125,s*.03],[0,.124,0]])
 }
 egg(parcel,bronze,0,.138,0,.013)
 batch(parcel)
 cup.visible=parcel.visible=false
 const tray=group(root,1.785,counterY+.01,.004,'stallTray')
 block(tray,hide,0,.011,0,.328,.023,.553,.011)
 block(tray,'#d38b4b',0,.022,0,.297,.006,.506,.002)
 for(const z of [-.269,.269])block(tray,bronze,0,.036,z,.31,.012,.012,.006)
 for(const z of [-.127,.127]){
  disk(tray,paper,0,.031,z,.094,.009)
  disk(tray,green,0,.036,z,.079,.004)
 }
 batch(tray)
 return {
  root,cup,parcel,tray,
  select(name,details){
   cup.visible=!!name;parcel.visible=false
   cup.position.set(1.783,.986,-.123)
   cup.rotation.z=0
   const apple=name==='果汁'&&(details?.fruit==='红苹果'||details?.title==='鲜榨苹果汁')
   const choice=apple?4:hot(name)?(book[name].kind==='tea'?1:0):(book[name]?.kind==='soda'?3:2)
   options.forEach((o,i)=>o.visible=i===choice)
   latte.visible=!!details?.pattern
   drawFoam(details?.pattern,.145)
  }
 }
}

// Solve a two-link reach in the visitor's shoulder space. Translating the target
// through the scene graph keeps the fingers on the handle for each body height.
function reach(shop,model,side,x,y,z,amount){
 if(!amount)return
 const arm=model.root.getObjectByName('arm'+side)
 const fore=arm?.getObjectByName('fore'+side)
 const hand=fore?.getObjectByName('hand'+side)
 if(!hand)return
 const grip=shop.root.localToWorld(new T.Vector3(x,y,z))
 const line=arm.parent.worldToLocal(grip).sub(arm.position)
 const a=fore.position.length(),b=hand.position.length()
 const d=T.MathUtils.clamp(line.length(),Math.abs(a-b)+.001,a+b-.001)
 line.normalize()
 const along=(a*a-b*b+d*d)/(2*d)
 const elbow=new T.Vector3(side*.49,-1,-.42)
 elbow.addScaledVector(line,-elbow.dot(line)).normalize()
 elbow.multiplyScalar(Math.sqrt(Math.max(0,a*a-along*along))).addScaledVector(line,along)
 const down=new T.Vector3(0,-1,0)
 const lower=line.multiplyScalar(d).sub(elbow).normalize()
 const shoulder=new T.Quaternion().setFromUnitVectors(down,elbow.normalize())
 arm.quaternion.slerp(shoulder,amount)
 lower.applyQuaternion(shoulder.invert())
 fore.quaternion.slerp(new T.Quaternion().setFromUnitVectors(down,lower),amount)
}

// Only the duration of the shift changes. Returning the galley to its exact
// placement also preserves any incomplete drink when walking back into town.
export function counterTop(rv){
 const bench=rv.getObjectByName('kitchen-brew-station')
 if(!bench)return ()=>{}
 const before={pos:bench.position.clone(),yaw:bench.rotation.y}
 // Some objects (especially mug steam) update their visibility every frame.
 // Conceal them under a hidden parent so their own state can keep changing.
 const cover=group(rv)
 cover.visible=false
 const mug=rv.getObjectByName('window-mug')
 const desktop=new Set(['journal','map','camera','radio','oldCup','listen'])
 const hidden=rv.children.filter(o=>{
  if(!o.isGroup||o===bench||o===cover)return false
  const {x,y,z}=o.position
  if(desktop.has(o.userData.action)&&x>.48&&x<1.26&&y>.76&&y<.92&&Math.abs(z)<.66)return true
  if(mug&&Math.abs(x-mug.position.x)<.001&&Math.abs(z-mug.position.z)<.001&&
   Math.abs(y-mug.position.y-.129)<.003)return true
  // Keepsakes occupy the narrower ledge behind the worktop.
  return o.children.some(k=>k.position.x===1.348&&k.position.y===.908&&Math.abs(k.position.z)<.66)
 })
 for(const item of hidden)cover.add(item)
 bench.position.set(.84,.945,-.165)
 bench.rotation.y=-PI/2
 return ()=>{
  bench.position.copy(before.pos)
  bench.rotation.y=before.yaw
  for(const item of hidden)rv.add(item)
  cover.removeFromParent()
 }
}

export function slotZ(slot,count){
 return (slot-(count-1)/2)*(count===3?.695:.849)
}

export function visitor(person){
 const m=createPerson(person.look||person.role,person.ch),root=m.root
 if(person.mirror){
  const torso=root.getObjectByName('torso')
  const knot=group(torso,0,1.238,.129)
  egg(knot,'#4b5773',0,0,0,.028,.026,.018)
  patch(knot,ink('#374967',{side:T.DoubleSide}),4,16,(u,v)=>[
   (u-.5)*(.033+.025*v),-.282*v-.016*(1-Math.abs(2*u-1))*v,.013*sin(v*PI)+.008*v
  ])
  cord(knot,'#9e7a4b',.003,[[-.095,-.064,-.015],[-.072,-.112,.002],[-.039,-.064,.005]])
 }
 return m
}

function restorePose(person){
 if(person.bones)for(const [bone,q] of person.bones)bone.quaternion.copy(q)
 person.bones=null
}

export function release(person){
 restorePose(person)
 person.model.root.removeFromParent()
}

export function moveVisitor(person,dt,t,level){
 const {model,phase,elapsed,z}=person
 const o=model.root
 restorePose(person)
 const arrival=phase==='coming'
 const transit=arrival||phase==='leaving'
 const side=z<-.01?-1:z>.01?1:arrival?-1:1
 const distance=Math.abs(3.42*side-z)
 const duration=distance/(arrival?1.39:1.72)
 const k=transit?Math.min(1,Math.max(0,elapsed)/duration):1
 const approach=arrival?k:transit?1-k:1
 const striding=transit&&elapsed>=0&&approach<.973
 const turn=smooth((approach-.763)/.237)
 const point=z+(side*3.42-z)*(1-approach)
 let y=-.68
 for(let i=0;i<4;i++)y+=.158*smooth((2.45-.32*i-Math.abs(point))/.237)
 model.update(dt,t,striding?'walk':phase==='ready'||phase==='served'?'talk':'idle')
 const figure=o.getObjectByName('figure')
 const sit=level<3?0:person.ch!==0?smooth((approach-.925)/.075):
  phase==='handing'?smooth((elapsed-.31)/.52):phase==='served'?1:
  phase==='leaving'&&person.drink?1-smooth(elapsed/.32):0
 if(sit>0){
  // Rest the hips on the stool, preserving the guest's original proportions.
  y-=sit*(.699*figure.scale.y-.612)
  for(const side of [-1,1]){
   const thigh=o.getObjectByName('thigh'+side),shin=o.getObjectByName('shin'+side)
   thigh.rotation.x-=1.34*sit
   shin.rotation.x+=1.49*sit
  }
 }
 o.position.set(2.39+.362*(1-turn),y,point)
 o.rotation.y=(arrival?side===1?PI:0:side===1?0:PI)*(1-turn)-PI/2*turn
 if(person.mirror){
  const head=o.getObjectByName('head')
  head.rotation.x+=.294*(1-(phase==='served'?1:phase==='handing'?smooth(elapsed-.59):0))
 }
 return k===1
}

export function handOver(shop,guest,level){
 const {cup,parcel}=shop.service
 const {elapsed,model,z}=guest
 // At the upgraded pasture bar, let the guest settle and savour the first sip.
 const t=level>=3&&guest.ch===0?elapsed-.76*smooth((elapsed-1.04)/1.18):elapsed
 guest.bones=['arm-1','fore-1','arm1','fore1'].map(key=>model.root.getObjectByName(key))
   .filter(Boolean).map(bone=>[bone,bone.quaternion.clone()])
 const p=smooth(t/.53),lift=smooth((t-.56)/.48),lower=smooth((t-1.4)/.45)
 const sip=lift-lower
 const height=model.root.getObjectByName('figure').scale.y
 cup.position.set(1.783+.217*p+.178*lift,.986+.029*sin(p*PI)+sip*(1.36*height-(hot(guest.drink)?1.043:1.101)+model.root.position.y)-.26*lower,-.123+.09*sip)
 cup.rotation.z=-.25*sip
 reach(shop,model,-1,cup.position.x,cup.position.y+.071,z+cup.position.z-.083,p*(1-smooth((t-1.67)/.36)))
 if(guest.bill.gift){
  const give=smooth((t-.65)/.42),slide=smooth((t-1.18)/.51)
  parcel.visible=t>.62
  parcel.position.set(2.206-.2*give-.22*slide,.986-.182*(1-give),.131)
  parcel.rotation.y=.23*(1-slide)
  reach(shop,model,1,parcel.position.x+.089,parcel.position.y+.064,z+.135,smooth((t-.47)/.5)*(1-smooth((t-1.47)/.41)))
 }
 if(t<2.04)return false
 cup.visible=false
 return true
}
