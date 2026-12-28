import {PI,group,disk,egg,batch} from './studio.js'

// Both mugs use the same relief. All heights are relative to the coffee surface.
export function latteArt(parent){
 const foam=group(parent)
 const heart=group(foam),flower=group(foam)
 const milk='#fff5d7'
 for(const side of [-1,1]){
  egg(heart,milk,side*.011,0,0,.016,.0014,.031).rotation.y=-side*.6
 }
 for(let i=0;i<4;i++){
  const petal=group(flower)
  petal.rotation.y=i*PI/2+.15
  egg(petal,milk,.021,0,0,.019,.0016,.012)
  egg(petal,'#d99159',.017,.0014,0,.011,.0006,.0025)
 }
 disk(flower,'#ffde8d',0,.001,0,.009,.0025)
 batch(heart)
 foam.visible=false
 return (pattern,y,size=1)=>{
  foam.visible=size>0
  foam.position.y=y
  flower.visible=pattern==='flower'
  heart.visible=!flower.visible
  foam.scale.set(size,1,size)
 }
}
