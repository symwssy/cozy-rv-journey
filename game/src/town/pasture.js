import {MathUtils} from 'three'
import {PI,group,block,egg,cord,sheet,lettering,disk,pool,batch,paper,hide,bronze,seeded} from '../studio.js'
import {createAnimal} from '../life/index.js'
import {workshopReady} from '../progress.js'

const oak='#ba7241',green='#386457',red='#b04931',flax='#f6d8a2'
function board(p,text,x,y,z,w){
 block(p,hide,x,y,z,w,.31,.064,.03)
 sheet(p,lettering(text,green,flax),x,y,z+.034,w-.044,.26)
 for(const side of [-1,1])disk(p,bronze,x+side*(w/2-.053),y,z+.04,.017,.014).rotation.x=PI/2
}
function repairSign(p){
 const stand=group(p,2.65,0,14.1,'point16')
 stand.rotation.y=-.23
 for(const side of [-1,1]){
  block(stand,oak,side*.44,.66,0,.092,1.33,.106,.014)
  block(stand,hide,side*.44,.49,-.215,.078,1.05,.086,.01).rotation.x=.41
 }
 board(stand,'工匠改装牌',0,1.14,.061,1.16)
 block(stand,green,0,.752,.074,.92,.46,.06,.016)
 // A little caravan with a varnished roof and brass hubs.
 block(stand,flax,0,.768,.114,.645,.228,.022,.011)
 block(stand,red,-.062,.901,.117,.532,.053,.036,.016)
 for(const x of [-.21,-.04,.21])block(stand,green,x,.801,.135,.113,.087,.012)
 for(const x of [-.19,.19]){
  disk(stand,hide,x,.656,.143,.061,.026).rotation.x=PI/2
  disk(stand,bronze,x,.656,.161,.025,.014).rotation.x=PI/2
 }
 pool(stand,0,.006,-.13,1.64,.87,.48)
 return batch(stand)
}

// The lean-to continues the pump canopy to the north. The dry end faces the lane.
function catPorch(p){
 const porch=group(p,-4.63,0,13.22)
 porch.rotation.y=PI/2
 for(const s of [-1,1]){
  block(porch,hide,s*.927,.85,-.51,.082,1.7,.09,.012)
  block(porch,oak,s*.927,1.55,0,.085,.079,1.39).rotation.x=.12
  block(porch,hide,s*.927,1.37,-.28,.06,.56,.068).rotation.x=.87
 }
 for(let i=0;i<7;i++)block(porch,oak,0,.12+i*.201,-.54,1.885,.194,.076,.01)
 for(let i=-6;i<=6;i++){
  const x=i*.166
  block(porch,i%3?'#537d6b':green,x,1.635,0,.17,.072,1.55,.019).rotation.x=.12
  block(porch,green,x,1.504,.743,.172,.129,.053,.025)
 }
 for(let i=0;i<9;i++)block(porch,'#ae7046',0,.029,-.455+i*.119,1.81,.049,.113,.009)
 board(porch,'铃 溪 驿 站',0,1.04,-.47,1.22)
 const rand=seeded(73)
 for(let i=0;i<64;i++){
  const a=i*2.4,r=.52*Math.sqrt(rand())
  block(porch,i%3?flax:'#c98836',r*Math.cos(a),.065+.015*rand(),.085+r*.65*Math.sin(a),.199,.01,.01).rotation.y=a
 }
 disk(porch,green,-.58,.11,.279,.117,.11,.163)
 disk(porch,'#a2dde5',-.58,.169,.279,.145,.008)
 for(let i=0;i<3;i++)block(porch,i===1?red:paper,.63,.09+i*.069,-.131,.242,.068,.34,.024)
 pool(porch,0,.004,0,2.8,2,.62)
 batch(porch)
}

function pasturePen(p){
 const pen=group(p,5.15,0,9.51,'point17')
 const timber=group(pen)
 block(timber,'#879d52',2.66,-.016,0,5.32,.041,3.64,.016)
 for(const side of [-1,1]){
  for(let k=0;k<=4;k++){
   const z=k*.91-1.82,x=side<0?0:5.32
   block(timber,oak,x,.414,z,.114,.828,.114,.014)
   block(timber,flax,x,.811,z,.126,.072,.126,.017)
  }
  for(let k=1;k<5;k++)block(timber,oak,k*1.064,.41,side*1.82,.117,.82,.117,.014)
  for(const y of [.258,.593]){
   block(timber,'#d7a365',2.66,y,side*1.82,5.32,.123,.061,.012)
   block(timber,'#d7a365',side<0?0:5.32,y,0,.066,.106,3.64,.012)
  }
 }
 const sign=group(pen,-.065,.655,1.21)
 sign.rotation.y=-PI/2
 board(sign,'铃 溪 牧 栏',0,0,0,1)
 batch(sign)
 const rand=seeded(31)
 for(let i=0;i<68;i++){
  const z=3.38*rand()-1.69,x=rand()*5.1,h=.064+rand()*.1
  egg(timber,i%3?'#94ac48':'#c8c567',x,h*.6,z,.027,h,.035).rotation.z=rand()-.5
  if(i%5===0)egg(timber,flax,x,h*1.5,z,.043,.033,.043)
 }
 batch(timber)
 const herd=[['sheep',1.12,-.23,-1.48],['cow',3.02,.91,-1.89],['sheep',4.28,-.81,-1.43]].map(([kind,x,z,yaw])=>{
  const animal=createAnimal(kind)
  pen.add(animal.root)
  animal.root.position.set(x,0,z)
  animal.root.rotation.y=yaw
  pool(pen,x,.009,z,kind==='cow'?2.45:1.55,kind==='cow'?1.26:.91,.54)
  return animal
 })
 const head=herd[0].root.getObjectByName('head')
 const bunch=group(pen,-.09,.84,-.23)
 for(let i=-5;i<=5;i++)cord(bunch,i%2?'#afc65a':'#639039',.013,[[0,0,i*.009],[.17,.047,i*.018],[.35,.02+i*.019,i*.021]])
 batch(bunch)
 let feeding=0
 return {feed(){feeding=4},update(dt,t,near){
  feeding=Math.max(0,feeding-dt)
  bunch.visible=feeding>0
  if(!near)return
  herd.forEach((animal,i)=>animal.update(dt,t+i*1.87,'idle'))
  const nibble=Math.min(1,feeding*1.4,(4-feeding)*1.4)
  bunch.position.y=.765
  herd[0].root.position.x=1.12-.19*nibble
  bunch.position.x=-.44+.38*nibble
  bunch.scale.setScalar(Math.min(1,feeding*.5))
  head.rotation.y+=.21*Math.sin(t*.46)
  head.rotation.x+=.09*nibble*Math.sin(13*t)
  const neck=herd[0].root.getObjectByName('neck')
  neck.position.y=MathUtils.lerp(neck.position.y,.827,nibble)
  neck.rotation.x=MathUtils.lerp(neck.rotation.x,-.14,nibble)
 }}
}

function marketMemories(root){
 const parcel=group(root,12.22,.905,3.73,'point9')
 block(parcel,'#c48a54',0,.152,0,.442,.301,.422,.012)
 for(const side of [-1,1]){
  block(parcel,flax,0,.152,side*.211,.027,.306,.009)
  block(parcel,flax,side*.222,.152,0,.009,.306,.027)
  cord(parcel,flax,.007,[[0,.305,0],[.068*side,.366,0],[.101*side,.32,.019],[0,.305,0]])
 }
 block(parcel,flax,0,.306,0,.026,.007,.417)
 block(parcel,flax,0,.306,0,.445,.007,.027)
 block(parcel,paper,.095,.181,.216,.136,.087,.005)
 batch(parcel)
 const opened=group(root,12.48,.905,3.91,'point9')
 for(let i=0;i<5;i++)block(opened,i%2?flax:'#b67948',0,.014*i+.01,.031,.48,.014,.349,.005).rotation.y=.05*i
 disk(opened,green,-.078,.114,0,.143,.078,.093)
 disk(opened,bronze,-.078,.189,0,.037,.121)
 disk(opened,bronze,-.078,.253,0,.121,.038,.166)
 for(let i=0;i<3;i++)egg(opened,red,-.164+.089*i,.317,.026*(i%2),.053,.065,.06)
 batch(opened)
 const ribbon=group(root,6,.92,4.06,'point4')
 block(ribbon,oak,0,.025,0,.79,.054,.053,.017)
 for(const s of [-1,0,1]){
  const x=.195*s
  block(ribbon,[red,green,'#edac44'][s+1],x,-.186,0,.15,.48,.034,.009)
  for(let i=0;i<6;i++){
   block(ribbon,flax,x,-.037-.064*i,.019,.043,.043,.004).rotation.z=PI/4
   block(ribbon,flax,x-.062+.025*i,-.457,0,.012,.079,.011)
  }
 }
 batch(ribbon)
 return second=>{parcel.visible=!second;opened.visible=ribbon.visible=second}
}

export function pastureTown(parent){
 const root=group(parent)
 const sign=repairSign(root),market=marketMemories(root),graze=pasturePen(root)
 catPorch(root)
 const fence=[4.89,10.76,7.4,11.6],porch=[-5.44,-3.91,12.08,14.34],stand=[1.86,3.41,13.48,14.49]
 return {
  bounds:[fence,porch,stand],
  feed:graze.feed,
  update(dt,t,pos,d){
   root.visible=!d.ending&&d.chapter===0
   if(!root.visible)return
   sign.visible=workshopReady(d)
   graze.update(dt,t,Math.hypot(pos.x-7,pos.z-9.5)<28)
   market(d.visit>1||d.station===2)
  }
 }
}
