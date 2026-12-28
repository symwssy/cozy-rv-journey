// A mesh is assembled in joint-local coordinates. One shared painted surface
// and one indexed draw per moving part keep all the rig pivots independent.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
export const pi=Math.PI,{sin,cos}=Math, sides=[-1,1]
export const clamp=x=>Math.min(1,Math.max(0,x))
export const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const pigments=new Map()
export function dye(c){
 if(c?.isColor)return c
 if(!pigments.has(c))pigments.set(c,new T.Color(c))
 return pigments.get(c)
}
export const mix=(a,b,t)=>dye(a).clone().lerp(dye(b),clamp(t))

const grain=new Uint8Array(128*128*4)
let noise=872
for(let i=0;i<grain.length;i+=4){
 noise=(noise*16807)%2147483647
 const n=Math.round(233+noise%15+4*sin(i/9)+2*cos(i/49))
 grain.set([n,Math.min(255,n+1),n,255],i)
}
const map=new T.DataTexture(grain,128,128)
map.wrapS=map.wrapT=T.RepeatWrapping
map.magFilter=T.LinearFilter
map.minFilter=T.LinearMipMapLinearFilter
map.generateMipmaps=map.needsUpdate=true
const finish=new T.MeshLambertMaterial({vertexColors:true,map})

export function joint(p,x=0,y=0,z=0,name=''){
 const g=new T.Group()
 g.name=name
 g.position.set(x,y,z)
 if(p)p.add(g)
 return g
}
const work=new WeakMap()
function sculpt(p,geo,color,pos,rot){
 const a=geo.attributes.position
 const n=geo.attributes.normal
 const paint=new Float32Array(a.count*3)
 for(let i=0;i<a.count;i++){
  const x=a.getX(i),y=a.getY(i),z=a.getZ(i)
  const c=dye(typeof color==='function'?color(x,y,z,i):color)
  const shadow=.85+.15*n.getY(i)
  paint.set([c.r*shadow,c.g*(shadow*.95+.05),c.b*(shadow*.8+.2)],i*3)
 }
 geo.setAttribute('color',new T.BufferAttribute(paint,3))
 if(rot)geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)))
 if(pos)geo.translate(...pos)
 if(!geo.index)geo.setIndex(Array.from({length:a.count},(_,i)=>i))
 if(!work.has(p))work.set(p,[])
 work.get(p).push(geo)
}
export function bake(root){
 const nodes=[]
 root.traverse(o=>{if(work.has(o))nodes.push(o)})
 for(const o of nodes){
  const mesh=new T.Mesh(mergeGeometries(work.get(o),false),finish)
  mesh.castShadow=mesh.receiveShadow=true
  mesh.name=o.name+'-paint'
  o.add(mesh);work.delete(o)
 }
 return root
}
export function ball(p,c,x,y,z,w,h=w,d=w,r=null,k=12){
 const sphere=new T.SphereGeometry(1,k,Math.max(6,Math.floor(k*.61)))
 sphere.scale(w,h,d)
 const paint=typeof c==='function'?((u,v,s)=>c(u/w,v/h,s/d)):c
 sculpt(p,sphere,paint,[x,y,z],r)
}
export function block(p,c,x,y,z,w,h,d,r=null,b=.006){
 sculpt(p,new RoundedBoxGeometry(w,h,d,1,b),c,[x,y,z],r)
}
// Section rows are [elevation, half-width, half-depth, z-offset, x-offset].
export function form(p,c,rows,k=18,warp=null){
 const v=[],uv=[],idx=[]
 const last=rows.length-1
 for(let j=0;j<=last;j++){
  const [y,w,d=w,z=0,x=0]=rows[j]
  for(let i=0;i<k;i++){
   const a=2*pi*i/k
   let pt=[x+sin(a)*w,y,z+cos(a)*d]
   if(warp)pt=warp(...pt,a,j)
   v.push(...pt);uv.push(i/k,j/last)
   if(j===last)continue
   const b=j*k+i,t=j*k+(i+1)%k
   idx.push(b,t,b+k,t,t+k,b+k)
  }
 }
 for(let i=1;i<k-1;i++){
  const b=last*k
  idx.push(0,i+1,i,b,b+i,b+i+1)
 }
 const geo=new T.BufferGeometry()
 geo.setIndex(idx)
 geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.computeVertexNormals()
 sculpt(p,geo,c)
}
// Along a curved stroke use a parallel-transport frame. Radius varies with
// distance to taper the end of locks, claws, seams and whiskers.
export function stroke(p,c,width,points,k=7,n=0){
 const path=new T.CatmullRomCurve3(points.map(v=>vec(...v)))
 const steps=n||Math.max(4,(points.length-1)*3)
 const tube=new T.TubeGeometry(path,steps,1,k,false)
 const a=tube.attributes.position,center=vec(),v=vec()
 for(let i=0;i<=steps;i++){
  const t=i/steps
  path.getPointAt(t,center)
  const radius=typeof width==='function'?width(t):width
  for(let j=0;j<=k;j++){
   const ix=i*(k+1)+j
   v.fromBufferAttribute(a,ix).sub(center).multiplyScalar(radius).add(center)
   a.setXYZ(ix,v.x,v.y,v.z)
  }
 }
 tube.computeVertexNormals()
 sculpt(p,tube,typeof c==='function'?((x,y,z,i)=>c(Math.floor(i/(k+1))/steps,i%(k+1)/k)):c)
}
export function arc(p,c,x,y,z,rx,ry,r,tilt=0){
 const pts=[]
 for(let i=0;i<=16;i++){
  const a=pi*i/8
  pts.push([x+rx*cos(a),y+ry*sin(a),z+tilt*cos(a)])
 }
 stroke(p,c,r,pts,6,24)
}
export function actor(root,update){
 const phase=Math.random()*6.28
 return {root,update(dt,t,mode='idle'){update(Math.min(.1,dt),t+phase,mode)}}
}
export function models(make){
 const library=new Map()
 return key=>{
  if(!library.has(key))library.set(key,bake(make(key)))
  return library.get(key).clone(true)
 }
}

// A single brush texture per species. Reusing the joint batches keeps the
// close-up tabby and an entire roadside flock on the same draw-call budget.
const coats=new Map()
export function paintedCoat(root,species){
 if(typeof document==='undefined')return
 if(!coats.has(species)){
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=256
  const g=canvas.getContext('2d'),wool=species==='sheep',cat=species==='cat'
  let state=3193
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  g.fillStyle=wool?'#fff9eb':'#fffbf1';g.fillRect(0,0,512,256)
  g.lineCap='round'
  for(let i=0;i<(wool?2900:8400);i++){
   const x=rand()*512,y=rand()*256
   const t=sin(x*.047+y*.024)*.69
   const len=3+rand()*(cat?11:7)
   g.lineWidth=wool?1+3*rand():.5+1.7*rand()
   g.beginPath()
   if(wool)g.arc(x,y,2+6*rand(),t,t+pi*1.35)
   else{
    g.moveTo(x,y)
    g.quadraticCurveTo(x+t*len*.5,y+len*.49,x+(t+.12)*len,y+len)
   }
   g.strokeStyle=i%3===0?'#fffafdb0':i%2?'#a14c242b':'#985d3222'
   g.stroke()
  }
  const coat=new T.CanvasTexture(canvas)
  coat.anisotropy=4
  coats.set(species,new T.MeshLambertMaterial({vertexColors:true,map:coat}))
 }
 root.traverse(o=>{if(o.isMesh&&/^(body|tail|head|neck)-/.test(o.name))o.material=coats.get(species)})
}
