import {createAnimal} from './animals.js'
import {group,disk,egg,batch,PI,hide,paper} from '../studio.js'

export const hiding=d=>d.petDay===d.day&&!d.petFed&&d.chapter===0

export function companion(rv){
 const root=group(rv,0,0,0,'cat')
 const curled=createAnimal('cat','sleep'),awake=createAnimal('cat')
 root.add(curled.root,awake.root)
 const head=awake.root.getObjectByName('head')
 const sleepy=curled.root.getObjectByName('head')
 let listening=0
 const bowl=group(root,-.147,0,.303)
 disk(bowl,'#498374',0,.035,0,.088,.066,.108)
 disk(bowl,paper,0,.07,0,.109,.01)
 batch(bowl)
 const food=group(bowl,0,.076,0)
 for(let i=0;i<16;i++)egg(food,i%2?hide:'#d28039',.057*Math.sin(2.4*i),.003+.012*(i%2),.052*Math.cos(2.4*i),.018,.011,.014)
 batch(food)
 return {root,update(dt,t,state,d){
  const first=hiding(d),feeding=state.camMode==='kittenFloor'
  const grinding=state.catListening>0
  const watching=first||feeding||state.camMode==='kitten'
  listening=grinding&&!watching?listening+dt:0
  awake.root.visible=watching
  curled.root.visible=!watching
  bowl.visible=feeding
  if(feeding)root.position.set(-.18,0,.816)
  else if(first)root.position.set(.707,.923,2.789)
  else root.position.set(.899,.755,1.104)
  if(!watching){
   curled.root.rotation.y=-PI/2
   curled.update(dt,t,'idle')
   const lift=Math.min(1,Math.max(0,listening-.25)*3,Math.max(0,state.catListening||0)*2)
   sleepy.position.y+=lift*.058
   sleepy.rotation.set(.23-lift*.34,.38+lift*.39,.21+lift*.34)
   if(listening)for(const s of [-1,1])sleepy.getObjectByName('ear'+s).rotation.z+=s*.31*Math.sin(Math.min(1,listening*3)*PI)
   return
  }
  const eat=feeding?Math.min(1,Math.max(0,state.catHappyTimer-2.1)):0
  const nuzzle=feeding?Math.sin(Math.min(1,state.catHappyTimer/2.1)*PI):0
  awake.root.rotation.y=feeding?-.48+.85*nuzzle:first?-2.35:grinding?-2.28:-PI/2
  awake.root.position.set(-.039*eat+.093*nuzzle,0,.064*eat+.371*nuzzle)
  food.scale.setScalar(eat)
  awake.update(dt,t,'idle')
  head.position.y=.294-.125*eat
  head.position.z=.149+.049*eat
  head.rotation.z+=grinding?.43:state.catHappyTimer>0?.26*Math.sin(t*3.2):0
  head.rotation.x+=.76*eat-.24*nuzzle
 }}
}
