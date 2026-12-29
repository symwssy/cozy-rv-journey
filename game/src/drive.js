import * as T from 'three'
import {PI,group,block,disk,cord,batch,ink,light,paint,sheet,lettering,seeded} from './studio'
import {regions} from './regions'
import {dashboard,distanceToStop} from './wayfinder'

function citySection(p,index,facades){
 const rnd=seeded(55+index)
 for(const sign of [-1,1]){
  const x=sign*4.39
  block(p,'#9ca0a3',x,.44,0,.39,.9,24)
  block(p,'#232d3d',x,.33,0,.5,.25,24)
  for(let j=0;j<6;j++){
   const z=j*4-10
   block(p,'#e9deb6',sign*2.49,.052,z,.096,.008,1.96)
   block(p,light('#ffad43'),sign*4.18,.61,z,.06,.09,.31)
  }
  if(index<16){
   for(let j=0;j<3;j++){
    const height=8+rnd()*33
    const tower=block(p,facades[j],sign*(12+rnd()*9),height/2-6,j*9-8,7+rnd()*5,height,8,.05)
    tower.castShadow=false
   }
   const lamp=group(p,x,0,0)
   cord(lamp,'#293344',.063,[[0,.6,0],[0,5.9,0],[-sign*.57,6.44,0],[-sign*1.6,6.44,0]])
   block(lamp,light('#ffdf9a'),-sign*1.54,6.399,0,1,.086,.289)
  }else{
   block(p,'#465061',x,2.8,0,.32,6.05,24)
   // Raised service walks cover the grass verge where both roads overlap.
   block(p,'#414a58',sign*3.62,.263,0,1.31,.525,24)
   block(p,'#a4a7a2',sign*2.967,.456,0,.025,.066,24)
   block(p,'#b07438',x*.948,1.36,0,.042,.36,24)
   block(p,'#363d4d',x*.839,5.7,0,.23,2.78,24).rotation.z=sign*.826
   block(p,light('#f9d19b'),x*.72,6.015,0,.129,.1,21.4)
   for(const z of [-9,-3,3,9]){
    block(p,'#263849',x*.958,3,z,.081,4.6,.16)
    block(p,light('#fce7bc'),x*.926,4.06,z,.15,.226,1.21)
   }
  }
 }
 if(index>=16)block(p,'#1e2431',0,6.38,0,8.62,.24,24)
 if(index===13||index===15){
  block(p,'#324650',0,6.11,0,9.1,.122,.12)
  sheet(p,lettering('↑    铃溪镇   ·   出城方向','#125a56','#ffefbf'),0,5.28,.086,6.5,1.52)
 }
 batch(p)
}

function freeway(scene){
 const g=group(scene),rnd=seeded(85)
 const facades=Array.from({length:3},()=>new T.MeshBasicMaterial({map:paint(160,512,(ctx,w,h)=>{
  ctx.fillStyle='#192435';ctx.fillRect(0,0,w,h)
  for(let x=4;x<w;x+=16)for(let y=6;y<h;y+=23){
   ctx.fillStyle=rnd()>.69?(rnd()>.5?'#d39f75':'#94aebf'):'#28384b'
   ctx.fillRect(x,y,12,13)
  }
 })}))
 // One shared deck from the first rail to the tunnel portal. The markings,
 // railings and scenery can still be culled independently in 24 m sections.
 const sections=25,length=24
 const asphalt=paint(512,1024,(ctx,w,h)=>{
  const grain=seeded(147)
  ctx.fillStyle='#48525f';ctx.fillRect(0,0,w,h)
  for(const side of [-1,1]){
   const x=w*(.5+side*.098),track=ctx.createLinearGradient(x-24,0,x+24,0)
   track.addColorStop(0,'#14233000');track.addColorStop(.5,'#14233042');track.addColorStop(1,'#14233000')
   ctx.fillStyle=track;ctx.fillRect(x-24,0,48,h)
  }
  for(let i=0;i<36000;i++){
   ctx.fillStyle=i%3?'#111b2857':'#d2dded38'
   ctx.fillRect(grain()*w,grain()*h,1+grain()*4,1.2)
  }
 })
 asphalt.wrapT=T.RepeatWrapping;asphalt.repeat.y=sections
 const deck=block(g,ink('#ffffff',{map:asphalt,roughness:.43}),0,0,length*(1-sections/2),10,.09,length*sections)
 deck.frustumCulled=false
 const headlights=group(g)
 const beam=new T.SpotLight('#ffe8c8',650,43,.48,.83,1.86)
 beam.position.set(0,1.1,-4.56)
 beam.target.position.set(0,0,-14)
 headlights.add(beam,beam.target)
 for(let i=0;i<sections;i++){
  const p=group(g,0,0,length*(.5-i))
  citySection(p,i,facades)
 }
 // The outside is overexposed from the tunnel. Keep a lit portal covering the
 // far end until both the pasture sky and the country road are in place.
 const haze=new T.MeshBasicMaterial({
  transparent:true,depthWrite:false,toneMapped:false,fog:false,
  map:paint(128,96,(ctx,w,h)=>{
   const gradient=ctx.createLinearGradient(0,0,0,h)
   gradient.addColorStop(0,'#bfddf8');gradient.addColorStop(.52,'#fffcf5')
   gradient.addColorStop(1,'#ede3cf');ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h)
  })
 })
 sheet(g,haze,0,3.14,-575.98,8.64,6.36)
 return {root:g,haze,headlights}
}

export function driver({worldScene,road,rv,keys,trip,state:s,sync,audio}){
 const hud=document.getElementById('drive-panel'),speed=hud.querySelector('strong'),hint=hud.querySelector('span')
 const pad=hud.querySelector('button'),more=document.getElementById('drive-auto')
 let city,offset=0,steer=0,previous='',pedal=0
 pad.onclick=()=>{pedal=pedal>0||s.targetSpeedKmh>0&&pedal===0?-1:1}
 more.onclick=()=>trip.manual(false)
 const navigation=dashboard(rv)
 const sign=group(worldScene,3.65,0,-8)
 disk(sign,'#805b38',0,1.3,0,.07,2.6)
 const board=sheet(sign,lettering('铃溪镇','#246250','#fff6d7'),0,2.35,.081,2.54,.79)
 board.rotation.y=-.26
 const maps=[board.material,...regions.slice(1).map(r=>lettering(r.town,'#246250','#fff6d7'))]
 const wipers=[-.79,.38].map(x=>{
  const pivot=group(rv,x,.917,-4.385)
  disk(pivot,'#30393e',0,0,.005,.043,.041).rotation.x=PI/2
  const arm=group(pivot)
  cord(arm,'#3d474e',.012,[[0,0,0],[-.027,.28,0],[0,.55,.009],[0,.61,.01]])
  block(arm,'#1c242a',0,.608,0,.026,.565,.023,.008)
  for(const s of [-1,1])block(arm,'#56616a',0,.61+s*.128,.013,.026,.021,.019)
  return arm
 })
 return (dt,t)=>{
  const intro=trip.intro,driving=s.manual
  if(driving){
   if(keys.has('KeyS')||keys.has('KeyW'))pedal=0
   const gas=pedal===1||keys.has('KeyW'),brake=pedal===-1||keys.has('KeyS')
   s.targetSpeedKmh=T.MathUtils.clamp(s.targetSpeedKmh+dt*(brake?-26:gas?16:0),0,intro?52:70)
   if(!s.targetSpeedKmh&&pedal<0)pedal=0
   pad.textContent=pedal<0?'继续加速':s.targetSpeedKmh>0?'缓缓停下':'轻踩油门'
   if(s.isDriving!==(s.targetSpeedKmh>0)){s.isDriving=!s.isDriving;sync()}
   const axis=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))
   steer=T.MathUtils.damp(steer,axis,6,dt)
   offset=T.MathUtils.clamp(offset+dt*steer*Math.min(1,s.currentSpeedKmh*.067),-.86,.86)
   if(!axis)offset=T.MathUtils.damp(offset,0,1.35,dt)
   speed.textContent=Math.round(s.currentSpeedKmh)+' km/h'
   hint.textContent=(intro?(trip.km<7.4?'雨夜高架':'穿过隧道'):'手动驾驶')+'　W / S 控速　A / D 微调'
   more.hidden=intro
  }else{offset=T.MathUtils.damp(offset,0,3,dt);pedal=0}
  if(previous!==driving){
   document.body.classList.toggle('driving',driving)
   hud.hidden=!driving;previous=driving
  }
  if(intro){
   city??=freeway(worldScene)
   city.root.position.set(-offset,0,trip.km*50)
   city.headlights.position.copy(city.root.position).negate()
   city.haze.opacity=1-T.MathUtils.smoothstep(trip.km,11.1,11.39)
  }
  if(city)city.root.visible=intro
  road.position.x=-offset
  road.visible=!trip.parked&&(!intro||trip.km>11.1)
  if(intro&&road.visible)road.position.y=-.061
  else road.position.y=0
  navigation(s.chapter,trip)
  sign.visible=trip.nearTown&&!intro
  board.material=maps[s.chapter]
  sign.position.z=-8-distanceToStop(trip)*.24
  const wet=s.weather==='rain'&&(!intro||trip.km<7.4)
  const arc=wet?.32+1.057*Math.sin(audio.wiperPhase(t)):1.495
  for(const blade of wipers)blade.rotation.z=wet?arc:T.MathUtils.damp(blade.rotation.z,arc,9,dt)
 }
}
