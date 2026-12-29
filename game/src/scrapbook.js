import {regions} from './regions.js'

export const sheetKey=e=>e.run+'-'+e.c
export const photoKey=(photo,photos)=>'photo:'+(photo.id||'old-'+photos.indexOf(photo))
const flowerNote=t=>/压了一枚|压制了|窗台上开了/.test(t)
function craftName(note){
 if(note.startsWith('来信'))return note.split(' · ')[1]+'的信'
 if(note.startsWith('溪边速写'))return '溪边速写'
 if(note.includes('日出'))return '清晨票根'
 if(note.startsWith('奶瓶签'))return '奶瓶签'
 const sale=note.match(/第\d+次出杯/)
 if(sale)return sale[0]
 if(note.includes('书签'))return '压花书签'
 if(note.includes('织带'))return '织带'
 return note.split(/做了|开了|打磨了|织成/).at(-1).slice(0,16)
}
// IDs are chapter-local. Photos stay in IndexedDB and are never copied into a layout.
export function materials(entry,photos){
 const items=new Map()
 function add(id,data){items.set(id,{id,...data})}
 for(const {name,i,desc} of entry.found){
  add('item:'+i,{name,i,kind:i===3?'录音':'风物',source:desc||regions[entry.c].town})
 }
 for(const note of entry.crafts){
  const flower=flowerNote(note)
  const n=flower?regions.findIndex(r=>note.includes(r.items[2])):-1
  add('craft:'+note,{name:craftName(note),kind:'手作',source:note,i:flower?2:4,c:n<0?entry.c:n})
 }
 entry.shots.forEach((photo,index)=>add(photoKey(photo,photos),{
  name:'照片',kind:'照片',photo,index,source:photo.place||regions[entry.c].town
 }))
 return items
}
export function restorePieces(entry,layout){
 const seen=new Set(),pieces=[]
 for(const p of layout?.pieces||[]){
  if(seen.has(p.id)||!entry.items.has(p.id))continue
  seen.add(p.id)
  pieces.push({...p})
 }
 return pieces
}
export function canPlace(entry,pieces,id,side){
 const photo=!!entry.items.get(id).photo
 return pieces.filter(p=>p.id!==id&&p.side===side&&!!entry.items.get(p.id).photo===photo).length<(photo?2:6)
}
export const clamp=(n,l,r)=>Math.min(r,Math.max(l,n))
// Coordinates are proportions of the unlined paper on each leaf. Reflow only
// automatically positioned pieces, preserving hand-positioned ones on resize.
export function layoutPieces(entry,pieces){
 const result=new Map()
 for(const side of [0,1]){
  const row=pieces.filter(p=>p.side===side)
  const photos=row.filter(p=>entry.items.get(p.id).photo),others=row.filter(p=>!entry.items.get(p.id).photo)
  const top=!photos.length?0:!others.length?1:others.length>3?.44:.61
  for(const group of [photos,others]){
   const photo=group===photos,cols=photo?group.length:Math.min(3,group.length)
   const rows=Math.ceil(group.length/cols)
   const height=(photo?top:1-top)/rows
   group.forEach((p,i)=>{
    const r=Math.floor(i/cols),count=Math.min(cols,group.length-r*cols)
    const x=(i%cols+.5)/count,y=(photo?0:top)+(r+.5)*height
    const k=[.73,1,1.21][p.size??1]
    const w=Math.min(.94,(photo?.88:side?.32:.44)*k,.91*k/count)
    const h=Math.min(.92,(photo?.86:side?.87:.51)*k,height*.88*k)
    result.set(p.id,{...p,w,h,x:clamp(p.x??x,w/2,1-w/2),y:clamp(p.y??y,h/2,1-h/2)})
   })
  }
 }
 return pieces.map(p=>result.get(p.id)).sort((a,b)=>(a.layer||0)-(b.layer||0))
}
// Fit the rotated bounding box to the actual paper, including portrait exports.
export function fitPiece(p,ratio){
 const rad=p.angle*Math.PI/180,s=Math.abs(Math.sin(rad)),c=Math.abs(Math.cos(rad))
 const w=p.w*c+p.h*s/ratio,h=p.h*c+p.w*s*ratio
 const scale=Math.min(1,.98/w,.98/h)
 return {...p,w:p.w*scale,h:p.h*scale,x:clamp(p.x,w*scale/2,1-w*scale/2),y:clamp(p.y,h*scale/2,1-h*scale/2)}
}
export function captionSource(entry,pieces){
 const selected=pieces.map(p=>entry.items.get(p.id))
 const placedItems=selected.map(item=>({name:item.name,source:(item.kind+' · '+item.source).slice(0,110)}))
 const photoCount=selected.filter(i=>i.photo).length
 const actions=selected.map(item=>item.photo?'在'+item.source+'拍了一张照片':item.kind==='手作'?item.source:
  (item.kind==='录音'?'录下了':'收集了')+item.name)
 // Exclude the contents of letters, nicknames and arbitrary user input.
 const context=entry.log.map(l=>l.text).filter(t=>/^(收养了橘猫|我亲手做了一杯|不用请假的日出|在水车边画下)/.test(t)).slice(-4)
 const myActions=[...new Set(['途经'+regions[entry.c].town,...actions,...context])].map(s=>s.slice(0,100))
 return {chapter:entry.c,photoCount,placedItems,myActions,moodStage:'S'+clamp(entry.mood||1,1,5)}
}
export function localCaption(entry,source){
 const r=regions[entry.c],picks=source.placedItems
 const fields=picks.filter(i=>i.source.startsWith('风物')).slice(0,2)
 const craft=picks.find(i=>i.source.startsWith('手作'))
 const tape=picks.find(i=>i.source.startsWith('录音'))
 const photo=picks.find(i=>i.name==='照片')
 const lines=[]
 if(photo)lines.push('我把在'+photo.source.split(' · ').slice(1).join(' · ')+'拍的照片贴在这里。')
 if(craft)lines.push(craft.name==='织带'?(craft.source.includes('亲手')?'指尖还记得亲手编织带时，一上一下穿过的线。':'我把请朵央代做的织带也夹进了手账。'):'翻到这页，我又想起了'+craft.name+'。')
 if(fields.length)lines.push('看着纸上的'+fields.map(i=>i.name).join('和')+'，那天的路又慢慢清楚起来。')
 if(tape)lines.push('闭上眼睛，耳边又响起了「'+tape.name+'」。')
 return {title:r.title,body:lines.join('')+'在'+r.town+'，我好像终于舍得把脚步放慢一点了。'}
}
