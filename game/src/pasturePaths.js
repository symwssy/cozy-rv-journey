import {parking,areas,unlocked} from './pasture.js'

// Keep map anchors and saved routes in grid units. The rendered pitch is in metres.
export const pitch=.6
export const northGate=[-33,-111],hamlet=[-33,-134]
export const tracks=[
 [[-32,9],[-27,8],[-22,5],[-19,15],[-8,16],[0,15],[11,15],[27,9],[31,6],[31,-12],[22,-21],[-11,-21],[-23,-16],[-30,-13],[-27,-9],[-22,-4],[-22,5],[0,6],[15,3],[27,9]],
 [[0,15],[0,6],[-4,-2],[-11,-21]],[[-22,-4],[-11,-21]],[[0,6],[16,-11],[22,-21]],[[15,3],[16,-11],[27,9]],
 [[-19,15],[-16,10],[-7,6]],[[6,9],[11,15]],[[26,-16],[31,-12]],[[-19,-12],[-23,-16]]
].map(line=>line.map(([x,z])=>[x*3,z*4]))
function hillside(x,z){
 x/=3;z/=4
 const north=Math.max(0,Math.min(1,(-z-3)/19))
 const slope=north*north*(3-2*north)
 const rise=Math.min(1,Math.max(0,(-z-26)/12))
 return slope*(10+2*Math.cos(x*.22)+.52*Math.sin(x*.41+z*.32))+rise*8
}
// Grade flat pads beneath the mountain buildings. Terrain, actors and camera
// share the same height function, including the short ramp to the workshop.
const pads=[[-68,-69],[-42,-140],[-30,-143],[-21,-135],[-47,-130],[70,-79]]
export function altitude(x,z){
 const terrain=hillside(x,z)
 if(z> -58)return terrain
 for(const [a,b] of pads){
  const edge=Math.max(Math.abs(x-a)-4.7,Math.abs(z-b)-3.8)
  if(edge>=2.4)continue
  const u=Math.max(0,edge/2.4)
  return hillside(a,b)+(terrain-hillside(a,b))*u*u*(3-2*u)
 }
 return terrain
}
export const deck=(x,z)=>Math.abs(x+66)<3&&Math.abs(z)<6?.78*(1-(z/6)**2):altitude(x,z)
export function destination(i,d){
 if(i===12)return northGate
 if(i===13)return hamlet
 if(i===14){const [,x,z]=parking[d.ranch.park];return [x,z-2.9/pitch]}
 return areas[i].slice(1,3)
}
export function barriers(d){
 const [,x,z]=parking[d.ranch.park]
 return [[x-4.9/pitch,x+4.9/pitch,z-1.72/pitch,z+1.72/pitch],[-104,-68,-4,4],[-64,-36,-4,4],
  [-104,-72,44,99],[-104,104,85,99],[-104,-38,-120,-102],[-28,104,-120,-102],
  ...(!unlocked(d)?[[-104,104,-156,-101]]:[])]
}
export const clear=(boxes,x,z)=>!boxes.some(([l,r,b,f])=>x>l&&x<r&&z>b&&z<f)
// Walk the same metre grid for waypoints and herders. A blocked diagonal
// cannot skip a fence corner. The two ends of the route are never teleports.
export function routePath(boxes,start,[tx,tz]){
 const w=213,idx=(x,z)=>Math.round(x+106)+w*Math.round(z+158)
 const xy=i=>[i%w-106,Math.floor(i/w)-158]
 const open=i=>{const [x,z]=xy(i);return x>=-99&&x<=99&&z<=84&&z>=-150&&clear(boxes,x,z)}
 const from=idx(start.x,start.z),prev=new Int32Array(w*250),q=[from]
 prev[from]=-1
 for(let j=0;j<q.length;j++){
  const v=q[j],[x,z]=xy(v)
  if(Math.hypot(tx-x,tz-z)<.65){
   const result=[]
   for(let n=v;n!==from;n=prev[n])result.push(xy(n))
   return result.reverse()
  }
  for(const step of [1,-1,w,-w,w+1,w-1,-w+1,-w-1]){
   const n=v+step
   if(prev[n]||!open(n))continue
   if(Math.abs(step)>1&&Math.abs(step)!==w){
    const offset=Math.sign(step)*w
    if(!open(v+offset)||!open(n-offset))continue
   }
   prev[n]=v;q.push(n)
  }
 }
 return []
}
