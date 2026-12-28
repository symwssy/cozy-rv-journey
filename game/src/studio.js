import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export const V=(...p)=>new T.Vector3(...p), PI=Math.PI
const cache=new Map()
function cached(key,make){
 if(!cache.has(key))cache.set(key,make())
 return cache.get(key)
}
export function paint(w,h,draw){
 const c=document.createElement('canvas')
 c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return map
}
export function photo(url){
 return cached(url,()=>{
  const tx=new T.TextureLoader().load(import.meta.env.BASE_URL+url)
  tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8
  return tx
 })
}
export const ink=(color,params)=>new T.MeshStandardMaterial({color,...params})
export const light=color=>cached('lit'+color,()=>new T.MeshBasicMaterial({color,toneMapped:false}))
export function place(p,o,x=0,y=0,z=0,action){
 p.add(o);o.position.set(x,y,z)
 if(action)o.userData.action=action
 return o
}
export const group=(p,...args)=>place(p,new T.Group(),...args)
export function mesh(p,geo,m,...args){
 const obj=place(p,new T.Mesh(geo,m.isMaterial?m:cached('mat'+m,()=>ink(m))),...args)
 obj.castShadow=!obj.material.transparent&&!obj.material.isMeshBasicMaterial
 obj.receiveShadow=!obj.material.isMeshBasicMaterial
 return obj
}
export function block(p,m,x,y,z,w,h,d,r=0){
 const geo=cached(['b',w,h,d,r].join(),()=>r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d))
 return mesh(p,geo,m,x,y,z)
}
export function egg(p,m,x,y,z,w,h=w,d=w){
 const o=mesh(p,cached('orb',()=>new T.SphereGeometry(1,16,10)),m,x,y,z)
 o.scale.set(w,h,d);return o
}
export const disk=(p,m,x,y,z,r,h,t=r,n=24)=>mesh(p,cached(['d',r,h,t,n].join(),()=>new T.CylinderGeometry(t,r,h,n)),m,x,y,z)
export const pottery=(p,m,x,y,z,path)=>mesh(p,new T.LatheGeometry(path.map(a=>new T.Vector2(...a)),40),m,x,y,z)
export const cord=(p,m,r,pts)=>mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>V(...a))),Math.max(10,pts.length*3),r,7),m)
export const sheet=(p,m,x,y,z,w,h)=>mesh(p,new T.PlaneGeometry(w,h),m,x,y,z)
export function patch(p,m,n,k,fn){
 const g=new T.PlaneGeometry(1,1,n,k),{position:a,uv}=g.attributes
 for(let i=0;i<a.count;i++)a.setXYZ(i,...fn(uv.getX(i),uv.getY(i)))
 g.computeVertexNormals()
 return mesh(p,g,m)
}
export function pool(p,x,y,z,w,d,opacity=.5){
 const shade=cached('shadow'+opacity,()=>new T.MeshBasicMaterial({transparent:true,opacity,depthWrite:false,map:paint(96,96,g=>{
  const grad=g.createRadialGradient(48,48,2,48,48,48)
  grad.addColorStop(0,'#2d170d');grad.addColorStop(.52,'#311a10a0');grad.addColorStop(1,'#36251400')
  g.fillStyle=grad;g.fillRect(0,0,96,96)
 })}))
 const s=sheet(p,shade,x,y,z,w,d);s.rotation.x=-PI/2;s.raycast=()=>{}
 return s
}
export function batch(p){
 const batches=new Map()
 for(const o of p.children){
  if(!o.isMesh||o.material.transparent||o.userData.action)continue
  if(!batches.has(o.material))batches.set(o.material,[])
  batches.get(o.material).push(o)
 }
 for(const [m,list] of batches){
  if(list.length<2)continue
  const geos=list.map(o=>{
   o.updateMatrix();p.remove(o)
   return (o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrix)
  })
  mesh(p,mergeGeometries(geos),m)
 }
 return p
}
export function seeded(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
export const bronze=ink('#d79748',{metalness:.38,roughness:.36}),coal='#263538',paper='#fff0d2',hide='#87482f'
export function lettering(title,bg,fg,w=840,h=210){
 return ink('#ffffff',{map:paint(w,h,g=>{
  g.fillStyle=bg;g.fillRect(0,0,w,h);g.textAlign='center';g.textBaseline='middle'
  g.font='bold '+Math.round(Math.min(h*.65,w*.83/title.length))+'px Microsoft YaHei'
  g.fillStyle=fg;g.fillText(title,w/2,h/2,w*.94)
 })})
}
