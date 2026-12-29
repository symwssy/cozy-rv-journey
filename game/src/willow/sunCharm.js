import {group,egg,disk,cord,patch,bronze,batch,PI} from '../studio'

// Hang from a fixed brass pin. All of the cloth swings around the knot.
export function sunCharm(coach){
 const pin=group(coach,-1.82,2.02,-.69)
 pin.rotation.y=-PI/2
 disk(pin,bronze,0,0,-.107,.012,.24).rotation.x=PI/2
 egg(pin,bronze,0,0,.014,.022)
 const doll=group(pin)
 const cream='#fff1c9',red='#be4e34',blue='#286d69',gold='#e5a636',thread='#553026'
 for(const side of [-1,1]){
  cord(doll,red,.004,[[0,0,0],[side*.019,-.033,0],[0,-.084,0]])
 }
 egg(doll,gold,0,-.07,0,.016)
 egg(doll,cream,0,-.154,0,.088,.084,.081)
 for(const side of [-1,1]){
  egg(doll,thread,side*.032,-.152,.075,.006,.009,.004)
  egg(doll,'#ed996d',side*.048,-.17,.066,.012,.006,.004)
 }
 cord(doll,thread,.0024,[[-.013,-.169,.079],[0,-.176,.079],[.013,-.169,.079]])
 // Cut the skirt and the three stitched stripes from one pleated profile.
 function hem(u,v){
  const a=2*PI*u,fold=Math.cos(a*10)
  const r=.037+v*(.079+.011*fold)
  return [Math.sin(a)*r,-.216-v*(.158+.008*fold),Math.cos(a)*r]
 }
 function band(color,y0,y1){
  patch(doll,color,80,3,(u,v)=>hem(u,y1+(y0-y1)*v))
 }
 band(cream,0,.67);band(blue,.67,.75);band(gold,.75,.81);band(red,.81,.91);band(cream,.91,1)
 for(let i=0;i<10;i++){
  const u=i/10
  cord(doll,red,.0028,[[u-.026,.49],[u,.36],[u+.026,.49],[u,.62],[u-.026,.49]].map(([a,b])=>hem(a,b)))
  egg(doll,gold,...hem(u,.49),.007)
 }
 egg(doll,blue,0,-.222,0,.064,.022,.062)
 for(const side of [-1,1])egg(doll,red,side*.026,-.225,.061,.033,.017,.012).rotation.z=side*.4
 egg(doll,bronze,0,-.236,.077,.016)
 egg(doll,bronze,0,-.235,.091,.004)
 batch(doll)
 return {pin,doll}
}
