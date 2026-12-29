import {MathUtils,Vector3} from 'three'
import {book,drinkCount,drinkNames,hot,peekDrink,recipeFor,salePrice} from './recipes.js'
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
function button(parent,css,text,action){
 const b=add(parent,'button',css,text)
 b.type='button'
 b.onclick=action
 return b
}
function glass(node,name){
 const icon=add(node,'i','stall-glass'+(hot(name)?'':' cold'))
 icon.style.setProperty('--drink',book[name].tone)
 icon.style.setProperty('--stripe',book[name].accent)
 icon.setAttribute('aria-hidden','true')
}

const payout=bill=>bill.grade+' 级 +'+bill.total+' 旅币'
const breakdown=bill=>'售价 '+bill.price+' + 小费 '+bill.tip

import {late} from './daily.js'
import {fareNote,shortage,currentDrink} from './pasture.js'
function receipt(node,bill){
 const row=add(node,'div','stall-receipt')
 add(row,'strong','',payout(bill))
 add(row,'span','',breakdown(bill))
 if(bill.artTip)add(row,'span','stall-present','含牧场花纹小费 +'+bill.artTip)
 if(bill.gift)add(row,'span','stall-present',bill.gift+' × '+bill.quantity)
 if(bill.reason&&bill.grade!=='S')add(node,'div','stall-advice','下次试试　'+bill.reason)
}

// The renderer fills the viewport. Keep projected positions in CSS pixels so
// touch and mouse share the same target even with a high pixel ratio.
function screenPoint(node,camera,x=0,y=0,z=0){
 const p=node.localToWorld(new Vector3(x,y,z)).project(camera)
 return p.set((p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2,p.z)
}

export function stall({rv,refs,toast,audio,save,event,data:d,state,posture,brew,leaveKitchen}){
 const ui=add(document.body,'section','stall-window')
 const notes=add(ui,'div','stall-tickets')
 const bar=add(ui,'div','stall-bar')
 const hint=add(ui,'div','stall-tray')
 notes.setAttribute('aria-label','窗台点单')
 bar.setAttribute('aria-live','polite')
 ui.hidden=hint.hidden=true
 refs.stallOpen=false
 const actors=new Map()
 let shop,openedFor,previous,resetDesk,selected,level,fold=0,takings=0
 let queue=[],places=0,closing=false,more=false,drag=null
 const active=()=>refs.stallOpen
 const onSite=()=>d.station>0&&!state.isDriving&&state.scene==='rv'
 const valid=()=>active()&&onSite()&&openedFor===d.chapter
 const ready=person=>valid()&&queue.includes(person)&&person.phase==='ready'
 const waiting=()=>queue.find(p=>p.phase==='ready')
 const working=()=>state.camMode==='stallWork'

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
 function remember(){
  if(d.chapter||!active())return
  d.ranch.orders=queue.filter(p=>!p.drink&&p.phase!=='leaving').map(p=>{
   const {key,name,look,line,friend,local,role,ch,mirror,story,last,preference,preferenceTitle,mods,first}=p
   return {key,name,look,line,friend,local,role,ch,mirror,story,last,preference,preferenceTitle,mods,first}
  })
 }
 function close(gradual=false){
  if(!active())return
  cancelDrag()
  if(working())leaveKitchen()
  remember()
  if(!d.chapter&&!late(d)&&!d.brew?.active)d.ranch.orders=[]
  refs.stallOpen=false
  delete refs.stallOrder
  refs.kitchen.preview(null)
  ui.hidden=true
  bar.replaceChildren()
  notes.replaceChildren()
  for(const person of queue)release(person)
  queue=[]
  selected=null
  places=0
  shop.service.select(null)
  resetDesk?.()
  resetDesk=null
  if(!gradual){shop.root.removeFromParent();fold=0}
  windows(previous.window,state.camMode==='sleep'||previous.curtains)
  if(state.camMode==='stallLook'||working())posture('sit',true)
  save()
 }
 function endDay(){
  if(!active()||!closing)return
  const served=ledger(d).orders-previous.orders
  close(true)
  audio.playSfx('clack')
  toast(served?'收摊了。这次在窗边递出 '+served+' 杯，收到 '+takings+' 旅币。':'摊子收好了，歇一会儿吧。')
 }
 function arrive(slot,invite=true,saved){
  const person=saved||ticket(d,queue.map(o=>d.chapter?o.role:o.key),invite)
  const {key}=person
  if(!actors.has(key))actors.set(key,visitor(person))
  const model=actors.get(key)
  const z=slotZ(slot,places)
  Object.assign(person,{model,slot,z,phase:'coming',elapsed:queue[slot]?0:-slot*.37})
  queue[slot]=person
  shop.root.add(model.root)
  model.root.userData.action='stall'+slot
  moveVisitor(person,0,0,level)
 }
 function expand(){
  level=d.upgrades?.bar||1
  places=late(d)?queue.length:capacity(d)
  shop.setup(level,places)
  while(queue.length<places)arrive(queue.length)
  tickets()
 }
 function tickets(){
  notes.replaceChildren()
  for(const person of queue){
   const b=button(notes,'stall-ticket','',()=>open(person.slot))
   b.dataset.slot=person.slot
   b.disabled=person.phase==='leaving'||selected?.phase==='handing'
   b.setAttribute('aria-pressed',String(person===selected))
   const current=person.drink||person.preference
   glass(b,current)
   const copy=add(b,'div','')
   const caption={coming:'走来',ready:person.mirror?'想喝热的':'等候',served:'+'+person.bill?.total+' 旅币',handing:'递杯中',leaving:'离开'}[person.phase]
   const status=add(copy,'span','',person.name)
   add(status,'small','',' · '+caption)
   add(copy,'strong','',person.bill?.title||person.preferenceTitle||book[current].title)
   if(person.mods.length)add(copy,'em','',person.mods.join(' · '))
  }
 }

 // The guest owns the selection, not the DOM. Looking away, hiding the HUD
 // and coming back from a partial brew leave the order intact.
 function focus(person,fresh){
  cancelDrag()
  selected=person
  more=false
  delete refs.stallOrder
  let drink=null
  if(ready(person)){
   const {name,preference,mods}=person
   if(fresh){
    closing=false
    person.fresh=fresh
    person.cup=peekDrink(d,fresh)
   }else if(person.fresh&&peekDrink(d,person.fresh)!==person.cup){
    person.fresh=person.cup=null
   }
   drink=[person.fresh,preference,...drinkNames].find(n=>n&&quote(d,person,n))||null
   refs.stallOrder={name,preference,mods,drink,
    open(){
     if(selected===person&&ready(person))open(person.slot)
    },
    readyDrink(n){
     if(selected===person&&ready(person))focus(person,n)
    }
   }
  }
  refs.kitchen.preview(drink,drink&&peekDrink(d,drink))
  shop.service.root.position.z=person.z
  tickets()
  orders()
 }
 function next(person,focusNext=true){
  if(!valid()||!queue.includes(person)||!['ready','served'].includes(person.phase))return
  if(!person.drink&&!person.mirror){
   const b=ledger(d)
   b.nextByTown[d.chapter]=(b.nextByTown[d.chapter]||0)+1
  }
  if(late(d)){
   release(person)
   queue.splice(person.slot,1);queue.forEach((p,i)=>p.slot=i)
   places=queue.length;remember()
   if(!places)return close(true)
   focus(waiting()||queue[0]);tickets();save();return
  }
  person.phase='leaving';person.elapsed=0
  shop.service.select(null)
  if(focusNext)focus(waiting()||person)
  save()
 }
 function serve(person,name){
  if(!ready(person)||selected!==person||closing||working()||state.zenMode)return
  const note=sell(d,person,name)
  if(!note){focus(person);toast('这杯暂时不能递出。再看看保温箱吧。');return}
  // Save the actual bill before the first frame of the handover. A star
  // reward can land during the same sale and is not part of this shift.
  takings+=person.bill.total
  person.phase='handing';person.elapsed=0
  remember();event(note)
  if(person.beat)event(person.mirror?'给刚辞职的旅人讲了雪山、麦浪和海风':'递杯时洒了两滴，'+person.name+'把纸巾推到我手边')
  save()
  focus(person)
  shop.service.select(name,person.bill)
  audio.playSfx('clack')
 }
 function askClose(){
  cancelDrag()
  closing=!closing
  more=false
  orders()
 }
 function make(name){
  if(!valid()||closing||drag||working()||selected.phase==='handing')return
  if(name&&shortage(d,name)){close(true);toast(shortage(d,name));return}
  if(name)brew(name)
  else brew()
 }
 function stockButton(row,person,name,primary){
  const bill=quote(d,person,name),count=drinkCount(d,name)
  const title=bill?.title||recipeFor(d,name,peekDrink(d,name)).title
  const b=button(row,'stall-serve','',()=>serve(person,name))
  b.dataset.drink=String(drinkNames.indexOf(name))
  b.disabled=!bill
  if(bill?.match)b.classList.add('stall-favourite')
  const label=add(b,'div','')
  add(label,'strong','',primary?'隔窗递出':title)
  if(primary)add(label,'kbd','','E')
  const note=person.mirror?'暖手':bill?.match?'合心意':name===person.preference?'口味不同':'换一杯'
  const same=bill?.match&&title===person.preferenceTitle
  const source=person.fresh===name?'拖到窗外杯垫':'保温箱有 ×'+count
  add(label,'small','',primary?(same?source:title+' ×'+count):note+' ×'+count)
  const price=add(b,'div','')
  if(!bill)return add(price,'span','','旅人想暖暖手')
  add(price,'b','',payout(bill))
  add(price,'small','',breakdown(bill))
 }
 function orders(){
  shop.setClosing(closing)
  bar.replaceChildren()
  const person=selected
  const copy=add(bar,'div','stall-copy')
  const actions=add(bar,'div','stall-actions')
  if(closing){
   add(copy,'strong','','现在收摊吗？')
   add(copy,'p','','已递出 '+(ledger(d).orders-previous.orders)+' 杯，收到 '+takings+' 旅币。')
   button(actions,'stall-stay','继续营业',askClose)
   button(actions,'stall-confirm','确认收摊',endDay)
   return
  }
  if(more){
   const list=add(copy,'div','stall-orders')
   for(const name of drinkNames)if(currentDrink(d,name)&&drinkCount(d,name))stockButton(list,person,name,false)
   button(actions,'stall-back','返回',()=>{more=false;orders()})
   return
  }
  if(ready(person)){
   const {preference,mods}=person
   const request=add(copy,'div','stall-request')
   add(request,'strong','',person.preferenceTitle||book[preference].title)
   for(const mod of mods)add(request,'em','',mod)
   const cup=person.fresh===preference?peekDrink(d,preference):undefined
   const prices=['A','S'].map(g=>g+' 级 '+salePrice(d,preference,g,cup)+' 旅币')
   add(request,'span','',prices.join(' · '))
   const line=add(copy,'p','stall-words')
   add(line,'b','',person.name+'　')
   line.append(dialogue(person,level))
   const drink=refs.stallOrder.drink
   const stock=drinkNames.filter(n=>currentDrink(d,n)&&drinkCount(d,n))
   if(stock.length){
    const row=add(actions,'div','stall-orders')
    if(drink)stockButton(row,person,drink,true)
    if(stock.length>1||!drink)button(row,'stall-more',drink?'换杯':'保温箱',()=>{more=true;orders()})
   }
   const start=button(actions,'stall-brew',shortage(d,preference)?'收摊 · '+shortage(d,preference):'开始现做',()=>make(preference))
   if(!d.chapter)button(actions,'stall-more','另做一杯',()=>make())
   if(!drink)add(start,'kbd','','E')
   button(actions,'stall-pass','下一位',()=>next(person)).title='请下一位来'
  }else if(person.phase==='served'){
   receipt(copy,person.bill)
   if(!d.chapter)add(copy,'small','',fareNote(d))
   if(person.beat)add(copy,'strong','',person.beat)
   add(copy,'p','stall-words',dialogue(person,level))
   add(button(actions,'stall-next','招呼下一位',()=>next(person)),'kbd','','E')
  }else{
   const action=person.phase==='coming'?person.name+'正朝窗口走来。':person.phase==='handing'?'正在递出'+(person.bill.title||person.drink)+'。':person.name+'挥了挥手，慢慢走远了。'
   add(copy,'p','stall-pending',action)
  }
  button(actions,'stall-close','收摊',askClose)
 }
 function open(slot){
  if(!onSite()){
   close()
   toast('在驿站停稳后，就能从房车的窗边开摊。')
   return
  }
  if(active()){
   if(working())leaveKitchen()
   if(selected.phase==='handing')return
   const person=queue[slot]||selected
   if(person!==selected&&selected.phase==='served')next(selected,false)
   closing=false
   return focus(person)
  }
  const saved=d.chapter?[]:d.ranch.orders||[]
  if(late(d)&&!saved.length)return toast('午夜已过，明早再开摊。')
  if(!shop)shop=stand(rv)
  else rv.add(shop.root)
  refs.stallOpen=true
  openedFor=d.chapter
  previous={window:state.windowOpen,curtains:state.curtainsClosed,orders:ledger(d).orders}
  takings=0
  closing=false
  windows(true,false)
  refs.setCurtain?.(1)
  posture('stallLook',true)
  level=d.upgrades.bar;places=saved.length||capacity(d)
  saved.forEach((p,i)=>arrive(i,true,p))
  expand();remember()
  shop.fold(fold,0)
  ui.hidden=false
  focus(queue[0])
  audio.playSfx('clack')
 }
 function key(code){
  if(!valid()||state.zenMode||!['KeyE','Escape','Tab','ArrowUp'].includes(code))return false
  if(code==='Escape'){
   if(working())leaveKitchen()
   else if(drag)cancelDrag()
   else if(more){more=false;orders()}
   else askClose()
  }else if(!working()&&!closing&&!drag&&!more){
   if(code==='Tab'||code==='ArrowUp')make()
   else if(selected.phase==='served')next(selected)
   else if(ready(selected)){
    if(refs.stallOrder.drink)serve(selected,refs.stallOrder.drink)
    else make(selected.preference)
   }
  }
  return true
 }
 function interact(id){
  if(!id?.startsWith('stall'))return false
  if(id==='stallClose'&&active())return key('Escape')
  const slot=/^stall\d+$/.test(id)?Number(id.slice(5)):undefined
  const guest=id==='stallTray'||queue[slot]===selected
  if(working()||!active())open(slot)
  else if(!closing&&!drag&&!state.zenMode){
   if(guest&&ready(selected)&&refs.stallOrder.drink)serve(selected,refs.stallOrder.drink)
   else open(slot)
  }
  return true
 }
 function cancelDrag(){
  if(!drag)return
  drag.mug.visible=true
  shop.service.select(null)
  hint.hidden=true
  drag=null
 }
 function dragStart(x,y,camera){
  const target=refs.kitchen.targets.brewCup
  if(drag||!ready(selected)||working()||closing||more||state.zenMode||!target||!resetDesk||!refs.stallOrder.drink)return false
  const p=screenPoint(target,camera)
  const depth=camera.position.distanceTo(target.getWorldPosition(new Vector3()))
  const r=Math.max(22,innerHeight*.074/(2*Math.tan(camera.fov*Math.PI/360)*depth))
  if(p.z>1||p.z< -1||Math.abs(p.x-x)>r||Math.abs(p.y-y)>r)return false
  drag={mug:target.parent,name:refs.stallOrder.drink,person:selected,x,y}
  return true
 }
 function dragMove(x,y,camera){
  if(!drag)return false
  if(!ready(drag.person)||working()||state.zenMode){cancelDrag();return false}
  const {root,cup,tray}=shop.service
  if(!drag.lifted){
   if(Math.hypot(x-drag.x,y-drag.y)<6)return false
   drag.lifted=true
   drag.mug.visible=false
   shop.service.select(drag.name,peekDrink(d,drag.name))
  }
  // Follow the hand at the depth between the workbench and the actual tray.
  const source=screenPoint(refs.kitchen.targets.brewCup,camera)
  const dest=screenPoint(tray,camera,0,.04)
  const dx=dest.x-source.x,dy=dest.y-source.y
  const k=MathUtils.clamp(((x-source.x)*dx+(y-source.y)*dy)/Math.max(1,dx*dx+dy*dy),0,1)
  const point=new Vector3(2*x/innerWidth-1,1-2*y/innerHeight,MathUtils.lerp(source.z,dest.z,k)).unproject(camera)
  cup.position.copy(root.worldToLocal(point))
  cup.position.y=Math.max(tray.position.y+.045,cup.position.y-.07)
  const edge=screenPoint(tray,camera,-.164,.04,.276)
  const w=Math.max(22,Math.abs(edge.x-dest.x)),h=Math.max(22,Math.abs(edge.y-dest.y))
  const hit=Math.abs(x-dest.x)<=w&&Math.abs(y-dest.y)<=h
  hint.hidden=false
  const compact=innerWidth<600||innerHeight<600
  const offset=compact?(dest.x<innerWidth/2?1:-1)*(w+47):0
  hint.style.left=MathUtils.clamp(dest.x+offset,56,innerWidth-56)+'px'
  hint.style.top=(dest.y+(compact?0:-h-6))+'px'
  hint.textContent=hit?'松手递出':'拖到出杯垫'
  hint.classList.toggle('over',hit)
  return hit
 }
 function dragEnd(x,y,camera,cancel=false){
  if(!drag)return
  const {person,name}=drag
  const hit=!cancel&&dragMove(x,y,camera)
  cancelDrag()
  if(hit)serve(person,name)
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
  if(drag&&(state.zenMode||working()))cancelDrag()
  fold=Math.min(1,fold+dt*1.34)
  shop.fold(fold,t)
  if(!resetDesk&&fold>.85)resetDesk=counterTop(rv)
  if(refs.sash)refs.sash.rotation.z=MathUtils.damp(refs.sash.rotation.z,1.47,6,dt)
  if(!late(d)&&!drag&&selected.phase!=='handing'&&capacity(d)>places){expand();remember()}
  if(working())return
  for(const person of queue){
   person.z=MathUtils.damp(person.z,slotZ(person.slot,places),7,dt)
   if(person===selected)shop.service.root.position.z=person.z
   person.elapsed+=dt
   const done=moveVisitor(person,dt,t,level)
   if(!done)continue
   if(person.phase==='leaving'){
    if(late(d)){
     release(person);queue.splice(person.slot,1);queue.forEach((p,i)=>p.slot=i);places=queue.length
     if(!places)return close(true)
     focus(waiting()||queue[0]);tickets();remember();return
    }
    arrive(person.slot,!person.mirror);remember()
    if(selected===person)focus(waiting()||queue[person.slot])
    else tickets()
   }else if(person.phase==='coming'){
    person.phase='ready';person.elapsed=0
    remember()
    if(selected===person){
     focus(person)
     audio.playSfx('chime')
    }else tickets()
   }else if(person.phase==='handing'&&handOver(shop,person,level)){
    person.phase='served';person.elapsed=0
    tickets()
    orders()
    audio.playSfx('chime')
   }
  }
 }
 return {open,close,remember,update,interact,key,dragStart,dragMove,dragEnd,get away(){return queue.map(p=>p.local)},get active(){return active()}}
}
