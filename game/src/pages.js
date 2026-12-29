import {inscription,sticker,fieldCard} from './fieldbook'
import {fishArt} from './shortWalks'
import {payload,validCaption} from './postscript'
import {photoStore} from './photos'
import {regions,icons,numerals} from './regions.js'
import './pages.css'

// Only immutable, recorded events are eligible for the optional chapter summary.
// The local summary is saved before this request and remains available offline.
export async function compose(page,save){
 if(!import.meta.env.VITE_JOURNAL_ENABLED || !page?.memories?.length)return
 try{
  const source=payload(page)
  const res=await fetch('/api/travel-page',{method:'POST',headers:{'Content-Type':'application/json','X-Journal':'1'},
   body:JSON.stringify(source),signal:AbortSignal.timeout(20000)})
  if(!res.ok)return
  const {title,body,refs}=await res.json()
  if(!validCaption({title,body,refs},source.myActions))return
  Object.assign(page,{title,body,refs,generated:true})
  save()
  document.dispatchEvent(new CustomEvent('page-ready',{detail:page}))
 }catch{/* Offline or invalid response: keep the saved local page. */}
}

const pad=n=>String(n).padStart(2,'0')
const recordedKm=p=>Number.isFinite(p?.distance)?p.distance:800
const chapterOf=p=>regions[p?.chapter]?Number(p.chapter):0
const runOf=p=>Math.max(1,Number(p?.run)||1)
const artOf=c=>import.meta.env.BASE_URL+regions[c].art
const tone=['#346a55','#9b612d','#356d84','#945467','#4b6950']
const letter='Georgia,"Kaiti SC",KaiTi,STKaiti,serif'
function el(parent,tag,cls,text){
 const child=document.createElement(tag)
 if(cls)child.className=cls
 if(text!=null)child.textContent=String(text)
 parent.append(child)
 return child
}
function button(parent,cls,label,action){
 const b=el(parent,'button',cls,label)
 b.type='button';b.onclick=action
 return b
}
function drawing(chapter){
 const twig='M11 101Q77 81 135 8M47 85L42 51M78 64L78 32M102 43L118 55'
 const petal=Array.from({length:6},(_,i)=>'<ellipse cx="0" cy="-7" rx="4.2" ry="8.2" transform="rotate('+i*60+')" />').join('')
 const flower=(x,y,s)=>'<g transform="translate('+x+' '+y+') scale('+s+')"><g fill="'+regions[chapter].flower+'" stroke="#a25232" stroke-width=".55">'+petal+'</g><circle r="4" fill="#d7952d"/></g>'
 const leaf=(x,y,a)=>'<path fill="#708658" d="M0 0Q6 -26 31 -18Q23 1 0 0" transform="translate('+x+' '+y+') rotate('+a+')"/>'
 return '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="114" viewBox="0 0 156 114"><path d="'+twig+'" stroke="#778957" stroke-width="2" fill="none"/>'+leaf(49,85,-70)+leaf(65,73,58)+leaf(85,59,-46)+leaf(108,38,-55)+leaf(104,43,48)+flower(40,53,.85)+flower(78,30,1.04)+flower(128,57,.78)+flower(132,15,.85)+'</svg>'
}
function motif(parent,c){
 const sprig=el(parent,'div','rb-sprig')
 sprig.setAttribute('aria-hidden','true')
 sprig.innerHTML=drawing(c)
}
function stamp(parent,c){
 const post=el(parent,'div','rb-post')
 post.setAttribute('aria-hidden','true')
 el(post,'b','',regions[c].town)
 el(post,'i','','✧  '+pad(c+1)+'  ✧')
 el(post,'span','','沿  途   记')
}
function uniqueText(items=[]){
 return [...new Set(items.filter(v=>typeof v==='string'&&v.trim()))]
}
// Never change the saved page or move a user's photo to a different chapter.
// d.photos indices are global even when looking at a previous journey.
function volume(d,run){
 const current=run===runOf(d),active=chapterOf(d)
 const pages=d.pages||[],photos=d.photos||[],entries=[]
 for(let c=0;c<regions.length;c++){
  const region=regions[c],record=current?(c===active?d:d.archives?.[c]):d.volumes?.[run]?.[c]
  const summary=pages.find(p=>chapterOf(p)===c&&runOf(p)===run)
  const shots=photos.filter(p=>chapterOf(p)===c&&runOf(p)===run)
  if(!record&&!summary&&!shots.length)continue
  const memories=uniqueText([...(record?.events||[]),...(summary?.events||[])])
  const found=region.items.flatMap((name,i)=>{
   const detail=record?.found?.[i]??summary?.found?.[i]
   const saved=summary?.stickers?.some(s=>s.i===i)
   if(!detail&&!saved)return []
   return [{name,i,desc:typeof detail==='string'?detail:''}]
  })
  const personal=t=>[region.host,region.clerk,'递给','相识','旅人','交谈','店主','赠给','送给','编织','请我','一起','亲手','牧民','农户','渔民','花农','木匠'].some(w=>t.includes(w))&&!t.includes('留言簿')
  const log=memories.map(text=>({kind:personal(text)?'相遇':text.includes('拍照')||text.includes('照片')?'留影':'沿途',text}))
  const lead=shots.includes(photos[summary?.photo])?photos[summary.photo]:shots[0]
  const letter=c===4&&(record?.posted||summary?.letter)
  const crafts=memories.filter(t=>/(亲手做了|代做了|压了一枚|压制了|窗台上开了)/.test(t)&&!/出杯|递给/.test(t))
  if(!crafts.length&&(record?.made||summary?.made))crafts.push(record?.made||summary.made)
  if(c===0){
   if(memories.includes('不用请假的日出'))crafts.push('不用请假的日出')
   if(record?.fish?.length===3||memories.some(t=>t.startsWith('在水车边画下三种鱼')))crafts.push('溪边速写 · 红尾鱼、银鲫和虹鳟')
  }
  entries.push({c,run,shots,crafts,summary,found,lead,log,letter,stars:current?d.stars?.[c]||0:0})
 }
 return entries
}
function paginate(entries){
 const list=[]
 for(const entry of entries){
  const add=(kind,offset=0)=>list.push({entry,kind,offset})
  add('记事')
  for(let i=5;i<entry.log.length;i+=5)add('记事',i)
  for(let i=0;i<entry.shots.length;i+=6)add('照片',i)
  for(let i=0;i<entry.found.length;i+=3)add('收藏',i)
  if(entry.letter)add('寄给自己')
  if(entry.summary)add('章末')
 }
 return list
}

// IndexedDB may still be restoring photographs when the reader opens.
async function photoUrl(record){
 if(record?.url)return record.url
 if(!record?.id)return null
 try{return await photoStore(record.id)}catch{return null}
}
function photoCard(parent,record,entry,open,main=false){
 const {c,shots}=entry,index=shots.indexOf(record)
 const card=el(parent,record?'button':'figure','rb-photo'+(main?' rb-main':''))
 const frame=el(card,'span','rb-frame')
 const image=el(frame,'img')
 const place=record?.place||regions[c].name
 image.alt=record?place+' · 照片 '+(index+1):place+' · 章节风景插画'
 image.draggable=false
 const caption=el(card,'span','rb-caption',record?'No. '+pad(index+1)+'　'+place:'沿途风景　/　'+place)
 const fallback=()=>{
  if(record)caption.textContent='No. '+pad(index+1)+'　照片暂时无法读取'
  card.disabled=true
  image.onerror=()=>image.remove()
  image.alt=place+' · 章节插画'
  image.src=artOf(c)
 }
 if(!record)fallback()
 else{
  card.type='button'
  card.setAttribute('aria-label','查看第 '+(index+1)+' 张照片')
  card.onclick=()=>open(index)
  image.onerror=fallback
  photoUrl(record).then(url=>{if(url)image.src=url;else fallback()})
 }
 return card
}
function lightbox(host,entry,start,exit){
 const last=document.activeElement
 const {shots,c}=entry
 const panel=el(host,'div','rb-viewer')
 panel.setAttribute('role','dialog')
 panel.setAttribute('aria-label',regions[c].name+' · 照片')
 const image=el(panel,'img')
 const controls=el(panel,'div','rb-lightbar')
 const prev=button(controls,'','‹ 上一张',()=>move(-1))
 const count=el(controls,'span')
 const next=button(controls,'','下一张 ›',()=>move(1))
 const close=button(controls,'','返回手账',done)
 let index=start
 function done(){
  panel.remove();exit()
  if(last?.isConnected)last.focus({preventScroll:true})
 }
 async function show(){
  const ticket=index
  count.textContent=pad(index+1)+' / '+pad(shots.length)
  prev.disabled=index===0;next.disabled=index===shots.length-1
  image.alt='照片 '+(index+1)
  image.removeAttribute('src')
  const url=await photoUrl(shots[ticket])
  if(index!==ticket||!panel.isConnected)return
  image.onerror=()=>{image.alt='照片暂时无法读取'}
  if(url)image.src=url
  else image.alt='照片暂时无法读取'
 }
 function move(step){
  if(shots[index+step]){index+=step;show()}
 }
 panel.onclick=e=>{if(e.target===panel)done()}
 close.focus({preventScroll:true})
 show()
 return {move,done}
}

function renderLeaf(left,right,spread,open){
 const {entry,kind,offset}=spread
 const {c,run,shots,log,found,lead,summary}=entry
 const region=regions[c],isSummary=kind==='章末'
 const kicker=el(left,'div','rb-kicker')
 el(kicker,'span','','第 '+numerals[c]+' 章')
 el(kicker,'span','','VOL. '+pad(run))
 el(left,'h2','rb-heading',region.name)
 if(kind==='照片'){
  const strip=el(left,'div','rb-gallery')
  shots.slice(offset,offset+3).forEach((shot,i)=>photoCard(strip,shot,entry,open,i===0))
 }else{
  const photo=kind==='记事'&&offset&&shots.length?shots[Math.min(offset/5,shots.length-1)]:lead
  photoCard(left,photo,entry,open,true)
 }
 const route=el(left,'div','rb-route')
 el(route,'strong','',region.town)
 el(route,'span','',c*800+' — '+(c*800+(isSummary?recordedKm(summary):800))+' km')
 stamp(left,c)
 el(right,'div','rb-kicker',kind==='寄给自己'?'旅 人 邮 箱':isSummary?'章 末 手 记':kind==='照片'?'随 手 拍 下':kind==='收藏'?'旅 途 收 藏':'一 路 拾 记')
 const heading=kind==='寄给自己'?'致雨夜里的我':isSummary?summary.title:kind==='照片'?'窗里，窗外':kind==='收藏'?'装进口袋的风景':offset?'还有这些片刻':region.title
 el(right,'h2','rb-heading',heading)
 const content=el(right,'div','rb-entries')
 if(kind==='寄给自己'){
  el(content,'p','rb-body',entry.letter)
  el(content,'p','rb-note','从木溪镇，寄往三个月前的写字楼。')
 }else if(isSummary){
  el(content,'p','rb-body',summary.body)
  const stickers=el(content,'div','rb-tags')
  if(entry.stars>=2)el(stickers,'span','',['牧场花纹','麦穗烫金','海浪印记','干花压纹','树叶印记'][c])
  if(entry.stars===3&&c===4)el(stickers,'span','','✦ 归乡印章')
  for(const {i} of summary.stickers||[])if(region.items[i])el(stickers,'span','',icons[i]+' '+region.items[i])
 }else if(kind==='照片'){
  const strip=el(content,'div','rb-gallery')
  shots.slice(offset+3,offset+6).forEach((shot,i)=>photoCard(strip,shot,entry,open,i===0))
  if(!strip.childElementCount){
   el(content,'p','rb-empty',region.town+' · '+shots.length+' 张照片')
   el(content,'p','rb-note','点开照片，可以看大图。')
  }
 }else if(kind==='收藏'){
  for(const {i,name,desc} of found.slice(offset,offset+3)){
   const row=el(content,'section','rb-item')
   el(row,'i','rb-thumb').innerHTML=sticker(c,i)
   const words=el(row,'div')
   el(words,'b','',name)
   if(desc&&desc!==name)el(words,'p','',desc)
  }
 }else if(log.length){
  for(const {kind:tag,text} of log.slice(offset,offset+5)){
   const row=el(content,'div','rb-event')
   el(row,'span',tag==='相遇'?'rb-person':'',tag)
   el(row,'p','',text)
  }
 }else{
  el(content,'p','rb-empty','从这里，开始第'+numerals[c]+'段旅途。')
  el(content,'p','rb-note','路上拍的照片、带回的收藏和遇见的人，都会自动记在这里。')
 }
 const bottom=el(right,'div','rb-bottom')
 el(bottom,'span','',isSummary?'第 '+numerals[c]+' 程　·　'+recordedKm(summary)+' km':shots.length+' 张照片　·　'+found.length+' 件收藏')
 motif(right,c)
}


// A companion index, deliberately separate from the inventory and its actions.
function cabinet(parent,sound,download){
 const shelf=el(parent,'aside','rb-cabinet')
 shelf.setAttribute('aria-label','收集图鉴')
 const heading=el(shelf,'div','rb-cab-title')
 el(heading,'b','','收集图鉴')
 const place=el(heading,'span')
 const rail=el(shelf,'nav','rb-cab-nav')
 const content=el(shelf,'section','rb-cab-body')
 const actions=el(shelf,'div','rb-download')
 const types=['风物图鉴','手作纪念','风景相册','声音磁带']
 let tab=0,entry,preview,playTimer
 function draw(){
  content.replaceChildren()
  content.scrollTop=0
  const {c,found,shots,crafts}=entry
  for(const [i,btn] of [...rail.children].entries())btn.setAttribute('aria-pressed',String(tab===i))
  place.textContent=regions[c].town+' · '+found.length+'/6'
  const empty=title=>{
   el(content,'div','rb-unknown','?')
   el(content,'p','rb-cab-note',title)
  }
  function play(){
   const enabled=sound?.(c)
   let status=content.querySelector('.rb-tape-status')
   if(!status)status=el(content,'div','rb-tape-status')
   status.setAttribute('aria-live','polite')
   status.textContent=enabled?'正在回听 · '+regions[c].items[3]:'声音已关闭，请先回车开启声音。'
   clearTimeout(playTimer)
   if(enabled)playTimer=setTimeout(()=>status.remove(),4300)
  }
  function detail(i,item){
   content.replaceChildren()
   const back=button(content,'rb-back','‹ 返回风物图鉴',draw)
   el(content,'h3','',item.name)
   inscription(content,c,i)
   if(item.desc)el(content,'p','rb-cab-note',item.desc)
   if(i===3)button(content,'rb-play','▷ 回听采音',play)
   content.scrollTop=0;back.focus({preventScroll:true})
  }
  if(tab===0){
   const rack=el(content,'div','rb-rack')
   regions[c].items.forEach((_,i)=>{
    const item=found.find(f=>f.i===i)
    const card=fieldCard(rack,c,i,!!item)
    if(item)card.onclick=()=>detail(i,item)
   })
  }else if(tab===1){
   if(!crafts.length)empty('在镇上留下的手作会收在这里。')
   for(const note of crafts){
    const panel=el(content,'article','rb-craft')
    if(note==='不用请假的日出'){
     panel.innerHTML='<svg viewBox="0 0 160 110" aria-hidden="true"><rect width="160" height="110" rx="6" fill="#ffdfba"/><circle cx="113" cy="36" r="22" fill="#ff9465"/><path d="M0 74L36 27L64 52L87 17L160 82V110H0" fill="#7089a0"/><path d="M18 51L36 27L56 45L41 40L32 47L31 40ZM70 43L87 17L121 48L101 38L90 46L87 29Z" fill="#fff6e9"/><path d="M0 74Q41 61 91 83T160 66V110H0" fill="#548378"/><path d="M70 110Q113 95 90 87Q154 90 105 110" fill="#ffdfa5"/></svg>'
    }else if(note.startsWith('溪边速写'))panel.innerHTML=[0,1,2].map(fishArt).join('')
    else if(/压了一枚|压制了|窗台上开了/.test(note)){
     const n=regions.findIndex(r=>note.includes(r.items[2]))
     panel.innerHTML=sticker(n<0?c:n,2)
    }else panel.innerHTML=sticker(c,4)
    el(panel,'p','',note)
   }
  }else if(tab===2){
   if(!shots.length)empty('按 P，留下一张沿途的风景。')
   else{
    const gallery=el(content,'div','rb-snapshots')
    for(const record of shots)photoCard(gallery,record,entry,preview)
   }
  }else{
   const tape=found.find(f=>f.i===3)
   if(!tape)empty('旅途中录下的声音会收在这里。')
   else{
    el(content,'h3','',tape.name)
    inscription(content,c,3)
    button(content,'rb-play','▷ 回听采音',play)
   }
  }
 }
 types.forEach((title,i)=>button(rail,'',title,()=>{tab=i;draw()}))
 return (record,open)=>{
  if(entry===record)return
  entry=record;preview=open
  actions.replaceChildren()
  actions.hidden=!entry.summary
  if(entry.summary){
   button(actions,'','横版 PNG',()=>download(entry.summary,false))
   button(actions,'','竖版 PNG',()=>download(entry.summary,true))
  }
  draw()
 }
}
function readBook(d,menu,chapter,locked,sound){
 menu('','',[],dialog=>{
  dialog.replaceChildren()
  const root=el(dialog,'section','rb-reader'+(locked?' spread rb-summary':''))
  root.setAttribute('aria-label',locked?'章末手记':'旅行手账')
  root.tabIndex=-1
  root.autofocus=true
  const base=runOf(d)
  const runs=[...new Set([base,...(d.pages||[]).map(runOf),...(d.photos||[]).map(runOf)])].sort((a,b)=>a-b)
  let run=locked?runOf(locked):base
  let spreads=[],index=0,viewer=null
  const header=el(root,'div','rb-head')
  const heading=el(header,'div','rb-title','旅行手账')
  const chapters=el(header,'nav','rb-tabs')
  const layout=el(root,'div','rb-layout')
  const cover=el(layout,'div','rb-cover')
  const indexPanel=cabinet(layout,sound,(page,tall)=>exportPage(d,d.pages.indexOf(page),tall))
  const sheets=el(cover,'div','rb-pages')
  const footer=el(root,'nav','rb-controls')
  const prev=button(footer,'rb-turn','‹  上一页',()=>step(-1))
  const indicator=el(footer,'span','rb-page-no')
  indicator.setAttribute('aria-live','polite')
  const next=button(footer,'rb-turn','下一页  ›',()=>step(1))
  const sections=el(footer,'div','rb-sections')
  function setRun(n,c){
   run=n
   spreads=paginate(volume(d,n))
   if(locked){
    // Old saves had one page per run and didn't record a chapter number.
    const match=spreads.find(p=>p.entry.c===chapterOf(locked))
    if(match){
     const entry={...match.entry,summary:locked}
     const chosen=d.photos?.[locked.photo]
     if(entry.shots.includes(chosen))entry.lead=chosen
     spreads=[{kind:'章末',entry}]
    }
   }
   index=Math.max(0,spreads.findIndex(p=>p.entry.c===c))
   chapters.replaceChildren()
   if(!locked){
    if(runs.length>1){
     const select=el(chapters,'select','rb-volumes')
     select.setAttribute('aria-label','选择旅程')
     for(const r of runs)el(select,'option','','第 '+r+' 册').value=r
     select.value=String(n)
     select.onchange=()=>setRun(Number(select.value),0)
    }
    for(let i=0;i<spreads.length;i++){
     const {entry:e}=spreads[i]
     if(spreads[i-1]?.entry===e)continue
     const tab=button(chapters,'rb-tab',regions[e.c].town,()=>jump(i))
     tab.dataset.chapter=e.c
     tab.style.setProperty('--rb-tint',tone[e.c])
    }
   }
   render()
  }
  function render(direction=0){
   const spread=spreads[index]
   if(!spread)return
   const {c}=spread.entry
   root.style.setProperty('--rb-ink',tone[c])
   heading.textContent=locked?'旅行手账　·　章末':'旅行手账'
   for(const tab of chapters.querySelectorAll('.rb-tab')){
    const on=Number(tab.dataset.chapter)===c
    tab.setAttribute('aria-current',on?'page':'false')
    if(on)tab.scrollIntoView({block:'nearest',inline:'nearest'})
   }
   sheets.replaceChildren()
   const left=el(sheets,'section','rb-leaf rb-left')
   const right=el(sheets,'section','rb-leaf rb-right')
   const preview=i=>{
    if(viewer)return
    viewer=lightbox(root,spread.entry,i,()=>{viewer=null;layout.inert=header.inert=footer.inert=false})
    layout.inert=header.inert=footer.inert=true
   }
   renderLeaf(left,right,spread,preview)
   indexPanel(spread.entry,preview)
   el(sheets,'div','rb-spine')
   cover.scrollTop=0
   if(direction&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const leaf=direction>0?left:right
    leaf.animate([
     {transform:'perspective(1450px) rotateY('+(direction>0?68:-68)+'deg)',opacity:.34,filter:'brightness(.83)'},
     {transform:'perspective(1450px) rotateY(0deg)',opacity:1,filter:'brightness(1)'}
    ],{duration:290,easing:'cubic-bezier(.22,.6,.29,1)'})
   }
   prev.disabled=index===0
   next.disabled=index===spreads.length-1
   indicator.textContent=pad(index+1)+' / '+pad(spreads.length)
   sections.replaceChildren()
   for(let i=0;i<spreads.length;i++){
    const p=spreads[i]
    if(p.entry!==spread.entry||p.offset>0)continue
    const key=button(sections,'rb-section',p.kind,()=>jump(i))
    key.setAttribute('aria-current',spread.kind===p.kind?'page':'false')
   }
   if(locked)footer.hidden=true
  }
  function jump(to){
   if(!spreads[to]||index===to)return
   const direction=Math.sign(to-index)
   index=to;render(direction)
  }
  function step(delta){
   if(viewer)viewer.move(delta)
   else jump(index+delta)
  }
  const events=new AbortController(),options={signal:events.signal}
  dialog.addEventListener('keydown',e=>{
   if(!root.isConnected||e.target.tagName==='SELECT')return
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault();e.stopPropagation();step(e.key==='ArrowRight'?1:-1)
   }else if(e.key==='Escape'&&viewer){
    e.preventDefault();e.stopPropagation();viewer.done()
   }
  },options)
  let touch
  root.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true})
  root.addEventListener('touchend',e=>{
   if(!touch||!e.changedTouches.length)return
   const dest=e.changedTouches[0],dx=dest.clientX-touch.clientX,dy=dest.clientY-touch.clientY
   if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.6)step(dx>0?-1:1)
   touch=null
  },{passive:true})
  document.addEventListener('page-ready',e=>{
   if(root.isConnected&&!viewer&&spreads[index]?.kind==='章末'&&e.detail===spreads[index].entry.summary)render()
  },options)
  // The same dialog is reused by the map and other menus. A queued close
  // from a previous menu must not discard listeners for this reader.
  dialog.addEventListener('close',()=>{
   if(!dialog.open||!root.isConnected)events.abort()
  },options)
  setRun(run,chapter)
 })
}

export function album(d,menu,chapter=chapterOf(d),sound){
 readBook(d,menu,Number(chapter),null,sound)
}
export function journal(d,n,menu,sound){
 const page=d.pages?.[n]
 if(page)readBook(d,menu,chapterOf(page),page,sound)
 else album(d,menu,chapterOf(d),sound)
}

async function raster(url){
 if(!url)return null
 const img=new Image()
 img.src=url
 try{await img.decode();return img}catch{return null}
}

export async function exportPage(d,n,tall=false){
 const p=d.pages?.[n]
 if(!p)return
 const c=chapterOf(p),region=regions[c],shot=d.photos?.[p.photo]
 const chosen=shot&&chapterOf(shot)===c&&runOf(shot)===runOf(p)?shot:null
 const photo=await raster(await photoUrl(chosen))||await raster(artOf(c))
 const canvas=document.createElement('canvas')
 const w=canvas.width=tall?1080:1600,h=canvas.height=tall?1920:1000
 const g=canvas.getContext('2d')
 const paper=g.createLinearGradient(0,0,w,0)
 for(const [t,col] of [[0,'#f5e4c6'],[.46,'#fff6e2'],[.499,'#e7d3b3'],[.505,'#f8eacf'],[1,'#fff6e4']])paper.addColorStop(t,col)
 g.fillStyle=tall?'#fff4df':paper;g.fillRect(0,0,w,h)
 g.fillStyle='#8a562209'
 for(let i=0;i<75000;i++)g.fillRect((i*347.32)%w,(i*i*.057)%h,2,2)
 const x=tall?84:872,y=tall?1025:232
 g.fillStyle=tone[c];g.font='bold 31px '+letter
 g.fillText('慢旅房车　/　第'+numerals[c]+'章　·　'+region.name,80,94)
 g.save();g.translate(tall?84:70,174);g.rotate(-.042)
 const dw=tall?886:650,dh=tall?590:490
 g.shadowColor='#43280842';g.shadowBlur=26;g.shadowOffsetY=15
 g.fillStyle='#fffefa';g.fillRect(0,0,dw+28,dh+94);g.shadowColor='transparent'
 if(photo){
  const scale=Math.max(dw/photo.width,dh/photo.height),sw=dw/scale,sh=dh/scale
  g.drawImage(photo,(photo.width-sw)/2,(photo.height-sh)/2,sw,sh,14,14,dw,dh)
 }
 g.fillStyle=tone[c];g.font='italic 29px '+letter;g.fillText('No. '+pad(c+1)+'　/　'+region.town+'　·　'+recordedKm(p)+' km',38,dh+65)
 g.fillStyle='#d9bc80b5';g.fillRect(dw*.36,-20,212,54);g.restore()
 g.fillStyle=tone[c];g.font='bold 54px '+letter;g.fillText(p.title,x,y-65,w-x-60)
 g.font=(tall?'39px ':'34px ')+letter
 const text=Array.from(p.body||''),count=tall?22:18,lines=[]
 for(let i=0;i<text.length;){
  let end=i+count
  while(end<text.length&&'，。！、？）”》：；'.includes(text[end]))end++
  lines.push(text.slice(i,end).join(''))
  i=end
 }
 const spacing=Math.min(tall?76:66,(h-y-250)/Math.max(1,lines.length))
 if(spacing<47)g.font=Math.max(19,Math.floor(spacing*.7))+'px '+letter
 lines.forEach((piece,i)=>{
  const line=y+34+i*spacing
  g.fillStyle='#bc9c7155';g.fillRect(x,line+15,w-x-78,1)
  g.fillStyle='#514534';g.fillText(piece,x,line,w-x-80)
 })
 const sprig=await raster('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(drawing(c)))
 if(sprig){
  g.save();g.globalAlpha=.86;g.globalCompositeOperation='multiply'
  g.drawImage(sprig,w-505,h-219,222,159);g.restore()
 }
 g.save();g.translate(w-151,h-145);g.rotate(-.18);g.strokeStyle='#b25d46';g.lineWidth=4
 for(const r of [75,67]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke()}
 g.textAlign='center';g.font='bold 23px '+letter;g.fillStyle='#af5341'
 g.fillText(region.town,0,-9);g.fillText(recordedKm(p)+' KM',0,25);g.restore()
 g.fillStyle='#9b6048';g.font='28px '+letter
 g.fillText('第 '+numerals[c]+' 程　·　沿途拾记',74,h-75)
 const labels=(p.stickers||[]).flatMap(({i})=>region.items[i]?[icons[i]+' '+region.items[i]]:[])
 g.fillText(labels.join('　'),tall?74:414,h-(tall?144:75),tall?468:642)
 const link=document.createElement('a')
 link.download=p.title+'.png';link.href=canvas.toDataURL('image/png');link.click()
}
import './cabinet.css'
