import {bedtime,spend} from './daily'
import {group,PI,V} from './studio.js'
import {workbench} from './brewRig.js'
import {currentDrink,shortage,consume,pantry} from './pasture.js'
import {book,recipeFor,hot,learned,needsEquipment,drinkCount,putDrink,salePrice,pastureLatte} from './recipes.js'
import {steps,instrument,judge,grades,level,progressAt,elapsedAt,quality,fraction,portions} from './brewRules.js'
import {clamp,ease,prepareBrew,freshStage,prepFor,toolFor,washing} from './brewSession.js'
import './drinks.css'

const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i))
function sketch(name,recipe){
 const brown=recipe.accent,shade=recipe.tone
 const isHot=hot(name)
 const leaf=recipe.kind==='tea'
 const citrus=recipe.kind==='soda'
 const icon=document.createElementNS('http://www.w3.org/2000/svg','svg')
 icon.setAttribute('aria-hidden','true')
 icon.setAttribute('viewBox','0 0 140 108')
 const steamPaths=repeat(3,i=>`<path d="M${48+14*i} 26 q-6 -7 0 -12 q5 -5 2 -10" stroke="${brown}" stroke-width="2" fill="none" stroke-linecap="round" opacity=".68"/>`).join('')
 const coffee=`<g stroke="#75442c" fill="#a46138" stroke-width="2"><ellipse cx="17" cy="84" rx="9" ry="5" transform="rotate(-36 17 84)"/><path d="M10 88 q6 1 14 -8"/><ellipse cx="36" cy="93" rx="8" ry="5"/><path d="M30 92l11 2"/></g>`
 const petals=repeat(6,i=>`<ellipse cx="32" cy="77" rx="4.5" ry="8" transform="rotate(${i*60} 32 85)" fill="#e3848a" stroke="${brown}" stroke-width="1.1"/>`).join('')
 const fruit=`<circle cx="32" cy="77" r="19" fill="#fff5c4" stroke="${brown}" stroke-width="2"/>${repeat(8,i=>`<path d="M32 77 l-13 -6 A14 14 0 0 1 26 64Z" transform="rotate(${i*45} 32 77)" fill="${shade}"/>`).join('')}<path d="M31 58 Q29 39 10 44 Q15 57 31 58" fill="#668447"/>`
 icon.innerHTML=`<ellipse cx="69" cy="90" rx="59" ry="10" fill="#915622" opacity=".15"/>`+(isHot?
  `<ellipse cx="67" cy="84" rx="46" ry="9" stroke="${brown}" stroke-width="2" fill="#ffecc1"/>
  <path d="M94 48 c38 -16 26 30 -7 22" stroke="${brown}" stroke-width="8" fill="none"/><path d="M94 48 c38 -16 26 30 -7 22" stroke="#fff8e2" stroke-width="4" fill="none"/>
  <path d="M25 39 Q30 103 81 82 Q101 75 102 39Z" fill="${leaf?'#ffe5e2':'#589481'}" stroke="${brown}" stroke-width="2"/>
  <ellipse cx="63.5" cy="39" rx="38.5" ry="11.5" fill="#fff7e4" stroke="${brown}" stroke-width="2"/>
  <ellipse cx="63.5" cy="41" rx="34" ry="7" fill="${shade}"/>
  <path d="M49 39q8 -5 19 0" stroke="#ffefc6" fill="none" stroke-linecap="round" stroke-width="2"/>
  <path d="M62 75 Q44 69 43 55 Q58 54 62 75 M62 75 Q64 52 81 58 Q80 71 62 75" fill="#fff2c3"/>
  ${steamPaths}${leaf?petals+'<circle cx="32" cy="85" r="5" fill="#f2bf52"/>':coffee}`:
  `<path d="M42 24 L49 87 Q72 94 96 87 L103 24Z" fill="#fffaf0" stroke="${brown}" stroke-width="2"/><path d="M46 35 L52 84 Q72 89 93 84 L99 35Z" fill="${shade}"/>
   <ellipse cx="72.5" cy="24" rx="30" ry="6" fill="#fffaee" stroke="${brown}" stroke-width="2"/>
   <ellipse cx="72.5" cy="35" rx="27" ry="4" fill="${shade}"/>
   <path d="M79 61 L91 13 110 8" stroke="${brown}" stroke-width="4" fill="none"/>
   ${citrus?'<g fill="#fffff2"><circle cx="69" cy="63" r="3"/><circle cx="61" cy="45" r="4"/><circle cx="83" cy="49" r="3"/><circle cx="87" cy="71" r="2"/><circle cx="70" cy="34" r="2"/></g>':''}
   <path d="M53 33l3 28" stroke="#fff6dd" stroke-width="3" stroke-linecap="round"/>${fruit}`)
 return icon
}
function tag(p,name,cls,text){
 const el=document.createElement(name)
 if(cls)el.className=cls
 if(text)el.textContent=text
 p.append(el)
 return el
}
function button(p,cls,text,onclick){
 const el=tag(p,'button',cls,text)
 el.type='button';el.onclick=onclick
 return el
}

const clock=()=>performance.now()*.001
export function drinks({rv,refs={},posture,toast,audio,save,event,data,state}){
 let anchor=rv.getObjectByName('kitchen-brew-station')
 if(!anchor){
  anchor=group(rv,-1.1,.89,-.99,'brewBoard')
  anchor.name='kitchen-brew-station'
  anchor.rotation.y=PI/2
 }
 const bench=workbench(anchor,data)
 const mug=rv.getObjectByName('window-mug')
 const liquid=mug?.getObjectByName('drink-surface')

 const panel=tag(document.body,'section','brew-work')
 panel.hidden=true
 panel.setAttribute('aria-label','车载饮品台')
 let choice,screen,previousCup,preview,back='full'
 let actionTimer=null,held=null,prep=null,message=''
 const active=()=>!panel.hidden
 const brew=()=>data.brew
 const stage=()=>brew().stages[choice]
 const recipe=()=>recipeFor(data,choice,stage()||brew().pending?.cup)
 const current=()=>stage()?.actions[stage().step]
 const measure=()=>instrument(current(),choice,stage(),data)
 const have=name=>drinkCount(data,name)
 const washRequired=()=>!data.relaxed&&data.chapter>0&&brew().residue&&brew().residue!==choice
 const visiblePoint=V()
 const cleanFast=()=>data.upgrades?.sink
 function tool(){
  if(brew().spill)return !cleanFast()&&brew().spill.step===2?'brewRag':'brewSink'
  return washRequired()?'brewSink':toolFor[current()]||'brewBoard'
 }
 function reflectCup(){
  const key=Object.hasOwn(book,data.mugDrink)?data.mugDrink:null
  if(key===previousCup)return
  if(liquid){
   liquid.visible=!!key
   if(key)liquid.material.color.set(book[key].tone)
  }
  if(mug)mug.userData.warm=!!key&&hot(key)
  previousCup=key
 }
 function sound(kind){
  if(!audio?.masterEnabled)return
  if(kind==='clack'||kind==='ready')return audio.playSfx(kind==='ready'?'chime':'clack')
  // A short filtered noise envelope for grinding, hissing and liquid flow.
  const ctx=audio.ctx
  if(!ctx||ctx.state!=='running')return
  const coarse=kind==='grind'||kind==='press',time=ctx.currentTime
  const length=coarse?.69:.8
  const samples=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*length),ctx.sampleRate)
  const data=samples.getChannelData(0)
  for(let i=0;i<data.length;i++){
   const t=i/ctx.sampleRate
   data[i]=(Math.random()*2-1)*(coarse?.47+.35*Math.sin(t*41):.68+.3*Math.sin(t*17))
  }
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
  source.buffer=samples;source.connect(filter);filter.connect(gain);gain.connect(audio.masterGain)
  filter.type='bandpass';filter.frequency.setValueAtTime(coarse?530:kind==='heat'?3800:1120,time)
  filter.frequency.exponentialRampToValueAtTime(coarse?330:kind==='heat'?6800:2020,time+length)
  filter.Q.value=coarse?.95:2.6
  gain.gain.setValueAtTime(0,time);gain.gain.linearRampToValueAtTime(.154,time+.072)
  gain.gain.linearRampToValueAtTime(0,time+length)
  source.start()
 }

 function lightControl(row){
  const toggle=button(row,'brew-mode',data.relaxed?'轻松慢享':'标准手感',()=>{
   pause()
   data.relaxed=!data.relaxed
   save()
   toggle.textContent=data.relaxed?'轻松慢享':'标准手感'
   toggle.setAttribute('aria-pressed',String(data.relaxed))
   if(choice)refresh()
  })
  toggle.setAttribute('aria-pressed',String(!!data.relaxed))
  toggle.title='轻松慢享让刻度走得慢一点，售价不变'
 }
 function controls(){
  panel.replaceChildren()
  screen={}
  const header=tag(panel,'header','brew-top')
  if(choice&&!brew().pending&&!brew().spill)button(header,'brew-link','换一款',list)
  lightControl(header)
  const close=button(header,'brew-close',refs.stallOpen?'↑ 抬头看客':'离开厨台',leave)
  close.title=refs.stallOpen?'抬头看客 · Tab / ↑':'合上 · Esc'
 }
 function list(){
  pause()
  choice=null
  controls()
  const shelf=tag(panel,'div','brew-shelf')
  const title=tag(shelf,'div','brew-caption')
  tag(title,'b','',refs.stallOrder?refs.stallOrder.name+'想喝'+refs.stallOrder.preference:'今天想做点什么？')
  tag(title,'span','','按住器具或空格操作')
  if(data.chapter===0){
   tag(shelf,'small','',pantry(data))
   if(data.upgrades.sink)button(shelf,'brew-link',data.ranch.autoWater?'定量供水 · 已开':'定量供水 · 已关',()=>{
    data.ranch.autoWater=!data.ranch.autoWater;save();list()
   })
   if(data.upgrades.coldStore){
    const prepared=data.ranch.prepared??={beans:0,milk:0}
    const row=tag(shelf,'div','brew-options')
    for(const [id,label] of [['beans','备粉'],['milk','备奶']]){
     const reserve=button(row,'brew-link',label+' '+prepared[id]+'/'+data.supplies[id],()=>{
      prepared[id]++;save();list()
     })
     reserve.disabled=prepared[id]>=data.supplies[id]
    }
    button(row,'brew-link','取消预备',()=>{data.ranch.prepared={beans:0,milk:0};save();list()})
    const stock=Object.keys(book).filter(n=>currentDrink(data,n)&&have(n)).map(n=>n+' × '+have(n))
    tag(shelf,'small','','成品 · 可递杯　'+(stock.join('　')||'空')+'　预备份数含在库存内，成杯时扣除。')
   }
  }
  const choices=tag(shelf,'div','brew-recipes')
  const names=Object.keys(book).filter(n=>currentDrink(data,n)&&(learned(data,n)||brew().stages[n]))
  const priority=n=>n===refs.stallOrder?.preference?-2:brew().stages[n]?-1:needsEquipment(data,n)?1:0
  for(const name of names.sort((a,b)=>priority(a)-priority(b))){
   const item=recipeFor(data,name,brew().stages[name]),needs=needsEquipment(data,name)||shortage(data,name)
   const b=button(choices,'brew-pick','',()=>start(name))
   b.setAttribute('aria-label',name)
   b.disabled=!!needs||bedtime(data)&&!brew().stages[name]&&!refs.stallOrder
   b.append(sketch(name,item))
   const copy=tag(b,'span')
   tag(copy,'b','',item.title)
   const label=needs||'A 级标准价 '+salePrice(data,name,'A',brew().stages[name])+' 旅币'
   b.setAttribute('aria-description',label)
   tag(copy,'small','',label)
   tag(copy,'small','',brew().stages[name]?'接着做 · '+steps[brew().stages[name].actions[brew().stages[name].step]][0]:item.steps.length+' 道工序')
  }
  if(refs.stallOpen)button(shelf,'brew-orders','返回摊位',leave)
 }
 function start(name){
  if(!Object.hasOwn(book,name)||(!brew().pending&&!brew().spill&&(needsEquipment(data,name)||shortage(data,name))))return list()
  if(!data.chapter&&data.station&&!brew().pending&&!brew().stages[name]){
   if(bedtime(data)&&!refs.stallOrder)return list()
   if(!spend(data,3)){
    leave()
    toast('制饮需要 3 格清水，收摊后在房车日常免费接水。')
    return
   }
  }
  choice=name
  message=''
  if(!brew().pending)brew().stages[name]??=freshStage(data,name)
  brew().active=stage()?name:null
  controls()
  const card=tag(panel,'div','brew-strip')
  const info=tag(card,'div','brew-copy')
  screen.kicker=tag(info,'small','brew-kicker')
  screen.title=tag(info,'strong','brew-title')
  screen.detail=tag(info,'span','brew-detail')
  screen.detail.setAttribute('aria-live','polite')
  const numbers=screen.numbers=tag(card,'div','brew-readout')
  const labels=tag(numbers,'div','brew-labels')
  screen.meter=tag(labels,'strong','brew-meter')
  screen.band=tag(labels,'span','brew-band')
  screen.gauge=tag(numbers,'div','brew-gauge')
  screen.good=tag(screen.gauge,'i','good')
  screen.sweet=tag(screen.gauge,'i','sweet')
  screen.needle=tag(screen.gauge,'b')
  screen.setup=tag(card,'div','brew-options')
  const buttons=tag(card,'div','brew-buttons')
  screen.secondary=tag(buttons,'div','brew-aside')
  const b=screen.button=button(buttons,'brew-advance','',e=>{if(!e.detail)down('click')})
  b.onpointerdown=e=>{
   if(e.button!==0||!e.isPrimary)return
   b.setPointerCapture(e.pointerId)
   down(e.pointerId)
  }
  b.onpointerup=e=>up(e.pointerId)
  b.onlostpointercapture=e=>{if(held?.id===e.pointerId)pause()}
  b.onpointercancel=()=>pause()
  const strip=tag(card,'div','brew-progress')
  screen.percent=tag(strip,'i')
  if(stage())addOptions(stage())
  refresh()
  save()
 }
 function addOptions(s){
  screen.setup.replaceChildren()
  const options=recipe().mods
  const show=s.step===0&&data.chapter>0
  screen.setup.hidden=!show
  if(!show)return
  if(data.chapter>0)for(const [category,...values] of [
   ['标准甜','少糖','多糖','去糖'],['正常冰','少冰','多冰','去冰'],
   ['单份粉','浓一点'],['鲜牛奶','燕麦奶']
  ]){
   const choices=values.filter(value=>options.includes(value))
   if(!choices.length)continue
   const select=tag(screen.setup,'select')
   select.setAttribute('aria-label',category)
   for(const v of [category,...choices])tag(select,'option','',v)
   select.value=choices.find(v=>s.mods.includes(v))||category
   select.onchange=()=>{
    s.mods=s.mods.filter(v=>!choices.includes(v))
    if(select.value!==category)s.mods.push(select.value)
    pause();s.progress=0;refresh();save()
   }
  }
  if(choice==='果汁'&&data.orchardFruits?.length){
   const fruit=tag(screen.setup,'select')
   fruit.setAttribute('aria-label','鲜果')
   tag(fruit,'option','','备用橙子')
   for(const name of new Set(data.orchardFruits))tag(fruit,'option','',name)
   fruit.value=s.fruit||'备用橙子'
   fruit.onchange=()=>{s.fruit=fruit.selectedIndex?fruit.value:null;save()}
  }
 }

 function parallel(){
  const s=stage()
  if(!s||s.prepped||!['heat','extract'].includes(current()))return
  const next=s.actions[s.step+1]
  if(prepFor[next])return next
 }
 function secondary(){
  const s=stage(),id=current()
  if(!choice||!s||brew().spill||washRequired())return
  if(id==='soda'){
   s.tilted=!s.tilted
  }else if(id==='steam'){
   if(!s.deep&&s.progress>.12&&s.progress<.84)s.frothed=true
   s.deep=!s.deep
  }else{
   if(!parallel()||prep||!actionTimer)return
   prep=clock()
  }
  sound('clack');refresh();save()
 }
 function refresh(){
  if(!active()||!choice)return
  const {title,detail,button:b,secondary:aside,kicker,setup,numbers}=screen
  const s=stage(),id=current(),mess=brew().spill
  const r=recipe()
  aside.replaceChildren()
  numbers.hidden=true
  setup.hidden=!s||s.step!==0||!setup.childElementCount||!!mess
  b.disabled=false
  screen.measure=null
  const pending=brew().pending
  if(pending){
   kicker.textContent=r.title+'  ·  '+pending.cup.grade+' 级'
   title.textContent='这一杯做好了'
   detail.textContent=pending.cup.reason||grades[pending.cup.grade]
   b.textContent='自己慢饮'
   if(!data.chapter||have(choice)<3)button(aside,'brew-stock','收入保温箱',()=>resolveCup(true))
   else detail.textContent+=' · 保温箱已有 3 杯'
   screen.percent.style.transform='scaleX(1)'
   return
  }
  if(!s)return
  kicker.textContent=r.title+'   /   '+(s.step+1)+' · '+s.actions.length
  if(mess||washRequired()){
   const clean=mess?(cleanFast()?'高压冲净并擦干':washing[mess.step]):'冲净器具'
   kicker.textContent=mess?'台面清理   /   '+(cleanFast()?'1 · 1':(mess.step+1)+' · 3'):'换一款饮品'
   title.textContent=clean
   detail.textContent=mess?mess.reason+' · 洗好就能免费重做':'冲掉上杯的余味。'
   b.textContent=actionTimer?'正在清理…':clean
   b.disabled=!!actionTimer
   return
  }
  const m=screen.measure=measure()
  const info=steps[id]
  title.textContent=info[0]
  detail.textContent=message||info[1]
  if(m?.boosted&&!message)detail.textContent='压粉正好，理想萃取时间前后各放宽 2 秒'
  if(id==='art'&&choice===pastureLatte&&data.chapter===0&&data.stars?.[0]>=2){
   if(s.pattern==='flower'&&!message&&!actionTimer)detail.textContent='朵央和绫姨都认得这朵格桑花。按住注入奶泡，绿区松手。'
   for(const [key,label] of [['heart','♡ 心形'],['flower','✿ 牧场花纹']]){
    const chip=button(aside,'brew-pattern',label,()=>{
     s.pattern=key;refresh();save()
    })
    chip.setAttribute('aria-pressed',String((s.pattern||'heart')===key))
    chip.disabled=!!actionTimer
   }
  }
  const count=portions(id,s.mods)
  b.textContent=info[0]
  if(count!==null){
   const used=s[id==='ice'?'ice':'pumps']||0
   b.textContent=count?info[0]+' '+used+' / '+count:'不加'+(id==='ice'?'冰':'糖')
  }
  if(m){
   numbers.hidden=false
   screen.gauge.hidden=false
   const band=(el,[a,z])=>{
    el.style.left=fraction(m,a)*100+'%'
    el.style.width=(z-a)/(m.max-m.min)*100+'%'
   }
   band(screen.good,m.good)
   band(screen.sweet,m.sweet)
   screen.band.textContent='理想 '+m.sweet.join('–')+m.unit
   if(info[2]==='toggle'){
    b.textContent=id==='warm'?(actionTimer?'关火':'小火温奶'):id==='heat'?(actionTimer?'提壶离火':'点火烧水'):(actionTimer?'停止焖煮':'注水焖煮')
   }else{
    b.textContent=actionTimer?(held?'松手停止':'点按停止'):'按住'+(id==='brew'?'注水':info[0])
   }
   if(!data.chapter&&!actionTimer){
    const preset=data.ranch.temperature??={}
    const grinder=id==='grind'&&data.upgrades.grinder
    const heat=id==='heat'&&data.upgrades.coffee>=2
    const ground=id==='grind'&&data.ranch.prepared?.beans
    const milk=id==='milk'&&data.ranch.prepared?.milk
    if((grinder||heat)&&data.daily.power<2)detail.textContent='电量不足 · 可手动操作，或在泊位充电。'
    if((grinder||heat)&&data.daily.power>=2||ground||milk){
     const desired=heat?preset[choice]??Math.round((m.sweet[0]+m.sweet[1])/2):Math.round((m.sweet[0]+m.sweet[1])/2)
     button(aside,'brew-parallel',heat?'恒温 '+desired+'°C':ground?'取预备粉':milk?'取预备奶':'电磨一份',()=>{
      if(ground||milk){s.progress=fraction(m,desired);judgeReading();return}
      if(!spend(data,0,2))return
      run(m.seconds);actionTimer.preset=Math.max(desired,level(m,s.progress));refresh()
      if(grinder){sound('grind');if(data.cat)state.catListening=3}
     })
    }
   }
   const extra=parallel()
   if(extra&&actionTimer){
    const alt=button(aside,'brew-parallel',prep?'正在准备…':prepFor[extra]+' · Q',secondary)
    alt.disabled=!!prep
   }
   if(s.prepped)title.textContent+=' · '+(id==='extract'?'已添奶':choice==='花茶'?'干花已入壶':'已装粉')
   if(id==='steam')button(aside,'brew-depth',s.deep?'已深入':'深入奶面',secondary)
   if(id==='soda')button(aside,'brew-tilt',s.tilted?'已斜握':'斜握瓶身',secondary)
  }else if(actionTimer){
   numbers.hidden=false
   screen.gauge.hidden=true
   screen.band.textContent=''
   b.textContent=id==='bloom'?'等待粉层鼓起…':info[0]+'中…'
   b.disabled=true
  }
  readout()
 }
 function readout(){
  const m=screen.measure,s=stage()
  if(!s||!screen.percent)return
  const u=s.progress
  if(m){
   const v=level(m,u)
   screen.needle.style.left=100*u+'%'
   screen.meter.classList.toggle('green',v>=m.sweet[0]&&v<=m.sweet[1])
   const text=v+' '+m.unit+(current()==='serve'&&data.upgrades.scale?' · '+Math.round(260*v/100)+' g':'')
   if(screen.meter.textContent!==text)screen.meter.textContent=text
  }else if(!screen.numbers.hidden){
   screen.meter.classList.remove('green')
   screen.meter.textContent=steps[current()][2]==='wait'?(3*(1-u)).toFixed(1)+' 秒':Math.round(u*100)+'%'
  }
  screen.percent.style.transform='scaleX('+clamp((s.step+u)/s.actions.length)+')'
 }
 function pause(){
  if(!active())return
  actionTimer=prep=held=null
  if(stage())delete stage().prepU
  if(choice)refresh()
  save()
 }
 function leave(){
  if(!active())return
  pause()
  panel.hidden=true
  panel.replaceChildren()
  screen=null;choice=null
  document.body.classList.remove('brewing')
  posture(refs.stallOpen?'stallLook':back,true)
 }
 function open(name){
  if(!active()){
   prepareBrew(data)
   back=['full','sit','sketch','close'].includes(state.camMode)?state.camMode:'sit'
  }else pause()
  panel.hidden=false
  document.body.classList.add('brewing')
  document.getElementById('toast')?.classList.add('hidden')
  posture(refs.stallOpen?'stallWork':'galleyWork',true)
  const wanted=brew().pending?.name||brew().spill?.name||name||(!refs.stallOpen&&brew().active)
  if(wanted&&(currentDrink(data,wanted)||brew().pending||brew().spill))start(wanted)
  else list()
 }
 function resolveCup(store){
  const {name,cup}=brew().pending||{}
  if(!name||data.chapter&&store&&have(name)>=3)return
  delete brew().pending
  if(store)putDrink(data,name,cup)
  else if(hot(name)){
   data.mugDrink=name
   if(!data.mugMemory){
    data.mugMemory=true
    event('这只从工位带走的旧杯子，盛着慢慢做出来的'+name+'，捧在手里这么暖。')
   }
   reflectCup()
  }
  leave()
  if(store&&refs.stallOpen)refs.stallOrder?.readyDrink(name)
  if(!store&&!refs.stallOpen&&hot(name)){posture('mug',true);state.sip=1.9}
  const title=recipeFor(data,name,cup).title
  toast(store?title+'已收入保温箱 · '+have(name)+' 杯':hot(name)?'旧杯又暖了。慢慢喝一口。':'抿一口'+title+'，果香还留在舌尖。')
  save()
 }
 function finishCup(s){
  if(!consume(data,choice)){
   s.step=s.actions.length-1
   toast(shortage(data,choice))
   return list()
  }
  if(data.chapter===0&&choice==='果汁')s.fruit='红苹果'
  const cup={...quality(s.marks),mods:[...s.mods],readings:s.readings}
  if(choice===pastureLatte&&data.chapter===0)cup.pattern=data.stars?.[0]>=2&&s.pattern==='flower'?'flower':'heart'
  if(s.fruit){
   const i=data.orchardFruits?.indexOf(s.fruit)??-1
   if(i>=0){cup.fruit=s.fruit;data.orchardFruits.splice(i,1)}
  }
  const name=choice,order=refs.stallOrder
  delete brew().stages[name]
  brew().active=null
  brew().residue=name
  data.lastDrink=name;data.lastCup=cup
  if(refs.stallOpen)putDrink(data,name,cup)
  else brew().pending={name,cup}
  event('我'+(cup.fruit?'用'+cup.fruit:'亲手')+'做了一杯'+name+'（'+cup.grade+' 级）')
  sound('ready')
  if(refs.stallOpen){
   leave()
   order?.readyDrink(name)
  }else start(name)
 }
 function advance(){
  const s=stage(),parallelDone=s.prepped&&['heat','extract'].includes(current())
  const latePrep=!!prep&&!parallelDone
  const u=s.prepU||0
  s.step+=parallelDone?2:1
  if(parallelDone)s.prepped=false
  s.progress=0
  delete s.prepU
  prep=actionTimer=held=null
  message=''
  if(s.step>=s.actions.length)return finishCup(s)
  if(latePrep){s.progress=u;run(.8)}
  else if(!data.chapter&&current()==='water'&&data.upgrades.sink&&data.ranch.autoWater){
   run(1.6);sound('water')
  }
  refresh();save()
 }
 function fail(reason){
  prep=actionTimer=held=null
  brew().spill={name:choice,step:0,reason}
  sound('clack')
  refresh();save()
 }
 function judgeReading(){
  const s=stage(),m=screen.measure
  if(!s||!m)return
  actionTimer=held=null
  const v=level(m,s.progress),id=current()
  const result=judge(m,v)
  if(result.grade==='more'){
   message=result.reason;refresh();save();return
  }
  if(result.grade==='X')return fail(result.reason)
  s.readings[id]=v
  if(!data.chapter&&id==='heat'&&data.upgrades.coffee>=2)(data.ranch.temperature??={})[choice]=v
  if(id==='tamp')s.tampPerfect=result.grade==='S'
  s.marks.push(result)
  if(id==='soda'&&s.foam>=.85)s.marks.push({grade:s.foam>=.98?'B':'A',reason:'泡沫有些高'})
  if(id==='steam'&&!s.frothed&&!data.relaxed)s.marks.push({grade:'A',reason:'奶泡偏粗，下次试试先浅后深'})
  advance()
 }
 function run(seconds){
  const m=measure(),p=stage().progress
  actionTimer={start:clock(),offset:m?elapsedAt(m,p):seconds*p,seconds,previous:p}
 }
 function tick(t){
  if(prep){
   const s=stage()
   s.prepU=clamp((t-prep)/.8)
   if(s.prepU>=1){
    prep=null;s.prepped=true
    if(current()==='extract'&&choice===pastureLatte&&data.chapter===0){
     s.readings.milk=50
     s.marks.push({grade:'S',reason:''})
    }
    delete s.prepU
    refresh();save()
   }
  }
  if(!actionTimer)return
  const s=stage(),m=screen.measure,elapsed=t-actionTimer.start+actionTimer.offset
  if(actionTimer.clean){
   const v=clamp(elapsed/actionTimer.seconds)
   if(v<1)return
   actionTimer=null
   const spill=brew().spill
   if(!spill||cleanFast()||++spill.step===3){
    if(spill)brew().stages[choice]=freshStage(data,choice)
    delete brew().spill
    brew().residue=null
   }
   refresh();save();return
  }
  s.progress=m?progressAt(m,elapsed):clamp(elapsed/actionTimer.seconds)
  if(!m){
   if(s.progress>=1)advance()
   return
  }
  if(actionTimer.preset!=null&&level(m,s.progress)>=actionTimer.preset){
   s.progress=fraction(m,actionTimer.preset);judgeReading();return
  }
  if(current()==='soda'){
   s.foam=(s.foam||0)+(s.progress-actionTimer.previous)*(s.tilted?.87:data.relaxed?1.18:1.8)
   actionTimer.previous=s.progress
   if(s.foam>1)return fail('气泡涌出瓶口了，试试先斜握瓶身')
  }
  if(s.progress>=1||level(m,s.progress)>m.limits[1])judgeReading()
 }
 function stop(){
  if(!actionTimer||!screen?.measure)return
  tick(clock())
  if(actionTimer&&screen?.measure)judgeReading()
 }
 function down(id){
  if(!active()||!choice||held)return
  if(brew().pending)return resolveCup(false)
  if(actionTimer)return stop()
  if(brew().spill||washRequired()){
   if(!data.chapter&&data.station&&!spend(data,1))return toast('清洗需要 1 格水，可在泊位免费补给。')
   actionTimer={clean:true,start:clock(),seconds:cleanFast()?1.65:.95,offset:0}
   sound('water');refresh();return
  }
  const a=current(),s=stage(),dir=steps[a][2]
  message=''
  if(screen.measure){
   run(screen.measure.seconds)
   if(a==='grind'&&data.cat){
    state.catListening=screen.measure.seconds+1.2
    if(!data.heardMill){
     data.heardMill=true
     event('手摇磨豆机一响，橘猫就歪着脑袋听起来。')
    }
   }
   if(dir!=='toggle'&&id!=='click')held={id,start:clock()}
   sound(['grind','heat','press','brew','serve','soda'].includes(a)?a:'clack')
  }else{
   const count=portions(a,s.mods)
   if(count!==null){
    const key=a==='ice'?'ice':'pumps'
    s[key]=(s[key]||0)+1
    sound('clack')
    if(s[key]>=count)return advance()
    s.progress=s[key]/count
    save()
   }else{
    run(dir==='wait'?3:a==='water'?1.6:.85)
    sound(a==='water'||dir==='wait'?'water':'clack')
   }
  }
  refresh()
 }
 function up(id){
  if(held?.id!==id)return
  const elapsed=clock()-held.start
  held=null
  if(elapsed>.22)stop()
  else if(actionTimer&&screen?.measure)screen.button.textContent='点按停止'
 }
 function previewCup(name,cup){preview=name?{name,cup}:null}
 refs.kitchen={targets:bench.targets,preview:previewCup}
 function update(){
  const t=clock()
  reflectCup()
  if(active()&&choice&&!document.hidden&&!state.zenMode)tick(t)
  if(active()&&choice&&stage()){
   const s=stage()
   const pose={...s,focus:tool()}
   if(brew().spill||washRequired()){
    const u=actionTimer?clamp((t-actionTimer.start)/actionTimer.seconds):0
    const index=cleanFast()?Math.min(2,Math.floor(u*3)):brew().spill?.step??1
    pose.clean={step:index,u:cleanFast()?u*3-index:u}
   }
   bench.pose(choice,s.step,s.progress,t,pose)
   readout()
  }else{
   const serving=refs.stallOpen&&!active()?preview:null
   const prep=brew().stages[brew().active]
   const done=serving||brew().pending
   const name=done?.name||brew().active
   if(!done&&prep)bench.pose(name,prep.step,prep.progress,t,prep)
   else if(done&&Object.hasOwn(book,name)){
    const cup=done.cup
    bench.pose(name,recipeFor(data,name,cup).steps.length,1,t,cup)
   }else bench.pose('手冲咖啡',0,0,t)
  }
 }
 function key(code){
  if(code==='Escape'||code==='ArrowUp'||code==='Tab')leave()
  else if(code==='Space'||code==='KeyE')down(code)
  else if(code==='KeyQ')secondary()
  return true
 }
 function pointer(e,id,camera){
  if(!active())return
  if(refs.stallOpen&&/^stall(\d+|Close)$/.test(id)){leave();return}
  if(!choice)return
  const closeTo=name=>{
   const o=bench.targets[name]
   if(!o)return false
   o.getWorldPosition(visiblePoint).project(camera)
   return visiblePoint.z<1&&Math.hypot((1+visiblePoint.x)*innerWidth/2-e.clientX,
     (1-visiblePoint.y)*innerHeight/2-e.clientY)<=26
  }
  const other=parallel()
  if(actionTimer&&other&&(id===toolFor[other]||closeTo(toolFor[other])))return secondary()
  if(current()==='steam'&&(id==='brewPitcher'||closeTo('brewPitcher')))return actionTimer?secondary():down(e.pointerId)
  if(id===tool()||closeTo(tool())||
    current()==='water'&&id==='brewKettle'||current()==='serve'&&id==='brewCarafe'||
    current()==='load'&&id==='brewGrinder'||current()==='brew'&&id==='brewCarafe'){
   down(e.pointerId)
  }
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 window.addEventListener('blur',pause)
 prepareBrew(data)
 update()
 return {open,update,key,pointer,up,pause,leave,reset:leave,
  interact(id){
   if(!id?.startsWith('brew'))return false
   open()
   return true
  },
  get active(){return active()}
 }
}
