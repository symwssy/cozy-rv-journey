import {batch,block,disk,group,ink,paint,PI,seeded} from '../studio'

// The original opening is wider than the steel insert. Keep both jambs
// inside the glass hinge so the sash can still swing out over the stall.
function squareWindow(rv){
 const frame=group(rv,1.395,1.44,0,'window')
 const enamel=ink('#c7cfd0',{roughness:.77})
 const metal=ink('#86939b',{metalness:.19,roughness:.57})
 const seal='#414d54'
 for(const s of [-1,1]){
  block(frame,enamel,0,0,s*1.335,.028,1.276,.61,.006)
  block(frame,enamel,0,s*.535,0,.028,.206,2.066,.006)
  block(frame,metal,-.017,0,s*1.081,.013,1.007,.092,.004)
  block(frame,metal,-.017,s*.473,0,.013,.08,2.082,.004)
  block(frame,seal,-.011,0,s*1.03,.016,.88,.024,.003)
  block(frame,seal,-.011,s*.431,0,.016,.025,2.049,.003)
  for(const side of [-1,1]){
   disk(frame,'#596668',-.026,s*.472,side*1.08,.012,.009).rotation.z=PI/2
   block(frame,'#c4cacc',-.031,s*.472,side*1.08,.003,.003,.014)
  }
  // Catches on the sill, clear of the centre of the service opening.
  block(frame,seal,-.038,-.463,s*.827,.039,.045,.096,.009)
  block(frame,metal,-.066,-.444,s*.827,.029,.027,.134,.006)
 }
 return batch(frame)
}

function whitewash(){
 // Long brush strokes in chalk paint, with the older grey layer showing
 // through in a few places. Seeded to keep the marks fixed after a reload.
 const random=seeded(317)
 const map=paint(512,512,(g,w,h)=>{
  g.fillStyle='#fafbfc';g.fillRect(0,0,w,h)
  for(let i=0;i<550;i++){
   g.fillStyle=i%3?'#a1abb40e':'#ffffff69'
   g.fillRect(random()*w,random()*h-130,random()*3+1,random()*240+16)
  }
  for(let i=0;i<28;i++){
   const x=random()*w,y=random()*h
   g.fillStyle='#74838e38'
   g.fillRect(x,y,random()*2+1,random()*13+2)
   g.fillRect(x-1,y+6,1,random()*5+1)
   g.fillStyle='#a886673f';g.fillRect(x+1,y+1,1,random()*8+1)
  }
 })
 return map
}

// Meshes in salon.glb share their original wood, paint and brass materials
// across the vehicle. Isolate the old trim from props, books and new fittings.
export function stockCabin(rv,refs){
 const frame=squareWindow(rv)
 const washed=whitewash(),finishes=new Map(),parts=[],books=[],bedding=[]
 const enamel={Amber:'#abbac4',Nut:'#8f9fa9',Maple:'#d2dae0',Dune:'#d7e1ea'}
 const trim={Bean:'#4d5e68',Brass:'#8f9ba2',Flame:'#d3eaff'}
 const cupboards={Amber:'#b6a18a',Nut:'#897969',Bean:'#53626c',Pine:'#4b636e',Lake:'#8097a2',Mist:'#bccad0',Brass:'#9eaaac',Flame:'#d3eaff'}
 const table={Amber:'#c9ab89',Nut:'#896a53',Lake:'#748e9b',Mist:'#aabac5',Pine:'#566e77'}
 const textiles={Oat:'#dce1e3',Mist:'#a6b3ba',Pine:'#708688',Dune:'#bdc7c9'}
 const palette={craft:cupboards,style:cupboards,door:cupboards,shelf:cupboards,packing:cupboards,chair:table,bed:textiles,drive:table}
 rv.traverse(o=>{
  if(!o.isMesh||!o.name.includes('_'))return
  const kind=o.name.split('_')[0],source=o.material,mat=source.name
  const bounds=o.geometry.boundingBox
  if(kind==='style'&&bounds.min.y>1.3)books.push(o)
  if(kind==='bed'&&['Dune','Mist','Pine'].includes(mat))bedding.push(o)
  const hull=kind==='interior'
  if(hull&&bounds.max.y<.02)return // Floorboards have their own finish.
  const repaint=hull&&mat in enamel
  const tone=hull?(enamel[mat]||trim[mat]):palette[kind]?.[mat]
  if(!tone)return
  const key=mat+tone
  if(!finishes.has(key)){
   const old=source.clone()
   old.color.set(tone)
   if(repaint)old.map=washed
   if(mat==='Flame')old.emissive.set(tone)
   finishes.set(key,old)
  }
  parts.push({o,source,old:finishes.get(key),repaint})
 })
 return d=>{
  const original=!d.build
  frame.visible=original
  for(const {o,old,source,repaint} of parts){
   o.material=original&&(!repaint||d.worn.wall==null)?old:source
  }
  for(const o of books)o.visible=!original
  for(const o of bedding)o.visible=!original||d.goods.includes(0)||d.worn.bedding===3
  refs.accessories.visible=!original
  refs.rail.material.color.set(original?'#8a969f':'#db9b47')
 }
}
