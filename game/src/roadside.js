// The verge is a loop of short, culled sections. X is across the road,
// Z is the direction the ground travels. Horizon art stays in the sky scene.
import * as T from 'three'
import {createAnimal} from './life/index.js'
const pi=Math.PI,{sin,cos}=Math
const length=24, count=8, circuit=length*count
const themes=[
 // Ground, grass shadows, grass tips, season flowers
 [0x94b04a,0x476e2e,0xb5d758,[0xffefbc,0xffb52f,0xffe7df]],
 [0xd6a74b,0x977024,0xffda60,[0xf6cc5b,0xf4c653,0xffde84]],
 [0xccb080,0x718048,0xb4b769,[0xfed792,0xffefe3,0x8cb8be]],
 [0x73a64d,0x48722f,0xacbe5d,[0xe78b9f,0xffd044,0xfff3cd,0x9780de]],
 [0x638847,0x1f5f36,0x94b952,[0xf3ebae,0x92b6ca,0xefa438]]
]
const pigments=new Map()
function dye(c){
 if(c?.isColor)return c
 if(!pigments.has(c))pigments.set(c,new T.Color(c))
 return pigments.get(c)
}
function tinted(c,f){return dye(c).clone().multiplyScalar(f)}
const seed=x=>{let i=x;return ()=>((i=Math.imul(i,1664525)+1013904223|0)>>>0)/4294967296}

// Low polygon strips use hand-painted light values. No per-blade scene
// objects and no thousands of individual shadows on the cabin's shadow map.
class Landscape{
 constructor(){this.vertices=[];this.colors=[];this.indices=[]}
 vertex(x,y,z,c){
  const {r,g,b}=dye(c)
  this.colors.push(r,g,b)
  return this.vertices.push(x,y,z)/3-1
 }
 tri(a,b,c){this.indices.push(a,b,c)}
 quad(a,b,c,d){this.indices.push(a,b,c,a,c,d)}
 plane(points,tints){
  const n=this.vertices.length/3
  points.forEach(([x,y,z],i)=>this.vertex(x,y,z,tints[i%tints.length]))
  this.quad(n,n+1,n+2,n+3)
 }
 plank(x,y,z,w,h,d,c,tilt=0){
  const a=this.vertices.length/3
  for(let i=0;i<8;i++){
   const xx=(i%2-.5)*w, yy=(i>>1&1? .5:-.5)*h, zz=(i>>2? .5:-.5)*d
   this.vertex(x+xx,y+yy+zz*tilt,z+zz,tinted(c,yy>0?1:.68))
  }
  for(const face of [[0,1,3,2],[4,5,7,6],[0,4,6,2],[1,5,7,3]]){
   this.quad(...face.map(i=>i+a))
  }
  this.plane([[x-w/2,y+h/2-d*tilt/2,z-d/2],[x+w/2,y+h/2-d*tilt/2,z-d/2],[x+w/2,y+h/2+d*tilt/2,z+d/2],[x-w/2,y+h/2+d*tilt/2,z+d/2]],[tinted(c,1.4)])
 }
 shadow(x,y,z,w,d,c){
  const anchor=this.vertex(x,y,z,tinted(c,.36))
  for(let j=0;j<=12;j++){
   this.vertex(x+sin(j*pi/6)*w,y,z+cos(j*pi/6)*d,tinted(c,.88))
   if(j)this.tri(anchor,anchor+j,anchor+j+1)
  }
 }
 bloom(x,y,z,w,c,n=6){
  const core=this.vertex(x,y-.007,z,0xffac34)
  for(let j=0;j<=2*n;j++){
   const a=j*pi/n,r=j%2?w*.53:w
   this.vertex(x+r*.61*sin(a)*Math.sign(x),y+r*.79*sin(a),z+r*cos(a),j%2?tinted(c,.88):c)
   if(j)this.tri(core,core+j,core+j+1)
  }
 }
 crown(x,y,z,w,h,d,c,rng){
  const k=9,n=this.vertices.length/3
  for(let j=0;j<=4;j++)for(let i=0;i<k;i++){
   const a=2*pi*(i+.25*j)/k,r=sin(pi*j/4)*(.79+rng()*.35)
   this.vertex(x+w*r*sin(a),y-h*cos(pi*j/4),z+d*r*cos(a),tinted(c,.41+.23*j+.36*rng()+.14*sin(a)))
   if(j){
    const b=n+j*k+i, next=n+j*k+(i+1)%k
    this.quad(b-k,next-k,next,b)
   }
  }
 }
 mesh(material){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
  const uv=new Float32Array(this.vertices.length/3*2)
  for(let i=0,j=0;i<this.vertices.length;i+=3){
   uv[j++]=(this.vertices[i]+this.vertices[i+1]*.61)/2
   uv[j++]=(this.vertices[i+2]+this.vertices[i+1]*.83)/2
  }
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  g.setIndex(this.indices)
  g.computeBoundingSphere()
  const m=new T.Mesh(g,material)
  m.raycast=()=>{}
  return m
 }
}

function road(g){
 const z=length/2
 for(const s of [-1,1]){
  const band=(a,b,c,d)=>g.plane([[s*a,0,-z],[s*b,0,-z],[s*b,0,z],[s*a,0,z]],[c,d,d,c])
  band(0,1.8,0x8d8177,0x756e6b)
  band(1.8,2.89,0x756e6b,0x9c9381)
  band(2.89,2.96,0xe9d9b2,0xe4d8b5)
  band(2.96,3.26,0x988972,0xbeb18d)
  band(3.26,3.47,0xbeb18d,0xb1a387)
 }
}
function fence(g,s,theme){
 const wood=theme===2?0xdbd1b6:0xa4673c
 for(let i=0;i<8;i++){
  const z=-12+i*3, x=4.84*s
  g.plank(x,.419,z,.135,.84,.14,wood)
  g.plank(x,.835,z,.151,.045,.159,tinted(wood,1.12))
  g.plank(x,.731,z,.141,.039,.144,0x5a4733)
  for(const y of [.305,.613]){
   g.plank(x-s*.07,y,z+1.5,.078,.092,3.002,wood)
   g.plank(x-s*.114,y+.023,z+1.5,.004,.012,3,tinted(wood,1.32))
   g.plank(x-s*.12,y,z,.016,.033,.035,0x493938)
  }
 }
}
// One painted atlas shared by all the branches and tufts on the road.
// Sprigs sit at different depths and angles. The distant panorama is still
// visible through the small gaps between leaves and between grass blades.
function meadowBrushes(){
 const sheet=document.createElement('canvas')
 sheet.width=1024;sheet.height=512
 const c=sheet.getContext('2d'),r=seed(964)
 const pick=a=>a[Math.floor(r()*a.length)]
 const oval=(x,y,w,h,a,color)=>{
  c.beginPath();c.ellipse(x,y,w,h,a,0,2*pi)
  c.fillStyle=color;c.fill()
 }
 function blade(x,y,dx,dy,w,color){
  c.beginPath()
  c.moveTo(x,y)
  c.quadraticCurveTo(x+dx*.26-w,y+dy*.61,x+dx,y+dy)
  c.quadraticCurveTo(x+dx*.58+w,y+dy*.52,x,y)
  c.fillStyle=color;c.fill()
 }
 function spray(index){
  c.save();c.translate(index%4*256,Math.floor(index/4)*256)
  c.beginPath();c.rect(2,2,252,252);c.clip()
  if(index<3){
   const paint=index===0?
    ['#284e33','#3f6d34','#70982d','#9fb830','#bed240','#e9ec8a']:
    index===1?['#173937','#214f3b','#347048','#4a823d','#93b13e','#c0cd66']:
    ['#264733','#3d6531','#608434','#88a537','#b7c830','#ebdf60']
   for(let i=0;i<25;i++){
    const angle=2.4*i,rad=Math.sqrt(r())
    const x=128+78*sin(angle)*rad,y=137+72*cos(angle)*rad
    oval(x,y,31+r()*12,23+r()*17,angle,paint[y>142?0:1])
   }
   for(let j=0;j<37;j++){
    const a=2.4*j,u=Math.sqrt(r())
    const x=128+96*sin(a)*u,y=139+87*cos(a)*u
    for(let i=0;i<18;i++){
     const t=i*2.4,h=r()
     const px=x+27*sin(t)*h,py=y+31*cos(t)*h
     const k=T.MathUtils.clamp(Math.floor(3.8-.016*py+1.7*r()-cos(t)*1.29),0,5)
     oval(px,py,5+r()*12,4+r()*7,a*.7+t*.28,paint[k])
    }
   }
   for(let i=0;i<290;i++){
    const a=i*2.4,radius=.52+.54*r()
    const x=128+94*cos(a)*radius,y=128+90*sin(a)*radius
    const base=y>147?1:2
    oval(x,y,4+6*r(),2+4*r(),a-.54,pick([paint[base],paint[base+1],paint[base+2]]))
   }
  }else{
   const greens=['#597628','#486d30','#6b8f21','#86aa24','#a1b53c','#c6d547']
   for(let i=0;i<120;i++){
    const x=28+r()*200,y=255-r()*36,h=(index===3?178:83)*r()
    const dx=(x-128)*r()*.52
    blade(x,y,dx,-26-h,2+r()*9,index===7?pick(['#dd8c26','#fbd157','#a47628']):pick(greens))
   }
   const n=[0,0,0,0,7,9,3,14][index]
   for(let i=0;i<n;i++){
    const bx=44+172*i/n,x=bx+.23*(bx-128),y=48+r()*87
    blade(bx,259,x-bx,y-270,index===6?8:4,index===7?'#f8c759':'#567e28')
    if(index===7){
     for(let j=0;j<10;j++)oval(x+(-1)**j*4,y+j*4,3,9,(-1)**j*.56,pick(['#ffce48','#e99e27','#ffeb8e']))
     continue
    }
    for(let j=0;j<4;j++)oval(x+12*(-1)**j,y+48+j*22,index===6?11:6,21,(-1)**j*.97,pick(greens))
    if(index===5){
     for(let k=0;k<13;k++)oval(x+(-1)**k*(2+k*.51),y-35+k*5,6+k*.26,6,-.5,pick(['#b996de','#8365b0','#d3c2f5','#5c4990']))
    }else{
     const k=index===6?28:12+r()*7
     const hue=index===6?'#ffc52a':pick(['#ffecab','#fff6da','#f9edff','#ffe186'])
     for(let j=0;j<11;j++)oval(x+k*.72*cos(j*.57),y+k*.72*sin(j*.57),k*.55,k*.24,j*.57,hue)
     oval(x,y,k*.48,k*.48,0,index===6?'#96501f':'#ed8314')
     oval(x-1,y-3,k*.23,k*.17,0,index===6?'#714329':'#ffc540')
    }
   }
  }
  c.restore()
 }
 for(let i=0;i<8;i++)spray(i)
 const map=new T.CanvasTexture(sheet)
 map.colorSpace=T.SRGBColorSpace
 return new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,toneMapped:false,alphaTest:.46})
}

class Sprays extends Landscape{
 constructor(){super();this.uv=[]}
 sprig(x,y,z,w,h,twist,color,tile,tilt=0){
  const start=this.vertices.length/3
  const side=Math.sign(x)
  for(let j=0;j<4;j++){
   const a=j===0||j===3?0:1,b=j<2?0:1
   const r=w*(a-.5),dx=r*cos(tilt)-h*(b-.5)*sin(tilt)
   const dy=h*b*cos(tilt)+r*sin(tilt)
   this.vertex(x+dx*sin(twist),y+dy,z+side*dx*cos(twist),tinted(color,b?1:.71))
   this.uv.push((tile%4+.008+a*.984)/4,1-(Math.floor(tile/4)+.992-b*.984)/2)
  }
  this.quad(start,start+1,start+2,start+3)
 }
 mesh(material){
  const m=super.mesh(material)
  m.geometry.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  return m
 }
}

// A crooked bole and tapering forks carry small masses of overlapping leaves.
function tree(g,foliage,rng,x,z,theme,base){
 const h=theme===4?3.35+1.72*rng():2.77+1.28*rng()
 const size=theme===4?1.05:.87
 const bend=.27*(rng()-.5),s=Math.sign(x)
 const bark=0x73442c
 function limb(a,b,r0,r1){
  const p=new T.Vector3(...a),q=new T.Vector3(...b)
  const axis=q.clone().sub(p).normalize()
  const u=new T.Vector3(Math.abs(axis.x)>.92?0:1,0,Math.abs(axis.x)>.92?1:0).cross(axis).normalize()
  const v=u.clone().cross(axis)
  const start=g.vertices.length/3
  for(let i=0;i<9;i++){
   const angle=i*2*pi/9
   const offset=u.clone().multiplyScalar(sin(angle)).addScaledVector(v,cos(angle))
   const light=.82+.35*offset.z+rng()*.2
   for(const [pt,r] of [[p,r0],[q,r1]]){
    const pos=pt.clone().addScaledVector(offset,r)
    g.vertex(pos.x,pos.y,pos.z,tinted(bark,light))
   }
   const k=start+2*i,l=start+2*((i+1)%9)
   g.quad(k,k+1,l+1,l)
  }
 }
 const mid=[x,h*.4,z+bend],fork=[x+.07,h*.63,z-.12]
 limb([x,0,z],mid,.172,.117);limb(mid,fork,.119,.094)
 g.shadow(x,.015,z,2.35,2.45,base)
 for(let i=0;i<5;i++){
  const a=2.4*i
  limb([x,.043,z],[x+.41*sin(a),.01,z+.42*cos(a)],.119,.021)
 }
 for(let j=0;j<8;j++){
  const a=j*2.4,d=(j<5?1.21:.63)*size
  const top=[x+d*sin(a),h+.4*rng()+(j<5?-.12:.89),z+d*cos(a)]
  const elbow=[x+.65*d*sin(a),h*.71+.18*rng(),z+.93*d*cos(a)]
  limb(j<3?mid:fork,elbow,.081,.052)
  limb(elbow,top,.054,.023)
  for(let k=0;k<7;k++){
   const t=2.4*k,depth=.56*cos(t)
   const y=top[1]+.74*sin(t)-.63
   const light=.87+.24*rng()
   foliage.sprig(top[0]+depth*size,y,top[2]+.71*sin(t*2)*size,
     (1.65+.52*rng())*size,1.47+rng()*.54,rng()-.5,tinted(0xffffed,light),y<h-.75?1:0,(rng()-.5)*.6)
  }
  for(let i=0;i<3;i++){
   const a=i*2.4,w=.64+.54*rng()
   foliage.sprig(x-s*.49+rng()*.96,0,z+1.52*cos(a)+rng()*.67,w,theme===4?.62:.42,a,0xeeeecc,2)
  }
 }
}

function verge(f,s,theme,rng){
 const coast=theme===2,meadow=theme===0
 const n=coast?145:theme===1||theme===3?660:440
 for(let i=0;i<n;i++){
  const x=3.5+(coast?2.86:10.5)*rng(),z=-11.86+rng()*23.72
  const cluster=sin(x*2.8+z)*cos(x-z*1.6)
  const bright=.77+rng()*.42+.22*cluster
  const color=tinted(theme===4?0xb6d48d:coast?0xe9c990:0xfff8d6,bright*1.12)
  let tile=3,h=.13+.22*rng(),w=.34+.43*rng()
  if(theme===1&&x>5){tile=7;h=.64+.46*rng()}
  else if(theme===3&&x>5){tile=[4,5,6][Math.floor((x-5)/3)];h=tile===6?1.09:.46+.28*rng()}
  else if(cluster>.33&&rng()<.59){tile=4;h=.36+.22*rng();w=.38+.4*rng()}
  else if(meadow&&i%24===0&&x>12){tile=2;w=1.3;h=.59}
  f.sprig(s*x,-.009,z,w,h,1.74*(rng()-.5),color,tile)
 }
}
function strip(g,f,s,theme,rng){
 const [base,low,high,flowers]=themes[theme]
 const coast=theme===2
 const boundary=coast?6.6:14
 // A fragmented grass edge keeps the terrain transition soft at a low angle.
 for(let j=0;j<32;j++){
  const z=j*.75-12
  const c=tinted(base,.87+.17*sin(j*.46))
  g.plane([[s*3.47,0,z],[s*3.47,0,z+.75],[s*boundary,0,z+.75],[s*boundary,0,z]],[base,base,c,c])
  if(!coast){
   const inner=s*boundary
   const x=inner+s*(.4+rng()*.87)
   g.plane([[inner,0,z],[inner,0,z+.75],[x,-.06,z+.56],[x,-.04,z+.15]],[c,base,low,high])
  }
  if(coast){
   const sea=j%2?0x5dadae:0x62aeaf
   g.plane([[s*6.6,0,z],[s*6.6,0,z+.75],[s*15,-.2,z+.75],[s*15,-.2,z]],[0xc2ead4,0xb7e6d6,sea,sea])
   const a=6.9+rng()*6.7
   g.plane([[s*a,.016,z],[s*(a+.13),.016,z+.17],[s*(a+.22),.016,z+.74],[s*a,.016,z+.49]],[0xc5ede9,0x9dd4d0])
  }
 }
 if(theme===0||coast||theme===1)fence(g,s,theme)
 for(let j=0;j<(coast?225:1140);j++){
  const z=(rng()-.5)*24,x=s*(3.35+(boundary-3.35)*rng())
  const wheat=theme===1&&Math.abs(x)>5
  const h=wheat?.42+.44*rng():.05+.267*rng()**2
  const c=tinted(high,.74+rng()*.54)
  for(let n=-1;n<=1;n++){
   const k=g.vertices.length/3
   const dx=.066*n
   g.vertex(x+dx,-.015,z-.012,low)
   g.vertex(x+dx,-.015,z+.032,base)
   g.vertex(x+dx*2,h*(.74+rng()*.35),z+n*.074-.04+rng()*.04,c)
   g.tri(k,k+1,k+2)
  }
  if(wheat){
   g.plane([[x,h*.59,z-.04],[x,h*.8,z-.072],[x,h+.08,z-.14],[x,h*.87,z-.038]],[0xe5a443,0xffe183])
  }else if(j%(theme===3?2:14)===0){
   const color=flowers[theme===3?Math.floor(Math.abs(x)*.52)%flowers.length:j%flowers.length]
   const k=g.vertices.length/3
   g.vertex(x,0,z-.016,low);g.vertex(x,0,z+.016,low);g.vertex(x,h+.08,z-.042,low);g.tri(k,k+1,k+2)
   g.bloom(x,h+.073,z-.042,theme===3?.097:.049,color)
  }
 }
 verge(f,s,theme,rng)
 const n=theme===4?5:theme===0||theme===3?1:0
 for(let j=0;j<n;j++){
  if(!j&&n===1&&rng()<.51)continue
  tree(g,f,rng,s*(theme===4?5.6+rng()*7:11+rng()*2),-11+(j+rng())*22/n,theme,base)
 }
 for(let i=0;i<(coast?13:7);i++){
  const z=-11+22*rng(),x=coast?6.43:3.89
  g.crown(x*s,.035,z,.09+rng()*.26,.095+rng()*(coast?.35:.12),.11+rng()*.37,coast?0xb68966:0xa49884,rng)
 }
}

export function roadside(scene){
 const root=new T.Group()
 root.name='passing-countryside'
 scene.add(root)
 const sections=[],leafPaint=meadowBrushes()
 // Dry-brush strokes on every side of the timber, rocks and earth.
 const brush=document.createElement('canvas')
 brush.width=brush.height=256
 const ctx=brush.getContext('2d'),rng=seed(48)
 ctx.fillStyle='#fff';ctx.fillRect(0,0,256,256)
 for(let i=0;i<1500;i++){
  ctx.fillStyle=i%2?'#2c432d1d':'#7e431423'
  ctx.fillRect(rng()*256,rng()*256,1+rng()*8,.4+rng()*3)
 }
 const map=new T.CanvasTexture(brush)
 map.wrapS=map.wrapT=T.RepeatWrapping
 const material=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,toneMapped:false})
 let theme=-1
 function setTheme(index){
  if(index===theme)return
  theme=themes[index]?index:0
  for(const {group,land,sprigs} of sections){
   root.remove(group)
   land.geometry.dispose();sprigs.geometry.dispose()
  }
  sections.length=0
  for(let i=0;i<count;i++){
   const group=new T.Group()
   const grass=new Landscape(),foliage=new Sprays(),rng=seed(927+theme*79+i*234)
   group.position.z=(i+.5-count/2)*length
   road(grass)
   for(const s of [-1,1])strip(grass,foliage,s,theme,rng)
   const herd=[]
   if(theme===0){
    const types=i%3===1?['cow','sheep','sheep']:['sheep','cow','sheep','sheep']
    types.forEach((species,k)=>{
     const animal=createAnimal(species),cow=species==='cow'
     const x=6.97+rng()*4.96,z=-10+k*5.7+1.24*rng()
     const visiting=k===2&&i%2===0?-1:1
     animal.root.rotation.y=(k%2?pi:0)+(rng()-.5)*1.15
     animal.root.position.set(visiting*x,0,z)
     animal.root.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false}})
     grass.shadow(x*visiting,.012,z,cow?.76:.38,cow?1.57:.92,themes[0][0])
     group.add(animal.root)
     herd.push(animal)
    })
   }
   const land=grass.mesh(material),sprigs=foliage.mesh(leafPaint)
   group.add(land,sprigs)
   sections.push({group,land,sprigs,herd})
   root.add(group)
  }
 }
 setTheme(0)
 return {setTheme,update(dt,t,speedMps=0){
  for(const {group,herd} of sections){
   const p=group.position
   p.z+=speedMps*dt
   p.z-=Math.floor((p.z+circuit/2)/circuit)*circuit
   for(const animal of herd){
    const model=animal.root
    const distance=Math.abs(p.z+model.position.z)
    model.visible=distance<51
    if(model.visible)animal.update(dt,t,'idle')
   }
  }
 }}
}



