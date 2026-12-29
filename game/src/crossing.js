import {addNooks} from './detours'
import * as T from 'three'
import {PI,V,group,pool,block,lettering,sheet,cord,bronze,paper,hide,batch} from './studio'
import {regions,points} from './regions'
import {buildTown} from './town'
import {pastureTown} from './town/pasture'
import {workshopReady} from './progress'
import {buildCoach} from './willow'
import {createAnimal,createPerson} from './life'
import {daylight} from './daylight'
import {market,souvenir} from './wares'

const approaches=[
 [-1.45,10.05,0,-.71],[5,-10.8,0,-.82],[16,-2,0,-.35],[-3,15.6,1.95,-.13],[6,5.2,0,-.16],[-9,-8,0,.05],
 [-2.78,13.22,PI/2,-.52],[0,16,PI,-.11],[10.45,5.24,0,-.35],[11.6,5.2,.21,-.16],[8.5,3.5,0,-.04],null,null,[-3.7,.41,1.19,-.19],[8.48,.45,0,-.376],[15.38,11.13,-1.49,.25],
 [2.32,15.84,-.19,-.31],[3.53,9.51,-PI/2,-.23]
]
// Use the same walkable cells for the villagers and for an adopted cat.
function paths(blocked){
 const step=.4,width=116,height=101
 const cells=new Uint8Array(width*height)
 const decode=n=>[(n%width)*step-23,Math.floor(n/width)*step-19]
 const encode=(x,z)=>Math.round((x+23)/step)+Math.round((z+19)/step)*width
 for(let i=0;i<cells.length;i++){
  const [x,z]=decode(i)
  cells[i]=+(x>-22.9&&x<22.9&&z>-18.9&&z<20.9&&!blocked.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d))
 }
 function closest(x,z){
  let n=encode(x,z)
  if(cells[n])return n
  for(let r=1;r<9;r++)for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++)
   if(cells[n+dx+dz*width])return n+dx+dz*width
  return -1
 }
 return (from,x,z)=>{
  const start=closest(from.x,from.z),end=closest(x,z)
  if(start<0||end<0||start===end)return []
  const prev=new Int16Array(cells.length),q=[start]
  prev[start]=-1
  for(let k=0;k<q.length;k++){
   const v=q[k]
   if(v===end)break
   for(const n of [1,-1,width,-width,1+width,1-width,-1+width,-1-width]){
    const next=v+n
    if(!cells[next]||prev[next])continue
    if(Math.abs(n)>1&&Math.abs(n)!==width){
     const j=n>0?width:-width
     if(!cells[v+j]||!cells[next-j])continue
    }
    q.push(next);prev[next]=v
   }
  }
  if(!prev[end])return []
  const out=[]
  for(let n=end;n!==start;n=prev[n])out.push(decode(n))
  return out.reverse()
 }
}
function walk(actor,dt,t,route,speed,stop=false,chat=false){
 const o=actor.root
 if(route.length&&!stop){
  const [x,z]=route[0],dx=x-o.position.x,dz=z-o.position.z,len=Math.hypot(dx,dz)
  if(len<.035)route.shift()
  else{
   const f=Math.min(1,speed*dt/len)
   o.position.x+=dx*f;o.position.z+=dz*f
   const delta=Math.atan2(dx,dz)-o.rotation.y
   o.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*10)
  }
 }
 actor.update(dt,t,chat?'talk':route.length&&!stop?'walk':'idle')
}

// The next stop depends on the hour. On wet days the older neighbour
// stays under the fuel canopy and the mail route follows the awnings.
function patrol(courier,neighbour){
 const street=[[8.5,5.4],[15.5,6],[15.9,-9],[5,-10.7],[-4,-8],[-3,3],[1,5.6]]
 const awnings=[[11.6,4.75],[8.48,1.24],[5.61,4.77],[-3.76,15.2],[1.3,5.5]]
 const stroll=[[-3.6,10.4],[-4.1,13.42],[-4.5,2.35],[-9,-8]]
 return [
  {actor:courier,speed:1.16,delay:3.5,path:(d,wet)=>wet?awnings:street},
  {actor:neighbour,speed:.65,delay:11,path:(d,wet)=>wet?[[-4.64,15.2]]:d.period===3?[stroll[0],stroll[1]]:d.visit>1?[stroll[3],stroll[2]]:stroll}
 ]
}
export async function crossing(){
 const scene=new T.Scene(),sky=daylight(scene,true)
 const district=group(scene),vehicle=group(scene,0,0,19)
 vehicle.rotation.y=-PI/2
 const [layout,coach]=await Promise.all([buildTown(district),buildCoach(vehicle)])
 coach.userData.action='point7'
 pool(vehicle,0,.014,0,5.2,12,.83)
 const obstacles=[...layout.obstacles,[-4.99,4.99,16.91,21],...[6,11].map(x=>[x-.48,x+.48,2.56,3.49])]
 const updateNooks=addNooks(district,obstacles)
 const pasture=pastureTown(district),permanent=obstacles.length
 const lights=[[6,2.16,4.29],[11.23,2.16,4.27],[-4.11,1.37,13.9]].map(xyz=>{
  const lamp=new T.PointLight('#ffca83',0,4.2,1.6)
  lamp.position.set(...xyz);scene.add(lamp)
  return lamp
 })
 let find,extensions=-1
 const cluster=group(district)
 const parcel=group(scene)
 block(parcel,'#b8693d',0,0,0,.201,.138,.167,.015)
 block(parcel,'#efbe72',0,.068,0,.21,.04,.177,.008)
 block(parcel,'#376c5e',0,.01,0,.034,.162,.181,.004)
 block(parcel,'#376c5e',0,.01,0,.214,.163,.034,.004)
 for(const s of [-1,1])cord(parcel,paper,.005,[[0,.09,0],[.045*s,.141,0],[.072*s,.119,0],[0,.091,.006]])
 batch(parcel)
 parcel.visible=false
 let exchange
 function handoff(camera,t,talking){
  if(!exchange)return
  const {from,arm,fore,hand,start}=exchange
  const u=t-start
  if(!talking||u>2.15){
   parcel.visible=false;exchange=null;return
  }
  const blend=T.MathUtils.smoothstep(u,0,.58)*(1-T.MathUtils.smoothstep(u,1.68,2.15))
  const pass=T.MathUtils.smoothstep(u,.12,1.1)
  arm.rotation.x=T.MathUtils.lerp(arm.rotation.x,-.89,blend)
  fore.rotation.x=T.MathUtils.lerp(fore.rotation.x,-.91,blend)
  const dest=hand.getWorldPosition(V())
  dest.y+=.083
  if(!from)exchange.from=camera.localToWorld(V(.085,-.166,-.54))
  parcel.visible=true
  parcel.position.lerpVectors(exchange.from,dest,pass)
  parcel.position.y+=.169*Math.sin(pass*PI)
  parcel.rotation.y=.34*pass
  parcel.scale.setScalar(1-T.MathUtils.smoothstep(u,1.69,2))
 }
 function actor(model,x,z,action,parent=cluster){
  parent.add(model.root);model.root.position.set(x,0,z)
  if(action)model.root.userData.action=action
  pool(model.root,0,.009,0,.98,.71,.57)
  return model
 }
 const [catX,catZ]=points[6]
 const cat=actor(createAnimal('cat','stand'),catX,catZ,'point6')
 const stable=new Map()
 let current,active,catPath=[],nextPath=0,lastTime=0
 function theme(n){
  if(n===current)return
  layout.setTheme(n);current=n
  if(active)active.root.visible=false
  const area=regions[n]||regions[4]
  if(!stable.has(n)){
   const root=group(cluster)
   const register=(role,x,id)=>{
    const a=createPerson(role)
    root.add(a.root);a.root.position.set(x,0,3.027);a.root.userData.action=id
    return a
   }
   const guest=register(area.role,6,'point4'),shop=register(n&&n<5?'shopkeeper'+(n+1):'shopkeeper',11,'point9')
   const stall=group(root,6,.897,3.72,'point4')
   market(stall,Math.min(n,4))
   const notebook=group(root,10.44,.903,3.913,'point8')
   block(notebook,hide,0,0,0,.415,.025,.304,.01)
   for(const side of [-1,1]){
    block(notebook,paper,.1*side,.026,0,.19,.026,.283,.009)
    for(let k=0;k<9;k++)block(notebook,'#bf9967',.1*side,.04,k*.024-.1,.128,.002,.003)
   }
   batch(notebook)
   const plaque=group(root,11.7,.901,3.854,'point9')
   block(plaque,hide,0,.129,0,.584,.254,.058,.024)
   sheet(plaque,lettering(area.clerk+' · 杂货铺','#18493e','#ffe3ae'),0,.13,.032,.535,.179)
   const objects=points.slice(0,3).map(([x,z],i)=>{
    const o=souvenir(root,Math.min(n,4),i)
    o.position.set(x,i===2?.774:.016,i===2?-3.499:z)
    o.userData.action='point'+i
    if(i<2)o.scale.setScalar(1.64)
    return o
   })
   const home=group(root,8.5,0,2.056,'point10')
   block(home,hide,0,1.2,0,1.824,2.4,.115,.046)
   for(let j=-4;j<=4;j++)block(home,'#ba6d41',j*.193,1.15,.067,.186,2.19,.037,.014)
   sheet(home,lettering('回   家','#20483d',paper),0,1.68,.097,.515,.211)
   cord(home,bronze,.027,[[.51,.82,.088],[.51,.82,.19],[.51,1.15,.19],[.51,1.15,.088]])
   home.visible=n===5
   for(const o of [stall,notebook,guest.root,shop.root,plaque])o.visible=n!==5
   const procession=n===5?[]:patrol(
    actor(createPerson('postman',n),1.3,5.5,'postman',root),
    actor(createPerson('elder',n),-3.6,10.4,'elder',root)
   )
   if(procession.length){
    const news=group(procession[1].actor.root,0,1.081,.297)
    for(const s of [-1,1]){
     const leaf=group(news,.091*s,0,0)
     leaf.rotation.set(-.271,s*.245,0)
     block(leaf,paper,0,0,0,.181,.239,.003)
     for(let j=0;j<10;j++)block(leaf,'#805132',0,.083-j*.02,.002,.138,j===0?.017:.004,.001)
     block(leaf,'#865b39',.031,.018,.003,.073,.057,.001)
     batch(leaf)
    }
    procession[1].news=news
   }
   stable.set(n,{root,guest,shop,objects,procession})
  }
  active=stable.get(n);active.root.visible=true
 }
 function present(t,pos,d,focus,talking){
  const dt=Math.min(.08,Math.max(0,t-lastTime));lastTime=t
  coach.userData.swingCharm?.(t)
  theme(d.ending?5:d.chapter)
  const count=current!==0?0:workshopReady(d)?3:2
  if(count!==extensions){
   extensions=count
   obstacles.splice(permanent,Infinity,...pasture.bounds.slice(0,count))
   find=paths(obstacles)
   catPath=[];nextPath=0
  }
  layout.update(dt,t,d)
  pasture.update(dt,t,pos,d)
  updateNooks(t,d)
  active.objects.forEach((o,i)=>o.visible=!d.ending&&d.pool.includes(i)&&!d.taken.includes(i))
  const wet=d.weather==='rain'||d.weather==='snow'
  for(const a of [active.guest,active.shop]){
   const v=a.root.position,dx=pos.x-v.x,dz=pos.z-v.z
   const close=Math.hypot(dx,dz)<3.12&&dz>0
   v.z=T.MathUtils.damp(v.z,wet?2.859:3.027,4,dt)
   if(close&&!a.near)a.lookUpAt=t+(a===active.guest ? .58 : .32)
   a.near=close
   const attentive=close&&t>=a.lookUpAt
   a.root.rotation.y=T.MathUtils.damp(a.root.rotation.y,attentive?Math.atan2(dx,dz)*.58:0,5,dt)
   a.update(dt,t,attentive?(talking?'talk':'idle'):'work')
  }
  for(const v of active.procession){
   const loc=v.actor.root.position
   const shift=(d.visit||0)*10+(d.period??1)+(wet?4:0)
   if(v.shift!==shift){
    v.shift=shift;v.visits=v.path(d,wet);v.index=0;v.wait=0;v.route=[]
    if(v.news&&!talking)loc.set(v.visits[0][0],0,v.visits[0][1])
   }
   if(!v.route.length&&(v.wait-=dt)<0){
    v.route=find(loc,...v.visits[v.index]);v.index=(v.index+1)%v.visits.length;v.wait=v.delay
   }
   const distance=Math.hypot(pos.x-loc.x,pos.z-loc.z)
   const stop=distance<(talking?2.86:focus===11&&!v.news||focus===12&&v.news?2.04:1.48)
   if(distance<3&&(!v.route.length||stop)){
    const o=v.actor.root,delta=Math.atan2(pos.x-loc.x,pos.z-loc.z)-o.rotation.y
    o.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*5)
   }
   if(v.news)v.news.visible=wet&&!v.route.length&&distance>=3
   if(v.news?.visible)v.actor.update(dt,t,'work')
   else walk(v.actor,dt,t,v.route,v.speed,stop,stop&&talking)
  }
  cat.root.visible=d.cat?!!d.follow&&district.parent===scene:!d.ending&&d.chapter===0
  if(cat.root.visible){
   const v=cat.root.position
   cat.root.scale.x=!d.cat&&d.visit>1?1.15:1
   if(t>=nextPath){
    nextPath=t+.7
    const target=focus<6&&focus>=0&&d.pool.includes(focus)&&!d.taken.includes(focus)?approaches[focus]:null
    const guide=target&&((d.cat&&d.chapter>=2)||(d.fed&&!d.cat))
    const [x,z]=guide?[target[0]+.47,target[1]+.29]:d.cat?[pos.x+.61,pos.z+.62]:[catX,catZ]
    // The sleeping mat is inside the eave's collision box.
    const resting=!guide&&!d.cat
    catPath=resting?[]:Math.hypot(v.x-x,v.z-z)>.69?find(v,x,z):[]
    if(resting){v.set(catX,.071,catZ);cat.root.rotation.y=PI/2}
    else v.y=0
   }
   walk(cat,dt,t,catPath,2.69)
  }
 }
 const village={scene,obstacles,bounds:[-23,23,-19,21],spawn:V(0,1.55,16),yaw:0,pitch:-.08,
  seat:null,
  sit(){
   this.seat={eye:V(-1.23,1.19,7.84),yaw:-2.28,pitch:-.063}
  },
  get exterior(){return coach},
  offer(host){
   const r=regions[current]
   const who=host===r?.host?active.guest:host===r?.clerk?active.shop:active.procession[host==='邮差'?0:1]?.actor
   if(!who)return false
   const get=key=>who.root.getObjectByName(key+'1')
   exchange={arm:get('arm'),fore:get('fore'),hand:get('hand'),start:lastTime}
   return true
  },
  feed:pasture.feed,
  distance(i,pos){
   if(i===11||i===12){
    const p=active?.procession[i-11]?.actor.root.position
    return p?Math.hypot(pos.x-p.x,pos.z-p.z):Infinity
   }
   const [x,z]=i===6?[cat.root.position.x,cat.root.position.z]:points[i]
   return Math.hypot(pos.x-x,pos.z-z)
  },
  approach(i){
   this.seat=null
   if(i===11||i===12){
    const p=active?.procession[i-11]?.actor.root.position
    if(!p)return
    // Pick a reachable side of a moving resident, even under the canopy.
    for(let j=0;j<8;j++){
     const yaw=j*PI/4,x=p.x+1.63*Math.sin(yaw),z=p.z+1.63*Math.cos(yaw)
     if(Math.abs(x)>22.9||z>20.9||z< -18.9||obstacles.some(([l,r,a,b])=>x>l&&x<r&&z>a&&z<b))continue
     this.spawn.set(x,1.55,z);this.yaw=yaw;this.pitch=-.108
     break
    }
    return
   }
   const [x,z,yaw,pitch]=approaches[i]
   this.spawn.set(x,1.55,z);this.yaw=yaw;this.pitch=pitch
   if(i===6){cat.root.position.set(catX,.071,catZ);cat.root.rotation.y=PI/2;catPath=[]}
  },
  board(rvScene,d,t){
   if(district.parent!==rvScene){rvScene.add(district);district.rotation.y=PI/2;district.position.set(-19,0,0)}
   present(t,V(0,0,19),d,-1,false)
  },
  draw(t,pos,camera,d,focus,talking){
   if(district.parent!==scene){scene.add(district);district.rotation.y=0;district.position.set(0,0,0)}
   const period=d.period??(d.station===2?2:1)
   lights.forEach((light,i)=>{
    const power=period===3?3.25:period===2?2.1:d.weather==='rain'?1.24:.52
    light.intensity=T.MathUtils.damp(light.intensity,power*(i===2?.34:1),3.1-i*.4,Math.min(.1,t-lastTime))
   })
   sky(Math.min(.1,t-lastTime),camera,d.chapter,d.weather,period===2,period)
   present(t,pos,d,focus,talking)
   handoff(camera,t,talking)
  },
  unboard(){if(district.parent!==scene)district.removeFromParent()}
 }
 return village
}
