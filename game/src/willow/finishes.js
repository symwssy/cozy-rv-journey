import * as T from 'three'
import {block,egg,group,paint,pottery,disk,cord,sheet,batch,PI,bronze,ink} from '../studio'
import {skylight} from './roof'
import {stockCabin} from './stock'

function fabricPattern(floral){
 const tx=paint(512,512,(g,w,h)=>{
  g.fillStyle='#fff3dc';g.fillRect(0,0,w,h)
  if(floral){
   for(let y=0;y<6;y++)for(let x=0;x<5;x++){
    g.save()
    g.translate((x+.32+.32*(y%2))*w/5,(y+.5)*h/6)
    g.rotate(Math.cos(x*3+y*8)*.47)
    g.fillStyle='#52826e'
    for(const s of [-1,1]){
     g.beginPath();g.ellipse(8*s,13,4,11,s*.73,0,PI*2);g.fill()
    }
    g.fillStyle=['#cf796e','#b482a6','#e6b054'][(x+2*y)%3]
    for(let j=0;j<5;j++){
     g.rotate(PI*2/5);g.beginPath();g.ellipse(0,-9,6,9,0,0,2*PI);g.fill()
    }
    g.fillStyle='#ffdf8e';g.beginPath();g.arc(0,0,5,0,PI*2);g.fill()
    g.restore()
   }
  }else{
   for(let n=0;n<2;n++){
    for(let i=0;i<4;i++){
     g.fillStyle='#5f756a45';g.fillRect(i*128,0,49,h)
     g.fillStyle='#47726d77';g.fillRect(i*128+30,0,3,h)
     g.fillStyle='#9f664e85';g.fillRect(i*128+76,0,6,h)
    }
    g.translate(w,0);g.rotate(PI/2)
   }
  }
  g.fillStyle='#814f2414'
  for(let j=0;j<h;j+=3)g.fillRect(0,j,w,1)
  for(let i=0;i<w;i+=2)g.fillRect(i,0,1,h)
 })
 tx.wrapS=tx.wrapT=T.MirroredRepeatWrapping
 return tx
}

function shelf(parent){
 const rail=group(parent,-1.286,1.797,1.386,'packing')
 for(const y of [0,.292])block(rail,'#a36541',0,y,0,.286,.044,1.46,.01)
 for(const z of [-.688,.294,.688])block(rail,'#b37844',0,.135,z,.261,.305,.04,.008)
 block(rail,'#77452b',-.124,.149,0,.023,.26,1.34)
 for(let j=0;j<8;j++){
  const z=-.6+j*.093,h=.156+.057*Math.abs(Math.cos(j*1.7))
  block(rail,['#598c83','#dba459','#ecccc0','#426372','#a85641'][j%5],.028,.023+h/2,z,.178,h,.073,.009)
  for(const k of [-1,1])block(rail,'#ffdd8f',.116,.023+h/2+k*h*.31,z,.005,.012,.059)
 }
 for(let j=0;j<2;j++){
  const z=.413+j*.16
  pottery(rail,j?'#87b5a6':'#f3dbbf',0,.023,z,[[0,0],[.055,0],[.067,.016],[.067,.075],[.065,.079],[.059,.075],[.058,.007],[0,.006]])
  cord(rail,bronze,.007,[[.063,.082,z],[.103,.075,z],[.101,.05,z],[.063,.039,z]])
 }
 batch(rail)
}

function completeWindow(parent){
 const cornice=group(parent,1.202,2.198,0,'curtain')
 block(cornice,'#b88050',.075,.01,0,.216,.091,3.49,.036)
 block(cornice,bronze,-.034,-.006,0,.011,.013,3.366,.003)
 for(const s of [-1,1]){
  block(cornice,'#ad6742',.101,-.034,s*1.678,.192,.128,.149,.037)
  egg(cornice,bronze,-.013,-.027,s*1.678,.021,.026,.026)
 }
 batch(cornice)
}

export function finishes(rv,refs,wood,salon,chime){
 const hatch=skylight(rv)
 completeWindow(wood);shelf(wood)
 // Keep paint, cloth and the cupboards independent of the tinted walls.
 const walls=rv
 let panels,roof,panelsMap
 const boards=[]
 walls.traverse(o=>{
  if(!o.name.startsWith('interior_'))return
  if(o.material.name==='Dune')roof=o.material
  if(o.material.name==='Maple'&&o.geometry.boundingBox?.max.y>1&&o.geometry.boundingBox.min.y<.1){
   panels=o.material.clone();o.material=panels;panelsMap=panels.map
  }
  if(o.geometry.boundingBox?.max.y<.02&&o.material.map){
   const tint=o.material.clone()
   boards.push({tint,colour:o.material.color.clone()})
   o.material=tint
  }
 })
 const stock=stockCabin(rv,refs)
 const gingham=fabricPattern(false),sprigs=fabricPattern(true)
 const drape=refs.curtains[0].material,linen=drape.map
 const plaid=refs.blanket.material,quilt=plaid.clone();quilt.map=sprigs
 const pad=refs.pad.material.clone();pad.map=linen;pad.color.set('#b5c2ca')
 const cabinLights=rv.children.filter(o=>o.isPointLight&&o.position.y>=2)
 const ceilingTone=new T.Color('#d2eaff')
 let lightTime
 const lamp=new T.PointLight('#ffad51',0,2.003,1.31)
 lamp.position.set(.917,1.884,-.092);rv.add(lamp)
 // Empty glass shell with painted rim, striker and paper tag around the old pivot.
 const glass=ink('#8ccfca',{transparent:true,opacity:.52,roughness:.16,side:T.DoubleSide,depthWrite:false})
 pottery(chime,glass,0,-.167,0,[[.056,0],[.06,.008],[.06,.039],[.054,.069],[.028,.088],[.01,.096]])
 disk(chime,'#56a9a0',0,-.166,0,.059,.009)
 egg(chime,bronze,0,-.176,0,.012,.019,.012)
 for(let i=0;i<7;i++){
  const a=i*PI*2/7
  egg(chime,'#f5e5be',.06*Math.cos(a),-.142,.06*Math.sin(a),.006)
 }
 const sprout=group(rv,1.101,.969,-.817,'succulent')
 for(let j=0;j<3;j++){
  const a=2*PI*j/3
  const leaf=egg(sprout,j===2?'#c6d87f':'#94c969',Math.cos(a)*.014,0,Math.sin(a)*.014,.012,.027,.014)
  leaf.rotation.z=-Math.cos(a)*.47;leaf.rotation.x=Math.sin(a)*.47
 }
 refs.animateDecor=(t,d,weather)=>{
  const mix=lightTime==null?1:1-Math.exp(-3*(t-lightTime))
  lightTime=t
  cabinLights.forEach(o=>o.color.lerp(ceilingTone,mix))
  if(chime.visible){
   chime.rotation.x=(.083*Math.sin(t*2.7)+.062*Math.sin(t*1.7))*(d.station?.5:1)
   chime.rotation.y=.29*Math.sin(t*2.1)+.08
   chime.rotation.z=.071*Math.cos(t*2.18)
  }
  lamp.intensity=refs.fairyLights.visible&&refs.hasFairy?.74+.045*Math.cos(1.5*t):0
  hatch.animate(t,d.period,weather)
 }
 return (d,colour,clothTone)=>{
  const {wall,ornament,cloth,bedding}=d.worn
  stock(d)
  if(panels){
   panels.color.set(colour)
   panels.map=wall===3?sprigs:panelsMap
  }
  if(roof)roof.color.set(d.build>1?'#f9d397':d.build?'#fbe1b5':'#ddd9cf')
  const muted=new T.Color(d.build?'#b09475':'#a89e94')
  boards.forEach(({tint,colour})=>tint.color.copy(colour).lerp(muted,d.build>=2?0:.69))
  const furnished=Object.keys(d.worn).some(slot=>slot!=='shell')||d.goods.includes(0)
  const stockTone=furnished?'#fff1dc':'#d2eaff'
  ceilingTone.set(!d.build?stockTone:d.build>1?'#ffd3a2':d.mood>1?'#ffe5c0':'#fff6e6')
  cabinLights.forEach(o=>{
   o.intensity=d.build>1?1.68:1.5
  })
  refs.hasFairy=refs.fairyFixture.visible=ornament===0
  refs.bunting.visible=d.build>=1
  refs.cushion.visible=d.build>=1||!!d.prize||!!d.cat
  refs.pad.material=d.cat||d.build>=1?plaid:pad
  refs.bedThrow.visible=!!d.build&&bedding!==3
  refs.runner.visible=d.build>=1||bedding===3
  refs.blanket.material=bedding===3?quilt:plaid
  refs.looseDrapes=cloth==null&&!d.build&&!d.goods.includes(2)
  if(!d.goods.includes(2))refs.ties.forEach(o=>o.material.color.set(cloth===0?'#b78c60':'#ffe7c9'))
  drape.map=cloth===1||cloth===4?gingham:linen
  drape.color.set(cloth==null&&!d.build?'#8198ad':clothTone)
  if(drape.transparent!==(cloth===2))drape.needsUpdate=true
  drape.transparent=cloth===2;drape.opacity=cloth===2?.76:1
  drape.depthWrite=cloth!==2
  sprout.visible=d.mood>=3
  sprout.scale.setScalar(d.mood===3?.68:1)
  hatch.set(d.build>=3)
 }
}
