import {letterArt} from './letterArt.js'
import {inscription,sticker,fieldCard} from './fieldbook'
import {fishArt} from './shortWalks'
import {uniquePhotos,validCaption} from './postscript'
import {photoStore} from './photos'
import {regions,numerals} from './regions.js'
import './pages.css'

import {canPlace,captionSource,clamp,fitPiece,layoutPieces,localCaption,materials,restorePieces,sheetKey} from './scrapbook.js'
import './cabinet.css'

const writing=new WeakSet()
const enabled=import.meta.env.VITE_JOURNAL_ENABLED&&['localhost','127.0.0.1','[::1]'].includes(location.hostname)
async function compose(d,key,page,source,save){
 if(!enabled)return
 writing.add(page)
 try{
  const res=await fetch('/api/travel-page',{method:'POST',headers:{'Content-Type':'application/json','X-Journal':'1'},
   body:JSON.stringify(source),signal:AbortSignal.timeout(20000)})
  if(!res.ok)return
  const {title,body,refs}=await res.json()
  if(!validCaption({title,body,refs},source.myActions,source.placedItems)||d.scrapbook[key]!==page)return
  Object.assign(page,{title,body,generated:true})
  save()
 }catch{/* The saved local caption is still readable. */}
 finally{
  writing.delete(page)
  if(d.scrapbook[key]===page)document.dispatchEvent(new CustomEvent('page-ready',{detail:page}))
 }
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
  const shots=uniquePhotos(photos.filter(p=>chapterOf(p)===c&&runOf(p)===run))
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
  const letter=c===4&&(record?.posted||summary?.letter)
  const crafts=memories.filter(t=>/(亲手做了|代做了|压了一枚|压制了|窗台上开了)/.test(t)&&!/出杯|递给/.test(t))
  if(!crafts.length&&(record?.made||summary?.made))crafts.push(record?.made||summary.made)
  if(c===0){
   if(memories.includes('不用请假的日出'))crafts.push('不用请假的日出')
   for(const note of memories)if(/^(来信|门边的搪瓷杯|收到回礼|奶瓶签|录下雾铃村|收到旧铜铃挂件|收到了|最后一个空瓶|在铃溪镇第\d+次出杯)/.test(note))crafts.push(note)
   if(record?.fish?.length===3||memories.some(t=>t.startsWith('在水车边画下三种鱼')))crafts.push('溪边速写 · 红尾鱼、银鲫和虹鳟')
  }
  const entry={c,run,shots,crafts,summary,found,log,letter,stars:current?d.stars?.[c]||0:0,
   mood:summary?.mood??(current&&c===active?d.mood:c+1),km:summary?recordedKm(summary):Math.floor(record?.km||0)}
  entry.items=materials(entry,photos)
  entries.push(entry)
 }
 return entries
}
async function photoUrl(record){
 if(record?.url)return record.url
 if(!record?.id)return null
 try{return await photoStore(record.id)}catch{return null}
}
function photoImage(parent,item){
 const image=el(parent,'img')
 image.alt=item.source+' · 照片 '+(item.index+1)
 image.draggable=false
 function missing(){
  image.remove()
  el(parent,'span','rb-missing','照片暂时无法读取')
 }
 image.onerror=missing
 photoUrl(item.photo).then(url=>{if(url)image.src=url;else missing()})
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

function artFor(entry,item){
 if(item.source.startsWith('来信 · '))return letterArt(item.source.startsWith('来信 · 朵央'))
 if(item.source==='不用请假的日出')return '<svg viewBox="0 0 160 110" aria-hidden="true"><rect width="160" height="110" rx="6" fill="#ffdfba"/><circle cx="113" cy="36" r="22" fill="#ff9465"/><path d="M0 74L36 27L64 52L87 17L160 82V110H0" fill="#7089a0"/><path d="M18 51L36 27L56 45L41 40L32 47L31 40ZM70 43L87 17L121 48L101 38L90 46L87 29Z" fill="#fff6e9"/><path d="M0 74Q41 61 91 83T160 66V110H0" fill="#548378"/><path d="M70 110Q113 95 90 87Q154 90 105 110" fill="#ffdfa5"/></svg>'
 if(item.source.startsWith('溪边速写'))return fishArt(1)
 return sticker(item.c??entry.c,item.i)
}
function postcard(parent,c){
 const figure=el(parent,'figure','rb-photo rb-main rb-art')
 const frame=el(figure,'span','rb-frame')
 const image=el(frame,'img')
 image.src=artOf(c);image.alt=regions[c].name+' · 章节插画';image.draggable=false
 el(figure,'span','rb-caption','沿途风景　/　'+regions[c].town)
}
function pieceStyle(node,p){
 Object.assign(node.style,{left:p.x*100+'%',top:p.y*100+'%',width:p.w*100+'%',height:p.h*100+'%',
  transform:'translate(-50%,-50%) rotate('+p.angle+'deg)'})
}
function unboundText(e){
 return e.log.length?e.log.slice(-3).map(l=>l.text).join('。'):'出发了。窗外的风景一点点展开，空白的纸页也有了第一站的名字。'
}
function renderLeaves(sheets,e,layout,draft,active,tools){
 const {c,run,summary,km,items}=e,region=regions[c]
 sheets.replaceChildren()
 const left=el(sheets,'section','rb-leaf rb-left')
 const right=el(sheets,'section','rb-leaf rb-right')
 const kicker=el(left,'div','rb-kicker')
 el(kicker,'span','','第 '+numerals[c]+' 章')
 el(kicker,'span','','VOL. '+pad(run))
 el(left,'h2','rb-heading',region.name)
 const boards=[left,right].map((leaf,side)=>{
  const area=el(leaf,'div','rb-board')
  area.dataset.side=side
  area.setAttribute('aria-label',(side?'右':'左')+'页拼贴区')
  return area
 })
 const pieces=draft||restorePieces(e,layout)
 for(const [side,board] of boards.entries()){
  if(pieces.some(p=>p.side===side))continue
  if(draft){
   el(board,'div','rb-target',side?'＋　右页':'＋　左页')
  }else if(!side)postcard(board,c)
  else{
   motif(board,c)
   const label=el(board,'div','rb-dateline')
   el(label,'i','','旅 途 拾 记')
   el(label,'span','',region.town+'　/　'+pad(c+1))
   stamp(board,c)
  }
 }
 for(const p of layoutPieces(e,pieces)){
  const item=items.get(p.id)
  const title=item.photo?'照片 '+pad(item.index+1)+' · '+item.source:item.name
  const node=button(boards[p.side],'rb-piece'+(item.photo?' rb-print':''),'',()=>tools.pick(p.id))
  node.setAttribute('aria-label',title)
  node.title=title
  node.dataset.piece=p.id
  if(draft)node.setAttribute('aria-pressed',String(active===p.id))
  if(item.photo)photoImage(node,item)
  else{
   el(node,'i','rb-cutout').innerHTML=artFor(e,item)
   el(node,'span','rb-label',item.name)
  }
  tools.fit(node,p)
  if(draft)tools.drag(node,p.id,true)
 }
 const route=el(left,'div','rb-route')
 el(route,'strong','',region.town)
 el(route,'span','',c*800+' — '+(c*800+km)+' km')
 if(e.stars)el(route,'i','rb-stars','★'.repeat(e.stars))
 const caption=layout?.pieces.length?layout:summary
 const pending=layout&&writing.has(layout)
 const area=el(right,'div','rb-writing')
 el(area,'h2','rb-heading',draft?'给文字留一点空白':caption?.title||region.title)
 const fallback=unboundText(e)
 el(area,'p','rb-body',draft?'从素材栏点选，或直接拖到纸上。保存后，配文会写在这里。':caption?.body||fallback)
 const bottom=el(right,'div','rb-bottom')
 const status=pending?'AI 正在配文…':layout?.pieces.length?(layout.generated?'AI 配文':'本地配文'):summary?'章末手记':'沿途记事'
 el(bottom,'span','',draft?'仅调整纸面，不影响原收藏':status)
 if(!draft)el(bottom,'span','',e.shots.length+' 张照片　·　'+e.found.length+' 件风物')
 el(sheets,'div','rb-spine')
 return [left,right]
}

function cabinet(parent,sound,tools){
 const shelf=el(parent,'aside','rb-cabinet')
 shelf.setAttribute('aria-label','收集图鉴')
 const heading=el(shelf,'div','rb-cab-title')
 const title=el(heading,'b')
 const place=el(heading,'span')
 const rail=el(shelf,'nav','rb-cab-nav')
 const content=el(shelf,'section','rb-cab-body')
 const actions=el(shelf,'div','rb-download')
 let tab=0,entry,editing,placed,playTimer
 function play(){
  const enabled=sound?.(entry.c)
  let status=content.querySelector('.rb-tape-status')
  if(!status)status=el(content,'div','rb-tape-status')
  status.setAttribute('aria-live','polite')
  status.textContent=enabled?'正在回听 · '+regions[entry.c].items[3]:'声音已关闭，请先回车开启声音。'
  clearTimeout(playTimer)
  if(enabled)playTimer=setTimeout(()=>status.remove(),4300)
 }
 function detail(id){
  const item=entry.items.get(id)
  content.replaceChildren()
  const back=button(content,'rb-back','‹ 返回素材栏',()=>draw())
  el(content,'h3','',item.name)
  if(item.kind==='手作')el(content,'article','rb-craft').innerHTML=artFor(entry,item)
  else inscription(content,entry.c,item.i)
  el(content,'p','rb-cab-note',item.source)
  if(item.kind==='录音')button(content,'rb-play','▷ 回听采音',play)
  content.scrollTop=0;back.focus({preventScroll:true})
 }
 function enable(card,id){
  const used=placed.has(id)
  if(used)card.classList.add('rb-used')
  card.onclick=()=>editing?tools.pick(id):detail(id)
  if(editing&&!used)tools.drag(card,id,false)
 }
 function draw(keep=false){
  const top=keep?content.scrollTop:0
  content.replaceChildren()
  const {c,found,items,shots,crafts}=entry
  for(const [i,b] of [...rail.children].entries())b.setAttribute('aria-pressed',String(tab===i))
  title.textContent=editing?'拼贴素材':'收集图鉴'
  place.textContent=regions[c].town+' · '+found.length+'/6'
  const empty=text=>{
   el(content,'div','rb-unknown','?')
   el(content,'p','rb-cab-note',text)
  }
  if(tab===0){
   const rack=el(content,'div','rb-rack')
   regions[c].items.forEach((_,i)=>{
    const id='item:'+i
    const card=fieldCard(rack,c,i,items.has(id))
    if(items.has(id))enable(card,id)
   })
  }else if(tab===1){
   if(!crafts.length)empty('在镇上留下的手作会收在这里。')
   for(const note of crafts){
    const item=items.get('craft:'+note)
    const panel=el(content,editing?'button':'article','rb-craft')
    panel.innerHTML=note.startsWith('溪边速写')?[0,1,2].map(fishArt).join(''):artFor(entry,item)
    el(panel,'p','',note)
    if(editing)enable(panel,item.id)
   }
  }else if(tab===2){
   if(!shots.length)empty('按 P，留下一张沿途的风景。')
   const gallery=el(content,'div','rb-snapshots')
   for(const item of items.values())if(item.photo){
    const used=placed.has(item.id),number=pad(item.index+1)
    const card=button(gallery,'rb-photo','',()=>editing?tools.pick(item.id):tools.preview(item.index))
    card.setAttribute('aria-label',(used?'已贴 · ':editing?'贴上':'查看')+'照片 '+number)
    if(used)el(card,'span','rb-listed','✓ 已贴 · '+number)
    else{
     photoImage(el(card,'span','rb-frame'),item)
     el(card,'span','rb-caption',number+'　'+item.source)
     if(editing)tools.drag(card,item.id,false)
    }
   }
  }else if(tab===3){
   const item=items.get('item:3')
   if(!item)empty('旅途中录下的声音会收在这里。')
   else{
    if(editing){
     const card=fieldCard(content,c,3,true)
     enable(card,item.id)
    }else{
     el(content,'h3','',item.name)
     inscription(content,c,3)
    }
    button(content,'rb-play','▷ 回听采音',play)
   }
  }else{
   if(entry.letter){
    el(content,'h3','','致雨夜里的我')
    el(content,'p','rb-cab-note',entry.letter)
   }
   if(!entry.log.length&&!entry.letter)empty('旅途中的片刻会自动记在这里。')
   for(const l of entry.log){
    const row=el(content,'div','rb-event')
    el(row,'span',l.kind==='相遇'?'rb-person':'',l.kind)
    el(row,'p','',l.text)
   }
  }
  content.scrollTop=top
 }
 ;['风物图鉴','手作纪念','风景相册','声音磁带'].forEach((label,i)=>button(rail,'',label,()=>{tab=i;draw()}))
 return {detail,show(e,draft,pieces){
  const keep=e===entry&&editing===!!draft
  entry=e;editing=!!draft;placed=new Set(pieces.map(p=>p.id))
  actions.replaceChildren()
  if(editing){
   if(tab===4)tab=0
   const label=draft.length?'保存并生成配文':tools.saved()?'保存空白排版':'请先选择素材'
   button(actions,'rb-generate',label,tools.commit).disabled=!draft.length&&!tools.saved()
  }else{
   button(actions,'','沿途记录',()=>{tab=4;draw()})
   button(actions,'','横版 PNG',()=>tools.download(false))
   button(actions,'','竖版 PNG',()=>tools.download(true))
  }
  draw(keep)
 }}
}

function readBook(d,menu,chapter,start,sound,save){
 menu('','',[],dialog=>{
  dialog.replaceChildren()
  const root=el(dialog,'section','rb-reader')
  root.setAttribute('aria-label','旅行手账')
  root.tabIndex=-1;root.autofocus=true
  const base=runOf(d)
  const runs=[...new Set([base,...d.pages.map(runOf),...d.photos.map(runOf),...Object.keys(d.volumes||{}).map(Number)])].sort((a,b)=>a-b)
  let spreads=[],index=0,viewer=null,draft=null,active=null
  const header=el(root,'div','rb-head')
  const heading=el(header,'div','rb-title')
  const chapters=el(header,'nav','rb-tabs')
  const layout=el(root,'div','rb-layout')
  const cover=el(layout,'div','rb-cover')
  const sheets=el(cover,'div','rb-pages')
  const footer=el(root,'nav','rb-controls')
  const events=new AbortController(),options={signal:events.signal}
  const current=()=>spreads[index]
  const saved=()=>d.scrapbook?.[sheetKey(current())]
  const positions=new WeakMap()
  const observer=new ResizeObserver(entries=>{
   for(const {target,contentRect:{width,height}} of entries){
    if(!width||!height)continue
    for(const node of target.querySelectorAll('.rb-piece'))pieceStyle(node,fitPiece(positions.get(node),width/height))
   }
  })
  function fit(node,p){
   positions.set(node,p)
   const board=node.parentNode
   observer.observe(board)
   pieceStyle(node,board.clientHeight?fitPiece(p,board.clientWidth/board.clientHeight):p)
  }
  const tools={pick,drag,preview,commit,saved,fit,download:tall=>exportPage(current(),saved(),tall)}
  const panel=cabinet(layout,sound,tools)
  function setRun(run,c){
   spreads=volume(d,run)
   index=Math.max(0,spreads.findIndex(e=>e.c===c))
   chapters.replaceChildren()
   if(runs.length>1){
    const select=el(chapters,'select','rb-volumes')
    select.setAttribute('aria-label','选择旅程')
    for(const r of runs)el(select,'option','','第 '+r+' 册').value=r
    select.value=String(run)
    select.onchange=()=>setRun(Number(select.value),0)
   }
   spreads.forEach((entry,i)=>{
    const tab=button(chapters,'rb-tab',regions[entry.c].town,()=>jump(i))
    tab.dataset.chapter=entry.c
    tab.style.setProperty('--rb-tint',tone[entry.c])
   })
   render()
  }
  function preview(i){
   if(viewer||draft)return
   viewer=lightbox(root,current(),i,()=>{viewer=null;layout.inert=header.inert=footer.inert=false})
   layout.inert=header.inert=footer.inert=true
  }
  function edit(){
   draft=restorePieces(current(),saved());active=null
   render()
  }
  function cancel(){
   draft=active=null;render()
  }
  function requestCaption(page,source){
   const key=sheetKey(current())
   compose(d,key,page,source,save)
  }
  function commit(){
   const e=current(),key=sheetKey(e)
   const old=saved()
   d.scrapbook??={}
   if(draft.length){
    const source=captionSource(e,draft)
    const same=old&&old.pieces.length===draft.length&&old.pieces.every(p=>draft.some(q=>q.id===p.id))
    if(same){
     old.pieces=draft
    }else{
     const page=d.scrapbook[key]={pieces:draft,...localCaption(e,source)}
     requestCaption(page,source)
    }
   }else delete d.scrapbook[key]
   save();cancel()
  }
  function pick(id){
   const e=current(),item=e.items.get(id)
   if(!draft){
    if(item.photo)return preview(item.index)
    return panel.detail(id)
   }
   if(!draft.some(p=>p.id===id)){
    const preferred=item.photo?0:1
    const side=[preferred,1-preferred].find(v=>canPlace(e,draft,id,v))
    if(side==null)return warn('两页已经贴满，可以先撤下一件。')
    draft.push({id,side,size:1,angle:draft.length%2?4:-4})
   }
   active=id;render()
  }
  function remove(id){
   draft=draft.filter(p=>p.id!==id)
   active=null;render()
  }
  function warn(text){
   const status=footer.querySelector('.rb-status')
   if(status)status.textContent=text
  }
  function drag(node,id,existing){
   node.classList.add('rb-draggable')
   node.onpointerdown=down=>{
    if(!draft||!down.isPrimary||down.button!==0)return
    const start=node.getBoundingClientRect()
    const dx=existing?down.clientX-start.left-start.width/2:0
    const dy=existing?down.clientY-start.top-start.height/2:0
    let ghost
    node.setPointerCapture(down.pointerId)
    node.onpointermove=ev=>{
     if(!ghost){
      if(Math.hypot(ev.clientX-down.clientX,ev.clientY-down.clientY)<6)return
      ghost=node.cloneNode(true);ghost.classList.add('rb-ghost')
      ghost.style.width=start.width+'px';ghost.style.height=start.height+'px'
      root.append(ghost);node.classList.add('rb-moving')
     }
     ghost.style.left=ev.clientX-dx+'px';ghost.style.top=ev.clientY-dy+'px'
    }
    function finish(ev){
     node.onpointermove=node.onpointerup=node.onpointercancel=node.onlostpointercapture=null
     if(!ghost)return
     node.classList.remove('rb-moving')
     ghost.remove()
     // A synthetic click after a drop must not paste the same record again.
     node.addEventListener('click',stop,{capture:true,once:true})
     function stop(e){e.stopImmediatePropagation()}
     setTimeout(()=>node.removeEventListener('click',stop,true),50)
     if(ev.type!=='pointerup'||!draft)return
     const target=document.elementFromPoint(ev.clientX,ev.clientY)
     if(existing&&target?.closest('.rb-cabinet'))return remove(id)
     const board=target?.closest('.rb-leaf')?.querySelector('.rb-board')
     if(!board)return
     const side=Number(board.dataset.side)
     if(!canPlace(current(),draft,id,side))return warn('这一页已满，试试另一页。')
     const rect=board.getBoundingClientRect()
     const p=draft.find(p=>p.id===id)||{id,angle:-4,size:1}
     p.side=side
     p.x=clamp((ev.clientX-dx-rect.left)/rect.width,0,1)
     p.y=clamp((ev.clientY-dy-rect.top)/rect.height,0,1)
     if(!existing)draft.push(p)
     active=id;render()
    }
    node.onpointerup=node.onpointercancel=node.onlostpointercapture=finish
   }
  }
  function controls(){
   footer.replaceChildren()
   if(!draft){
    const prev=button(footer,'rb-turn','‹ 上一章',()=>jump(index-1))
    prev.disabled=index===0
    el(footer,'span','rb-page-no',pad(index+1)+' / '+pad(spreads.length))
    const next=button(footer,'rb-turn','下一章 ›',()=>jump(index+1))
    next.disabled=index===spreads.length-1
    const page=saved()
    if(page&&!writing.has(page)&&enabled){
     button(footer,'rb-turn',page.generated?'重新配文':'重试 AI 配文',()=>{
      requestCaption(page,captionSource(current(),restorePieces(current(),page)));render()
     })
    }
    button(footer,'rb-turn rb-edit','拼贴手账',edit)
    return
   }
   const item=draft.find(p=>p.id===active)
   const status=el(footer,'span','rb-status',item?current().items.get(item.id).name:'点选或拖入素材')
   status.setAttribute('role','status')
   function change(label,fn,disabled=false){
    const btn=button(footer,'rb-turn',label,()=>{fn();render()})
    btn.disabled=!item||disabled
   }
   change('转左',()=>item.angle=Math.max(-25,item.angle-5),item?.angle===-25)
   change('转右',()=>item.angle=Math.min(25,item.angle+5),item?.angle===25)
   change(['小号','中号','大号'][item?.size??1],()=>item.size=(item.size+1)%3)
   change('换页',()=>{item.side=1-item.side;delete item.x;delete item.y},item&&!canPlace(current(),draft,item.id,1-item.side))
   change('置顶',()=>{item.layer=Math.max(...draft.map(p=>p.layer||0))+1})
   button(footer,'rb-turn','撤下',()=>remove(active)).disabled=!item
   button(footer,'rb-turn rb-clear','清空重摆',()=>{draft=[];active=null;render()}).disabled=!draft.length
   button(footer,'rb-turn','取消',cancel)
  }
  function render(direction=0){
   const e=current()
   if(!e)return
   root.classList.toggle('rb-editing',!!draft)
   root.style.setProperty('--rb-ink',tone[e.c])
   heading.textContent=draft?'拼贴手账':'旅行手账'
   chapters.inert=!!draft
   for(const tab of chapters.querySelectorAll('.rb-tab')){
    const on=Number(tab.dataset.chapter)===e.c
    tab.setAttribute('aria-current',on?'page':'false')
    if(on)tab.scrollIntoView({block:'nearest',inline:'nearest'})
   }
   observer.disconnect()
   const leaves=renderLeaves(sheets,e,saved(),draft,active,tools)
   panel.show(e,draft,draft||restorePieces(e,saved()))
   controls()
   if(direction){
    layout.scrollTop=0
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
     leaves[direction>0?0:1].animate([
      {transform:'perspective(1450px) rotateY('+(direction>0?68:-68)+'deg)',opacity:.34},
      {transform:'perspective(1450px) rotateY(0deg)',opacity:1}
     ],{duration:290,easing:'ease-out'})
    }
   }
  }
  function jump(to){
   if(draft||!spreads[to]||index===to)return
   const direction=Math.sign(to-index)
   index=to;render(direction)
  }
  function step(delta){
   if(viewer)viewer.move(delta)
   else jump(index+delta)
  }
  dialog.addEventListener('keydown',e=>{
   if(!root.isConnected||e.target.tagName==='SELECT')return
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault();e.stopPropagation();step(e.key==='ArrowRight'?1:-1)
   }else if(e.key==='Escape'&&(viewer||draft)){
    e.preventDefault();e.stopPropagation()
    if(viewer)viewer.done()
    else cancel()
   }
  },options)
  let touch
  root.addEventListener('touchstart',e=>{touch=!draft&&e.touches.length===1?e.touches[0]:null},{passive:true})
  root.addEventListener('touchend',e=>{
   if(!touch||!e.changedTouches.length)return
   const dest=e.changedTouches[0],dx=dest.clientX-touch.clientX,dy=dest.clientY-touch.clientY
   if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.6)step(dx>0?-1:1)
   touch=null
  },{passive:true})
  document.addEventListener('page-ready',ev=>{
   if(!draft&&root.isConnected&&dialog.open&&saved()===ev.detail)render()
  },options)
  dialog.addEventListener('close',()=>{
   if(!dialog.open||!root.isConnected){observer.disconnect();events.abort()}
  },options)
  setRun(start?runOf(start):base,chapter)
 })
}

export function album(d,menu,chapter=chapterOf(d),sound,save){
 readBook(d,menu,Number(chapter),null,sound,save)
}
export function journal(d,n,menu,sound,save){
 const page=d.pages?.[n]
 readBook(d,menu,chapterOf(page||d),page,sound,save)
}
async function raster(url){
 if(!url)return null
 const img=new Image()
 img.src=url
 try{await img.decode();return img}catch{return null}
}


function printPicture(g,img,x,y,w,h,tilt,photo){
 if(!img)return
 g.save();g.translate(x,y);g.rotate(tilt* Math.PI/180)
 if(photo){
  g.shadowColor='#43280842';g.shadowBlur=16;g.shadowOffsetY=9
  g.fillStyle='#fffefa';g.fillRect(-w/2,-h/2,w,h);g.shadowColor='transparent'
  const pw=w*.945,ph=h*.86,ratio=Math.max(pw/img.width,ph/img.height)
  const sw=pw/ratio,sh=ph/ratio
  g.drawImage(img,(img.width-sw)/2,(img.height-sh)/2,sw,sh,-pw/2,-h*.455,pw,ph)
  g.fillStyle='#d7ab619e';g.fillRect(-w*.14,-h*.54,w*.28,h*.105)
 }else{
  const size=Math.min(w,h)
  g.drawImage(img,-size/2,-size/2,size,size)
 }
 g.restore()
}
async function exportPage(e,layout,tall){
 const {c,km,summary}=e,region=regions[c]
 const pieces=layoutPieces(e,restorePieces(e,layout))
 const caption=pieces.length?layout:summary
 const canvas=document.createElement('canvas')
 const w=canvas.width=tall?1080:1600,h=canvas.height=tall?1920:1000
 const g=canvas.getContext('2d')
 const paper=g.createLinearGradient(0,0,w,0)
 for(const [t,col] of [[0,'#f5e4c6'],[.46,'#fff6e2'],[.499,'#e7d3b3'],[.505,'#f8eacf'],[1,'#fff6e4']])paper.addColorStop(t,col)
 g.fillStyle=tall?'#fff4df':paper;g.fillRect(0,0,w,h)
 g.fillStyle='#8a562209'
 for(let i=0;i<75000;i++)g.fillRect((i*347.32)%w,(i*i*.057)%h,2,2)
 g.fillStyle=tone[c];g.font='bold 38px '+letter
 g.fillText('第'+numerals[c]+'章　·　'+region.name,75,104)
 const x=tall?82:869,y=tall?1332:495,wide=tall?914:656
 const boards=[[74,144,wide,tall?625:675],[x,tall?888:53,wide,tall?265:256]]
 if(!pieces.some(p=>p.side===0))printPicture(g,await raster(artOf(c)),74+wide/2,tall?456:472,wide*.92,535,-2,true)
 const svg=code=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(code)
 if(!pieces.some(p=>p.side===1)){
  const sprig=await raster(svg(drawing(c)))
  if(sprig)g.drawImage(sprig,x+wide*.15,y-423,288,205)
 }
 for(const piece of pieces){
  const [l,t,bw,bh]=boards[piece.side]
  const p=fitPiece(piece,bw/bh)
  const item=e.items.get(p.id)
  const url=item.photo?await photoUrl(item.photo):svg(artFor(e,item).replace(/<svg[^>]*viewBox="([^"]+)"[^>]*>/,'<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="$1">'))
  const cx=l+bw*p.x,cy=t+bh*p.y
  printPicture(g,await raster(url),cx,cy,p.w*bw,p.h*bh,p.angle,!!item.photo)
 }
 g.fillStyle=tone[c];g.font='bold 50px '+letter
 const title=caption?.title||region.title
 g.fillText(title,x,y-86,wide)
 const text=Array.from(caption?.body||unboundText(e)),count=tall?23:18,lines=[]
 for(let i=0;i<text.length;){
  let end=i+count
  while(end<text.length&&'，。！、？）”》：；'.includes(text[end]))end++
  lines.push(text.slice(i,end).join(''))
  i=end
 }
 const spacing=Math.min(tall?74:61,(h-y-95)/Math.max(1,lines.length))
 g.font=Math.min(tall?39:34,Math.floor(spacing*.7))+'px '+letter
 lines.forEach((piece,i)=>{
  const line=y+i*spacing
  g.fillStyle='#bc9c7155';g.fillRect(x,line+16,wide,1)
  g.fillStyle='#514534';g.fillText(piece,x,line,wide)
 })
 g.fillStyle=tone[c];g.font='italic 30px '+letter
 g.fillText('慢旅房车　/　'+region.town+'　·　'+km+' km',76,tall?845:923)
 g.save();g.translate(tall?908:655,tall?811:886);g.rotate(-.18);g.strokeStyle='#b25d46';g.lineWidth=4
 for(const r of [69,62]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke()}
 g.textAlign='center';g.font='bold 23px '+letter;g.fillStyle='#af5341'
 g.fillText(region.town,0,-9);g.fillText('VOL. '+pad(e.run),0,24);g.restore()
 const link=document.createElement('a')
 link.download=title+'.png';link.href=canvas.toDataURL('image/png');link.click()
}
