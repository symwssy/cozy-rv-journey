import {MathUtils} from 'three'
import {book,drinkCount,drinkNames,hot,salePrice} from './recipes.js'
import {stand,counterTop,visitor,moveVisitor,handOver,slotZ,release} from './stallDisplay.js'
import {ledger,capacity,ticket,quote,sell,dialogue} from './stallLedger.js'
import './stall.css'

function add(parent,tag,css,text=''){
 const el=document.createElement(tag)
 el.className=css
 el.textContent=text
 parent.append(el)
 return el
}

function glass(node,name){
 const icon=add(node,'i','stall-glass'+(hot(name)?'':' cold'))
 icon.style.setProperty('--drink',book[name].tone)
 icon.style.setProperty('--stripe',book[name].accent)
 icon.setAttribute('aria-hidden','true')
}

const payout=bill=>bill.grade+' 级 +'+bill.total+' 旅币'
const breakdown=bill=>'售价 '+bill.price+' + 小费 '+bill.tip

function receipt(node,bill){
 const row=add(node,'div','stall-receipt')
 add(row,'strong','',payout(bill))
 add(row,'span','',breakdown(bill))
 if(bill.gift)add(row,'span','stall-present',bill.gift+' × '+bill.quantity)
 if(bill.reason&&bill.grade!=='S')add(node,'div','stall-advice','下次试试　'+bill.reason)
}

// Drag the cup from the insulated box onto the coaster, or just press the
// button. A drag which misses the coaster must leave stock untouched.
function handoff(button,coaster,submit){
 let drag=null,suppress=false
 const clear=()=>{
  drag=null
  button.classList.remove('lifted')
  button.style.removeProperty('transform')
  coaster.classList.remove('over')
 }
 button.onpointerdown=e=>{
  if(e.button!==0||drag)return
  suppress=false
  button.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,id:e.pointerId}
 }
 button.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const x=e.clientX-drag.x,y=e.clientY-drag.y
  if(Math.hypot(x,y)<7&&!suppress)return
  suppress=true
  button.classList.add('lifted')
  button.style.transform='translate('+x+'px,'+y+'px)'
  const box=coaster.getBoundingClientRect()
  coaster.classList.toggle('over',e.clientX>=box.left&&e.clientX<=box.right&&e.clientY>=box.top&&e.clientY<=box.bottom)
 }
 button.onpointercancel=clear
 button.onlostpointercapture=clear
 button.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const hit=coaster.classList.contains('over')
  clear()
  if(hit)submit()
 }
 button.onclick=e=>{if(!suppress||e.detail===0)submit()}
}

function drinksToServe(node,d,person,onServe){
 const preferred=person.preference
 const list=drinkNames.filter(n=>drinkCount(d,n)>0)
 if(!list.length){
  add(node,'p','stall-lesson',person.first?'点「去做饮品」选经典手冲。磨好豆，接水加热，慢慢绕圈冲泡。装杯后点「返回摊位」。':'保温箱空着。做好饮品后，点「返回摊位」就能递杯。')
  return
 }
 const tray=add(node,'div','stall-tray','拖到这里递给'+person.name+'，也可直接点杯子')
 const row=add(node,'div','stall-orders')
 const rank=n=>n===preferred?0:1
 for(const name of list.sort((a,b)=>rank(a)-rank(b))){
  const btn=add(row,'button','')
  btn.type='button'
  btn.dataset.drink=String(drinkNames.indexOf(name))
  const bill=quote(d,person,name)
  if(bill?.match)btn.classList.add('stall-favourite')
  glass(btn,name)
  const copy=add(btn,'div','')
  add(copy,'strong','',book[name].title+' × '+drinkCount(d,name))
  if(!bill){
   add(copy,'span','','旅人想暖暖手')
   btn.disabled=true
   continue
  }
  const note=person.mirror?'暖手':bill.match?'合心意':name===preferred?'口味不同':'换一杯'
  const summary=add(copy,'span','',note+'　')
  add(summary,'b','',payout(bill)).style.display='inline-block'
  summary.append(document.createElement('br'),breakdown(bill))
  handoff(btn,tray,()=>{
   if(btn.disabled||!node.isConnected)return
   btn.disabled=true
   node.closest('dialog').close()
   onServe(name)
  })
 }
}

export function stall({rv,refs,menu,toast,audio,save,event,data:d,state,posture,brew}){
 const notes=add(document.body,'div','stall-tickets')
 notes.setAttribute('aria-label','窗台点单')
 notes.hidden=true
 refs.stallOpen=false
 const actors=new Map()
 let shop,openedFor,previous,resetDesk,selected,level,fold=0,takings=0
 let queue=[]
 const active=()=>refs.stallOpen
 const onSite=()=>d.station>0&&!state.isDriving&&state.scene==='rv'
 const valid=()=>active()&&onSite()&&openedFor===d.chapter
 const ready=person=>valid()&&queue.includes(person)&&person.phase==='ready'
 const waiting=()=>queue.find(p=>p.phase==='ready')
 const dialog=()=>document.getElementById('trail')

 function windows(open,closed){
  state.windowOpen=open
  state.curtainsClosed=closed
  audio.setWindowOpen?.(open)
  const toggle=document.getElementById('btn-window-open')
  if(toggle){
   toggle.classList.toggle('active',open)
   toggle.textContent=open?'🌬️ 已开窗':'💨 开窗透气'
  }
  document.getElementById('btn-curtain')?.classList.toggle('active',closed)
 }
 function close(gradual=false){
  if(!active())return
  refs.stallOpen=false
  delete refs.stallOrder
  notes.hidden=true
  notes.replaceChildren()
  for(const person of queue)release(person)
  queue=[]
  selected=null
  shop.service.select(null)
  resetDesk?.()
  resetDesk=null
  if(!gradual){shop.root.removeFromParent();fold=0}
  windows(previous.window,state.camMode==='sleep'||previous.curtains)
  save()
 }
 function endDay(){
  if(!active())return
  const served=ledger(d).orders-previous.orders
  close(true)
  audio.playSfx('clack')
  toast(served?'收摊了。这次在窗边递出 '+served+' 杯，收到 '+takings+' 旅币。':'摊子收好了，歇一会儿吧。')
 }
 function arrive(slot,invite=true){
  const person=ticket(d,queue.map(o=>o.role),invite)
  const {key}=person
  if(!actors.has(key))actors.set(key,visitor(person))
  const model=actors.get(key)
  const z=slotZ(slot,capacityAtOpen)
  Object.assign(person,{model,slot,z,phase:'coming',elapsed:queue[slot]?0:-slot*.37})
  queue[slot]=person
  shop.root.add(model.root)
  model.root.userData.action='stall'+slot
  moveVisitor(person,0,0,level)
 }
 function tickets(){
  notes.replaceChildren()
  for(const person of queue){
   const b=add(notes,'button','stall-ticket')
   b.dataset.slot=person.slot
   b.disabled=person.phase==='leaving'||selected?.phase==='handing'
   b.setAttribute('aria-pressed',String(person===selected))
   const current=person.drink||person.preference
   glass(b,current)
   const copy=add(b,'div','')
   const caption={coming:'走来',ready:person.mirror?'想喝热的':'等候',served:'+'+person.bill?.total+' 旅币',handing:'递杯中',leaving:'离开'}[person.phase]
   add(copy,'span','',person.name+' · '+caption)
   add(copy,'strong','',book[current].title)
   if(person.mods.length)add(copy,'em','',person.mods.join(' · '))
   else if(person.first&&!person.drink)add(copy,'em','','点击便签，招呼第一位客人')
   b.onclick=()=>open(person.slot)
  }
 }
 function focus(person){
  selected=person
  delete refs.stallOrder
  if(ready(person)){
   const {name,preference,mods}=person
   refs.stallOrder={name,preference,mods,open(){
    if(selected===person&&ready(person))orders(person)
   }}
  }
  if(person)shop.service.root.position.z=person.z
  tickets()
 }
 function next(person,focusNext=true){
  if(!valid()||!queue.includes(person)||!['ready','served'].includes(person.phase))return
  if(!person.drink&&!person.mirror){
   const b=ledger(d)
   b.nextByTown[d.chapter]=(b.nextByTown[d.chapter]||0)+1
  }
  person.phase='leaving';person.elapsed=0
  shop.service.select(null)
  if(focusNext)focus(waiting()||person)
  save()
 }
 function serve(person,name){
  if(!ready(person)||selected!==person)return
  const note=sell(d,person,name)
  if(!note){toast('这杯暂时不能递出。再看看保温箱吧。');return}
  // A star reward can land during the same sale. Count only the actual bill.
  takings+=person.bill.total
  // Save the entire exchange before animation. Closing, travelling or
  // refreshing mid-sip never pays a receipt twice or returns the cup.
  person.phase='handing';person.elapsed=0
  shop.service.select(name)
  focus(person)
  audio.playSfx('clack')
  event(note)
  if(person.beat)event(person.mirror?'给刚辞职的旅人讲了雪山、麦浪和海风':'递杯时洒了两滴，'+person.name+'把纸巾推到我手边')
  save()
 }
 function orders(person){
  if(!valid()||selected!==person)return
  const served=person.phase==='served'
  const choices=[]
  const pref=person.preference
  const title=person.beat||(served?person.name+'接过了杯子':person.name+'来到窗边')
  const body=dialogue(person,level)
  if(!served)choices.push(['去做饮品',()=>{if(ready(person))brew()}])
  choices.push([served?'招呼下一位':'请下一位来',()=>next(person)],['收摊',endDay])
  menu(title,body,choices,node=>{
   const card=add(node,'section','stall-card')
   if(served)return receipt(card,person.bill)
   const order=add(card,'div','stall-request')
   glass(order,pref)
   add(order,'strong','',book[pref].title)
   for(const mod of person.mods)add(order,'em','',mod)
   const prices=['A','S'].map(grade=>grade+' 级 '+salePrice(d,pref,grade)+' 旅币')
   const price=add(order,'span','','参考售价　'+prices.join(' · '))
   price.style.display='block' // Keep the order quote visible below 480 px.
   drinksToServe(card,d,person,name=>serve(person,name))
  })
 }
 function details(person){
  if(selected?.phase==='handing')person=selected
  if(person!==selected&&selected?.phase==='served')next(selected,false)
  focus(person)
  if(ready(person)||person.phase==='served')return orders(person)
  const action=person.phase==='coming'?person.name+'正朝窗口走来。':person.phase==='handing'?'正在递出'+person.drink+'。':'客人挥了挥手，慢慢走远了。'
  menu('窗边饮品摊',action,[['继续营业',()=>{}],['收摊',endDay]],node=>add(node,'div','stall-pending'))
 }
 let capacityAtOpen=1
 function open(slot){
  if(!onSite()){
   close()
   toast('在驿站停稳后，就能从房车的窗边开摊。')
   return
  }
  if(active())return details(queue[slot]||selected||waiting()||queue[0])
  if(!shop)shop=stand(rv)
  else rv.add(shop.root)
  refs.stallOpen=true
  openedFor=d.chapter
  previous={window:state.windowOpen,curtains:state.curtainsClosed,orders:ledger(d).orders}
  takings=0
  windows(true,false)
  refs.setCurtain?.(1)
  posture('sit',true)
  level=d.upgrades?.bar||1
  capacityAtOpen=capacity(d)
  shop.setup(level,capacityAtOpen)
  shop.fold(fold,0)
  for(let slot=0;slot<capacityAtOpen;slot++)arrive(slot)
  notes.hidden=false
  focus(queue[0])
  audio.playSfx('clack')
  toast(d.sales?'吧台支好了。点窗前的客人或上方的便签接单。':'推开窗，挂好木牌。等客人走近，点便签接第一单。')
 }
 function update(dt,t){
  if(!active()){
   if(fold>0){
    fold=Math.max(0,fold-dt*2)
    shop.fold(fold,t)
    if(!fold)shop.root.removeFromParent()
   }
   return
  }
  if(!valid()||state.camMode==='sleep'||state.curtainsClosed||!state.windowOpen){close();return}
  fold=Math.min(1,fold+dt*1.34)
  shop.fold(fold,t)
  if(!resetDesk&&fold>.85)resetDesk=counterTop(rv)
  if(refs.sash)refs.sash.rotation.z=MathUtils.damp(refs.sash.rotation.z,1.47,6,dt)
  for(const person of queue){
   person.elapsed+=dt
   const done=moveVisitor(person,dt,t,level)
   if(!done)continue
   if(person.phase==='leaving'){
    arrive(person.slot,!person.mirror)
    if(selected===person)focus(waiting()||queue[person.slot])
    else tickets()
   }else if(person.phase==='coming'){
    person.phase='ready';person.elapsed=0
    if(selected===person){
     focus(person)
     audio.playSfx('chime')
     if(dialog()?.open&&dialog().querySelector('.stall-pending'))orders(person)
    }else tickets()
   }else if(person.phase==='handing'&&handOver(shop,person)){
    person.phase='served';person.elapsed=0
    tickets()
    audio.playSfx('chime')
    if(!state.zenMode&&(!dialog()?.open||dialog().querySelector('.stall-pending')))orders(person)
   }
  }
 }
 return {open,close,update,interact(id){
  if(!id?.startsWith('stall'))return false
  open(id==='stall'?undefined:Number(id.slice(5)))
  return true
 },get active(){return active()}}
}
