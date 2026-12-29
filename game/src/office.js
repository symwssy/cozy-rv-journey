import * as T from 'three'
import {PI,V,group,ink,light,paint,photo,block,disk,egg,cord,sheet,batch,seeded,lettering,paper} from './studio'
import {oldCup,headphones,succulent} from './keepsakes'

const trim='#344969',mist='#adbdc8',midnight='#142137',desk='#8e9aa7',fog='#466080'
function memo(){
 return paint(560,784,(c,w,h)=>{
  c.fillStyle='#fffdf7';c.fillRect(0,0,w,h)
  c.fillStyle='#2b4055';c.font='22px serif';c.fillText('人力资源部    /    人事通知',43,73)
  c.font='22px Georgia';c.fillText('No. 0317',417,73)
  c.fillRect(43,114,474,2)
  c.font='bold 39px serif';c.fillText('解除劳动合同通知书',92,216)
  c.fillStyle='#5b6d83';c.font='23px serif'
  ;['因公司业务调整，您所在的岗位','将被撤销。请于今日完成交接，','将工牌留在桌面。','感谢您过去三年零四个月的付出。'].forEach((s,i)=>c.fillText(s,53,316+i*55))
  c.font='22px serif';c.fillText('人力资源部',358,621)
  c.strokeStyle='#b14146';c.lineWidth=5
  c.beginPath();c.arc(417,607,67,0,2*PI);c.stroke()
  c.fillStyle='#b14146';c.font='bold 25px serif';c.fillText('人事专用',366,588)
  c.fillStyle='#2b4055';c.fillRect(43,727,475,2)
 })
}
function workbench(p,x,z,active,clock){
 const g=group(p,x,0,z)
 for(const sign of [-1,1]){
  block(g,trim,sign*1.135,.369,0,.052,.738,.886)
  block(g,fog,sign*1.205,1.074,0,.048,.64,1.045,.019)
  block(g,midnight,sign*1.205,1.396,0,.053,.024,1.016)
 }
 block(g,desk,0,.73,0,2.41,.055,1.04,.017)
 block(g,trim,0,.68,.448,2.395,.075,.04)
 block(g,fog,0,1.083,-.498,2.402,.677,.049)
 block(g,midnight,0,1.42,-.498,2.408,.027,.052)
 block(g,trim,-.853,.344,.024,.477,.66,.89,.02)
 for(let i=0;i<3;i++){
  block(g,desk,-.853,.14+i*.212,.483,.461,.196,.036,.009)
  block(g,trim,-.853,.17+i*.212,.504,.143,.026,.013)
 }
 block(g,trim,-.286,.777,-.29,.432,.037,.279,.013)
 block(g,midnight,-.286,.987,-.322,.094,.435,.055,.012)
 block(g,midnight,-.286,1.219,-.267,.9,.528,.054,.023)
 if(active){
  sheet(g,clock,-.286,1.227,-.237,.86,.474).userData.action='rise'
  for(let i=0;i<4;i++)block(g,[mist,'#e5ac77','#8fa897','#6d718d'][i],-.987+.093*i,1.181+Math.sin(i)*.023,-.471,.084,.101,.003).rotation.z=.063*i
 }
 block(g,midnight,-.37,.775,-.037,.512,.031,.149,.008)
 for(let j=0;j<5;j++)for(let i=0;i<15;i++)block(g,trim,-.6+i*.033,.797,-.096+j*.029,.03,.014,.025)
 egg(g,midnight,.012,.78,-.043,.045,.029,.069)
 for(let i=0;i<4;i++){
  block(g,[trim,midnight,mist,fog][i],-.992+i*.069,.946,-.29,.066,.374,.26)
  block(g,'#dce1df',-.992+i*.069,.973,-.159,.047,.147,.004)
 }
 if(!active){
  const chair=group(g,-.18,0,.91)
  chair.rotation.y=x*.16
  block(chair,trim,0,.51,0,.58,.105,.533,.052)
  block(chair,midnight,0,.899,.247,.606,.681,.096,.046).rotation.x=.13
  disk(chair,midnight,0,.245,0,.053,.458)
  for(let j=0;j<5;j++)block(chair,trim,.135*Math.sin(j*1.257),.079,.135*Math.cos(j*1.257),.047,.065,.31).rotation.y=j*1.257
  batch(chair)
 }
 return batch(g)
}
export function office(){
 const scene=new T.Scene(),room=group(scene)
 scene.background=new T.Color('#13213a')
 const city=new T.MeshBasicMaterial({map:photo('city-night.jpg'),color:'#9bb1d9',toneMapped:false,side:T.DoubleSide})
 sheet(room,city,0,2,-9.7,28,12)
 for(const s of [-1,1])sheet(room,city,s*9,2,0,25,12).rotation.y=PI/2
 block(room,trim,0,3.55,0,15,.17,14)
 block(room,trim,0,1.7,6.8,15,3.6,.15)
 const carpet=ink('#ffffff',{map:paint(512,512,(c,w,h)=>{
  const rand=seeded(47)
  c.fillStyle='#233656';c.fillRect(0,0,w,h)
  for(let j=0;j<45000;j++){c.fillStyle=j%2?'#7d9bbc2a':'#12162033';c.fillRect(rand()*w,rand()*h,6,1.3)}
  c.strokeStyle='#131d37';c.lineWidth=3
  for(let k=0;k<8;k++)for(let j=0;j<8;j++)c.strokeRect(64*k,64*j,64,64)
 })})
 carpet.map.wrapS=carpet.map.wrapT=T.RepeatWrapping;carpet.map.repeat.set(4,4)
 block(room,carpet,0,-.066,0,15,.13,14)
 const pane=ink('#88b3cf',{opacity:.155,transparent:true,depthWrite:false})
 for(const side of [-1,1]){
  for(let i=-3;i<=3;i++){
   block(room,midnight,side*7.36,1.78,i*2.21,.138,3.56,.104)
   block(room,midnight,side*7.36,1.12,i*2.21,.136,.081,2.215)
  }
  block(room,pane,side*7.39,1.78,0,.025,3.56,13.8)
 }
 for(let i=-5;i<=5;i++){
  block(room,midnight,1.713*i+2.466,1.737,-5.781,.092,3.474,.113)
  if(i!==0)block(room,trim,1.713*i+1.61,.592,-5.781,1.656,1.184,.14)
 }
 const exit=group(scene,1.61,0,-5.748,'exit'),hinges=[]
 for(const s of [-1,1]){
  const hinge=group(exit,s*.794,0,0)
  hinges.push({hinge,s})
  block(hinge,midnight,0,1.319,0,.066,2.638,.115)
  block(hinge,pane,-s*.397,1.317,0,.789,2.635,.066)
  block(hinge,mist,-s*.662,1.15,.123,.033,.65,.059,.016)
  for(const h of [.88,1.42])block(hinge,mist,-s*.662,h,.068,.033,.033,.102)
  block(hinge,trim,-s*.765,1.319,0,.024,2.638,.077)
 }
 sheet(exit,lettering('出 口    EXIT','#14504b','#efffee'),0,2.68,.07,.66,.173)
 block(exit,light('#8df3d5'),0,2.816,0,.696,.044,.132)
 // Reflected light from the low-level evacuation lamps marks the way
 // around the desk, even when the box hides the near part of the floor.
 const spill=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  map:paint(96,96,g=>{
   const fade=g.createRadialGradient(48,48,0,48,48,48)
   fade.addColorStop(0,'#6ae4bf77');fade.addColorStop(1,'#55c9ac00')
   g.fillStyle=fade;g.fillRect(0,0,96,96)
  })})
 for(let i=0;i<3;i++){
  const z=1.25-i*2.999
  block(room,midnight,2.455,.255,z,.068,.103,.47,.014)
  block(room,light('#75d7b5'),2.417,.255,z,.014,.04,.382)
  sheet(room,spill,2.293,.004,z,1.68,1.3).rotation.x=-PI/2
  // Eye-level aisle markers stay visible above the box flaps.
  block(room,midnight,2.443,1.281,z+.532,.111,.178,.023,.008)
  for(const s of [-1,1])block(room,light('#8be4bd'),2.443+s*.015,1.306,z+.545,.013,.05,.005).rotation.z=s*.69
  block(room,light('#8be4bd'),2.443,1.277,z+.545,.012,.073,.005)
  sheet(room,spill,2.443,1.281,z+.55,.43,.43)
 }
 const exitLight=new T.PointLight('#61cdb5',1.26,4,1.6)
 exitLight.position.set(1.61,1.94,-5.1)
 scene.add(exitLight)
 sheet(room,spill,1.61,.004,-5.47,2.6,2.15).rotation.x=-PI/2
 for(const side of [-1,1])block(exit,light('#76cdb6'),side*.79,.26,.072,.028,.35,.028)
 const clock=new T.MeshBasicMaterial({toneMapped:false,map:paint(960,540,c=>{
  const g=c.createLinearGradient(0,0,960,540);g.addColorStop(0,'#0f2444');g.addColorStop(1,'#287993')
  c.fillStyle=g;c.fillRect(0,0,960,540)
  for(let j=0;j<24;j++){
   c.beginPath();c.strokeStyle='#b5eeff35';c.lineWidth=3;c.moveTo(0,433+j*6);c.bezierCurveTo(400,79,630,842-j*9,960,j*13);c.stroke()
  }
  c.fillStyle='#e3f8ff';c.font='106px Georgia';c.fillText('21:40',325,268)
  c.font='26px Microsoft YaHei';c.fillText('工作站已锁定    ·    0317',328,339)
 })})
 const obstacles=[]
 for(let row=0;row<3;row++){
  const z=1.25-2.999*row
  for(const x of [-5.31,-2.86,-.41,3.65,6.1]){
   const mine=!row&&x===-.41
   if(x===-.41&&row)continue
   workbench(room,x,z,mine,clock)
   obstacles.push([x-1.397,x+1.397,z-.723,z+.748])
   if(!mine)obstacles.push([x-.751,x+.374,z+.34,z+1.47])
  }
 }
 for(const x of [-5,-.36,4.4])for(const z of [-4.4,-1.25,1.91,5.16]){
  block(room,midnight,x,3.417,z,2.22,.085,.59)
  block(room,light(x===-.36&&z===1.91?'#d6f4ff':'#344464'),x,3.367,z,2.164,.022,.527)
 }
 for(let i=-7;i<=7;i++)block(room,fog,i,3.444,0,.022,.03,13.6)
 batch(room)
 const anchors={rise:V(-.696,1.43,1.013)},props={}
 function prop(id,o,h){
  props[id]=o;o.userData.action=id
  anchors[id]=o.position.clone().add(V(0,h,0));return o
 }
 const letter=prop('notice',group(scene,-.506,.763,1.537),0)
 letter.rotation.y=.084
 block(letter,'#fcf6eb',0,.001,0,.313,.005,.408)
 sheet(letter,new T.MeshBasicMaterial({map:memo(),toneMapped:false}),0,.004,0,.312,.407).rotation.x=-PI/2
 prop('cup',oldCup(scene,-.921,.761,1.476,'cup'),.091)
 prop('leaves',succulent(scene,-1.273,.762,1.45,'leaves'),.152)
 prop('phones',headphones(scene,-.129,.762,1.502),.07)
 const badge=prop('badge',group(scene,.123,.764,1.582),.008)
 block(badge,mist,0,0,0,.097,.01,.151,.005)
 sheet(badge,lettering('0317',fog,paper),0,.006,0,.089,.049).rotation.x=-PI/2
 cord(badge,trim,.008,[[0,0,-.07],[.085,0,-.176],[.044,0,-.29],[-.064,0,-.145],[0,0,-.07]])
 const box=prop('carton',group(scene,.435,.761,1.203),.214)
 block(box,'#a07549',0,0,0,.503,.009,.423)
 for(const s of [-1,1]){
  block(box,'#c59761',s*.245,.154,0,.014,.308,.426)
  block(box,'#c59761',0,.154,s*.207,.503,.308,.014)
  block(box,'#c59761',0,.337,s*.265,.491,.013,.128).rotation.x=-s*.46
 }
 sheet(box,lettering('私 人 物 品','#e4d4b0','#66452d'),0,.16,.216,.276,.081)
 prop('exit',exit,1.3)
 const cold=new T.PointLight('#def3ff',5.3,6,1.66)
 cold.position.set(-.54,2.766,1.945)
 scene.add(cold,new T.HemisphereLight('#b8d5ff','#5c7696',1.24))
 const cast=new T.SpotLight('#d7edff',6,5,.79,.71)
 cast.position.set(-.44,3.27,1.82);cast.target.position.set(-.41,.6,1.44)
 cast.castShadow=true;cast.shadow.normalBias=.004
 scene.add(cast,cast.target)
 const rain=new Float32Array(1900*3),rnd=seeded(2981)
 for(let i=0;i<rain.length;i+=3){
  rain[i]=rnd()*16-8;rain[i+1]=rnd()*5;rain[i+2]=-6-rnd()*1.9
 }
 const drops=new T.BufferGeometry()
 drops.setAttribute('position',new T.BufferAttribute(rain,3))
 scene.add(new T.Points(drops,new T.PointsMaterial({size:.013,color:'#b6d9ee',opacity:.73,transparent:true})))
 // The three keepsakes remain in the box at their original scale after packing.
 const slots={cup:V(-.135,.011,-.108),leaves:V(.119,.011,-.095),phones:V(0,.011,.088)}
 const hands=group(box)
 for(const s of [-1,1]){
  const grip=group(hands,s*.261,.249,.103)
  const skin='#d19d83'
  egg(grip,skin,s*.014,-.019,.026,.04,.063,.066)
  egg(grip,skin,-s*.004,.02,-.013,.018,.019,.063).rotation.x=.66
  for(let i=0;i<4;i++)egg(grip,skin,-s*.002,.012-i*.021,.071+.008*i,.013,.013,.054-i*.003)
  block(grip,'#546277',s*.067,-.088,.152,.115,.115,.259,.041).rotation.set(.48,s*.48,0)
  block(grip,'#8894a4',s*.031,-.045,.084,.101,.11,.043,.017).rotation.set(.48,s*.48,0)
 }
 const origins=new Map(Object.values(props).map(o=>[o,o.position.clone()]))
 const spawn=V(-.495,1.135,2.34),standing=V(-.48,1.545,2.56)
 const {smoothstep:ease,lerp}=T.MathUtils
 const duration={rise:1.65,cup:1.12,leaves:1.42,phones:1.12,badge:2.72,carton:1.15,exit:1.06}
 const hold=V(),tilt=new T.Quaternion().setFromAxisAngle(V(1,0,0),.2)
 let motion=null,carrying=false,flicker=0
 function carry(camera,t,u){
  hold.set(.006*Math.sin(t*1.8),-.555+.005*Math.sin(t*2.3),-.806)
  camera.localToWorld(hold)
  box.position.lerpVectors(origins.get(box),hold,u)
  box.position.y+=.134*Math.sin(u*PI)
  box.quaternion.identity().slerp(camera.quaternion.clone().multiply(tilt),u)
  hands.visible=u>.21
 }
 return {scene,spawn,pitch:-.09,yaw:.06,bounds:[-7,7,-5.41,6.37],obstacles,anchors,
  get busy(){return !!motion},
  reset(){
   motion=null;carrying=hands.visible=false;flicker=0
   this.pitch=-.09;this.yaw=.06
   for(const [id,o] of Object.entries(props)){
    if(o.parent!==scene)scene.add(o)
    o.position.copy(origins.get(o));o.userData.action=id
   }
   box.quaternion.identity()
   for(const {hinge} of hinges)hinge.rotation.y=0
  },
  act(id,onContact){
   if(!motion&&duration[id])motion={id,elapsed:0,onContact}
  },
  update(dt,t,pos,camera){
   for(let i=1;i<rain.length;i+=3)rain[i]=(rain[i]+5-dt*4.37)%5
   drops.attributes.position.needsUpdate=true
   flicker-=dt;cold.intensity=flicker>0&&Math.sin(flicker*40)>0?.16:5.3
   if(carrying)carry(camera,t,1)
   if(!motion)return
   const {id}=motion,o=props[id]
   const u=Math.min(1,(motion.elapsed+=dt)/duration[id]),k=ease(u,0,1)
   if(id==='rise'){
    pos.lerpVectors(spawn,standing,ease(u,0,.6))
    this.yaw=.06*(1-k)-.64*Math.sin(k*PI)
    this.pitch=-.09+.113*Math.sin(k*PI)-.446*ease(u,.51,.99)
   }else if(slots[id]){
    // Raise clear of the screen and carton walls before lowering the item.
    const start=origins.get(o),end=slots[id].clone().add(box.position)
    o.position.lerpVectors(start,end,ease(u,.16,.78))
    o.position.y+=.49*(ease(u,0,.34)-ease(u,.72,1))
    if(u===1){
     box.add(o);o.position.copy(slots[id])
     delete o.userData.action
    }
   }else if(id==='badge'){
    const drop=ease(u,0,.23)
    o.position.lerpVectors(origins.get(o),V(-.45,.777,1.61),drop)
    o.position.y+=.077*Math.sin(drop*PI)
    if(drop===1&&motion.onContact){
     motion.onContact();motion.onContact=null;flicker=.23
    }
   }else if(id==='carton'){
    this.pitch=lerp(-.536,-.079,ease(u,0,.76))
    carry(camera,t,k)
    if(u===1){
     carrying=true
     delete box.userData.action
    }
   }else if(id==='exit'){
    for(const {hinge,s} of hinges)hinge.rotation.y=-s*1.44*ease(u,0,.74)
    motion.start??=pos.clone()
    pos.lerpVectors(motion.start,V(1.61,1.545,-5.41),ease(u,.21,1))
   }
   if(u===1){motion=null;return id}
  }}
}
